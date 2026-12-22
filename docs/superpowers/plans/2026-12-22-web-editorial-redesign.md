# apps/web Editorial Redesign Implementation Plan

> **For agentic workers:** Execute Stage A foundation first (serialized), then dispatch parallel `helium-executor` (`Gemini Helium (High)`) workers on strictly disjoint file lists. Pause at the Stage A Human Checkpoint for Playwright screenshot approval before launching Stage B.

**Goal:** Redesign `apps/web` (`geraldmanurung.site`) into a fast, calm, dark-only monochrome editorial portfolio with a 1-line-swappable deliberate accent (`#d9a441` / `#5b8def`), Netflix-inspired horizontal CSS `scroll-snap` rails on Home, clickable Core Stack project overlays, and zero `framer-motion` overhead.

**Architecture:** Preserve all Supabase CMS loaders (`src/lib/cms.ts`), dynamic categories, `/api/revalidate`, Turnstile/Resend contact security, and the MDX blog pipeline. Build shared CSS tokens and flat UI primitives first (`globals.css`, `layout.tsx`, `Button`, `SectionHeader`, `EditorialRail`, `ModalShell`), then execute Stage A (Shell + Home `/`) in 4 parallel non-overlapping worker tasks, verify visually via `playwright-cli`, and after user approval execute Stage B (inner routes + final dependency cleanup).

**Tech Stack:** Next.js 16.2.x (App Router), React 19, TypeScript strict, Tailwind CSS v4, `next/font/google` (`Geist`, `Geist_Mono`), `react-icons`, Resend, Cloudflare Turnstile, `playwright-cli`.

**Spec:** `apps/web/DESIGN.md`

## Global Constraints

- Strictly `apps/web/**` only. Never edit `apps/dashboard/**` or break `src/lib/cms.ts` / `/api/revalidate` contracts.
- Dark-only monochrome editorial system (`#09090b` canvas, `#141418` surface, `rgba(255,255,255,0.10)` borders) + 1-line-swappable `--color-accent` (`--accent-brass: #d9a441`, `--accent-cobalt: #5b8def`).
- Every color via `var(--color-*)` — no hardcoded hex in components.
- Zero `framer-motion` imports in any file created or edited in Stage A or Stage B.
- Zero `.glass`, `.glow`, `.text-gradient`, `// label` eyebrows, `$ whoami --contact` fake terminal, spinning marquee, or `transition-all`.
- Every interactive control must have `min-h-[44px]` touch target (or 40–44px for compact icon controls) and a visible `:focus-visible` ring (`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]`). Never `outline-none` without focus replacement.
- Preserve `useOverlayHistory` on all detail overlays so browser Back closes the open modal.
- Use `…` (ellipsis character) for loading states (`Sending…`), `tabular-nums` for stats/dates/counts, `aria-live="polite"` for async form notices, and `overscroll-behavior: contain` on modals.
- Run all npm commands from `apps/web` only (`npm run build`, `npm run lint`, `npm test`). Never run `git commit` or `git push`.

## Review Focus

1. **Horizontal rail overflow on narrow viewports (375px):** Cards must stay within viewport padding with zero unintended page-level horizontal scrollbar (`document.documentElement.scrollWidth <= window.innerWidth`).
2. **Core Stack overlay with 0, 1–3, and >3 linked projects:** Pressing a skill with 0 linked projects must show a clean fallback message; 1–3 shows all linked projects; >3 shows first 3 + `"and N more"` linking to `/projects`. Clicking a project in the overlay opens its details cleanly.
3. **Modal keyboard & scroll lock behavior:** Pressing `Escape` or clicking backdrop closes any open modal (`ProjectDetailsOverlay`, `CertificateDetailsOverlay`, `SkillProjectsOverlay`, `ContactVerificationModal`), restores body scroll without layout jump, and `useOverlayHistory` keeps URL/Back synced.
4. **Contact form accessibility & validation:** Submit button remains enabled until submission starts (does not lock user out before errors are shown); submitting invalid inputs shows inline field errors and moves focus to the first invalid field; Turnstile verification modal still runs before `sendEmail`.
5. **Console & asset cleanliness:** Zero 404s (fix `/logo.png` favicon 404 in `layout.tsx`), zero Next.js `<Image>` aspect-ratio warnings, and zero hydration mismatches on initial render.

