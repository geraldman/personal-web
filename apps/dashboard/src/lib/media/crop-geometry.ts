export type CropMode = "crop" | "fit";

export interface CropState {
  mode: CropMode;
  cx: number;
  cy: number;
  zoom: number;
  fitScale: number;
}

export interface CropSourceRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface FitDrawRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  outWidth: number;
  outHeight: number;
}

export interface PreviewImageStyle {
  widthPct: number;
  heightPct: number;
  leftPct: number;
  topPct: number;
}

export const CARD_ASPECT = 16 / 10;
export const MIN_CROP_ZOOM = 1;
export const MAX_CROP_ZOOM = 4;
export const MIN_FIT_SCALE = 0.75;
export const MAX_FIT_SCALE = 1;

const NON_CROPPABLE_EXT_RE = /\.(svg|gif|mp4|webm|pdf)$/i;
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function sanitizePositive(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function computeBaseCropWindow(
  natWidth: number,
  natHeight: number,
  aspect: number,
): { baseW: number; baseH: number } {
  const imgAspect = natWidth / natHeight;
  if (imgAspect >= aspect) {
    return { baseW: natHeight * aspect, baseH: natHeight };
  }
  return { baseW: natWidth, baseH: natWidth / aspect };
}

export function createDefaultCropState(mode: CropMode = "crop"): CropState {
  return {
    mode,
    cx: 0.5,
    cy: 0.5,
    zoom: MIN_CROP_ZOOM,
    fitScale: MAX_FIT_SCALE,
  };
}

export function clampCropState(
  state: CropState,
  natWidth: number,
  natHeight: number,
  aspect: number = CARD_ASPECT,
): CropState {
  const safeW = sanitizePositive(natWidth, 1);
  const safeH = sanitizePositive(natHeight, 1);
  const safeAspect = sanitizePositive(aspect, CARD_ASPECT);

  const zoom = clamp(state.zoom, MIN_CROP_ZOOM, MAX_CROP_ZOOM);
  const fitScale = clamp(state.fitScale, MIN_FIT_SCALE, MAX_FIT_SCALE);

  const { baseW, baseH } = computeBaseCropWindow(safeW, safeH, safeAspect);
  const cropW = baseW / zoom;
  const cropH = baseH / zoom;

  const halfW = Math.min(0.5, cropW / (2 * safeW));
  const halfH = Math.min(0.5, cropH / (2 * safeH));

  const cx = clamp(Number.isFinite(state.cx) ? state.cx : 0.5, halfW, 1 - halfW);
  const cy = clamp(Number.isFinite(state.cy) ? state.cy : 0.5, halfH, 1 - halfH);

  return {
    mode: state.mode,
    cx,
    cy,
    zoom,
    fitScale,
  };
}

export function applyDragDelta(
  state: CropState,
  dxPx: number,
  dyPx: number,
  viewportWidth: number,
  viewportHeight: number,
  natWidth: number,
  natHeight: number,
  aspect: number = CARD_ASPECT,
): CropState {
  const safeW = sanitizePositive(natWidth, 1);
  const safeH = sanitizePositive(natHeight, 1);
  const safeVpW = sanitizePositive(viewportWidth, 1);
  const safeVpH = sanitizePositive(viewportHeight, 1);
  const safeAspect = sanitizePositive(aspect, CARD_ASPECT);

  if (state.mode === "fit") {
    return clampCropState(state, safeW, safeH, safeAspect);
  }

  const clamped = clampCropState(state, safeW, safeH, safeAspect);
  const { baseW, baseH } = computeBaseCropWindow(safeW, safeH, safeAspect);
  const cropW = baseW / clamped.zoom;
  const cropH = baseH / clamped.zoom;

  const deltaNatX = -(dxPx / safeVpW) * cropW;
  const deltaNatY = -(dyPx / safeVpH) * cropH;

  return clampCropState(
    {
      ...clamped,
      cx: clamped.cx + deltaNatX / safeW,
      cy: clamped.cy + deltaNatY / safeH,
    },
    safeW,
    safeH,
    safeAspect,
  );
}

export function computeCropSourceRect(
  state: CropState,
  natWidth: number,
  natHeight: number,
  aspect: number = CARD_ASPECT,
): CropSourceRect {
  const safeW = sanitizePositive(natWidth, 1);
  const safeH = sanitizePositive(natHeight, 1);
  const safeAspect = sanitizePositive(aspect, CARD_ASPECT);

  const clamped = clampCropState(state, safeW, safeH, safeAspect);
  const { baseW, baseH } = computeBaseCropWindow(safeW, safeH, safeAspect);
  const sw = Math.min(safeW, baseW / clamped.zoom);
  const sh = Math.min(safeH, baseH / clamped.zoom);

  const maxSx = Math.max(0, safeW - sw);
  const maxSy = Math.max(0, safeH - sh);
  const sx = clamp(clamped.cx * safeW - sw / 2, 0, maxSx);
  const sy = clamp(clamped.cy * safeH - sh / 2, 0, maxSy);

  return { sx, sy, sw, sh };
}

export function computeCropOutputDimensions(
  sourceWidth: number,
  sourceHeight: number,
  maxEdge: number,
  aspect: number = CARD_ASPECT,
): { width: number; height: number } {
  const safeSrcW = sanitizePositive(sourceWidth, 1);
  const safeSrcH = sanitizePositive(sourceHeight, 1);
  const safeMax = sanitizePositive(maxEdge, 1920);
  const safeAspect = sanitizePositive(aspect, CARD_ASPECT);

  // Never upscale past the cropped source region, and keep longest edge <= maxEdge.
  let width = Math.min(Math.round(safeSrcW), Math.round(safeMax));
  let height = Math.max(1, Math.round(width / safeAspect));

  if (height > Math.round(safeSrcH)) {
    height = Math.max(1, Math.round(safeSrcH));
    width = Math.max(1, Math.round(height * safeAspect));
  }

  if (height > safeMax) {
    height = Math.max(1, Math.round(safeMax));
    width = Math.max(1, Math.round(height * safeAspect));
  }

  if (width > safeMax) {
    width = Math.max(1, Math.round(safeMax));
    height = Math.max(1, Math.round(width / safeAspect));
  }

  return {
    width: Math.max(1, width),
    height: Math.max(1, height),
  };
}

export function computeFitDrawRect(
  state: CropState,
  natWidth: number,
  natHeight: number,
  maxEdge: number,
  aspect: number = CARD_ASPECT,
): FitDrawRect {
  const safeW = sanitizePositive(natWidth, 1);
  const safeH = sanitizePositive(natHeight, 1);
  const safeMax = sanitizePositive(maxEdge, 1920);
  const safeAspect = sanitizePositive(aspect, CARD_ASPECT);
  const fitScale = clamp(state.fitScale, MIN_FIT_SCALE, MAX_FIT_SCALE);

  const imgAspect = safeW / safeH;
  let outWidth: number;
  let outHeight: number;

  if (imgAspect >= safeAspect) {
    outWidth = Math.max(1, Math.min(Math.round(safeMax), Math.round(safeW)));
    outHeight = Math.max(1, Math.round(outWidth / safeAspect));
    if (outHeight > safeMax) {
      outHeight = Math.max(1, Math.round(safeMax));
      outWidth = Math.max(1, Math.round(outHeight * safeAspect));
    }
  } else {
    outHeight = Math.max(1, Math.min(Math.round(safeMax), Math.round(safeH)));
    outWidth = Math.max(1, Math.round(outHeight * safeAspect));
    if (outWidth > safeMax) {
      outWidth = Math.max(1, Math.round(safeMax));
      outHeight = Math.max(1, Math.round(outWidth / safeAspect));
    }
  }

  const containScale = Math.min(outWidth / safeW, outHeight / safeH) * fitScale;
  const dw = safeW * containScale;
  const dh = safeH * containScale;
  const dx = (outWidth - dw) / 2;
  const dy = (outHeight - dh) / 2;

  return { dx, dy, dw, dh, outWidth, outHeight };
}

export function computePreviewCssStyle(
  state: CropState,
  natWidth: number,
  natHeight: number,
  aspect: number = CARD_ASPECT,
): PreviewImageStyle {
  const safeW = sanitizePositive(natWidth, 1);
  const safeH = sanitizePositive(natHeight, 1);
  const safeAspect = sanitizePositive(aspect, CARD_ASPECT);

  if (state.mode === "fit") {
    const fitScale = clamp(state.fitScale, MIN_FIT_SCALE, MAX_FIT_SCALE);
    const imgAspect = safeW / safeH;
    const normW = imgAspect >= safeAspect ? 1 : imgAspect / safeAspect;
    const normH = imgAspect >= safeAspect ? safeAspect / imgAspect : 1;
    const widthPct = normW * fitScale * 100;
    const heightPct = normH * fitScale * 100;
    return {
      widthPct,
      heightPct,
      leftPct: (100 - widthPct) / 2,
      topPct: (100 - heightPct) / 2,
    };
  }

  const { sx, sy, sw, sh } = computeCropSourceRect(state, safeW, safeH, safeAspect);
  return {
    widthPct: (safeW / sw) * 100,
    heightPct: (safeH / sh) * 100,
    leftPct: -(sx / sw) * 100,
    topPct: -(sy / sh) * 100,
  };
}

export const MAX_RECROP_BYTES = 20 * 1024 * 1024;
const ALLOWED_RECROP_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/bmp",
]);

