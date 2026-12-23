export interface PrincipleDraft {
  title: string;
  detail: string;
}

const PRINCIPLE_SEPARATOR = " — ";

export function parsePrinciple(raw: string): PrincipleDraft {
  const idx = raw.indexOf(PRINCIPLE_SEPARATOR);
  if (idx === -1) {
    return { title: raw.trim(), detail: "" };
  }

  return {
    title: raw.slice(0, idx).trim(),
    detail: raw.slice(idx + PRINCIPLE_SEPARATOR.length).trim(),
  };
}

export function serializePrinciple(draft: PrincipleDraft): string {
  const title = draft.title.trim();
  const detail = draft.detail.trim();

  if (title && detail) {
    return `${title}${PRINCIPLE_SEPARATOR}${detail}`;
  }

  return title || detail;
}

export function normalizeSecurityValues(values: string[]): string[] {
  return values.map((value) => value.trim()).filter((value) => value.length > 0);
}
