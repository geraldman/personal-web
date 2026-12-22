# apps/web — Agent Instructions

Source of truth for the visual system, typography, and motion architecture: **`apps/web/DESIGN.md`**
and `apps/web/src/app/globals.css`. Keep changes aligned with the Apple Pro Kinetic v2 design system.

## Stack

- Next.js 16.2.x (App Router), React 19, TypeScript strict, Tailwind CSS v4, `motion`
  (`LazyMotion` + async `domMax` via `m.*`), `react-icons`, Resend (contact email), Cloudflare
  Turnstile, Upstash rate limiting, Supabase CMS (`src/lib/cms.ts`), `@next/mdx` + `react-markdown`,
  `clsx` + `tailwind-merge` via `cn()` in `lib/utils.ts`.
- **Strict `LazyMotion` usage:** Always import `m` from `"motion/react"` inside `<MotionProvider>`
  (`LazyMotion` with async `domMax` and `strict`). Never import full `motion.*`. Wrap root in
  `<MotionConfig reducedMotion="user">`.
- Fonts: `next/font/google` — `Instrument_Serif` (`weight: "400"`, `normal` + `italic`), `Geist`,
  and `Geist_Mono` with `display: "swap"`, imported in `src/app/layout.tsx` and mapped via
  `--font-display` / `--font-body` / `--font-code` in `globals.css`.

## Design Tokens (`src/app/globals.css`)

Dark-only Apple Pro Dark system (`color-scheme: dark`, `viewport.themeColor: "#000000"`) with a
**1-line-swappable precision accent** (`--color-accent`):

```css
--color-bg: #000000;
--color-bg-secondary: #0b0b0d;
--color-surface: #141416;
--color-surface-elevated: #1c1c1f;
--color-surface-hover: #222226;
--color-border: rgba(255, 255, 255, 0.1);
--color-border-hover: rgba(255, 255, 255, 0.22);
--color-specular-top: rgba(255, 255, 255, 0.18);
--color-glass-bg: rgba(10, 10, 12, 0.72);

--accent-brass: #d9a441;
--accent-apple-blue: #2997ff;
--accent-cobalt: #5b8def;
--color-accent: var(--accent-brass); /* swap this single line to change site-wide accent */
--color-accent-ink: #000000;
--color-accent-hover: color-mix(in srgb, var(--color-accent) 86%, white);
--color-accent-dim: color-mix(in srgb, var(--color-accent) 12%, transparent);
--color-accent-border: color-mix(in srgb, var(--color-accent) 36%, transparent);
--color-accent-glow: color-mix(in srgb, var(--color-accent) 18%, transparent);

--color-text-primary: #f5f5f7;
--color-text-secondary: #a1a1a6;
--color-text-muted: #86868b;
--color-success: #22c58b;
--color-warning: #eab308;
--color-danger: #ef4444;
```

- All 37 `--brand-*` tokens in `:root` remain load-bearing for `src/lib/techIcons.tsx`.
- Every component color uses `var(--color-*)` (never hardcoded hex in components except documented monochrome button ink `#000000`).
- `Button variant="primary"` is a monochrome white pill (`rounded-full bg-[var(--color-text-primary)] text-[#000000] hover:bg-white`); `--color-accent` is reserved for active nav underline, `NavbarProgress`, typewriter caret, active Core Stack ring, `:focus-visible`, and link hovers.
- Utility classes: `.font-display`, `.apple-surface`, `.apple-specular-top`, `.apple-glass` (Navbar, floating rail controls/pills, Core Stack floating cards, modal backdrop only), `.caret-blink`.
- No `.text-gradient`, `// label` eyebrows, fake terminals, spinning marquees, `transition-all`, or `outline-none` without `:focus-visible` replacement.

## Motion (`src/lib/motion.ts` & `src/components/motion/`)