export function validateFetchedRasterBlob(
  contentType: string | null | undefined,
  sizeBytes: number,
  maxBytes: number = MAX_RECROP_BYTES,
): { ok: true; mime: string } | { ok: false; error: string } {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { ok: false, error: "Loaded image is empty." };
  }
  if (sizeBytes > maxBytes) {
    return {
      ok: false,
      error: `Image exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB limit for in-browser cropping.`,
    };
  }
  const mime = (contentType ?? "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_RECROP_MIMES.has(mime)) {
    return {
      ok: false,
      error: `Unsupported image format for cropping (${mime || "unknown"}).`,
    };
  }
  return { ok: true, mime };
}

/**
 * Pure URL eligibility check for re-cropping an already-saved raster image URL.
 * Rejects empty strings, control chars, non-HTTPS protocols, protocol-relative paths,
 * and non-raster media extensions (.svg, .gif, .mp4, .webm, .pdf).
 */
export function isCroppableImageUrl(raw: string | null | undefined): boolean {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed || CONTROL_CHAR_RE.test(trimmed)) return false;

  let pathname: string;
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return false;
    pathname = trimmed.split(/[?#]/)[0];
  } else {
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return false;
    }
    if (parsed.protocol !== "https:" || !parsed.hostname) return false;
    pathname = parsed.pathname;
  }

  if (NON_CROPPABLE_EXT_RE.test(pathname)) return false;
  return true;
}
