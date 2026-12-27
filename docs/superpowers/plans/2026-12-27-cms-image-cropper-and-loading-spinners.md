# CMS Image Cropper & Loading Spinners Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` (recommended) or native execution to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a zero-dependency dark-monochrome `16:10` image cropper (with Crop and Fit Whole Image modes, multi-image batch queue, and re-cropping of already-uploaded images) to `apps/dashboard`'s `project-image` and `certificate-image` uploaders, plus a consistent circular line loading spinner on every navigation link and heavy async/POST button across the CMS.

**Architecture:** Pure resolution-independent crop/fit geometry lives in `src/lib/media/crop-geometry.ts` and feeds directly into `convertImageToWebp()` (`src/lib/media/convert-webp.ts`), preserving the existing signed-upload WebP pipeline with zero backend or Supabase schema changes. A custom `ImageCropModal` renders the WYSIWYG `16:10` stage for single files, multi-file gallery batches, and CORS-fetched existing images. A shared `<Spinner />` + Next.js 16 `useLinkStatus()` `<NavLinkSpinner />` provide unified loading feedback across sidebar links, page-transition links, and all POST/upload/auth/row-mutation buttons.

**Tech Stack:** Next.js 16.2 (`next/link` `useLinkStatus`), React 19, TypeScript strict, Tailwind CSS v4 (`var(--color-*)` tokens only), HTML5 Canvas / `OffscreenCanvas`, Node native test runner (`node --experimental-strip-types --test`).

## Global Constraints

- **Zero new dependencies** in `apps/dashboard/package.json`.
- **Dark-only monochrome theme (`apps/dashboard/AGENTS.md`):** Every component color must use `var(--color-*)` from the 17 defined tokens in `apps/dashboard/src/app/globals.css`. No hex literals in `.tsx` components; no undefined tokens (`--color-text-tertiary`, `--color-border-strong`).
- **Cropper scope:** Enabled for `project-image` (Project Cover & Gallery) and `certificate-image` (Certificate Preview) — all `aspect-[16/10]` surfaces in `apps/web`. Non-raster slots (`project-gif`, `project-video`, `profile-cv`) and SVGs bypass the cropper.
- **Security (`security-and-hardening`):** Re-cropping existing images uses client-side `fetch(url, { mode: "cors", credentials: "omit" })` only after `validateMediaUrl()` passes, with a 15s timeout, 20 MB cap, and strict raster MIME check (`RASTER_INPUT_MIMES`). Never add a server-side open image proxy (SSRF risk). Never loosen `/api/upload/sign` auth or MIME/size enforcement.
- **Verification & Git (`AGENTS.md` + global rules):** Do NOT run local tests, `npm run build`, `next start`, or Playwright locally unless explicitly requested by the user — rely on remote CI (`.github/workflows/ci.yml`), while still writing complete unit tests for CI. Never run `git commit` or `git push` automatically. No AI attribution in any repo-visible file.

## Review Focus

1. **1920×1080 and ultrawide (21:9 / 1920×800) screenshots in Fit vs Crop mode:** Crop mode must strictly fill `16:10` with clamped panning (never exposing blank canvas); Fit mode must keep 100% of the width inside a `16:10` canvas (`≤1920×1200`) padded with theme dark `--color-bg-secondary` so `apps/web` cards never clip edges.
2. **Legacy `/images/...` paths or CORS-blocked external URLs on Re-crop:** `apps/dashboard` has no `public/` directory; clicking `Crop` on a legacy `/images/...` path or non-CORS URL must fail gracefully with an actionable inline message without crashing, leaking credentials, or hanging.
3. **Multi-image batch state isolation & zero orphan uploads on cancel:** Selecting 4 gallery files must preserve each image's independent `CropState` (`mode`, `cx`, `cy`, `zoom`, `fitScale`, `skipped`) as the user navigates Prev/Next/thumbnails, revoke all `blob:` object URLs on close, and upload nothing to Supabase Storage until final confirmation.
4. **Window resize / HiDPI parity between preview and exported WebP:** Preview CSS percentages and canvas draw rects must derive from the same normalized geometry (`crop-geometry.ts`) so resizing the viewport never shifts the crop and the exported WebP matches the preview frame 1:1.
5. **Button-specific busy state (no wrong-button spinners):** Forms with Save + Delete (`ProjectForm`, `CertificateForm`, `AboutSectionEditor`) and tables with Publish/Delete/Reorder (`ProjectsTable`, `CertificatesTable`, `SkillsManager`, `AboutSectionsList`, `AboutSectionItemsEditor`, `SocialLinksManager`) must track which specific action is in flight so the spinner renders only on the clicked button while sibling buttons remain disabled.

