# apps/web — Editorial Design System (`geraldmanurung.site`)

Source of truth for the visual system, layout grammar, typography, motion policy, and component craft of `apps/web`. Strictly scoped to `apps/web` (`apps/dashboard` is unaffected). All Supabase CMS contracts (`src/lib/cms.ts`), dynamic categories, `/api/revalidate`, Turnstile/Resend contact security, and the file-based MDX blog pipeline remain intact.

---

## 1. Visual Thesis & Audience

- **Primary job:** Hiring & engineering proof. Recruiters and engineers must be able to scan selected builds, core stack, experience, and CV/contact within 10 seconds of landing.
- **Aesthetic direction:** Quiet dark monochrome editorial engineering portfolio with one deliberate, restrained accent color. Typography, alignment, hairline rules, and generous negative space carry the hierarchy instead of decorative chrome.
- **Signature interaction:** Horizontal CSS `scroll-snap` editorial shelves (inspired by streaming browse rails) for **Selected Builds** and **Certificates** on Home (`/`), paired with instant flat detail modals that preserve scroll position and support browser back-button dismissal (`useOverlayHistory`).

---

## 2. Explicit Ban List (Anti-Patterns)

Do not introduce or retain any of the following in `apps/web`:

- Fullscreen scroll-locking boot splash (`NavbarLoader.module.css`) or theatrical capsule-morph navbar
- Animated canvas backgrounds (`TopographyBackground` / `reactBackground.tsx`)
- `framer-motion` in redesigned components or scroll-triggered section fade-ups (`AnimatedSection` motion wrapper)
- Frosted `.glass` cards, `.glow` box-shadows, or `.text-gradient` display fills
- `// label` code-comment eyebrows, `01 / 02` decorative numbering, or uppercase tracked-out mono nav links
- Fake terminal panels (`$ whoami --contact`, macOS window dots) or cliché footer copy (`Made with passion.`)
- Continuous spinning logo marquees (`SkillsSection` / `LongSkillSection` marquee)
- `transition: all` (always transition explicit properties)
- `outline-none` without a visible `:focus-visible` replacement
- Card-inside-card text boxes (max two visual levels: canvas → flat surface)

---

## 3. Color System & 1-Line Swappable Accent

Defined in `apps/web/src/app/globals.css` (`:root`). Dark-only (`color-scheme: dark`, `<meta name="theme-color" content="#09090b">`).

### Surface & Border Ladder (Quiet Dark Ground)

| Token | Value | Role |
|---|---|---|
| `--color-bg` | `#09090b` | Primary page canvas |
| `--color-bg-secondary` | `#0f0f12` | Subtle recessed band / alternating fill |
| `--color-surface` | `#141418` | Cards, modal panels, form inputs |
| `--color-surface-hover` | `#1b1b21` | Interactive hover surface |
| `--color-border` | `rgba(255, 255, 255, 0.10)` | 1px hairline dividers and card edges |
| `--color-border-hover` | `rgba(255, 255, 255, 0.22)` | Hover / active hairline edge |

### Ink Ladder

| Token | Value | Role |
|---|---|---|
| `--color-text-primary` | `#f4f4f1` | Headings, primary labels, active nav |
| `--color-text-secondary` | `#a8a8a3` | Running body copy (WCAG AA > 4.5:1) |
| `--color-text-muted` | `#787873` | Captions, dates, secondary metadata |

### 1-Line Swappable Accent Configuration

```css
/* Accent presets — change only --color-accent to switch site-wide */
--accent-brass: #d9a441;
--accent-cobalt: #5b8def;
--color-accent: var(--accent-brass);
--color-accent-ink: #09090b;
--color-accent-hover: color-mix(in srgb, var(--color-accent) 86%, white);
--color-accent-secondary: var(--color-accent-hover);
--color-accent-dark: color-mix(in srgb, var(--color-accent) 72%, black);
--color-accent-dim: color-mix(in srgb, var(--color-accent) 12%, transparent);
--color-accent-border: color-mix(in srgb, var(--color-accent) 36%, transparent);
```

- **Usage rule:** Use `--color-accent` sparingly — primary CTA fill, active nav underline, `:focus-visible` ring, and interactive hover highlights. Never use it as a glowing backdrop, gradient wash, or card fill.
- **Semantic status tokens:** `--color-success: #22c58b`, `--color-warning: #eab308`, `--color-danger: #ef4444`.
- **Brand tokens:** Preserve all 37 `--brand-*` tokens for `src/lib/techIcons.tsx`.

---

## 4. Typography & Reading Rhythm

Fonts: `Geist` (`--font-geist-sans`) and `Geist_Mono` (`--font-geist-mono`) via `next/font/google` with `display: "swap"`. Remove unused `geist` npm dependency during final cleanup.

| Role | Size / Leading / Tracking | Notes |
|---|---|---|
| Hero `h1` | `clamp(2.5rem, 5vw, 4.25rem)` / `1.04` / `-0.035em` | Weight `600`, `text-wrap: balance`, left-aligned |
| Section `h2` | `clamp(1.5rem, 2.4vw, 2.125rem)` / `1.15` / `-0.025em` | Weight `600`, `text-wrap: balance` |
| Card `h3` | `1.125rem` (`18px`) / `1.3` / `-0.015em` | Weight `500`, single-line or clean wrap |
| Body copy | `0.9375rem`–`1rem` (`15–16px`) / `1.65` | Max measure `62ch` (`< 80ch`) |
| Navigation | `0.9375rem` (`15px`) / `1` / `0` | Sentence case, native spacing, never uppercase mono |
| Mono metadata | `0.75rem`–`0.8125rem` (`12–13px`) | `Geist Mono`, `font-variant-numeric: tabular-nums` for counts, dates, commit SHA |

