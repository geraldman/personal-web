# Desktop Project Details Overlay (Option 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign `ProjectDetailsOverlay` on desktop viewports (`lg:` / `1024px+`) into a widened (`max-w-5xl`) split layout — Media (16:10 photo + compact thumbnails) on the left, height-locked scrollable description with bottom fade on the right, Status in the modal header, and a unified Tech Stack + Action Links footer bar below — fitting cleanly without outer scrolling on standard desktop heights while keeping mobile/tablet (`< lg`) stacked and preserving graceful outer scroll on short viewports.

**Architecture:** Make `ModalShell.subtitle` accept `React.ReactNode` (backwards-compatible with existing string callers), then update `ProjectDetailsOverlay` with a responsive `lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]` top block where the right cell uses `lg:absolute lg:inset-0` to match the left media block's exact rendered height dynamically (zero hardcoded pixel heights). A lightweight scroll/resize observer drives a subtle bottom fade cue when the description overflows, and keyboard `ArrowLeft`/`ArrowRight` switches gallery screenshots when open.

**Tech Stack:** Next.js 16.2.9, React 19, TypeScript 5 (strict), Tailwind CSS v4, Motion (`ModalShell`), Playwright E2E (verified in remote CI).

**Spec:** Approved Option 1 desktop split design (this document carries the finalized short design spec and implementation tasks).

## Global Constraints

- **Mobile/tablet (`< 1024px`) preserved:** Do not lock description height or split columns below `lg:`; preserve touch target sizes (`min-h-[44px]`) on mobile.
- **No hardcoded pixel heights for the split match:** Description height must dynamically equal the left media column height via CSS grid + `lg:absolute lg:inset-0`.
- **Zero-overlap with `feat/cms`:** Only touches `ModalShell.tsx`, `ProjectDetailsOverlay.tsx`, and `e2e/smoke.spec.ts` — completely disjoint from the CMS plan's `apps/dashboard/**` and `apps/web` consumer files.
- **Remote CI by default:** Do not run local `npm run build`, `next start`, or Playwright locally unless explicitly requested.
- **No AI attribution:** Zero AI/assistant mentions in code, comments, or commits.

## Review Focus

1. **Projects with no preview image (e.g., `CrowdFlow`):** Must fall back cleanly to a single-column description (`max-h-[42vh] overflow-y-auto`) without leaving an empty left column or collapsing height to `0px`.
2. **Short desktop viewports (e.g., `1280×620` split-screen):** `ModalShell`'s `max-h-[88vh] overlay-scrollbar overflow-y-auto` must still allow scrolling the whole modal cleanly without trapping or clipping the footer bar.
3. **Switching projects or closing/reopening with stale scroll position:** Opening a different project must reset the description scroll container's `scrollTop` to `0` and recompute `showScrollFade` so a short description never inherits a stale fade mask from a long one.
4. **Gallery keyboard navigation & focus safety:** `ArrowLeft` / `ArrowRight` should cycle `activeImageIndex` only while the overlay is open and `imageUrls.length > 1`, wrapping cleanly and cleaning up listeners on close.
5. **Single-image vs multi-image alignment:** When a project has only 1 image (no thumbnail strip), the right description column must shrink seamlessly to match just the `16:10` photo height without extra empty gap below it.

---

### Task 1: Allow Rich Header Subtitle in `ModalShell`

**Files:**
- Modify: `apps/web/src/components/ui/ModalShell.tsx:12-20,122-135`

**Interfaces:**
- Consumes: Existing `ModalShellProps`.
- Produces: `subtitle?: React.ReactNode` on `ModalShellProps` rendered inside a `<div>` (instead of `<p>`) so inline status pills and separators are valid HTML while existing string callers (`CertificateDetailsOverlay`) remain identical.

- [ ] **Step 1: Update `ModalShellProps` and subtitle wrapper in `apps/web/src/components/ui/ModalShell.tsx`**

Change `subtitle?: string` to `subtitle?: React.ReactNode` and change the subtitle element from `<p className="font-mono text-xs text-[var(--color-text-muted)]">` to `<div className="font-mono text-xs text-[var(--color-text-muted)]">`.

- [ ] **Step 2: Verify `CertificateDetailsOverlay.tsx` compatibility**

Confirm `CertificateDetailsOverlay` passes `subtitle={displayCertificate?.issuer}` (`string | undefined`), which remains valid for `React.ReactNode`.

---

### Task 2: Implement Option 1 Desktop Split Layout in `ProjectDetailsOverlay`

**Files:**
- Modify: `apps/web/src/components/ui/ProjectDetailsOverlay.tsx`

**Interfaces:**
- Consumes: `ModalShell` (`subtitle?: React.ReactNode`, `maxWidthClass`), `ImageWithSkeleton`, `TechIcon`, `ProjectData`, `.overlay-scrollbar`, `.rail-scroll`.
- Produces: `ProjectDetailsOverlay({ project, onClose })` with desktop `lg+` split layout, dynamic description scroll fade, gallery keyboard navigation, header status badge, and unified footer bar.

