"use client";

import { useState } from "react";
import { EditorialRail } from "@/components/shared/EditorialRail";
import { CertificateCard } from "@/components/ui/CertificateCard";
import { CertificateDetailsOverlay } from "@/components/ui/CertificateDetailsOverlay";
import { certificates as fallbackCertificates } from "@/data/certificates";
import { useOverlayHistory } from "@/hooks/useOverlayHistory";
import { CertificateData } from "@/types";

export function CertificatesSection({
  certificates = fallbackCertificates,
}: {
  certificates?: CertificateData[];
}) {
  const railCertificates = certificates.slice(0, 8);
  const [activeCertificate, setActiveCertificate] = useState<CertificateData | null>(null);

  const { handleCloseOverlay } = useOverlayHistory({
    activeItem: activeCertificate,
    setActiveItem: setActiveCertificate,
    paramName: "certificate",
  });

  return (
    <>
      <EditorialRail
        id="certificates"
        title="Selected"
        accentWord="certifications"
        description="Verified credentials across engineering, cloud, and cybersecurity tracks."
        viewAllHref="/certificates"
        viewAllLabel="All certificates"
      >
        {railCertificates.map((slot) => (
          <div
            key={slot.id}
            className={
              railCertificates.length <= 2
                ? "w-[84%] shrink-0 snap-start sm:w-[48%] lg:min-w-0 lg:flex-1"
                : "w-[84%] shrink-0 snap-start sm:w-[54%] lg:w-[41%]"
            }
          >
            <CertificateCard
              certificate={slot}
              onOpenDetails={setActiveCertificate}
            />
          </div>
        ))}
      </EditorialRail>

      <CertificateDetailsOverlay
        certificate={activeCertificate}
        onClose={handleCloseOverlay}
      />
    </>
  );
}
