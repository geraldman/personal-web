import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { planItemReorder } from "../src/lib/reorder.ts";

describe("planItemReorder", () => {
  it("swaps adjacent items with distinct sequential sort_order and returns only changed rows", () => {
    const items = [
      { id: "a", sort_order: 1 },
      { id: "b", sort_order: 2 },
      { id: "c", sort_order: 3 },
    ];
    assert.deepEqual(planItemReorder(items, "b", "up"), [
      { id: "b", sort_order: 1 },
      { id: "a", sort_order: 2 },
    ]);
    assert.deepEqual(planItemReorder(items, "b", "down"), [
      { id: "b", sort_order: 3 },
      { id: "c", sort_order: 2 },
    ]);
  });

  it("normalizes duplicate all-zero sort_order values to clean 1..N order", () => {
    const items = [
      { id: "a", sort_order: 0 },
      { id: "b", sort_order: 0 },
      { id: "c", sort_order: 0 },
    ];
    assert.deepEqual(planItemReorder(items, "b", "up"), [
      { id: "b", sort_order: 1 },
      { id: "a", sort_order: 2 },
      { id: "c", sort_order: 3 },
    ]);
    assert.deepEqual(planItemReorder(items, "a", "down"), [
      { id: "b", sort_order: 1 },
      { id: "a", sort_order: 2 },
      { id: "c", sort_order: 3 },
    ]);
  });

  it("normalizes partially duplicated sort_order values and omits unchanged rows", () => {
    const items = [
      { id: "a", sort_order: 1 },
      { id: "b", sort_order: 1 },
      { id: "c", sort_order: 2 },
    ];
    assert.deepEqual(planItemReorder(items, "c", "up"), [
      { id: "b", sort_order: 3 },
    ]);
  });

  it("normalizes gapped sort_order values to 1..N", () => {
    const items = [
      { id: "a", sort_order: 10 },
      { id: "b", sort_order: 20 },
      { id: "c", sort_order: 30 },
    ];
    assert.deepEqual(planItemReorder(items, "b", "down"), [
      { id: "a", sort_order: 1 },
      { id: "c", sort_order: 2 },
      { id: "b", sort_order: 3 },
    ]);
  });

  it("returns null at boundaries, on empty lists, or when targetId is missing", () => {
    const items = [
      { id: "a", sort_order: 1 },
      { id: "b", sort_order: 2 },
    ];
    assert.equal(planItemReorder(items, "a", "up"), null);
    assert.equal(planItemReorder(items, "b", "down"), null);
    assert.equal(planItemReorder(items, "missing", "up"), null);
    assert.equal(planItemReorder([], "a", "up"), null);
  });

  it("does not mutate the input array", () => {
    const items = [
      { id: "a", sort_order: 1 },
      { id: "b", sort_order: 2 },
    ];
    const snapshot = items.map((item) => ({ ...item }));
    planItemReorder(items, "a", "down");
    assert.deepEqual(items, snapshot);
  });
});
