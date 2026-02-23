"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { chat, chatStream } from "@/lib/api";
import { getStoredDocs } from "@/lib/storage";
import type { ChatRequest, Source } from "@/types/api";

const SESSION_KEY = "rag_chat_session_id";

function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export default function ChatPage() {
  const [sessionId] = useState(getSessionId);
  const [docs] = useState(getStoredDocs);
  const [documentFilter, setDocumentFilter] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [useStream, setUseStream] = useState(true);
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; text: string; sources?: Source[] }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(async () => {
    const msg = input.trim();
    if (!msg || streaming) return;

    setError(null);
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: msg }]);

    const body: ChatRequest = {
      session_id: sessionId,
      message: msg,
      document_filter: documentFilter ?? undefined,
    };

    if (useStream) {
      setStreaming(true);
      abortRef.current = new AbortController();
      let streamed = "";
      setMessages((prev) => [...prev, { role: "assistant", text: "" }]);

      await chatStream(
        body,
        {
          onSources: (sources) => {
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === "assistant") next[next.length - 1] = { ...last, sources };
              return next;
            });
          },
          onDelta: (content) => {
            streamed += content;
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === "assistant") next[next.length - 1] = { ...last, text: streamed };
              return next;
            });
          },
          onDone: (answer) => {
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === "assistant") next[next.length - 1] = { ...last, text: answer };
              return next;
            });
          },
          onError: (detail) => setError(detail),
        },
        abortRef.current.signal
      );
      setStreaming(false);
      abortRef.current = null;
    } else {
      setStreaming(true);
      try {
        const res = await chat(body);
        setMessages((prev) => [...prev, { role: "assistant", text: res.answer, sources: res.sources }]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Chat failed");
      } finally {
        setStreaming(false);
      }
    }
  }, [input, streaming, sessionId, documentFilter, useStream]);

  const stopStream = useCallback(() => {
    if (abortRef.current) abortRef.current.abort();
  }, []);

  return (
    <main className="max-w-3xl mx-auto px-4 py-8 flex flex-col min-h-[80vh]">
      <div className="mb-4 flex items-center justify-between">
        <Link href="/" className="text-zinc-400 hover:text-zinc-200 text-sm">
          ← Home
        </Link>
        <label className="flex items-center gap-2 text-sm text-zinc-400">
          <input
            type="checkbox"
            checked={useStream}
            onChange={(e) => setUseStream(e.target.checked)}
            disabled={streaming}
          />
          Use streaming
        </label>
      </div>

      <h1 className="text-xl font-semibold text-zinc-100 mb-4">Chat</h1>

      {docs.length > 0 && (
        <div className="mb-4">
          <label className="text-sm text-zinc-400 block mb-1">Restrict to document (optional)</label>
          <select
            value={documentFilter ?? ""}
            onChange={(e) => setDocumentFilter(e.target.value || null)}
            className="bg-zinc-800 border border-zinc-600 rounded px-3 py-2 text-zinc-200 text-sm w-full max-w-md"
          >
            <option value="">All documents</option>
            {docs.map((d) => (
              <option key={d.document_id} value={d.document_id}>
                {d.file_name}
              </option>
            ))}
          </select>
          <p className="text-xs text-zinc-500 mt-1">
            Documents appear here after you upload them on the Upload page.
          </p>
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-4 mb-6">
        {messages.length === 0 && (
          <p className="text-zinc-500 text-sm">Send a message to start. Same session_id is used for follow-ups.</p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={
              m.role === "user"
                ? "ml-auto max-w-[85%] rounded-lg bg-violet-600/30 px-4 py-2 text-zinc-100"
                : "rounded-lg bg-zinc-800/60 px-4 py-3 text-zinc-200 whitespace-pre-wrap"
            }
          >
            {m.text}
            {m.sources && m.sources.length > 0 && (
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-zinc-400 hover:text-zinc-300">Sources</summary>
                <ul className="mt-2 space-y-2 list-none pl-0">
                  {m.sources.map((s, j) => (
                    <li key={j} className="border-l-2 border-zinc-600 pl-3 py-1">
                      <span className="text-zinc-500">{s.file_name} (p.{s.page})</span>
                      <p className="text-zinc-400 mt-0.5">{s.content}</p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-500/15 text-red-300 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your documents..."
          className="flex-1 rounded-lg bg-zinc-800 border border-zinc-600 px-4 py-2 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
          disabled={streaming}
        />
        {streaming ? (
          <button
            type="button"
            onClick={stopStream}
            className="rounded-lg bg-red-600/80 hover:bg-red-600 text-white px-4 py-2 font-medium"
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:pointer-events-none text-white px-4 py-2 font-medium"
          >
            Send
          </button>
        )}
      </form>
    </main>
  );
}
