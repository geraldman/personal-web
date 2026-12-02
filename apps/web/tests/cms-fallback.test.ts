import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveWithFallback } from "../src/lib/cms-fallback.ts";

describe("resolveWithFallback", () => {
  const fallback = [{ id: "fallback-1" }];

  it("returns fallbackData when hasSupabaseEnv is false without calling fetcher", async () => {
    let called = false;
    const data = await resolveWithFallback(
      async () => {
        called = true;
        return [{ id: "live-1" }];
      },
      fallback,
      false,
    );

    assert.equal(called, false);
    assert.deepEqual(data, fallback);
  });

  it("returns fallbackData when fetcher rejects", async () => {
    const data = await resolveWithFallback(
      async () => {
        throw new Error("ECONNREFUSED");
      },
      fallback,
      true,
    );

    assert.deepEqual(data, fallback);
  });

  it("returns fetcher result when env exists and fetcher succeeds", async () => {
    const data = await resolveWithFallback(
      async () => [{ id: "live-1" }],
      fallback,
      true,
    );

    assert.deepEqual(data, [{ id: "live-1" }]);
  });
});
