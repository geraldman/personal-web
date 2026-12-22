export type UrlValidationResult =
  | { ok: true; value: string | null }
  | { ok: false; error: string };

const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
const HTTP_OR_HTTPS_PREFIX_RE = /^https?:\/\//i;
const HTTPS_PREFIX_RE = /^https:\/\//i;
const MAILTO_PREFIX_RE = /^mailto:/i;

function isSafeRootRelativePath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\");
}

export function validateLinkUrl(
  raw: string | null | undefined,
  fieldLabel: string,
  options?: { allowMailto?: boolean },
): UrlValidationResult {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) {
    return { ok: true, value: null };
  }

  if (CONTROL_CHAR_RE.test(trimmed)) {
    return { ok: false, error: `${fieldLabel} contains invalid control characters.` };
  }

  if (trimmed.startsWith("/")) {
    if (!isSafeRootRelativePath(trimmed)) {
      return {
        ok: false,
        error: `${fieldLabel} must not use protocol-relative URLs.`,
      };
    }
    return { ok: true, value: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: `${fieldLabel} must be a valid URL starting with https://, http://, or /.`,
    };
  }

  if (parsed.protocol === "https:" || parsed.protocol === "http:") {
    if (!HTTP_OR_HTTPS_PREFIX_RE.test(trimmed) || !parsed.hostname) {
      return {
        ok: false,
        error: `${fieldLabel} must be a valid http:// or https:// URL.`,
      };
    }
    return { ok: true, value: trimmed };
  }

  if (options?.allowMailto && parsed.protocol === "mailto:") {
    if (!MAILTO_PREFIX_RE.test(trimmed) || !parsed.pathname.trim()) {
      return {
        ok: false,
        error: `${fieldLabel} must be a valid mailto: address.`,
      };
    }
    return { ok: true, value: trimmed };
  }

  return {
    ok: false,
    error: options?.allowMailto
      ? `${fieldLabel} must use https://, http://, mailto:, or a root-relative / path.`
      : `${fieldLabel} must use https://, http://, or a root-relative / path.`,
  };
}

export function validateMediaUrl(
  raw: string | null | undefined,
  fieldLabel: string,
): UrlValidationResult {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) {
    return { ok: true, value: null };
  }

  if (CONTROL_CHAR_RE.test(trimmed)) {
    return { ok: false, error: `${fieldLabel} contains invalid control characters.` };
  }

  if (trimmed.startsWith("/")) {
    if (!isSafeRootRelativePath(trimmed)) {
      return {
        ok: false,
        error: `${fieldLabel} must not use protocol-relative URLs.`,
      };
    }
    return { ok: true, value: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: `${fieldLabel} must be a valid https:// URL or root-relative / path.`,
    };
  }

  if (parsed.protocol !== "https:" || !HTTPS_PREFIX_RE.test(trimmed) || !parsed.hostname) {
    return {
      ok: false,
      error: `${fieldLabel} must use https:// or a root-relative / path.`,
    };
  }

  return { ok: true, value: trimmed };
}