---

## 5. Layout Grid & Horizontal Editorial Rails

- Container: `--max-width: 1200px`, horizontal padding `px-5 sm:px-8`.
- Sticky topbar: `--nav-height: 52px`, `border-b border-[var(--color-border)]`, opaque/near-opaque `#09090b` (`bg-[var(--color-bg)]/95`).
- Band separation: Clean `border-t border-[var(--color-border)]` with generous vertical breathing room (`py-16 lg:py-20`).
- **Editorial Horizontal Rail (`EditorialRail`):**
  - Native CSS horizontal scroll container (`flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2`, subtle hidden/thin scrollbar) with right-edge peek so the next card is visibly cropped by the viewport/container edge.
  - Card width in rail: `w-[84%] sm:w-[54%] lg:w-[41%] shrink-0 snap-start` (~2.35 cards visible at 1200px).
  - Header bar aligns section title/description on the left with inline Prev / Next 40px–44px buttons (`aria-label` + disabled state at scroll bounds) and a `"View all"` link on the right.
  - Full keyboard & touch support; no custom JS drag hijacking.

---

## 6. Home (`/`) 5-Band Architecture

1. **Compact Editorial Hero (with Portrait)**
   - Top spacing `pt-10 pb-12 lg:pt-14 lg:pb-14` inside `<main>` (no `min-h-screen` dead void) so Band 2 begins right near the desktop fold.
   - 2-column split (`lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-center`): left side holds live CMS status line (6px `--color-success` dot + plain text), crisp H1 (`profile.hero_headline`), concise subtitle & bio (`max-w-[60ch]`), primary accent CTA (`Get in Touch`), secondary hairline CTA (`Download CV`), and subtle jump link (`Selected Builds`); right side holds full-color editorial portrait (`aspect-[4/5]`, `max-w-[20rem]`, `rounded-xl border border-[var(--color-border)]`, `object-cover object-top`, `priority`).
2. **Selected Builds (Horizontal Rail)**
   - Ordered with `featured` projects first (sorted by `featuredOrder`), followed by remaining published projects up to 8 items total.
   - Flat `ProjectCard` (`rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]`), flush `aspect-[16/10]` top media (supports quiet hover `previewVideo` / `previewGif`, stops under `prefers-reduced-motion`), title + status indicator, 2-line description, compact stack row, external links, click opens flat `ProjectDetailsOverlay` (`useOverlayHistory`).
3. **Compact About & Engineering Principles**
   - Tight, low-height editorial band (`py-10 lg:py-14`) with a `"More about me"` link to `/about`.
   - 2-column horizontal split (`lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]`): left holds concise bio paragraphs + inline hairline-ruled 4-stat strip (`tabular-nums`); right (separated by left hairline on desktop) holds the 4 concise Engineering Principles (`securityValues` CMS field).
4. **Core Stack & Certificates**
   - **4a. Core Stack:** Domain-filterable circular logo cluster (`All`, `Languages`, `Web & Frameworks`, `Data & Streaming`, `Infrastructure & Ops`, `Security`, hiding empty categories). Each item is a circular logo button (`h-14 w-14` / `h-16 w-16 rounded-full`) with label and subtle project count badge. Clicking a circle keeps the page razor-sharp (zero full-screen blur), gently dims only unselected circles (`opacity-30`), illuminates the active circle with `--color-accent`, and floats separated project reference cards with 2-line descriptions right beside the circle via a 1px hairline connector (auto-flipping left near the right edge, allowing instant 1-click switching to any other logo; clicking a project opens `ProjectDetailsOverlay`) plus `"and N more…"` linking to `/projects` when `> 3`. Reused on `/about` in Stage B.
   - **4b. Certificates (Horizontal Rail):** Up to 8 published certificates in the same `EditorialRail` grammar (`CertificateCard` with flush 16:10 document preview, issuer, title, status, summary, date in `tabular-nums`, click opens `CertificateDetailsOverlay`) + `"View all"` link to `/certificates`.
5. **Clean Contact**
   - 2-column split (`lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]`).
   - Left: Flat contact form (`bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-6`), explicit labels (`htmlFor`), `autocomplete`, `spellCheck={false}` on email, submit button stays enabled until request starts (shows `"Sending…"`), `aria-live="polite"` notifications, inline error focus, keeping honeypot + `ContactVerificationModal` (Turnstile) + `sendEmail` server action.
   - Right: Plain availability & current focus readout + hairline-ruled social links list (`socialLinks`), zero fake terminal chrome.

---

## 7. Motion, Accessibility & Performance Floor

- **Pure CSS-first:** Zero `framer-motion` in redesigned components. Animate only `opacity` and `transform` with explicit `transition-property`.
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` disables animations, smooth scroll, and hover video autoplay.
- **Keyboard & Focus:** Skip-to-content link in `layout.tsx`; visible `2px solid var(--color-accent)` `:focus-visible` outlines on every button, link, card trigger, and input; `overscroll-behavior: contain` and `Escape` close on every modal; `min-h-[44px]` touch targets on interactive controls.
- **Metadata & HTML validity:** `<Analytics />` inside `<body>`; `viewport.themeColor = "#09090b"`; valid favicon path (`/assets/logo.png` / `app/icon.png`, zero 404s); explicit dimensions on every `<img>` / `<Image>`.