---

### Task 1: Pure Crop/Fit Geometry, WebP Canvas Pipeline & Safe Re-Crop Fetch

**Files:**
- Modify: `apps/dashboard/src/lib/media/presets.ts`
- Create: `apps/dashboard/src/lib/media/crop-geometry.ts`
- Modify: `apps/dashboard/src/lib/media/convert-webp.ts`
- Create: `apps/dashboard/src/lib/media/fetch-existing-image.ts`
- Create: `apps/dashboard/tests/crop-geometry.test.ts`

**Interfaces:**
- Produces in `presets.ts`:
  - `MediaPreset.cropAspect?: number` (`16 / 10` on `"project-image"` and `"certificate-image"`).
- Produces in `crop-geometry.ts`:
  - `export type CropMode = "crop" | "fit";`
  - `export interface CropState { mode: CropMode; cx: number; cy: number; zoom: number; fitScale: number; }`
  - `export interface CropSourceRect { sx: number; sy: number; sw: number; sh: number; }`
  - `export interface FitDrawRect { dx: number; dy: number; dw: number; dh: number; outWidth: number; outHeight: number; }`
  - `export interface PreviewImageStyle { widthPct: number; heightPct: number; leftPct: number; topPct: number; }`
  - `export const CARD_ASPECT = 16 / 10;`
  - `export const MIN_CROP_ZOOM = 1;` / `MAX_CROP_ZOOM = 4;` / `MIN_FIT_SCALE = 0.75;` / `MAX_FIT_SCALE = 1;`
  - `export function createDefaultCropState(mode?: CropMode): CropState`
  - `export function clampCropState(state: CropState, natWidth: number, natHeight: number, aspect: number): CropState`
  - `export function applyDragDelta(state: CropState, dxPx: number, dyPx: number, viewportWidth: number, viewportHeight: number, natWidth: number, natHeight: number, aspect: number): CropState`
  - `export function computeCropSourceRect(state: CropState, natWidth: number, natHeight: number, aspect: number): CropSourceRect`
  - `export function computeCropOutputDimensions(sourceWidth: number, sourceHeight: number, maxEdge: number, aspect: number): { width: number; height: number }`
  - `export function computeFitDrawRect(state: CropState, natWidth: number, natHeight: number, maxEdge: number, aspect: number): FitDrawRect`
  - `export function computePreviewCssStyle(state: CropState, natWidth: number, natHeight: number, aspect: number): PreviewImageStyle`
- Produces in `convert-webp.ts`:
  - `export type WebpCropSpec = { mode: "crop"; sx: number; sy: number; sw: number; sh: number; outWidth: number; outHeight: number } | { mode: "fit"; dx: number; dy: number; dw: number; dh: number; outWidth: number; outHeight: number; backgroundColor: string };`
  - `export async function convertImageToWebp(file: File, maxEdge: number, quality: number, cropSpec?: WebpCropSpec): Promise<WebpConversionResult>`
- Produces in `fetch-existing-image.ts`:
  - `export function isCroppableImageUrl(url: string): boolean`
  - `export async function fetchExistingImageAsFile(url: string, fallbackName?: string): Promise<File>`

- [ ] **Step 1: Add `cropAspect` to `MEDIA_PRESETS` in `apps/dashboard/src/lib/media/presets.ts`**
  - Add optional `cropAspect?: number` to `MediaPreset`.
  - Set `cropAspect: 16 / 10` on `"project-image"` and `"certificate-image"`.