---

## Stage A — Foundation + Shell + Home (`/`)

### Task 0 (Coordinator, Serialized): Foundation Tokens, Layout & Shared Primitives

**Files:**
- Modify: `apps/web/src/app/globals.css`
- Modify: `apps/web/src/app/layout.tsx`
- Modify: `apps/web/src/components/ui/Button.tsx`
- Modify: `apps/web/src/components/shared/SectionHeader.tsx`
- Create: `apps/web/src/components/shared/EditorialRail.tsx`
- Create: `apps/web/src/components/ui/ModalShell.tsx`

**Interfaces:**
- Produces:
  - `Button({ href?, children, variant?: "primary" | "outlined" | "ghost", size?: "sm" | "md" | "lg", className?, download?, type?, onClick?, disabled? })`
  - `SectionHeader({ title, description?, action?, className? })` — plain editorial heading (`h2`), optional description, optional right-aligned `action` slot (e.g. rail controls or "View all" link). Accepts optional deprecated `label?: string` prop so un-migrated Stage B pages still type-check until Stage B updates them, while NOT rendering `// label` eyebrows.
  - `EditorialRail({ id?, title, description?, viewAllHref?, viewAllLabel?, itemCount, children })` — client component providing the section header with prev/next scroll buttons (`aria-label`), optional `"View all"` link, and CSS `scroll-snap` horizontal container (`ref`-driven `scrollBy`).
  - `ModalShell({ open, onClose, title, subtitle?, ariaLabel, maxWidthClass?, children })` — flat portal modal (`createPortal` to `document.body`, `overscroll-behavior: contain`, `Escape` close, body scroll lock with scrollbar compensation, pure CSS transitions, zero `framer-motion`).

- [ ] **Step 1:** Update `apps/web/src/app/globals.css` with quiet dark tokens, 1-line swappable `--color-accent` (`--accent-brass: #d9a441`, `--accent-cobalt: #5b8def`), all 37 `--brand-*` tokens preserved, `color-scheme: dark`, global `:focus-visible` rule, `prefers-reduced-motion` guard, `.rail-scroll` scrollbar-hiding utility, and clean backward-compatible aliases for Stage B routes until Stage B completes.
- [ ] **Step 2:** Update `apps/web/src/app/layout.tsx`: add `export const viewport: Viewport = { themeColor: "#09090b" }`, set `display: "swap"` on Geist fonts, fix broken `icons: { icon: "/logo.png" }` → `"/assets/logo.png"`, move `<Analytics />` inside `<body>`, add skip-to-content link targeting `<main id="main-content">`.
- [ ] **Step 3:** Update `Button.tsx`, `SectionHeader.tsx`, and create `EditorialRail.tsx` and `ModalShell.tsx`.
- [ ] **Step 4:** Verify `npx tsc --noEmit` inside `apps/web`.

---

### Task A1 (Worker 1 — Gemini Helium High): Shell (`Navbar` + `Footer`)

**Files:**
- Modify: `apps/web/src/components/layout/Navbar.tsx`
- Modify: `apps/web/src/components/layout/Footer.tsx`
- Delete: `apps/web/src/components/layout/NavbarLoader.module.css`
- Delete: `apps/web/src/hooks/useScrollNavbar.ts`

**Interfaces:**
- Consumes: `NAV_LINKS`, `SOCIAL_LINKS` from `@/lib/constants`; `cn` from `@/lib/utils`; `SocialLink` from `@/types`.
- Produces: `Navbar()`, `Footer({ socialLinks? })`.

