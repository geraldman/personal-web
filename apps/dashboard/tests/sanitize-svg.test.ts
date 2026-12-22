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
      '<svg xmlns="http://www.w3.org/2000/svg"><image href="data:image/svg+xml;base64,PHN2Zz4="/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><a href="&#x6a;avascript:alert(1)"><path d="M0 0"/></a></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><a href="java&#x09;script&colon;alert(1)"><path d="M0 0"/></a></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><a href="&#100;&#97;&#116;&#97;:image/svg+xml,<svg/>"><path d="M0 0"/></a></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><a href="&amp;#x6a;avascript:alert(1)"><path d="M0 0"/></a></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><svg:script>alert(1)</svg:script></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><x:foreignObject><body/></x:foreignObject></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><set attributeName="onmouseover" to="alert(1)"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><a:animate attributeName="href" values="javascript:alert(1)"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><animateTransform attributeName="transform"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><animateMotion path="M0 0"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><style>@import url("https://evil.test/x.css");</style><path d="M0 0"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><style>.a{fill:url(https://evil.test/x.svg#a);}</style><path d="M0 0"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><style>.a{background:url(data:image/svg+xml;base64,PHN2Zz4=);}</style><path d="M0 0"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><path style="fill:url(https://evil.test/x.svg#a)" d="M0 0"/></svg>',
      '<svg/onload="alert(1)"><path d="M0 0"/></svg>',
    ];

    for (const payload of payloads) {
      const res = sanitizeSvg(payload);
      assert.equal(res.ok, false, `expected rejection for: ${payload}`);
    }
  });

  it("accepts clean SVG markup including local fragment references", () => {
    const clean =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><linearGradient id="g"><stop offset="0%"/></linearGradient></defs><style>.icon{fill:url(#g);}</style><path class="icon" d="M0 0h24v24H0z" fill="currentColor" data-name="layer"/></svg>';
    const res = sanitizeSvg(clean);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.match(res.svg, /^<svg\b/);
      assert.equal(res.svg, clean);
    }
  });
});
