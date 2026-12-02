import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { handleRevalidateRequest } from "../src/lib/revalidate-handler.ts";

describe("handleRevalidateRequest", () => {
  it("rejects missing or wrong Authorization header with 401", async () => {
    const calls: Array<{ tag: string; opts: { expire?: number } }> = [];
    const revalidateTagFn = (tag: string, opts: { expire?: number }) => {
      calls.push({ tag, opts });
    };

    const noAuth = await handleRevalidateRequest(
      new Request("https://geraldmanurung.site/api/revalidate", {
        method: "POST",
        body: JSON.stringify({ tags: ["projects"] }),
      }),
      { secret: "correct-secret", revalidateTagFn },
    );
    assert.equal(noAuth.status, 401);

    const wrongAuth = await handleRevalidateRequest(
      new Request("https://geraldmanurung.site/api/revalidate", {
        method: "POST",
        headers: { Authorization: "Bearer wrong-secret" },
        body: JSON.stringify({ tags: ["projects"] }),
      }),
      { secret: "correct-secret", revalidateTagFn },
    );
    assert.equal(wrongAuth.status, 401);
    assert.equal(calls.length, 0);
  });

  it("rejects empty or unknown tags with 400", async () => {
    const revalidateTagFn = () => {};

    const empty = await handleRevalidateRequest(
      new Request("https://geraldmanurung.site/api/revalidate", {
        method: "POST",
        headers: { Authorization: "Bearer s3cr3t" },
        body: JSON.stringify({ tags: [] }),
      }),
      { secret: "s3cr3t", revalidateTagFn },
    );
    assert.equal(empty.status, 400);

    const unknown = await handleRevalidateRequest(
      new Request("https://geraldmanurung.site/api/revalidate", {
        method: "POST",
        headers: { Authorization: "Bearer s3cr3t" },
        body: JSON.stringify({ tags: ["unknown"] }),
      }),
      { secret: "s3cr3t", revalidateTagFn },
    );
    assert.equal(unknown.status, 400);
  });

  it("revalidates valid tags with { expire: 0 } and returns 200", async () => {
    const calls: Array<{ tag: string; opts: { expire?: number } }> = [];
    const res = await handleRevalidateRequest(
      new Request("https://geraldmanurung.site/api/revalidate", {
        method: "POST",
        headers: {
          Authorization: "Bearer s3cr3t",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ tags: ["projects", "skills"] }),
      }),
      {
        secret: "s3cr3t",
        revalidateTagFn: (tag, opts) => {
          calls.push({ tag, opts });
        },
      },
    );

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { revalidated: ["projects", "skills"] });
    assert.deepEqual(calls, [
      { tag: "projects", opts: { expire: 0 } },
      { tag: "skills", opts: { expire: 0 } },
    ]);
  });
});
