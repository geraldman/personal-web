# apps/dashboard — Agent Instructions

dashboard.geraldmanurung.site — challenge tracker + (later) portfolio CMS. Independent Next.js
app, own `package.json`, no npm workspaces. See `docs/planning/MASTER-PLAN.md` and
`docs/planning/EXECUTION-PLAN.md` at the repo root for the full plan.

## Ownership

- `src/**`, `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`,
  `eslint.config.mjs`, `.gitignore`, this file — worker-a (frontend).
- `supabase/**` (migrations, seed, functions, `database.types.ts`) — worker-b (backend).
- `.env`, `.env.example` — orchestrator only.

Never edit outside your own ownership without going through the orchestrator.

## Stack

Next.js 16.2.x App Router, TypeScript strict, Tailwind CSS v4, `@supabase/ssr` (not
`@supabase/auth-helpers`, which is deprecated), `clsx` + `tailwind-merge` via `cn()` in
`lib/utils.ts`. Fonts: `next/font/google` (`Geist` + `Geist_Mono`), same pattern as `apps/web`.

The marketing navbar's scroll-locking boot sequence (`NavbarLoader.module.css`) is deliberately
omitted — this is an authenticated app shell, not a marketing landing page.

## Color system

Dark-only monochrome palette, mirrored verbatim from production `apps/web/src/app/globals.css` into
`src/app/globals.css` (no light mode, no theme toggle, no blue or cyan).

```css
--color-bg: #050508;
--color-bg-secondary: #0a0a10;
--color-surface: #0d0d14;
--color-surface-hover: #12121c;
--color-border: rgba(255, 255, 255, 0.14);
--color-border-hover: rgba(255, 255, 255, 0.34);
--color-accent: #f2f2ee;
--color-accent-secondary: #ffffff;
--color-accent-dark: #9c9c95;
--color-accent-dim: rgba(255, 255, 255, 0.12);
--color-accent-glow: rgba(255, 255, 255, 0.28);
--color-text-primary: #f5f5f2;
--color-text-secondary: #b2b2ac;
--color-text-muted: #6f6f6a;
--color-success: #00e5a0;
--color-warning: #f0b429;
--color-danger: #ff4d6a;
```

- **Color-bearing base rules & utilities (`src/app/globals.css`):**
  - `body`: `background: var(--color-bg); color: var(--color-text-primary);`
  - `::selection`: `background: var(--color-accent-dim); color: var(--color-text-primary);`
  - `.glass`: `background: rgba(13, 13, 20, 0.75); border: 1px solid var(--color-border); backdrop-filter: blur(14px);`
  - `.glow`: `box-shadow: 0 0 28px var(--color-accent-glow);`
  - `.text-gradient`: `linear-gradient(112deg, var(--color-accent) 0%, var(--color-accent-secondary) 100%)` clipped to text.
  - `.overlay-scrollbar`: thumb `var(--color-border-hover)`, hover thumb `var(--color-accent-dim)`, track `transparent`.
- **Tailwind v4 `@theme inline`:** Registers zero color tokens (only `--font-sans`, `--font-mono`,
  `--breakpoint-xs: 480px`). Components must use arbitrary `var(--color-*)` syntax (e.g.
  `bg-[var(--color-surface)]`, `text-[var(--color-text-primary)]`, `border-[var(--color-border)]`),
  never Tailwind color utilities like `text-accent` and never hex literals.
- **Hue boundaries:** Only `--color-success`, `--color-warning`, and `--color-danger` (status only),
  `platforms.brand_color` applied inline on `PlatformIcon` (the 37 `--brand-*` tokens from
  `apps/web/src/app/globals.css` are deliberately omitted), and `record_kinds.color` holding a
  `--color-*` token suffix (e.g. `'accent'`), never a hex literal.
- **Charts:** Monochrome opacity/lightness ramps off `--color-accent`, plus semantic status tokens
  only. Never introduce a categorical hue palette.
- **Forbidden undefined tokens:** `--color-text-tertiary` and `--color-border-strong` do **not**
  exist in production `globals.css`. Use `--color-text-muted` (`#6f6f6a`) and
  `--color-border-hover` (`rgba(255, 255, 255, 0.34)`).

## Next.js 16 conventions

- The root convention file is `src/proxy.ts` exporting `proxy()`, not `middleware.ts` /
  `middleware()`. `src/lib/supabase/middleware.ts` is an ordinary helper module (not a Next
  convention file) and keeps that name to match the upstream `@supabase/ssr` guide.
- `proxy` always runs on the Node.js runtime — do not add `export const runtime = "edge"`.
- Server actions (`"use server"`) are not separate routes in the proxy matcher chain — check
  auth inside each server action, not just at the proxy layer.

## Auth

Single-owner allowlist. `src/lib/supabase/owner.ts` exports `isOwner(user)`, which checks the
GitHub identity's provider-side id (`identity.id` — `@supabase/auth-js`'s `UserIdentity` type has
no `provider_id` field) against `DASHBOARD_OWNER_GITHUB_ID`. Never trust `user.user_metadata`;
it's user-editable. This check runs both at `auth/callback` and in the `(admin)` layout — it is
UI-level defence in depth. The real boundary is the database's RLS + `is_owner()` (worker-b).

`(admin)/*` routes are gated once, at `src/app/(admin)/layout.tsx` — not per-page.

## Types contract

Import generated Supabase types via `@db/*` → `./supabase/*`. Until worker-b publishes the real
`database.types.ts`, this imports the provisional hand-written copy at
`supabase/database.types.ts` (sourced from `docs/planning/staging/db/types.provisional.ts`).
When the real file lands, rebuild and report any breakage.

## Standing rules

- Never `git commit` or `git push`. Report, don't commit.
- No AI or Claude attribution in any repo-visible content.
- `var(--color-*)` for every color using only the 17 defined tokens in `src/app/globals.css`; no hex
  literals in components and no undefined tokens (`--color-text-tertiary`, `--color-border-strong`).
- `npm install` / `npm run build` from inside `apps/dashboard` only.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
