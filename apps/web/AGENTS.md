# apps/web — Agent Instructions

Source of truth for the visual system and interaction patterns: **`apps/web/DESIGN.md`** and
`apps/web/src/app/globals.css`. Do not drift back to the pre-redesign glass/glow/Framer Motion
system.

## Stack

- Next.js 16.2.x (App Router), React 19, TypeScript strict, Tailwind CSS v4, `react-icons`,
  Resend (contact email), Cloudflare Turnstile, Upstash rate limiting, Supabase CMS (`src/lib/cms.ts`),
  `@next/mdx` + `react-markdown`, `clsx` + `tailwind-merge` via `cn()` in `lib/utils.ts`.
- **No `framer-motion` and no `geist` npm package.** Motion is pure CSS-first (compositor-only
  `transform`/`opacity`), honoring `prefers-reduced-motion`.
- Fonts: `next/font/google` — `Geist` and `Geist_Mono` with `display: "swap"`, imported in
  `src/app/layout.tsx` and mapped via `--font-body` / `--font-code` in `globals.css`.

## Design Tokens (`src/app/globals.css`)

Dark-only monochrome editorial system (`color-scheme: dark`, `viewport.themeColor: "#09090b"`) with
a **1-line-swappable deliberate accent** (`--color-accent`):

```css
--color-bg: #09090b;
--color-bg-secondary: #0f0f12;
--color-surface: #141418;
--color-surface-hover: #1b1b21;
--color-border: rgba(255, 255, 255, 0.1);
--color-border-hover: rgba(255, 255, 255, 0.22);

--accent-brass: #d9a441;
--accent-cobalt: #5b8def;
--color-accent: var(--accent-brass); /* swap this single line to change site-wide accent */
--color-accent-ink: #09090b;
--color-accent-hover: color-mix(in srgb, var(--color-accent) 86%, white);
--color-accent-dim: color-mix(in srgb, var(--color-accent) 12%, transparent);
--color-accent-border: color-mix(in srgb, var(--color-accent) 36%, transparent);

--color-text-primary: #f4f4f1;
--color-text-secondary: #a8a8a3;
--color-text-muted: #787873;
--color-success: #22c58b;
--color-warning: #eab308;
--color-danger: #ef4444;
```

- All 37 `--brand-*` tokens in `:root` remain load-bearing for `src/lib/techIcons.tsx`.
- Every component color uses `var(--color-*)` (never hardcoded hex in components).
- No `.glass`, `.glow`, `.text-gradient`, `// label` eyebrows, fake terminals, spinning marquees,
  `transition-all`, or `outline-none` without `:focus-visible` replacement.

## Shell & Navigation

- `Navbar.tsx` is an instant sticky 52px topbar (`border-b border-[var(--color-border)]`) with
  sentence-case 15px links, a 2px active accent underline, accessible mobile drawer, and
  `NavbarProgress.tsx` (2px accent bottom-border route-loading progress bar wrapped in `<Suspense>`).
- `layout.tsx` provides a skip-to-content link targeting `<main id="main-content">`, valid
  `/assets/logo.png` icon metadata, and `<Analytics />` inside `<body>`.
- `Footer.tsx` renders brand wordmark, copyright, social links, and `tabular-nums` commit SHA.

## Layout & Key Components

- `shared/`: `SectionHeader.tsx`, `PageHeader.tsx`, `EditorialRail.tsx` (horizontal CSS
  `scroll-snap` shelf with exact card-stride Prev/Next stepping, clamped `[0, maxScroll]`,
  `snap-proximity`, and auto-hidden controls when no overflow).
- `ui/`: `Button.tsx`, `ModalShell.tsx` (flat portal dialog with `overscroll-behavior: contain`,
  `Escape` close, scroll lock, and focus restoration), `ProjectCard.tsx`, `ProjectCardSkeleton.tsx`,
  `ProjectDetailsOverlay.tsx`, `CertificateCard.tsx`, `CertificateDetailsOverlay.tsx`,
  `ExperienceDetailsOverlay.tsx`, `ContactVerificationModal.tsx`, `StackFilterDropdown.tsx`
  (custom keyboard-accessible tech dropdown with brand logos), `TechIcon.tsx`, `Turnstile.tsx`.
- `sections/`: `HeroSection.tsx` (2-col editorial hero with portrait), `AboutSection.tsx`
  (compact 2-col bio + 2x2 Engineering principles + full-width 4-stat bar),
  `ProjectsPreviewSection.tsx` (Selected builds horizontal rail), `CertificatesSection.tsx`
  (Certifications rail / balanced 2-col), `SkillsSection.tsx` (domain-filterable circular logo
  cluster via `lib/skill-categories.ts` with zero-blur scoped-dim floating project cards linking
  `and N more…` to `/projects?tech=<key>`, reused on both `/` and `/about`),
  `ProjectsGrid.tsx` (category + URL-synced `?tech=` stack filter wrapped in `<Suspense>` on
  `/projects` so the route stays static ISR), `CertificatesGrid.tsx`, `DetailedAboutSection.tsx`,
  `ContactSection.tsx`.

## CMS, Data & Blog Contracts (Preserve)

- Supabase CMS loaders + fallbacks live in `src/lib/cms.ts` and `src/lib/cms-fallback.ts`,
  revalidated via `src/app/api/revalidate/route.ts`.
- `useOverlayHistory` (`src/hooks/useOverlayHistory.ts`) syncs project, certificate, and
  experience modals with browser history so Back closes the open overlay.
- Blog posts live as `.md` files in `src/content/blog/`, parsed by `src/lib/blog.ts` and rendered
  with `src/mdx-components.tsx`.
- Contact form keeps Resend server action (`lib/resend.ts`), Cloudflare Turnstile modal,
  Upstash rate limiting, and honeypot validation.

## Standing Rules

- Run npm commands strictly inside `apps/web` (`npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`).
- **Remote CI only by default:** `.github/workflows/ci.yml` runs unit tests, `tsc --noEmit`,
  full `eslint`, offline-fallback `next build`, and the Playwright desktop/mobile smoke suite
  (`e2e/smoke.spec.ts`) with screenshot artifacts on every pushed branch and PR. **Do NOT run local
  tests, builds, dev/prod servers, or Playwright** unless the user explicitly requests it.
- Never commit `.env*` or add AI attribution in repo-visible content.
- Keep `min-h-[44px]` touch targets and visible `:focus-visible` rings on all interactive controls.
