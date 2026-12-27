import Link from "next/link";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { CertificateForm } from "@/components/certificates/CertificateForm";
import { NavLinkSpinner } from "@/components/shared/Spinner";

export default async function NewCertificatePage() {
  const { supabase } = await requireOwnerClient();
  const [{ data: rows }, { data: categories }] = await Promise.all([
    supabase.from("certificates").select("sort_order"),
    supabase
      .from("certificate_categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("slug", { ascending: true }),
  ]);

  const maxSort =
    rows && rows.length > 0 ? Math.max(...rows.map((r) => r.sort_order)) + 1 : 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          New Certificate
        </h1>
        <Link
          href="/certificates"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <span>← Back to Certificates</span>
          <NavLinkSpinner size="xs" />
        </Link>
      </div>

      <CertificateForm
        mode="create"
        categories={categories ?? []}
        defaultSortOrder={maxSort}
      />
    </div>
  );
}