- [ ] **Step 2: Implement `apps/dashboard/src/lib/media/crop-geometry.ts`**
  - Pure, DOM-free math functions with defensive clamping for `natWidth <= 0`, `natHeight <= 0`, `NaN`, and out-of-range zoom/fitScale/pan values.
  - **Crop mode math:**
    - `imgAspect = natWidth / natHeight`.
    - `baseCropW = imgAspect >= aspect ? natHeight * aspect : natWidth`, `baseCropH = imgAspect >= aspect ? natHeight : natWidth / aspect`.
    - `cropW = baseCropW / zoom`, `cropH = baseCropH / zoom`.
    - `cx` clamped to `[cropW / (2 * natWidth), 1 - cropW / (2 * natWidth)]`; `cy` clamped symmetrically.
    - `sx = cx * natWidth - cropW / 2`, `sy = cy * natHeight - cropH / 2`.
    - `computePreviewCssStyle` returns `widthPct = (natWidth / cropW) * 100`, `heightPct = (natHeight / cropH) * 100`, `leftPct = -(sx / cropW) * 100`, `topPct = -(sy / cropH) * 100`.
    - `computeCropOutputDimensions` enforces `outWidth <= maxEdge` and `outHeight <= maxEdge` while preserving `aspect` without upscaling past `Math.round(sourceWidth)`.
  - **Fit mode math:**
    - Canvas output preserves exact `aspect` (`16:10`) sized to hold the full image at native resolution up to `maxEdge`:
      - If `imgAspect >= aspect`: natural width is the constraining axis → `outWidth = Math.min(maxEdge, Math.max(1, Math.round(natWidth)))`, `outHeight = Math.max(1, Math.round(outWidth / aspect))` (clamped if `outHeight > maxEdge`).
      - If `imgAspect < aspect`: natural height is the constraining axis → `outHeight = Math.min(maxEdge, Math.max(1, Math.round(natHeight)))`, `outWidth = Math.max(1, Math.round(outHeight * aspect))` (clamped if `outWidth > maxEdge`, recalculating `outHeight = Math.round(outWidth / aspect)`).
    - Scaled image dimensions inside canvas: `containScale = Math.min(outWidth / natWidth, outHeight / natHeight) * fitScale`, `dw = natWidth * containScale`, `dh = natHeight * containScale`, centered at `dx = (outWidth - dw) / 2`, `dy = (outHeight - dh) / 2`.
    - `computePreviewCssStyle` in Fit mode returns exact percentages matching `(dx, dy, dw, dh)` relative to `(outWidth, outHeight)` so preview and output match 1:1.

- [ ] **Step 3: Extend `convertImageToWebp` in `apps/dashboard/src/lib/media/convert-webp.ts`**
  - Keep existing behavior untouched when `cropSpec` is omitted.
  - When `cropSpec.mode === "crop"`: draw `ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, outWidth, outHeight)`.
  - When `cropSpec.mode === "fit"`: fill canvas with `cropSpec.backgroundColor`, then draw `ctx.drawImage(bitmap, dx, dy, dw, dh)`.
  - Disable the pass-through "return original WebP file unchanged" shortcut whenever `cropSpec` is provided, since the pixels were intentionally cropped or letterboxed.

- [ ] **Step 4: Implement `apps/dashboard/src/lib/media/fetch-existing-image.ts`**
  - `isCroppableImageUrl(url)`: validates non-empty URL with `validateMediaUrl`, rejects `.svg`, `.gif`, `.mp4`, `.webm`, `.pdf` extensions (ignoring query string/hash).
  - `fetchExistingImageAsFile(url, fallbackName)`:
    - Rejects invalid URLs via `validateMediaUrl`.
    - Uses `AbortController` (15s timeout), `fetch(trimmed, { mode: isHttps ? "cors" : "same-origin", credentials: "omit", signal })`.
    - Provides clear, user-friendly errors for 404 on legacy `/images/...` paths ("Static `/images/...` files live on the portfolio site — upload the local image file to crop and replace it.") and CORS/network errors ("Could not load this image for cropping due to CORS or network restrictions — download and re-upload it directly.").
    - Enforces `Content-Type` allowlist (`isConvertibleRasterMime(mime)`) and max response size `20 * 1024 * 1024` bytes before returning `new File([blob], safeName, { type: mime })`.

