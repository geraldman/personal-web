import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { certificates as fallbackCertificates } from "@/data/certificates";
import { timelineItems as fallbackTimelineItems } from "@/data/experiences";
import { projects as fallbackProjects } from "@/data/projects";
import {
  securityValues as fallbackSecurityValues,
  techItems as fallbackTechItems,
} from "@/data/techItems";
import { SOCIAL_LINKS } from "@/lib/constants";
import { resolveWithFallback } from "@/lib/cms-fallback";
import {
  sanitizeImageUrl,
  sanitizeLinkUrl,
  sanitizeMediaUrl,
} from "@/lib/cms-url";
import { resolveSkillCategory } from "@/lib/skill-categories";
import { techIcons } from "@/lib/techIcons";
import type {
  CertificateCategory,
  CertificateData,
  CertificateStatus,
  CmsAboutSection,
  CmsCategory,
  CmsSiteProfile,
  CmsSkillItem,
  CmsSkillMeta,
  CmsSocialLink,
  ProjectCategory,
  ProjectData,
  ProjectStatus,
  SkillIconKind,
} from "@/types";

function getAnonClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) {
    throw new Error("Supabase env vars are missing.");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const FALLBACK_SITE_PROFILE: CmsSiteProfile = {
  owner_name: "Gerald",
  hero_headline: "Hi, I'm Gerald",
  hero_roles: ["Software Engineer", "Security Engineer"],
  hero_subtitle: "Software & Security Engineer · Informatics Student.",
  hero_bio:
    "I design resilient system architecture and security tooling—from end-to-end telemetry pipelines and detection engines to hardened AI triage workflows and production web apps.",
  hero_status_messages: [
    "Available for new opportunities",
    "Engineering detection pipelines & hardened triage",
  ],
  cv_url: "/assets/cv/GeraldManurung.pdf",
  home_about_title: "Engineer first. Security always.",
  home_about_paragraphs: [
    "My approach is simple: ship value quickly, but never at the expense of trust. I like hard problems where architecture, usability, and security all compete for space.",
    "I combine product-minded development with defensive security engineering to design systems that are fast, maintainable, and hard to exploit.",
  ],
  detailed_about_title: "About Gerald",
  detailed_about_paragraphs: [
    "Hi, I am Gerald. I am an Informatics student at President University dedicated to engineering resilient software systems and defensive security infrastructure. I approach system architecture through the lens of adversarial thinking, ensuring every layer is not just functional, but hardened against exploitation.",
    "Whether I am building AI-driven compliance platforms or secure messaging protocols, my focus remains on bridging the gap between rapid product development and rigorous security standards. Beyond the code, I thrive on solving complex problems where performance, scalability, and security intersect.",
    "My experience in many events has taught me how to lead cross-functional teams and manage technical debt in high-pressure environments. I am committed to building production-ready systems that users can trust, leveraging a modern stack and a security-first mindset to deliver software that stays up and stays secure.",
  ],
  portrait_url: "/assets/gerald-potrait.webp",
  static_stats: {
    projects_label: "7+",
    years_count: 2,
    uptime_label: "99%",
  },
  security_values: fallbackSecurityValues,
  contact_availability_text: "available · replies ~24h",
  contact_focus_text: "system architecture & defensive security",
};

const FALLBACK_SOCIAL_LINKS: CmsSocialLink[] = SOCIAL_LINKS.map((link) => ({
  id: link.label.toLowerCase(),
  label: link.label,
  href: link.href,
  description:
    link.label === "GitHub"
      ? "Code & open-source work"
      : link.label === "LinkedIn"
        ? "Professional network"
        : "Fastest for project inquiries",
  icon_kind: "builtin",
  icon_ref:
    link.label === "GitHub"
      ? "github"
      : link.label === "LinkedIn"
        ? "linkedin"
        : "mail",
}));

const FALLBACK_SKILLS: CmsSkillItem[] = fallbackTechItems.map((item) => {
  const iconEntry = techIcons[item.key];
  const matchKeys = item.matchKeys ?? [item.key];
  const relatedProjects = fallbackProjects
    .filter((p) => matchKeys.some((k) => p.stack.includes(k)))
    .map((p) => ({ id: p.id, title: p.title }));

  return {
    key: item.key,
    label: item.label,
    category: resolveSkillCategory(item.key),
    icon_kind: iconEntry ? "builtin" : "badge",
    icon_ref: iconEntry ? item.key : item.badge ?? item.label,
    color: iconEntry?.color ?? "var(--color-accent)",
    show_in_marquee: true,
    relatedProjects,
  };
});

const FALLBACK_ABOUT_SECTIONS: CmsAboutSection[] = [
  {
    id: "community-and-leadership",
    slug: "community-and-leadership",
    eyebrow_label: "experience timeline",
    title: "Community and Leadership Impact",
    description:
      "Driving technical excellence and community growth through organizational leadership. A timeline of bridging the gap between engineering rigor and large-scale project execution.",
    layout_type: "timeline",
    body_markdown: null,
    items: fallbackTimelineItems.map((t) => ({
      id: t.id,
      title: t.title,
      subtitle: t.org,
      period: t.period,
      highlights: t.highlights,
      link_url: null,
      link_label: null,
    })),
  },
];

function parseStaticStats(raw: unknown) {
  const obj = (raw && typeof raw === "object" ? raw : {}) as {
    projects_label?: unknown;
    years_count?: unknown;
    uptime_label?: unknown;
  };
  const projectsLabel =
    typeof obj.projects_label === "string" ? obj.projects_label.trim() : "";
  const uptimeLabel =
    typeof obj.uptime_label === "string" ? obj.uptime_label.trim() : "";
  return {
    projects_label:
      projectsLabel || FALLBACK_SITE_PROFILE.static_stats.projects_label,
    years_count:
      typeof obj.years_count === "number" && Number.isFinite(obj.years_count)
        ? obj.years_count
        : FALLBACK_SITE_PROFILE.static_stats.years_count,
    uptime_label:
      uptimeLabel || FALLBACK_SITE_PROFILE.static_stats.uptime_label,
  };
}

function mapProfileRow(row: Record<string, unknown> | null): CmsSiteProfile {
  if (!row) return FALLBACK_SITE_PROFILE;
  const seenRoles = new Set<string>();
  const heroRoles: string[] = [];
  if (Array.isArray(row.hero_roles)) {
    for (const entry of row.hero_roles) {
      if (typeof entry !== "string") continue;
      const trimmed = entry.trim();
      if (!trimmed) continue;
      const dedupeKey = trimmed.toLowerCase();
      if (seenRoles.has(dedupeKey)) continue;
      seenRoles.add(dedupeKey);
      heroRoles.push(trimmed);
    }
  }
  return {
    owner_name: String(row.owner_name ?? FALLBACK_SITE_PROFILE.owner_name),
    hero_headline: String(row.hero_headline ?? FALLBACK_SITE_PROFILE.hero_headline),
    hero_roles:
      heroRoles.length > 0 ? heroRoles : FALLBACK_SITE_PROFILE.hero_roles,
    hero_subtitle: String(row.hero_subtitle ?? FALLBACK_SITE_PROFILE.hero_subtitle),
    hero_bio: String(row.hero_bio ?? FALLBACK_SITE_PROFILE.hero_bio),
    hero_status_messages: Array.isArray(row.hero_status_messages)
      ? row.hero_status_messages.map(String)
      : FALLBACK_SITE_PROFILE.hero_status_messages,
    cv_url: sanitizeLinkUrl(row.cv_url) ?? FALLBACK_SITE_PROFILE.cv_url,
    home_about_title: String(
      row.home_about_title ?? FALLBACK_SITE_PROFILE.home_about_title,
    ),
    home_about_paragraphs: Array.isArray(row.home_about_paragraphs)
      ? row.home_about_paragraphs.map(String)
      : FALLBACK_SITE_PROFILE.home_about_paragraphs,
    detailed_about_title: String(
      row.detailed_about_title ?? FALLBACK_SITE_PROFILE.detailed_about_title,
    ),
    detailed_about_paragraphs: Array.isArray(row.detailed_about_paragraphs)
      ? row.detailed_about_paragraphs.map(String)
      : FALLBACK_SITE_PROFILE.detailed_about_paragraphs,
    portrait_url:
      sanitizeImageUrl(row.portrait_url) ?? FALLBACK_SITE_PROFILE.portrait_url,
    static_stats: parseStaticStats(row.static_stats),
    security_values: Array.isArray(row.security_values)
      ? row.security_values.map(String)
      : FALLBACK_SITE_PROFILE.security_values,
    contact_availability_text: String(
      row.contact_availability_text ?? FALLBACK_SITE_PROFILE.contact_availability_text,
    ),
    contact_focus_text: String(
      row.contact_focus_text ?? FALLBACK_SITE_PROFILE.contact_focus_text,
    ),
  };
}

const FALLBACK_PROJECT_CATEGORIES: CmsCategory[] = [
  { slug: "web-development", label: "Web Development", sort_order: 1 },
  { slug: "security", label: "Security", sort_order: 2 },
  { slug: "ctf", label: "CTF", sort_order: 3 },
];

const FALLBACK_CERTIFICATE_CATEGORIES: CmsCategory[] = [
  { slug: "web", label: "Web Development", sort_order: 1 },
  { slug: "security", label: "Security", sort_order: 2 },
  { slug: "community", label: "Community and Leadership", sort_order: 3 },
];

async function fetchCategoryRows(
  supabase: ReturnType<typeof getAnonClient>,
  table: "project_categories" | "certificate_categories",
): Promise<CmsCategory[]> {
  const { data, error } = await supabase
    .from(table)
    .select("slug, label, sort_order")
    .order("sort_order", { ascending: true })
    .order("slug", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    slug: String(row.slug),
    label: typeof row.label === "string" ? row.label : "",
    sort_order: Number.isFinite(Number(row.sort_order)) ? Number(row.sort_order) : 0,
  }));
}

