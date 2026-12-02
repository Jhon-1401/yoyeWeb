import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BookItem,
  BookPayload,
  BookSaveResponse,
  BookStatusItem,
  CategoryItem,
} from '../models/book.model';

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

  public async getBooks(): Promise<BookItem[]> {
    const items = await firstValueFrom(this.http.get<BookItem[]>(`${this.baseUrl}/libros`));
    return Array.isArray(items) ? items : [];
  }

  public async getBookById(id: number): Promise<BookItem> {
    return firstValueFrom(this.http.get<BookItem>(`${this.baseUrl}/libros/${id}`));
  }

  public async createBook(payload: BookPayload): Promise<BookSaveResponse> {
    return firstValueFrom(this.http.post<BookSaveResponse>(`${this.baseUrl}/libros`, payload));
  }

  public async updateBook(id: number, payload: BookPayload): Promise<BookSaveResponse> {
    return firstValueFrom(
      this.http.put<BookSaveResponse>(`${this.baseUrl}/libros/${id}`, payload),
    );
  }

  public async deleteBook(id: number): Promise<{ message?: string }> {
    return firstValueFrom(this.http.delete<{ message?: string }>(`${this.baseUrl}/libros/${id}`));
  }
}
