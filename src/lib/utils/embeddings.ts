import { embedMany } from 'ai'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'

// Crear cliente compatible con OpenAI para Ollama
// Ollama expone un endpoint compatible con OpenAI en /v1/embeddings
// Usamos 127.0.0.1 en lugar de localhost para evitar problemas con IPv6 en Windows
const ollama = createOpenAICompatible({
  name: 'ollama',
  baseURL: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434/v1',
  apiKey: 'ollama' // Ollama no requiere una key real, pero algunos clientes la necesitan
})

/**
 * Genera embeddings para un texto usando Ollama (modelo gratuito)
 * Modelos disponibles: nomic-embed-text, bge-small, bge-base, bge-large, etc.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const { embeddings } = await embedMany({
    model: ollama.embeddingModel(
      process.env.OLLAMA_EMBEDDING_MODEL || 'nomic-embed-text'
    ),
    values: [text]
  })

  return embeddings[0]
}

/**
 * Genera embeddings para múltiples textos usando Ollama (modelo gratuito)
 * Modelos disponibles: nomic-embed-text, bge-small, bge-base, bge-large, etc.
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const { embeddings } = await embedMany({
    model: ollama.embeddingModel(
      process.env.OLLAMA_EMBEDDING_MODEL || 'nomic-embed-text'
    ),
    values: texts
  })

  return embeddings
}
