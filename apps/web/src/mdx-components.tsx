import type { MDXComponents } from "mdx/types";
import { cn } from "@/lib/utils";

const baseComponents: MDXComponents = {
  h1: ({ className, ...props }) => (
    <h1
      className={cn(
        "scroll-mt-[calc(var(--nav-height)+2rem)] pt-4 text-[clamp(1.75rem,3vw,2.25rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-balance text-[var(--color-text-primary)]",
        className,
      )}
      {...props}
    />
  ),
  h2: ({ className, ...props }) => (
    <h2
      className={cn(
        "scroll-mt-[calc(var(--nav-height)+2rem)] pt-4 text-[clamp(1.375rem,2.2vw,1.75rem)] font-semibold leading-[1.2] tracking-[-0.02em] text-balance text-[var(--color-text-primary)]",
        className,
      )}
      {...props}
    />
  ),
  h3: ({ className, ...props }) => (
    <h3
      className={cn(
        "scroll-mt-[calc(var(--nav-height)+2rem)] pt-2 text-lg font-medium leading-[1.3] tracking-[-0.02em] text-[var(--color-text-primary)] sm:text-xl",
        className,
      )}
      {...props}
    />
  ),
  p: ({ className, ...props }) => (
    <p
      className={cn(
        "text-[15px] leading-[1.7] text-[var(--color-text-secondary)] sm:text-base",
        className,
      )}
      {...props}
    />
  ),
  ul: ({ className, ...props }) => (
    <ul
      className={cn(
        "list-disc space-y-2 pl-5 text-[15px] leading-[1.7] text-[var(--color-text-secondary)] sm:text-base",
        className,
      )}
      {...props}
    />
  ),
  ol: ({ className, ...props }) => (
    <ol
      className={cn(
        "list-decimal space-y-2 pl-5 text-[15px] leading-[1.7] text-[var(--color-text-secondary)] sm:text-base",
        className,
      )}
      {...props}
    />
  ),
  li: ({ className, ...props }) => (
    <li
      className={cn(
        "text-[15px] leading-[1.7] text-[var(--color-text-secondary)] sm:text-base",
        className,
      )}
      {...props}
    />
  ),
  strong: ({ className, ...props }) => (
    <strong
      className={cn("font-semibold text-[var(--color-text-primary)]", className)}
      {...props}
    />
  ),
  a: ({ className, href, id, ...props }) => {
    if (!href && id) {
      return (
        <span
          id={id}
          className={cn(
            "block scroll-mt-[calc(var(--nav-height)+2rem)]",
            className,
          )}
          {...props}
        />
      );
    }

    return (
      <a
        href={href}
        className={cn(
          "text-[var(--color-accent)] underline decoration-[var(--color-border-hover)] underline-offset-4 transition-colors duration-150 hover:decoration-[var(--color-accent)]",
          className,
        )}
        {...props}
      />
    );
  },
  blockquote: ({ className, ...props }) => (
    <blockquote
      className={cn(
        "border-l-2 border-[var(--color-accent-border)] pl-4 text-[15px] leading-[1.7] text-[var(--color-text-secondary)] sm:text-base",
        className,
      )}
      {...props}
    />
  ),
  pre: ({ className, ...props }) => (
    <pre
      className={cn(
        "overlay-scrollbar max-w-full overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-[13px] leading-relaxed text-[var(--color-text-secondary)] [&_code]:break-normal [&_code]:border-0 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit",
        className,
      )}
      {...props}
    />
  ),
  code: ({ className, ...props }) => (
    <code
      className={cn(
        "break-words rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[0.875em] text-[var(--color-text-primary)]",
        className,
      )}
      {...props}
    />
  ),
  table: ({ className, ...props }) => (
    <div className="overlay-scrollbar max-w-full overflow-x-auto">
      <table
        className={cn(
          "w-full border-collapse text-left text-sm text-[var(--color-text-secondary)]",
          className,
        )}
        {...props}
      />
    </div>
  ),
  hr: ({ className, ...props }) => (
    <hr className={cn("my-8 border-[var(--color-border)]", className)} {...props} />
  ),
};

export function useMDXComponents(components: MDXComponents = {}): MDXComponents {
  return { ...baseComponents, ...components };
}
