import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildFeaturedUpdatePlan } from "../src/lib/actions/featured-order.ts";

describe("buildFeaturedUpdatePlan", () => {
  it("rejects duplicate project selections across slots", () => {
    const res = buildFeaturedUpdatePlan(["panen-pas", "assetra", "panen-pas"]);
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.match(res.error, /once|duplicate|distinct/i);
    }
  });

  it("produces clear-then-assign phases so swapping slots avoids unique index 23505 collisions", () => {
    const res = buildFeaturedUpdatePlan(["panen-pas", "assetra", "bebas-qc"]);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.deepEqual(res.clearFilter, { featured: false, featured_order: null });
      assert.deepEqual(res.assignments, [
        { id: "panen-pas", featured: true, featured_order: 1 },
        { id: "assetra", featured: true, featured_order: 2 },
        { id: "bebas-qc", featured: true, featured_order: 3 },
      ]);
    }
  });

  it("allows empty slots while numbering filled slots explicitly", () => {
    const res = buildFeaturedUpdatePlan([null, "assetra", null]);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.deepEqual(res.assignments, [
        { id: "assetra", featured: true, featured_order: 2 },
      ]);
    }
  });
});
