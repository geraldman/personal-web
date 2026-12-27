"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SiteProfileRow, StaticStats } from "@/lib/cms-types";
import { DEFAULT_HERO_ROLES, normalizeHeroRoles } from "@/lib/hero-roles";
import { updateHeroAndContactProfile } from "@/lib/actions/links";
import { MediaUploader } from "@/components/shared/MediaUploader";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Spinner } from "@/components/shared/Spinner";

function parseStaticStats(raw: unknown): StaticStats {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Partial<StaticStats>;
  return {
    projects_label: typeof obj.projects_label === "string" ? obj.projects_label : "7+",
    years_count:
      typeof obj.years_count === "number" && Number.isFinite(obj.years_count)
        ? obj.years_count
        : 2,
    uptime_label: typeof obj.uptime_label === "string" ? obj.uptime_label : "99%",
  };
}

const INPUT_CLASS =
  "min-h-[44px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:border-[var(--color-border-hover)] focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]";

const ACTION_BTN_CLASS =
  "min-h-[44px] min-w-[44px] rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]";

export function HeroProfileForm({ profile }: { profile: SiteProfileRow }) {
  const router = useRouter();
  const initialStats = parseStaticStats(profile.static_stats);

  const [ownerName, setOwnerName] = useState(profile.owner_name);
  const [headline, setHeadline] = useState(profile.hero_headline);
  const [heroRoles, setHeroRoles] = useState<string[]>(() =>
    Array.isArray(profile.hero_roles)
      ? normalizeHeroRoles(profile.hero_roles)
      : [...DEFAULT_HERO_ROLES],
  );
  const [subtitle, setSubtitle] = useState(profile.hero_subtitle);
  const [bio, setBio] = useState(profile.hero_bio);
  const [statusMessages, setStatusMessages] = useState<string[]>(
    profile.hero_status_messages,
  );
  const [cvUrl, setCvUrl] = useState(profile.cv_url);
  const [portraitUrl, setPortraitUrl] = useState(profile.portrait_url);
  const [projectsLabel, setProjectsLabel] = useState(initialStats.projects_label);
  const [yearsCount, setYearsCount] = useState(String(initialStats.years_count));
  const [uptimeLabel, setUptimeLabel] = useState(initialStats.uptime_label);
  const [availability, setAvailability] = useState(profile.contact_availability_text);
  const [focusText, setFocusText] = useState(profile.contact_focus_text);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  function moveRole(index: number, delta: -1 | 1) {
    setHeroRoles((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const normalizedRoles = normalizeHeroRoles(heroRoles);
      const parsedYears = Number(yearsCount);
      const safeYears =
        yearsCount.trim() !== "" && Number.isFinite(parsedYears)
          ? parsedYears
          : initialStats.years_count;

      const res = await updateHeroAndContactProfile({
        owner_name: ownerName,
        hero_headline: headline,
        hero_roles: normalizedRoles,
        hero_subtitle: subtitle,
        hero_bio: bio,
        hero_status_messages: statusMessages,
        cv_url: cvUrl,
        portrait_url: portraitUrl,
        static_stats: {
          projects_label: projectsLabel,
          years_count: safeYears,
          uptime_label: uptimeLabel,
        },
        contact_availability_text: availability,
        contact_focus_text: focusText,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setHeroRoles(normalizedRoles);
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setSavedMsg("Hero, portrait, CV, and contact profile saved.");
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

      <div>
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
          CV, Portrait, Hero & Contact Copy
        </h2>
        <p className="text-xs text-[var(--color-text-muted)]">
          Manage your downloadable resume PDF, hero portrait, rotating roles, stat counters, status pills, and contact copy.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MediaUploader
          slot="profile-cv"
          entitySlug="cv"
          value={cvUrl}
          onChange={setCvUrl}
          label="CV / Resume PDF (max 10 MB)"
        />
        <MediaUploader
          slot="profile-portrait"
          entitySlug="gerald"
          value={portraitUrl}
          onChange={setPortraitUrl}
          label="Hero Portrait Image (1200px WebP)"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="hero-owner-name"
            className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]"
          >
            Owner Name
          </label>
          <input
            id="hero-owner-name"
            type="text"
            required
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="hero-headline"
            className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]"
          >
            Hero Headline
          </label>
          <input
            id="hero-headline"
            type="text"
            required
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
              Hero Rotating Roles (Typewriter)
            </span>
            <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
              Typed live in the Hero headline (minimum 1 role).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHeroRoles((prev) => [...prev, ""])}
            className="min-h-[44px] shrink-0 rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
          >
            + Add Role
          </button>
        </div>

        <div className="space-y-2">
          {heroRoles.map((role, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                value={role}
                aria-label={`Hero role ${idx + 1}`}
                placeholder="e.g. Software Engineer"
                onChange={(e) => {
                  const next = [...heroRoles];
                  next[idx] = e.target.value;
                  setHeroRoles(next);
                }}
                className={INPUT_CLASS}
              />
              <button
                type="button"
                disabled={idx === 0}
                aria-label={`Move role ${idx + 1} up`}
                onClick={() => moveRole(idx, -1)}
                className={ACTION_BTN_CLASS}
              >
                ↑
              </button>
              <button
                type="button"
                disabled={idx === heroRoles.length - 1}
                aria-label={`Move role ${idx + 1} down`}
                onClick={() => moveRole(idx, 1)}
                className={ACTION_BTN_CLASS}
              >
                ↓
              </button>
              <button
                type="button"
                disabled={heroRoles.length <= 1}
                aria-label={`Remove role ${idx + 1}`}
                onClick={() =>
                  setHeroRoles((prev) =>
                    prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev,
                  )
                }
                className="min-h-[44px] rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-danger)] transition-colors hover:border-[var(--color-border-hover)] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="hero-subtitle"
          className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]"
        >
          Hero Subtitle
        </label>
        <input
          id="hero-subtitle"
          type="text"
          required
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          className={INPUT_CLASS}
        />
        <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
          Text after &apos;·&apos; displays as the credential line below the rotating role.
        </p>
      </div>

      <div>
        <label
          htmlFor="hero-bio"
          className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]"
        >
          Hero Bio
        </label>
        <textarea
          id="hero-bio"
          rows={3}
          required
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:border-[var(--color-border-hover)] focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
        />
      </div>

      <div className="space-y-3 border-t border-[var(--color-border)] pt-5">
        <div>
          <span className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Hero Stat Bar Counters
          </span>
          <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
            GitHub commits are fetched automatically and paired with these static counters.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="stat-projects-label"
              className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]"
            >
              Projects Stat Label
            </label>
            <input
              id="stat-projects-label"
              type="text"
              value={projectsLabel}
              onChange={(e) => setProjectsLabel(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label
              htmlFor="stat-years-count"
              className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]"
            >
              Years Count
            </label>
            <input
              id="stat-years-count"
              type="number"
              min={0}
              value={yearsCount}
              onChange={(e) => setYearsCount(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label
              htmlFor="stat-uptime-label"
              className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]"
            >
              Uptime Stat Label
            </label>
            <input
              id="stat-uptime-label"
              type="text"
              value={uptimeLabel}
              onChange={(e) => setUptimeLabel(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
        </div>
      </div>

      <div className="space-y-2 border-t border-[var(--color-border)] pt-5">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Rotating Hero Status Messages
          </span>
          <button
            type="button"
            onClick={() => setStatusMessages((m) => [...m, ""])}
            className="min-h-[44px] rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
          >
            + Add Status
          </button>
        </div>

        {statusMessages.map((msg, idx) => (
          <div key={idx} className="flex gap-2">
            <input
              type="text"
              value={msg}
              aria-label={`Hero status message ${idx + 1}`}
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
              className="min-h-[44px] rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-danger)] transition-colors hover:border-[var(--color-border-hover)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="grid gap-4 border-t border-[var(--color-border)] pt-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-availability"
            className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]"
          >
            Contact Availability Badge
          </label>
          <input
            id="contact-availability"
            type="text"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="contact-focus"
            className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]"
          >
            Contact Focus Line
          </label>
          <input
            id="contact-focus"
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
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-5 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
        >
          {saving && <Spinner size="xs" />}
          <span>{saving ? "Saving…" : "Save Hero & Contact"}</span>
        </button>
      </div>
    </form>
  );
}
