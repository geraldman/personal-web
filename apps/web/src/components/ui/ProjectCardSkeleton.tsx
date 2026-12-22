export function ProjectCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full animate-pulse flex-col overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] motion-reduce:animate-none"
    >
      <div className="aspect-[16/10] w-full border-b border-[var(--color-border)] bg-[var(--color-bg-secondary)]" />
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="h-6 w-2/3 rounded bg-[var(--color-surface-hover)]" />
          <div className="h-4 w-12 shrink-0 rounded bg-[var(--color-surface-hover)]" />
        </div>
        <div className="mt-3 h-4 w-full rounded bg-[var(--color-surface-hover)]" />
        <div className="mt-2 h-4 w-5/6 rounded bg-[var(--color-surface-hover)]" />
        <div className="mt-auto flex gap-1.5 pt-4">
          <div className="h-8 w-8 rounded-full bg-[var(--color-surface-hover)]" />
          <div className="h-8 w-8 rounded-full bg-[var(--color-surface-hover)]" />
          <div className="h-8 w-8 rounded-full bg-[var(--color-surface-hover)]" />
        </div>
      </div>
      <div className="flex gap-4 border-t border-[var(--color-border)] px-4 py-3 sm:px-5">
        <div className="h-4 w-12 rounded bg-[var(--color-surface-hover)]" />
        <div className="h-4 w-10 rounded bg-[var(--color-surface-hover)]" />
      </div>
    </div>
  );
}
