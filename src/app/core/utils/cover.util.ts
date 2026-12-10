/**
 * Portadas genéricas aprobadas en la Fase 1 (480×720, proporción 2:3, `.webp`).
 * Se sirven desde `public/portadas/` sin conexión.
 */
export interface GenericCoverOption {
  /** Nombre del archivo guardado en `libros.imagen_portada_generica`. */
  file: string;
  /** Clave i18n / etiqueta visible. */
  label: string;
  /** Color de acento del género para el punto indicador. */
  accent: string;
}

export const GENERIC_COVERS: GenericCoverOption[] = [
  { file: 'portada-aventura.webp', label: 'Aventura', accent: '#FF9F7A' },
  { file: 'portada-sueno.webp', label: 'Sueño', accent: '#C3A8FF' },
  { file: 'portada-relajacion.webp', label: 'Relajación', accent: '#7FE0B5' },
  { file: 'portada-biblico.webp', label: 'Bíblico', accent: '#8FD3FF' },
  { file: 'portada-magia.webp', label: 'Magia', accent: '#FFC24B' },
  { file: 'portada-naturaleza.webp', label: 'Naturaleza', accent: '#7FE0B5' },
];

/** Valor usado cuando no hay portada ni genérica (fallback degradado). */
export const GENERIC_COVER_PREFIX = 'portadas/';

/**
 * Regla única de precedencia de portada:
 * 1) `imagen_portada` (URL de Supabase) → 2) `imagen_portada_generica` (ruta local) → 3) `null` (fallback).
 */
export function resolveCoverUrl(
  imagenPortada: string | null | undefined,
  imagenPortadaGenerica: string | null | undefined,
): string | null {
  const direct = imagenPortada?.trim();
  if (direct) {
    return direct;
  }

  const generic = imagenPortadaGenerica?.trim();
  if (!generic) {
    return null;
  }

  // Defensa: si el backend ya devolvió una URL absoluta o data URI, úsala tal cual.
  if (/^(https?:)?\/\//i.test(generic) || generic.startsWith('data:')) {
    return generic;
  }

  const fileName = generic
    .replace(/^\.?\/*/, '')
    .replace(/^portadas\//i, '')
    .trim();

  return fileName ? `${GENERIC_COVER_PREFIX}${fileName}` : null;
}

/** Etiqueta legible a partir del nombre de archivo de una portada genérica. */
export function getGenericCoverLabel(fileName: string | null | undefined): string {
  const name = (fileName ?? '').trim();
  const match = GENERIC_COVERS.find((cover) => name.endsWith(cover.file));
  return match?.label ?? '';
}

export function getGenericCoverAccent(fileName: string | null | undefined): string {
  const name = (fileName ?? '').trim();
  const match = GENERIC_COVERS.find((cover) => name.endsWith(cover.file));
  return match?.accent ?? '#FFC24B';
}