async function fetchCategoryRowsWithFallback(
  supabase: ReturnType<typeof getAnonClient>,
  table: "project_categories" | "certificate_categories",
  fallback: CmsCategory[],
): Promise<CmsCategory[]> {
  try {
    return await fetchCategoryRows(supabase, table);
  } catch (error) {
    console.warn(`Failed to load ${table}, using fallback categories:`, error);
    return fallback;
  }
}

const fetchPublishedProjectsCached = unstable_cache(
  async (): Promise<ProjectData[]> => {
    const supabase = getAnonClient();
    const [
      { data: projectRows, error: pErr },
      { data: psRows, error: psErr },
      { data: skillRows, error: sErr },
      catRows,
    ] = await Promise.all([
      supabase
        .from("projects")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("project_skills")
        .select("project_id, skill_key, sort_order")
        .order("sort_order", { ascending: true }),
      supabase.from("skills").select("key, label, icon_kind, icon_ref, color").eq("is_published", true),
      fetchCategoryRowsWithFallback(supabase, "project_categories", FALLBACK_PROJECT_CATEGORIES),
    ]);

    if (pErr) throw pErr;
    if (psErr) throw psErr;
    if (sErr) throw sErr;

    const categoryMap = new Map<string, string>();
    for (const c of catRows) {
      categoryMap.set(c.slug, c.label);
    }

    const skillMap = new Map<string, CmsSkillMeta>();
    for (const s of skillRows ?? []) {
      const iconKind = s.icon_kind as SkillIconKind;
      skillMap.set(s.key, {
        key: s.key,
        label: s.label,
        icon_kind: iconKind,
        icon_ref: iconKind === "uploaded" ? (sanitizeMediaUrl(s.icon_ref) ?? "") : s.icon_ref,
        color: s.color,
      });
    }

    const stackByProject = new Map<string, CmsSkillMeta[]>();
    for (const ps of psRows ?? []) {
      const meta = skillMap.get(ps.skill_key);
      if (!meta) continue;
      const list = stackByProject.get(ps.project_id) ?? [];
      list.push(meta);
      stackByProject.set(ps.project_id, list);
    }

    return (projectRows ?? []).map((p) => {
      const resolved = stackByProject.get(p.id) ?? [];
      const sanitizedPreviewImages = Array.isArray(p.preview_images)
        ? p.preview_images
            .map((img: unknown) => sanitizeImageUrl(img))
            .filter((img: string | undefined): img is string => Boolean(img))
        : [];
      return {
        id: p.id,
        title: p.title,
        description: p.description,
        category: p.category as ProjectCategory,
        categoryLabel: categoryMap.get(p.category),
        status: p.status as ProjectStatus,
        stack: resolved.map((r) => r.key),
        resolvedStack: resolved,
        previewImage: sanitizeImageUrl(p.preview_image),
        previewImages: sanitizedPreviewImages.length > 0 ? sanitizedPreviewImages : undefined,
        previewGif: sanitizeMediaUrl(p.preview_gif),
        previewVideo: sanitizeMediaUrl(p.preview_video),
        featured: Boolean(p.featured),
        featuredOrder: p.featured_order ?? null,
        githubUrl: sanitizeLinkUrl(p.github_url),
        liveUrl: sanitizeLinkUrl(p.live_url),
        writeupUrl: sanitizeLinkUrl(p.writeup_url),
        devpostUrl: sanitizeLinkUrl(p.devpost_url),
      };
    });
  },
  ["cms-published-projects"],
  { tags: ["projects", "skills"], revalidate: 3600 },
);

