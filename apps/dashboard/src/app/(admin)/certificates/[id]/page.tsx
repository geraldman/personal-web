import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { CertificateForm } from "@/components/certificates/CertificateForm";
import { NavLinkSpinner } from "@/components/shared/Spinner";

export default async function EditCertificatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireOwnerClient();

  const [{ data: certificate }, { data: categories }] = await Promise.all([
    supabase
      .from("certificates")
      .select("*")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("certificate_categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("slug", { ascending: true }),
  ]);

  if (!certificate) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
            {certificate.title}
          </h1>
          <p className="font-mono text-xs text-[var(--color-text-muted)]">
            /{certificate.id}
          </p>
        </div>
        <Link
          href="/certificates"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <span>← Back to Certificates</span>
          <NavLinkSpinner size="xs" />
        </Link>
      </div>

      <CertificateForm
        mode="edit"
        initialCertificate={certificate}
        categories={categories ?? []}
      />
    </div>
  );
}
