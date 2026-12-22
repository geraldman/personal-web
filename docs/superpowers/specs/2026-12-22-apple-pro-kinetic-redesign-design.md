# `apps/web` — Apple Pro Kinetic Redesign Design Spec

**Date:** 2026-12-22
**Scope:** Strictly `apps/web/**` (`geraldmanurung.site`). `apps/dashboard/**` and all Supabase CMS, `/api/revalidate`, Turnstile/Resend/Upstash contact security, and file-based MDX blog contracts remain intact.
**Supersedes visual/motion rules in:** `apps/web/DESIGN.md` (which will be updated during implementation to match this spec).

---

## 1. Intent & Why

The current MVP established a clean, fast dark monochrome portfolio with solid structure, CMS integration, and remote CI. However, it still reads as a clean generic developer template: uniform flat bordered cards, modest type scale contrast, and static transitions.

The goal of this redesign is to elevate `apps/web` into a **minimalistic, high-end portfolio** that looks like it was art-directed by a creative director while unmistakably signaling a real **Software & Security Engineer**. It combines three concrete references:
1. **Apple Pro Dark hardware pages** — obsidian `#000000` canvas, sculpted dark titanium surfaces with `1px` specular top-edge sheen, frosted translucent nav/pills (`saturate(180%) blur(20px)`), muted-vs-bright prose hierarchy, generous negative space, and tactile scroll-choreographed motion.
2. **Mindly hero typography** — high-contrast editorial serif regular + italic pairing (`Instrument Serif`) for hero and section display moments, paired with crisp geometric sans (`Geist`) and pill CTA geometry.
3. **Lena Park hero credibility & structure** — asymmetric editorial hero with upfront trust statistics (`getStatTicker`) right above the fold, subtle architectural hairline structure, and a live role typewriter cycling `Software Engineer` ↔ `Security Engineer`.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Transform the visual impression from "clean dev template" to unmistakable Apple Pro Dark craft across `/` and all inner routes (`/about`, `/projects`, `/certificates`, `/blog`, `/blog/[slug]`, `not-found`).
- Pair expressive display typography (`Instrument Serif` regular + italic) with engineering precision (`Geist` + `Geist Mono` `tabular-nums`).
- Introduce disciplined, GPU-only kinetic choreography (`motion` via `LazyMotion` with async-loaded `domMax`) including:
  - Live role typewriter (`Software Engineer` ↔ `Security Engineer`) with zero layout shift
  - Shared-element sliding active indicators (`layoutId`) on nav & filter controls
  - Masked line-by-line headline reveals on viewport entry
  - Subtle scroll-scrubbed depth (`useScroll` + `useTransform`) on Hero portrait & Selected Builds showcase
  - Subtle pointer-tracking specular sheen on About Bento principle cards
- Anchor real trust metrics (`getStatTicker`) directly inside the Hero (Lena Park style) and upgrade Home About into a sculpted Apple Bento philosophy grid.
- Preserve static/SSG prerendering (`○` / `●`), remote CI green across all 9+ Playwright E2E checks, and full `prefers-reduced-motion` accessibility.

### Non-Goals
- No edits to `apps/dashboard/**`, Supabase schema, `src/lib/cms.ts` queries, `/api/revalidate`, contact security (`lib/resend.ts`, Turnstile, Upstash), or MDX blog parsing.
- No light-mode theme switcher (strictly dark-only Apple Pro Dark).
- No 3D WebGL scenes, canvas particle backgrounds, or heavy video backgrounds.
- No full-screen splash/boot loader blocking first paint.

### Anti-Goals (Failure Conditions)
- **Over-animated "AI slop":** Bouncy elastic springs, spinning elements, neon/purple glow shadows, or slow staggered delays (>400ms wait before readable content). Every motion must feel like physical Apple hardware — fast, damped, quiet.
- **Layout shift (CLS):** The live typewriter must NEVER cause lines below it to jump vertically or horizontally on any viewport (`375px` through `1440px`).
- **Bright sticker portrait clash:** The light-studio portrait (`portrait-gerald.webp`) must not sit on `#000000` like an untreated bright white box; it must be deliberately integrated via dark studio vignette framing and specular rim lighting.
- **Broken CI contracts:** Must not regress `52px` navbar height, flush bottom-border alignment between active underline and `NavbarProgress`, instant scroll-to-top on route change, zero horizontal overflow at `375px`, or image skeleton clearing.

