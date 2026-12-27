import Link from "next/link";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { CategoriesManager } from "@/components/shared/CategoriesManager";
import { CertificatesTable } from "@/components/certificates/CertificatesTable";
import { NavLinkSpinner } from "@/components/shared/Spinner";

export default async function CertificatesPage() {
  const { supabase } = await requireOwnerClient();

  const [{ data: certificates }, { data: categories }] = await Promise.all([
    supabase
      .from("certificates")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("certificate_categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("slug", { ascending: true }),
  ]);

  const certificateList = certificates ?? [];
  const categoryList = categories ?? [];

  const usageCounts: Record<string, number> = {};
  for (const cert of certificateList) {
    usageCounts[cert.category] = Object.hasOwn(usageCounts, cert.category)
      ? usageCounts[cert.category] + 1
      : 1;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Certificates
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Manage verified credentials and preview images for the Achievements section.
          </p>
        </div>

        <Link
          href="/certificates/new"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface)] px-4 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]"
        >
          <span>+ New Certificate</span>
          <NavLinkSpinner size="xs" />
        </Link>
      </div>

      <CategoriesManager
        scope="certificate"
        categories={categoryList}
        usageCounts={usageCounts}
      />

      <CertificatesTable certificates={certificateList} categories={categoryList} />
    </div>
  );
}
