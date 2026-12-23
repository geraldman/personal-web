import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildFeaturedUpdatePlan } from "../src/lib/actions/featured-order.ts";

describe("buildFeaturedUpdatePlan", () => {
  it("rejects duplicate project selections across slots 1 and 6", () => {
    const res = buildFeaturedUpdatePlan(["panen-pas", "assetra", null, null, null, "panen-pas"]);
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.match(res.error, /1[–-]6|once|duplicate/i);
    }
  });

  it("produces clear-then-assign phases for 6 distinct projects so swapping slots avoids unique index 23505 collisions", () => {
    const res = buildFeaturedUpdatePlan([
      "panen-pas",
      "assetra",
      "bebas-qc",
      "proj-four",
      "proj-five",
      "proj-six",
    ]);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.deepEqual(res.clearFilter, { featured: false, featured_order: null });
      assert.deepEqual(res.assignments, [
        { id: "panen-pas", featured: true, featured_order: 1 },
        { id: "assetra", featured: true, featured_order: 2 },
        { id: "bebas-qc", featured: true, featured_order: 3 },
        { id: "proj-four", featured: true, featured_order: 4 },
        { id: "proj-five", featured: true, featured_order: 5 },
        { id: "proj-six", featured: true, featured_order: 6 },
      ]);
    }
  });

  it("preserves explicit slot numbers for sparse selections", () => {
    const res = buildFeaturedUpdatePlan(["a", null, "b", null, null, "c"]);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.deepEqual(res.assignments, [
        { id: "a", featured: true, featured_order: 1 },
        { id: "b", featured: true, featured_order: 3 },
        { id: "c", featured: true, featured_order: 6 },
      ]);
    }
  });
});
