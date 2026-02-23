# Document RAG Chat UI

Next.js (React) UI for the RAG backend. Upload PDFs, chat over them with optional streaming and document filtering.

## Setup

1. Copy env and set backend URL:
   ```bash
   cp .env.example .env.local
   # Edit .env.local: NEXT_PUBLIC_API_URL=http://localhost:8000
   ```
2. Install and run:
   ```bash
   npm install
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000). Ensure the RAG backend is running (e.g. `http://localhost:8000`).

## API reference

- **Base URL:** `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`). No auth.
- **Endpoints:** `GET /health`, `POST /ingest` (PDF), `POST /chat`, `POST /chat/stream` (SSE).
- Types and client live in `src/types/api.ts` and `src/lib/api.ts`. See backend API docs for request/response shapes.

## Features

- **Health:** Banner when backend is degraded (DB or Ollama down).
- **Upload:** PDF upload (max 50 MB); success shows `document_id` and chunks; documents are available in Chat as filters.
- **Chat:** Same `session_id` per conversation (stored in localStorage). Optional document filter dropdown (from ingested docs). Toggle streaming vs one-shot; sources shown per reply.
