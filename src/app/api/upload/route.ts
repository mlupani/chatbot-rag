import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { chunkText } from '@/lib/utils/chunking'
import { generateEmbeddings } from '@/lib/utils/embeddings'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'No se proporcionó ningún archivo' },
        { status: 400 }
      )
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Solo se permiten archivos PDF' },
        { status: 400 }
      )
    }

    // Leer el contenido del PDF
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    
    // Importación dinámica para pdf-parse v2.4.5
    // La nueva versión usa una clase PDFParse que debe instanciarse
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PDFParse } = require('pdf-parse')
    
    // Crear instancia de PDFParse con el buffer
    const parser = new PDFParse({ data: buffer })
    
    // Obtener el texto del PDF primero
    const textResult = await parser.getText()
    // Extraer solo los datos primitivos que necesitamos inmediatamente
    const text = String(textResult.text || '')
    const numpages = Number(textResult.total || textResult.pages?.length || 0)
    
    // Obtener información básica del PDF de forma segura (solo campos primitivos)
    let info: Record<string, unknown> = { total: numpages }
    try {
      const infoResult = await parser.getInfo()
      // Extraer solo campos básicos y serializables del objeto info
      if (infoResult.info) {
        const pdfInfo = infoResult.info as Record<string, unknown>
        // Solo extraer valores primitivos
        const safeInfo: Record<string, unknown> = {
          total: Number(infoResult.total || numpages)
        }
        
        // Agregar campos de texto de forma segura
        if (typeof pdfInfo.Title === 'string') safeInfo.title = pdfInfo.Title
        if (typeof pdfInfo.Author === 'string') safeInfo.author = pdfInfo.Author
        if (typeof pdfInfo.Subject === 'string') safeInfo.subject = pdfInfo.Subject
        if (typeof pdfInfo.Creator === 'string') safeInfo.creator = pdfInfo.Creator
        if (typeof pdfInfo.Producer === 'string') safeInfo.producer = pdfInfo.Producer
        
        // Manejar fechas de forma segura
        if (pdfInfo.CreationDate instanceof Date) {
          safeInfo.creationDate = pdfInfo.CreationDate.toISOString()
        } else if (pdfInfo.CreationDate) {
          safeInfo.creationDate = String(pdfInfo.CreationDate)
        }
        
        if (pdfInfo.ModDate instanceof Date) {
          safeInfo.modDate = pdfInfo.ModDate.toISOString()
        } else if (pdfInfo.ModDate) {
          safeInfo.modDate = String(pdfInfo.ModDate)
        }
        
        info = safeInfo
      }
    } catch (infoError) {
      // Si falla obtener info, usar solo el número de páginas
      console.warn('Error obteniendo info del PDF:', infoError)
    }
    
    // Limpiar recursos
    await parser.destroy()

    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: 'El PDF no contiene texto extraíble' },
        { status: 400 }
      )
    }

    // Crear documento en la base de datos
    const { data: document, error: docError } = await supabaseAdmin
      .from('documents')
      .insert({
        filename: file.name,
        metadata: {
          pages: numpages,
          info
        }
      })
      .select()
      .single()

    if (docError || !document) {
      return NextResponse.json(
        { error: 'Error al crear el documento en la base de datos' },
        { status: 500 }
      )
    }

    // Dividir el texto en chunks
    const chunks = chunkText(text, 1000, 200)
    
    if (chunks.length === 0) {
      // Si no hay chunks, eliminar el documento y retornar error
      await supabaseAdmin
        .from('documents')
        .delete()
        .eq('id', document.id)
      
      return NextResponse.json(
        { error: 'No se pudieron crear chunks del texto' },
        { status: 400 }
      )
    }

    // Generar embeddings para todos los chunks
    const embeddings = await generateEmbeddings(chunks)
    
    if (embeddings.length !== chunks.length) {
      // Si los embeddings no coinciden, eliminar el documento
      await supabaseAdmin
        .from('documents')
        .delete()
        .eq('id', document.id)
      
      return NextResponse.json(
        { error: 'Error al generar embeddings para los chunks' },
        { status: 500 }
      )
    }

    // Insertar chunks con embeddings en la base de datos
    const chunksToInsert = chunks.map((content, index) => ({
      document_id: document.id,
      content,
      chunk_index: index,
      embedding: embeddings[index]
    }))

    // Insertar en lotes para evitar problemas con muchos chunks
    const batchSize = 100
    let insertedCount = 0
    
    for (let i = 0; i < chunksToInsert.length; i += batchSize) {
      const batch = chunksToInsert.slice(i, i + batchSize)
      const { error: chunkError } = await supabaseAdmin
        .from('document_chunks')
        .insert(batch)

      if (chunkError) {
        console.error('Error insertando batch de chunks:', chunkError)
        // Si hay error, eliminar el documento creado y los chunks ya insertados
        await supabaseAdmin
          .from('document_chunks')
          .delete()
          .eq('document_id', document.id)
        
        await supabaseAdmin
          .from('documents')
          .delete()
          .eq('id', document.id)

        return NextResponse.json(
          { error: `Error al insertar chunks en la base de datos: ${chunkError.message}` },
          { status: 500 }
        )
      }
      
      insertedCount += batch.length
    }
    
    console.log(`Insertados ${insertedCount} chunks para el documento ${document.id}`)

    return NextResponse.json({
      success: true,
      documentId: document.id,
      filename: file.name,
      chunksCount: chunks.length
    })
  } catch (error) {
    console.error('Error procesando PDF:', error)
    return NextResponse.json(
      { error: 'Error al procesar el PDF' },
      { status: 500 }
    )
  }
}
