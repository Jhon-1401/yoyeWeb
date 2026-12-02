export interface AuthUser {
  id: number | string;
  nombre_usuario: string;
  correo: string;
  roles: string[];
}

export interface LoginRequest {
  correo: string;
  contrasena: string;
}

export interface AuthApiResponse {
  message: string;
  token: string;
  usuario: AuthUser;
}

export interface AuthResult {
  success: boolean;
  message?: string;
  user?: AuthUser;
}
