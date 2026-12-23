import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "e2e-screenshots");
const CAPTURE_SCREENSHOTS = process.env.CAPTURE_E2E_SCREENSHOTS === "true";

const ROUTES = [
  { name: "home", path: "/" },
  { name: "about", path: "/about" },
  { name: "projects", path: "/projects" },
  { name: "certificates", path: "/certificates" },
  { name: "blog", path: "/blog" },
  { name: "blog-post", path: "/blog/digital-forensic-writeup" },
] as const;

const VIEWPORTS = [
  { label: "desktop", width: 1440, height: 900 },
  { label: "mobile", width: 375, height: 812 },
] as const;

function isIgnoredConsoleError(text: string): boolean {
  return (
    text.includes("/_vercel/insights") ||
    text.includes("Failed to load resource") && text.includes("status of 404")
  );
}

function trackErrors(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const brokenInternalResponses: string[] = [];

  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  page.on("console", (msg) => {
    if (msg.type() === "error" && !isIgnoredConsoleError(msg.text())) {
      consoleErrors.push(msg.text());
    }
  });

  page.on("response", (response) => {
    const url = response.url();
    const status = response.status();
    if (
      status >= 400 &&
      url.startsWith("http://127.0.0.1") &&
      !url.includes("/_vercel/insights") &&
      !url.includes("/assets/images/")
    ) {
      brokenInternalResponses.push(`${status} ${url}`);
    }
  });

  return { pageErrors, consoleErrors, brokenInternalResponses };
}

test.beforeAll(() => {
  if (CAPTURE_SCREENSHOTS) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }
});

for (const route of ROUTES) {
  test(`renders ${route.path} cleanly across desktop and mobile with zero overflow`, async ({
    page,
  }) => {
    const { pageErrors, consoleErrors, brokenInternalResponses } =
      trackErrors(page);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const response = await page.goto(route.path, {
        waitUntil: "domcontentloaded",
      });

      expect(response?.status(), `HTTP status for ${route.path}`).toBe(200);
      await expect(page.locator("main#main-content")).toBeVisible();
      await page.waitForTimeout(250);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(
        overflow,
        `Horizontal overflow on ${route.path} at ${vp.width}x${vp.height}`,
      ).toBe(false);

      if (CAPTURE_SCREENSHOTS) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `${route.name}-${vp.label}.png`),
        });
      }
    }

    expect(pageErrors, `Uncaught page errors on ${route.path}`).toEqual([]);
    expect(consoleErrors, `Console errors on ${route.path}`).toEqual([]);
    expect(
      brokenInternalResponses,
      `Broken internal requests on ${route.path}`,
    ).toEqual([]);
  });
}

test("navbar keeps 52px height, aligned active underline, and scrolls to top on tab navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/about", { waitUntil: "load" });

  const aboutMetrics = await page.evaluate(() => {
    const header = document.querySelector("header");
    const activeLine = document.querySelector("[data-nav-active-line]");
    if (!header || !activeLine) return null;
    const hr = header.getBoundingClientRect();
    const ar = activeLine.getBoundingClientRect();
    return {
      headerHeight: hr.height,
      headerBottom: hr.bottom,
      activeBottom: ar.bottom,
    };
  });

  expect(aboutMetrics).not.toBeNull();
  expect(aboutMetrics?.headerHeight).toBe(52);
  expect(aboutMetrics?.activeBottom).toBe(aboutMetrics?.headerBottom);

  await page.evaluate(() => window.scrollTo(0, 700));
  await page.locator('header nav[aria-label="Primary"] a[href="/"]').click();
  await page.waitForURL((url) => url.pathname === "/");
  await page.waitForTimeout(150);

  const homeMetrics = await page.evaluate(() => {
    const header = document.querySelector("header");
    const activeLine = document.querySelector("[data-nav-active-line]");
    return {
      scrollY: window.scrollY,
      headerHeight: header?.getBoundingClientRect().height ?? 0,
      headerBottom: header?.getBoundingClientRect().bottom ?? 0,
      activeBottom: activeLine?.getBoundingClientRect().bottom ?? 0,
    };
  });

  expect(homeMetrics.scrollY).toBe(0);
  expect(homeMetrics.headerHeight).toBe(52);
  expect(homeMetrics.activeBottom).toBe(homeMetrics.headerBottom);
});

