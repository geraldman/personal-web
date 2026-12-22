interface PageHeaderProps {
  label?: string;
  title: string;
  description?: string;
}

export function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <header className="px-5 pt-10 pb-8 sm:px-8 lg:pt-14 lg:pb-10">
      <div className="container-width">
        <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-balance text-[var(--color-text-primary)]">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
    </header>
  );
}
