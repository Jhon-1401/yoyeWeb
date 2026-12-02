import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthApiResponse, AuthResult, AuthUser, LoginRequest } from '../models/auth.model';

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
  public readonly isAuthenticated = computed<boolean>(
    () => this._currentUser() !== null && Boolean(this._token()),
  );

  public async login(credentials: LoginRequest): Promise<AuthResult> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      const response = await firstValueFrom(
        this.http.post<AuthApiResponse>(`${environment.apiUrl}/auth/login`, {
          correo: credentials.correo.trim().toLowerCase(),
          contrasena: credentials.contrasena,
        }),
      );

      this.persistSession(response.usuario, response.token);

      return {
        success: true,
        message: response.message || 'Sesión iniciada correctamente.',
        user: response.usuario,
      };
    } catch (error: unknown) {
      const message = this.extractError(
        error,
        'No se pudo iniciar sesión. Verifica tus credenciales o la conexión con el backend.',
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
      return raw ? (JSON.parse(raw) as AuthUser) : null;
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
      if (error.status === 0) {
        return 'No se pudo conectar con yoyeBack en http://localhost:3000.';
      }
      return error.message || fallback;
    }
    return error instanceof Error && error.message ? error.message : fallback;
  }
}
