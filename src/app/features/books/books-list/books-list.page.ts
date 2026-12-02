import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { BooksService } from '../../../core/services/books.service';
import { AuthService } from '../../../core/services/auth.service';
import { BookItem, BookStatusItem, CategoryItem } from '../../../core/models/book.model';

@Component({
  selector: 'app-books-list-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './books-list.page.html',
  styleUrl: './books-list.page.scss',
})
export class BooksListPage implements OnInit {
  private readonly booksService = inject(BooksService);
  public readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  public readonly loading = signal<boolean>(true);
  public readonly errorMessage = signal<string | null>(null);
  public readonly successMessage = signal<string | null>(null);

  public readonly books = signal<BookItem[]>([]);
  public readonly categories = signal<CategoryItem[]>([]);
  public readonly statuses = signal<BookStatusItem[]>([]);

  public readonly searchQuery = signal<string>('');
  public readonly selectedStatus = signal<string>('TODOS');
  public readonly selectedCategoryId = signal<string>('TODAS');

  public readonly bookPendingDelete = signal<BookItem | null>(null);
  public readonly isDeleting = signal<boolean>(false);

  public readonly statusFilters = ['TODOS', 'BORRADOR', 'REVISION', 'PUBLICADO', 'BLOQUEADO'];

  private readonly statusMap = computed<Map<number, string>>(() => {
    const map = new Map<number, string>();
    for (const st of this.statuses()) {
      map.set(st.id, st.codigo);
    }
    return map;
  });

  public readonly filteredBooks = computed<BookItem[]>(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const statusFilter = this.selectedStatus();
    const categoryIdFilter = this.selectedCategoryId();

    return this.books().filter((book) => {
      if (query) {
        const titleMatch = book.titulo.toLowerCase().includes(query);
        const authorMatch = (book.autor ?? '').toLowerCase().includes(query);
        if (!titleMatch && !authorMatch) {
          return false;
        }
      }

      if (statusFilter !== 'TODOS') {
        const code = this.getStatusCode(book);
        if (code !== statusFilter) {
          return false;
        }
      }

      if (categoryIdFilter !== 'TODAS') {
        const targetId = Number(categoryIdFilter);
        const hasCat = (book.categorias ?? []).some((cat) => cat.id === targetId);
        if (!hasCat) {
          return false;
        }
      }

      return true;
    });
  });

  public async ngOnInit(): Promise<void> {
    await this.loadCatalog();
  }

  public async loadCatalog(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const [books, categories, statuses] = await Promise.all([
        this.booksService.getBooks(),
        this.booksService.getCategories(),
        this.booksService.getStatuses(),
      ]);

      this.books.set(books);
      this.categories.set(categories);
      this.statuses.set(statuses);
    } catch (error) {
      console.error('Error al cargar catálogo de cuentos:', error);
      this.errorMessage.set(
        'No se pudo cargar el catálogo de cuentos desde yoyeBack. Verifica tu sesión y conexión.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  public getStatusCode(book: BookItem): string {
    return (book.estado_codigo || this.statusMap().get(book.estado_id) || 'BORRADOR').toUpperCase();
  }

  public onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  public onCategoryChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.selectedCategoryId.set(target.value);
  }

  public setStatusFilter(status: string): void {
    this.selectedStatus.set(status);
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
      this.successMessage.set(`El cuento "${target.titulo}" fue eliminado correctamente.`);
      this.bookPendingDelete.set(null);
    } catch (error) {
      console.error('Error al eliminar cuento:', error);
      this.errorMessage.set('No fue posible eliminar el cuento. Inténtalo de nuevo.');
    } finally {
      this.isDeleting.set(false);
    }
  }

  public async onLogout(): Promise<void> {
    this.authService.logout();
    await this.router.navigate(['/login']);
  }
}
