# ViralLens Document Chat — Design System

**Source of truth:** Live site inspection of [https://www.virallens.com/](https://www.virallens.com/) on 2026-05-13 via browser CSS computed styles and `:root` custom properties.

Values marked **Verified** were read directly from the production stylesheet / computed DOM. Values marked **Application adaptation** are intentional SaaS-product choices inspired by the brand, not claimed as official marketing tokens.

---

## Brand assets (verified)

| Asset | Path / URL | Notes |
|-------|------------|-------|
| Wordmark (32px) | `/logos/virallens-32.svg` | White fill paths — for dark / hero surfaces |
| Wordmark (56px) | `/logos/virallens-56.svg` | White fill paths |
| Favicon | `/favicon.ico` | Copied to `docs/brand/` |
| Local copies | `docs/brand/*` | Saved for offline / product use |

**Application adaptation:** An ink (`#191919`) wordmark variant is generated for light app chrome because the official SVGs are white-only.

---

## Typography (verified)

| Token | Value | Confidence |
|-------|-------|------------|
| Primary UI font | `Inter` (variable, weights 100–900) | **Verified** via `@font-face` + computed `font-family: inter, "inter Fallback"` |
| Secondary / display option | `Be Vietnam` (400 / 500 / 600 / 700) | **Verified** via `@font-face` (`--font-be-vietnam`) |
| Fallback | Arial / system sans | **Verified** as `"inter Fallback"` |
| Body size | `16px` / line-height `24px` (1.5) | **Verified** |
| Weights used on site | 400, 500, 600 | **Verified** |
| CTA letter-spacing | `2px` (`--tracking-eyebrow`) | **Verified** |
| CTA text transform | `uppercase` | **Verified** on primary CTAs |

**Product choice:** App UI uses **Inter** via `next/font/google` (same family; we do not redistribute ViralLens-hosted font files). Be Vietnam is reserved for optional marketing moments on the landing page.

---

## Color tokens (verified from CSS variables)

| Token | Hex / value | Role | Confidence |
|-------|-------------|------|------------|
| `--color-brand` / `--primary` | `#0000FF` (`#00f`) | Brand blue / primary actions | **Verified** |
| `--color-ink` / `--foreground` | `#191919` | Primary text | **Verified** |
| `--color-white` / `--background` | `#FFFFFF` | Primary surface | **Verified** |
| `--color-cream` / `--accent` / `--secondary` | `#FFF9EE` | Soft secondary surface / muted fills | **Verified** |
| `--color-line` / `--border` | `#D9D9D9` | Borders | **Verified** |
| `--color-coral` / `--destructive` | `#FB6443` | Destructive / error accent | **Verified** |
| `--color-indigo` | `#3201C6` | Chart / accent support | **Verified** |
| `--color-violet` | `#7C2AE8` | Chart / accent support | **Verified** |
| `--color-iris` | `#3533CD` | Chart / accent support | **Verified** |
| Primary foreground on brand | `#FFFFFF` | Text on blue buttons | **Verified** |
| CTA pill fill (hero) | `rgb(255, 249, 238)` = `#FFF9EE` | Cream pills on dark hero | **Verified** |
| Menu border (hero) | white @ 40% opacity | Icon button ring | **Verified** |

### Application semantic map

| Semantic | Value | Notes |
|----------|-------|-------|
| `bg.primary` | `#FFFFFF` | App canvas |
| `bg.secondary` | `#FFF9EE` | Sidebars, muted panels |
| `bg.inverse` | `#0A0A12` | Landing hero approximation (**Application adaptation** — marketing hero uses photographic nebula imagery, not a flat hex) |
| `text.primary` | `#191919` | Body / headings |
| `text.secondary` | `#5C5C5C` | **Application adaptation** — muted labels (not on marketing `:root`) |
| `text.inverse` | `#FFFFFF` | On dark / brand surfaces |
| `accent.brand` | `#0000FF` | Links, primary buttons, focus rings |
| `border.default` | `#D9D9D9` | Dividers, inputs |
| `success` | `#1B7F4E` | **Application adaptation** — no success token on marketing site |
| `error` | `#FB6443` | Maps to verified coral / destructive |
| `warning` | `#C47A12` | **Application adaptation** |

---

## Radius, spacing, shadow (verified + adapted)

| Token | Value | Confidence |
|-------|-------|------------|
| `--radius` / md | `12px` | **Verified** |
| `--radius-card` | `16px` | **Verified** |
| `--radius-pill` | `60px` | **Verified** (CTAs) |
| `--radius-panel` | `40px` | **Verified** |
| Spacing unit | `--spacing: 0.25rem` | **Verified** |
| Shadows | Prefer none / hairline borders | Marketing site uses minimal shadow; **Application adaptation:** `0 1px 2px rgba(25,25,25,0.06)` for elevated interactive cards only |

---

## Motion (verified)

| Token | Value |
|-------|-------|
| `--ease-glide` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Default transition | `0.15s` / `cubic-bezier(0.4, 0, 0.2, 1)` |

Product UI uses restrained transitions (opacity / color / 150–200ms). No decorative infinite animations in core workflows.

---

## Component patterns for the SaaS product

Inspired by ViralLens, **not** a clone of the marketing layout:

1. **Light, editorial product chrome** — white canvas, cream secondary surfaces, ink text, pure blue accents.
2. **Uppercase micro-labels** with `2px` tracking for section eyebrows and primary CTAs.
3. **Pill CTAs** for primary marketing / empty-state actions; `12px` radius for forms and dense controls.
4. **Subtle borders** over heavy shadows.
5. **Cards** only where they group interactive content (document rows, citation panels) — avoid dashboard clutter.
6. Lucide icons only (no emoji as UI icons).

---

## Accessibility

- Body text on white: `#191919` on `#FFFFFF` — strong contrast (**Verified** pairing).
- Brand blue buttons use white text.
- Focus rings use `--ring: #0000FF`.
- Do not place cream text on cream backgrounds; secondary text uses the adapted muted ink `#5C5C5C`.
