import { PageHeader } from "@/components/shared/PageHeader";
import { CertificatesGrid } from "@/components/sections/CertificatesGrid";
import { getPublishedCertificateCategories, getPublishedCertificates } from "@/lib/cms";

export default async function CertificatesPage() {
  const [certificates, categories] = await Promise.all([
    getPublishedCertificates(),
    getPublishedCertificateCategories(),
  ]);

  return (
    <>
      <PageHeader
        label="certificates"
        title="Certificates"
        description="Verifiable credentials across web development, security, and community leadership, filterable by category."
      />
      <CertificatesGrid certificates={certificates} categories={categories} />
    </>
  );
}