export async function getPublishedProjects(): Promise<ProjectData[]> {
  return resolveWithFallback(fetchPublishedProjectsCached, fallbackProjects);
}

const fetchPublishedProjectCategoriesCached = unstable_cache(
  async (): Promise<CmsCategory[]> => {
    const supabase = getAnonClient();
    return fetchCategoryRows(supabase, "project_categories");
  },
  ["cms-published-project-categories"],
  { tags: ["projects"], revalidate: 3600 },
);

export async function getPublishedProjectCategories(): Promise<CmsCategory[]> {
  return resolveWithFallback(
    fetchPublishedProjectCategoriesCached,
    FALLBACK_PROJECT_CATEGORIES,
  );
}

const fetchPublishedSkillsAndValuesCached = unstable_cache(
  async (): Promise<{ skills: CmsSkillItem[]; securityValues: string[] }> => {
    const supabase = getAnonClient();
    const [
      { data: skillRows, error: sErr },
      { data: psRows, error: psErr },
      { data: projectRows, error: pErr },
      { data: profileRow, error: profErr },
    ] = await Promise.all([
      supabase
        .from("skills")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("key", { ascending: true }),
      supabase.from("project_skills").select("project_id, skill_key"),
      supabase
        .from("projects")
        .select("id, title")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase.from("site_profile").select("security_values").eq("id", "main").maybeSingle(),
    ]);

    if (sErr) throw sErr;
    if (psErr) throw psErr;
    if (pErr) throw pErr;
    if (profErr) throw profErr;

    const skillKeysByProject = new Map<string, Set<string>>();
    for (const ps of psRows ?? []) {
      let keys = skillKeysByProject.get(ps.project_id);
      if (!keys) {
        keys = new Set<string>();
        skillKeysByProject.set(ps.project_id, keys);
      }
      keys.add(ps.skill_key);
    }

    const projectsBySkill = new Map<string, Array<{ id: string; title: string }>>();
    for (const p of projectRows ?? []) {
      const skillKeys = skillKeysByProject.get(p.id);
      if (!skillKeys) continue;
      for (const skillKey of skillKeys) {
        const list = projectsBySkill.get(skillKey) ?? [];
        list.push({ id: p.id, title: p.title });
        projectsBySkill.set(skillKey, list);
      }
    }

    const skills: CmsSkillItem[] = (skillRows ?? []).map((s) => {
      const iconKind = s.icon_kind as SkillIconKind;
      return {
        key: s.key,
        label: s.label,
        category: typeof s.category === "string" ? s.category : undefined,
        icon_kind: iconKind,
        icon_ref: iconKind === "uploaded" ? (sanitizeMediaUrl(s.icon_ref) ?? "") : s.icon_ref,
        color: s.color,
        show_in_marquee: Boolean(s.show_in_marquee),
        relatedProjects: projectsBySkill.get(s.key) ?? [],
      };
    });

    const securityValues = Array.isArray(profileRow?.security_values)
      ? profileRow.security_values.map(String)
      : fallbackSecurityValues;

    return { skills, securityValues };
  },
  ["cms-published-skills"],
  { tags: ["skills", "projects", "profile"], revalidate: 3600 },
);

