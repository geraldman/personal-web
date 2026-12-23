"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SiteProfileRow } from "@/lib/cms-types";
import { updateHeroAndContactProfile } from "@/lib/actions/links";
import { MediaUploader } from "@/components/shared/MediaUploader";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";

const INPUT_CLASS =
  "min-h-[42px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]";

export function HeroProfileForm({ profile }: { profile: SiteProfileRow }) {
  const router = useRouter();
  const [ownerName, setOwnerName] = useState(profile.owner_name);
  const [headline, setHeadline] = useState(profile.hero_headline);
  const [subtitle, setSubtitle] = useState(profile.hero_subtitle);
  const [bio, setBio] = useState(profile.hero_bio);
  const [statusMessages, setStatusMessages] = useState<string[]>(
    profile.hero_status_messages,
  );
  const [cvUrl, setCvUrl] = useState(profile.cv_url);
  const [availability, setAvailability] = useState(profile.contact_availability_text);
  const [focusText, setFocusText] = useState(profile.contact_focus_text);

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
      const res = await updateHeroAndContactProfile({
        owner_name: ownerName,
        hero_headline: headline,
        hero_subtitle: subtitle,
        hero_bio: bio,
        hero_status_messages: statusMessages,
        cv_url: cvUrl,
        contact_availability_text: availability,
        contact_focus_text: focusText,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setSavedMsg("Hero, CV, and Contact profile saved.");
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
      className="space-y-5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
    >
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div>
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
          CV, Hero & Contact Copy
        </h2>
        <p className="text-xs text-[var(--color-text-muted)]">
          Manage your downloadable resume PDF, hero intro, status pills, and contact terminal text.
        </p>
      </div>

      <MediaUploader
        slot="profile-cv"
        entitySlug="cv"
        value={cvUrl}
        onChange={setCvUrl}
        label="CV / Resume PDF (max 10 MB)"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Owner Name
          </label>
          <input
            type="text"
            required
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Hero Headline
          </label>
          <input
            type="text"
            required
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
          Hero Subtitle
        </label>
        <input
          type="text"
          required
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
          Hero Bio
        </label>
        <textarea
          rows={3}
          required
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Rotating Hero Status Messages
          </span>
          <button
            type="button"
            onClick={() => setStatusMessages((m) => [...m, ""])}
            className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            + Add Status
          </button>
        </div>

        {statusMessages.map((msg, idx) => (
          <div key={idx} className="flex gap-2">
            <input
              type="text"
              value={msg}
              onChange={(e) => {
                const next = [...statusMessages];
                next[idx] = e.target.value;
                setStatusMessages(next);
              }}
              className={INPUT_CLASS}
            />
            <button
              type="button"
              onClick={() =>
                setStatusMessages((m) => m.filter((_, i) => i !== idx))
              }
              className="rounded border border-[var(--color-border)] px-3 text-xs text-[var(--color-danger)]"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Contact Terminal Availability
          </label>
          <input
            type="text"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Contact Terminal Focus
          </label>
          <input
            type="text"
            value={focusText}
            onChange={(e) => setFocusText(e.target.value)}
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
          {saving ? "Saving..." : "Save Hero & Contact"}
        </button>
      </div>
    </form>
  );
}
