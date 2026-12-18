import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

export type AnuncioTipo = 'RETO' | 'NOVEDAD' | 'EVENTO' | 'MANTENIMIENTO';

export interface AnuncioAdminItem {
  id: number;
  titulo: string;
  mensaje: string;
  etiqueta_tipo: AnuncioTipo;
  texto_boton?: string | null;
  imagen_url?: string | null;
  orden: number;
  indicadorHabilitado: number | boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  total_vistos?: number;
}

export interface AnuncioAdminKpis {
  habilitados: number;
  deshabilitados: number;
  lectores_unicos: number;
  total_vistas: number;
}

export interface AdminAnunciosResponse {
  kpis: AnuncioAdminKpis;
  anuncios: AnuncioAdminItem[];
}

export interface SaveAnuncioPayload {
  titulo: string;
  mensaje: string;
  etiqueta_tipo: AnuncioTipo;
  texto_boton?: string | null;
  imagen_url?: string | null;
  orden: number;
  indicadorHabilitado: 0 | 1;
}

export const YEYITO_EMBLEM_ASSET = 'branding/yeyito-emblema-natural-512.png';

/**
 * Resuelve la URL de imagen de un anuncio para mostrarla en web o vista previa móvil.
 */
export function resolveAnuncioImageUrl(
  rawUrl: string | null | undefined,
  apiBaseUrl: string = environment.apiUrl,
): string | null {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) {
    return null;
  }
  if (/^(https?:)?\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    const cleanBase = apiBaseUrl.replace(/\/+$/, '');
    return `${cleanBase}${trimmed}`;
  }
  return trimmed.replace(/^\.?\/*/, '');
}

@Injectable({
  providedIn: 'root',
})
export class AnunciosAdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  public readonly habilitadosCount = signal<number>(0);

  public async getAdminAnuncios(): Promise<AdminAnunciosResponse> {
    const res = await firstValueFrom(
      this.http.get<AdminAnunciosResponse>(`${this.baseUrl}/anuncios/admin`),
    );
    const anuncios = Array.isArray(res?.anuncios) ? res.anuncios : [];
    const habilitadosFallback = anuncios.filter(
      (a) => a.indicadorHabilitado === 1 || a.indicadorHabilitado === true,
    ).length;
    const kpis: AnuncioAdminKpis = {
      habilitados: Number(res?.kpis?.habilitados ?? habilitadosFallback),
      deshabilitados: Number(
        res?.kpis?.deshabilitados ?? Math.max(0, anuncios.length - habilitadosFallback),
      ),
      lectores_unicos: Number(res?.kpis?.lectores_unicos ?? 0),
      total_vistas: Number(res?.kpis?.total_vistas ?? 0),
    };
    this.habilitadosCount.set(kpis.habilitados);
    return { kpis, anuncios };
  }

  public async refreshSidebarBadge(): Promise<void> {
    try {
      await this.getAdminAnuncios();
    } catch {
      // Silencioso para no interrumpir la carga principal del layout
    }
  }

  public async createAnuncio(payload: SaveAnuncioPayload): Promise<AnuncioAdminItem> {
    return firstValueFrom(
      this.http.post<AnuncioAdminItem>(`${this.baseUrl}/anuncios/admin`, payload),
    );
  }

  public async updateAnuncio(id: number, payload: SaveAnuncioPayload): Promise<AnuncioAdminItem> {
    return firstValueFrom(
      this.http.put<AnuncioAdminItem>(`${this.baseUrl}/anuncios/admin/${id}`, payload),
    );
  }

  public async toggleEstado(
    id: number,
    indicadorHabilitado: 0 | 1,
  ): Promise<{ id?: number; indicadorHabilitado?: number | boolean }> {
    return firstValueFrom(
      this.http.patch<{ id?: number; indicadorHabilitado?: number | boolean }>(
        `${this.baseUrl}/anuncios/admin/${id}/estado`,
        { indicadorHabilitado },
      ),
    );
  }

  public async deleteAnuncio(id: number): Promise<{ message?: string }> {
    return firstValueFrom(
      this.http.delete<{ message?: string }>(`${this.baseUrl}/anuncios/admin/${id}`),
    );
  }

  public async uploadImagen(file: File): Promise<{ imagen_url: string }> {
    const formData = new FormData();
    formData.append('imagen', file);
    return firstValueFrom(
      this.http.post<{ imagen_url: string }>(`${this.baseUrl}/anuncios/admin/imagen`, formData),
    );
  }
}
