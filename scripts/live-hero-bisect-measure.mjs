/**
 * Playback experiment measure — inject hero.js from git ref or file.
 * Usage:
 *   node scripts/live-hero-bisect-measure.mjs <git-ref> [label]
 *   node scripts/live-hero-bisect-measure.mjs --file <path> [label]
 * Exit 0 = GOOD, exit 2 = BAD, exit 1 = error
 *
 * Playback-primary: BAD if lagP95>=30 OR notReadyPct>=15
 */
import { chromium } from "playwright";
import { execSync } from "child_process";
import fs from "fs";
import path from "path";

const URL = process.env.KADIM_LIVE_URL || "https://kadimmuhabbetler.com.tr/eserler/";
const ROOT = path.resolve(".");
const args = process.argv.slice(2);

let REF = null;
let FILE = null;
let LABEL = null;

if (args[0] === "--file") {
  FILE = args[1];
  LABEL = args[2] || path.basename(FILE);
} else {
  REF = args[0];
  LABEL = args[1] || REF;
}

if (!REF && !FILE) {
  console.error("Usage: node scripts/live-hero-bisect-measure.mjs <git-ref>|--file <path> [label]");
  process.exit(1);
}

function loadHeroSource() {
  if (FILE) return fs.readFileSync(path.resolve(FILE), "utf8");
  return execSync(`git show ${REF}:js/modules/kadim.hero.js`, {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
}

function classify(m) {
  const bad = (m.lagP95 ?? 0) >= 30 || (m.notReadyPct ?? 0) >= 15;
  return bad ? "BAD" : "GOOD";
}

async function main() {
  let heroSource;
  try {
    heroSource = loadHeroSource();
  } catch (e) {
    console.error(JSON.stringify({ ref: REF || FILE, error: "load failed", detail: String(e) }));
    process.exit(1);
  }

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: [
      "--disable-dev-shm-usage",
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });

  await context.route("**/kadim.hero.js*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/javascript; charset=utf-8",
      body: heroSource,
    });
  });

  const page = await context.newPage();
  await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 90000 });

  const ok = await page.evaluate(() => typeof window.KadimHero?.updateTimeline === "function");
  if (!ok) {
    await browser.close();
    console.error(JSON.stringify({ ref: REF || FILE, label: LABEL, error: "inject failed" }));
    process.exit(1);
  }

  await page.waitForFunction(
    () => {
      const s = window.KadimHero?.getState?.();
      return s === "READY" || s === "PLAYING" || s === "PAUSED";
    },
    { timeout: 120000 }
  );

  await page.evaluate(() => {
    window.__kadimBridgeHeroBooted = true;
    const hero = window.KadimHero;
    window.__reg = {
      samples: 0,
      notReady: 0,
      lag: [],
      longTasks: [],
      paintedAdvances: 0,
      lastPainted: -1,
    };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__reg.longTasks.push(e.duration);
      }).observe({ type: "longtask", buffered: true });
    } catch (_) {}

    window.__regSample = function () {
      const r = window.__reg;
      r.samples++;
      const target = hero.timeline?.targetFrame ?? -1;
      const current = hero.currentFrame ?? -1;
      if (target < 0) return;
      r.lag.push(Math.abs(target - current));
      if (current !== r.lastPainted && current >= 0) {
        r.paintedAdvances++;
        r.lastPainted = current;
      }
      if (!hero.getReadyImage(target)) r.notReady++;
    };
  });

  await page.waitForTimeout(400);

  const durationMs = 22000;
  const steps = 220;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const easedRaw = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const eased = Math.min(0.98, easedRaw);
    await page.evaluate((progress) => {
      const hero = window.KadimHero;
      if (hero.getState && hero.getState() === "FINISHED" && hero.sceneStates?.PLAYING) {
        try {
          hero.state = hero.sceneStates.PLAYING;
        } catch (_) {}
      }
      hero.updateTimeline(progress);
      window.__regSample();
    }, eased);
    await page.waitForTimeout(durationMs / steps);
    for (let s = 0; s < 3; s++) {
      await page.evaluate(() => window.__regSample());
      await page.waitForTimeout(durationMs / steps / 6);
    }
  }

  const metrics = await page.evaluate(() => {
    const r = window.__reg;
    const sorted = [...r.lag].sort((a, b) => a - b);
    const at = (q) =>
      sorted.length
        ? sorted[Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1)))]
        : null;
    return {
      samples: r.samples,
      notReady: r.notReady,
      notReadyPct: r.samples ? +((100 * r.notReady) / r.samples).toFixed(1) : null,
      lagP95: at(0.95),
      lagP50: at(0.5),
      paintedAdvances: r.paintedAdvances,
      longTaskCount: r.longTasks.length,
      longTaskSum: +r.longTasks.reduce((a, b) => a + b, 0).toFixed(1),
      longTaskMax: r.longTasks.length ? +Math.max(...r.longTasks).toFixed(1) : 0,
    };
  });

  await browser.close();

  const verdict = classify(metrics);
  const row = {
    ref: REF || FILE,
    label: LABEL,
    verdict,
    metrics,
    thresholds: { lagP95: 30, notReadyPct: 15 },
  };

  const outDir = path.resolve("scripts/bisect-results");
  fs.mkdirSync(outDir, { recursive: true });
  const safe = String(LABEL).replace(/[^a-zA-Z0-9._-]/g, "_");
  fs.writeFileSync(path.join(outDir, `${safe}.json`), JSON.stringify(row, null, 2));
  console.log(JSON.stringify(row, null, 2));
  process.exit(verdict === "BAD" ? 2 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
