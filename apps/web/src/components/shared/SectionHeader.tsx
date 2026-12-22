import { RevealMask } from "@/components/motion/Reveal";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  /** Deprecated: kept optional for backward compatibility until inner routes migrate. */
  label?: string;
  title: string;
  accentWord?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  accentWord,
  description,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <header
      className={cn(
        "mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        <RevealMask>
          <h2 className="font-display text-[clamp(2.1rem,3.8vw,3.25rem)] font-normal leading-[1.06] tracking-[-0.015em] text-balance text-[var(--color-text-primary)]">
            {title}
            {accentWord ? (
              <>
                {" "}
                <span className="italic">{accentWord}</span>
              </>
            ) : null}
          </h2>
        </RevealMask>
        {description ? (
          <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
