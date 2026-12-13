"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Eraser, Send, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError, apiFetch, apiStream } from "@/lib/api";
import {
  normalizeCitation,
  normalizeConversationDetail,
  normalizeDocuments,
  normalizeMessage,
} from "@/lib/normalize";
import type { ChatMessage, Citation, DocumentItem } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function ChatConversationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [title, setTitle] = useState("Conversation");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void (async () => {
      const detail = normalizeConversationDetail(
        await apiFetch<unknown>(`/api/chat/conversations/${params.id}`),
      );
      setTitle(detail.conversation.title);
      setMessages(detail.messages);
      setSelectedDocs(detail.conversation.documentIds);
      const list = normalizeDocuments(await apiFetch<unknown>("/api/documents?status=ready"));
      setDocs(list);
    })().catch((err) =>
      setError(err instanceof ApiError ? err.message : "Failed to load conversation"),
    );
  }, [params.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const readyDocs = useMemo(() => docs.filter((d) => d.status === "ready"), [docs]);

  async function onSend(e: FormEvent) {
    e.preventDefault();
    const content = input.trim();
    if (!content || busy) return;
    setInput("");
    setBusy(true);
    setError(null);

    const userMsg: ChatMessage = {
      id: `local-user-${Date.now()}`,
      role: "user",
      content,
      citations: [],
      createdAt: new Date().toISOString(),
    };
    const assistantId = `local-assistant-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      {
        id: assistantId,
        role: "assistant",
        content: "",
        citations: [],
        createdAt: new Date().toISOString(),
        streaming: true,
      },
    ]);

    try {
      let citations: Citation[] = [];
      const result = await apiStream(
        `/api/chat/conversations/${params.id}/messages`,
        {
          content,
          documentIds: selectedDocs.length ? selectedDocs : undefined,
        },
        (msg) => {
          if (msg.event === "token") {
            try {
              const parsed = JSON.parse(msg.data) as { token?: string };
              if (parsed.token) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: m.content + parsed.token }
                      : m,
                  ),
                );
              }
            } catch {
              /* ignore */
            }
          }
          if (msg.event === "done") {
            try {
              const parsed = JSON.parse(msg.data) as {
                answer?: string;
                citations?: unknown[];
                assistantMessageId?: string;
              };
              citations = (parsed.citations ?? [])
                .map(normalizeCitation)
                .filter((c): c is Citation => !!c);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? normalizeMessage({
                        id: parsed.assistantMessageId ?? assistantId,
                        role: "assistant",
                        content: parsed.answer ?? m.content,
                        citations,
                      })
                    : m,
                ),
              );
            } catch {
              /* ignore */
            }
          }
          if (msg.event === "error") {
            try {
              const parsed = JSON.parse(msg.data) as { message?: string };
              setError(parsed.message ?? "Chat failed");
            } catch {
              setError("Chat failed");
            }
          }
        },
      );

      if (result.json) {
        const parsed = result.json as {
          answer?: string;
          citations?: unknown[];
          assistantMessageId?: string;
        };
        citations = (parsed.citations ?? [])
          .map(normalizeCitation)
          .filter((c): c is Citation => !!c);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? normalizeMessage({
                  id: parsed.assistantMessageId ?? assistantId,
                  role: "assistant",
                  content: parsed.answer ?? m.content,
                  citations,
                })
              : m,
          ),
        );
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to send message");
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, streaming: false, error: "Failed to generate answer" }
            : m,
        ),
      );
    } finally {
      setBusy(false);
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m)),
      );
    }
  }

  async function clearMessages() {
    await apiFetch(`/api/chat/conversations/${params.id}/messages`, { method: "DELETE" });
    setMessages([]);
  }

  async function removeConversation() {
    if (!confirm("Delete this conversation?")) return;
    await apiFetch(`/api/chat/conversations/${params.id}`, { method: "DELETE" });
    router.push("/chat");
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-6xl flex-col gap-4 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Conversation</p>
          <h1 className="text-2xl font-semibold">{title}</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => void clearMessages()}>
            <Eraser className="h-4 w-4" /> Clear
          </Button>
          <Button variant="outline" size="sm" onClick={() => void removeConversation()}>
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>
      </div>

      <div className="rounded-[16px] border border-border bg-white p-3">
        <p className="mb-2 text-xs font-medium uppercase tracking-[2px] text-muted-foreground">
          Document filter
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={selectedDocs.length === 0 ? "default" : "outline"}
            onClick={() => setSelectedDocs([])}
          >
            All ready docs
          </Button>
          {readyDocs.map((d) => {
            const on = selectedDocs.includes(d.id);
            return (
              <Button
                key={d.id}
                size="sm"
                variant={on ? "default" : "outline"}
                onClick={() =>
                  setSelectedDocs((prev) =>
                    on ? prev.filter((id) => id !== d.id) : [...prev, d.id],
                  )
                }
              >
                {d.name}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto rounded-[16px] border border-border bg-white p-4 scrollbar-thin">
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              "max-w-3xl rounded-[16px] px-4 py-3 text-sm",
              m.role === "user" ? "ml-auto bg-primary text-white" : "bg-secondary text-foreground",
            )}
          >
            <p className={cn(m.streaming && "stream-caret", "whitespace-pre-wrap")}>{m.content}</p>
            {m.insufficientEvidence && (
              <p className="mt-2 text-xs opacity-80">Insufficient evidence in uploaded documents.</p>
            )}
            {m.citations?.length > 0 && (
              <div className="mt-3 space-y-2">
                {m.citations.map((c) => (
                  <Link
                    key={c.chunkId}
                    href={`/documents/${c.documentId}?page=${c.pageNumber ?? 1}`}
                    className="block rounded-[12px] border border-border bg-white p-3 text-foreground hover:border-primary"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="brand">{c.documentName}</Badge>
                      {c.pageNumber != null && <Badge>p. {c.pageNumber}</Badge>}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground line-clamp-3">{c.excerpt}</p>
                  </Link>
                ))}
              </div>
            )}
            {m.error && <p className="mt-2 text-xs text-destructive">{m.error}</p>}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <form onSubmit={onSend} className="flex gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void onSend(e as unknown as FormEvent);
            }
          }}
          rows={2}
          placeholder="Ask a question about your documents…"
          className="min-h-[52px] flex-1 resize-none rounded-[12px] border border-input bg-white px-3 py-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button type="submit" disabled={busy || !input.trim()} className="self-end">
          <Send className="h-4 w-4" />
          Send
        </Button>
      </form>
    </div>
  );
}
