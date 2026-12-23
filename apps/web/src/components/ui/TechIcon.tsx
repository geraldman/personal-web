import { BUILTIN_TECH_SYMBOLS, techIcons } from "@/lib/techIcons";
import type { CmsSkillMeta } from "@/types";

interface TechIconProps {
  name: string;
  skill?: CmsSkillMeta;
}

export function TechIcon({ name, skill }: TechIconProps) {
  if (skill) {
    if (skill.icon_kind === "uploaded" && Boolean(skill.icon_ref.trim())) {
      return (
        <span
          title={skill.label}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] transition-colors duration-200 hover:border-[var(--color-border-hover)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- supports SVG and uploaded WebP brand logos */}
          <img
            src={skill.icon_ref}
            alt={skill.label}
            width={15}
            height={15}
            loading="lazy"
            decoding="async"
            className="h-[15px] w-[15px] object-contain"
          />
        </span>
      );
    }

    if (skill.icon_kind === "badge") {
      return (
        <span
          title={skill.label}
          className="rounded-full border border-[var(--color-border)] px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--color-text-secondary)]"
        >
          {skill.icon_ref}
        </span>
      );
    }

    const BuiltinIcon =
      BUILTIN_TECH_SYMBOLS[skill.icon_ref] ?? techIcons[name.toLowerCase()]?.icon;
    if (BuiltinIcon) {
      return (
        <span
          title={skill.label}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] transition-colors duration-200 hover:border-[var(--color-border-hover)]"
        >
          <BuiltinIcon size={15} style={{ color: skill.color }} aria-hidden="true" />
        </span>
      );
    }
  }

  const entry = techIcons[name.toLowerCase()];

  if (!entry) {
    return (
      <span className="rounded-full border border-[var(--color-border)] px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--color-text-secondary)]">
        {name}
      </span>
    );
  }

  const Icon = entry.icon;

  return (
    <span
      title={entry.label}
      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] transition-colors duration-200 hover:border-[var(--color-border-hover)]"
    >
      <Icon size={15} style={{ color: entry.color }} aria-hidden="true" />
    </span>
  );
}
