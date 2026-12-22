# apps/web — Apple Pro Kinetic Design System (`geraldmanurung.site`)

Source of truth for the visual system, layout grammar, typography, motion architecture, and component craft of `apps/web`. Strictly scoped to `apps/web` (`apps/dashboard` is unaffected). All Supabase CMS contracts (`src/lib/cms.ts`), dynamic categories, `/api/revalidate`, Turnstile/Resend/Upstash contact security, and the file-based MDX blog pipeline remain intact.

---

## 1. Visual Thesis & Audience

- **Primary job:** Hiring & engineering proof. Recruiters and engineers must be able to scan selected builds, core stack, experience, trust stats, and CV/contact within 10 seconds of landing.
- **Aesthetic direction:** Apple Pro Kinetic dark monochrome engineering portfolio (`#000000` obsidian ground, sculpted dark titanium surfaces with `1px` top specular rim, restrained frosted glass chrome) paired with Mindly-style editorial serif display typography (`Instrument Serif` regular + italic), Lena Park hero trust statistics above the fold, and one 1-line-swappable precision engineering accent.
- **Signature interaction:** Horizontal CSS `scroll-snap` editorial rails for **Selected Builds** and **Certifications**, a live zero-CLS role typewriter (`Software Engineer` ↔ `Security Engineer`), shared-element `layoutId` active indicators, subtle scroll-scrubbed portrait depth, pointer-tracking Bento specular sheen, and instant flat detail modals with browser back-button dismissal (`useOverlayHistory`).

---

## 2. Explicit Ban List (Anti-Patterns)

Do not introduce or retain any of the following in `apps/web`:

- Fullscreen scroll-locking boot splash or theatrical capsule-morph navbar
- Animated 3D WebGL scenes, canvas particle backgrounds, or heavy video backgrounds
- Full `motion.*` imports inside `<LazyMotion strict>` (always use `m.*` from `"motion/react"`)
- Frosted blur on regular content cards or Bento tiles (limit `.apple-glass` strictly to Navbar, floating rail controls/pills, Core Stack floating cards, and modal backdrop)
- Neon/purple glow backdrops, `.text-gradient` display fills, or bouncy elastic springs
- `// label` code-comment eyebrows, `01 / 02` decorative section numbering, or uppercase tracked-out mono nav links
- Fake terminal panels (`$ whoami --contact`, macOS window dots) or cliché footer copy
- Continuous spinning logo marquees
- `transition: all` (always transition explicit properties)
- `outline-none` without a visible `:focus-visible` replacement
- Card-inside-card text boxes (max two visual levels: canvas → sculpted surface)

---

## 3. Color System & 1-Line Swappable Accent

Defined in `apps/web/src/app/globals.css` (`:root`). Dark-only (`color-scheme: dark`, `viewport.themeColor: "#000000"`).

### Surface & Lighting Ladder (Apple Pro Dark)

| Token | Value | Role |
|---|---|---|
| `--color-bg` | `#000000` | Primary obsidian page canvas |
| `--color-bg-secondary` | `#0b0b0d` | Subtle recessed band alternation / form inputs |
| `--color-surface` | `#141416` | Sculpted showcase cards, Bento tiles, panels |
| `--color-surface-elevated` | `#1c1c1f` | Elevated controls, dropdowns, modal panels |
| `--color-surface-hover` | `#222226` | Interactive hover fill |
| `--color-border` | `rgba(255, 255, 255, 0.1)` | 1px hairline dividers and card edges |
| `--color-border-hover` | `rgba(255, 255, 255, 0.22)` | Hover / active hairline edge |
| `--color-specular-top` | `rgba(255, 255, 255, 0.18)` | 1px top-edge rim highlight on `.apple-surface` |
| `--color-glass-bg` | `rgba(10, 10, 12, 0.72)` | Frosted `.apple-glass` surface (`saturate(180%) blur(20px)`) |

### Ink Ladder (WCAG AA >= 4.5:1 on `#000` and `#141416`)

| Token | Value | Role |
|---|---|---|
| `--color-text-primary` | `#f5f5f7` | Display headlines, bright emphasis spans, active labels |
| `--color-text-secondary` | `#a1a1a6` | Apple-calibrated muted body prose & descriptions |
| `--color-text-muted` | `#86868b` | Captions, mono metadata, micro-labels |

### 1-Line Swappable Accent Configuration