test("core stack popover and projects custom stack dropdown work end to end", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "load" });

  const skillButton = page
    .locator('button[aria-expanded][aria-label*="project"]')
    .first();
  await expect(skillButton).toBeVisible();
  await skillButton.scrollIntoViewIfNeeded();
  await skillButton.click();

  await expect(skillButton).toHaveAttribute("aria-expanded", "true");
  const popoverRegion = page.locator('div[role="region"][aria-label^="Projects using "]');
  await expect(popoverRegion).toBeVisible();

  await page.goto("/projects", { waitUntil: "load" });
  const stackTrigger = page.locator("#projects-stack-filter");
  await expect(stackTrigger).toBeVisible();
  await stackTrigger.click();

  const listbox = page.locator('div[role="listbox"][aria-label="Filter projects by technology"]');
  await expect(listbox).toBeVisible();

  const firstStackOption = listbox.locator('button[role="option"]').nth(1);
  await expect(firstStackOption).toBeVisible();
  await firstStackOption.click();

  await expect(listbox).toBeHidden();
  await expect(stackTrigger).not.toHaveAttribute("data-selected-tech", "");

  await page.keyboard.press("Escape");
});

test("hero image clears its loading skeleton once loaded", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "networkidle" });

  const heroImageState = await page.evaluate(() => {
    const heroImg = document.querySelector<HTMLImageElement>("main section img");
    if (!heroImg) return null;
    const wrapper = heroImg.parentElement;
    return {
      complete: heroImg.complete,
      hasSkeleton: Boolean(wrapper?.querySelector("[data-image-skeleton]")),
    };
  });

  expect(heroImageState).not.toBeNull();
  expect(heroImageState?.complete).toBe(true);
  expect(heroImageState?.hasSkeleton).toBe(false);
});

test("hero renders live role typewriter and above-the-fold trust stats on desktop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "load" });

  const hero = page.locator("main section").first();
  await expect(hero.locator("[data-role-typewriter]")).toBeVisible();
  await expect(hero.locator(".sr-only")).toContainText(
    "Software & Security Engineer",
  );

  const heroStats = hero.locator("dl dd");
  await expect(heroStats.first()).toBeVisible();
  expect(await heroStats.count()).toBeGreaterThanOrEqual(4);

  const firstStatBox = await heroStats.first().boundingBox();
  expect(firstStatBox).not.toBeNull();
  expect(
    (firstStatBox?.y ?? Number.POSITIVE_INFINITY) + (firstStatBox?.height ?? 0),
  ).toBeLessThanOrEqual(900);
});

test("project details overlay uses side-by-side desktop layout and stacked mobile layout", async ({
  page,
}) => {
  const openFirstProject = async () => {
    const projectButton = page
      .locator('#projects button[aria-label^="View details for "]')
      .first();
    await expect(projectButton).toBeVisible();
    await projectButton.scrollIntoViewIfNeeded();
    await projectButton.click();

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(300);
    return dialog;
  };

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "load" });

  const desktopDialog = await openFirstProject();
  const desktopMedia = desktopDialog.locator("img").first();
  const desktopDesc = desktopDialog.locator("[data-project-description-scroll]");

  await expect(desktopMedia).toBeVisible();
  await expect(desktopDesc).toBeVisible();

  const desktopMediaBox = await desktopMedia.boundingBox();
  const desktopDescBox = await desktopDesc.boundingBox();
  const desktopPanelBox = await desktopDialog
    .locator(".apple-surface")
    .boundingBox();

  expect(desktopMediaBox).not.toBeNull();
  expect(desktopDescBox).not.toBeNull();
  expect(desktopPanelBox).not.toBeNull();
  expect(desktopDescBox!.x).toBeGreaterThan(desktopMediaBox!.x);
  expect(desktopPanelBox!.y).toBeGreaterThanOrEqual(0);
  expect(desktopPanelBox!.y + desktopPanelBox!.height).toBeLessThanOrEqual(900);

  const hasOuterOverflow = await desktopDialog
    .locator(".overlay-scrollbar")
    .first()
    .evaluate((el) => el.scrollHeight > el.clientHeight + 1);
  expect(hasOuterOverflow).toBe(false);

  await page.keyboard.press("Escape");
  await expect(desktopDialog).toBeHidden();

  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(150);

  const mobileDialog = await openFirstProject();
  const mobileMedia = mobileDialog.locator("img").first();
  const mobileDesc = mobileDialog.locator("[data-project-description-scroll]");

  await expect(mobileMedia).toBeVisible();
  await expect(mobileDesc).toBeVisible();

  const mobileMediaBox = await mobileMedia.boundingBox();
  const mobileDescBox = await mobileDesc.boundingBox();

  expect(mobileMediaBox).not.toBeNull();
  expect(mobileDescBox).not.toBeNull();
  expect(mobileDescBox!.y).toBeGreaterThanOrEqual(
    mobileMediaBox!.y + mobileMediaBox!.height - 1,
  );

  const mobileOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(mobileOverflow).toBe(false);
});
