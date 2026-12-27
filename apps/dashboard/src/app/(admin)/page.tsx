import Link from "next/link";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { buildCategoryLabelMap, getCategoryLabel } from "@/lib/categories";
import { StatTile } from "@/components/shared/StatTile";
import { NavLinkSpinner } from "@/components/shared/Spinner";
import { SyncSiteButton } from "@/components/layout/SyncSiteButton";

export default async function OverviewPage() {
  const { supabase } = await requireOwnerClient();

  const [
    { data: projects },
    { data: projectCategories },
    { data: skills },
    { data: certificates },
    { data: sections },
    { data: links },
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("id, title, category, status, featured, featured_order, is_published")
      .order("sort_order", { ascending: true }),
    supabase.from("project_categories").select("slug, label"),
    supabase.from("skills").select("key, label, is_published"),
    supabase.from("certificates").select("id, title, is_published"),
    supabase.from("about_sections").select("id, title, layout_type, is_published"),
    supabase.from("social_links").select("id, label, is_published"),
  ]);

  const projectList = projects ?? [];
  const categoryLabels = buildCategoryLabelMap(projectCategories ?? []);
  const skillList = skills ?? [];
  const certList = certificates ?? [];
  const sectionList = sections ?? [];
  const linkList = links ?? [];

  const countLiveDraft = <T extends { is_published: boolean }>(rows: T[]) => ({
    live: rows.filter((r) => r.is_published).length,
    draft: rows.filter((r) => !r.is_published).length,
  });

  const projCounts = countLiveDraft(projectList);
  const skillCounts = countLiveDraft(skillList);
  const certCounts = countLiveDraft(certList);
  const sectionCounts = countLiveDraft(sectionList);
  const linkCounts = countLiveDraft(linkList);

  const featured = projectList
    .filter((p) => p.featured && p.is_published)
    .sort((a, b) => (a.featured_order ?? 99) - (b.featured_order ?? 99));

  const drafts: Array<{ kind: string; title: string; href: string }> = [
    ...projectList
      .filter((p) => !p.is_published)
      .map((p) => ({ kind: "Project", title: p.title, href: `/projects/${p.id}` })),
    ...skillList
      .filter((s) => !s.is_published)
      .map((s) => ({ kind: "Skill", title: s.label, href: "/skills" })),
    ...certList
      .filter((c) => !c.is_published)
      .map((c) => ({ kind: "Certificate", title: c.title, href: `/certificates/${c.id}` })),
    ...sectionList
      .filter((s) => !s.is_published)
      .map((s) => ({ kind: "About Section", title: s.title, href: `/about/sections/${s.id}` })),
    ...linkList
      .filter((l) => !l.is_published)
      .map((l) => ({ kind: "Social Link", title: l.label, href: "/links" })),
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Overview
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Portfolio CMS health, Selected Builds, and unpublished drafts for geraldmanurung.site.
          </p>
        </div>

        <SyncSiteButton />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatTile
          label="Projects"
          value={`${projCounts.live} live`}
          hint={`${projCounts.draft} draft`}
        />
        <StatTile
          label="Skills & Logos"
          value={`${skillCounts.live} live`}
          hint={`${skillCounts.draft} draft`}
        />
        <StatTile
          label="Certificates"
          value={`${certCounts.live} live`}
          hint={`${certCounts.draft} draft`}
        />
        <StatTile
          label="About Sections"
          value={`${sectionCounts.live} live`}
          hint={`${sectionCounts.draft} draft`}
        />
        <StatTile
          label="Social Links"
          value={`${linkCounts.live} live`}
          hint={`${linkCounts.draft} draft`}
        />
      </div>

      <section className="space-y-3 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            Selected Builds (Homepage Top 6)
          </h2>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <span>Manage →</span>
            <NavLinkSpinner size="xs" />
          </Link>
        </div>

        {featured.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            No featured projects configured yet.
          </p>
        ) : (
          <div className="space-y-2">
            {featured.map((p) => (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="flex items-center justify-between rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-sm hover:border-[var(--color-border-hover)]"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-[var(--color-text-muted)]">
                    #{p.featured_order}
                  </span>
                  <span className="font-medium text-[var(--color-text-primary)]">
                    {p.title}
                  </span>
                </div>
                <span className="inline-flex items-center gap-2 font-mono text-xs text-[var(--color-text-secondary)]">
                  <span>
                    {getCategoryLabel(categoryLabels, p.category)} · {p.status}
                  </span>
                  <NavLinkSpinner size="xs" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
        <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
          Unpublished Drafts ({drafts.length})
        </h2>

        {drafts.length === 0 ? (
          <p className="text-sm text-[var(--color-text-secondary)]">
            All caught up — everything in the CMS is published.
          </p>
        ) : (
          <div className="space-y-2">
            {drafts.map((item, idx) => (
              <Link
                key={`${item.href}-${idx}`}
                href={item.href}
                className="flex items-center justify-between rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-sm hover:border-[var(--color-border-hover)]"
              >
                <span className="text-[var(--color-text-primary)]">{item.title}</span>
                <span className="inline-flex items-center gap-2 font-mono text-xs text-[var(--color-warning)]">
                  <span>{item.kind} · Draft</span>
                  <NavLinkSpinner size="xs" className="text-[var(--color-text-secondary)]" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