export async function getPublishedSkillsAndValues(): Promise<{
  skills: CmsSkillItem[];
  securityValues: string[];
}> {
  return resolveWithFallback(fetchPublishedSkillsAndValuesCached, {
    skills: FALLBACK_SKILLS,
    securityValues: fallbackSecurityValues,
  });
}

const fetchPublishedCertificatesCached = unstable_cache(
  async (): Promise<CertificateData[]> => {
    const supabase = getAnonClient();
    const [{ data, error }, catRows] = await Promise.all([
      supabase
        .from("certificates")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      fetchCategoryRowsWithFallback(supabase, "certificate_categories", FALLBACK_CERTIFICATE_CATEGORIES),
    ]);

    if (error) throw error;

    const categoryMap = new Map<string, string>();
    for (const c of catRows) {
      categoryMap.set(c.slug, c.label);
    }

    return (data ?? []).map((c) => ({
      id: c.id,
      title: c.title,
      issuer: c.issuer,
      category: c.category as CertificateCategory,
      categoryLabel: categoryMap.get(c.category),
      status: c.status as CertificateStatus,
      summary: c.summary,
      date: c.date_label,
      previewImage: sanitizeImageUrl(c.preview_image),
      credentialUrl: sanitizeLinkUrl(c.credential_url),
    }));
  },
  ["cms-published-certificates"],
  { tags: ["certificates"], revalidate: 3600 },
);

