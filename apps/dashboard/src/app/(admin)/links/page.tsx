import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { SocialLinksManager } from "@/components/links/SocialLinksManager";
import { HeroProfileForm } from "@/components/links/HeroProfileForm";

export default async function LinksPage() {
  const { supabase } = await requireOwnerClient();

  const [{ data: links }, { data: profile }] = await Promise.all([
    supabase
      .from("social_links")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase.from("site_profile").select("*").eq("id", "main").single(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          Hero, Links & Contact
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Manage your hero headline, rotating roles, portrait, stat counters, downloadable CV, social links, and contact copy.
        </p>
      </div>

      <SocialLinksManager links={links ?? []} />

      {profile && <HeroProfileForm profile={profile} />}
    </div>
  );
}
