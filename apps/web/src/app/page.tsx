import Link from "next/link";
import { FileSearch, Lock, MessageSquareText, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild variant="cta" size="sm" className="hidden sm:inline-flex">
            <Link href="/signup">Get started</Link>
          </Button>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 grid-fade opacity-70" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div className="animate-fade-up">
            <p className="eyebrow text-primary">Document intelligence</p>
            <h1 className="mt-4 max-w-xl font-display text-4xl font-semibold tracking-tight text-ink md:text-5xl">
              Chat with your documents. Trust every answer.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              ViralLens Document Chat turns private PDFs, DOCX, and text files into a
              grounded assistant — with citations you can open, version-safe retrieval,
              and ownership isolation by design.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="cta" size="xl">
                <Link href="/signup">Start free</Link>
              </Button>
              <Button asChild variant="cta-cream" size="xl">
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          </div>
          <div className="rounded-[24px] border border-border bg-white p-6 shadow-[var(--shadow-hairline)] animate-fade-up">
            <p className="eyebrow">Product preview</p>
            <div className="mt-4 space-y-3 rounded-[16px] bg-secondary p-4 text-sm">
              <p className="font-medium">What is the refund window?</p>
              <p className="text-muted-foreground">
                According to Policy.pdf (page 2), customers may request a refund within
                30 days of purchase when the product is unused.
              </p>
              <div className="rounded-[12px] border border-border bg-white p-3 text-xs">
                <p className="font-medium text-primary">Citation</p>
                <p className="mt-1 text-muted-foreground">
                  Policy.pdf · p.2 · “refund within 30 days of purchase…”
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <p className="eyebrow text-primary">How it works</p>
        <h2 className="mt-3 text-3xl font-semibold">Upload. Process. Ask with evidence.</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              title: "1. Upload privately",
              body: "Drag in PDF, DOCX, or TXT. Files stay in private storage scoped to your account.",
            },
            {
              title: "2. Grounded retrieval",
              body: "We chunk, embed, and search only your active document versions with pgvector.",
            },
            {
              title: "3. Cited answers",
              body: "Responses stream with server-validated citations — page, excerpt, and open-in-viewer.",
            },
          ].map((item) => (
            <div key={item.title} className="rounded-[16px] border border-border p-6">
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-secondary/60">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-20 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: MessageSquareText,
              title: "Natural-language Q&A",
              body: "Ask follow-ups across one document or your whole library.",
            },
            {
              icon: FileSearch,
              title: "Traceable citations",
              body: "Every claim is tied to retrieved chunks — not invented pages.",
            },
            {
              icon: Lock,
              title: "Private by default",
              body: "Session cookies, ownership checks, and no shared corpora.",
            },
            {
              icon: ShieldCheck,
              title: "Version safety",
              body: "New uploads activate only after processing succeeds.",
            },
          ].map((f) => (
            <div key={f.title} className="rounded-[16px] border border-border bg-white p-5">
              <f.icon className="h-5 w-5 text-primary" />
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <p className="eyebrow text-primary">Security & privacy</p>
        <h2 className="mt-3 max-w-2xl text-3xl font-semibold">
          Built for documents you would not paste into a public chatbot.
        </h2>
        <ul className="mt-6 max-w-2xl space-y-2 text-muted-foreground">
          <li>HTTP-only sessions and bcrypt password hashing.</li>
          <li>Per-user isolation on every document, chunk, and conversation query.</li>
          <li>Uploaded text treated as untrusted — prompt-injection aware system prompts.</li>
          <li>Deletion removes metadata, chunks, embeddings, and stored files.</li>
        </ul>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 md:flex-row md:items-center md:justify-between">
          <Logo />
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Virallens Advertising Pvt. Ltd. Take-home product demo.
          </p>
          <a
            href="https://www.virallens.com/"
            className="text-sm text-primary hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            virallens.com
          </a>
        </div>
      </footer>
    </div>
  );
}
