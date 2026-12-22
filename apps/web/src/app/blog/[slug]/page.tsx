import type { ComponentType } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cn } from "@/lib/utils";
import { getBlogPost, getBlogPosts } from "@/lib/blog";
import type { BlogCategory } from "@/types";

const categoryLabels: Record<BlogCategory, string> = {
  security: "Security",
  ctf: "CTF",
  template: "Template",
};

type BlogPostPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const posts = await getBlogPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

async function loadPostModule(slug: string) {
  return import(
    /* webpackInclude: /\.md$/ */
    `@/content/blog/${slug}.md`
  );
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    notFound();
  }

  let Content: ComponentType;

  try {
    ({ default: Content } = await loadPostModule(slug));
  } catch {
    notFound();
  }

  const hasToc = Boolean(post.toc && post.toc.length > 0);

  return (
    <>
      <header className="px-5 pt-8 pb-8 sm:px-8 lg:pt-12 lg:pb-10">
        <div className="container-width">
          <Link
            href="/blog"
            className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-accent)]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 shrink-0"
            >
              <path d="M10 3.5L5.5 8l4.5 4.5" />
            </svg>
            Back to blog
          </Link>

          <h1 className="max-w-[26ch] text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-balance text-[var(--color-text-primary)]">
            {post.title}
          </h1>
          <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
            {post.excerpt}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[var(--color-border)] pb-6">
            <span className="inline-flex items-center rounded-full border border-[var(--color-border)] px-2.5 py-0.5 text-xs text-[var(--color-text-secondary)]">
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
            {post.tags && post.tags.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5 sm:ml-2">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[var(--color-border)] px-2.5 py-0.5 text-xs text-[var(--color-text-muted)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <section className="px-5 pb-16 sm:px-8 lg:pb-20">
        <div className="container-width">
          <div
            className={cn(
              "grid grid-cols-[minmax(0,1fr)] gap-10 lg:gap-12",
              hasToc && "lg:grid-cols-[minmax(0,1fr)_220px]",
            )}
          >
            <article className="min-w-0 max-w-[68ch] space-y-5 break-words">
              <Content />
            </article>

            {hasToc ? (
              <aside className="hidden self-start lg:sticky lg:top-[calc(var(--nav-height)+2rem)] lg:block">
                <div className="border-l border-[var(--color-border)] pl-5">
                  <p className="text-xs font-medium text-[var(--color-text-primary)]">
                    On this page
                  </p>
                  <nav
                    aria-label="On this page"
                    className="mt-3 flex flex-col gap-1"
                  >
                    {post.toc?.map((item) => (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        className="py-1.5 text-sm leading-snug text-[var(--color-text-muted)] transition-colors duration-150 hover:text-[var(--color-accent)]"
                      >
                        {item.label}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
