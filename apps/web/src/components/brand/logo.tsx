import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  variant = "ink",
  className,
}: {
  href?: string | null;
  variant?: "ink" | "white";
  className?: string;
}) {
  const src =
    variant === "white" ? "/brand/virallens-56.svg" : "/brand/virallens-56-ink.svg";
  const img = (
    // Official ViralLens SVGs — use <img> to avoid Next image SVG restrictions.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="Virallens" width={140} height={38} className={cn("h-8 w-auto", className)} />
  );
  if (!href) return img;
  return (
    <Link href={href} className="inline-flex items-center" aria-label="Virallens home">
      {img}
    </Link>
  );
}
