import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center px-4">
      <main className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Chatbot RAG
          </h1>
          <p className="text-xl text-gray-600">
            Sistema de chat con Retrieval-Augmented Generation usando Vercel AI SDK y Supabase
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Link
            href="/upload"
            className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow"
          >
            <div className="text-center">
              <div className="text-4xl mb-4">📄</div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                Subir Documentos
              </h2>
              <p className="text-gray-600">
                Sube archivos PDF para procesarlos y crear embeddings vectoriales
              </p>
            </div>
          </Link>

          <Link
            href="/chat"
            className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow"
          >
            <div className="text-center">
              <div className="text-4xl mb-4">💬</div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                Chat
              </h2>
              <p className="text-gray-600">
                Conversa con el asistente usando los documentos subidos como contexto
              </p>
            </div>
          </Link>
        </div>
      </main>
    </div>
  )
}
