"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FileUp, Search, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, apiFetch, apiUpload } from "@/lib/api";
import { normalizeDocument, normalizeDocuments } from "@/lib/normalize";
import type { DocumentItem } from "@/lib/types";
import { fileExtension, formatBytes, formatDate } from "@/lib/utils";

const ALLOWED = [".pdf", ".docx", ".txt"];

export default function DocumentsPage() {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    const data = await apiFetch<unknown>(`/api/documents?${params.toString()}`);
    setDocs(normalizeDocuments(data));
  }, [q, status]);

  useEffect(() => {
    void load().catch((err) =>
      setError(err instanceof ApiError ? err.message : "Failed to load documents"),
    );
  }, [load]);

  useEffect(() => {
    const hasProcessing = docs.some((d) => d.status === "processing" || d.status === "uploading");
    if (!hasProcessing) return;
    const id = setInterval(() => {
      void load().catch(() => undefined);
    }, 2500);
    return () => clearInterval(id);
  }, [docs, load]);

  async function uploadFiles(files: FileList | File[]) {
    setError(null);
    for (const file of Array.from(files)) {
      const ext = fileExtension(file.name);
      if (!ALLOWED.includes(ext)) {
        setError(`Unsupported file type: ${file.name}`);
        continue;
      }
      const form = new FormData();
      form.append("file", file);
      setProgress(0);
      try {
        const created = await apiUpload("/api/documents/upload", form, {
          onProgress: setProgress,
        });
        setDocs((prev) => [normalizeDocument(created), ...prev]);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : `Upload failed for ${file.name}`);
      } finally {
        setProgress(null);
      }
    }
    await load().catch(() => undefined);
  }

  async function removeDoc(id: string) {
    if (!confirm("Delete this document and all associated data?")) return;
    await apiFetch(`/api/documents/${id}`, { method: "DELETE" });
    setDocs((prev) => prev.filter((d) => d.id !== id));
  }

  const filteredLabel = useMemo(
    () => `${docs.length} document${docs.length === 1 ? "" : "s"}`,
    [docs.length],
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Library</p>
          <h1 className="mt-2 text-3xl font-semibold">Documents</h1>
          <p className="mt-2 text-muted-foreground">{filteredLabel}</p>
        </div>
        <label className="inline-flex">
          <input
            type="file"
            className="hidden"
            accept=".pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            multiple
            onChange={(e) => e.target.files && void uploadFiles(e.target.files)}
          />
          <Button asChild>
            <span>
              <Upload className="h-4 w-4" /> Choose files
            </span>
          </Button>
        </label>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files?.length) void uploadFiles(e.dataTransfer.files);
        }}
        className={`rounded-[16px] border border-dashed p-10 text-center transition-colors ${
          dragOver ? "border-primary bg-[#ececff]" : "border-border bg-secondary/40"
        }`}
      >
        <FileUp className="mx-auto h-8 w-8 text-primary" />
        <p className="mt-3 font-medium">Drag and drop PDF, DOCX, or TXT</p>
        <p className="mt-1 text-sm text-muted-foreground">Max 20MB per file. Processing runs asynchronously.</p>
        {progress != null && (
          <div className="mx-auto mt-4 h-2 max-w-sm overflow-hidden rounded-full bg-white">
            <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search filename"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          className="h-11 rounded-[12px] border border-input bg-white px-3 text-sm"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="ready">Ready</option>
          <option value="processing">Processing</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="overflow-hidden rounded-[16px] border border-border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary/60 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Filename</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Size</th>
              <th className="px-4 py-3 font-medium">Uploaded</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Version</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody>
            {docs.map((doc) => (
              <tr key={doc.id} className="border-t border-border">
                <td className="px-4 py-3">
                  <Link href={`/documents/${doc.id}`} className="font-medium hover:text-primary">
                    {doc.name}
                  </Link>
                </td>
                <td className="px-4 py-3 uppercase text-muted-foreground">
                  {fileExtension(doc.name).replace(".", "") || "—"}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{formatBytes(doc.sizeBytes)}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDate(doc.createdAt)}</td>
                <td className="px-4 py-3">
                  <Badge
                    variant={
                      doc.status === "ready"
                        ? "success"
                        : doc.status === "failed"
                          ? "destructive"
                          : "warning"
                    }
                  >
                    {doc.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">v{doc.versionNumber ?? 1}</td>
                <td className="px-4 py-3 text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => void removeDoc(doc.id)}
                    aria-label={`Delete ${doc.name}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </td>
              </tr>
            ))}
            {docs.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  No documents yet. Upload your first file above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
