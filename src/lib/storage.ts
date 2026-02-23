const DOCS_KEY = "rag_ingested_docs";

export interface StoredDoc {
  document_id: string;
  file_name: string;
}

export function getStoredDocs(): StoredDoc[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(DOCS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addStoredDoc(document_id: string, file_name: string): void {
  const docs = getStoredDocs();
  if (docs.some((d) => d.document_id === document_id)) return;
  docs.push({ document_id, file_name });
  localStorage.setItem(DOCS_KEY, JSON.stringify(docs));
}
