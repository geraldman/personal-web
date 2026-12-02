import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { triggerRevalidate } from "../src/lib/revalidate.ts";

describe("triggerRevalidate", () => {
  it("sends Bearer secret and JSON tags and returns ok: true on 200", async () => {
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;

    const result = await triggerRevalidate(["projects", "skills"], {
      webSiteUrl: "https://geraldmanurung.site/",
      secret: "top-secret",
      fetchImpl: async (url, init) => {
        capturedUrl = String(url);
        capturedInit = init;
        return new Response(JSON.stringify({ revalidated: ["projects", "skills"] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    });

    assert.deepEqual(result, { ok: true });
    assert.equal(capturedUrl, "https://geraldmanurung.site/api/revalidate");
    assert.equal(capturedInit?.method, "POST");
    assert.deepEqual(capturedInit?.headers, {
      Authorization: "Bearer top-secret",
      "Content-Type": "application/json",
    });
    assert.equal(capturedInit?.body, JSON.stringify({ tags: ["projects", "skills"] }));
  });

  it("returns ok: false with warning when fetch rejects", async () => {
    const result = await triggerRevalidate(["certificates"], {
      webSiteUrl: "https://geraldmanurung.site",
      secret: "top-secret",
      fetchImpl: async () => {
        throw new Error("ECONNREFUSED");
      },
    });

    assert.equal(result.ok, false);
    assert.match(result.warning ?? "", /ECONNREFUSED/);
  });

  it("returns ok: false with warning when response is 500", async () => {
    const result = await triggerRevalidate(["about"], {
      webSiteUrl: "https://geraldmanurung.site",
      secret: "top-secret",
      fetchImpl: async () => new Response("Internal Error", { status: 500 }),
    });

    assert.equal(result.ok, false);
    assert.match(result.warning ?? "", /500/);
  });

  it("returns ok: false with warning when webSiteUrl or secret is missing", async () => {
    const noUrl = await triggerRevalidate(["profile"], {
      webSiteUrl: "",
      secret: "top-secret",
    });
    assert.equal(noUrl.ok, false);
    assert.match(noUrl.warning ?? "", /WEB_SITE_URL|REVALIDATE_SECRET/);

    const noSecret = await triggerRevalidate(["profile"], {
      webSiteUrl: "https://geraldmanurung.site",
      secret: "",
    });
    assert.equal(noSecret.ok, false);
    assert.match(noSecret.warning ?? "", /WEB_SITE_URL|REVALIDATE_SECRET/);
  });
});
