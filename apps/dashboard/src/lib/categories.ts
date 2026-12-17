const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugifyCategoryLabel(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function validateCategoryInput(input: {
  slug: string;
  label: string;
}): { ok: true; slug: string; label: string } | { ok: false; error: string } {
  const slug = input.slug.trim();
  const label = input.label.trim();

  if (!SLUG_RE.test(slug)) {
    return {
      ok: false,
      error:
        "Category slug must use lowercase letters, numbers, and single hyphens (no leading or trailing hyphens).",
    };
  }
  if (slug === "all") {
    return {
      ok: false,
      error: 'Category slug "all" is reserved.',
    };
  }
  if (!label) {
    return { ok: false, error: "Category label is required." };
  }

  return { ok: true, slug, label };
}

export function planCategoryReorder(
  items: Array<{ slug: string; sort_order: number }>,
  slug: string,
  direction: "up" | "down",
): Array<{ slug: string; sort_order: number }> {
  const idx = items.findIndex((item) => item.slug === slug);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx === -1 || swapIdx < 0 || swapIdx >= items.length) {
    return [];
  }

  const current = items[idx];
  const neighbor = items[swapIdx];

  const allSortOrdersUnique =
    new Set(items.map((item) => item.sort_order)).size === items.length;

  if (allSortOrdersUnique) {
    return [
      { slug: current.slug, sort_order: neighbor.sort_order },
      { slug: neighbor.slug, sort_order: current.sort_order },
    ];
  }

  const reordered = items.slice();
  reordered[idx] = neighbor;
  reordered[swapIdx] = current;

  return reordered.map((item, index) => ({
    slug: item.slug,
    sort_order: index + 1,
  }));
}

export function canDeleteCategory(
  totalCategories: number,
  usageCount: number,
  entityNoun: string,
): { ok: true } | { ok: false; error: string } {
  if (usageCount > 0) {
    const noun = usageCount === 1 ? entityNoun : `${entityNoun}s`;
    const pronoun = usageCount === 1 ? "it" : "them";
    return {
      ok: false,
      error: `Cannot delete category because ${usageCount} ${noun} still use${usageCount === 1 ? "s" : ""} it. Reassign ${pronoun} first.`,
    };
  }

  if (totalCategories <= 1) {
    return {
      ok: false,
      error: `Cannot delete the last category. At least one ${entityNoun} category must remain.`,
    };
  }

  return { ok: true };
}

export function buildCategoryLabelMap(
  categories: Array<{ slug: string; label: string }>,
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const category of categories) {
    map[category.slug] = category.label;
  }
  return map;
}

export function getCategoryLabel(
  labels: Record<string, string>,
  slug: string,
): string {
  return Object.hasOwn(labels, slug) ? labels[slug] : slug;
}
