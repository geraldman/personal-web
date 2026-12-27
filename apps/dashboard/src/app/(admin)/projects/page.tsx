import Link from "next/link";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { CategoriesManager } from "@/components/shared/CategoriesManager";
import { FeaturedPanel } from "@/components/projects/FeaturedPanel";
import { ProjectsTable } from "@/components/projects/ProjectsTable";
import { NavLinkSpinner } from "@/components/shared/Spinner";

export default async function ProjectsPage() {
  const { supabase } = await requireOwnerClient();

  const [{ data: projects }, { data: categories }] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("project_categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("slug", { ascending: true }),
  ]);

  const projectList = projects ?? [];
  const categoryList = categories ?? [];

  const usageCounts: Record<string, number> = {};
  for (const project of projectList) {
    usageCounts[project.category] = Object.hasOwn(usageCounts, project.category)
      ? usageCounts[project.category] + 1
      : 1;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Projects
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Manage builds, media galleries, tech stacks, and homepage Selected Builds.
          </p>
        </div>

        <Link
          href="/projects/new"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface)] px-4 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]"
        >
          <span>+ New Project</span>
          <NavLinkSpinner size="xs" />
        </Link>
      </div>

      <FeaturedPanel projects={projectList} categories={categoryList} />

      <CategoriesManager
        scope="project"
        categories={categoryList}
        usageCounts={usageCounts}
      />

      <ProjectsTable projects={projectList} categories={categoryList} />
    </div>
  );
}