- [ ] **Step 5: Write unit tests in `apps/dashboard/tests/crop-geometry.test.ts`**
  - Test `1920×1080` (`16:9`) in Crop mode (`zoom=1` → `1728×1080` centered at `sx=96`; dragging past edge clamps `sx` to `[0, 192]`; `zoom=2` keeps focal center intact).
  - Test `1920×800` ultrawide in Fit mode (`fitScale=1` → `1920×1200` canvas, `dw=1920, dh=800, dx=0, dy=200`; `fitScale=0.94` adds uniform margin).
  - Test tall portrait `1000×2000` in both Crop and Fit modes (`outWidth <= 1920`, exact `16:10` output ratio).
  - Test small image `800×600` (no upscaling in Crop mode).
  - Test `computePreviewCssStyle` parity with `computeCropSourceRect` and `computeFitDrawRect` (left/top/width/height percentages map cropped/fitted corners cleanly to `[0%, 100%]`).
  - Test `isCroppableImageUrl` rejects SVGs, GIFs, videos, PDFs, `javascript:`, protocol-relative `//`, and accepts Supabase WebP/PNG/JPG URLs.

---

### Task 2: Zero-Dependency Dark Monochrome `ImageCropModal`

**Files:**
- Create: `apps/dashboard/src/components/shared/ImageCropModal.tsx`

**Interfaces:**
- Consumes: `crop-geometry.ts`, `Spinner.tsx` (from Task 4 — or define `Spinner.tsx` first before Task 2).
- Produces:
  - `export interface CropQueueResult { file: File; cropSpec: WebpCropSpec; }`
  - `export interface ImageCropModalProps { files: File[]; aspect: number; maxEdge: number; title?: string; submitting?: boolean; uploadProgress?: string | null; onCancel: () => void; onConfirm: (results: CropQueueResult[]) => Promise<void> | void; }`
  - `export function ImageCropModal(props: ImageCropModalProps): React.ReactPortal | null`

