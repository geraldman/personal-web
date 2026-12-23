export type ProjectCategory = string;

export interface CmsCategory {
  slug: string;
  label: string;
  sort_order: number;
}

export type ProjectStatus = "live" | "in-progress" | "archived";

export type SkillIconKind = "builtin" | "uploaded" | "badge";

export interface CmsSkillMeta {
  key: string;
  label: string;
  icon_kind: SkillIconKind;
  icon_ref: string;
  color: string;
}

export interface ProjectData {
  id: string;
  title: string;
  description: string;
  category: ProjectCategory;
  categoryLabel?: string;
  status: ProjectStatus;
  stack: string[];
  resolvedStack?: CmsSkillMeta[];
  previewImage?: string;
  previewImages?: string[];
  previewGif?: string;
  previewVideo?: string;
  featured?: boolean;
  featuredOrder?: number | null;
  githubUrl?: string;
  liveUrl?: string;
  writeupUrl?: string;
  devpostUrl?: string;
}

export type CertificateCategory = string;

export type CertificateStatus = "completed" | "in-progress" | "planned";

export interface CertificateData {
  id: string;
  title: string;
  issuer: string;
  category: CertificateCategory;
  categoryLabel?: string;
  status: CertificateStatus;
  summary: string;
  date: string;
  previewImage?: string;
  credentialUrl?: string;
  badgeUrl?: string;
}

export type BlogCategory = "security" | "ctf" | "template";

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  category: BlogCategory;
  readTime: string;
  tags?: string[];
  toc?: Array<{ id: string; label: string }>;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface SocialLink {
  label: string;
  href: string;
}

export interface CmsSocialLink extends SocialLink {
  id: string;
  description: string;
  icon_kind: "builtin" | "uploaded";
  icon_ref: string;
}

export type StatTickerIcon = "projects" | "years" | "commits" | "certificates";

export interface StatTickerItem {
  id: string;
  value: string;
  description: string;
  icon: StatTickerIcon;
}

export interface TimelineItem {
  id: string;
  title: string;
  org: string;
  period: string;
  highlights: string[];
  linkUrl?: string;
  linkLabel?: string;
}

export interface CmsSkillItem extends CmsSkillMeta {
  category?: string;
  show_in_marquee: boolean;
  relatedProjects: Array<{ id: string; title: string }>;
}

export interface CmsAboutSectionItem {
  id: string;
  title: string;
  subtitle: string | null;
  period: string | null;
  highlights: string[];
  link_url: string | null;
  link_label: string | null;
}

export interface CmsAboutSection {
  id: string;
  slug: string;
  eyebrow_label: string;
  title: string;
  description: string | null;
  layout_type: "timeline" | "cards" | "markdown";
  body_markdown: string | null;
  items: CmsAboutSectionItem[];
}

export interface CmsStaticStats {
  projects_label: string;
  years_count: number;
  uptime_label: string;
}

export interface CmsSiteProfile {
  owner_name: string;
  hero_headline: string;
  hero_roles?: string[];
  hero_subtitle: string;
  hero_bio: string;
  hero_status_messages: string[];
  cv_url: string;
  home_about_title: string;
  home_about_paragraphs: string[];
  detailed_about_title: string;
  detailed_about_paragraphs: string[];
  portrait_url: string;
  static_stats: CmsStaticStats;
  security_values: string[];
  contact_availability_text: string;
  contact_focus_text: string;
}
