import Link from "next/link";
import {
  FileSearch,
  Lock,
  MessageSquareText,
  ShieldCheck,
  Upload,
  Search,
  Quote,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

const steps = [
  {
    step: "01",
    icon: Upload,
    title: "Upload privately",
    body: "Add PDF, DOCX, or TXT. Files stay in your account — never shared across users.",
  },
  {
    step: "02",
    icon: Search,
    title: "Retrieve with evidence",
    body: "We search only your active document versions so answers stay grounded in what you uploaded.",
  },
  {
    step: "03",
    icon: Quote,
    title: "Ask with citations",
    body: "Every reply can point back to a page and excerpt you can open — no invented sources.",
  },
];

const pillars = [
  {
    icon: MessageSquareText,
    title: "Plain-language Q&A",
    body: "Ask follow-ups across one file or your full library.",
  },
  {
    icon: FileSearch,
    title: "Traceable citations",
    body: "Claims map to retrieved chunks — page, excerpt, open in viewer.",
  },
  {
    icon: Lock,
    title: "Private by default",
    body: "HTTP-only sessions and ownership checks on every query.",
  },
  {
    icon: ShieldCheck,
    title: "Version-safe answers",
    body: "A new file activates only after processing succeeds.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Logo />
          <nav className="flex items-center gap-2 sm:gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild variant="cta" size="sm">
              <Link href="/signup">Get started</Link>
            </Button>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 grid-fade opacity-50" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-6 pb-16 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-20 lg:pt-16">
          <div className="animate-fade-up">
            <p className="eyebrow text-primary">ViralLens Document Chat</p>
            <h1 className="mt-4 max-w-xl font-display text-[2.35rem] font-semibold leading-[1.12] tracking-tight text-ink sm:text-5xl">
              Ask your private documents.
              <span className="mt-1 block text-primary">See where every answer came from.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              Upload contracts, policies, and manuals. Get grounded answers with
              openable citations — built so a wrong answer is worse than no answer.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild variant="cta" size="xl">
                <Link href="/signup">Get started</Link>
              </Button>
              <Button asChild variant="cta-outline" size="xl">
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
            <p className="mt-5 text-xs text-muted-foreground">
              PDF · DOCX · TXT · Per-user isolation · Version-safe retrieval
            </p>
          </div>

          <div
            className="animate-fade-up rounded-[20px] border border-border bg-white p-2 shadow-[var(--shadow-hairline)]"
            style={{ animationDelay: "80ms" }}
          >
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <span className="h-2 w-2 rounded-full bg-primary" />
              <span className="text-xs font-medium uppercase tracking-[2px] text-muted-foreground">
                Live answer preview
              </span>
            </div>
            <div className="space-y-4 bg-secondary/80 p-5">
              <div className="rounded-[12px] border border-border bg-white px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-[1.5px] text-muted-foreground">
                  You asked
                </p>
                <p className="mt-1.5 text-sm font-medium text-ink">
                  What is the refund window?
                </p>
              </div>
              <div className="rounded-[12px] border border-border bg-white px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-[1.5px] text-primary">
                  Assistant
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink">
                  Customers may request a refund within{" "}
                  <span className="font-medium">30 days</span> of purchase when
                  the product is unused.
                </p>
                <div className="mt-3 rounded-[10px] border border-primary/20 bg-primary/[0.04] px-3 py-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[1.5px] text-primary">
                    Citation
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Policy.pdf · page 2 · “refund within 30 days of purchase…”
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
        <div className="max-w-2xl">
          <p className="eyebrow text-primary">How it works</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink">
            Upload. Retrieve. Answer with evidence.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Three steps from file to a decision you can verify — no shared corpus,
            no silent mixing of document versions.
          </p>
        </div>
        <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
          {steps.map((item) => (
            <div key={item.step} className="relative">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                  {item.step}
                </span>
                <item.icon className="h-4 w-4 text-primary" aria-hidden />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-secondary/70">
        <div className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow text-primary">Built for trust</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink">
              What early users said they need — designed in.
            </h2>
          </div>
          <div className="mt-10 grid gap-px overflow-hidden rounded-[16px] border border-border bg-border md:grid-cols-2 lg:grid-cols-4">
            {pillars.map((f) => (
              <div key={f.title} className="bg-white p-6">
                <f.icon className="h-5 w-5 text-primary" aria-hidden />
                <h3 className="mt-4 font-semibold text-ink">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {f.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
          <div>
            <p className="eyebrow text-primary">Security & privacy</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink">
              Built for documents you would not paste into a public chatbot.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Identity comes from the server session. Retrieval and deletion stay
              scoped to the owner — including chunks and stored files.
            </p>
            <Button asChild variant="cta" size="lg" className="mt-8">
              <Link href="/signup">Create your account</Link>
            </Button>
          </div>
          <ul className="space-y-0 divide-y divide-border rounded-[16px] border border-border bg-white">
            {[
              "HTTP-only sessions and bcrypt password hashing",
              "Per-user isolation on documents, chunks, and conversations",
              "Uploaded text treated as untrusted (prompt-injection aware)",
              "Delete removes metadata, embeddings, and stored files",
            ].map((item) => (
              <li
                key={item}
                className="flex gap-3 px-5 py-4 text-sm leading-relaxed text-ink"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="border-t border-border bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Logo variant="white" />
            <p className="mt-3 max-w-sm text-sm text-white/60">
              Take-home product demo — chat with private documents, with citations
              you can verify.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:items-end">
            <a
              href="https://www.virallens.com/"
              className="text-sm text-white/80 hover:text-white"
              target="_blank"
              rel="noreferrer"
            >
              virallens.com
            </a>
            <p className="text-xs text-white/45">
              © {new Date().getFullYear()} Virallens Advertising Pvt. Ltd.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
