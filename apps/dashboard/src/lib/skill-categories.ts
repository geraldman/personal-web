import type { SkillCategorySlug } from "./cms-types";

export const SKILL_CATEGORY_OPTIONS: ReadonlyArray<{
  value: SkillCategorySlug;
  label: string;
}> = [
  { value: "languages", label: "Languages" },
  { value: "web-frameworks", label: "Web & Frameworks" },
  { value: "data-streaming", label: "Data & Streaming" },
  { value: "infrastructure", label: "Infrastructure & Ops" },
  { value: "security", label: "Security" },
  { value: "other", label: "Other" },
];

const SKILL_CATEGORY_SET = new Set<string>(
  SKILL_CATEGORY_OPTIONS.map((option) => option.value),
);

const SKILL_CATEGORY_LABELS: Record<SkillCategorySlug, string> = {
  languages: "Languages",
  "web-frameworks": "Web & Frameworks",
  "data-streaming": "Data & Streaming",
  infrastructure: "Infrastructure & Ops",
  security: "Security",
  other: "Other",
};

const SKILL_CATEGORY_MAP: Record<string, SkillCategorySlug> = {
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

export function isSkillCategory(value: unknown): value is SkillCategorySlug {
  return typeof value === "string" && SKILL_CATEGORY_SET.has(value);
}

export function resolveDefaultSkillCategory(key: string): SkillCategorySlug {
  const normalized = key.trim().toLowerCase();
  if (Object.hasOwn(SKILL_CATEGORY_MAP, normalized)) {
    return SKILL_CATEGORY_MAP[normalized];
  }
  return "other";
}

export function getSkillCategoryLabel(slug: string): string {
  if (Object.hasOwn(SKILL_CATEGORY_LABELS, slug)) {
    return SKILL_CATEGORY_LABELS[slug as SkillCategorySlug];
  }
  return "Other";
}
