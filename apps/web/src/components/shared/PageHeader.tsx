import { RevealMask } from "@/components/motion/Reveal";

interface PageHeaderProps {
  label?: string;
  title: string;
  description?: string;
}

export function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <header className="border-b border-[var(--color-border)] px-5 pt-10 pb-8 sm:px-8 lg:pt-14 lg:pb-10">
      <div className="container-width">
        <RevealMask immediate>
          <h1 className="font-display text-[clamp(2.6rem,5vw,4.25rem)] font-normal leading-[1.02] tracking-[0.02em] text-balance text-[var(--color-text-primary)]">
            {title}
          </h1>
        </RevealMask>
        {description ? (
          <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
    </header>
  );
}