```css
/* Accent presets — swap only --color-accent to change site-wide */
--accent-brass: #d9a441;       /* default warm titanium-gold on #000 */
--accent-apple-blue: #2997ff;  /* Apple Pro Blue preset */
--accent-cobalt: #5b8def;      /* cobalt preset */
--color-accent: var(--accent-brass);
--color-accent-ink: #000000;
--color-accent-hover: color-mix(in srgb, var(--color-accent) 86%, white);
--color-accent-secondary: var(--color-accent-hover);
--color-accent-dark: color-mix(in srgb, var(--color-accent) 72%, black);
--color-accent-dim: color-mix(in srgb, var(--color-accent) 12%, transparent);
--color-accent-border: color-mix(in srgb, var(--color-accent) 36%, transparent);
--color-accent-glow: color-mix(in srgb, var(--color-accent) 18%, transparent);
```

- **Button & accent separation:** `Button variant="primary"` is a **monochrome white pill** (`rounded-full bg-[var(--color-text-primary)] text-[#000000] hover:bg-white`) site-wide (`Navbar`, `Hero`, `Contact`, `ContactVerificationModal`, `404`). Restrict `--color-accent` to precision engineering accents: active nav underline (`[data-nav-active-line]`), `NavbarProgress` sweep, live typewriter caret, active Core Stack ring, `:focus-visible` outlines, and link hover states.
- **Semantic status tokens:** `--color-success: #22c58b`, `--color-warning: #eab308`, `--color-danger: #ef4444`.
- **Brand tokens:** Preserve all 37 `--brand-*` tokens in `:root` for `src/lib/techIcons.tsx`.
- **Utility classes (`globals.css`):** `.font-display` (`Instrument Serif`), `.apple-surface` (surface fill + hairline border + top specular inset), `.apple-specular-top`, `.apple-glass` (`--color-glass-bg` + `saturate(180%) blur(20px)`), `.caret-blink`.

---

## 4. Typography & Reading Rhythm

Loaded in `apps/web/src/app/layout.tsx` via `next/font/google` (`display: "swap"`):
- **Display Serif (`--font-display`):** `Instrument_Serif` (`weight: "400"`, `style: ["normal", "italic"]`, `subsets: ["latin"]`, `variable: "--font-instrument-serif"`). Mapped to `--font-serif` in `@theme inline` and `.font-display`.
- **UI & Body Sans (`--font-body`):** `Geist` (`--font-geist-sans`).
- **Technical Mono (`--font-code`):** `Geist_Mono` (`--font-geist-mono`).

| Role | Font & Weight | Size / Leading / Tracking | Usage |
|---|---|---|---|
| Hero Display Line 1 | `Instrument Serif` regular (400) | `clamp(2.9rem, 5.6vw, 5rem)` / `0.98` / `-0.02em` | `{profile.hero_headline}` |
| Hero Live-Typed Role | `Instrument Serif` *italic* (400) | `clamp(2.25rem, 5.2vw, 4.65rem)` / `1.04` / `-0.015em` | `<RoleTypewriter>` (`Software Engineer` ↔ `Security Engineer`) |
| Section `h2` | `Instrument Serif` regular + optional italic accent word | `clamp(2.1rem, 3.8vw, 3.25rem)` / `1.06` / `-0.015em` | `SectionHeader` band headings |
| Inner Page `h1` | `Instrument Serif` regular (400) | `clamp(2.6rem, 5vw, 4.25rem)` / `1.02` / `-0.02em` | `PageHeader` on inner routes |
| Card & Bento `h3` | `Geist` medium/semibold (500–600) | `1.125rem`–`1.25rem` / `1.25` / `-0.02em` | Project, Bento, and certificate titles |
| Body Prose | `Geist` regular (400) | `0.9375rem`–`1rem` (`15–16px`) / `1.65` | Max measure `54ch`–`62ch` |
| Hero Stat Numbers | `Geist` semibold (`tabular-nums`) | `clamp(1.75rem, 2.6vw, 2.35rem)` / `1.05` / `-0.03em` | Lena Park trust band values |
| Navigation & Mono | `Geist` (`14px`–`15px` sentence case) / `Geist Mono` (`11px`–`13px`, `tabular-nums`) | `1`–`1.2` | Nav links, counts, dates, commit SHA |

---

## 5. Layout Grid & Horizontal Editorial Rails

- Container: `--max-width: 1200px`, horizontal padding `px-5 sm:px-8`.
- Sticky topbar: `--nav-height: 52px`, `.apple-glass` frosted bar with flush `border-b border-[var(--color-border)]`, centered desktop nav with sliding `layoutId="nav-active-indicator"` underline (`-bottom-px z-10`), right white pill CTA (`Get in touch ↗`), and `NavbarProgress`. Never put `overflow-hidden` on `<header>` or `<nav>`.
- Band separation: Hairline rules (`border-t border-[var(--color-border)]`) with generous negative space.
- **Editorial Horizontal Rail (`EditorialRail`):**
  - Native CSS horizontal scroll container (`snap-x snap-proximity scroll-smooth`, hidden scrollbar) with card-stride Prev/Next frosted circular `44×44` buttons and auto-hidden controls when no overflow.

