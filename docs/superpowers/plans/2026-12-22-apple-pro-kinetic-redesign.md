# `apps/web` — Apple Pro Kinetic Redesign (v2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task on branch `feat/web-v2-apple-pro`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Elevate `apps/web` (`geraldmanurung.site`) to a minimalistic, high-end Apple Pro Dark aesthetic combining Mindly-style `Instrument Serif` regular/italic typography, Lena Park hero trust stats, live `Software Engineer` ↔ `Security Engineer` typing, frosted glass chrome, Apple Bento principles, and `motion` (`LazyMotion` + async `domMax`) choreography.

**Architecture:** Install `motion` in `apps/web`, configure an async `domMax` `LazyMotion` provider in `layout.tsx` alongside `Instrument_Serif`, `Geist`, and `Geist_Mono`, and build 5 small reusable motion/surface primitives (`RoleTypewriter`, `RevealMask`/`RevealFade`, `ParallaxFrame`, `SpotlightSurface`). Upgrade Chrome, Home sections, and inner routes in disjoint task batches while keeping all Supabase CMS loaders, `/api/revalidate`, Turnstile/Resend/Upstash contact security, static/SSG prerendering, and Playwright E2E selectors intact.

**Tech Stack:** Next.js 16.2.x (App Router), React 19, TypeScript strict, Tailwind CSS v4, `next/font/google` (`Instrument_Serif`, `Geist`, `Geist_Mono`), `motion` (`motion/react` `LazyMotion` + async `domMax`), `react-icons`, Playwright (`e2e/smoke.spec.ts` on remote CI).

**Spec:** `docs/superpowers/specs/2026-12-22-apple-pro-kinetic-redesign-design.md`

## Global Constraints

- Strictly `apps/web/**` only. Never edit `apps/dashboard/**`, `src/lib/cms.ts`, `/api/revalidate`, `lib/resend.ts`, Turnstile, Upstash, or MDX blog parsing.
- Apple Pro Dark palette (`#000000` canvas, `#0b0b0d` recessed band, `#141416` sculpted surfaces, `#1c1c1f` elevated surfaces, `#f5f5f7` primary ink, `#a1a1a6` secondary ink, `#86868b` muted ink — WCAG AA >= 4.5:1 everywhere). Never use forbidden undefined tokens (`--color-text-tertiary`, `--color-border-strong`).
- Preserve all 37 `--brand-*` tokens in `globals.css` and 1-line-swappable `--color-accent` (`--accent-brass: #d9a441` default, `--accent-apple-blue: #2997ff`, `--accent-cobalt: #5b8def`).
- `Button variant="primary"` is monochrome Apple/Mindly white pill (`rounded-full bg-[var(--color-text-primary)] text-[#000000] hover:bg-white`) site-wide; `--color-accent` is reserved for precision engineering accents (active nav underline, `NavbarProgress`, typewriter caret, active Core Stack ring, `:focus-visible`, link hovers).
- Use `m.*` from `"motion/react"` everywhere inside `<LazyMotion features={loadMotionFeatures} strict>` (async-loaded `domMax`); never import full `motion.*`. Wrap root in `<MotionConfig reducedMotion="user">`.
- Keep all Playwright CI invariants: `52px` navbar height, `[data-nav-active-line]` flush at `52px` (`-bottom-px`), `[data-nav-progress]`, instant route scroll-to-top, zero horizontal overflow on `1440×900` & `375×812`, `button[aria-expanded][aria-label*="project"]`, `div[role="region"][aria-label^="Projects using "]`, `#projects-stack-filter`, `[data-image-skeleton]` clearing, and `min-h-[44px]` touch targets.
- **Remote CI only by default (`AGENTS.md`):** Do NOT run local tests, `npm run build`, `next start`, or Playwright locally after edits unless explicitly asked by the user; defer verification to GitHub Actions CI on branch `feat/web-v2-apple-pro`.
- **No automatic commits or pushes** and **no AI attribution** in repo-visible files.

## Review Focus

