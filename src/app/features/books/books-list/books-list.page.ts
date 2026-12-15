import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { BooksService, MAX_CATALOG_PAGE_SIZE } from '../../../core/services/books.service';
import { AuthService } from '../../../core/services/auth.service';
import { BookItem, BookStatusItem, CategoryItem } from '../../../core/models/book.model';
import { resolveCoverUrl } from '../../../core/utils/cover.util';
import { StudioTopbarComponent } from '../../../shared/studio-topbar/studio-topbar.component';

export interface DisplayCategoryChip {
  key: string;
  label: string;
}

@Component({
  selector: 'app-books-list-page',
  standalone: true,
  imports: [CommonModule, RouterLink, StudioTopbarComponent],
  templateUrl: './books-list.page.html',
  styleUrl: './books-list.page.scss',
})
export class BooksListPage implements OnInit, OnDestroy {
  private readonly booksService = inject(BooksService);
  public readonly authService = inject(AuthService);

  public readonly loading = signal<boolean>(true);
  public readonly loadingMore = signal<boolean>(false);
  public readonly errorMessage = signal<string | null>(null);
  public readonly successMessage = signal<string | null>(null);

  public readonly books = signal<BookItem[]>([]);
  public readonly categories = signal<CategoryItem[]>([]);
  public readonly statuses = signal<BookStatusItem[]>([]);

  public readonly currentPage = signal<number>(1);
  public readonly totalBooks = signal<number>(0);
  public readonly hasMore = signal<boolean>(false);

  public readonly searchQuery = signal<string>('');
  public readonly selectedStatus = signal<string>('TODOS');
  public readonly selectedCategoryId = signal<string>('TODAS');

  public readonly failedCoverBookIds = signal<Set<number>>(new Set());
  public readonly updatingStatusIds = signal<Set<number>>(new Set());
  public readonly bookPendingDelete = signal<BookItem | null>(null);
  public readonly isDeleting = signal<boolean>(false);

  public readonly statusFilters = ['TODOS', 'BORRADOR', 'REVISION', 'PUBLICADO', 'BLOQUEADO'];
  public readonly starIndices = [1, 2, 3, 4, 5];

  private searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly statusMap = computed<Map<number, string>>(() => {
    const map = new Map<number, string>();
    for (const st of this.statuses()) {
      map.set(st.id, st.codigo);
    }
    return map;
  });

  public async ngOnInit(): Promise<void> {
    await this.initCatalog();
  }

  public ngOnDestroy(): void {
    if (this.searchDebounceTimer) {
      clearTimeout(this.searchDebounceTimer);
    }
  }

  public async initCatalog(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const [categories, statuses] = await Promise.all([
        this.booksService.getCategories(),
        this.booksService.getStatuses(),
      ]);
      this.categories.set(categories);
      this.statuses.set(statuses);

      await this.fetchPage(1, false);
    } catch (error) {
      console.error('Error al cargar catálogo de cuentos:', error);
      this.errorMessage.set(
        'No se pudo cargar el catálogo de cuentos desde yoyeBack. Verifica tu sesión y conexión.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  public async loadCatalog(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      await this.fetchPage(1, false);
    } catch (error) {
      console.error('Error al recargar catálogo:', error);
      this.errorMessage.set('No se pudo cargar el catálogo de cuentos.');
    } finally {
      this.loading.set(false);
    }
  }

  public async loadMore(): Promise<void> {
    if (this.loadingMore() || !this.hasMore()) {
      return;
    }

    this.loadingMore.set(true);
    this.errorMessage.set(null);

    try {
      await this.fetchPage(this.currentPage() + 1, true);
    } catch (error) {
      console.error('Error al cargar más cuentos:', error);
      this.errorMessage.set('No fue posible cargar más cuentos. Inténtalo de nuevo.');
    } finally {
      this.loadingMore.set(false);
    }
  }

  private async fetchPage(page: number, append: boolean): Promise<void> {
    const catFilter = this.selectedCategoryId();
    const categoriaId = catFilter !== 'TODAS' ? Number(catFilter) : undefined;

    const response = await this.booksService.getBooksPaginated({
      page,
      pageSize: MAX_CATALOG_PAGE_SIZE,
      search: this.searchQuery(),
      estado: this.selectedStatus(),
      categoria_id: Number.isFinite(categoriaId) ? categoriaId : undefined,
    });

    if (append) {
      this.books.update((existing) => {
        const seen = new Set(existing.map((b) => b.id));
        const incoming = response.items.filter((b) => !seen.has(b.id));
        return [...existing, ...incoming];
      });
    } else {
      this.books.set(response.items);
    }

    this.currentPage.set(response.pagination.page);
    this.totalBooks.set(response.pagination.total);
    this.hasMore.set(response.pagination.hasMore);
  }

  public getStatusCode(book: BookItem): string {
    return (book.estado_codigo || this.statusMap().get(book.estado_id) || 'BORRADOR').toUpperCase();
  }

  public hasValidCover(book: BookItem): boolean {
    return Boolean(this.getCoverSrc(book));
  }

  /** Regla de precedencia: imagen subida → portada genérica → fallback. */
  public getCoverSrc(book: BookItem): string | null {
    if (this.failedCoverBookIds().has(book.id)) {
      return null;
    }
    return resolveCoverUrl(book.imagen_portada, book.imagen_portada_generica);
  }

  public onCoverError(bookId: number): void {
    this.failedCoverBookIds.update((current) => {
      const next = new Set(current);
      next.add(bookId);
      return next;
    });
  }

