export interface RoleItem {
  id: number;
  codigo: string;
  descripcion?: string | null;
}

export interface AdminUserItem {
  id: number;
  nombre_usuario: string;
  correo: string;
  fecha_registro?: string | null;
  indicadorHabilitado: number;
  roles: Array<RoleItem | string>;
}

export interface CreateUserPayload {
  nombre_usuario: string;
  correo: string;
  contrasena: string;
  rol_ids?: number[];
}

export interface UpdateUserPayload {
  nombre_usuario?: string;
  correo?: string;
  contrasena?: string;
}

export interface AdminCategoryItem {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  orden?: number;
  indicadorHabilitado?: number;
}

export interface SaveCategoryPayload {
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  orden?: number;
}

export interface CategoryOrderItem {
  id: number;
  orden: number;
}
