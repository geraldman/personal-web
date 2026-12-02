import Link from "next/link";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { FeaturedPanel } from "@/components/projects/FeaturedPanel";
import { ProjectsTable } from "@/components/projects/ProjectsTable";

export default async function ProjectsPage() {
  const { supabase } = await requireOwnerClient();

  const { data: projects } = await supabase
    .from("projects")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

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
          className="flex min-h-[42px] items-center rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface)] px-4 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]"
        >
          + New Project
        </Link>
      </div>

      <FeaturedPanel projects={projects ?? []} />

      <ProjectsTable projects={projects ?? []} />
    </div>
  );
}