---

## 3. Approaches Considered

| Approach | Summary | Tradeoff | Decision |
|---|---|---|---|
| **Approach 1: Apple Pro Kinetic (`LazyMotion`)** | Apple Pro Dark `#000` canvas, `Instrument Serif` + `Geist` + `Geist Mono`, Lena Park hero stats, Mindly pill CTAs, subtle architectural hairlines, plus `motion` (`LazyMotion` with async-loaded `domMax`) for `layoutId` sliding pills, masked reveals, and scroll-scrubbed depth. | Adds `motion` package (~5KB sync shell; `domMax` chunk loads asynchronously after hydration) and updates MVP's zero-motion-library rule. | **Selected** — delivers genuine Apple physical motion (sliding pills, scroll-scrubbed frames, masked line choreography) without blocking initial paint. |
| **Approach 2: Apple Pro Pure CSS** | Same visual/typographic design, but IntersectionObserver + CSS keyframes/transitions only. | Minimum JS bundle, but lacks shared-element `layoutId` sliding tabs and cross-browser scroll-scrubbed depth. | Rejected — feels noticeably more static when the brief explicitly centers motion craft. |
| **Approach 3: Swiss-Apple Pro ("Leica Spec Sheet")** | Heavy visible grid hairlines + vertical side rail + tight `Geist` headings everywhere, serif restricted to italic accents only. | Hyper-architectural and industrial, but loses Mindly's softer editorial serif elegance. | Rejected as primary; subtle hairline hero framing borrowed into Approach 1. |

---

## 4. Visual System (Apple Pro Dark)

Defined in `apps/web/src/app/globals.css` (`:root`). Dark-only (`color-scheme: dark`, `viewport.themeColor: "#000000"`).

### Surface & Lighting Ladder

| Token | Value | Role |
|---|---|---|
| `--color-bg` | `#000000` | Primary Apple Pro obsidian canvas |
| `--color-bg-secondary` | `#0b0b0d` | Subtle recessed band alternation |
| `--color-surface` | `#141416` | Sculpted showcase cards, Bento tiles, inputs |
| `--color-surface-elevated` | `#1c1c1f` | Elevated controls, dropdowns, modal panels |
| `--color-surface-hover` | `#222226` | Interactive hover fill |
| `--color-border` | `rgba(255, 255, 255, 0.10)` | Crisp hairline divider |
| `--color-border-hover` | `rgba(255, 255, 255, 0.22)` | Active / hover hairline |
| `--color-specular-top` | `rgba(255, 255, 255, 0.18)` | 1px top-edge rim highlight on sculpted cards |
| `--color-glass-bg` | `rgba(10, 10, 12, 0.72)` | Frosted navbar, floating pills, Core Stack popover (`backdrop-filter: saturate(180%) blur(20px)`) |

### Ink Ladder (Apple Prose Contrast)

| Token | Value | Role |
|---|---|---|
| `--color-text-primary` | `#f5f5f7` | Display headlines, bright emphasis spans, active labels |
| `--color-text-secondary` | `#86868b` | Apple-calibrated muted body prose & descriptions |
| `--color-text-muted` | `#6e6e73` | Captions, mono metadata, micro-labels (ensure >= 4.5:1 on `#000` — `#8e8e93` if used for small <14px body text; `#7c7c82` gives >5.0:1 on `#000` and >4.5:1 on `#141416`, so **use `#86868b` for muted labels on `#141416` and `#98989d` for body copy** so WCAG AA >= 4.5:1 holds everywhere!) |

