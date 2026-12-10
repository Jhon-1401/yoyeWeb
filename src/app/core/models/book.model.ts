export interface CategoryItem {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  indicadorHabilitado?: number;
}

export interface BookStatusItem {
  id: number;
  codigo: string;
  descripcion?: string | null;
}

export interface BookPageItem {
  id: number;
  numero_pagina: number;
  contenido: string;
}

export interface BookItem {
  id: number;
  titulo: string;
  autor: string | null;
  numero_paginas: number;
  imagen_portada: string | null;
  imagen_portada_generica?: string | null;
  link_audio: string | null;
  calificacion_promedio?: number | null;
  total_resenas?: number | null;
  estado_id: number;
  estado_codigo?: string;
  indicadorHabilitado?: number;
  categorias?: Array<CategoryItem | string>;
  paginas?: BookPageItem[];
}

export interface PaginatedMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedBooksResponse {
  items: BookItem[];
  pagination: PaginatedMeta;
}

export interface BooksQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  estado?: string;
  categoria_id?: number;
  mios?: boolean;
  incluirPaginas?: boolean;
}

export interface BookPayload {
  titulo: string;
  texto: string;
  autor?: string;
  imagen_portada?: string | null;
  imagen_portada_generica?: string | null;
  link_audio?: string | null;
  estado_id?: number;
  categoria_ids?: number[];
}

export interface BookSaveResponse {
  message: string;
  libro: BookItem;
}

export interface ChangeBookStatusPayload {
  estado_id?: number;
  estado_codigo?: string;
}

export interface ChangeBookStatusResponse {
  message: string;
  libro: {
    id: number;
    titulo: string;
    estado_id: number;
    estado_codigo: string;
    estado_descripcion?: string | null;
  };
}

export interface BookMediaResponse {
  message: string;
  imagen_portada?: string | null;
  link_audio?: string | null;
  libro?: BookItem;
}

export interface GuidedStoryBlocks {
  inicio: string;
  aventura: string;
  desenlace: string;
}
