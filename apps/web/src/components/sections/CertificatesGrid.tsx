"use client";

import { CertificateCard } from "@/components/ui/CertificateCard";
import { CertificateDetailsOverlay } from "@/components/ui/CertificateDetailsOverlay";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { buildCategoryFilterPills } from "@/lib/category-utils";
import { CertificateCategory, CertificateData, CmsCategory } from "@/types";
import { useOverlayHistory } from "@/hooks/useOverlayHistory";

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
      <section className="section-padding pt-0">
        <div className="container-width">
          <div className="mb-6 overflow-x-auto">
            <div className="flex min-w-max gap-2">
              {categoryFilters.map(({ slug, label }) => {
                const active = activeFilter === slug;

                return (
                  <button
                    key={slug}
                    type="button"
                    className="relative min-h-[44px] rounded-full border border-[var(--color-border)] px-4 font-mono text-xs uppercase tracking-[0.14em] text-[var(--color-text-secondary)]"
                    onClick={() => setActiveFilter(slug)}
                  >
                    {active ? (
                      <motion.span
                        layoutId="certificate-filter-pill"
                        className="absolute inset-0 -z-10 rounded-full border border-[var(--color-border-hover)] bg-[var(--color-accent-dim)]"
                        transition={{ duration: 0.2 }}
                      />
                    ) : null}
                    <span className={active ? "text-[var(--color-accent)]" : undefined}>
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6"
              key={activeFilter}
            >
              {filteredCertificates.map((slot) => (
                <CertificateCard
                  key={slot.id}
                  certificate={slot}
                  onOpenDetails={setActiveCertificate}
                />
              ))}
            </motion.div>
          </AnimatePresence>

          {filteredCertificates.length === 0 ? (
            <p className="mt-8 text-center font-mono text-xs uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
              {"// no certificates in this category yet"}
            </p>
          ) : null}
        </div>
      </section>

      <CertificateDetailsOverlay
        certificate={activeCertificate}
        onClose={handleCloseOverlay}
      />
    </>
  );
}
