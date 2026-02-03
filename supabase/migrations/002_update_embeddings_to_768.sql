-- Migración para cambiar las dimensiones de embeddings de 1536 (OpenAI) a 768 (Ollama nomic-embed-text)

-- Eliminar el índice existente
DROP INDEX IF EXISTS document_chunks_embedding_idx;

-- Eliminar la función existente
DROP FUNCTION IF EXISTS match_document_chunks(vector(1536), float, int);

-- Eliminar los embeddings existentes ya que no son compatibles con las nuevas dimensiones
-- Si necesitas conservar los datos, haz un backup antes de ejecutar esta migración
DELETE FROM document_chunks;

-- Cambiar el tipo de la columna embedding a 768 dimensiones
ALTER TABLE document_chunks 
ALTER COLUMN embedding TYPE vector(768);

-- Recrear el índice con las nuevas dimensiones
CREATE INDEX IF NOT EXISTS document_chunks_embedding_idx 
ON document_chunks 
USING hnsw (embedding vector_cosine_ops);

-- Recrear la función para buscar chunks similares con 768 dimensiones
CREATE OR REPLACE FUNCTION match_document_chunks(
  query_embedding vector(768),
  match_threshold float DEFAULT 0.7,
  match_count int DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  document_id UUID,
  content TEXT,
  chunk_index INTEGER,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    document_chunks.id,
    document_chunks.document_id,
    document_chunks.content,
    document_chunks.chunk_index,
    1 - (document_chunks.embedding <=> query_embedding) as similarity
  FROM document_chunks
  WHERE 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
  ORDER BY document_chunks.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
