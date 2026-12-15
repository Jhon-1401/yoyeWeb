import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

export type TemporadaTipo = 'LECTURA' | 'ESCRITURA';
export type TemporadaEstado = 'ACTIVA' | 'PROGRAMADA' | 'CERRADA';
export type HitoMetrica = 'CUENTOS' | 'DIAS';

export interface HitoAdminItem {
  id: number;
  codigo?: string | null;
  titulo: string;
  descripcion?: string | null;
  tipo: TemporadaTipo;
  metrica: HitoMetrica;
  meta_cantidad: number;
  categoria_id?: number | null;
  categoria_nombre?: string | null;
  icono?: string | null;
  orden: number;
  indicadorHabilitado: number | boolean;
  total_completados?: number;
}

export interface SaveHitoPayload {
  id?: number;
  codigo?: string | null;
  titulo: string;
  descripcion?: string | null;
  tipo: TemporadaTipo;
  metrica?: HitoMetrica;
  meta_cantidad: number;
  categoria_id?: number | null;
  icono?: string | null;
  orden?: number;
  indicadorHabilitado?: 0 | 1;
}

export interface PodioGanador {
  puesto: number;
  usuario_id: number;
  nombre_usuario: string;
  medalla?: 'ORO' | 'PLATA' | 'BRONCE';
  puntaje_final?: number;
  puntaje?: number;
}

export interface TemporadaAdminItem {
  id: number;
  titulo: string;
  descripcion?: string | null;
  tipo: TemporadaTipo;
  modo_puntaje: 'CANTIDAD' | 'MIXTO';
  minimo_cuentos: number;
  categoria_id?: number | null;
  etiqueta_reto?: string | null;
  hito_requerido_id?: number | null;
  fecha_inicio: string;
  fecha_fin: string;
  estado: TemporadaEstado;
  dias_restantes?: number;
  participantes_count?: number;
  cuentos_reto_count?: number;
  top3?: PodioGanador[];
  ganadores?: PodioGanador[];
}

export interface AdminTemporadasResponse {
  temporadas: TemporadaAdminItem[];
  kpis?: {
    temporadas_activas: number;
    participantes_mes: number;
    cuentos_en_reto: number;
    dias_restantes: number;
  };
}

export interface SaveTemporadaPayload {
  id?: number;
  titulo: string;
  descripcion?: string | null;
  tipo: TemporadaTipo;
  modo_puntaje: 'CANTIDAD' | 'MIXTO';
  minimo_cuentos: number;
  categoria_id?: number | null;
  etiqueta_reto?: string | null;
  hito_requerido_id?: number | null;
  fecha_inicio: string;
  fecha_fin: string;
}

export interface ModerarLibroPayload {
  accion: 'APROBAR' | 'CAMBIOS';
  aprobado_para_podio?: boolean;
  nota_revisor?: string | null;
  temporada_id?: number | null;
}

@Injectable({
  providedIn: 'root',
})
export class PodiosAdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  public async getAdminTemporadas(): Promise<AdminTemporadasResponse> {
    const res = await firstValueFrom(
      this.http.get<AdminTemporadasResponse | TemporadaAdminItem[]>(
        `${this.baseUrl}/podios/admin/temporadas`,
      ),
    );
    const temporadas = Array.isArray(res) ? res : (res?.temporadas ?? []);
    return {
      temporadas,
      kpis: Array.isArray(res) ? undefined : res?.kpis,
    };
  }

  public async saveTemporada(payload: SaveTemporadaPayload): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.baseUrl}/podios/admin/temporadas`, payload),
    );
  }

  public async cerrarTemporada(id: number): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.baseUrl}/podios/admin/temporadas/${id}/cerrar`, {}),
    );
  }

  public async getRanking(temporadaId: number): Promise<{ top3?: PodioGanador[] }> {
    return firstValueFrom(
      this.http.get<{ top3?: PodioGanador[] }>(
        `${this.baseUrl}/podios/temporadas/${temporadaId}/ranking`,
      ),
    );
  }

  public async moderarLibro(libroId: number, payload: ModerarLibroPayload): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.baseUrl}/podios/admin/libros/${libroId}/moderar`, payload),
    );
  }

  public async getAdminHitos(): Promise<HitoAdminItem[]> {
    const res = await firstValueFrom(
      this.http.get<HitoAdminItem[] | { hitos?: HitoAdminItem[] }>(
        `${this.baseUrl}/podios/admin/hitos`,
      ),
    );
    return Array.isArray(res) ? res : (res?.hitos ?? []);
  }

  public async saveHito(payload: SaveHitoPayload): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.baseUrl}/podios/admin/hitos`, payload),
    );
  }

  public async toggleHitoEstado(id: number, indicadorHabilitado: 0 | 1): Promise<unknown> {
    return firstValueFrom(
      this.http.patch(`${this.baseUrl}/podios/admin/hitos/${id}/estado`, {
        indicadorHabilitado,
      }),
    );
  }
}
