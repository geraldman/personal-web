import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  /** Deprecated: kept optional for backward compatibility until inner routes migrate. */
  label?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  description,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <header
      className={cn(
        "mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-[clamp(1.5rem,2.4vw,2.125rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-balance text-[var(--color-text-primary)]">
          {title}
        </h2>
        {description ? (
          <p className="mt-2.5 max-w-[60ch] text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
