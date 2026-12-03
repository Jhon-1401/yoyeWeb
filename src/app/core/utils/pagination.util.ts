export const MAX_CHARS_PER_PAGE = 350;
export const MIN_PREFERRED_RATIO = 0.75;

/**
 * Divide el texto de un cuento en páginas de máximo `maxChars` caracteres (por defecto 350)
 * con umbral mínimo preferido del 75% (262 caracteres), idéntico a `splitTextIntoPages` en `yoyeBack`:
 * 1) Último `\n\n` en `[minPreferred, maxChars]`
 * 2) Último `\n` en `[minPreferred, maxChars]`
 * 3) Último fin de oración (`.`, `!`, `?` seguido de espacio/`\n`/fin) en `[minPreferred, maxChars]`
 * 4) Último espacio `' '` en `(0, maxChars]`
 * 5) Corte forzado en `maxChars`
 */
export function paginateStoryText(rawText: string, maxChars: number = MAX_CHARS_PER_PAGE): string[] {
  const normalized = (rawText ?? '').replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return [];
  }

  const pages: string[] = [];
  let remaining = normalized;

  while (remaining.length > maxChars) {
    const windowSlice = remaining.slice(0, maxChars + 2);
    let splitIndex = findNaturalSplitIndex(windowSlice, maxChars);

    if (splitIndex <= 0) {
      splitIndex = maxChars;
    }

    const pageChunk = remaining.slice(0, splitIndex).trim();
    if (pageChunk) {
      pages.push(pageChunk);
    }

    remaining = remaining.slice(splitIndex).trimStart();
  }

  if (remaining.trim()) {
    pages.push(remaining.trim());
  }

  return pages;
}

function findNaturalSplitIndex(windowSlice: string, maxChars: number): number {
  const minPreferred = Math.floor(maxChars * MIN_PREFERRED_RATIO);

  // 1) Último salto de párrafo (\n\n) en [minPreferred, maxChars]
  const doubleNewline = windowSlice.lastIndexOf('\n\n', maxChars);
  if (doubleNewline >= minPreferred) {
    return doubleNewline + 2;
  }

  // 2) Último salto de línea simple (\n) en [minPreferred, maxChars]
  const singleNewline = windowSlice.lastIndexOf('\n', maxChars);
  if (singleNewline >= minPreferred) {
    return singleNewline + 1;
  }

  // 3) Último fin de oración (. ! ? seguido de espacio, salto o fin) en [minPreferred, maxChars]
  for (let i = maxChars; i >= minPreferred; i--) {
    const char = windowSlice[i - 1];
    const next = windowSlice[i];
    if ((char === '.' || char === '!' || char === '?') && (!next || /\s/.test(next))) {
      return i;
    }
  }

  // 4) Último espacio ' ' en (0, maxChars]
  const lastSpace = windowSlice.lastIndexOf(' ', maxChars);
  if (lastSpace > 0) {
    return lastSpace;
  }

  // 5) Corte forzado en maxChars
  return maxChars;
}

/**
 * Une páginas provenientes de BD (`libro_paginas`) evitando saltos artificiales
 * cuando las páginas provienen de esquemas previos (~200 chars o ~650 chars).
 */
export function joinStoryPages(
  pages: ReadonlyArray<{ numero_pagina?: number | null; contenido?: string | null }> | null | undefined,
  maxChars: number = MAX_CHARS_PER_PAGE,
): string {
  if (!Array.isArray(pages) || pages.length === 0) {
    return '';
  }

  const minPreferred = Math.floor(maxChars * MIN_PREFERRED_RATIO);
  const ordered = [...pages]
    .sort((a, b) => (a.numero_pagina ?? 0) - (b.numero_pagina ?? 0))
    .map((p) => (p.contenido ?? '').replace(/\r\n/g, '\n').trim())
    .filter(Boolean);

  if (ordered.length === 0) {
    return '';
  }

  let result = ordered[0];
  for (let i = 1; i < ordered.length; i++) {
    const prev = ordered[i - 1];
    const next = ordered[i];
    const endsSentence = /[.!?…»”"')\]]$/.test(prev);
    const isBalancedPage = prev.length >= minPreferred && prev.length <= maxChars;
    const separator = endsSentence && isBalancedPage ? '\n\n' : ' ';
    result += separator + next;
  }

  return result;
}
