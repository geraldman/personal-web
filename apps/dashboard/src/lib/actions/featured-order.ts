export interface FeaturedAssignment {
  id: string;
  featured: true;
  featured_order: 1 | 2 | 3;
}

export type FeaturedUpdatePlan =
  | {
      ok: true;
      clearFilter: { featured: false; featured_order: null };
      assignments: FeaturedAssignment[];
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Validates Top-3 featured slot selections and produces a two-phase update plan
 * (clear existing featured slots, then assign 1..3) so swapping slots never collides
 * with the `projects_featured_order_unique` partial unique index (PG 23505).
 */
export function buildFeaturedUpdatePlan(
  selectedIds: [string | null, string | null, string | null],
): FeaturedUpdatePlan {
  const seen = new Set<string>();
  const assignments: FeaturedAssignment[] = [];

  for (let i = 0; i < 3; i++) {
    const raw = selectedIds[i]?.trim() || null;
    if (!raw) continue;

    if (seen.has(raw)) {
      return {
        ok: false,
        error: "Each project can only be selected once across Featured Slots 1–3.",
      };
    }

    seen.add(raw);
    assignments.push({
      id: raw,
      featured: true,
      featured_order: (i + 1) as 1 | 2 | 3,
    });
  }

  return {
    ok: true,
    clearFilter: { featured: false, featured_order: null },
    assignments,
  };
}
