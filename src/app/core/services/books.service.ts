import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BookItem,
  BookMediaResponse,
  BookPayload,
  BookSaveResponse,
  BooksQueryParams,
  BookStatusItem,
  CategoryItem,
  ChangeBookStatusPayload,
  ChangeBookStatusResponse,
  PaginatedBooksResponse,
} from '../models/book.model';

export const MAX_CATALOG_PAGE_SIZE = 10;

export interface MediaPortadaItem {
  path: string;
  name: string;
  url: string;
  size?: number;
  updatedAt?: string;
  usos?: number;
  libro_ejemplo?: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class BooksService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  public async getCategories(): Promise<CategoryItem[]> {
    const items = await firstValueFrom(this.http.get<CategoryItem[]>(`${this.baseUrl}/categorias`));
    return Array.isArray(items) ? items : [];
  }

  public async getStatuses(): Promise<BookStatusItem[]> {
    const items = await firstValueFrom(this.http.get<BookStatusItem[]>(`${this.baseUrl}/estados`));
    return Array.isArray(items) ? items : [];
  }

  public async getBooksPaginated(query: BooksQueryParams = {}): Promise<PaginatedBooksResponse> {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(MAX_CATALOG_PAGE_SIZE, Math.max(1, query.pageSize ?? MAX_CATALOG_PAGE_SIZE));

    let params = new HttpParams()
      .set('paginated', 'true')
      .set('page', String(page))
      .set('pageSize', String(pageSize));

    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }
    if (query.estado?.trim() && query.estado.trim().toUpperCase() !== 'TODOS') {
      params = params.set('estado', query.estado.trim().toUpperCase());
    }
    if (query.categoria_id && Number.isFinite(query.categoria_id) && query.categoria_id > 0) {
      params = params.set('categoria_id', String(query.categoria_id));
    }
    if (query.mios) {
      params = params.set('mios', 'true');
    }
    if (query.incluirPaginas) {
      params = params.set('incluirPaginas', 'true');
    }

    const raw = await firstValueFrom(
      this.http.get<PaginatedBooksResponse | BookItem[]>(`${this.baseUrl}/libros`, { params }),
    );

    if (Array.isArray(raw)) {
      const sliced = raw.slice(0, pageSize);
      return {
        items: sliced,
        pagination: {
          page,
          pageSize,
          total: raw.length,
          totalPages: Math.max(1, Math.ceil(raw.length / pageSize)),
          hasMore: raw.length > page * pageSize,
        },
      };
    }

    const items = Array.isArray(raw?.items) ? raw.items : [];
    const total = Number(raw?.pagination?.total ?? items.length);
    const totalPages = Number(
      raw?.pagination?.totalPages ?? Math.max(1, Math.ceil(total / pageSize)),
    );

    return {
      items,
      pagination: {
        page: Number(raw?.pagination?.page ?? page),
        pageSize: Number(raw?.pagination?.pageSize ?? pageSize),
        total,
        totalPages,
        hasMore: Boolean(raw?.pagination?.hasMore),
      },
    };
  }

  public async getBookById(id: number): Promise<BookItem> {
    return firstValueFrom(this.http.get<BookItem>(`${this.baseUrl}/libros/${id}`));
  }

  public async getPortadasGaleria(): Promise<MediaPortadaItem[]> {
    const res = await firstValueFrom(
      this.http.get<{ items?: MediaPortadaItem[] } | MediaPortadaItem[]>(
        `${this.baseUrl}/libros/media/portadas`,
      ),
    );
    return Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
  }

  public async createBook(payload: BookPayload): Promise<BookSaveResponse> {
    return firstValueFrom(this.http.post<BookSaveResponse>(`${this.baseUrl}/libros`, payload));
  }

  public async updateBook(id: number, payload: BookPayload): Promise<BookSaveResponse> {
    return firstValueFrom(
      this.http.put<BookSaveResponse>(`${this.baseUrl}/libros/${id}`, payload),
    );
  }

  public async cambiarEstado(
    id: number,
    payload: ChangeBookStatusPayload,
  ): Promise<ChangeBookStatusResponse> {
    return firstValueFrom(
      this.http.patch<ChangeBookStatusResponse>(`${this.baseUrl}/libros/${id}/estado`, payload),
    );
  }

  public async deleteBook(id: number): Promise<{ message?: string }> {
    return firstValueFrom(this.http.delete<{ message?: string }>(`${this.baseUrl}/libros/${id}`));
  }

  /** Sube una imagen de portada (JPG/PNG/WebP ≤ 2 MB) a `POST /libros/:id/portada`. */
  public async uploadCover(id: number, file: File): Promise<BookMediaResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return firstValueFrom(
      this.http.post<BookMediaResponse>(`${this.baseUrl}/libros/${id}/portada`, formData),
    );
  }

  /** Quita la portada subida (`DELETE /libros/:id/portada`). */
  public async deleteCover(id: number): Promise<BookMediaResponse> {
    return firstValueFrom(
      this.http.delete<BookMediaResponse>(`${this.baseUrl}/libros/${id}/portada`),
    );
  }

  /** Sube la narración en audio (MP3/M4A/AAC/OGG/WAV ≤ 20 MB) a `POST /libros/:id/audio`. */
  public async uploadAudio(id: number, file: File): Promise<BookMediaResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return firstValueFrom(
      this.http.post<BookMediaResponse>(`${this.baseUrl}/libros/${id}/audio`, formData),
    );
  }

  /** Quita la narración en audio (`DELETE /libros/:id/audio`). */
  public async deleteAudio(id: number): Promise<BookMediaResponse> {
    return firstValueFrom(
      this.http.delete<BookMediaResponse>(`${this.baseUrl}/libros/${id}/audio`),
    );
  }
}
