"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FileUp, MessageSquarePlus } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import {
  normalizeConversations,
  normalizeDocuments,
  normalizeStats,
} from "@/lib/normalize";
import type { Conversation, DocumentItem, DocumentStats } from "@/lib/types";
import { formatDate, timeAgo } from "@/lib/utils";

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DocumentStats | null>(null);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [chats, setChats] = useState<Conversation[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const dash = await apiFetch<{
          stats: unknown;
          recentDocuments: unknown;
          recentConversations: unknown;
        }>("/api/documents/dashboard");
        setStats(normalizeStats(dash.stats ?? dash));
        setDocs(normalizeDocuments(dash.recentDocuments));
        setChats(normalizeConversations(dash.recentConversations));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      }
    })();
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-8 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="mt-2 text-3xl font-semibold">Welcome{user ? `, ${user.name.split(" ")[0]}` : ""}</h1>
          <p className="mt-2 text-muted-foreground">
            Upload documents, then ask questions with citations you can verify.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/documents">
              <FileUp className="h-4 w-4" /> Upload document
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/chat">
              <MessageSquarePlus className="h-4 w-4" /> Start new chat
            </Link>
          </Button>
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total documents", value: stats?.total ?? "—" },
          { label: "Processed", value: stats?.processed ?? "—" },
          { label: "Processing", value: stats?.processing ?? "—" },
          { label: "Failed", value: stats?.failed ?? "—" },
        ].map((card) => (
          <div key={card.label} className="rounded-[16px] border border-border bg-white p-5">
            <p className="eyebrow">{card.label}</p>
            <p className="mt-3 text-3xl font-semibold tabular-nums">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[16px] border border-border bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent documents</h2>
            <Link href="/documents" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-border">
            {docs.length === 0 && (
              <li className="py-6 text-sm text-muted-foreground">No documents yet.</li>
            )}
            {docs.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <Link href={`/documents/${doc.id}`} className="truncate font-medium hover:text-primary">
                    {doc.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">{formatDate(doc.createdAt)}</p>
                </div>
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
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[16px] border border-border bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent conversations</h2>
            <Link href="/chat" className="text-sm text-primary hover:underline">
              Open chat
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-border">
            {chats.length === 0 && (
              <li className="py-6 text-sm text-muted-foreground">No conversations yet.</li>
            )}
            {chats.map((chat) => (
              <li key={chat.id} className="py-3">
                <Link href={`/chat/${chat.id}`} className="font-medium hover:text-primary">
                  {chat.title}
                </Link>
                <p className="text-xs text-muted-foreground">{timeAgo(chat.updatedAt)}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
