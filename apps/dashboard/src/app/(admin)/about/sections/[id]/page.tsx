import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { AboutSectionEditor } from "@/components/about/AboutSectionEditor";
import { AboutSectionItemsEditor } from "@/components/about/AboutSectionItemsEditor";
import { NavLinkSpinner } from "@/components/shared/Spinner";

export default async function AboutSectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireOwnerClient();

  const [{ data: section }, { data: items }] = await Promise.all([
    supabase.from("about_sections").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("about_section_items")
      .select("*")
      .eq("section_id", id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  if (!section) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
            {section.title}
          </h1>
          <p className="font-mono text-xs text-[var(--color-text-muted)]">
            /{section.slug} · {section.layout_type}
          </p>
        </div>

        <Link
          href="/about"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <span>← Back to About</span>
          <NavLinkSpinner size="xs" />
        </Link>
      </div>

      <AboutSectionEditor section={section} />

      {section.layout_type !== "markdown" && (
        <AboutSectionItemsEditor sectionId={section.id} items={items ?? []} />
      )}
    </div>
  );
}
