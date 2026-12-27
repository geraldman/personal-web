export type MediaSlot =
  | "project-image"
  | "project-gif"
  | "project-video"
  | "skill-logo"
  | "certificate-image"
  | "profile-portrait"
  | "profile-cv"
  | "link-icon";

export interface MediaPreset {
  kind: "raster" | "raster-or-svg" | "gif" | "video" | "pdf";
  maxEdge?: number;
  quality?: number;
  cropAspect?: number;
  allowedMimes: readonly string[];
  maxBytes: number;
  svgMaxBytes?: number;
  acceptAttr: string;
}

const MB = 1024 * 1024;
const KB = 1024;

export const MEDIA_PRESETS: Record<MediaSlot, MediaPreset> = {
  "project-image": {
    kind: "raster",
    maxEdge: 1920,
    quality: 0.82,
    cropAspect: 16 / 10,
    allowedMimes: ["image/webp"],
    maxBytes: 5 * MB,
    acceptAttr: "image/png,image/jpeg,image/webp,image/bmp",
  },
  "project-gif": {
    kind: "gif",
    allowedMimes: ["image/gif"],
    maxBytes: 10 * MB,
    acceptAttr: "image/gif",
  },
  "project-video": {
    kind: "video",
    allowedMimes: ["video/mp4", "video/webm"],
    maxBytes: 20 * MB,
    acceptAttr: "video/mp4,video/webm",
  },
  "skill-logo": {
    kind: "raster-or-svg",
    maxEdge: 128,
    quality: 0.85,
    allowedMimes: ["image/webp", "image/svg+xml"],
    maxBytes: 5 * MB,
    svgMaxBytes: 512 * KB,
    acceptAttr: "image/svg+xml,image/png,image/jpeg,image/webp,image/bmp",
  },
  "certificate-image": {
    kind: "raster",
    maxEdge: 1600,
    quality: 0.85,
    cropAspect: 16 / 10,
    allowedMimes: ["image/webp"],
    maxBytes: 5 * MB,
    acceptAttr: "image/png,image/jpeg,image/webp,image/bmp",
  },
  "profile-portrait": {
    kind: "raster",
    maxEdge: 1200,
    quality: 0.85,
    allowedMimes: ["image/webp"],
    maxBytes: 5 * MB,
    acceptAttr: "image/png,image/jpeg,image/webp,image/bmp",
  },
  "profile-cv": {
    kind: "pdf",
    allowedMimes: ["application/pdf"],
    maxBytes: 10 * MB,
    acceptAttr: "application/pdf",
  },
  "link-icon": {
    kind: "raster-or-svg",
    maxEdge: 128,
    quality: 0.85,
    allowedMimes: ["image/webp", "image/svg+xml"],
    maxBytes: 5 * MB,
    svgMaxBytes: 512 * KB,
    acceptAttr: "image/svg+xml,image/png,image/jpeg,image/webp,image/bmp",
  },
};

export function isMediaSlot(value: string): value is MediaSlot {
  return Object.prototype.hasOwnProperty.call(MEDIA_PRESETS, value);
}

export function computeTargetDimensions(
  width: number,
  height: number,
  maxEdge: number,
): { width: number; height: number } {
  if (width <= 0 || height <= 0 || maxEdge <= 0) {
    return { width: Math.max(1, width), height: Math.max(1, height) };
  }
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width, height };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function validateUploadMeta(
  slot: MediaSlot,
  mimeType: string,
  sizeBytes: number,
): { ok: true } | { ok: false; error: string } {
  const preset = MEDIA_PRESETS[slot];
  if (!preset) {
    return { ok: false, error: `Unknown upload slot: ${slot}` };
  }

  if (!preset.allowedMimes.includes(mimeType)) {
    return {
      ok: false,
      error: `Unsupported file type "${mimeType}" for ${slot}. Allowed: ${preset.allowedMimes.join(", ")}`,
    };
  }

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { ok: false, error: "File must not be empty." };
  }

  const limit =
    mimeType === "image/svg+xml" && preset.svgMaxBytes
      ? preset.svgMaxBytes
      : preset.maxBytes;

  if (sizeBytes > limit) {
    const limitLabel =
      limit >= MB ? `${(limit / MB).toFixed(0)} MB` : `${(limit / KB).toFixed(0)} KB`;
    return { ok: false, error: `File exceeds the ${limitLabel} limit for ${slot}.` };
  }

  return { ok: true };
}

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "item";
}

function sanitizeExt(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
}

export function buildStoragePath(slot: MediaSlot, entitySlug: string, ext: string): string {
  const slug = sanitizeSlug(entitySlug);
  const safeExt = sanitizeExt(ext);
  const id = globalThis.crypto.randomUUID();

  switch (slot) {
    case "project-image":
    case "project-gif":
    case "project-video":
      return `projects/${slug}/${id}.${safeExt}`;
    case "skill-logo":
      return `skills/${slug}-${id}.${safeExt}`;
    case "certificate-image":
      return `certificates/${slug}-${id}.${safeExt}`;
    case "profile-portrait":
      return `profile/portrait-${id}.${safeExt}`;
    case "profile-cv":
      return `profile/cv-${id}.${safeExt}`;
    case "link-icon":
      return `links/${id}.${safeExt}`;
  }
}

export function extensionForMime(mimeType: string): string {
  switch (mimeType) {
    case "image/webp":
      return "webp";
    case "image/svg+xml":
      return "svg";
    case "image/gif":
      return "gif";
    case "video/mp4":
      return "mp4";
    case "video/webm":
      return "webm";
    case "application/pdf":
      return "pdf";
    default:
      return "bin";
  }
}
