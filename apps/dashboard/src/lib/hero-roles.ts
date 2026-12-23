export const DEFAULT_HERO_ROLES = [
  "Software Engineer",
  "Security Engineer",
] as const;

export function normalizeHeroRoles(raw: string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const entry of raw) {
    if (typeof entry !== "string") continue;
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(trimmed);
  }

  return normalized.length > 0 ? normalized : [...DEFAULT_HERO_ROLES];
}
