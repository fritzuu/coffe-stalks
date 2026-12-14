import { spawn } from "node:child_process";
import { chromium } from "playwright";

const PORT = 4175;
const HOST = "127.0.0.1";
const URL = `${"http"}://${HOST}:${PORT}`;

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Preview server timeout");
}

async function auditSlop(page, screenName) {
  return page.evaluate((name) => {
    const all = Array.from(document.querySelectorAll("main *, nav *, [role='dialog'] *"));
    let pillCount = 0;
    let roundedCardCount = 0;
    let nestedCardCount = 0;
    let glassBlurCount = 0;
    let svgIconCount = 0;
    const fontSizes = new Set();

    const isCardLike = (el) => {
      const s = getComputedStyle(el);
      const r = parseFloat(s.borderTopLeftRadius) || 0;
      const rect = el.getBoundingClientRect();
      const hasBorderOrShadow =
        parseFloat(s.borderTopWidth) > 0 || (s.boxShadow && s.boxShadow !== "none");
      return r >= 16 && rect.width >= 120 && rect.height >= 60 && hasBorderOrShadow;
    };

    for (const el of all) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const s = getComputedStyle(el);
      const r = parseFloat(s.borderTopLeftRadius) || 0;

      if (el.tagName.toLowerCase() === "svg") {
        svgIconCount += 1;
        continue;
      }

      if (r >= 999 && rect.height <= 42 && rect.height >= 16) {
        pillCount += 1;
      }

      if (isCardLike(el)) {
        roundedCardCount += 1;
        let parent = el.parentElement;
        while (parent && parent !== document.body) {
          if (isCardLike(parent)) {
            nestedCardCount += 1;
            break;
          }
          parent = parent.parentElement;
        }
      }

      if (s.backdropFilter && s.backdropFilter !== "none") {
        glassBlurCount += 1;
      }

      const text = Array.from(el.childNodes)
        .filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())
        .map((n) => n.textContent?.trim())
        .join("");
      if (text) {
        fontSizes.add(Math.round(parseFloat(s.fontSize)));
      }
    }

    return {
      screen: name,
      pillCount,
      roundedCardCount,
      nestedCardCount,
      glassBlurCount,
      svgIconCount,
      distinctFontSizes: Array.from(fontSizes).sort((a, b) => a - b),
    };
  }, screenName);
}

async function run() {
  const server = spawn(
    "npx",
    ["vite", "preview", "--port", String(PORT), "--host", HOST],
    { stdio: "ignore" }
  );

  let browser;
  try {
    await waitForServer(URL);
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();

    const results = [];
    await page.goto(URL, { waitUntil: "networkidle" });
    await page.waitForTimeout(450);
    results.push(await auditSlop(page, "cover"));

    await page.getByRole("button", { name: "Buka Buku", exact: true }).click();
    await page.waitForTimeout(450);
    results.push(await auditSlop(page, "index"));

    const firstPlace = page.locator("button[aria-label^='Buka halaman']").first();
    if ((await firstPlace.count()) > 0) {
      await firstPlace.click();
      await page.waitForTimeout(450);
      results.push(await auditSlop(page, "album-page"));

      await page.getByRole("button", { name: "Kartu Share" }).click();
      await page.waitForTimeout(350);
      results.push(await auditSlop(page, "share-card"));
      await page.getByRole("button", { name: "Tutup Collector Card" }).click();
      await page.waitForTimeout(250);
    }

    await page.getByRole("button", { name: "Stempel", exact: true }).click();
    await page.waitForTimeout(450);
    results.push(await auditSlop(page, "stamp-sheet"));

    await page.getByRole("button", { name: "Kolofon & DNA" }).click();
    await page.waitForTimeout(450);
    results.push(await auditSlop(page, "colophon-dna"));

    await page.getByRole("button", { name: "Cap", exact: true }).click();
    await page.waitForTimeout(450);
    results.push(await auditSlop(page, "capture"));

    console.log(JSON.stringify(results, null, 2));
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
