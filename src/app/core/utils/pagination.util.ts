export const MAX_CHARS_PER_PAGE = 650;

/**
 * Divide el texto de un cuento en páginas de máximo `maxChars` caracteres (por defecto 650),
 * respetando cortes naturales (saltos de línea, signos de puntuación o espacios entre palabras)
 * de forma coherente con la paginación del backend `yoyeBack`.
 */
export function paginateStoryText(rawText: string, maxChars: number = MAX_CHARS_PER_PAGE): string[] {
  const normalized = (rawText ?? '').replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return [];
  }

  const pages: string[] = [];
  let remaining = normalized;

  while (remaining.length > maxChars) {
    const windowSlice = remaining.slice(0, maxChars + 1);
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
  const minPreferred = Math.floor(maxChars * 0.45);

  // 1. Corte preferido por salto de párrafo (\n\n)
  const doubleNewline = windowSlice.lastIndexOf('\n\n', maxChars);
  if (doubleNewline >= minPreferred) {
    return doubleNewline + 2;
  }

  // 2. Corte por salto de línea simple (\n)
  const singleNewline = windowSlice.lastIndexOf('\n', maxChars);
  if (singleNewline >= minPreferred) {
    return singleNewline + 1;
  }

  // 3. Corte por fin de oración (. ! ?)
  for (let i = maxChars; i >= minPreferred; i--) {
    const char = windowSlice[i - 1];
    const next = windowSlice[i];
    if ((char === '.' || char === '!' || char === '?') && (!next || /\s/.test(next))) {
      return i;
    }
  }

  // 4. Corte por espacio entre palabras
  const lastSpace = windowSlice.lastIndexOf(' ', maxChars);
  if (lastSpace > 0) {
    return lastSpace;
  }

  // 5. Corte duro si una sola palabra supera el límite
  return maxChars;
}