- [ ] **Step 1: Build `ImageCropModal` portal shell & lifecycle**
  - Renders into `document.body` via `createPortal` at `z-[70]` with backdrop `bg-black/80` and modal card `border border-[var(--color-border)] bg-[var(--color-surface)] rounded-lg` matching `SkillModal.tsx`.
  - Locks `document.body.style.overflow = "hidden"` while mounted; restores on unmount.
  - Handles `Escape` key to call `onCancel` unless `submitting` is true.
  - Creates one `URL.createObjectURL(file)` per item in `files` on mount and revokes all object URLs in cleanup.
  - Reads natural dimensions (`naturalWidth`, `naturalHeight`) for each item (via `onLoad` or `createImageBitmap` preload so batch items that aren't currently viewed still know their dimensions if user hits `Crop & Upload` immediately!).

- [ ] **Step 2: Build interactive `aspect-[16/10]` dark monochrome stage**
  - Uses `style={{ aspectRatio: String(aspect) }}` inside a bounded dark container (`bg-[var(--color-bg-secondary)] border border-[var(--color-border)] overflow-hidden select-none touch-none`).
  - Pointer drag (`onPointerDown` / `onPointerMove` / `onPointerUp` / `onPointerCancel` with `setPointerCapture`) updates `cx`/`cy` via `applyDragDelta` in `crop` mode; supports two-pointer pinch zoom for touchscreens.
  - Wheel listener (`onWheel` with `preventDefault` via non-passive ref listener) smoothly adjusts `zoom` (in `crop` mode) or `fitScale` (in `fit` mode).
  - Renders subtle rule-of-thirds gridlines (`border-[var(--color-border)]` at low opacity while dragging or always subtle) plus a toggleable `3%` dashed hover-safe inner guide matching `ProjectCard`'s `group-hover:scale-[1.03]`.

- [ ] **Step 3: Build mode switcher, sliders, output readout & multi-image queue bar**
  - Segmented toggle: **`Crop 16:10`** vs **`Fit Whole Image`** (matching `SkillModal.tsx` active/inactive token classes).
  - Contextual controls:
    - In `Crop` mode: Zoom slider (`1.00×` to `4.00×`), `Reset` button, hover-safe guide toggle.
    - In `Fit` mode: Scale slider (`75%` to `100%`) + quick `100% Full` / `94% Hover-Safe` pills + `Reset`.
  - Monospace dimension readout: e.g. `1920 × 1200 WebP (16:10)` computed live from `computeCropOutputDimensions` / `computeFitDrawRect`.
  - **Multi-image batch bar (when `files.length > 1`):**
    - Header shows `Image {activeIndex + 1} of {items.length}` + `{includedCount} selected for upload`.
    - Horizontal scrollable thumbnail strip (`overlay-scrollbar`) with one button per file showing its preview, index badge, mode tag (`Crop` / `Fit` / `Skipped`), and active border highlight (`border-[var(--color-border-hover)]`).
    - Per-image **`Skip`** / **`Include`** toggle button and **`Prev`** / **`Next`** navigation buttons.
  - Footer: `Cancel`, `Prev` / `Next` (multi-image), and primary confirm button (`Apply & Upload` or `Crop & Upload (${includedCount})`) disabled when `submitting || includedCount === 0 || !allDimensionsLoaded`, showing `<Spinner size="sm" />` + `uploadProgress ?? "Processing..."` while uploading.
  - When confirming, reads computed `--color-bg-secondary` from `getComputedStyle(document.documentElement)` (fallback `#0a0a10` only inside the non-JSX canvas helper) for Fit-mode canvas fill and builds a `CropQueueResult[]` for all non-skipped items.

---

### Task 3: Integrate Cropping (New + Re-Crop Existing) into `MediaUploader` and `GalleryUploader`

**Files:**
- Modify: `apps/dashboard/src/components/shared/MediaUploader.tsx`
- Modify: `apps/dashboard/src/components/projects/GalleryUploader.tsx`

**Interfaces:**
- Consumes: `MEDIA_PRESETS[slot].cropAspect`, `ImageCropModal`, `convertImageToWebp(..., cropSpec)`, `fetchExistingImageAsFile`, `isCroppableImageUrl`, `Spinner`.
- Produces: Unchanged external props (`MediaUploaderProps`, `GalleryUploaderProps`) — zero breaking changes to `ProjectForm.tsx`, `CertificateForm.tsx`, `HeroProfileForm.tsx`, `SkillModal.tsx`, `SocialLinksManager.tsx`.

- [ ] **Step 1: Update `MediaUploader.tsx`**
  - Check `const cropAspect = preset.cropAspect;`.
  - In `handleFiles`: if `cropAspect` is defined and `isConvertibleRasterMime(file.type)` (not SVG), store `pendingCropFile` in state to open `ImageCropModal` instead of calling `processAndUpload` directly.
  - Update `processAndUpload(file, cropSpec?)` to pass `cropSpec` into `convertImageToWebp`.
  - Add `loadingExistingCrop` state + `handleRecropExisting()`: when `cropAspect` is defined and `value` passes `isCroppableImageUrl(value)`, render a **`Crop`** button next to `Clear` (shows `<Spinner size="xs" />` while fetching the existing URL via `fetchExistingImageAsFile`, then opens `ImageCropModal`).
  - Render `<ImageCropModal>` when `pendingCropFile` is set; keep modal open with inline spinner while `uploading` so user sees progress, and close once upload succeeds (or show error cleanly if upload fails).
  - Update the `Choose or drop file` button to render `<Spinner size="xs" />` while `uploading`.
  - Update cover preview thumbnail for `cropAspect` slots to `aspect-[16/10] w-28 object-cover` so the saved preview reflects how it actually looks on `ProjectCard` / `CertificateCard`.

- [ ] **Step 2: Update `GalleryUploader.tsx`**
  - Replace immediate upload in file `onChange` with validation + opening `ImageCropModal` (`pendingBatch: File[]`) for all selected files (also add drag-and-drop support onto the gallery container matching `MediaUploader` for convenience).
  - On confirm (`uploadCroppedBatch(results: CropQueueResult[])`): sequentially convert with each item's own `cropSpec`, sign, upload to Supabase Storage, update `uploadProgress` (`Uploading 1/4...`), and append public URLs. Close modal when finished (partial success error handling preserved).
  - Add per-item re-crop (`recropTarget: { index: number; file: File } | null` + `loadingCropIndex: number | null`):
    - Add a **`Crop`** button on each existing gallery item row when `isCroppableImageUrl(url)` is true (showing `<Spinner size="xs" />` while fetching that row's image).
    - Confirming a single-item re-crop uploads the new WebP and replaces `images[index]` in place (preserving gallery order; old Storage object is automatically cleaned up on Project Save by `deleteReplacedStorageAsset`).
  - Update `+ Upload Gallery Images` button to display `<Spinner size="xs" />` while uploading.

---

### Task 4: Reusable Circular Line `<Spinner />`, `<NavLinkSpinner />` & Dashboard-Wide Wiring

**Files:**
- Create: `apps/dashboard/src/components/shared/Spinner.tsx`
- Modify:
  - Navigation / Shell:
    - `apps/dashboard/src/components/layout/Sidebar.tsx`
    - `apps/dashboard/src/components/layout/SyncSiteButton.tsx`
    - `apps/dashboard/src/components/shared/RevalidateBanner.tsx`
    - `apps/dashboard/src/app/auth/login/LoginButton.tsx`
    - `apps/dashboard/src/app/(admin)/page.tsx`
    - `apps/dashboard/src/app/(admin)/projects/page.tsx`
    - `apps/dashboard/src/app/(admin)/projects/new/page.tsx`
    - `apps/dashboard/src/app/(admin)/projects/[id]/page.tsx`
    - `apps/dashboard/src/app/(admin)/certificates/page.tsx`
    - `apps/dashboard/src/app/(admin)/certificates/new/page.tsx`
    - `apps/dashboard/src/app/(admin)/certificates/[id]/page.tsx`
  - Forms & Editors (POST Server Actions):
    - `apps/dashboard/src/components/projects/ProjectForm.tsx`
    - `apps/dashboard/src/components/projects/FeaturedPanel.tsx`
    - `apps/dashboard/src/components/certificates/CertificateForm.tsx`
    - `apps/dashboard/src/components/skills/SkillModal.tsx`
    - `apps/dashboard/src/components/skills/SecurityValuesEditor.tsx`
    - `apps/dashboard/src/components/about/AboutProfileForm.tsx`
    - `apps/dashboard/src/components/about/AboutSectionEditor.tsx`
    - `apps/dashboard/src/components/about/AboutSectionsList.tsx`
    - `apps/dashboard/src/components/about/AboutSectionItemsEditor.tsx`
    - `apps/dashboard/src/components/links/HeroProfileForm.tsx`
    - `apps/dashboard/src/components/links/SocialLinksManager.tsx`
    - `apps/dashboard/src/components/shared/CategoriesManager.tsx`
  - Tables & Managers (Row POST Mutations + Edit Links):
    - `apps/dashboard/src/components/projects/ProjectsTable.tsx`
    - `apps/dashboard/src/components/certificates/CertificatesTable.tsx`
    - `apps/dashboard/src/components/skills/SkillsManager.tsx`

**Interfaces:**
- Produces in `Spinner.tsx`:
  - `export function Spinner({ size = "sm", className }: { size?: "xs" | "sm" | "md"; className?: string }): JSX.Element`
  - `export function NavLinkSpinner({ size = "xs", className }: { size?: "xs" | "sm"; className?: string }): JSX.Element | null` (uses `useLinkStatus()` from `"next/link"`).

- [ ] **Step 1: Create `apps/dashboard/src/components/shared/Spinner.tsx`**
  - Thin circular line SVG (`strokeWidth="1.75"`, faint background ring `strokeOpacity="0.2"`, crisp rotating arc `strokeLinecap="round"`, `stroke="currentColor"`, `animate-spin motion-reduce:animate-none`, `shrink-0`, `aria-hidden="true"`).
  - Sizes: `xs` (`h-3.5 w-3.5`), `sm` (`h-4 w-4`), `md` (`h-5 w-5`).
  - `NavLinkSpinner` calls `const { pending } = useLinkStatus();` and returns `pending ? <Spinner size={size} className={className} /> : null`.

- [ ] **Step 2: Wire `<NavLinkSpinner />` into Sidebar & Admin Route Links**
  - `Sidebar.tsx`: change each nav `<Link>` to `justify-between gap-2` with `<span>{link.label}</span><NavLinkSpinner size="xs" className="text-[var(--color-text-secondary)]" />`.
  - Add `signingOut` state + `<Spinner size="xs" />` to `Sign out`, and `<Spinner size="xs" />` to `Sync Live Site`.
  - Add `<NavLinkSpinner size="xs" />` to `+ New Project`, `+ New Certificate`, `← Back to ...`, Overview links, and `Edit` links in `ProjectsTable`, `CertificatesTable`, `AboutSectionsList`.

- [ ] **Step 3: Wire `<Spinner />` into Auth, Sync, Forms & Tables**
  - `LoginButton.tsx`: add `signingIn` state (`try/catch`, resets on error) + `<Spinner size="sm" />` while redirecting to GitHub OAuth.
  - `SyncSiteButton.tsx` & `RevalidateBanner.tsx`: flex `inline-flex items-center justify-center gap-2` with `<Spinner size="xs" />` when `syncing` / `retrying`.
  - `ProjectForm.tsx`, `CertificateForm.tsx`, `AboutSectionEditor.tsx`: split `saving` into `submitting: "save" | "delete" | null` so Save and Delete each show `<Spinner size="xs" />` only when that button is active (while disabling both).
  - `FeaturedPanel.tsx`, `SkillModal.tsx`, `SecurityValuesEditor.tsx`, `AboutProfileForm.tsx`, `HeroProfileForm.tsx`: add `<Spinner size="xs" />` inside submit buttons when `saving`.
  - `ProjectsTable.tsx`, `CertificatesTable.tsx`, `SkillsManager.tsx`, `AboutSectionsList.tsx`, `AboutSectionItemsEditor.tsx`, `SocialLinksManager.tsx`, `CategoriesManager.tsx`: track action-scoped busy key (e.g. `toggle:${id}`, `delete:${id}`, `reorder-up:${id}`, `reorder-down:${id}`, `create`, `form`) and render `<Spinner size="xs" />` inside the active button (keeping row disabled while any action on that row is in flight).

---

### Task 5: Viewport-Visible Autoplay for Project Card Videos (`apps/web` + CMS label)

**Files:**
- Modify: `apps/web/src/components/ui/ProjectCard.tsx`
- Modify: `apps/dashboard/src/components/projects/ProjectForm.tsx` (label text update)

**Interfaces:**
- Unchanged `ProjectCardProps`.

- [ ] **Step 1: Replace hover-only video playback with `IntersectionObserver` viewport autoplay in `apps/web/src/components/ui/ProjectCard.tsx`**
  - Attach `mediaContainerRef` to the `aspect-[16/10]` media container.
  - Track `videoPlaying` state (true once `<video>` fires `onPlaying`, false on `onPause`/`onEnded`/reset).
  - In `useEffect` (only when `project.previewVideo` is truthy):
    - Skip autoplay when `window.matchMedia("(prefers-reduced-motion: reduce)").matches` is true.
    - Observe `mediaContainerRef.current` with `IntersectionObserver` (`threshold: 0.35`); track `isVisibleRef`.
    - Helper `syncPlayback()`: if `isVisibleRef.current && !document.hidden`, call `video.play().catch(() => {})`; otherwise call `video.pause()`.
    - Listen to `document` `"visibilitychange"` and `matchMedia("(prefers-reduced-motion: reduce)")` `"change"` to pause/resume cleanly.
    - Disconnect observer, remove listeners, and pause video on cleanup.
  - Fade `<video>` from `opacity-0` to `opacity-100` when `videoPlaying` is true (`primaryImage` remains underneath until playback starts, preventing blank frames and preserving fallback if autoplay is blocked).
  - Keep `previewGif` hover/focus opacity behavior unchanged when `!project.previewVideo`.

- [ ] **Step 2: Update video uploader label in `apps/dashboard/src/components/projects/ProjectForm.tsx`**
  - Change `label="Hover Video (Optional MP4/WebM, max 20 MB)"` to `label="Preview Video (Optional MP4/WebM, autoplays when visible, max 20 MB)"`.

---

### Verification Plan (Remote CI & Static Self-Audit)

Per `AGENTS.md`, do not run local `npm test`, `npm run build`, or Playwright unless explicitly requested by the user. Before handback:
1. Run static inspection across all modified/created files in `apps/dashboard/src` to verify:
   - Zero new packages in `apps/dashboard/package.json`.
   - Zero hex color literals in any `.tsx` file and zero forbidden undefined tokens (`--color-text-tertiary`, `--color-border-strong`).
   - Strict TypeScript type consistency across all imports/exports, React hooks rules, and ESLint rules (`@next/next/no-img-element` comments preserved where needed).
   - No AI attribution in comments or copy.
   - `git status` and `git diff --stat` clean and scoped strictly to `apps/dashboard/` + plan doc.
2. Provide the user with the exact summary of changes and remind them that pushing their branch triggers `.github/workflows/ci.yml` (unit tests including `tests/crop-geometry.test.ts`, strict `tsc --noEmit`, ESLint, and production build).
