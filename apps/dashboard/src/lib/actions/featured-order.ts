import type { FeaturedSlotOrder, FeaturedSlots } from "../cms-types";

export interface FeaturedAssignment {
  id: string;
  featured: true;
  featured_order: FeaturedSlotOrder;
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
 * Validates Top-6 featured slot selections and produces a two-phase update plan
 * (clear existing featured slots, then assign 1..6) so swapping slots never collides
 * with the `projects_featured_order_unique` partial unique index (PG 23505).
 */
export function buildFeaturedUpdatePlan(
  selectedIds: FeaturedSlots,
): FeaturedUpdatePlan {
  const seen = new Set<string>();
  const assignments: FeaturedAssignment[] = [];

  for (let i = 0; i < 6; i++) {
    const raw = selectedIds[i]?.trim() || null;
    if (!raw) continue;

    if (seen.has(raw)) {
      return {
        ok: false,
        error: "Each project can only be selected once across Featured Slots 1–6.",
      };
    }

    seen.add(raw);
    assignments.push({
      id: raw,
      featured: true,
      featured_order: (i + 1) as FeaturedSlotOrder,
    });
  }

  return {
    ok: true,
    clearFilter: { featured: false, featured_order: null },
    assignments,
  };
}
