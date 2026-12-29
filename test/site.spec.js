import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

const site = JSON.parse(readFileSync(new URL("../src/site.json", import.meta.url), "utf8"));
const PAGES = ["/", "/404.html", ...site.projects.map((project) => `/work/${project.id}.html`)];
const VIEWS = [
  { name: "desktop, light", width: 1280, height: 800, colorScheme: "light" },
  { name: "tablet, light", width: 768, height: 1024, colorScheme: "light" },
  { name: "small phone, dark", width: 320, height: 640, colorScheme: "dark" },
];

for (const path of PAGES) {
  for (const { name, width, height, colorScheme } of VIEWS) {
    test(`${path} on ${name}: no errors, no sideways scrolling, accessible`, async ({ page }) => {
      const problems = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => { if (message.type() === "error") problems.push(message.text()); });
      page.on("response", (response) => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      expect(problems).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
    });
  }
}

test("every internal link, image and in-page anchor exists", async ({ page, request }) => {
  const targets = new Set();
  for (const path of PAGES) {
    await page.goto(path);
    for (const url of await page.locator("a[href], img[src]").evaluateAll((all) => all.map((el) => el.href || el.src))) {
      if (new URL(url).origin === new URL(page.url()).origin) targets.add(url);
    }
  }
  expect(targets.size).toBeGreaterThan(15);
  for (const target of targets) {
    const { pathname, hash } = new URL(target);
    const response = await request.get(pathname);
    expect(response.status(), target).toBe(200);
    if (hash) expect(await response.text(), target).toContain(`id="${hash.slice(1)}"`);
  }
});

test("an unknown address shows the not-found page", async ({ page }) => {
  const response = await page.goto("/nothing-here");
  expect(response.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page doesn't exist");
});

// The homepage receipt repeats the calculator's formula, so the two must always agree.
for (const [wait, trips] of [[60, 2], [0, 1], [135, 3], [300, 10]]) {
  test(`receipt agrees with the real calculator: ${wait} min, ${trips} trips`, async ({ page }) => {
    await page.goto("/");
    await page.locator("#wait").fill(String(wait));
    await page.locator("#trips").fill(String(trips));
    const receipt = (await page.locator("#total").innerText()).replace(/\D/g, "");

    await page.goto("/sporteli-cost-calculator/");
    await page.locator("#tq").fill(String(wait));
    while (Number(await page.locator("#vO").innerText()) !== trips) {
      await page.locator(Number(await page.locator("#vO").innerText()) < trips ? "#vp" : "#vm").click();
    }
    expect((await page.locator("#tot").innerText()).replace(/\D/g, "")).toBe(receipt);
  });
}

test("the receipt works from the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.locator("#wait").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#waitOut")).toHaveText("1 h 5 min");
});

test("the homepage is complete without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("#total")).toHaveText("1,867 lek");
  await context.close();
});

test("images reserve the right space, so pages do not jump while loading", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    for (const image of await page.locator("img").all()) {
      const { src, declared, real } = await image.evaluate(async (el) => {
        el.loading = "eager";
        await el.decode();
        return { src: el.src, declared: el.getAttribute("width") / el.getAttribute("height"), real: el.naturalWidth / el.naturalHeight };
      });
      expect(Math.abs(declared - real), src).toBeLessThan(0.02);
    }
  }
});

test("the stated number of tests matches each project", async () => {
  // CodePath creates 14 lesson tests from one definition.
  const extra = { "codepath-albanian": 13 };
  for (const { repo, tests } of site.projects) {
    const spec = readFileSync(new URL(`../../${repo}/test/app.spec.js`, import.meta.url), "utf8");
    expect(spec.match(/^\s*test\(/gm).length + (extra[repo] ?? 0), repo).toBe(tests);
  }
});
