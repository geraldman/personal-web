const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/;
const SUPABASE_HOSTNAME_RE = /^[a-z0-9-]+\.supabase\.co$/i;
const SUPABASE_PUBLIC_PATH_PREFIX = "/storage/v1/object/public/";

function isSafeRootRelativePath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\");
}

function normalizeCandidate(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_CHARS_RE.test(trimmed)) return undefined;
  return trimmed;
}

export function sanitizeLinkUrl(raw: unknown): string | undefined {
  const trimmed = normalizeCandidate(raw);
  if (!trimmed) return undefined;

  if (isSafeRootRelativePath(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return trimmed;
    }
    if (parsed.protocol === "mailto:" && parsed.pathname.trim().length > 0) {
      return trimmed;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

export function sanitizeImageUrl(raw: unknown): string | undefined {
  const trimmed = normalizeCandidate(raw);
  if (!trimmed) return undefined;

  if (isSafeRootRelativePath(trimmed)) {
    return trimmed.includes("?") ? undefined : trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return undefined;
    if (parsed.port || parsed.username || parsed.password) return undefined;
    if (!SUPABASE_HOSTNAME_RE.test(parsed.hostname)) return undefined;
    if (
      !parsed.pathname.startsWith(SUPABASE_PUBLIC_PATH_PREFIX) ||
      parsed.pathname.length <= SUPABASE_PUBLIC_PATH_PREFIX.length
    ) {
      return undefined;
    }
    return trimmed;
  } catch {
    return undefined;
  }
}

export function sanitizeMediaUrl(raw: unknown): string | undefined {
  const trimmed = normalizeCandidate(raw);
  if (!trimmed) return undefined;

  if (isSafeRootRelativePath(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

export function resolveVideoMimeType(url: string): "video/webm" | "video/mp4" {
  try {
    const parsed = new URL(url, "https://example.invalid");
    return parsed.pathname.toLowerCase().endsWith(".webm")
      ? "video/webm"
      : "video/mp4";
  } catch {
    const pathOnly = url.split(/[?#]/, 1)[0] ?? "";
    return pathOnly.toLowerCase().endsWith(".webm")
      ? "video/webm"
      : "video/mp4";
  }
}
