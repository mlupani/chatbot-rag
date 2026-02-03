import { streamText, convertToModelMessages, type UIMessage } from 'ai'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import { supabaseAdmin } from '@/lib/supabase/server'
import { generateEmbedding } from '@/lib/utils/embeddings'

// Crear cliente Ollama para modelos de lenguaje (chat)
// Usamos 127.0.0.1 en lugar de localhost para evitar problemas con IPv6 en Windows
const ollamaChat = createOpenAICompatible({
  name: 'ollama-chat',
  baseURL: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434/v1',
  apiKey: 'ollama' // Ollama no requiere una key real
})

export async function POST(request: Request) {
  try {
    const { messages }: { messages: UIMessage[] } = await request.json()

    if (!messages || messages.length === 0) {
      return new Response('No se proporcionaron mensajes', { status: 400 })
    }

    // Obtener el último mensaje del usuario
    const lastMessage = messages[messages.length - 1]
    // Extraer el texto del mensaje (puede estar en parts o content)
    let userMessage = ''
    if (lastMessage.parts) {
      const textPart = lastMessage.parts.find(part => part.type === 'text')
      userMessage = textPart?.text || ''
    } else {
      userMessage = (lastMessage as { content?: string }).content || ''
    }

    if (!userMessage) {
      return new Response('El mensaje está vacío', { status: 400 })
    }

    // Generar embedding para la consulta del usuario
    const queryEmbedding = await generateEmbedding(userMessage)
    console.log('Embedding generado:', {
      length: queryEmbedding.length,
      firstFew: queryEmbedding.slice(0, 5)
    })

    // Verificar si hay chunks en la base de datos
    const { count: totalChunks } = await supabaseAdmin
      .from('document_chunks')
      .select('*', { count: 'exact', head: true })
    
    console.log('Total de chunks en la base de datos:', totalChunks)

    // Buscar chunks similares en la base de datos
    // Reducimos el threshold a 0.3 para Ollama (los embeddings pueden tener similitudes más bajas)
    const { data: similarChunks, error } = await supabaseAdmin.rpc(
      'match_document_chunks',
      {
        query_embedding: queryEmbedding,
        match_threshold: 0.3, // Reducido de 0.7 a 0.3 para Ollama
        match_count: 5
      }
    )

    if (error) {
      console.error('Error buscando chunks:', error)
    }

    console.log('Chunks similares encontrados:', {
      count: similarChunks?.length || 0,
      chunks: similarChunks?.map((chunk: { content: string; similarity: number }) => ({
        contentPreview: chunk.content.substring(0, 100),
        similarity: chunk.similarity
      }))
    })

    // Construir el contexto con los chunks encontrados
    let context = ''
    if (similarChunks && similarChunks.length > 0) {
      context = similarChunks
        .map((chunk: { content: string }) => chunk.content)
        .join('\n\n')
    }

    console.log('Contexto construido:', {
      isEmpty: !context,
      length: context.length,
      preview: context.substring(0, 200)
    })

    // Crear el prompt del sistema con el contexto
    const systemPrompt = `Eres un asistente útil que responde preguntas basándote en el contexto proporcionado.
Si la información no está en el contexto, di que no tienes esa información disponible.
Responde siempre en español de manera clara y concisa.

Contexto:
${context || 'No hay contexto disponible todavía. Puedes responder preguntas generales.'}`

    // Generar respuesta usando Ollama (modelo gratuito)
    // Modelos disponibles: llama3, llama3.1, mistral, phi3, gemma2, etc.
    const chatModel = process.env.OLLAMA_CHAT_MODEL || 'llama3'
    const result = streamText({
      model: ollamaChat(chatModel),
      system: systemPrompt,
      messages: await convertToModelMessages(messages)
    })

    return result.toUIMessageStreamResponse()
  } catch (error) {
    console.error('Error en el chat:', error)
    return new Response('Error al procesar la solicitud', { status: 500 })
  }
}
