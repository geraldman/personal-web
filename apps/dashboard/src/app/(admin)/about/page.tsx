import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { AboutProfileForm } from "@/components/about/AboutProfileForm";
import { AboutSectionsList } from "@/components/about/AboutSectionsList";

export default async function AboutPage() {
  const { supabase } = await requireOwnerClient();

  const [{ data: profile }, { data: sections }, { data: items }] = await Promise.all([
    supabase.from("site_profile").select("*").eq("id", "main").single(),
    supabase
      .from("about_sections")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase.from("about_section_items").select("section_id"),
  ]);

  const itemCounts: Record<string, number> = {};
  for (const row of items ?? []) {
    itemCounts[row.section_id] = (itemCounts[row.section_id] ?? 0) + 1;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          About Page
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Edit your bio copy, portrait, static stat counters, and custom /about sections.
        </p>
      </div>

      {profile && <AboutProfileForm profile={profile} />}

      <AboutSectionsList sections={sections ?? []} itemCounts={itemCounts} />
    </div>
  );
}
