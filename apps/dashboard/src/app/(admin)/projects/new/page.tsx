import Link from "next/link";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { NavLinkSpinner } from "@/components/shared/Spinner";

export default async function NewProjectPage() {
  const { supabase } = await requireOwnerClient();

  const [{ data: skills }, { data: projects }, { data: categories }] = await Promise.all([
    supabase
      .from("skills")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("key", { ascending: true }),
    supabase.from("projects").select("sort_order"),
    supabase
      .from("project_categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("slug", { ascending: true }),
  ]);

  const maxSort =
    projects && projects.length > 0
      ? Math.max(...projects.map((p) => p.sort_order)) + 1
      : 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          New Project
        </h1>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <span>← Back to Projects</span>
          <NavLinkSpinner size="xs" />
        </Link>
      </div>

      <ProjectForm
        mode="create"
        allSkills={skills ?? []}
        categories={categories ?? []}
        defaultSortOrder={maxSort}
      />
    </div>
  );
}