1. **`LazyMotion strict` runtime throw:** Any accidental `motion.div` (instead of `m.div`) inside `<LazyMotion strict>` throws at runtime — every animated element must strictly use `m.*` from `"motion/react"`, and `domMax` must load via async default export in `src/lib/motion-features.ts`.
2. **Typewriter CLS & reduced motion:** Cycling `"Software Engineer"` ↔ `"Security Engineer"` must hold locked width/height via an invisible grid-overlay sizer (`"Security Engineer"`), start hydrated with `"Software Engineer"` (no blank LCP flash), render `sr-only` `"Software & Security Engineer"`, and stop statically under `prefers-reduced-motion: reduce`.
3. **Hero vertical height & mobile flow:** Desktop hero (`1440×900`) including the full-width bottom 4-stat `dl` trust band must stay compact (`<= 860px` tall) so all 4 stats sit above the fold on desktop, while stacking cleanly with zero horizontal overflow at `375×812`.
4. **Live CMS `hero_subtitle` parsing edge cases:** When `profile.hero_subtitle` contains `"·"`, display the post-`"·"` credential segment cleanly; when it has no `"·"` and doesn't duplicate `"Software & Security Engineer"`, display it directly; when empty/missing, omit cleanly without rendering empty spacing.
5. **Navbar active underline & progress alignment under `layoutId`:** Adding `m.span layoutId="nav-active-indicator"` (`data-nav-active-line`) must keep `header` at exact `52px` height and `[data-nav-active-line]` bottom edge flush at `52px` (`-bottom-px`), never clipped by `overflow-hidden` on `<header>` or `<nav>`.

---

### Task 1: Foundation — Install `motion`, Apple Pro Dark Tokens, `Instrument Serif` & Motion Primitives

**Files:**
- Modify: `apps/web/package.json` (via `npm install motion` in `apps/web`)
- Modify: `apps/web/src/app/globals.css`
- Modify: `apps/web/src/app/layout.tsx`
- Create: `apps/web/src/lib/motion.ts`
- Create: `apps/web/src/lib/motion-features.ts`
- Create: `apps/web/src/components/motion/MotionProvider.tsx`
- Create: `apps/web/src/components/motion/Reveal.tsx`
- Create: `apps/web/src/components/motion/ParallaxFrame.tsx`
- Create: `apps/web/src/components/motion/SpotlightSurface.tsx`
- Create: `apps/web/src/components/motion/RoleTypewriter.tsx`

**Interfaces:**
- Produces:
  - `apps/web/src/lib/motion.ts`: `APPLE_EASE`, `APPLE_SPRING`, `VIEWPORT_ONCE`, `DURATION`
  - `apps/web/src/lib/motion-features.ts`: `export { domMax as default } from "motion/react"`
  - `MotionProvider({ children }: { children: React.ReactNode })`
  - `RevealMask({ children, delay?, className? }: { children: React.ReactNode; delay?: number; className?: string })`
  - `RevealFade({ children, delay?, y?, className? }: { children: React.ReactNode; delay?: number; y?: number; className?: string })`
  - `ParallaxFrame({ children, offset?, scaleRange?, className? }: { children: React.ReactNode; offset?: [number, number]; scaleRange?: [number, number]; className?: string })`
  - `SpotlightSurface({ children, className?, as? }: { children: React.ReactNode; className?: string; as?: "div" | "article" | "li" })`
  - `RoleTypewriter({ roles?, srText?, className? }: { roles?: readonly string[]; srText?: string; className?: string })`
  - CSS utility classes in `globals.css`: `.font-display`, `.apple-surface`, `.apple-glass`, `.apple-specular-top`, `.caret-blink`

- [ ] **Step 1:** Install `motion` inside `apps/web` (`npm install motion` with cwd `apps/web`).
- [ ] **Step 2:** Update `apps/web/src/app/globals.css`:
  - Update dark surface tokens to `#000000`, `#0b0b0d`, `#141416`, `#1c1c1f`, `#222226`, `--color-specular-top: rgba(255, 255, 255, 0.18)`, `--color-glass-bg: rgba(10, 10, 12, 0.72)`.
  - Update ink tokens to `--color-text-primary: #f5f5f7`, `--color-text-secondary: #a1a1a6`, `--color-text-muted: #86868b`.
  - Add `--accent-apple-blue: #2997ff` alongside `--accent-brass: #d9a441` (default) and `--accent-cobalt: #5b8def`. Keep all 37 `--brand-*` tokens untouched.
  - Wire `--font-display: var(--font-instrument-serif)` into `:root` and `@theme inline` (`--font-serif: var(--font-display)`), plus utility classes `.font-display`, `.apple-surface` (1px border + top specular inset highlight), `.apple-glass` (`background: var(--color-glass-bg); backdrop-filter: saturate(180%) blur(20px)`), and `@keyframes caret-blink` with `prefers-reduced-motion: reduce` guard.
