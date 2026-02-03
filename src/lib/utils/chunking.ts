/**
 * Divide un texto en chunks de tamaño específico con overlap
 */
export function chunkText(
  text: string,
  chunkSize: number = 1000,
  overlap: number = 200
): string[] {
  // Validar parámetros
  if (chunkSize <= 0) {
    throw new Error('chunkSize debe ser mayor que 0')
  }
  if (overlap < 0 || overlap >= chunkSize) {
    throw new Error('overlap debe ser mayor o igual a 0 y menor que chunkSize')
  }
  
  // Limitar el tamaño máximo del texto para evitar problemas de memoria
  const MAX_TEXT_LENGTH = 10_000_000 // 10 millones de caracteres
  if (text.length > MAX_TEXT_LENGTH) {
    console.warn(`Texto muy grande (${text.length} caracteres), truncando a ${MAX_TEXT_LENGTH}`)
    text = text.slice(0, MAX_TEXT_LENGTH)
  }
  
  const chunks: string[] = []
  let start = 0
  const maxChunks = 10000 // Límite máximo de chunks para evitar arrays demasiado grandes
  
  while (start < text.length && chunks.length < maxChunks) {
    const end = Math.min(start + chunkSize, text.length)
    const chunk = text.slice(start, end).trim()
    
    if (chunk.length > 0) {
      chunks.push(chunk)
    }
    
    // Calcular el siguiente start, asegurándose de avanzar
    const nextStart = end - overlap
    if (nextStart <= start) {
      // Si no avanzamos, forzar el avance para evitar bucles infinitos
      start = end
    } else {
      start = nextStart
    }
  }
  
  if (chunks.length >= maxChunks) {
    console.warn(`Se alcanzó el límite máximo de chunks (${maxChunks})`)
  }

  return chunks
}