---

## 6. Home (`/`) Architecture

1. **Asymmetric Editorial Hero (Mindly × Lena Park × Apple Pro Dark)**
   - Top 2-column split (`lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-center`) on `#000000` with subtle dark studio falloff behind the portrait.
   - Left: live `--color-success` status line, `h1` (`Instrument Serif` headline + italic `<RoleTypewriter>`), CMS-parsed credential line from `profile.hero_subtitle`, Apple prose `profile.hero_bio`, and pill CTAs (`Get in Touch ↗` primary white pill, `Download CV` frosted outlined pill, `Selected Builds` ghost link).
   - Right: `ParallaxFrame` sculpted `rounded-3xl` `aspect-[4/5]` dark studio portrait with tonal grading and soft obsidian vignette (no text/badges over the photo).
   - Bottom full-width Lena Park trust band (`dl`): 4 live `getStatTicker` metrics (`grid-cols-2 sm:grid-cols-4`, vertical hairline dividers on `sm+`, `tabular-nums`), positioned above the fold on `1440×900`.
2. **Selected Builds (`EditorialRail`)**
   - `Instrument Serif` header with `RevealMask`, frosted circular Prev/Next buttons, `rounded-3xl` `.apple-surface` `ProjectCard` frames with smooth GPU image zoom (`scale-[1.03]`), hover preview media, and `ProjectDetailsOverlay` (`useOverlayHistory`).
3. **About & Engineering Principles (Apple Bento)**
   - Sculpted Bento grid using `SpotlightSurface` (zero-state pointer-tracking specular sheen): left anchor card (`Instrument Serif` title, muted-vs-bright prose, `"More about me ↗"` link) paired with a 2×2 principles grid (`securityValues`, accent indicator dot + bold lead + muted detail). No duplicated stat strip.
4. **Core Stack & Certifications**
   - **Core Stack:** Domain-filterable circular titanium logo cluster with sliding `layoutId="skills-category-pill"` tabs. Clicking a logo keeps the page sharp (zero full-screen blur), dims unselected circles, illuminates the active circle with `--color-accent`, and reveals frosted `.apple-glass` floating project cards linking `"and N more…"` to `/projects?tech=<key>`. Reused on `/about`.
   - **Certifications (`EditorialRail`):** Matching `Instrument Serif` header, frosted rail controls, and `rounded-3xl` `CertificateCard` frames opening `CertificateDetailsOverlay`.
5. **Clean Contact**
   - 2-column split: sculpted `rounded-3xl` `.apple-surface` form (`#0b0b0d` inputs, monochrome pill submit `Send message` / `Sending…`, Turnstile + Resend + Upstash + honeypot preserved) paired with hairline-ruled direct links.

---

## 7. Motion Architecture (`motion` via `LazyMotion`)

- **Package & Provider:** `motion` loaded through `src/lib/motion-features.ts` (async default export of `domMax`) and `src/components/motion/MotionProvider.tsx` (`<MotionConfig reducedMotion="user"><LazyMotion features={loadMotionFeatures} strict>`). Always use `m.*` components — never full `motion.*`.
- **Tokens (`src/lib/motion.ts`):** `APPLE_EASE = [0.22, 1, 0.36, 1]`, `APPLE_SPRING = { type: "spring", stiffness: 420, damping: 36, mass: 0.8 }`, `VIEWPORT_ONCE = { once: true, amount: 0.2 }`, `DURATION = { fast: 0.22, base: 0.45, slow: 0.68 }`.
- **Primitives (`src/components/motion/`):**
  - `RoleTypewriter.tsx` — zero-CLS grid-overlay sizer holding widest role, initial SSR render of `"Software Engineer"`, `data-role-typewriter` visual span (`aria-hidden="true"`), `sr-only` `"Software & Security Engineer"`, static under `useReducedMotion()`.
  - `Reveal.tsx` — `RevealMask` (clipped vertical headline reveal) and `RevealFade` (subtle `y` + opacity stagger, viewport-once).
  - `ParallaxFrame.tsx` — GPU `transform`-only `useScroll` + `useTransform` wrapper, disabled when `useReducedMotion()` is true.
  - `SpotlightSurface.tsx` — CSS-variable pointer-tracking specular sheen (`--mx` / `--my`, zero React re-renders).
- **Accessibility & Performance Floor:**
  - Skip-to-content link targeting `<main id="main-content">`, visible `2px solid var(--color-accent)` `:focus-visible` outlines, `min-h-[44px]` touch targets, `Escape` close + scroll lock + focus restoration on every `ModalShell`, and `prefers-reduced-motion` respected across CSS and `motion`.
  - `<Analytics />` inside `<body>`; `viewport.themeColor = "#000000"`; valid `/assets/logo.png` icon metadata; explicit image dimensions.