- [ ] **Step 3:** Create `src/lib/motion.ts` (`APPLE_EASE = [0.22, 1, 0.36, 1]`, `APPLE_SPRING = { type: "spring", stiffness: 420, damping: 36, mass: 0.8 }`, `VIEWPORT_ONCE = { once: true, amount: 0.2 }`, `DURATION = { fast: 0.22, base: 0.45, slow: 0.68 }`) and `src/lib/motion-features.ts` (`export { domMax as default } from "motion/react"`).
- [ ] **Step 4:** Create `MotionProvider.tsx`, `Reveal.tsx`, `ParallaxFrame.tsx`, `SpotlightSurface.tsx`, and `RoleTypewriter.tsx` strictly using `m.*` from `"motion/react"`. Ensure `RoleTypewriter` renders `"Software Engineer"` initially, locks dimensions via invisible widest-role grid overlay, puts `data-role-typewriter` on the visible animated span, provides `sr-only` `"Software & Security Engineer"`, and freezes statically under `useReducedMotion()`.
- [ ] **Step 5:** Update `apps/web/src/app/layout.tsx`: load `Instrument_Serif` (`weight: "400"`, `style: ["normal", "italic"]`, `subsets: ["latin"]`, `variable: "--font-instrument-serif"`, `display: "swap"`), add its variable to `<html>`, set `viewport.themeColor = "#000000"`, and wrap `<Navbar />`, `<main id="main-content">`, and `<Footer />` inside `<MotionProvider>`.

---

### Task 2: Shared Primitives & Frosted Chrome (`Button`, `SectionHeader`, `PageHeader`, `ModalShell`, `Navbar`, `Footer`)

**Files:**
- Modify: `apps/web/src/components/ui/Button.tsx`
- Modify: `apps/web/src/components/shared/SectionHeader.tsx`
- Modify: `apps/web/src/components/shared/PageHeader.tsx`
- Modify: `apps/web/src/components/ui/ModalShell.tsx`
- Modify: `apps/web/src/components/layout/Navbar.tsx`
- Modify: `apps/web/src/components/layout/Footer.tsx`

**Interfaces:**
- Consumes: `APPLE_EASE`, `APPLE_SPRING`, `DURATION` from `@/lib/motion`; `RevealMask` from `@/components/motion/Reveal`; `m` from `"motion/react"`.
- Produces:
  - `Button` (unchanged props; `variant="primary"` = monochrome white pill `rounded-full bg-[var(--color-text-primary)] text-[#000000] hover:bg-white`, `variant="outlined"` = frosted hairline pill `rounded-full border border-[var(--color-border-hover)] bg-white/[0.04] backdrop-blur-md hover:bg-white/[0.08]`, `variant="ghost"` = subtle text link)
  - `SectionHeader({ label?, title, accentWord?, description?, action?, className? })` (`Instrument Serif` `h2` with optional italic `accentWord` + `RevealMask`)
  - `PageHeader({ label?, title, description?, action?, className? })` (`Instrument Serif` `h1` + `RevealMask` + bottom hairline)
  - `ModalShell` (unchanged props; `m.div` fade/scale panel `rounded-3xl`, `#161619` surface, top specular rim, keeping `Escape`, scroll lock, focus restoration)
  - `Navbar` (`52px` `.apple-glass` sticky topbar, centered nav with `m.span layoutId="nav-active-indicator"` `[data-nav-active-line]` flush at `-bottom-px z-10`, right Mindly pill CTA `Get in touch ↗`, frosted mobile drawer)
  - `Footer` (`#000000` top hairline footer)

