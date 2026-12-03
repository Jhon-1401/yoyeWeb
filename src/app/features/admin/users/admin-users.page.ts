import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AdminService } from '../../../core/services/admin.service';
import { AdminUserItem, RoleItem } from '../../../core/models/admin.model';
import { StudioTopbarComponent } from '../../../shared/studio-topbar/studio-topbar.component';

type UserStatusFilter = 'TODOS' | 'ACTIVOS' | 'INHABILITADOS';

@Component({
  selector: 'app-admin-users-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StudioTopbarComponent],
  templateUrl: './admin-users.page.html',
  styleUrl: './admin-users.page.scss',
})
export class AdminUsersPage implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly fb = inject(FormBuilder);

  public readonly loading = signal<boolean>(true);
  public readonly saving = signal<boolean>(false);
  public readonly errorMessage = signal<string | null>(null);
  public readonly successMessage = signal<string | null>(null);

  public readonly users = signal<AdminUserItem[]>([]);
  public readonly roles = signal<RoleItem[]>([]);

  public readonly searchQuery = signal<string>('');
  public readonly statusFilter = signal<UserStatusFilter>('TODOS');
  public readonly togglingIds = signal<Set<number>>(new Set());

  // Modal Crear / Editar Usuario
  public readonly showUserModal = signal<boolean>(false);
  public readonly editingUser = signal<AdminUserItem | null>(null);
  public readonly createRoleIds = signal<number[]>([]);

  // Modal Gestionar Roles
  public readonly roleModalUser = signal<AdminUserItem | null>(null);
  public readonly selectedRoleIds = signal<number[]>([]);

  public readonly userForm = this.fb.nonNullable.group({
    nombre_usuario: ['', [Validators.required, Validators.minLength(3)]],
    correo: ['', [Validators.required, Validators.email]],
    contrasena: [''],
  });

  public readonly filteredUsers = computed<AdminUserItem[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const filter = this.statusFilter();

    return this.users().filter((u) => {
      const enabled = this.isEnabled(u);
      if (filter === 'ACTIVOS' && !enabled) return false;
      if (filter === 'INHABILITADOS' && enabled) return false;

      if (q) {
        const nameMatch = (u.nombre_usuario ?? '').toLowerCase().includes(q);
        const mailMatch = (u.correo ?? '').toLowerCase().includes(q);
        const roleMatch = this.getUserRoleCodes(u).some((r) => r.toLowerCase().includes(q));
        if (!nameMatch && !mailMatch && !roleMatch) return false;
      }

      return true;
    });
  });

  public async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  public async loadData(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const [users, roles] = await Promise.all([
        this.adminService.getUsers(true),
        this.adminService.getRoles(),
      ]);
      this.users.set(users);
      this.roles.set(roles);
    } catch (error) {
      this.errorMessage.set(
        this.extractError(error, 'No se pudieron cargar los usuarios y roles del sistema.'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  public isEnabled(user: AdminUserItem): boolean {
    return Number(user.indicadorHabilitado ?? 1) === 1;
  }

  public getUserRoleCodes(user: AdminUserItem): string[] {
    return (user.roles ?? [])
      .map((r) => (typeof r === 'string' ? r.trim() : (r?.codigo ?? '').trim()))
      .filter(Boolean);
  }

  public onSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value ?? '');
  }

  public setStatusFilter(filter: UserStatusFilter): void {
    this.statusFilter.set(filter);
  }

  // ==================== CREAR / EDITAR USUARIO ====================
  public openCreateModal(): void {
    this.editingUser.set(null);
    this.errorMessage.set(null);
    this.userForm.reset({
      nombre_usuario: '',
      correo: '',
      contrasena: '',
    });

    const defaultRole =
      this.roles().find((r) => r.codigo.toUpperCase() === 'LECTOR') ?? this.roles()[0];
    this.createRoleIds.set(defaultRole ? [defaultRole.id] : []);
    this.showUserModal.set(true);
  }

  public openEditModal(user: AdminUserItem): void {
    this.editingUser.set(user);
    this.errorMessage.set(null);
    this.userForm.reset({
      nombre_usuario: user.nombre_usuario ?? '',
      correo: user.correo ?? '',
      contrasena: '',
    });
    this.showUserModal.set(true);
  }

  public closeUserModal(): void {
    if (!this.saving()) {
      this.showUserModal.set(false);
      this.editingUser.set(null);
    }
  }

  public isCreateRoleSelected(roleId: number): boolean {
    return this.createRoleIds().includes(roleId);
  }

  public toggleCreateRole(roleId: number): void {
    this.createRoleIds.update((current) =>
      current.includes(roleId) ? current.filter((id) => id !== roleId) : [...current, roleId],
    );
  }

  public async submitUserForm(): Promise<void> {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      this.errorMessage.set('Verifica que el nombre de usuario y el correo sean válidos.');
      return;
    }

    const raw = this.userForm.getRawValue();
    const editing = this.editingUser();
    const trimmedPassword = raw.contrasena.trim();

    if (!editing && trimmedPassword.length < 6) {
      this.errorMessage.set('La contraseña del nuevo usuario debe tener al menos 6 caracteres.');
      return;
    }

    if (editing && trimmedPassword.length > 0 && trimmedPassword.length < 6) {
      this.errorMessage.set('Si cambias la contraseña, debe tener al menos 6 caracteres.');
      return;
    }

    if (!editing && this.createRoleIds().length === 0) {
      this.errorMessage.set('Selecciona al menos un rol para el nuevo usuario.');
      return;
    }

    this.saving.set(true);

    try {
      if (editing) {
        const res = await this.adminService.updateUser(editing.id, {
          nombre_usuario: raw.nombre_usuario.trim(),
          correo: raw.correo.trim().toLowerCase(),
          contrasena: trimmedPassword || undefined,
        });
        this.successMessage.set(
          res.message || `Usuario "${raw.nombre_usuario.trim()}" actualizado correctamente.`,
        );
      } else {
        const res = await this.adminService.createUser({
          nombre_usuario: raw.nombre_usuario.trim(),
          correo: raw.correo.trim().toLowerCase(),
          contrasena: trimmedPassword,
          rol_ids: this.createRoleIds(),
        });
        this.successMessage.set(
          res.message || `Usuario "${raw.nombre_usuario.trim()}" creado correctamente.`,
        );
      }

      this.showUserModal.set(false);
      this.editingUser.set(null);
      await this.loadData();
    } catch (error) {
      this.errorMessage.set(this.extractError(error, 'No fue posible guardar el usuario.'));
    } finally {
      this.saving.set(false);
    }
  }

  // ==================== GESTIÓN DE ROLES ====================
  public openRolesModal(user: AdminUserItem): void {
    this.errorMessage.set(null);
    this.roleModalUser.set(user);

    const roleMapByCode = new Map<string, number>();
    for (const r of this.roles()) {
      roleMapByCode.set(r.codigo.toUpperCase(), r.id);
    }

    const currentIds: number[] = [];
    for (const item of user.roles ?? []) {
      if (typeof item === 'object' && item && Number.isFinite(item.id)) {
        currentIds.push(item.id);
      } else if (typeof item === 'string') {
        const mapped = roleMapByCode.get(item.trim().toUpperCase());
        if (mapped !== undefined) {
          currentIds.push(mapped);
        }
      }
    }

    this.selectedRoleIds.set(Array.from(new Set(currentIds)));
  }

  public closeRolesModal(): void {
    if (!this.saving()) {
      this.roleModalUser.set(null);
    }
  }

  public isRoleChecked(roleId: number): boolean {
    return this.selectedRoleIds().includes(roleId);
  }

  public toggleRoleSelection(roleId: number): void {
    this.selectedRoleIds.update((current) =>
      current.includes(roleId) ? current.filter((id) => id !== roleId) : [...current, roleId],
    );
  }

  public async saveUserRoles(): Promise<void> {
    const targetUser = this.roleModalUser();
    if (!targetUser) return;

    const ids = this.selectedRoleIds();
    if (ids.length === 0) {
      this.errorMessage.set('El usuario debe conservar al menos 1 rol asignado.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    try {
      const res = await this.adminService.updateUserRoles(targetUser.id, ids);
      this.successMessage.set(
        res.message || `Roles de "${targetUser.nombre_usuario}" actualizados correctamente.`,
      );
      this.roleModalUser.set(null);
      await this.loadData();
    } catch (error) {
      this.errorMessage.set(
        this.extractError(error, 'No se pudieron actualizar los roles del usuario.'),
      );
    } finally {
      this.saving.set(false);
    }
  }

  // ==================== HABILITAR / INHABILITAR ====================
  public isToggling(userId: number): boolean {
    return this.togglingIds().has(userId);
  }

  public async toggleUserEnabled(user: AdminUserItem): Promise<void> {
    if (this.isToggling(user.id)) return;

    const nextState: 0 | 1 = this.isEnabled(user) ? 0 : 1;
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.togglingIds.update((set) => new Set(set).add(user.id));

    try {
      const res = await this.adminService.setUserEnabled(user.id, nextState);
      this.users.update((list) =>
        list.map((u) => (u.id === user.id ? { ...u, indicadorHabilitado: nextState } : u)),
      );
      this.successMessage.set(
        res.message ||
          `Usuario "${user.nombre_usuario}" ${nextState === 1 ? 'habilitado' : 'inhabilitado'}.`,
      );
    } catch (error) {
      this.errorMessage.set(
        this.extractError(error, 'No fue posible cambiar el estado del usuario.'),
      );
    } finally {
      this.togglingIds.update((set) => {
        const next = new Set(set);
        next.delete(user.id);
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
