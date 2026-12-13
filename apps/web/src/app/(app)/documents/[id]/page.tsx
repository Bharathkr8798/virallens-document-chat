"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError, apiFetch, apiUpload, resolveApiUrl } from "@/lib/api";
import { normalizeDocument, normalizePreview } from "@/lib/normalize";
import type { DocumentItem, PreviewInfo } from "@/lib/types";
import { formatBytes, formatDateTime } from "@/lib/utils";

export default function DocumentDetailPage() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const page = Number(search.get("page") ?? "1") || 1;
  const [doc, setDoc] = useState<DocumentItem | null>(null);
  const [preview, setPreview] = useState<PreviewInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const data = await apiFetch<unknown>(`/api/documents/${params.id}`);
    setDoc(normalizeDocument(data));
    try {
      const meta = await apiFetch<unknown>(`/api/documents/${params.id}/preview-meta`);
      setPreview(normalizePreview(meta));
    } catch {
      setPreview(null);
    }
  }, [params.id]);

  useEffect(() => {
    void load().catch((err) =>
      setError(err instanceof ApiError ? err.message : "Failed to load document"),
    );
  }, [load]);

  async function onVersion(file: File) {
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      await apiUpload(`/api/documents/${params.id}/versions`, form);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Version upload failed");
    } finally {
      setUploading(false);
    }
  }

  if (!doc && !error) {
    return <div className="skeleton h-40 w-full max-w-4xl" />;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-up">
      <Link href="/documents" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to library
      </Link>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {doc && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Document</p>
              <h1 className="mt-2 text-3xl font-semibold">{doc.name}</h1>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge variant={doc.status === "ready" ? "success" : doc.status === "failed" ? "destructive" : "warning"}>
                  {doc.status}
                </Badge>
                <Badge>v{doc.versionNumber ?? 1}</Badge>
                <Badge variant="default">{formatBytes(doc.sizeBytes)}</Badge>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Uploaded {formatDateTime(doc.createdAt)}
                {doc.pageCount ? ` · ${doc.pageCount} pages` : ""}
              </p>
              {doc.errorMessage && (
                <p className="mt-2 text-sm text-destructive">{doc.errorMessage}</p>
              )}
            </div>
            <label>
              <input
                type="file"
                className="hidden"
                accept=".pdf,.docx,.txt"
                disabled={uploading}
                onChange={(e) => e.target.files?.[0] && void onVersion(e.target.files[0])}
              />
              <Button asChild variant="secondary" disabled={uploading}>
                <span>
                  <Upload className="h-4 w-4" />
                  {uploading ? "Uploading…" : "Upload new version"}
                </span>
              </Button>
            </label>
          </div>

          <section className="rounded-[16px] border border-border bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Preview</h2>
              <p className="text-xs text-muted-foreground">Cited page hint: {page}</p>
            </div>
            {preview?.url ? (
              doc.mimeType.includes("pdf") || preview.mimeType?.includes("pdf") ? (
                <iframe
                  title="PDF preview"
                  src={`${resolveApiUrl(preview.url)}#page=${page}`}
                  className="h-[70vh] w-full rounded-[12px] border border-border"
                />
              ) : (
                <iframe
                  title="Document preview"
                  src={resolveApiUrl(preview.url)}
                  className="h-[70vh] w-full rounded-[12px] border border-border bg-secondary"
                />
              )
            ) : (
              <p className="py-16 text-center text-sm text-muted-foreground">
                Preview available after processing completes.
              </p>
            )}
          </section>

          <section className="rounded-[16px] border border-border bg-white p-5">
            <h2 className="font-semibold">Versions</h2>
            <ul className="mt-4 divide-y divide-border">
              {doc.versions.map((v) => (
                <li key={v.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium">
                      Version {v.versionNumber}
                      {v.isActive ? " · active" : ""}
                    </p>
                    <p className="text-muted-foreground">{formatDateTime(v.createdAt)}</p>
                  </div>
                  <Badge variant={v.status === "ready" ? "success" : v.status === "failed" ? "destructive" : "warning"}>
                    {v.status}
                  </Badge>
                </li>
              ))}
              {doc.versions.length === 0 && (
                <li className="py-4 text-sm text-muted-foreground">No version history yet.</li>
              )}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
