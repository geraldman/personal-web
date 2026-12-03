import {
  FormFieldSkeleton,
  PageHeaderSkeleton,
  TableSkeleton,
} from "@/components/shared/Skeletons";

export default function ProjectsLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton withAction />

      <section className="space-y-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-2">
            <div className="h-5 w-64 animate-pulse rounded bg-[var(--color-surface-hover)]" />
            <div className="h-3.5 w-80 max-w-full animate-pulse rounded bg-[var(--color-surface-hover)]" />
          </div>
          <div className="h-10 w-32 animate-pulse rounded-md bg-[var(--color-surface-hover)]" />
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <FormFieldSkeleton />
          <FormFieldSkeleton />
          <FormFieldSkeleton />
        </div>
      </section>

      <TableSkeleton columns={7} rows={5} withToolbar />
    </div>
  );
}