  /**
   * Normaliza defensivamente `book.categorias` soportando objetos `{ id, codigo, nombre }`
   * o strings directos, evitando chips vacíos.
   */
  public getBookCategories(book: BookItem): DisplayCategoryChip[] {
    const rawList = book.categorias;
    if (!Array.isArray(rawList) || rawList.length === 0) {
      return [];
    }

    const chips: DisplayCategoryChip[] = [];
    const seen = new Set<string>();

    for (let i = 0; i < rawList.length; i++) {
      const item = rawList[i];
      let label = '';
      let key = '';

      if (typeof item === 'string') {
        label = item.trim();
        key = `str-${label.toLowerCase()}-${i}`;
      } else if (item && typeof item === 'object') {
        label = (item.nombre ?? item.codigo ?? '').trim();
        key = item.id !== undefined ? `cat-${item.id}` : `obj-${label.toLowerCase()}-${i}`;
      }

      if (label && !seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        chips.push({ key, label });
      }
    }

    return chips;
  }

  public isStarFilled(book: BookItem, starPos: number): boolean {
    const avg = Number(book.calificacion_promedio ?? 0);
    if (!Number.isFinite(avg) || avg <= 0) {
      return false;
    }
    return starPos <= Math.round(avg);
  }

  public formatAverageRating(book: BookItem): string {
    const avg = Number(book.calificacion_promedio ?? 0);
    if (!Number.isFinite(avg) || avg <= 0) {
      return '0.0';
    }
    return avg.toFixed(1);
  }

  public getTotalReviews(book: BookItem): number {
    const count = Number(book.total_resenas ?? 0);
    return Number.isFinite(count) && count > 0 ? count : 0;
  }

  public isUpdatingStatus(bookId: number): boolean {
    return this.updatingStatusIds().has(bookId);
  }

  public async onQuickStatusChange(book: BookItem, event: Event): Promise<void> {
    const selectEl = event.target as HTMLSelectElement;
    const nextEstadoId = Number(selectEl.value);

    if (!Number.isFinite(nextEstadoId) || nextEstadoId === book.estado_id) {
      return;
    }

    const previousEstadoId = book.estado_id;
    const previousEstadoCodigo = book.estado_codigo;

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.setUpdatingBookStatus(book.id, true);

    try {
      const response = await this.booksService.cambiarEstado(book.id, {
        estado_id: nextEstadoId,
      });

      const updatedEstadoId = response.libro?.estado_id ?? nextEstadoId;
      const updatedEstadoCodigo =
        response.libro?.estado_codigo ?? this.statusMap().get(updatedEstadoId) ?? book.estado_codigo;

      this.books.update((list) =>
        list.map((item) =>
          item.id === book.id
            ? {
                ...item,
                estado_id: updatedEstadoId,
                estado_codigo: updatedEstadoCodigo,
              }
            : item,
        ),
      );

      this.successMessage.set(
        response.message ||
          `Estado de "${book.titulo}" actualizado a ${updatedEstadoCodigo}.`,
      );
    } catch (error: unknown) {
      selectEl.value = String(previousEstadoId);
      this.books.update((list) =>
        list.map((item) =>
          item.id === book.id
            ? {
                ...item,
                estado_id: previousEstadoId,
                estado_codigo: previousEstadoCodigo,
              }
            : item,
        ),
      );

      this.errorMessage.set(this.extractStatusError(error));
    } finally {
      this.setUpdatingBookStatus(book.id, false);
    }
  }

  public onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);

    if (this.searchDebounceTimer) {
      clearTimeout(this.searchDebounceTimer);
    }
    this.searchDebounceTimer = setTimeout(() => {
      void this.loadCatalog();
    }, 300);
  }

  public async onCategoryChange(event: Event): Promise<void> {
    const target = event.target as HTMLSelectElement;
    this.selectedCategoryId.set(target.value);
    await this.loadCatalog();
  }

  public async setStatusFilter(status: string): Promise<void> {
    if (this.selectedStatus() === status) {
      return;
    }
    this.selectedStatus.set(status);
    await this.loadCatalog();
  }

  public askDelete(book: BookItem): void {
    this.bookPendingDelete.set(book);
  }

  public cancelDelete(): void {
    this.bookPendingDelete.set(null);
  }

  public async confirmDelete(): Promise<void> {
    const target = this.bookPendingDelete();
    if (!target) {
      return;
    }

    this.isDeleting.set(true);
    this.errorMessage.set(null);

    try {
      await this.booksService.deleteBook(target.id);
      this.books.update((list) => list.filter((item) => item.id !== target.id));
      this.totalBooks.update((total) => Math.max(0, total - 1));
      this.successMessage.set(`El cuento "${target.titulo}" fue eliminado correctamente.`);
      this.bookPendingDelete.set(null);
    } catch (error) {
      console.error('Error al eliminar cuento:', error);
      this.errorMessage.set('No fue posible eliminar el cuento. Inténtalo de nuevo.');
    } finally {
      this.isDeleting.set(false);
    }
  }

  private setUpdatingBookStatus(bookId: number, updating: boolean): void {
    this.updatingStatusIds.update((current) => {
      const next = new Set(current);
      if (updating) {
        next.add(bookId);
      } else {
        next.delete(bookId);
      }
      return next;
    });
  }

  private extractStatusError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const payload = error.error as { message?: string; error?: string } | string | null;
      if (typeof payload === 'string' && payload.trim()) {
        return payload;
      }
      if (payload && typeof payload === 'object' && (payload.message || payload.error)) {
        return payload.message || payload.error!;
      }
      if (error.status === 403) {
        return 'No tienes permiso para cambiar el estado de este cuento.';
      }
      if (error.status === 404) {
        return 'El cuento o el estado seleccionado no existe.';
      }
    }
    return 'No se pudo actualizar el estado del cuento. Verifica tu conexión.';
  }
}
