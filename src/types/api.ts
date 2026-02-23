/**
 * RAG Backend API types – single source of truth for the UI.
 * Backend: FastAPI; no auth. Base URL from NEXT_PUBLIC_API_URL (default http://localhost:8000).
 */

// Ingest
export interface IngestResponse {
  document_id: string;
  file_name: string;
  chunks_created: number;
  status: string;
}

// Chat
export interface ChatRequest {
  session_id: string;
  message: string;
  document_filter?: string | null;
}

export interface Source {
  file_name: string;
  page: number;
  content: string;
}

export interface ChatResponse {
  answer: string;
  sources: Source[];
}

// Health
export interface HealthResponse {
  status: "ok" | "degraded";
  database: "up" | "down";
  ollama: "up" | "down";
  faiss_loaded: boolean;
}

// API error (4xx/5xx)
export interface ApiError {
  detail: string | { msg?: string; loc?: unknown[] }[];
}
