"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { normalizeConversations } from "@/lib/normalize";
import type { Conversation } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

export default function ChatIndexPage() {
  const router = useRouter();
  const [items, setItems] = useState<Conversation[]>([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    void apiFetch<unknown>("/api/chat/conversations")
      .then((data) => setItems(normalizeConversations(data)))
      .catch(() => setItems([]));
  }, []);

  async function create() {
    setCreating(true);
    try {
      const created = await apiFetch<{ id: string }>("/api/chat/conversations", {
        method: "POST",
        body: {},
      });
      router.push(`/chat/${created.id}`);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-up">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Assistant</p>
          <h1 className="mt-2 text-3xl font-semibold">Chat</h1>
          <p className="mt-2 text-muted-foreground">
            Ask questions grounded in your active document versions.
          </p>
        </div>
        <Button onClick={() => void create()} disabled={creating}>
          <MessageSquarePlus className="h-4 w-4" />
          {creating ? "Creating…" : "New conversation"}
        </Button>
      </div>
      <ul className="divide-y divide-border rounded-[16px] border border-border bg-white">
        {items.map((c) => (
          <li key={c.id}>
            <Link href={`/chat/${c.id}`} className="block px-5 py-4 hover:bg-secondary/40">
              <p className="font-medium">{c.title}</p>
              <p className="text-xs text-muted-foreground">{timeAgo(c.updatedAt)}</p>
            </Link>
          </li>
        ))}
        {items.length === 0 && (
          <li className="px-5 py-12 text-center text-sm text-muted-foreground">
            No conversations yet. Start one to query your documents.
          </li>
        )}
      </ul>
    </div>
  );
}
