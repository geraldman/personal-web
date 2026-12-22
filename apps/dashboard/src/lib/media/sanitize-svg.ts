const MAX_SVG_BYTES = 512 * 1024;

const NAMED_ENTITIES: Record<string, string> = {
  colon: ":",
  tab: "\t",
  newline: "\n",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  amp: "&",
};

const FORBIDDEN_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /<!DOCTYPE/i, reason: "DOCTYPE declarations are not allowed in SVG uploads." },
  { pattern: /<!ENTITY/i, reason: "ENTITY declarations are not allowed in SVG uploads." },
  {
    pattern:
      /<(?:[a-z0-9_-]+:)?(?:script|foreignobject|iframe|object|embed|set|animate|animatetransform|animatemotion)\b/i,
    reason: "Active or animated SVG elements are not allowed in SVG uploads.",
  },
  {
    pattern: /(?:[\s/"'])on[a-z]+\s*=/i,
    reason: "Inline event handler attributes (on*) are not allowed in SVGs.",
  },
  { pattern: /javascript\s*:/i, reason: "javascript: URIs are not allowed in SVGs." },
  { pattern: /vbscript\s*:/i, reason: "vbscript: URIs are not allowed in SVGs." },
  { pattern: /\bdata\s*:/i, reason: "data: URIs are not allowed in SVGs." },
  { pattern: /expression\s*\(/i, reason: "CSS expression() calls are not allowed in SVGs." },
  {
    pattern: /(?:href|xlink:href)\s*=\s*["']\s*(?:https?:)?\/\//i,
    reason: "External href/xlink:href references are not allowed in SVGs.",
  },
];

const STYLE_TAG_RE = /<style\b[^>]*>([\s\S]*?)(?:<\/style>|$)/gi;
const STYLE_ATTR_RE = /\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const HREF_ATTR_RE = /(?:href|xlink:href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const CSS_IMPORT_RE = /@import\b/i;
const CSS_NON_FRAGMENT_URL_RE = /url\s*\((?!\s*(?:["']\s*)?#)/i;
const COMPACT_UNSAFE_SCHEME_RE = /^(?:javascript:|vbscript:|data:|https?:|\/\/)/i;

function decodeXmlEntitiesOnce(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);?/gi, (match, hex: string) => {
      const codePoint = Number.parseInt(hex, 16);
      if (!Number.isFinite(codePoint) || codePoint < 0 || codePoint > 0x10ffff) {
        return match;
      }
      return String.fromCodePoint(codePoint);
    })
    .replace(/&#([0-9]+);?/g, (match, dec: string) => {
      const codePoint = Number.parseInt(dec, 10);
      if (!Number.isFinite(codePoint) || codePoint < 0 || codePoint > 0x10ffff) {
        return match;
      }
      return String.fromCodePoint(codePoint);
    })
    .replace(/&([a-z]+);/gi, (match, name: string) => {
      const mapped = NAMED_ENTITIES[name.toLowerCase()];
      return mapped ?? match;
    });
}

function decodeXmlEntities(input: string): string {
  let current = input;
  for (let i = 0; i < 3; i++) {
    const next = decodeXmlEntitiesOnce(current);
    if (next === current) break;
    current = next;
  }
  return current;
}

function checkCssBlock(css: string): string | null {
  if (CSS_IMPORT_RE.test(css)) {
    return "CSS @import rules are not allowed in SVGs.";
  }
  if (CSS_NON_FRAGMENT_URL_RE.test(css)) {
    return "CSS url() references must use local #fragment identifiers in SVGs.";
  }
  return null;
}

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

  const decoded = decodeXmlEntities(trimmed);

  for (const { pattern, reason } of FORBIDDEN_PATTERNS) {
    if (pattern.test(decoded)) {
      return { ok: false, error: reason };
    }
  }

  for (const match of decoded.matchAll(STYLE_TAG_RE)) {
    const cssError = checkCssBlock(match[1] ?? "");
    if (cssError) {
      return { ok: false, error: cssError };
    }
  }

  for (const match of decoded.matchAll(STYLE_ATTR_RE)) {
    const cssError = checkCssBlock(match[1] ?? match[2] ?? match[3] ?? "");
    if (cssError) {
      return { ok: false, error: cssError };
    }
  }

  for (const match of decoded.matchAll(HREF_ATTR_RE)) {
    const rawHref = match[1] ?? match[2] ?? match[3] ?? "";
    const compactHref = rawHref.replace(/[\u0000-\u0020]+/g, "");
    if (COMPACT_UNSAFE_SCHEME_RE.test(compactHref)) {
      return { ok: false, error: "Unsafe or external href/xlink:href reference is not allowed in SVGs." };
    }
  }

  return { ok: true, svg: trimmed };
}
