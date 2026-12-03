export function TableRowSkeleton({ columns = 5 }: { columns?: number }) {
  return (
    <tr className="border-b border-[var(--color-border)] last:border-b-0">
      {Array.from({ length: columns }).map((_, index) => (
        <td key={index} className="p-3">
          <div className="h-4 w-full animate-pulse rounded bg-[var(--color-surface-hover)]" />
        </td>
      ))}
    </tr>
  );
}

export function FormFieldSkeleton() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="h-3 w-20 animate-pulse rounded bg-[var(--color-surface-hover)]" />
      <div className="h-[42px] w-full animate-pulse rounded-md bg-[var(--color-surface-hover)]" />
    </div>
  );
}

export function PageHeaderSkeleton({ withAction = false }: { withAction?: boolean }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-2">
        <div className="h-7 w-48 animate-pulse rounded bg-[var(--color-surface-hover)]" />
        <div className="h-4 w-72 max-w-full animate-pulse rounded bg-[var(--color-surface)]" />
      </div>
      {withAction && (
        <div className="h-[42px] w-36 animate-pulse rounded-md border border-[var(--color-border)] bg-[var(--color-surface)]" />
      )}
    </div>
  );
}

export function StatTilesSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="space-y-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
        >
          <div className="h-3 w-24 animate-pulse rounded bg-[var(--color-surface-hover)]" />
          <div className="h-7 w-20 animate-pulse rounded bg-[var(--color-surface-hover)]" />
          <div className="h-3 w-16 animate-pulse rounded bg-[var(--color-surface-hover)]" />
        </div>
      ))}
    </div>
  );
}

export function PanelSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <section className="space-y-3 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="h-5 w-52 animate-pulse rounded bg-[var(--color-surface-hover)]" />
        <div className="h-4 w-20 animate-pulse rounded bg-[var(--color-surface-hover)]" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="flex items-center justify-between rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3"
          >
            <div className="h-4 w-44 animate-pulse rounded bg-[var(--color-surface-hover)]" />
            <div className="h-3.5 w-24 animate-pulse rounded bg-[var(--color-surface-hover)]" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function TableSkeleton({
  columns = 6,
  rows = 5,
  withToolbar = false,
}: {
  columns?: number;
  rows?: number;
  withToolbar?: boolean;
}) {
  return (
    <div className="space-y-4">
      {withToolbar && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-[38px] w-24 animate-pulse rounded-md border border-[var(--color-border)] bg-[var(--color-surface)]"
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="h-[38px] w-36 animate-pulse rounded-md border border-[var(--color-border)] bg-[var(--color-surface)]" />
            <div className="h-[38px] w-44 animate-pulse rounded-md border border-[var(--color-border)] bg-[var(--color-surface)]" />
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-[var(--color-border)] bg-[var(--color-surface)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)]">
              {Array.from({ length: columns }).map((_, index) => (
                <th key={index} className="p-3">
                  <div className="h-3 w-16 animate-pulse rounded bg-[var(--color-surface-hover)]" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, index) => (
              <TableRowSkeleton key={index} columns={columns} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function FormSkeleton({
  fields = 4,
  withTextarea = true,
}: {
  fields?: number;
  withTextarea?: boolean;
}) {
  return (
    <div className="space-y-6 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: fields }).map((_, index) => (
          <FormFieldSkeleton key={index} />
        ))}
      </div>

      {withTextarea && (
        <div className="space-y-2">
          <div className="h-3 w-28 animate-pulse rounded bg-[var(--color-surface-hover)]" />
          <div className="h-40 w-full animate-pulse rounded-md bg-[var(--color-surface-hover)]" />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-28 w-full animate-pulse rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]" />
        <div className="h-28 w-full animate-pulse rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]" />
      </div>

      <div className="flex justify-end border-t border-[var(--color-border)] pt-4">
        <div className="h-[42px] w-36 animate-pulse rounded-md bg-[var(--color-surface-hover)]" />
      </div>
    </div>
  );
}
