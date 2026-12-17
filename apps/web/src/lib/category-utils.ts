import type { CmsCategory } from "@/types";

export interface ResolveCategoryLabelOptions {
  itemLabel?: string;
  categories?: CmsCategory[];
  fallbackLabels?: Record<string, string>;
}

/**
 * Formats a hyphenated category slug (e.g. "ai-ml") into title-cased words ("Ai Ml").
 */
export function formatCategorySlug(slug: string): string {
  const parts = slug.trim().split(/[-_\s]+/).filter(Boolean);
  return parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Resolves a human-readable label for a category slug using CMS categories first,
 * then item-level label, then static fallback map, and finally formatted slug.
 */
export function resolveCategoryLabel(
  slug: string,
  options?: ResolveCategoryLabelOptions,
): string {
  const categoryMatch = options?.categories?.find((cat) => cat.slug === slug)?.label?.trim();
  if (categoryMatch) {
    return categoryMatch;
  }

  const itemLabel = options?.itemLabel?.trim();
  if (itemLabel) {
    return itemLabel;
  }

  if (options?.fallbackLabels && Object.hasOwn(options.fallbackLabels, slug)) {
    const fallback = options.fallbackLabels[slug]?.trim();
    if (fallback) {
      return fallback;
    }
  }

  return formatCategorySlug(slug);
}

/**
 * Builds ordered category filter pills starting with "all", hiding empty CMS categories,
 * sorting populated CMS categories by sort_order ASC then slug ASC, and appending any
 * unmapped item categories at the end in encounter order.
 */
export function buildCategoryFilterPills(
  items: Array<{ category: string; categoryLabel?: string }>,
  categories?: CmsCategory[],
  fallbackLabels?: Record<string, string>,
): Array<{ slug: string; label: string }> {
  const encounteredSlugs: string[] = [];
  const itemLabelBySlug = new Map<string, string>();
  const populatedSlugs = new Set<string>();

  for (const item of items) {
    const slug = item.category.trim();
    if (!slug) {
      continue;
    }

    if (!populatedSlugs.has(slug)) {
      populatedSlugs.add(slug);
      encounteredSlugs.push(slug);
    }

    const trimmedLabel = item.categoryLabel?.trim();
    if (trimmedLabel && !itemLabelBySlug.has(slug)) {
      itemLabelBySlug.set(slug, trimmedLabel);
    }
  }

  const pills: Array<{ slug: string; label: string }> = [{ slug: "all", label: "All" }];
  const addedSlugs = new Set<string>(["all"]);

  const sortedCategories = [...(categories ?? [])].sort((a, b) => {
    if (a.sort_order !== b.sort_order) {
      return a.sort_order - b.sort_order;
    }
    return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
  });

  for (const cat of sortedCategories) {
    if (!populatedSlugs.has(cat.slug) || addedSlugs.has(cat.slug)) {
      continue;
    }

    addedSlugs.add(cat.slug);
    pills.push({
      slug: cat.slug,
      label: resolveCategoryLabel(cat.slug, {
        itemLabel: itemLabelBySlug.get(cat.slug),
        categories,
        fallbackLabels,
      }),
    });
  }

  for (const slug of encounteredSlugs) {
    if (addedSlugs.has(slug)) {
      continue;
    }

    addedSlugs.add(slug);
    pills.push({
      slug,
      label: resolveCategoryLabel(slug, {
        itemLabel: itemLabelBySlug.get(slug),
        categories,
        fallbackLabels,
      }),
    });
  }

  return pills;
}
