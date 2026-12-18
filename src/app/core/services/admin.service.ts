import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminCategoryItem,
  AdminUserItem,
  CategoryOrderItem,
  CreateUserPayload,
  RoleItem,
  SaveCategoryPayload,
  UpdateUserPayload,
} from '../models/admin.model';

@Injectable({
  providedIn: 'root',
})
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  // ==================== ROLES ====================
  public async getRoles(): Promise<RoleItem[]> {
    const items = await firstValueFrom(this.http.get<RoleItem[]>(`${this.baseUrl}/roles`));
    return Array.isArray(items) ? items : [];
  }

  // ==================== USUARIOS ====================
  public async getUsers(incluirInhabilitados = true): Promise<AdminUserItem[]> {
    const params = new HttpParams().set('incluirInhabilitados', String(incluirInhabilitados));
    const items = await firstValueFrom(
      this.http.get<AdminUserItem[]>(`${this.baseUrl}/usuarios`, { params }),
    );
    return Array.isArray(items) ? items : [];
  }

  public async createUser(
    payload: CreateUserPayload,
  ): Promise<{ message?: string; usuario?: AdminUserItem }> {
    return firstValueFrom(
      this.http.post<{ message?: string; usuario?: AdminUserItem }>(
        `${this.baseUrl}/usuarios`,
        payload,
      ),
    );
  }

  public async updateUser(
    id: number,
    payload: UpdateUserPayload,
  ): Promise<{ message?: string; usuario?: AdminUserItem }> {
    return firstValueFrom(
      this.http.put<{ message?: string; usuario?: AdminUserItem }>(
        `${this.baseUrl}/usuarios/${id}`,
        payload,
      ),
    );
  }

  public async setUserEnabled(
    id: number,
    indicadorHabilitado: 0 | 1,
  ): Promise<{ message?: string; usuario?: AdminUserItem }> {
    return firstValueFrom(
      this.http.patch<{ message?: string; usuario?: AdminUserItem }>(
        `${this.baseUrl}/usuarios/${id}/estado`,
        { indicadorHabilitado },
      ),
    );
  }

  public async updateUserRoles(
    id: number,
    rolIds: number[],
  ): Promise<{ message?: string; usuario?: AdminUserItem }> {
    return firstValueFrom(
      this.http.put<{ message?: string; usuario?: AdminUserItem }>(
        `${this.baseUrl}/usuarios/${id}/roles`,
        { rol_ids: rolIds },
      ),
    );
  }

  // ==================== CATEGORÍAS ====================
  public async getCategories(incluirInhabilitadas = true): Promise<AdminCategoryItem[]> {
    const params = new HttpParams().set('incluirInhabilitadas', String(incluirInhabilitadas));
    const items = await firstValueFrom(
      this.http.get<AdminCategoryItem[]>(`${this.baseUrl}/categorias`, { params }),
    );
    const list = Array.isArray(items) ? items : [];
    return [...list].sort(
      (a, b) => Number(a.orden ?? 0) - Number(b.orden ?? 0) || a.id - b.id,
    );
  }

  public async createCategory(
    payload: SaveCategoryPayload,
  ): Promise<{ message?: string; categoria?: AdminCategoryItem }> {
    return firstValueFrom(
      this.http.post<{ message?: string; categoria?: AdminCategoryItem }>(
        `${this.baseUrl}/categorias`,
        payload,
      ),
    );
  }

  public async updateCategory(
    id: number,
    payload: Partial<SaveCategoryPayload>,
  ): Promise<{ message?: string; categoria?: AdminCategoryItem }> {
    return firstValueFrom(
      this.http.put<{ message?: string; categoria?: AdminCategoryItem }>(
        `${this.baseUrl}/categorias/${id}`,
        payload,
      ),
    );
  }

  public async reorderCategories(
    ordenes: CategoryOrderItem[],
  ): Promise<{ message?: string; categorias?: AdminCategoryItem[] }> {
    return firstValueFrom(
      this.http.put<{ message?: string; categorias?: AdminCategoryItem[] }>(
        `${this.baseUrl}/categorias/reordenar`,
        { ordenes },
      ),
    );
  }

  public async setCategoryEnabled(
    id: number,
    indicadorHabilitado: 0 | 1,
  ): Promise<{ message?: string; categoria?: AdminCategoryItem }> {
    return firstValueFrom(
      this.http.patch<{ message?: string; categoria?: AdminCategoryItem }>(
        `${this.baseUrl}/categorias/${id}/estado`,
        { indicadorHabilitado },
      ),
    );
  }
}