- [ ] **Step 1:** Update `Button.tsx` to Apple/Mindly pill geometry (`rounded-full`, monochrome `#f5f5f7` primary fill with `#000000` ink, frosted translucent outlined pill, ghost link, `min-h-[44px]`).
- [ ] **Step 2:** Upgrade `SectionHeader.tsx` and `PageHeader.tsx` to `.font-display` (`Instrument Serif`) with `RevealMask` entrance and clean Apple muted prose descriptions (`#a1a1a6`). Support optional italic `accentWord` in `SectionHeader`.
- [ ] **Step 3:** Upgrade `ModalShell.tsx` to `m.div` backdrop/panel entrance (`APPLE_EASE`, `scale: 0.97 -> 1`, `opacity: 0 -> 1`), `rounded-3xl` `.apple-surface` styling, and `backdrop-blur-md` dim backdrop.
- [ ] **Step 4:** Upgrade `Navbar.tsx` to `.apple-glass` (`h-[var(--nav-height)]`, exact `52px`, never `overflow-hidden`), centered desktop links (`14px`–`15px`) with `m.span layoutId="nav-active-indicator"` (`data-nav-active-line`, `-bottom-px z-10 h-[2px] bg-[var(--color-accent)]`, `transition={APPLE_SPRING}`), right desktop pill CTA (`Get in touch ↗` → `/#contact`), and frosted mobile dropdown drawer (containing nav links + CTA).
- [ ] **Step 5:** Polish `Footer.tsx` to pure `#000` canvas, crisp hairline top border, and clean link hover states.

---

### Task 3: Hero (Mindly × Lena Park × Apple Pro Dark) & Home Page Wiring

**Files:**
- Modify: `apps/web/src/components/sections/HeroSection.tsx`
- Modify: `apps/web/src/app/page.tsx`

**Interfaces:**
- Consumes: `RoleTypewriter`, `RevealMask`, `RevealFade`, `ParallaxFrame`, `Button`, `ImageWithSkeleton`, `getStatTicker` from `@/lib/constants`; `CmsSiteProfile`, `StatTickerItem` from `@/types`.
- Produces:
  - `HeroSection({ profile?, stats? }: { profile?: CmsSiteProfile; stats?: StatTickerItem[] })`

- [ ] **Step 1:** Update `apps/web/src/app/page.tsx` to fetch `getStatTicker(profile.static_stats)` (awaiting after `profile` or in parallel with `getSiteProfileAndLinks()` using `profile.static_stats`) and pass `stats={statTicker}` into `<HeroSection profile={profile} stats={statTicker} />`.
- [ ] **Step 2:** Rebuild `apps/web/src/components/sections/HeroSection.tsx`:
  - Compact top/bottom padding (`pt-8 pb-10 sm:pt-10 lg:pt-12 lg:pb-12`) on `#000000` with very subtle radial dark studio falloff behind the portrait column.
  - Top 2-column asymmetric split (`lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-center lg:gap-12`):
    - Left: rotating live status row, `h1` combining upright `Instrument Serif` (`{headline}`) + line 2 italic `Instrument Serif` `<RoleTypewriter roles={["Software Engineer", "Security Engineer"]} />`, CMS-backed credential line parsed cleanly from `profile.hero_subtitle` (post-`"·"` segment if `"·"` exists; else full subtitle if not duplicating `"Software & Security Engineer"`), Apple prose `profile.hero_bio`, and pill CTAs (`Get in Touch ↗`, `Download CV`, `Selected Builds`).
    - Right: `ParallaxFrame` wrapping a sculpted `rounded-3xl` `aspect-[4/5]` (`max-w-[14rem] sm:max-w-[16rem] lg:max-w-[18.5rem]`) dark studio portrait stage with `ImageWithSkeleton`, subtle tonal grading (`contrast-[1.04] brightness-[0.94] saturate-[0.94]`), `1px` specular top rim, and soft obsidian edge/bottom vignette overlay (zero text/badges over the photo).
  - Bottom full-width Lena Park trust bar (`dl`): `mt-8 border-t border-[var(--color-border)] pt-6 lg:mt-10` with `grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-[var(--color-border)]`, large `tabular-nums` numbers + crisp `11px` uppercase mono labels (`font-mono`).

