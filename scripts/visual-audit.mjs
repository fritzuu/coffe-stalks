import { spawn } from "node:child_process";
import { chromium } from "playwright";

const PORT = 4173;
const HOST = "127.0.0.1";
const URL = `${"http"}://${HOST}:${PORT}`;
const VIEWPORTS = [
  { name: "desktop-1440x900", width: 1440, height: 900 },
  { name: "mobile-390x844", width: 390, height: 844 },
];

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
  throw new Error(`Preview server did not respond within ${timeoutMs}ms`);
}

async function inspectPage(page, label) {
  return page.evaluate((lbl) => {
    const docEl = document.documentElement;
    const vw = window.innerWidth;
    const horizontalOverflow = docEl.scrollWidth - vw;

    const clippedElements = [];
    const elements = Array.from(
      document.querySelectorAll("h1, h2, h3, button, nav a, nav button")
    );

    const isInsideHorizontalScroller = (node) => {
      let cur = node.parentElement;
      while (cur && cur !== document.body) {
        const style = window.getComputedStyle(cur);
        if (style.overflowX === "auto" || style.overflowX === "scroll") {
          return true;
        }
        cur = cur.parentElement;
      }
      return false;
    };

    for (const el of elements) {
      if (
        el.closest(".maplibregl-marker") ||
        el.classList.contains("kopi-map-pin") ||
        isInsideHorizontalScroller(el)
      ) {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.right > vw + 2 || rect.left < -2) {
        clippedElements.push({
          tag: el.tagName.toLowerCase(),
          text: (el.textContent || "").trim().slice(0, 40),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          vw,
        });
      }
    }

    const nav = document.querySelector("nav[aria-label='Navigasi Utama']");
    const navRect = nav ? nav.getBoundingClientRect() : null;
    const navFits = navRect ? navRect.left >= -1 && navRect.right <= vw + 1 : true;

    return {
      label: lbl,
      vw,
      scrollWidth: docEl.scrollWidth,
      horizontalOverflow,
      clippedCount: clippedElements.length,
      clippedElements: clippedElements.slice(0, 5),
      navFits,
    };
  }, label);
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

    const failures = [];
    const reports = [];

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
      });
      const page = await context.newPage();

      const consoleErrors = [];
      const pageErrors = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (err) => {
        pageErrors.push(err.message);
      });

      await page.goto(URL, { waitUntil: "networkidle" });
      await page.waitForTimeout(350);
      reports.push(await inspectPage(page, `${vp.name}:passport`));

      // Detail + Share Card Studio
      const firstPlace = page.locator("button[aria-label^='Buka detail']").first();
      if ((await firstPlace.count()) > 0) {
        await firstPlace.click();
        await page.waitForTimeout(400);
        reports.push(await inspectPage(page, `${vp.name}:detail`));

        const shareBtn = page.getByRole("button", { name: "Kartu Share" });
        if ((await shareBtn.count()) > 0) {
          await shareBtn.click();
          await page.waitForTimeout(350);
          reports.push(await inspectPage(page, `${vp.name}:share-card`));
          const closeShareBtn = page.getByRole("button", {
            name: "Tutup Collector Card",
          });
          if ((await closeShareBtn.count()) > 0) {
            await closeShareBtn.click();
            await page.waitForTimeout(250);
          }
        }

        const backBtn = page.getByRole("button", { name: "Paspor", exact: true }).first();
        if ((await backBtn.count()) > 0) {
          await backBtn.click();
          await page.waitForTimeout(300);
        }
      }

      // Album tab (closed cover + flipped open page)
      await page.getByRole("button", { name: "Album", exact: true }).click();
      await page.waitForTimeout(400);
      reports.push(await inspectPage(page, `${vp.name}:album-cover`));

      const openBookBtn = page.getByRole("button", { name: "Buka", exact: true });
      if ((await openBookBtn.count()) > 0) {
        await openBookBtn.click();
        await page.waitForTimeout(750);
        reports.push(await inspectPage(page, `${vp.name}:album-open`));
      }

      // Map tab
      await page.getByRole("button", { name: "Peta", exact: true }).click();
      await page.waitForTimeout(450);
      reports.push(await inspectPage(page, `${vp.name}:map`));

      // Insights / Coffee DNA tab
      await page.getByRole("button", { name: "DNA", exact: true }).click();
      await page.waitForTimeout(400);
      reports.push(await inspectPage(page, `${vp.name}:insights`));

      // Capture tab
      await page.getByRole("button", { name: "Cap", exact: true }).click();
      await page.waitForTimeout(400);
      reports.push(await inspectPage(page, `${vp.name}:capture`));

      for (const r of reports.filter((x) => x.label.startsWith(vp.name))) {
        if (r.horizontalOverflow > 0) {
          failures.push(`${r.label}: horizontal overflow ${r.horizontalOverflow}px`);
        }
        if (r.clippedCount > 0) {
          failures.push(`${r.label}: ${r.clippedCount} clipped elements`);
        }
        if (!r.navFits) {
          failures.push(`${r.label}: bottom nav exceeds viewport`);
        }
      }

      if (consoleErrors.length > 0) {
        failures.push(`${vp.name}: console errors: ${consoleErrors.join(" | ")}`);
      }
      if (pageErrors.length > 0) {
        failures.push(`${vp.name}: page errors: ${pageErrors.join(" | ")}`);
      }

      await context.close();
    }

    console.log(JSON.stringify({ reports, failures }, null, 2));
    if (failures.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