- [ ] **Step 1: Wire header status pill and responsive modal width**

- Pass `maxWidthClass="max-w-3xl lg:max-w-5xl"` to `ModalShell`.
- Build `headerSubtitle` combining `categorySubtitle` (when present) and the status indicator (`statusDotStyle[displayProject.status]` + `displayProject.status`) separated by `·`, and pass it as `subtitle={headerSubtitle}`.

- [ ] **Step 2: Build the `lg+` split top section with dynamic height lock & scroll fade**

- Add `descScrollRef = useRef<HTMLDivElement | null>(null)` and `showScrollFade` boolean state (`useEffect` observing `descScrollRef` via `ResizeObserver` + `scroll` listener; sets `showScrollFade = el.scrollHeight - el.clientHeight - el.scrollTop > 4`, and resets `el.scrollTop = 0` whenever `displayProject?.id` changes — pinning Review Focus #3).
- Add keyboard `ArrowLeft` / `ArrowRight` effect active while `Boolean(project) && imageUrls.length > 1` that steps `selectedImage` modulo `imageUrls.length` (pinning Review Focus #4).
- When `activeImage` is present:
  - Render `<div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-stretch lg:gap-6">`.
  - **Left media column (`min-w-0`):**
    - Main preview frame: `relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)]` with `ImageWithSkeleton` (`sizes="(min-width: 1024px) 34rem, (min-width: 768px) 80vw, 100vw"`).
    - If `imageUrls.length > 1`, show a subtle top-right pill (`{activeImageIndex + 1} / {imageUrls.length}`) and a compact thumbnail rail directly beneath (`mt-2.5 flex gap-2 overflow-x-auto rail-scroll`, thumbnails `h-11 w-[72px] shrink-0 rounded-lg`).
  - **Right description column (`relative min-w-0`):**
    - Inner wrapper: `lg:absolute lg:inset-0 flex flex-col`.
    - Scroll container (`ref={descScrollRef}`, `data-project-description-scroll`): `overlay-scrollbar min-h-0 flex-1 lg:overflow-y-auto lg:pr-2`.
    - Description paragraph: `whitespace-pre-line text-sm leading-relaxed text-[var(--color-text-secondary)]`.
    - Bottom fade overlay (desktop only, rendered when `showScrollFade`): `pointer-events-none hidden lg:block absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[var(--color-surface)] via-[var(--color-surface)]/80 to-transparent`.
- When `!activeImage` (pinning Review Focus #1):
  - Render a single-column description container (`overlay-scrollbar max-h-[42vh] overflow-y-auto pr-2`) so no empty column appears.

- [ ] **Step 3: Build the unified bottom footer bar (`Tech Stack` + `Action Links`)**

- Render a single footer strip (`mt-5 flex flex-col gap-4 border-t border-[var(--color-border)] pt-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6`) containing:
  - Left: Tech stack icons (`flex flex-wrap items-center gap-2`).
  - Right (when `hasLinks`): Action links (`flex flex-wrap items-center gap-2.5 lg:shrink-0 lg:justify-end`), styling the primary link (`Live` if available, else `GitHub`) as a crisp Apple white pill (`rounded-full bg-[var(--color-text-primary)] px-4 text-sm font-medium text-black transition-opacity hover:opacity-90 min-h-[44px] lg:min-h-[40px]`) and secondary links as hairline pills (`rounded-full border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm font-medium text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)] min-h-[44px] lg:min-h-[40px]`).

---

### Task 3: Add Playwright Desktop Split & Mobile Stack Smoke Assertion

**Files:**
- Modify: `apps/web/e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: `[role="dialog"]`, `[data-project-description-scroll]`.
- Produces: End-to-end assertion verifying desktop (`1440×900`) renders media & description side-by-side (`descBox.x > mediaBox.x`) with the modal fitting cleanly inside the viewport, and mobile (`375×812`) stacks vertically (`descBox.y >= mediaBox.y`) with zero horizontal overflow.

- [ ] **Step 1: Add Playwright test `"project details overlay uses side-by-side desktop layout and stacked mobile layout"` to `apps/web/e2e/smoke.spec.ts`**

Open `/`, click the first project card button, assert `[role="dialog"]` is visible, verify desktop side-by-side bounding boxes + modal fits within `1440×900` without outer scrollbar overflow, close via Escape, switch to `375×812`, reopen, and assert stacked layout with zero horizontal overflow.

- [ ] **Step 2: Commit Tasks 1–3**

```bash
git add apps/web/src/components/ui/ModalShell.tsx apps/web/src/components/ui/ProjectDetailsOverlay.tsx apps/web/e2e/smoke.spec.ts
git commit -m "feat(web): redesign desktop project details overlay with height-locked split layout"
```