- [ ] **Step 1:** Rewrite `Navbar.tsx` as an instant sticky `64px` (`h-[var(--nav-height)]`) topbar with `border-b border-[var(--color-border)] bg-[var(--color-bg)]/95`. Remove the 3-phase boot sequence, scroll lock, `NavbarLoader.module.css`, `useScrollNavbar`, and all `framer-motion` imports. Keep `/assets/logo.png` with proper aspect ratio (`className="h-8 w-auto"` or explicit matched dims to eliminate console warning). Render nav links at `15px` (`text-[15px]`), sentence case, native tracking, with crisp accent underline/indicator on active route. Mobile menu button (`min-h-[44px] min-w-[44px]`, `aria-expanded`, `aria-controls`) toggles a clean flat dropdown drawer that closes on link click and `Escape`.
- [ ] **Step 2:** Rewrite `Footer.tsx`: hairline top border, left logo + `© {year} Gerald Manurung` (remove `"Made with passion."`), right social links at clean `14px` native case + commit SHA link in `tabular-nums` mono.
- [ ] **Step 3:** Delete `NavbarLoader.module.css` and `useScrollNavbar.ts` (verify zero remaining imports).

---

### Task A2 (Worker 2 — Gemini Helium High): Hero + About & Security Principles

**Files:**
- Modify: `apps/web/src/components/sections/HeroSection.tsx`
- Modify: `apps/web/src/components/sections/AboutSection.tsx`
- Delete: `apps/web/src/components/ui/reactBackground.tsx`

**Interfaces:**
- Consumes: `Button` from `@/components/ui/Button`; `SectionHeader` from `@/components/shared/SectionHeader`; `getStatTicker` from `@/lib/constants`; `CmsSiteProfile` from `@/types`.
- Produces: `HeroSection({ profile? })`, `AboutSection({ profile?, securityValues? })`.

- [ ] **Step 1:** Rewrite `HeroSection.tsx` without `framer-motion` or `TopographyBackground`. Compact left-aligned editorial layout (`pt-12 pb-14 lg:pt-16 lg:pb-16`, NOT `min-h-screen`), subtle live status row (6px `--color-success` dot + rotating `hero_status_messages` text without uppercase pill frame), crisp left-aligned `h1` (`clamp(2.5rem, 5vw, 4.25rem)`, `tracking-[-0.035em]`, `leading-[1.04]`, `text-balance`), subtitle, bio (`max-w-[60ch]`), primary CTA (`Get in Touch` → `/#contact`), outlined CTA (`Download CV` → `cvUrl`), and subtle text link (`Selected Builds` → `/#projects`).
- [ ] **Step 2:** Rewrite `AboutSection.tsx` (async server component, zero `AnimatedSection` / `framer-motion`). Accepts `{ profile?: CmsSiteProfile; securityValues?: string[] }`. Editorial 2-column layout (`lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]`) separated by top hairline border: left column has `SectionHeader`, bio paragraphs (`max-w-[60ch]`), a crisp hairline-ruled 4-stat strip (`tabular-nums` values + plain labels, no rounded-3xl icon bubbles), and merged **Security principles** list when `securityValues?.length`; right column has full-color editorial portrait (`aspect-[4/5]`, `rounded-xl border border-[var(--color-border)]`, `object-cover object-top`, no grayscale filter).
- [ ] **Step 3:** Delete `apps/web/src/components/ui/reactBackground.tsx`.

---

### Task A3 (Worker 3 — Gemini Helium High): Horizontal Rails (`Selected Builds` + `Certificates`) & Cards + Modals

**Files:**
- Modify: `apps/web/src/components/ui/ProjectCard.tsx`
- Modify: `apps/web/src/components/ui/CertificateCard.tsx`
- Modify: `apps/web/src/components/ui/ProjectDetailsOverlay.tsx`
- Modify: `apps/web/src/components/ui/CertificateDetailsOverlay.tsx`
- Modify: `apps/web/src/components/sections/ProjectsPreviewSection.tsx`
- Modify: `apps/web/src/components/sections/CertificatesSection.tsx`

