import type { CmsSkillItem } from "../types";

export type SkillCategorySlug =
  | "all"
  | "languages"
  | "web-frameworks"
  | "data-streaming"
  | "infrastructure"
  | "security"
  | "other";

export interface SkillCategoryOption {
  slug: SkillCategorySlug;
  label: string;
}

const ORDERED_CATEGORIES: SkillCategoryOption[] = [
  { slug: "languages", label: "Languages" },
  { slug: "web-frameworks", label: "Web & Frameworks" },
  { slug: "data-streaming", label: "Data & Streaming" },
  { slug: "infrastructure", label: "Infrastructure & Ops" },
  { slug: "security", label: "Security" },
  { slug: "other", label: "Other" },
];

const SKILL_CATEGORY_MAP: Record<string, Exclude<SkillCategorySlug, "all">> = {
  // Languages
  html: "languages",
  css: "languages",
  javascript: "languages",
  typescript: "languages",
  python: "languages",
  go: "languages",
  cplusplus: "languages",
  java: "languages",
  php: "languages",
  bash: "languages",
  sql: "languages",

  // Web & Frameworks
  react: "web-frameworks",
  nextjs: "web-frameworks",
  node: "web-frameworks",
  nodejs: "web-frameworks",
  express: "web-frameworks",
  laravel: "web-frameworks",
  tailwind: "web-frameworks",
  tailwindcss: "web-frameworks",
  vite: "web-frameworks",
  markdown: "web-frameworks",
  midtrans: "web-frameworks",
  "python-telegram-bot": "web-frameworks",

  // Data & Streaming
  postgres: "data-streaming",
  postgresql: "data-streaming",
  mysql: "data-streaming",
  redis: "data-streaming",
  supabase: "data-streaming",
  firebase: "data-streaming",
  opensearch: "data-streaming",
  elastic: "data-streaming",
  redpanda: "data-streaming",
  hivemq: "data-streaming",
  psycopg: "data-streaming",

  // Infrastructure & Ops
  docker: "infrastructure",
  "docker-compose": "infrastructure",
  nginx: "infrastructure",
  linux: "infrastructure",
  git: "infrastructure",
  vercel: "infrastructure",
  googlecloud: "infrastructure",
  r2: "infrastructure",
  cloudflare: "infrastructure",
  n8n: "infrastructure",

  // Security
  wazuh: "security",
  wireshark: "security",
  burpsuite: "security",
};

const VALID_CATEGORY_SLUGS = new Set<Exclude<SkillCategorySlug, "all">>([
  "languages",
  "web-frameworks",
  "data-streaming",
  "infrastructure",
  "security",
  "other",
]);

export function resolveSkillCategory(
  key: string,
  explicitCategory?: string | null,
): Exclude<SkillCategorySlug, "all"> {
  if (typeof explicitCategory === "string") {
    const normalizedExplicit = explicitCategory.trim().toLowerCase();
    if (
      VALID_CATEGORY_SLUGS.has(
        normalizedExplicit as Exclude<SkillCategorySlug, "all">,
      )
    ) {
      return normalizedExplicit as Exclude<SkillCategorySlug, "all">;
    }
  }

  const normalized = key.trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(SKILL_CATEGORY_MAP, normalized)) {
    return SKILL_CATEGORY_MAP[normalized];
  }
  return "other";
}

export function buildSkillFilterOptions(
  skills: CmsSkillItem[],
): Array<SkillCategoryOption & { count: number }> {
  const counts = new Map<SkillCategorySlug, number>();
  for (const skill of skills) {
    const cat = resolveSkillCategory(skill.key, skill.category);
    counts.set(cat, (counts.get(cat) ?? 0) + 1);
  }

  const populated = ORDERED_CATEGORIES.filter(
    (cat) => (counts.get(cat.slug) ?? 0) > 0,
  ).map((cat) => ({
    ...cat,
    count: counts.get(cat.slug) ?? 0,
  }));

  return [{ slug: "all", label: "All", count: skills.length }, ...populated];
}