---

### Task 4: Selected Builds & Certifications Rails + Sculpted Cards

**Files:**
- Modify: `apps/web/src/components/shared/EditorialRail.tsx`
- Modify: `apps/web/src/components/ui/ProjectCard.tsx`
- Modify: `apps/web/src/components/ui/CertificateCard.tsx`
- Modify: `apps/web/src/components/sections/ProjectsPreviewSection.tsx`
- Modify: `apps/web/src/components/sections/CertificatesSection.tsx`

**Interfaces:**
- Consumes: `SectionHeader`, `RevealFade`, `ImageWithSkeleton`, `TechIcon`, `ProjectDetailsOverlay`, `CertificateDetailsOverlay`, `useOverlayHistory`.
- Produces:
  - Upgraded `EditorialRail` with frosted circular `44×44` Prev/Next buttons and optional `accentWord` pass-through to `SectionHeader`.
  - Upgraded `ProjectCard` and `CertificateCard` with `rounded-3xl` `.apple-surface` framing, `1px` top specular rim, smooth GPU image hover zoom (`scale-[1.03]`), and preserved `ImageWithSkeleton` + overlays.

- [ ] **Step 1:** Update `EditorialRail.tsx` with frosted circular Prev/Next controls (`rounded-full bg-white/[0.06] backdrop-blur-md border border-white/12 hover:bg-white/[0.12]`, `min-h-[44px] min-w-[44px]`) and pass optional `accentWord` to `SectionHeader`.
- [ ] **Step 2:** Upgrade `ProjectCard.tsx` and `CertificateCard.tsx` to `rounded-3xl` `.apple-surface` sculpted frames, smooth `duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]` media zoom (disabled under `prefers-reduced-motion`), high-contrast Apple ink hierarchy, and clean hairline metadata.
- [ ] **Step 3:** Update `ProjectsPreviewSection.tsx` (`title="Selected"` + `accentWord="builds"` or `title="Selected builds"`) and `CertificatesSection.tsx` to wrap rails cleanly with subtle `RevealFade` entrance while preserving `useOverlayHistory` and `lg:flex-1` 2-card balance.

---

### Task 5: Apple Bento About & Frosted Core Stack

**Files:**
- Modify: `apps/web/src/components/sections/AboutSection.tsx`
- Modify: `apps/web/src/components/sections/SkillsSection.tsx`

**Interfaces:**
- Consumes: `SectionHeader`, `SpotlightSurface`, `RevealFade`, `APPLE_SPRING`, `APPLE_EASE`, `m` from `"motion/react"`.
- Produces:
  - `AboutSection({ profile?, securityValues? })` — pure Apple Bento layout (no duplicated 4-stat bar since stats now anchor the Hero).
  - `SkillsSection({ skills, projects?, title?, description? })` — sliding `layoutId="skills-category-pill"` domain tabs + sculpted circular titanium logos + frosted dark-glass floating project cards.

- [ ] **Step 1:** Rebuild `AboutSection.tsx` as an Apple Bento philosophy section (no `getStatTicker` call or duplicate bottom stat strip):
  - Left anchor (`SpotlightSurface`, `rounded-3xl p-7 sm:p-9`): `Instrument Serif` headline (`profile.home_about_title`), Apple muted-vs-bright bio paragraphs (`profile.home_about_paragraphs`), and `"More about me ↗"` link to `/about`.
  - Right 2×2 Principles Bento Grid (`SpotlightSurface` tiles, `rounded-2xl p-5 sm:p-6`, staggered `RevealFade`): each `securityValues` item displays a crisp `6px` accent dot, bold `Geist` lead phrase, and `#a1a1a6` detail.
- [ ] **Step 2:** Upgrade `SkillsSection.tsx`:
  - Domain filter buttons use `m.span layoutId="skills-category-pill"` (`transition={APPLE_SPRING}`, `rounded-full`) behind the active tab label.
  - Circular logo tiles use `.apple-surface rounded-full` with subtle hover `scale-[1.04]`.
  - Floating project reference cards use `.apple-glass rounded-2xl border-white/15 shadow-[0_20px_48px_rgba(0,0,0,0.75)]` with `m.div` entrance (`APPLE_EASE`), preserving exact `button[aria-expanded][aria-label*="project"]`, `div[role="region"][aria-label^="Projects using "]`, zero full-screen blur, scoped dim, and `"and N more…"` → `/projects?tech=<key>`.

