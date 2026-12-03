import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthApiResponse, AuthResult, AuthUser, LoginRequest } from '../models/auth.model';

const WEB_ALLOWED_ROLES = new Set(['ADMIN', 'EDITOR']);

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly USER_KEY = 'yoye_web_user';
  private readonly TOKEN_KEY = 'yoye_web_token';

  private readonly _currentUser = signal<AuthUser | null>(this.readUser());
  private readonly _token = signal<string | null>(this.readToken());
  private readonly _isLoading = signal<boolean>(false);
  private readonly _error = signal<string | null>(null);

  public readonly currentUser = this._currentUser.asReadonly();
  public readonly token = this._token.asReadonly();
  public readonly isLoading = this._isLoading.asReadonly();
  public readonly error = this._error.asReadonly();

  public readonly canAccessWeb = computed<boolean>(() => this.checkWebAccess(this._currentUser()));

  public readonly isAuthenticated = computed<boolean>(
    () => this._currentUser() !== null && Boolean(this._token()) && this.canAccessWeb(),
  );

  public readonly isAdmin = computed<boolean>(() => this.hasRole('ADMIN'));
  public readonly isEditor = computed<boolean>(() => this.hasRole('EDITOR'));

  public hasRole(roleCode: string): boolean {
    const target = roleCode.trim().toUpperCase();
    return (this._currentUser()?.roles ?? []).some(
      (r) => String(r).trim().toUpperCase() === target,
    );
  }

  public checkWebAccess(user: AuthUser | null): boolean {
    if (!user) {
      return false;
    }
    if (typeof user.puede_acceder_web === 'boolean') {
      return user.puede_acceder_web;
    }
    return (user.roles ?? []).some((r) => WEB_ALLOWED_ROLES.has(String(r).trim().toUpperCase()));
  }

  public async login(credentials: LoginRequest): Promise<AuthResult> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      const rawIdentifier = credentials.correo.trim();
      const normalized = rawIdentifier.includes('@')
        ? rawIdentifier.toLowerCase()
        : rawIdentifier;

      const response = await firstValueFrom(
        this.http.post<AuthApiResponse>(`${environment.apiUrl}/auth/login`, {
          identificador: normalized,
          correo: normalized,
          contrasena: credentials.contrasena,
          origen: 'web',
        }),
      );

      if (response.usuario?.puede_acceder_web !== true && !this.checkWebAccess(response.usuario)) {
        const deniedMsg =
          'Acceso denegado: el Estudio Web está restringido a cuentas con rol ADMIN o EDITOR.';
        this.logout();
        this._error.set(deniedMsg);
        return { success: false, message: deniedMsg };
      }

      const normalizedUser: AuthUser = {
        ...response.usuario,
        roles: Array.isArray(response.usuario.roles) ? response.usuario.roles : [],
        puede_acceder_web: response.usuario.puede_acceder_web === true,
      };

      this.persistSession(normalizedUser, response.token);

      return {
        success: true,
        message: response.message || 'Sesión iniciada correctamente.',
        user: normalizedUser,
      };
    } catch (error: unknown) {
      const message = this.extractError(
        error,
        'No se pudo iniciar sesión. Verifica tus credenciales o tus permisos de acceso web.',
      );
      this._error.set(message);
      return { success: false, message };
    } finally {
      this._isLoading.set(false);
    }
  }

  public logout(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem(this.USER_KEY);
      localStorage.removeItem(this.TOKEN_KEY);
    }
    this._currentUser.set(null);
    this._token.set(null);
    this._error.set(null);
  }

  public getToken(): string | null {
    return this._token();
  }

  private persistSession(user: AuthUser, token: string): void {
    this._currentUser.set(user);
    this._token.set(token);
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
      localStorage.setItem(this.TOKEN_KEY, token);
    }
  }

  private readUser(): AuthUser | null {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    try {
      const raw = localStorage.getItem(this.USER_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthUser;
      return parsed;
    } catch {
      return null;
    }
  }

  private readToken(): string | null {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    try {
      return localStorage.getItem(this.TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private extractError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const payload = error.error as { message?: string; error?: string } | string | null;
      if (typeof payload === 'string' && payload.trim()) {
        return payload;
      }
      if (payload && typeof payload === 'object') {
        return payload.message || payload.error || fallback;
      }
      if (error.status === 403) {
        return 'No tienes permisos para ingresar al Estudio Web (se requiere rol ADMIN o EDITOR).';
      }
      if (error.status === 0) {
        return 'No se pudo conectar con yoyeBack. Verifica que el servidor esté activo.';
      }
      return error.message || fallback;
    }
    return error instanceof Error && error.message ? error.message : fallback;
  }
}
