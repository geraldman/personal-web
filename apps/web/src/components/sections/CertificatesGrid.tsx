"use client";

import { m } from "motion/react";
import { useMemo, useState } from "react";
import { CertificateCard } from "@/components/ui/CertificateCard";
import { CertificateDetailsOverlay } from "@/components/ui/CertificateDetailsOverlay";
import { useOverlayHistory } from "@/hooks/useOverlayHistory";
import { buildCategoryFilterPills } from "@/lib/category-utils";
import { APPLE_SPRING } from "@/lib/motion";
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
          <m.div layoutScroll className="rail-scroll mb-8 overflow-x-auto pb-1 sm:pb-0">
            <div
              role="group"
              aria-label="Filter certificates by category"
              className="inline-flex min-w-max items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-1"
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
                      "relative inline-flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium transition-colors duration-150",
                      active
                        ? "text-[var(--color-text-primary)]"
                        : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]",
                    )}
                  >
                    {active ? (
                      <m.span
                        layoutId="certificates-category-pill"
                        transition={APPLE_SPRING}
                        aria-hidden="true"
                        className="apple-specular-top absolute inset-0 rounded-full border border-[var(--color-border-hover)] bg-[var(--color-surface-elevated)]"
                      />
                    ) : null}
                    <span className="relative z-10 whitespace-nowrap">{label}</span>
                  </button>
                );
              })}
            </div>
          </m.div>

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
            <div className="apple-surface rounded-3xl px-6 py-12 text-center">
              <p className="text-sm text-[var(--color-text-secondary)]">
                No certificates in this category yet.
              </p>
              {activeFilter !== "all" ? (
                <button
                  type="button"
                  onClick={() => setActiveFilter("all")}
                  className="mt-4 inline-flex min-h-[44px] items-center rounded-full border border-[var(--color-border-hover)] bg-white/[0.04] px-5 text-sm font-medium text-[var(--color-text-primary)] transition-[background-color,border-color] duration-150 hover:bg-white/[0.08]"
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
