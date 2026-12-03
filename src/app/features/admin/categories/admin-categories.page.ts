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

  public readonly showModal = signal<boolean>(false);
  public readonly editingCategory = signal<AdminCategoryItem | null>(null);

  public readonly categoryForm = this.fb.nonNullable.group({
    codigo: ['', [Validators.required, Validators.maxLength(50)]],
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    descripcion: [''],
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
      this.categories.set(list);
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
    this.categoryForm.reset({
      codigo: '',
      nombre: '',
      descripcion: '',
    });
    this.showModal.set(true);
  }

  public openEditModal(cat: AdminCategoryItem): void {
    this.editingCategory.set(cat);
    this.errorMessage.set(null);
    this.categoryForm.reset({
      codigo: cat.codigo ?? '',
      nombre: cat.nombre ?? '',
      descripcion: cat.descripcion ?? '',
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

    this.saving.set(true);

    try {
      const editing = this.editingCategory();
      if (editing) {
        const res = await this.adminService.updateCategory(editing.id, {
          codigo,
          nombre,
          descripcion,
        });
        this.successMessage.set(res.message || `Categoría "${nombre}" actualizada correctamente.`);
      } else {
        const res = await this.adminService.createCategory({
          codigo,
          nombre,
          descripcion,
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

  private extractError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { message?: string; error?: string } | string | null;
      if (typeof body === 'string' && body.trim()) return body;
      if (body && typeof body === 'object') return body.message || body.error || fallback;
    }
    return fallback;
  }
}