export async function getPublishedCertificates(): Promise<CertificateData[]> {
  return resolveWithFallback(fetchPublishedCertificatesCached, fallbackCertificates);
}

const fetchPublishedCertificateCategoriesCached = unstable_cache(
  async (): Promise<CmsCategory[]> => {
    const supabase = getAnonClient();
    return fetchCategoryRows(supabase, "certificate_categories");
  },
  ["cms-published-certificate-categories"],
  { tags: ["certificates"], revalidate: 3600 },
);

export async function getPublishedCertificateCategories(): Promise<CmsCategory[]> {
  return resolveWithFallback(
    fetchPublishedCertificateCategoriesCached,
    FALLBACK_CERTIFICATE_CATEGORIES,
  );
}

const fetchPublishedAboutDataCached = unstable_cache(
  async (): Promise<{ profile: CmsSiteProfile; sections: CmsAboutSection[] }> => {
    const supabase = getAnonClient();
    const [
      { data: profileRow, error: profErr },
      { data: sectionRows, error: secErr },
      { data: itemRows, error: itemErr },
    ] = await Promise.all([
      supabase.from("site_profile").select("*").eq("id", "main").maybeSingle(),
      supabase
        .from("about_sections")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("about_section_items")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

    if (profErr) throw profErr;
    if (secErr) throw secErr;
    if (itemErr) throw itemErr;

    const itemsBySection = new Map<string, CmsAboutSection["items"]>();
    for (const item of itemRows ?? []) {
      const list = itemsBySection.get(item.section_id) ?? [];
      list.push({
        id: item.id,
        title: item.title,
        subtitle: item.subtitle ?? null,
        period: item.period ?? null,
        highlights: Array.isArray(item.highlights) ? item.highlights.map(String) : [],
        link_url: sanitizeLinkUrl(item.link_url) ?? null,
        link_label: item.link_label ?? null,
      });
      itemsBySection.set(item.section_id, list);
    }

    const sections: CmsAboutSection[] = (sectionRows ?? []).map((s) => ({
      id: s.id,
      slug: s.slug,
      eyebrow_label: s.eyebrow_label,
      title: s.title,
      description: s.description ?? null,
      layout_type: s.layout_type as CmsAboutSection["layout_type"],
      body_markdown: s.body_markdown ?? null,
      items: itemsBySection.get(s.id) ?? [],
    }));

    return {
      profile: mapProfileRow(profileRow as Record<string, unknown> | null),
      sections,
    };
  },
  ["cms-published-about"],
  { tags: ["about", "profile"], revalidate: 3600 },
);

export async function getPublishedAboutData(): Promise<{
  profile: CmsSiteProfile;
  sections: CmsAboutSection[];
}> {
  return resolveWithFallback(fetchPublishedAboutDataCached, {
    profile: FALLBACK_SITE_PROFILE,
    sections: FALLBACK_ABOUT_SECTIONS,
  });
}

const fetchSiteProfileAndLinksCached = unstable_cache(
  async (): Promise<{ profile: CmsSiteProfile; socialLinks: CmsSocialLink[] }> => {
    const supabase = getAnonClient();
    const [{ data: profileRow, error: profErr }, { data: linkRows, error: linkErr }] =
      await Promise.all([
        supabase.from("site_profile").select("*").eq("id", "main").maybeSingle(),
        supabase
          .from("social_links")
          .select("*")
          .eq("is_published", true)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
      ]);

    if (profErr) throw profErr;
    if (linkErr) throw linkErr;

    const socialLinks: CmsSocialLink[] = [];
    for (const l of linkRows ?? []) {
      const href = sanitizeLinkUrl(l.href);
      if (!href) continue;
      const iconKind = l.icon_kind as "builtin" | "uploaded";
      socialLinks.push({
        id: l.id,
        label: l.label,
        href,
        description: l.description ?? "",
        icon_kind: iconKind,
        icon_ref: iconKind === "uploaded" ? (sanitizeMediaUrl(l.icon_ref) ?? "") : l.icon_ref,
      });
    }

    return {
      profile: mapProfileRow(profileRow as Record<string, unknown> | null),
      socialLinks,
    };
  },
  ["cms-site-profile"],
  { tags: ["profile"], revalidate: 3600 },
);

export async function getSiteProfileAndLinks(): Promise<{
  profile: CmsSiteProfile;
  socialLinks: CmsSocialLink[];
}> {
  return resolveWithFallback(fetchSiteProfileAndLinksCached, {
    profile: FALLBACK_SITE_PROFILE,
    socialLinks: FALLBACK_SOCIAL_LINKS,
  });
}
