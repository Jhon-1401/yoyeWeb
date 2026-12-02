export interface CategoryItem {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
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
  link_audio: string | null;
  calificacion_promedio?: number | null;
  estado_id: number;
  estado_codigo?: string;
  indicadorHabilitado?: number;
  categorias?: CategoryItem[];
  paginas?: BookPageItem[];
}

export interface BookPayload {
  titulo: string;
  texto: string;
  autor?: string;
  imagen_portada?: string;
  link_audio?: string;
  estado_id?: number;
  categoria_ids?: number[];
}

export interface BookSaveResponse {
  message: string;
  libro: BookItem;
}

export interface GuidedStoryBlocks {
  inicio: string;
  aventura: string;
  desenlace: string;
}
