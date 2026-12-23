import type { Tables } from "@db/database.types";

export type SiteProfileRow = Tables<"site_profile">;
export type SocialLinkRow = Tables<"social_links">;
export type SkillRow = Tables<"skills">;
export type ProjectRow = Tables<"projects">;
export type ProjectCategoryRow = Tables<"project_categories">;
export type ProjectSkillRow = Tables<"project_skills">;
export type CertificateRow = Tables<"certificates">;
export type CertificateCategoryRow = Tables<"certificate_categories">;
export type AboutSectionRow = Tables<"about_sections">;
export type AboutSectionItemRow = Tables<"about_section_items">;

export type CategoryScope = "project" | "certificate";
export type CategoryRow = ProjectCategoryRow | CertificateCategoryRow;

export type StaticStats = {
  projects_label: string;
  years_count: number;
  uptime_label: string;
};

export type ProjectCategory = string;
export type ProjectStatus = "live" | "in-progress" | "archived";
export type SkillIconKind = "builtin" | "uploaded" | "badge";
export type SkillCategorySlug =
  | "languages"
  | "web-frameworks"
  | "data-streaming"
  | "infrastructure"
  | "security"
  | "other";
export type FeaturedSlotOrder = 1 | 2 | 3 | 4 | 5 | 6;
export type FeaturedSlots = [
  string | null,
  string | null,
  string | null,
  string | null,
  string | null,
  string | null,
];
export type SocialIconKind = "builtin" | "uploaded";
export type CertificateCategory = string;
export type CertificateStatus = "completed" | "in-progress" | "planned";
export type AboutLayoutType = "timeline" | "cards" | "markdown";

export type ActionResult<T = undefined> = T extends undefined
  ? { ok: true; revalidateWarning?: string } | { ok: false; error: string }
  : { ok: true; data: T; revalidateWarning?: string } | { ok: false; error: string };