**Interfaces:**
- Consumes: `EditorialRail` from `@/components/shared/EditorialRail`; `ModalShell` from `@/components/ui/ModalShell`; `TechIcon` from `@/components/ui/TechIcon`; `useOverlayHistory` from `@/hooks/useOverlayHistory`.
- Produces: `ProjectCard`, `CertificateCard`, `ProjectDetailsOverlay`, `CertificateDetailsOverlay`, `ProjectsPreviewSection({ projects? })`, `CertificatesSection({ certificates? })`.

- [ ] **Step 1:** Restyle `ProjectCard.tsx` and `CertificateCard.tsx`: flat `rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]`, flush `aspect-[16/10]` media header with bottom `1px` hairline, zero `.glass`, zero `hover:scale-[1.02]` bounce (use subtle border + surface tint shift), proper `:focus-visible` ring on card trigger button, preserve hover `previewVideo` / `previewGif` on `ProjectCard` (respecting `prefers-reduced-motion` via `matchMedia`), `tabular-nums` on certificate date.
- [ ] **Step 2:** Rewrite `ProjectDetailsOverlay.tsx` and `CertificateDetailsOverlay.tsx` using `ModalShell` (zero `framer-motion`). Preserve image gallery thumbnails on `ProjectDetailsOverlay`, full stack icons, status dot, and all external links (`githubUrl`, `liveUrl`, `writeupUrl`, `devpostUrl`, `credentialUrl`).
- [ ] **Step 3:** Rewrite `ProjectsPreviewSection.tsx` and `CertificatesSection.tsx` using `EditorialRail` (zero `framer-motion`, zero scroll-gated skeleton delay). `ProjectsPreviewSection` orders featured projects first (`featuredOrder` asc) then remaining published projects up to 8 total; `CertificatesSection` renders up to 8 published certificates. Both render cards inside `w-[84%] sm:w-[54%] lg:w-[41%] shrink-0 snap-start` wrappers and keep `useOverlayHistory` wired to their overlays.

---

### Task A4 (Worker 4 — Gemini Helium High): Core Stack Grid + Project Overlay & Clean Contact

**Files:**
- Create: `apps/web/src/components/ui/SkillProjectsOverlay.tsx`
- Modify: `apps/web/src/components/sections/SkillsSection.tsx`
- Modify: `apps/web/src/components/sections/ContactSection.tsx`
- Modify: `apps/web/src/components/ui/ContactVerificationModal.tsx`

**Interfaces:**
- Consumes: `ModalShell` from `@/components/ui/ModalShell`; `SectionHeader` from `@/components/shared/SectionHeader`; `Button` from `@/components/ui/Button`; `ProjectDetailsOverlay` from `@/components/ui/ProjectDetailsOverlay`; `useOverlayHistory` from `@/hooks/useOverlayHistory`; `BUILTIN_TECH_SYMBOLS`, `techIcons` from `@/lib/techIcons`; `sendEmail` from `@/lib/resend`; `Turnstile` from `@/components/ui/Turnstile`.
- Produces:
  - `SkillProjectsOverlay({ skill, projects?, onSelectProject?, onClose })` — flat modal via `ModalShell` showing up to 3 `relatedProjects` (clickable if matched in `projects` to open `ProjectDetailsOverlay`, otherwise linking to `/projects`), plus `"and N more"` link to `/projects` when `relatedProjects.length > 3`, and a clean plain empty state when `0` projects are linked.
  - `SkillsSection({ skills, projects?, showHeader?, title?, description? })` — static scannable tile grid (no spinning marquee, no `securityValues` aside since merged into `AboutSection`), clicking a tile opens `SkillProjectsOverlay` synced via `useOverlayHistory({ paramName: "skill" })`.
  - `ContactSection({ socialLinks?, staticStats?, availabilityText?, focusText? })` — clean 2-column form + direct links (no fake terminal box, submit button enabled until submitting, `"Sending…"`, `aria-live="polite"`, focus first invalid field, `autocomplete`, `spellCheck={false}` on email).
  - `ContactVerificationModal` — rewritten on `ModalShell` (zero `framer-motion`).

