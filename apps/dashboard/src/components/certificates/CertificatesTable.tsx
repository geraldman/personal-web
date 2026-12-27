"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CategoryRow, CertificateRow } from "@/lib/cms-types";
import { buildCategoryLabelMap, getCategoryLabel } from "@/lib/categories";
import {
  deleteCertificate,
  reorderCertificate,
  toggleCertificatePublished,
} from "@/lib/actions/certificates";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Select } from "@/components/shared/Select";
import { NavLinkSpinner, Spinner } from "@/components/shared/Spinner";

export function CertificatesTable({
  certificates,
  categories,
}: {
  certificates: CertificateRow[];
  categories: CategoryRow[];
}) {
  const router = useRouter();
  const [category, setCategory] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [busyAction, setBusyAction] = useState<{ id: string; kind: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const categoryLabels = buildCategoryLabelMap(categories);
  const activeCategory =
    category === "all" || categories.some((cat) => cat.slug === category)
      ? category
      : "all";

  const filtered = certificates.filter((c) => {
    if (activeCategory !== "all" && c.category !== activeCategory) return false;
    if (status !== "all" && c.status !== status) return false;
    return true;
  });

  async function runAction(
    id: string,
    kind: string,
    fn: () => Promise<{ ok: boolean; error?: string; revalidateWarning?: string }>,
  ) {
    setBusyAction({ id, kind });
    setError(null);
    try {
      const res = await fn();
      if (!res.ok) {
        setError(res.error ?? "Action failed.");
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-4">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`min-h-[38px] rounded-md border px-3 text-xs ${
              activeCategory === "all"
                ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                : "border-[var(--color-border)] text-[var(--color-text-muted)]"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setCategory(cat.slug)}
              className={`min-h-[38px] rounded-md border px-3 text-xs ${
                activeCategory === cat.slug
                  ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                  : "border-[var(--color-border)] text-[var(--color-text-muted)]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <Select
          size="sm"
          surface="surface"
          ariaLabel="Filter by status"
          className="w-40"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All Statuses" },
            { value: "completed", label: "completed" },
            { value: "in-progress", label: "in-progress" },
            { value: "planned", label: "planned" },
          ]}
        />
      </div>

      {error && (
        <div className="rounded-md border border-[var(--color-danger)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-danger)]">
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching certificates"
          description="Add a certificate or adjust filters."
          actionHref="/certificates/new"
          actionLabel="+ New Certificate"
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-[var(--color-border)] bg-[var(--color-surface)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] font-mono text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
                <th className="p-3">Order</th>
                <th className="p-3">Title</th>
                <th className="p-3">Issuer</th>
                <th className="p-3">Category</th>
                <th className="p-3">Status</th>
                <th className="p-3">Date</th>
                <th className="p-3">State</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((cert, idx) => {
                const busy = busyAction?.id === cert.id;
                const actionKind = busy ? busyAction.kind : null;
                const reorderDisabled = busy || activeCategory !== "all" || status !== "all";
                return (
                  <tr
                    key={cert.id}
                    className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-hover)]"
                  >
                    <td className="p-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={reorderDisabled || idx === 0}
                          onClick={() => runAction(cert.id, "up", () => reorderCertificate(cert.id, "up"))}
                          className="inline-flex items-center justify-center rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                        >
                          {actionKind === "up" ? <Spinner size="xs" /> : "↑"}
                        </button>
                        <button
                          type="button"
                          disabled={reorderDisabled || idx === filtered.length - 1}
                          onClick={() => runAction(cert.id, "down", () => reorderCertificate(cert.id, "down"))}
                          className="inline-flex items-center justify-center rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                        >
                          {actionKind === "down" ? <Spinner size="xs" /> : "↓"}
                        </button>
                      </div>
                    </td>
                    <td className="p-3">
                      <Link
                        href={`/certificates/${cert.id}`}
                        className="inline-flex items-center gap-1.5 font-medium text-[var(--color-text-primary)] hover:underline"
                      >
                        <span>{cert.title}</span>
                        <NavLinkSpinner size="xs" />
                      </Link>
                      <p className="font-mono text-xs text-[var(--color-text-muted)]">
                        /{cert.id}
                      </p>
                    </td>
                    <td className="p-3 text-xs text-[var(--color-text-secondary)]">{cert.issuer}</td>
                    <td className="p-3 text-xs text-[var(--color-text-secondary)]">
                      {getCategoryLabel(categoryLabels, cert.category)}
                    </td>
                    <td className="p-3 font-mono text-xs text-[var(--color-text-secondary)]">
                      {cert.status}
                    </td>
                    <td className="p-3 font-mono text-xs text-[var(--color-text-secondary)]">
                      {cert.date_label}
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(cert.id, "toggle", () =>
                            toggleCertificatePublished(cert.id, !cert.is_published),
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs disabled:opacity-50 ${
                          cert.is_published
                            ? "border-[var(--color-success)] text-[var(--color-success)]"
                            : "border-[var(--color-warning)] text-[var(--color-warning)]"
                        }`}
                      >
                        {actionKind === "toggle" && <Spinner size="xs" />}
                        <span>{cert.is_published ? "Published" : "Draft"}</span>
                      </button>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/certificates/${cert.id}`}
                          className="inline-flex items-center gap-1.5 rounded border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)]"
                        >
                          <span>Edit</span>
                          <NavLinkSpinner size="xs" />
                        </Link>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (window.confirm(`Delete certificate "${cert.title}"?`)) {
                              void runAction(cert.id, "delete", () => deleteCertificate(cert.id));
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-danger)] hover:border-[var(--color-danger)] disabled:opacity-50"
                        >
                          {actionKind === "delete" && <Spinner size="xs" />}
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
