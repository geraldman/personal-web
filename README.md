# personal-web

[![CI](https://github.com/geraldman/personal-web/actions/workflows/ci.yml/badge.svg)](https://github.com/geraldman/personal-web/actions/workflows/ci.yml)
[![Live Portfolio](https://img.shields.io/badge/live-geraldmanurung.site-f2f2ee?style=flat&labelColor=0d0d14)](https://geraldmanurung.site)
[![License: MIT](https://img.shields.io/badge/license-MIT-b2b2ac?style=flat&labelColor=0d0d14)](LICENSE)

Monorepo for Gerald Manurung's personal portfolio and private Portfolio CMS — built as two independent Next.js 16 applications backed by Supabase Postgres, Storage, and on-demand ISR.

| App | Domain | Role |
| --- | --- | --- |
| [`apps/web`](apps/web) | [geraldmanurung.site](https://geraldmanurung.site) | Public developer & security portfolio |
| [`apps/dashboard`](apps/dashboard) | `dashboard.geraldmanurung.site` | Private single-owner Portfolio CMS |

---

## Architecture

```text
  Owner (GitHub OAuth + RLS is_owner())
                 │
                 ▼
     apps/dashboard (Next.js 16)
     ├─ Client-side WebP conversion & SVG sanitization
     ├─ Signed uploads ──────────────────────► Supabase Storage (portfolio-media)
     ├─ CMS CRUD & dynamic categories ───────► Supabase Postgres (RLS + FKs)
     └─ Publish / edit webhook ──────────────► POST /api/revalidate (Bearer secret)
                                                        │
                                                        ▼
                                            apps/web (Next.js 16 ISR)
                                            ├─ Cached public anon reads
                                            └─ Static fallbacks if DB unavailable
```

---

## Highlights

### Public Portfolio (`apps/web`)
- **Dark-only monochrome design system** using Tailwind CSS v4 CSS custom properties (`Geist` & `Geist Mono`) with subtle Framer Motion transitions and history-synced detail overlays.
- **CMS-driven content with offline fallbacks:** Projects (cover, gallery carousel, hover GIF/video, tech stack icons, Homepage Top-3 Selected Builds), Skills marquee, Certificates, structured About sections (`timeline`, `cards`, `markdown`), and profile/social links.
- **Dynamic category filters:** Project and certificate filter pills respect CMS display labels and sort order while hiding empty categories.
- **MDX blog:** File-based writeups in `apps/web/src/content/blog/` with auto-derived table of contents.
- **Hardened contact form:** Server Action backed by Resend, Cloudflare Turnstile verification, Upstash Redis rate limiting, and honeypot validation.

### Private Portfolio CMS (`apps/dashboard`)
- **Defense-in-depth single-owner auth:** GitHub OAuth allowlist checked at auth callback, `(admin)` layout, every Server Action / Route Handler, and Postgres Row Level Security (`public.is_owner()`).
- **Full content management:** Draft/Publish workflow across Projects, Featured Top-3 slots, Skills & Logos, Certificates, About sections, Hero/Profile copy, and Social Links.
- **Dynamic category management:** Inline `CategoriesManager` panels on `/projects` and `/certificates` to create, rename, reorder, and safely delete unused categories (`ON DELETE RESTRICT`).
- **Media pipeline:** Automatic in-browser raster-to-WebP conversion, signed direct uploads for large media (up to 20 MB), server-side SVG sanitization, and automatic Storage cleanup when assets are replaced.
- **On-demand live sync:** Mutations on published content trigger tag-based cache revalidation (`projects`, `skills`, `certificates`, `about`, `profile`) on `apps/web` with non-blocking failure warnings and a manual **Sync Live Site** fallback.

---

## Tech Stack

- **Framework:** Next.js 16.2 (App Router, Turbopack), React 19, TypeScript (strict)
- **Styling & Motion:** Tailwind CSS v4, Framer Motion, `react-icons`, `clsx` + `tailwind-merge`
- **Backend & Data:** Supabase (Postgres, Auth, Storage, RLS), `@supabase/ssr`, `@supabase/supabase-js`
- **Services:** Resend (contact email), Cloudflare Turnstile, Upstash Redis, Vercel Analytics
- **Testing & CI:** Node.js 22 native test runner (`node --experimental-strip-types --test`), ESLint 9, GitHub Actions, Dependabot

---

## Repository Structure

```text
.
├── apps/
│   ├── web/                  # Public portfolio (geraldmanurung.site)
│   │   ├── src/              # App Router pages, sections, UI overlays, CMS loader, MDX blog
│   │   └── tests/            # Unit tests (category utils, CMS fallback, revalidate route)
│   └── dashboard/            # Private Portfolio CMS (dashboard.geraldmanurung.site)
│       ├── src/              # Admin routes, server actions, media converter, CMS managers
│       ├── supabase/         # SQL migrations and generated database.types.ts
│       └── tests/            # Unit tests (categories, featured order, media presets, SVG, sync)
├── .github/
│   ├── workflows/ci.yml      # Path-filtered CI + repo hygiene & migration RLS guardrails
│   └── dependabot.yml        # Weekly grouped dependency updates per app
└── docs/                     # Design specs, implementation plans, and design system audit
```

---

## Local Development

There are **no npm workspaces** — each app owns its own `package.json` and `node_modules`. Run `npm` commands from inside the target app directory only.

**Prerequisites:** Node.js 22+

### Portfolio (`apps/web` — port `3000`)

```bash
cd apps/web
npm ci
npm run dev
```

Runs with static fallback data even without Supabase credentials. Configure `.env.local` for live CMS reads, Resend contact emails, Turnstile, Upstash rate limiting, and `REVALIDATE_SECRET`.

### Dashboard (`apps/dashboard` — port `3001`)

```bash
cd apps/dashboard
npm ci
cp .env.example .env.local   # fill in Supabase, GitHub owner ID, WEB_SITE_URL, REVALIDATE_SECRET
npm run dev
```

### Verification Commands

Run inside `apps/dashboard` or `apps/web`:

```bash
npm test            # Node built-in test runner
npx tsc --noEmit    # Strict TypeScript check
npm run lint        # ESLint
npm run build       # Production Next.js build
```

---

## CI & Deployment

- **GitHub Actions (`.github/workflows/ci.yml`):** Path-filtered jobs run `apps/dashboard` and `apps/web` independently alongside repo-wide hygiene checks (blocked `.env` commits, root manifest guard, undefined CSS token guard, secret-pattern scan, and Supabase migration naming + RLS verification).
- **Vercel:** Deployed as two separate Vercel projects with Root Directories `apps/web` and `apps/dashboard`, each using an Ignored Build Step (`git diff --quiet HEAD^ HEAD -- .`) so changes in one app do not rebuild the other.

---

## License

[MIT](LICENSE) © 2026 Gerald Manurung
