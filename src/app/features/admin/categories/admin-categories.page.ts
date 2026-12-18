import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AdminService } from '../../../core/services/admin.service';
import { AdminCategoryItem } from '../../../core/models/admin.model';
import { StudioTopbarComponent } from '../../../shared/studio-topbar/studio-topbar.component';

type CategoryStatusFilter = 'TODAS' | 'ACTIVAS' | 'INHABILITADAS';

@Component({
  selector: 'app-admin-categories-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StudioTopbarComponent],
  templateUrl: './admin-categories.page.html',
  styleUrl: './admin-categories.page.scss',
})
export class AdminCategoriesPage implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly fb = inject(FormBuilder);

  public readonly loading = signal<boolean>(true);
  public readonly saving = signal<boolean>(false);
  public readonly errorMessage = signal<string | null>(null);
  public readonly successMessage = signal<string | null>(null);

  public readonly categories = signal<AdminCategoryItem[]>([]);
  public readonly searchQuery = signal<string>('');
  public readonly statusFilter = signal<CategoryStatusFilter>('TODAS');
  public readonly togglingIds = signal<Set<number>>(new Set());
  public readonly reordering = signal<boolean>(false);

  public readonly showModal = signal<boolean>(false);
  public readonly editingCategory = signal<AdminCategoryItem | null>(null);

  public readonly categoryForm = this.fb.nonNullable.group({
    codigo: ['', [Validators.required, Validators.maxLength(50)]],
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    descripcion: [''],
    orden: [1, [Validators.required, Validators.min(0)]],
  });

  public readonly filteredCategories = computed<AdminCategoryItem[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const filter = this.statusFilter();

    return this.categories().filter((cat) => {
      const enabled = this.isEnabled(cat);
      if (filter === 'ACTIVAS' && !enabled) return false;
      if (filter === 'INHABILITADAS' && enabled) return false;

      if (q) {
        const codeMatch = (cat.codigo ?? '').toLowerCase().includes(q);
        const nameMatch = (cat.nombre ?? '').toLowerCase().includes(q);
        const descMatch = (cat.descripcion ?? '').toLowerCase().includes(q);
        if (!codeMatch && !nameMatch && !descMatch) return false;
      }

      return true;
    });
  });

  public async ngOnInit(): Promise<void> {
    await this.loadCategories();
  }

  public async loadCategories(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const list = await this.adminService.getCategories(true);
      this.categories.set(this.sortByOrden(list));
    } catch (error) {
      this.errorMessage.set(
        this.extractError(error, 'No se pudieron cargar las categorías del sistema.'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  public isEnabled(cat: AdminCategoryItem): boolean {
    return Number(cat.indicadorHabilitado ?? 1) === 1;
  }

  public onSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value ?? '');
  }

  public setStatusFilter(filter: CategoryStatusFilter): void {
    this.statusFilter.set(filter);
  }

  public openCreateModal(): void {
    this.editingCategory.set(null);
    this.errorMessage.set(null);
    const maxOrden = this.categories().reduce(
      (max, c, idx) => Math.max(max, Number(c.orden ?? idx + 1)),
      0,
    );
    this.categoryForm.reset({
      codigo: '',
      nombre: '',
      descripcion: '',
      orden: maxOrden + 1,
    });
    this.showModal.set(true);
  }

  public openEditModal(cat: AdminCategoryItem): void {
    this.editingCategory.set(cat);
    this.errorMessage.set(null);
    const fallbackOrden = this.categories().findIndex((c) => c.id === cat.id) + 1;
    this.categoryForm.reset({
      codigo: cat.codigo ?? '',
      nombre: cat.nombre ?? '',
      descripcion: cat.descripcion ?? '',
      orden: Number(cat.orden ?? fallbackOrden),
    });
    this.showModal.set(true);
  }

  public closeModal(): void {
    if (!this.saving()) {
      this.showModal.set(false);
      this.editingCategory.set(null);
    }
  }

  public async submitForm(): Promise<void> {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      this.errorMessage.set('El código y el nombre de la categoría son obligatorios.');
      return;
    }

    const raw = this.categoryForm.getRawValue();
    const codigo = raw.codigo.trim().toUpperCase().replace(/\s+/g, '_');
    const nombre = raw.nombre.trim();
    const descripcion = raw.descripcion.trim() || null;
    const orden = Math.max(0, Math.floor(Number(raw.orden ?? 0)));

    this.saving.set(true);

    try {
      const editing = this.editingCategory();
      if (editing) {
        const res = await this.adminService.updateCategory(editing.id, {
          codigo,
          nombre,
          descripcion,
          orden,
        });
        this.successMessage.set(res.message || `Categoría "${nombre}" actualizada correctamente.`);
      } else {
        const res = await this.adminService.createCategory({
          codigo,
          nombre,
          descripcion,
          orden,
        });
        this.successMessage.set(res.message || `Categoría "${nombre}" creada correctamente.`);
      }

      this.showModal.set(false);
      this.editingCategory.set(null);
      await this.loadCategories();
    } catch (error) {
      this.errorMessage.set(this.extractError(error, 'No fue posible guardar la categoría.'));
    } finally {
      this.saving.set(false);
    }
  }

  public isToggling(catId: number): boolean {
    return this.togglingIds().has(catId);
  }

  public async toggleCategoryEnabled(cat: AdminCategoryItem): Promise<void> {
    if (this.isToggling(cat.id)) return;

    const nextState: 0 | 1 = this.isEnabled(cat) ? 0 : 1;
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.togglingIds.update((set) => new Set(set).add(cat.id));

    try {
      const res = await this.adminService.setCategoryEnabled(cat.id, nextState);
      this.categories.update((list) =>
        list.map((c) => (c.id === cat.id ? { ...c, indicadorHabilitado: nextState } : c)),
      );
      this.successMessage.set(
        res.message ||
          `Categoría "${cat.nombre}" ${nextState === 1 ? 'habilitada' : 'inhabilitada'}.`,
      );
    } catch (error) {
      this.errorMessage.set(
        this.extractError(error, 'No se pudo cambiar el estado de la categoría.'),
      );
    } finally {
      this.togglingIds.update((set) => {
        const next = new Set(set);
        next.delete(cat.id);
        return next;
      });
    }
  }

  public getCategoryOrden(cat: AdminCategoryItem): number {
    if (cat.orden !== undefined && cat.orden !== null && !Number.isNaN(Number(cat.orden))) {
      return Number(cat.orden);
    }
    const idx = this.categories().findIndex((c) => c.id === cat.id);
    return idx >= 0 ? idx + 1 : 1;
  }

  public canMove(cat: AdminCategoryItem, delta: -1 | 1): boolean {
    if (this.reordering()) return false;
    const list = this.categories();
    const idx = list.findIndex((c) => c.id === cat.id);
    if (idx < 0) return false;
    const targetIdx = idx + delta;
    return targetIdx >= 0 && targetIdx < list.length;
  }

  public async moveCategory(cat: AdminCategoryItem, delta: -1 | 1): Promise<void> {
    if (this.reordering()) return;
    const list = [...this.categories()];
    const idx = list.findIndex((c) => c.id === cat.id);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;

    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);

    const ordenes = list.map((item, index) => ({
      id: item.id,
      orden: index + 1,
    }));

    this.reordering.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    try {
      const res = await this.adminService.reorderCategories(ordenes);
      if (Array.isArray(res.categorias) && res.categorias.length > 0) {
        this.categories.set(this.sortByOrden(res.categorias));
      } else {
        const updated = list.map((item, index) => ({ ...item, orden: index + 1 }));
        this.categories.set(this.sortByOrden(updated));
      }
      this.successMessage.set(res.message || `Orden de "${cat.nombre}" actualizado.`);
    } catch (error) {
      this.errorMessage.set(
        this.extractError(error, 'No se pudo reordenar la categoría.'),
      );
    } finally {
      this.reordering.set(false);
    }
  }

  public async onDirectOrdenChange(cat: AdminCategoryItem, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const parsed = Math.floor(Number(input.value));
    const currentOrden = this.getCategoryOrden(cat);

    if (Number.isNaN(parsed) || parsed < 0 || parsed === currentOrden) {
      input.value = String(currentOrden);
      return;
    }

    this.reordering.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    try {
      const res = await this.adminService.updateCategory(cat.id, { orden: parsed });
      this.categories.update((list) =>
        this.sortByOrden(
          list.map((item) => (item.id === cat.id ? { ...item, orden: parsed } : item)),
        ),
      );
      this.successMessage.set(res.message || `Posición de "${cat.nombre}" actualizada a ${parsed}.`);
    } catch (error) {
      input.value = String(currentOrden);
      this.errorMessage.set(
        this.extractError(error, 'No se pudo actualizar la posición de la categoría.'),
      );
    } finally {
      this.reordering.set(false);
    }
  }

  private sortByOrden(list: AdminCategoryItem[]): AdminCategoryItem[] {
    return [...list].sort(
      (a, b) => Number(a.orden ?? 0) - Number(b.orden ?? 0) || a.id - b.id,
    );
  }

  private extractError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { message?: string; error?: string } | string | null;
      if (typeof body === 'string' && body.trim()) return body;
      if (body && typeof body === 'object') return body.message || body.error || fallback;
    }
    return fallback;
  }
}
