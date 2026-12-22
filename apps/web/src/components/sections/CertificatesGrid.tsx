"use client";

import { useMemo, useState } from "react";
import { CertificateCard } from "@/components/ui/CertificateCard";
import { CertificateDetailsOverlay } from "@/components/ui/CertificateDetailsOverlay";
import { useOverlayHistory } from "@/hooks/useOverlayHistory";
import { buildCategoryFilterPills } from "@/lib/category-utils";
import { cn } from "@/lib/utils";
import { CertificateCategory, CertificateData, CmsCategory } from "@/types";

type FilterValue = "all" | CertificateCategory;

const FALLBACK_CERT_CATEGORY_LABELS: Record<string, string> = {
  web: "Web Development",
  security: "Security",
  community: "Community and Leadership",
};

export function CertificatesGrid({
  certificates,
  categories,
}: {
  certificates: CertificateData[];
  categories?: CmsCategory[];
}) {
  const [activeFilter, setActiveFilter] = useState<FilterValue>("all");
  const [activeCertificate, setActiveCertificate] = useState<CertificateData | null>(null);

  const { handleCloseOverlay } = useOverlayHistory({
    activeItem: activeCertificate,
    setActiveItem: setActiveCertificate,
    paramName: "certificate",
  });

  const categoryFilters = useMemo(
    () =>
      buildCategoryFilterPills(
        certificates,
        categories,
        FALLBACK_CERT_CATEGORY_LABELS,
      ),
    [certificates, categories],
  );

  const filteredCertificates = useMemo(() => {
    if (activeFilter === "all") {
      return certificates;
    }

    return certificates.filter((item) => item.category === activeFilter);
  }, [activeFilter, certificates]);

  return (
    <>
      <section className="px-5 pb-16 sm:px-8 lg:pb-20">
        <div className="container-width">
          <div className="rail-scroll mb-6 overflow-x-auto pb-1 sm:pb-0">
            <div
              role="group"
              aria-label="Filter certificates by category"
              className="flex min-w-max items-center gap-2"
            >
              {categoryFilters.map(({ slug, label }) => {
                const active = activeFilter === slug;

                return (
                  <button
                    key={slug}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveFilter(slug)}
                    className={cn(
                      "inline-flex min-h-[44px] items-center rounded-lg border px-3.5 text-sm font-medium transition-[border-color,background-color,color] duration-150",
                      active
                        ? "border-[var(--color-accent-border)] bg-[var(--color-accent-dim)] text-[var(--color-accent)]"
                        : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)]",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredCertificates.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {filteredCertificates.map((slot) => (
                <CertificateCard
                  key={slot.id}
                  certificate={slot}
                  onOpenDetails={setActiveCertificate}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-10 text-center">
              <p className="text-sm text-[var(--color-text-secondary)]">
                No certificates in this category yet.
              </p>
              {activeFilter !== "all" ? (
                <button
                  type="button"
                  onClick={() => setActiveFilter("all")}
                  className="mt-4 inline-flex min-h-[44px] items-center rounded-lg border border-[var(--color-border)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-colors duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)]"
                >
                  Show all
                </button>
              ) : null}
            </div>
          )}
        </div>
      </section>

      <CertificateDetailsOverlay
        certificate={activeCertificate}
        onClose={handleCloseOverlay}
      />
    </>
  );
}
