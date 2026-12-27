"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { SiteProfileRow } from "@/lib/cms-types";
import { updateAboutProfile } from "@/lib/actions/about";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Spinner } from "@/components/shared/Spinner";

const INPUT_CLASS =
  "min-h-[44px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus-visible:border-[var(--color-border-hover)]";

export function AboutProfileForm({ profile }: { profile: SiteProfileRow }) {
  const router = useRouter();

  const [homeTitle, setHomeTitle] = useState(profile.home_about_title);
  const [homeParas, setHomeParas] = useState<string[]>(profile.home_about_paragraphs);
  const [detailedTitle, setDetailedTitle] = useState(profile.detailed_about_title);
  const [detailedParas, setDetailedParas] = useState<string[]>(
    profile.detailed_about_paragraphs,
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const res = await updateAboutProfile({
        home_about_title: homeTitle,
        home_about_paragraphs: homeParas,
        detailed_about_title: detailedTitle,
        detailed_about_paragraphs: detailedParas,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setSavedMsg("About copy saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
    >
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <p className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-xs text-[var(--color-text-secondary)]">
        Hero portrait and stat bar counters are managed in{" "}
        <Link
          href="/links"
          className="font-medium text-[var(--color-text-primary)] underline underline-offset-4 hover:text-[var(--color-text-secondary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
        >
          Hero, Links &amp; Contact
        </Link>
        .
      </p>

      <div className="space-y-3">
        <label className="block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
          Homepage About Title
        </label>
        <input
          type="text"
          required
          value={homeTitle}
          onChange={(e) => setHomeTitle(e.target.value)}
          className={INPUT_CLASS}
        />

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Homepage About Paragraphs
          </span>
          <button
            type="button"
            onClick={() => setHomeParas((p) => [...p, ""])}
            className="min-h-[44px] px-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
          >
            + Add Paragraph
          </button>
        </div>

        {homeParas.map((para, idx) => (
          <div key={idx} className="flex gap-2">
            <textarea
              rows={3}
              value={para}
              onChange={(e) => {
                const next = [...homeParas];
                next[idx] = e.target.value;
                setHomeParas(next);
              }}
              className="flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5 text-sm text-[var(--color-text-primary)] outline-none focus-visible:border-[var(--color-border-hover)]"
            />
            <button
              type="button"
              onClick={() => setHomeParas((p) => p.filter((_, i) => i !== idx))}
              className="min-h-[44px] self-start rounded border border-[var(--color-border)] px-3 text-xs text-[var(--color-danger)] hover:border-[var(--color-danger)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-3 border-t border-[var(--color-border)] pt-5">
        <label className="block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
          /about Detailed Title
        </label>
        <input
          type="text"
          required
          value={detailedTitle}
          onChange={(e) => setDetailedTitle(e.target.value)}
          className={INPUT_CLASS}
        />

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            /about Detailed Bio Paragraphs
          </span>
          <button
            type="button"
            onClick={() => setDetailedParas((p) => [...p, ""])}
            className="min-h-[44px] px-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
          >
            + Add Paragraph
          </button>
        </div>

        {detailedParas.map((para, idx) => (
          <div key={idx} className="flex gap-2">
            <textarea
              rows={4}
              value={para}
              onChange={(e) => {
                const next = [...detailedParas];
                next[idx] = e.target.value;
                setDetailedParas(next);
              }}
              className="flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5 text-sm text-[var(--color-text-primary)] outline-none focus-visible:border-[var(--color-border-hover)]"
            />
            <button
              type="button"
              onClick={() => setDetailedParas((p) => p.filter((_, i) => i !== idx))}
              className="min-h-[44px] self-start rounded border border-[var(--color-border)] px-3 text-xs text-[var(--color-danger)] hover:border-[var(--color-danger)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
      {savedMsg && <p className="text-sm text-[var(--color-success)]">{savedMsg}</p>}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-5 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
        >
          {saving && <Spinner size="xs" />}
          <span>{saving ? "Saving…" : "Save Profile"}</span>
        </button>
      </div>
    </form>
  );
}