---

### Task 6: Contact & Inner Routes Harmonization

**Files:**
- Modify: `apps/web/src/components/sections/ContactSection.tsx`
- Modify: `apps/web/src/components/sections/ProjectsGrid.tsx`
- Modify: `apps/web/src/components/sections/CertificatesGrid.tsx`
- Modify: `apps/web/src/components/ui/StackFilterDropdown.tsx`
- Modify: `apps/web/src/components/sections/DetailedAboutSection.tsx`
- Modify: `apps/web/src/app/blog/page.tsx`
- Modify: `apps/web/src/app/blog/[slug]/page.tsx`
- Modify: `apps/web/src/mdx-components.tsx`
- Modify: `apps/web/src/app/not-found.tsx`

**Interfaces:**
- Consumes: `SectionHeader`, `PageHeader`, `SpotlightSurface`, `RevealFade`, `Button`, `APPLE_SPRING`, `m` from `"motion/react"`.
- Produces: Harmonized Apple Pro Dark styling, `Instrument Serif` page/section headings, sliding `layoutId` category tabs on `/projects` and `/certificates`, frosted `StackFilterDropdown`, and dark-studio portrait vignette on `/about`.

- [ ] **Step 1:** Upgrade `ContactSection.tsx` with `rounded-3xl` `.apple-surface` form panel, refined `#0b0b0d` inputs, monochrome pill submit `Button` (`Send message` / `Sending…`), and hairline-ruled direct links (preserving all Turnstile, Resend, Upstash, honeypot, `aria-live`, and focus-first-invalid behavior).
- [ ] **Step 2:** Upgrade `ProjectsGrid.tsx` (`layoutId="projects-category-pill"`), `CertificatesGrid.tsx` (`layoutId="certificates-category-pill"`), and `StackFilterDropdown.tsx` (frosted `.apple-glass` listbox & pill trigger, preserving `#projects-stack-filter`, `data-selected-tech`, and keyboard nav).
- [ ] **Step 3:** Harmonize `DetailedAboutSection.tsx` (matching dark-studio portrait vignette, `.apple-surface` `rounded-3xl` cards, `Instrument Serif` headings), `blog/page.tsx`, `blog/[slug]/page.tsx`, `mdx-components.tsx` (preserving `375px` mobile code/table wrap safety and `<68ch` reading measure), and `not-found.tsx`.

---

### Task 7: Playwright E2E Assertions & Design Docs Sync

**Files:**
- Modify: `apps/web/e2e/smoke.spec.ts`
- Modify: `apps/web/DESIGN.md`
- Modify: `apps/web/AGENTS.md`

**Interfaces:**
- Consumes: `[data-role-typewriter]` and Hero trust stats (`section dl dd`) from Task 3, plus all existing E2E hooks.
- Produces: Updated remote CI E2E coverage and accurate design/agent docs.

- [ ] **Step 1:** Add a Playwright test in `apps/web/e2e/smoke.spec.ts` asserting on `/` at `1440×900` that `[data-role-typewriter]` is visible with text matching `/Software Engineer|Security Engineer/` and that Hero trust stats (`main section:first-of-type dl dd`) have `count >= 4` and sit within the `900px` desktop viewport (`bottom <= 900`). Keep all existing 9 tests intact.
- [ ] **Step 2:** Update `apps/web/DESIGN.md` and `apps/web/AGENTS.md` to reflect the Apple Pro Dark `#000000` palette, `Instrument Serif` + `Geist` + `Geist Mono` typography, `motion` (`LazyMotion` + async `domMax`), monochrome white pill primary buttons, and Lena Park hero stats + Apple Bento About layout.
- [ ] **Step 3:** Refresh the repository knowledge graph (`graphify update .`) and hand off exact manual commit/push commands for branch `feat/web-v2-apple-pro` so remote GitHub Actions CI runs full verification.