- `src/lib/motion.ts`: `APPLE_EASE`, `APPLE_SPRING`, `VIEWPORT_ONCE`, `DURATION`.
- `src/lib/motion-features.ts`: async default export of `domMax` from `"motion/react"`.
- `MotionProvider.tsx`: `<MotionConfig reducedMotion="user"><LazyMotion features={loadMotionFeatures} strict>`.
- Primitives: `RoleTypewriter.tsx` (`data-role-typewriter`, zero-CLS grid sizer, `sr-only` `"Software & Security Engineer"`, reduced-motion static fallback), `Reveal.tsx` (`RevealMask`, `RevealFade`), `ParallaxFrame.tsx`, `SpotlightSurface.tsx`.

## Shell & Navigation

- `Navbar.tsx` is a sticky `52px` `.apple-glass` topbar (`border-b border-[var(--color-border)]`, never `overflow-hidden`) with centered sentence-case links, sliding `m.span layoutId="nav-active-indicator"` (`data-nav-active-line`, `-bottom-px z-10 h-[2px]`), right pill CTA (`Get in touch ↗` → `/#contact`), frosted mobile drawer, and `NavbarProgress.tsx` (`<Suspense>`).
- `layout.tsx` loads `Instrument_Serif`, `Geist`, and `Geist_Mono`, wraps `<Navbar />`, `<main id="main-content">`, and `<Footer />` in `<MotionProvider>`, provides a skip-to-content link, valid `/assets/logo.png` icon metadata, and `<Analytics />` inside `<body>`.
- `Footer.tsx` renders brand wordmark, copyright, social links, and `tabular-nums` commit SHA on `#000000`.

## Layout & Key Components

- `shared/`: `SectionHeader.tsx` (`Instrument Serif` + optional italic `accentWord` + `RevealMask`), `PageHeader.tsx` (`Instrument Serif` `h1` + `RevealMask`), `EditorialRail.tsx` (horizontal CSS `scroll-snap` shelf with frosted circular `44×44` Prev/Next controls and auto-hidden overflow controls).
- `ui/`: `Button.tsx` (monochrome white primary pill, frosted outlined pill, ghost link), `ModalShell.tsx` (`m.div` fade/scale `rounded-3xl` `.apple-surface` dialog with `Escape` close, scroll lock, and focus restoration), `ProjectCard.tsx`, `ProjectCardSkeleton.tsx`, `ProjectDetailsOverlay.tsx`, `CertificateCard.tsx`, `CertificateDetailsOverlay.tsx`, `ExperienceDetailsOverlay.tsx`, `ContactVerificationModal.tsx`, `StackFilterDropdown.tsx` (frosted `.apple-glass` listbox, `#projects-stack-filter`, keyboard nav), `TechIcon.tsx`, `Turnstile.tsx`.
- `sections/`: `HeroSection.tsx` (asymmetric 2-col editorial hero with `<RoleTypewriter>`, `ParallaxFrame` dark-studio portrait vignette, and full-width bottom 4-stat `dl` trust band from `getStatTicker`), `AboutSection.tsx` (Apple Bento layout with `SpotlightSurface` tiles and 2×2 principles grid — no duplicate stat strip), `ProjectsPreviewSection.tsx` (Selected builds rail), `CertificatesSection.tsx` (Certifications rail / balanced 2-col), `SkillsSection.tsx` (sliding `layoutId="skills-category-pill"` tabs + sculpted circular logos + frosted `.apple-glass` floating project cards linking `and N more…` to `/projects?tech=<key>`, reused on `/` and `/about`), `ProjectsGrid.tsx` (`layoutId="projects-category-pill"` + URL-synced `?tech=`), `CertificatesGrid.tsx` (`layoutId="certificates-category-pill"`), `DetailedAboutSection.tsx`, `ContactSection.tsx`.

## CMS, Data & Blog Contracts (Preserve)

- Supabase CMS loaders + fallbacks live in `src/lib/cms.ts` and `src/lib/cms-fallback.ts`,
  revalidated via `src/app/api/revalidate/route.ts`.
- `useOverlayHistory` (`src/hooks/useOverlayHistory.ts`) syncs project, certificate, and
  experience modals with browser history so Back closes the open overlay.
- Blog posts live as `.md` files in `src/content/blog/`, parsed by `src/lib/blog.ts` and rendered
  with `src/mdx-components.tsx` (preserving `<68ch` reading measure and `375px` mobile safety).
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
