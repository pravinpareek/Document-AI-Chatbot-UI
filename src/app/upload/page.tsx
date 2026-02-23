"use client";

import { useState } from "react";
import Link from "next/link";
import { uploadPdf } from "@/lib/api";
import { addStoredDoc } from "@/lib/storage";
import type { IngestResponse } from "@/types/api";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<IngestResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const data = await uploadPdf(file);
      setResult(data);
      addStoredDoc(data.document_id, data.file_name);
      setFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-xl mx-auto px-4 py-12">
      <div className="mb-6">
        <Link href="/" className="text-zinc-400 hover:text-zinc-200 text-sm">
          ← Home
        </Link>
      </div>
      <h1 className="text-xl font-semibold text-zinc-100 mb-4">Upload PDF</h1>
      <p className="text-zinc-400 text-sm mb-6">
        Max 50 MB. Only PDFs are accepted. After upload you can filter chat to this document.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="sr-only">Choose PDF</span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="block w-full text-sm text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-violet-600 file:text-white file:font-medium hover:file:bg-violet-500"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setFile(f ?? null);
              setError(null);
              setResult(null);
            }}
            disabled={loading}
          />
        </label>
        <button
          type="submit"
          disabled={!file || loading}
          className="rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:pointer-events-none text-white px-4 py-2 font-medium transition"
        >
          {loading ? "Uploading…" : "Upload"}
        </button>
      </form>

      {error && (
        <div className="mt-4 p-3 rounded-lg bg-red-500/15 text-red-300 text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-6 p-4 rounded-lg bg-zinc-800/80 border border-zinc-700">
          <p className="text-green-400 text-sm font-medium mb-1">Uploaded</p>
          <p className="text-zinc-300 text-sm">File: {result.file_name}</p>
          <p className="text-zinc-400 text-sm">Chunks: {result.chunks_created}</p>
          <p className="text-zinc-500 text-xs mt-2 font-mono break-all">
            document_id: {result.document_id}
          </p>
          <p className="text-zinc-500 text-xs mt-1">
            Use this ID in Chat as document filter to restrict answers to this doc.
          </p>
        </div>
      )}
    </main>
  );
}
