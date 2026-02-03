# Configuración del Proyecto RAG

## Variables de Entorno

Crea un archivo `.env.local` en la raíz del proyecto con las siguientes variables:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# OpenAI
OPENAI_API_KEY=your-openai-api-key
```

## Configuración de Supabase

### 1. Crear proyecto en Supabase

1. Ve a [supabase.com](https://supabase.com) y crea un nuevo proyecto
2. Anota la URL del proyecto y las claves (anon key y service role key)

### 2. Habilitar extensión pgvector

En el SQL Editor de Supabase, ejecuta:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### 3. Ejecutar migración

Ejecuta el archivo `supabase/migrations/001_create_documents_table.sql` en el SQL Editor de Supabase. Esto creará:

- Tabla `documents` para almacenar información de los PDFs
- Tabla `document_chunks` para almacenar los chunks con embeddings
- Función `match_document_chunks` para búsqueda vectorial

### 4. Configurar Row Level Security (RLS)

Por seguridad, configura RLS en las tablas. En el SQL Editor:

```sql
-- Habilitar RLS en las tablas
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;

-- Política para permitir lectura (ajusta según tus necesidades)
CREATE POLICY "Allow read access" ON documents FOR SELECT USING (true);
CREATE POLICY "Allow read access" ON document_chunks FOR SELECT USING (true);

-- Política para permitir inserción (solo desde el servidor con service role key)
-- Nota: Las inserciones se hacen desde el servidor con service role key, así que estas políticas son opcionales
```

## Uso

1. **Subir PDFs**: Ve a `/upload` y sube un archivo PDF
2. **Chat**: Ve a `/chat` y haz preguntas sobre los documentos subidos

## Notas

- Los embeddings se generan usando `text-embedding-3-small` de OpenAI (1536 dimensiones)
- Los chunks tienen un tamaño de 1000 caracteres con un overlap de 200 caracteres
- La búsqueda vectorial usa cosine similarity con un threshold de 0.7
