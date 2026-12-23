import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { getBlogPosts } from "@/lib/blog";
import type { BlogCategory } from "@/types";

const categoryLabels: Record<BlogCategory, string> = {
  security: "Security",
  ctf: "CTF",
  template: "Template",
};

export default async function BlogPage() {
  const posts = await getBlogPosts();

  return (
    <>
      <PageHeader
        title="Blog and Writeups"
        description="Writeups and templates that document security work with proof and fixes."
      />
      <section className="bg-[var(--color-bg)] px-5 pb-16 sm:px-8 lg:pb-20">
        <div className="container-width">
          {posts.length === 0 ? (
            <div className="apple-surface rounded-2xl px-6 py-12 text-center sm:px-8">
              <p className="text-[15px] text-[var(--color-text-secondary)]">
                No writeups published yet. Check back soon.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {posts.map((post) => (
                <li key={post.slug}>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="apple-surface group flex min-h-[44px] flex-col gap-3 rounded-2xl p-5 transition-[border-color,background-color] duration-150 hover:border-[var(--color-border-hover)] hover:bg-[var(--color-surface-hover)] sm:flex-row sm:items-start sm:justify-between sm:gap-8 sm:p-6"
                  >
                    <div className="min-w-0 space-y-2">
                      <h2 className="text-xl font-medium leading-[1.3] tracking-[-0.015em] text-[var(--color-text-primary)] transition-colors duration-150 group-hover:text-[var(--color-accent)]">
                        {post.title}
                      </h2>
                      <p className="max-w-[64ch] text-sm leading-relaxed text-[var(--color-text-secondary)]">
                        {post.excerpt}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
                        <span className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-3 py-0.5 text-xs text-[var(--color-text-secondary)]">
                          {categoryLabels[post.category] ?? post.category}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                          {post.date}
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-[var(--color-border-hover)]"
                        >
                          ·
                        </span>
                        <span className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                          {post.readTime}
                        </span>
                      </div>
                    </div>

                    <span
                      aria-hidden="true"
                      className="hidden shrink-0 pt-1 text-sm text-[var(--color-text-muted)] transition-[color,transform] duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--color-accent)] sm:inline-block"
                    >
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
