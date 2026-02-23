import Link from "next/link";

export default function HomePage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-semibold text-zinc-100 mb-2">
        Document RAG Chat
      </h1>
      <p className="text-zinc-400 mb-8">
        Upload PDFs and ask questions. Answers are grounded in your documents.
      </p>
      <nav className="flex gap-4">
        <Link
          href="/upload"
          className="rounded-lg bg-violet-600 hover:bg-violet-500 text-white px-4 py-2 font-medium transition"
        >
          Upload PDF
        </Link>
        <Link
          href="/chat"
          className="rounded-lg border border-zinc-600 hover:border-zinc-500 text-zinc-300 px-4 py-2 font-medium transition"
        >
          Chat
        </Link>
      </nav>
    </main>
  );
}
