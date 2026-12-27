import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { NavLinkSpinner } from "@/components/shared/Spinner";

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireOwnerClient();

  const [{ data: project }, { data: projectSkills }, { data: skills }, { data: categories }] =
    await Promise.all([
      supabase.from("projects").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("project_skills")
        .select("skill_key, sort_order")
        .eq("project_id", id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("skills")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("key", { ascending: true }),
      supabase
        .from("project_categories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("slug", { ascending: true }),
    ]);

  if (!project) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
            {project.title}
          </h1>
          <p className="font-mono text-xs text-[var(--color-text-muted)]">
            /{project.id}
          </p>
        </div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <span>← Back to Projects</span>
          <NavLinkSpinner size="xs" />
        </Link>
      </div>

      <ProjectForm
        mode="edit"
        initialProject={project}
        initialSkillKeys={(projectSkills ?? []).map((ps) => ps.skill_key)}
        allSkills={skills ?? []}
        categories={categories ?? []}
      />
    </div>
  );
}
