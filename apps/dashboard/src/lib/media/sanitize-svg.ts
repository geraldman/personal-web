const MAX_SVG_BYTES = 512 * 1024;

const FORBIDDEN_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /<!DOCTYPE/i, reason: "DOCTYPE declarations are not allowed in SVG uploads." },
  { pattern: /<!ENTITY/i, reason: "ENTITY declarations are not allowed in SVG uploads." },
  { pattern: /<script\b/i, reason: "SVG files must not contain <script> elements." },
  { pattern: /<foreignObject\b/i, reason: "SVG files must not contain <foreignObject> elements." },
  { pattern: /<iframe\b|<object\b|<embed\b/i, reason: "Embedded active elements are not allowed in SVGs." },
  { pattern: /\son[a-z]+\s*=/i, reason: "Inline event handler attributes (on*) are not allowed in SVGs." },
  { pattern: /javascript\s*:/i, reason: "javascript: URIs are not allowed in SVGs." },
  { pattern: /vbscript\s*:/i, reason: "vbscript: URIs are not allowed in SVGs." },
  { pattern: /data\s*:\s*text\/html/i, reason: "data:text/html URIs are not allowed in SVGs." },
  { pattern: /expression\s*\(/i, reason: "CSS expression() calls are not allowed in SVGs." },
  {
    pattern: /(?:href|xlink:href)\s*=\s*["']\s*(?:https?:)?\/\//i,
    reason: "External href/xlink:href references are not allowed in SVGs.",
  },
];

export function sanitizeSvg(
  raw: string,
): { ok: true; svg: string } | { ok: false; error: string } {
  if (typeof raw !== "string") {
    return { ok: false, error: "SVG content must be a string." };
  }

  const trimmed = raw
    .replace(/^\uFEFF/, "")
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .trim();

  if (!trimmed) {
    return { ok: false, error: "SVG file is empty." };
  }

  if (Buffer.byteLength(trimmed, "utf8") > MAX_SVG_BYTES) {
    return { ok: false, error: "SVG exceeds the 512 KB size limit." };
  }

  if (!/^<svg\b[^>]*>[\s\S]*<\/svg>$/i.test(trimmed)) {
    return { ok: false, error: "File must be a valid standalone <svg>...</svg> document." };
  }

  for (const { pattern, reason } of FORBIDDEN_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { ok: false, error: reason };
    }
  }

  return { ok: true, svg: trimmed };
}
