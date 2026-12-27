"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BUILTIN_SOCIAL_ICONS,
  BUILTIN_SOCIAL_ICON_NAMES,
} from "@/lib/builtin-icons";
import type { SocialIconKind, SocialLinkRow } from "@/lib/cms-types";
import {
  deleteSocialLink,
  reorderSocialLink,
  toggleSocialLinkPublished,
  upsertSocialLink,
} from "@/lib/actions/links";
import { MediaUploader } from "@/components/shared/MediaUploader";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Select } from "@/components/shared/Select";
import { Spinner } from "@/components/shared/Spinner";

const INPUT_CLASS =
  "min-h-[40px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]";

export function SocialLinksManager({ links }: { links: SocialLinkRow[] }) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<SocialLinkRow | null>(null);

  const [label, setLabel] = useState("");
  const [href, setHref] = useState("");
  const [description, setDescription] = useState("");
  const [iconKind, setIconKind] = useState<SocialIconKind>("builtin");
  const [iconRef, setIconRef] = useState("github");
  const [sortOrder, setSortOrder] = useState(1);
  const [isPublished, setIsPublished] = useState(true);

  const [busyAction, setBusyAction] = useState<{ id: string; kind: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  function openNew() {
    setEditing(null);
    setLabel("");
    setHref("");
    setDescription("");
    setIconKind("builtin");
    setIconRef("github");
    setSortOrder(links.length > 0 ? Math.max(...links.map((l) => l.sort_order)) + 1 : 1);
    setIsPublished(true);
    setShowForm(true);
  }

  function openEdit(link: SocialLinkRow) {
    setEditing(link);
    setLabel(link.label);
    setHref(link.href);
    setDescription(link.description);
    setIconKind(link.icon_kind as SocialIconKind);
    setIconRef(link.icon_ref);
    setSortOrder(link.sort_order);
    setIsPublished(link.is_published);
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusyAction({ id: "form", kind: "save" });
    setError(null);
    try {
      const res = await upsertSocialLink({
        id: editing?.id,
        label,
        href,
        description,
        icon_kind: iconKind,
        icon_ref: iconRef,
        sort_order: sortOrder,
        is_published: isPublished,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setShowForm(false);
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  }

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
    <section className="space-y-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Social & Personal Links ({links.length})
          </h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            Powers Contact aside, Footer, and JSON-LD sameAs metadata.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="min-h-[40px] rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)]"
        >
          + Add Link
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="space-y-3 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Label
              </label>
              <input
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. GitHub"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                URL / mailto
              </label>
              <input
                type="text"
                required
                value={href}
                onChange={(e) => setHref(e.target.value)}
                placeholder="https://..."
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Shown in Contact aside"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Sort Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Icon Kind
              </label>
              <Select
                surface="bg"
                ariaLabel="Icon kind"
                value={iconKind}
                onChange={(val) => {
                  const next = val as SocialIconKind;
                  setIconKind(next);
                  if (next === "builtin" && !BUILTIN_SOCIAL_ICONS[iconRef]) {
                    setIconRef("github");
                  } else if (next === "uploaded" && BUILTIN_SOCIAL_ICONS[iconRef]) {
                    setIconRef("");
                  }
                }}
                options={[
                  { value: "builtin", label: "builtin" },
                  { value: "uploaded", label: "uploaded" },
                ]}
              />
            </div>

            {iconKind === "builtin" && (
              <div>
                <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Built-in Icon
                </label>
                <Select
                  surface="bg"
                  ariaLabel="Built-in social icon"
                  value={iconRef}
                  onChange={setIconRef}
                  options={BUILTIN_SOCIAL_ICON_NAMES.map((name) => {
                    const SocialIcon = BUILTIN_SOCIAL_ICONS[name];
                    return {
                      value: name,
                      label: name,
                      icon: SocialIcon ? (
                        <SocialIcon size={15} className="text-[var(--color-text-primary)]" />
                      ) : undefined,
                    };
                  })}
                />
              </div>
            )}
          </div>

          {iconKind === "uploaded" && (
            <MediaUploader
              slot="link-icon"
              entitySlug={label || "link"}
              value={iconRef}
              onChange={setIconRef}
              label="Uploaded Icon (SVG or 128px WebP)"
            />
          )}

          <label className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            Published
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[38px] rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyAction?.id === "form"}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-xs font-medium text-[var(--color-text-primary)] disabled:opacity-50"
            >
              {busyAction?.id === "form" && <Spinner size="xs" />}
              <span>{busyAction?.id === "form" ? "Saving..." : editing ? "Update Link" : "Save Link"}</span>
            </button>
          </div>
        </form>
      )}

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}

      <div className="space-y-2">
        {links.map((link, idx) => {
          const busy = busyAction?.id === link.id;
          const actionKind = busy ? busyAction.kind : null;
          const BuiltinIcon = BUILTIN_SOCIAL_ICONS[link.icon_ref];
          return (
            <div
              key={link.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-3"
            >
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={busy || idx === 0}
                    onClick={() => runAction(link.id, "up", () => reorderSocialLink(link.id, "up"))}
                    className="inline-flex items-center justify-center rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                  >
                    {actionKind === "up" ? <Spinner size="xs" /> : "↑"}
                  </button>
                  <button
                    type="button"
                    disabled={busy || idx === links.length - 1}
                    onClick={() => runAction(link.id, "down", () => reorderSocialLink(link.id, "down"))}
                    className="inline-flex items-center justify-center rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                  >
                    {actionKind === "down" ? <Spinner size="xs" /> : "↓"}
                  </button>
                </div>

                <div className="flex h-8 w-8 items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-surface)]">
                  {link.icon_kind === "uploaded" ? (
                    /* eslint-disable-next-line @next/next/no-img-element -- supports SVG and WebP icons */
                    <img src={link.icon_ref} alt={link.label} className="h-4 w-4 object-contain" />
                  ) : BuiltinIcon ? (
                    <BuiltinIcon size={16} className="text-[var(--color-text-primary)]" />
                  ) : null}
                </div>

                <div>
                  <p className="font-medium text-[var(--color-text-primary)]">{link.label}</p>
                  <p className="font-mono text-xs text-[var(--color-text-muted)]">{link.href}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(link.id, "toggle", () =>
                      toggleSocialLinkPublished(link.id, !link.is_published),
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs disabled:opacity-50 ${
                    link.is_published
                      ? "border-[var(--color-success)] text-[var(--color-success)]"
                      : "border-[var(--color-warning)] text-[var(--color-warning)]"
                  }`}
                >
                  {actionKind === "toggle" && <Spinner size="xs" />}
                  <span>{link.is_published ? "Live" : "Draft"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(link)}
                  className="rounded border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm(`Delete link "${link.label}"?`)) {
                      void runAction(link.id, "delete", () => deleteSocialLink(link.id));
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-danger)] hover:border-[var(--color-danger)] disabled:opacity-50"
                >
                  {actionKind === "delete" && <Spinner size="xs" />}
                  <span>Delete</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
