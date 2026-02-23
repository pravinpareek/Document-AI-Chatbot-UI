/**
 * RAG Backend API client. Uses NEXT_PUBLIC_API_URL (default http://localhost:8000).
 */

import type {
  ApiError,
  ChatRequest,
  ChatResponse,
  HealthResponse,
  IngestResponse,
  Source,
} from "@/types/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

function getDetail(err: ApiError): string {
  if (typeof err.detail === "string") return err.detail;
  const first = Array.isArray(err.detail) ? err.detail[0] : null;
  return first?.msg ?? "Request failed";
}

/** GET /health – backend, DB, and Ollama status. 200 = ok, 503 = degraded. */
export async function getHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_URL}/health`);
  const data: HealthResponse = await res.json();
  return data;
}

/** POST /ingest – upload a single PDF (multipart/form-data, field: file). */
export async function uploadPdf(file: File): Promise<IngestResponse> {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${API_URL}/ingest`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const err: ApiError = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(getDetail(err));
  }
  return res.json();
}

/** POST /chat – non-streaming chat; returns full answer + sources. */
export async function chat(body: ChatRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err: ApiError = await res.json().catch(() => ({ detail: "Chat failed" }));
    throw new Error(getDetail(err));
  }
  return res.json();
}

/** POST /chat/stream – SSE stream: sources, then delta tokens, then done/error. */
export async function chatStream(
  body: ChatRequest,
  callbacks: {
    onSources: (sources: Source[]) => void;
    onDelta: (content: string) => void;
    onDone: (answer: string) => void;
    onError: (detail: string) => void;
  },
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch(`${API_URL}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok || !res.body) {
    callbacks.onError("Stream failed");
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      let eventType = "";
      for (const line of lines) {
        if (line.startsWith("event:")) eventType = line.slice(6).trim();
        if (line.startsWith("data:") && eventType) {
          try {
            const data = JSON.parse(line.slice(5).trim());
            if (eventType === "sources") callbacks.onSources((data as Source[]) ?? []);
            else if (eventType === "delta") callbacks.onDelta((data as { content?: string }).content ?? "");
            else if (eventType === "done") callbacks.onDone((data as { answer?: string }).answer ?? "");
            else if (eventType === "error") callbacks.onError((data as { detail?: string }).detail ?? "Unknown error");
          } catch {
            // ignore parse errors for malformed lines
          }
          eventType = "";
        }
      }
    }
  } catch (e) {
    if ((e as Error).name === "AbortError") return;
    callbacks.onError((e as Error).message ?? "Stream error");
  }
}

export { API_URL };
