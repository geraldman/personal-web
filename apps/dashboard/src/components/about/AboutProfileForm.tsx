"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SiteProfileRow, StaticStats } from "@/lib/cms-types";
import { updateAboutProfile } from "@/lib/actions/about";
import { MediaUploader } from "@/components/shared/MediaUploader";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";

function parseStaticStats(raw: unknown): StaticStats {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Partial<StaticStats>;
  return {
    projects_label: typeof obj.projects_label === "string" ? obj.projects_label : "7+",
    years_count: typeof obj.years_count === "number" ? obj.years_count : 2,
    uptime_label: typeof obj.uptime_label === "string" ? obj.uptime_label : "99%",
  };
}

const INPUT_CLASS =
  "min-h-[42px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]";

export function AboutProfileForm({ profile }: { profile: SiteProfileRow }) {
  const router = useRouter();
  const initialStats = parseStaticStats(profile.static_stats);

  const [homeTitle, setHomeTitle] = useState(profile.home_about_title);
  const [homeParas, setHomeParas] = useState<string[]>(profile.home_about_paragraphs);
  const [detailedTitle, setDetailedTitle] = useState(profile.detailed_about_title);
  const [detailedParas, setDetailedParas] = useState<string[]>(
    profile.detailed_about_paragraphs,
  );
  const [portraitUrl, setPortraitUrl] = useState(profile.portrait_url);
  const [projectsLabel, setProjectsLabel] = useState(initialStats.projects_label);
  const [yearsCount, setYearsCount] = useState(initialStats.years_count);
  const [uptimeLabel, setUptimeLabel] = useState(initialStats.uptime_label);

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
        portrait_url: portraitUrl,
        static_stats: {
          projects_label: projectsLabel,
          years_count: yearsCount,
          uptime_label: uptimeLabel,
        },
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setSavedMsg("About profile & portrait saved.");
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

      <MediaUploader
        slot="profile-portrait"
        entitySlug="gerald"
        value={portraitUrl}
        onChange={setPortraitUrl}
        label="Portrait Image (1200px WebP)"
      />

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
            className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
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
              className="flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
            />
            <button
              type="button"
              onClick={() => setHomeParas((p) => p.filter((_, i) => i !== idx))}
              className="self-start rounded border border-[var(--color-border)] px-2.5 py-1.5 text-xs text-[var(--color-danger)]"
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
            className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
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
              className="flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
            />
            <button
              type="button"
              onClick={() => setDetailedParas((p) => p.filter((_, i) => i !== idx))}
              className="self-start rounded border border-[var(--color-border)] px-2.5 py-1.5 text-xs text-[var(--color-danger)]"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="grid gap-4 border-t border-[var(--color-border)] pt-5 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Projects Stat Label
          </label>
          <input
            type="text"
            value={projectsLabel}
            onChange={(e) => setProjectsLabel(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Years Count
          </label>
          <input
            type="number"
            value={yearsCount}
            onChange={(e) => setYearsCount(Number(e.target.value))}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Uptime Stat Label
          </label>
          <input
            type="text"
            value={uptimeLabel}
            onChange={(e) => setUptimeLabel(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
      {savedMsg && <p className="text-sm text-[var(--color-success)]">{savedMsg}</p>}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="min-h-[42px] rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-5 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </div>
    </form>
  );
}