- [ ] **Step 1:** Create `SkillProjectsOverlay.tsx` and rewrite `SkillsSection.tsx` as a static scannable editorial grid with `SkillProjectsOverlay` + optional `ProjectDetailsOverlay` drill-down.
- [ ] **Step 2:** Rewrite `ContactVerificationModal.tsx` on `ModalShell` (zero `framer-motion`, preserving Turnstile state machine).
- [ ] **Step 3:** Rewrite `ContactSection.tsx` with clean flat form + direct editorial links column (removing macOS window dots and `$ whoami --contact` fake terminal).

---

### Task A5 (Coordinator): Integrate Home (`page.tsx`) & Stage A Verification Checkpoint

**Files:**
- Modify: `apps/web/src/app/page.tsx`

- [ ] **Step 1:** Update `apps/web/src/app/page.tsx` to pass `securityValues` into `AboutSection` and `projects` into `SkillsSection` for the 5-band editorial Home layout.
- [ ] **Step 2:** Run `npm run lint`, `npm test`, and `npm run build` from `apps/web`.
- [ ] **Step 3:** Capture fresh Playwright screenshots of redesigned `/` across `375x812`, `768x1024`, `1280x800`, and `1440x900` (plus test horizontal rail controls, Core Stack click overlay, Project Details overlay, and zero console errors/overflow).
- [ ] **Step 4:** Present Stage A screenshots & metrics to the user for visual approval before Stage B.

---

## Stage B — Inner Pages, Cleanup & Final Audit (Launches After Stage A Approval)

### Task B1 (Worker 1 — Gemini Helium High): `/projects` & `/certificates` Grids
- Modify: `apps/web/src/components/sections/ProjectsGrid.tsx`, `apps/web/src/components/sections/CertificatesGrid.tsx`, `apps/web/src/components/ui/ProjectCardSkeleton.tsx` (flat editorial filter tabs synced cleanly, zero `framer-motion`, zero `//` empty states).

### Task B2 (Worker 2 — Gemini Helium High): `/about` Page & Deduplication
- Modify: `apps/web/src/components/sections/DetailedAboutSection.tsx`, `apps/web/src/components/ui/ExperienceDetailsOverlay.tsx`, `apps/web/src/app/about/page.tsx` (reuse unified `SkillsSection`, flat timeline/cards, `ModalShell`, zero `framer-motion`).
- Delete: `apps/web/src/components/sections/LongSkillSection.tsx`, `apps/web/src/components/shared/AnimatedSection.tsx`.

### Task B3 (Worker 3 — Gemini Helium High): `/blog`, `/blog/[slug]`, `PageHeader`, `not-found.tsx`
- Modify: `apps/web/src/components/shared/PageHeader.tsx`, `apps/web/src/app/blog/page.tsx`, `apps/web/src/app/blog/[slug]/page.tsx`, `apps/web/src/mdx-components.tsx`, `apps/web/src/app/not-found.tsx` (editorial article list, `<68ch` reading measure, crisp sticky TOC, flat code blocks, zero `//` labels).

### Task B4 (Coordinator): Final Dependency Cleanup, Audit & Docs Sync
- Remove `framer-motion` and unused `geist` from `apps/web/package.json` (`npm install` inside `apps/web`), clean unused legacy CSS classes from `globals.css` and unused constants (`NAVBAR_BOOT_DEBUG*`) from `constants.ts`.
- Run full review gates: Vercel `web-design-guidelines`, `vercel-react-best-practices`, `web-perf` / Playwright responsive & interactive sweep across all routes, `ponytail-review`, `npm run build` / `lint` / `test`.
- Sync `apps/web/AGENTS.md` to reference `apps/web/DESIGN.md` and run `graphify update .`.