> **Contrast Decision (Builder-verified):**
> - `--color-text-primary: #f5f5f7` (~18.8:1 on `#000`, ~16.4:1 on `#141416`)
> - `--color-text-secondary: #a1a1a6` (~8.1:1 on `#000`, ~7.0:1 on `#141416` — Apple's dark-mode secondary gray)
> - `--color-text-muted: #86868b` (~5.7:1 on `#000`, ~5.0:1 on `#141416` — Apple's signature dark-mode caption gray, safely above WCAG AA 4.5:1)

### 1-Line Swappable Accent & Brand Tokens
- Keep the 1-line-swappable `--color-accent` mechanism in `globals.css`:
  - `--accent-brass: #d9a441` (default, warm titanium-gold on `#000`)
  - `--accent-apple-blue: #2997ff` (Apple Pro Blue preset)
  - `--accent-cobalt: #5b8def` (kept for continuity)
- Preserve all 37 `--brand-*` tokens in `:root` for `src/lib/techIcons.tsx`.
- **Primary CTA & Accent Role (Settled Call):** Standardize `Button` `variant="primary"` site-wide (`Navbar`, `Hero`, `Contact`, `ContactVerificationModal`, `404`) as a **monochrome Apple/Mindly pill** (`rounded-full bg-[var(--color-text-primary)] text-[#000000] hover:bg-white`). Restrict `--color-accent` strictly to precision engineering accents (active nav underline, `NavbarProgress` sweep, live typewriter caret, active Core Stack ring, `:focus-visible` outlines, and link hover states). This avoids mixing two competing primary button styles on `/`.
- **Frosted Glass Discipline:** Apply `backdrop-filter: saturate(180%) blur(20px)` ONLY on:
  1. Sticky top `Navbar`
  2. Floating rail Prev/Next controls & frosted secondary hero pill
  3. Core Stack floating project reference cards
  4. `ModalShell` backdrop (subtle dark dim, crisp panel)
  Never put frosted blur on regular page cards or Bento tiles.

---

## 5. Typography System (Mindly × Apple)

Loaded in `apps/web/src/app/layout.tsx` via `next/font/google` (`display: "swap"`):
- **Display Serif (`--font-display`):** `Instrument_Serif` (`weight: ["400"]`, `style: ["normal", "italic"]`, `subsets: ["latin"]`, `variable: "--font-instrument-serif"`).
- **UI & Body Sans (`--font-body`):** `Geist` (`--font-geist-sans`).
- **Technical Mono (`--font-code`):** `Geist_Mono` (`--font-geist-mono`).

| Role | Font & Weight | Size / Leading / Tracking | Usage |
|---|---|---|---|
| Hero Display Line 1 | `Instrument Serif` regular (400) | `clamp(3.1rem, 6.2vw, 5.5rem)` / `0.98` / `-0.02em` | `"Hi, I'm Gerald —"` (from `profile.hero_headline`) |
| Hero Live-Typed Role | `Instrument Serif` *italic* (400) | `clamp(2.85rem, 5.8vw, 5.15rem)` / `1.04` / `-0.015em` | Live typewriter: `Software Engineer` ↔ `Security Engineer` |
| Section Display `h2` | `Instrument Serif` regular + optional italic accent word | `clamp(2.1rem, 3.8vw, 3.25rem)` / `1.06` / `-0.015em` | Band headings (`Selected builds`, `Engineer first. Security always.`, `Core stack`, `Certifications`, `Let's talk`) |
| Inner Page `h1` | `Instrument Serif` regular (400) | `clamp(2.6rem, 5vw, 4.25rem)` / `1.02` / `-0.02em` | `PageHeader` on `/about`, `/projects`, `/certificates`, `/blog` |
| Card & Bento `h3` | `Geist` medium/semibold (500–600) | `1.125rem`–`1.25rem` / `1.25` / `-0.02em` | Project titles, Bento principle titles, certificate titles |
| Body Prose | `Geist` regular (400) | `0.9375rem`–`1.0625rem` (`15–17px`) / `1.65` | Max measure `58ch`, Apple muted-vs-bright emphasis |
| Hero Stat Numbers | `Geist` semibold or `Geist Mono` medium (`tabular-nums`) | `clamp(1.75rem, 2.6vw, 2.35rem)` / `1.05` / `-0.03em` | Lena Park hero trust numbers (`7+`, `2+`, commits, `99%`) |
| Micro-Labels & Nav | `Geist` (nav `14–15px`, native tracking) / `Geist Mono` (`11–12px`, `tabular-nums`) | `1.2` | Nav stays crisp sentence-case; stats/dates/counts use `tabular-nums` |

---

## 6. Motion Architecture (`motion` via `LazyMotion`)

### Package & Provider
- Install `motion` in `apps/web` (`npm install motion` inside `apps/web`).
- Create `apps/web/src/lib/motion-features.ts` exporting `domMax` from `"motion/react"` as default (so webpack/Turbopack splits it into an async chunk).
- Create `apps/web/src/components/motion/MotionProvider.tsx` (`"use client"`):
  - Wraps app children in `<MotionConfig reducedMotion="user"><LazyMotion features={loadMotionFeatures} strict>{children}</LazyMotion></MotionConfig>` where `const loadMotionFeatures = () => import("@/lib/motion-features").then((m) => m.default)`.
  - **Why async `domMax` (Settled Call):** `domAnimation` does not include layout projection (`layoutId`). Loading `domMax` asynchronously keeps the initial synchronous client shell tiny (~5KB) while enabling native shared-element `layoutId` sliding transitions across `Navbar`, `SkillsSection`, `ProjectsGrid`, and `CertificatesGrid`.
  - Uses `m.*` components everywhere (never full `motion.*`) so `strict` prevents accidental full-bundle imports.
  - Kept in `layout.tsx` wrapping `<Navbar />`, `<main>`, `<Footer />` while keeping `layout.tsx` and all pages server-rendered / statically prerendered.

### Motion Tokens (`apps/web/src/lib/motion.ts`)
- `APPLE_EASE = [0.22, 1, 0.36, 1] as const` — smooth physical deceleration, zero overshoot.
- `APPLE_SPRING = { type: "spring", stiffness: 420, damping: 36, mass: 0.8 } as const` — crisp shared-element pill slide (`layoutId`).
- `VIEWPORT_ONCE = { once: true, amount: 0.2 } as const` — every scroll reveal triggers once and stays visible.
- `DURATION = { fast: 0.22, base: 0.45, slow: 0.68 }`

### Signature Motion Primitives (`apps/web/src/components/motion/`)
1. **`RoleTypewriter.tsx`** (`"use client"`):
   - Cycles `["Software Engineer", "Security Engineer"]` in italic `Instrument Serif`.
   - **Timing:** Type `62ms`/char → hold `2400ms` → delete `36ms`/char → pause `320ms` before next phrase. Starts with `"Software Engineer"` already rendered on initial SSR/hydration so LCP text is immediately visible (no empty flash!), holds briefly (`1800ms`), then begins cycling smoothly.
   - **Caret:** `1.5px` wide vertical bar (`h-[0.86em]`, `bg-[var(--color-accent)]`, smooth opacity blink keyframe — crisp designer cursor, not a block terminal cursor).
   - **Zero CLS guarantee:** Uses an invisible `aria-hidden` grid-overlay sizer (`col-start-1 row-start-1 invisible select-none`) holding the widest string (`"Security Engineer"`) so container width & height stay locked at every character frame.
   - **Accessibility & Reduced Motion:** Renders `sr-only` `"Software & Security Engineer"` for screen readers and puts `aria-hidden="true"` on the animated visual span (`data-role-typewriter`). Under `prefers-reduced-motion: reduce`, stops typing and displays `"Software & Security Engineer"` statically.
2. **`Reveal.tsx`** (`"use client"`):
   - `RevealMask`: clips an inner `m.div` (`overflow-hidden`) sliding `y: "100%" → "0%"` + `opacity: 0 → 1` with `APPLE_EASE` (used on display headings).
   - `RevealFade`: subtle `y: 18 → 0` + `opacity: 0 → 1` with optional `delay` stagger (<= `0.06s` per step, max `0.24s` total delay so content never feels sluggish).
3. **`ParallaxFrame.tsx`** (`"use client"`):
   - Thin client wrapper using `useScroll({ target: ref, offset: ["start end", "end start"] })` + `useTransform` on a GPU `transform`-only `m.div` (e.g., Hero portrait subtle `y: [-10, 14]` / `scale: [1.015, 0.985]`; Selected Builds rail gentle entrance glide). Automatically no-ops when `useReducedMotion()` is true.
4. **`SpotlightSurface.tsx`** (`"use client"`):
   - Sculpted Apple Bento tile wrapper (`rounded-3xl`, `bg-[var(--color-surface)]`, `1px` specular top border). Tracks pointer `--mx`/`--my` via DOM CSS variables on `onPointerMove` (zero React state updates) to render a razor-subtle radial specular highlight (`rgba(255,255,255,0.05)`) across the card surface and top hairline on desktop hover.

---

## 7. Section-by-Section Redesign Plan

### A. Sticky Frosted Navbar (`Navbar.tsx` + `NavbarProgress.tsx`)
- Keep exact `52px` (`--nav-height: 52px`) height and flush `-bottom-px` track alignment with `NavbarProgress` (CI invariant!).
- Upgrade surface to Apple frosted glass: `bg-[var(--color-glass-bg)] backdrop-blur-xl backdrop-saturate-[180%] border-b border-[var(--color-border)]`.
- Layout:
  - Left: Brand logo (`/assets/logo.png`, `h-7 w-auto`).
  - Center (desktop `md:flex`): Nav links (`Home`, `About`, `Projects`, `Blog`, `Certificates`) with `m.span` shared-element `layoutId="nav-active-indicator"` (`data-nav-active-line`) smoothly sliding along the bottom hairline (`-bottom-px z-10 h-[2px] bg-[var(--color-accent)]`, `transition={APPLE_SPRING}`).
  - Right (desktop `md:flex`): Compact Mindly/Apple pill CTA (`Get in touch ↗` → `/#contact`, `h-8 rounded-full bg-[var(--color-text-primary)] px-3.5 text-xs font-medium text-[#000]` with subtle hover lift). Mobile retains the `44×44` menu toggle and clean frosted dropdown drawer (including the CTA inside the drawer).

### B. Hero (`HeroSection.tsx` + `page.tsx`) — Mindly × Lena Park × Apple Pro Dark
- **Data contract:** `page.tsx` fetches `statTicker = await getStatTicker(profile.static_stats)` in parallel with existing CMS fetches and passes `stats={statTicker}` into `HeroSection`.
- **Layout:** Full-bleed dark `#000` canvas with subtle top atmospheric hairline / radial studio falloff (very faint `rgba(255,255,255,0.03)` studio spotlight behind the portrait side — zero neon, zero purple).
- **Architectural framing:** Top 2-column asymmetric split (`lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-center`) above a **full-width Hero bottom trust bar** spanning `container-width` (`border-t border-[var(--color-border)]`), keeping desktop hero height compact (`<= 860px` at `1440×900`) so the stats sit above the fold on desktop while getting full 4-column width without cramping.
- **Left Column:**
  1. Live status & credential line: subtle `6px` `--color-success` pulse dot + rotating `profile.hero_status_messages`.
  2. Display Headline (`h1`):
     - Line 1 (upright `Instrument Serif`, `#f5f5f7`): `{headline}` (e.g., `Hi, I'm Gerald`)
     - Line 2 (italic `Instrument Serif`, `#f5f5f7` with subtle accent caret): `<RoleTypewriter roles={["Software Engineer", "Security Engineer"]} />`
  3. **Live CMS Credential Line + Bio (Settled Call):** Keep `profile.hero_subtitle` live CMS-backed without duplicating the typewriter roles: if `profile.hero_subtitle` contains `"·"`, render the segment after `"·"` (e.g. `"Informatics Student."`) as a crisp secondary line above `profile.hero_bio`; if it contains no `"·"` and does not match the typewriter roles verbatim, render `profile.hero_subtitle` directly. Below it, render `profile.hero_bio` (`max-w-[54ch]`, `#a1a1a6` Apple prose).
  4. **Mindly/Apple Pill CTAs:**
     - Primary pill (`Button variant="primary"`): `rounded-full bg-[var(--color-text-primary)] text-[#000] hover:bg-white` (`Get in Touch ↗` → `/#contact`)
     - Secondary frosted pill (`Button variant="outlined"`): `rounded-full border border-[var(--color-border-hover)] bg-white/[0.04] backdrop-blur-md text-[var(--color-text-primary)]` (`Download CV`)
     - Tertiary link (`Button variant="ghost"`): `Selected Builds ↓` (`/#projects`)
- **Right Column — Apple Dark Studio Portrait Stage:**
  - Wrapped in `ParallaxFrame` (gentle scroll-scrubbed depth).
  - Sculpted `rounded-3xl` dark showcase frame (`aspect-[4/5]`, `max-w-[14rem] sm:max-w-[16rem] lg:max-w-[18.5rem]`, `border border-white/12`, `1px` specular top highlight).
  - **Studio Light Integration:** Applies subtle tonal grading (`contrast-[1.04] brightness-[0.94] saturate-[0.94]`) plus a soft radial/bottom obsidian vignette overlay (`pointer-events-none`, transparent over the face/shoulders, gently fading into `#000000` at the outer bottom/corners), keeping the portrait completely text-free (no badges over the photo).
- **Full-Width Bottom Hero Trust Band (`dl` — Lena Park Stats, Settled Call):**
  - Spans full `container-width` beneath the 2-column split inside the Hero `<section>`, separated by a hairline rule (`mt-10 border-t border-[var(--color-border)] pt-6 lg:mt-12`), laid out as `grid-cols-2 sm:grid-cols-4` with subtle vertical hairline dividers on `sm+`.
  - Renders the 4 live `getStatTicker` values (`7+`, `2+`, GitHub commits, `99%`) in large `tabular-nums` paired with crisp uppercase `11px` mono labels (`SHIPPED PROJECTS`, `YEARS BUILDING`, `GITHUB COMMITS`, `UPTIME TARGET`). On mobile (`375×812`), naturally flows below the portrait with zero horizontal cramping.

### C. Selected Builds (`ProjectsPreviewSection.tsx`, `EditorialRail.tsx`, `ProjectCard.tsx`)
- Band canvas: `#000000` transitioning cleanly via hairline into sculpted `rounded-3xl` showcase cards (`bg-[var(--color-surface)]`, `1px` top specular rim, zero busy borders).
- Section header uses `Instrument Serif` `h2` (`Selected ` + *`builds`*) with `RevealMask` entrance + Apple frosted circular `44×44` Prev/Next rail buttons (`bg-white/[0.06] backdrop-blur-md border border-white/12 hover:bg-white/[0.12]`).
- `ProjectCard`:
  - `rounded-3xl` outer frame, flush `aspect-[16/10]` media with smooth `scale-[1.03]` image zoom on card hover (`duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]`, respecting `prefers-reduced-motion`), preserving `ImageWithSkeleton`, hover video/gif preview, status dot, stack icons, and `ProjectDetailsOverlay` (`useOverlayHistory`).

### D. About & Engineering Principles (`AboutSection.tsx`) — Sculpted Apple Bento
- Removes the duplicated bottom 4-stat strip (now living prominently in the Hero!).
- Transforms into a crisp **Apple Bento layout**:
  - Top row / left anchor (`SpotlightSurface`, `rounded-3xl`, `p-7 sm:p-9`): `Instrument Serif` headline (`profile.home_about_title`), Apple muted-vs-bright paragraphs (`profile.home_about_paragraphs`), and a clean `"More about me ↗"` link to `/about`.
  - Right / paired **2×2 Principles Bento Grid** (`SpotlightSurface` tiles, `rounded-2xl`, `p-5 sm:p-6`): each of the 4 `securityValues` renders with a quiet `01`–`04` mono index (Wait: `DESIGN.md` banned decorative `01/02` on sections; let's use a crisp `6px` accent/silver indicator dot + bold `Geist` lead title + `#a1a1a6` explanation instead, staying 100% consistent with Apple clarity!).
  - Subtle staggered `RevealFade` entrance on the Bento tiles.

### E. Core Stack (`SkillsSection.tsx`)
- Preserves the user-approved interaction model completely:
  - Domain filter bar (`All`, `Languages`, `Web & Frameworks`, `Data & Streaming`, `Infrastructure & Ops`, `Security`) upgraded with a sliding `m.span` `layoutId="skills-category-pill"` background indicator (`APPLE_SPRING`).
  - Circular logo buttons (`rounded-full`, sculpted dark titanium fill `#141416` with top specular edge and subtle hover scale `1.04`).
  - Clicking a logo keeps the page sharp (zero full-screen blur), dims unselected circles (`opacity-25`), illuminates the active circle with `--color-accent`, and reveals separated **frosted dark-glass floating project cards** (`bg-[#141416]/88 backdrop-blur-xl border-white/15 shadow-2xl`) with smooth `APPLE_EASE` entrance, 2-line project descriptions, and `"and N more…"` linking to `/projects?tech=<key>`.

### F. Certifications (`CertificatesSection.tsx`, `CertificateCard.tsx`) & Contact (`ContactSection.tsx`)
- **Certifications:** Matches Selected Builds with `Instrument Serif` section header (`RevealMask`), frosted rail controls, and `rounded-3xl` sculpted `CertificateCard` frames (`ImageWithSkeleton` + `CertificateDetailsOverlay`).
- **Contact:** Clean 2-column Apple Pro Dark band — left sculpted `rounded-3xl` form surface with pill submit CTA (`Send message ↗` / `Sending…`), right direct links with subtle hairline dividers & crisp hover arrow motion. All Turnstile, Upstash, Resend, honeypot, `aria-live`, and focus-first-invalid behavior preserved unchanged.

### G. Inner Routes & Shared Chrome
- **`PageHeader.tsx`:** Upgrades `h1` to `Instrument Serif` with `RevealMask` entrance and subtle bottom hairline.
- **`Footer.tsx`:** Pure `#000` top hairline footer with clean links & `tabular-nums` commit SHA.
- **`/projects` (`ProjectsGrid.tsx`) & `/certificates` (`CertificatesGrid.tsx`):** Sliding `layoutId` category filter tabs, upgraded frosted `StackFilterDropdown`, and `rounded-3xl` cards.
- **`/about` (`DetailedAboutSection.tsx`, `ExperienceDetailsOverlay.tsx`):** Dark studio portrait treatment matching Hero, `Instrument Serif` headings, sculpted timeline cards, unified `SkillsSection`.
- **`/blog`, `/blog/[slug]`, `mdx-components.tsx`, `not-found.tsx`:** `#000` canvas, `Instrument Serif` article titles (`<68ch` reading measure preserved, mobile `375px` safe wrapping preserved), sculpted `#141416` code blocks and TOC panel.
- **`ModalShell.tsx`:** Upgraded with smooth `m.div` opacity + `scale: 0.97 → 1` (`APPLE_EASE`) backdrop & panel transitions, `rounded-3xl` elevated surface (`#161619`), `1px` specular top border, preserving `Escape`, scroll lock, focus restoration, and `useOverlayHistory`.

---

## 8. Verification & Remote CI Compatibility

Per workspace policy (`AGENTS.md`), full verification runs on **remote GitHub Actions CI** (`.github/workflows/ci.yml`), which checks:
- Repo hygiene (no `.env`, no root `package.json`, no forbidden CSS tokens `--color-text-tertiary` / `--color-border-strong`, no secret leaks)
- `npm test` (18 unit tests)
- `npx tsc --noEmit` (strict TypeScript)
- `npm run lint` (full ESLint across `apps/web`)
- `npm run build` (offline fallback static/SSG build)
- `npm run test:e2e` (Playwright smoke suite across all 6 routes at `1440×900` and `375×812`)

### Playwright E2E Updates (`apps/web/e2e/smoke.spec.ts`)
- Preserve every existing test selector & invariant (`header` height `52px`, `[data-nav-active-line]` bottom `52px`, scroll-to-top, Core Stack `button[aria-expanded][aria-label*="project"]`, `#projects-stack-filter`, hero image `[data-image-skeleton]` clearing, zero horizontal overflow across all 6 routes).
- Add one concise assertion verifying `[data-role-typewriter]` is visible in the hero with non-empty role text (`Software Engineer` or `Security Engineer`) and that hero trust stats (`section dl dd`) render within the initial desktop `1440×900` viewport (and render cleanly with zero overflow on mobile `375×812`).

---

## 9. Left to the Builder

- Exact gradient opacity stops for the portrait dark-studio vignette and `SpotlightSurface` pointer sheen.
- Micro-spacing tweaks between `sm` / `md` / `lg` breakpoints to keep `375px` mobile and `1440px` desktop balanced.
- Implementation sequencing and parallelization across non-overlapping file groups (defined in the implementation plan).
- Updating `apps/web/DESIGN.md` and `apps/web/AGENTS.md` to reflect `Instrument Serif`, `#000000` Apple Pro Dark tokens, and `motion` (`LazyMotion`).
