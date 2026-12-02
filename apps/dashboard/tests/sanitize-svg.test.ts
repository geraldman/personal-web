import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { sanitizeSvg } from "../src/lib/media/sanitize-svg.ts";

describe("sanitizeSvg", () => {
  it("rejects non-SVG input", () => {
    const res = sanitizeSvg("<div>hello</div>");
    assert.equal(res.ok, false);
  });

  it("rejects scripts, event handlers, javascript URIs, foreignObject, and external references", () => {
    const payloads = [
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><path d="M0 0"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><a href="javascript:alert(1)"><path d="M0 0"/></a></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><body>hi</body></foreignObject></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://evil.test/x.png"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><use xlink:href="https://evil.test/a.svg#x"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><use href="//evil.test/a.svg#x"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><a href="data:text/html,<script>alert(1)</script>"><rect/></a></svg>',
    ];

    for (const payload of payloads) {
      const res = sanitizeSvg(payload);
      assert.equal(res.ok, false, `expected rejection for: ${payload}`);
    }
  });

  it("accepts clean SVG markup", () => {
    const clean =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24v24H0z" fill="currentColor"/></svg>';
    const res = sanitizeSvg(clean);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.match(res.svg, /^<svg\b/);
    }
  });
});
