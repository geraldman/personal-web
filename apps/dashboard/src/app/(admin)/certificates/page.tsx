import Link from "next/link";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { CertificatesTable } from "@/components/certificates/CertificatesTable";

export default async function CertificatesPage() {
  const { supabase } = await requireOwnerClient();

  const { data: certificates } = await supabase
    .from("certificates")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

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
          className="flex min-h-[42px] items-center rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface)] px-4 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]"
        >
          + New Certificate
        </Link>
      </div>

      <CertificatesTable certificates={certificates ?? []} />
    </div>
  );
}
