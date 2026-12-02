import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { SkillsManager } from "@/components/skills/SkillsManager";
import { SecurityValuesEditor } from "@/components/skills/SecurityValuesEditor";

export default async function SkillsPage() {
  const { supabase } = await requireOwnerClient();

  const [{ data: skills }, { data: projectSkills }, { data: profile }] = await Promise.all([
    supabase
      .from("skills")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("key", { ascending: true }),
    supabase.from("project_skills").select("skill_key"),
    supabase.from("site_profile").select("security_values").eq("id", "main").maybeSingle(),
  ]);

  const projectCounts: Record<string, number> = {};
  for (const row of projectSkills ?? []) {
    projectCounts[row.skill_key] = (projectCounts[row.skill_key] ?? 0) + 1;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          The Architecture — Skills & Logos
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Upload WebP/SVG tech logos or configure built-in icons without code deploys.
        </p>
      </div>

      <SkillsManager skills={skills ?? []} projectCounts={projectCounts} />

      <SecurityValuesEditor initialValues={profile?.security_values ?? []} />
    </div>
  );
}
