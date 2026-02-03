# Configuración de Ollama para Embeddings

Este proyecto usa Ollama para generar embeddings de forma gratuita usando modelos locales.

## Instalación de Ollama

1. Descarga e instala Ollama desde: https://ollama.com/download
2. Asegúrate de que Ollama esté corriendo (debería iniciarse automáticamente)

## Descargar los modelos necesarios

### Modelo de embeddings (para procesar PDFs)

Ejecuta uno de estos comandos para descargar el modelo de embeddings:

```bash
# Opción 1: nomic-embed-text (recomendado, 768 dimensiones)
ollama pull nomic-embed-text

# Opción 2: bge-small (768 dimensiones)
ollama pull bge-small

# Opción 3: bge-base (768 dimensiones)
ollama pull bge-base

# Opción 4: bge-large (1024 dimensiones - requiere migración adicional)
ollama pull bge-large
```

### Modelo de chat (para conversaciones)

Ejecuta uno de estos comandos para descargar el modelo de chat:

```bash
# Opción 1: llama3 (recomendado, 8B parámetros, ~4.7GB)
ollama pull llama3

# Opción 2: llama3.1 (versión mejorada, 8B parámetros, ~4.7GB)
ollama pull llama3.1

# Opción 3: mistral (7B parámetros, ~4.1GB)
ollama pull mistral

# Opción 4: phi3 (3.8B parámetros, ~2.3GB - más ligero)
ollama pull phi3

# Opción 5: gemma2 (2B parámetros, ~1.4GB - muy ligero)
ollama pull gemma2
```

## Configuración

Las variables de entorno ya están configuradas en `.env`:

```env
OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
OLLAMA_EMBEDDING_MODEL=nomic-embed-text
OLLAMA_CHAT_MODEL=llama3
```

Si usas un servidor Ollama remoto, cambia `OLLAMA_BASE_URL` a la URL de tu servidor.

## Aplicar migración de base de datos

Antes de usar Ollama, necesitas aplicar la migración que cambia las dimensiones de embeddings de 1536 (OpenAI) a 768 (Ollama):

```bash
# Si usas Supabase CLI
supabase migration up

# O aplica manualmente la migración desde el dashboard de Supabase
# Archivo: supabase/migrations/002_update_embeddings_to_768.sql
```

**Nota importante**: Esta migración eliminará los embeddings existentes. Si tienes datos importantes, haz un backup primero.

## Verificar que Ollama funciona

### Probar embeddings

```bash
curl http://127.0.0.1:11434/api/embeddings -d '{
  "model": "nomic-embed-text",
  "prompt": "Hello world"
}'
```

Deberías recibir un array de números (el embedding vector).

### Probar chat

```bash
curl http://127.0.0.1:11434/v1/chat/completions -d '{
  "model": "llama3",
  "messages": [{"role": "user", "content": "Hola, ¿cómo estás?"}]
}'
```

Deberías recibir una respuesta del modelo.

## Modelos disponibles

### Modelos de embeddings

- **nomic-embed-text**: 768 dimensiones, recomendado para la mayoría de casos
- **bge-small**: 768 dimensiones, más rápido pero menos preciso
- **bge-base**: 768 dimensiones, balance entre velocidad y precisión
- **bge-large**: 1024 dimensiones, más preciso pero más lento (requiere cambiar dimensiones a 1024)

### Modelos de chat

- **llama3**: 8B parámetros (~4.7GB), buen balance calidad/velocidad
- **llama3.1**: 8B parámetros (~4.7GB), versión mejorada de llama3
- **mistral**: 7B parámetros (~4.1GB), muy bueno para español
- **phi3**: 3.8B parámetros (~2.3GB), ligero y rápido
- **gemma2**: 2B parámetros (~1.4GB), muy ligero pero menos preciso

**Recomendación**: Para empezar, usa `llama3` para chat y `nomic-embed-text` para embeddings.
