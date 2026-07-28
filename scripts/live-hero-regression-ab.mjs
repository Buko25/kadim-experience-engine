/**
 * Regression A/B — identical live WebP assets + identical timeline progress input.
 * Drive KadimHero.updateTimeline(progress) directly (not Bridge scroll mapping)
 * so a2f7354 needs no API grafts. Isolates preload/render differences.
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const URL = process.env.KADIM_LIVE_URL || "https://kadimmuhabbetler.com.tr/eserler/";
const OUT = path.resolve("scripts/live-hero-regression-result.json");
const ROOT = path.resolve(".");

function gitShow(ref) {
  return execSync(`git show ${ref}:js/modules/kadim.hero.js`, {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
}

function pct(n, d) {
  return d > 0 ? +((100 * n) / d).toFixed(1) : 0;
}

async function runVariant(browser, label, heroSource) {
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
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");

  const cdpAgg = { requests: 0, finished: 0, canceled: 0, failed: 0 };
  const open = new Map();

  cdp.on("Network.requestWillBeSent", (e) => {
    if (!/\.webp(\?|$)/i.test(e.request.url)) return;
    cdpAgg.requests++;
    open.set(e.requestId, true);
  });
  cdp.on("Network.loadingFinished", (e) => {
    if (!open.has(e.requestId)) return;
    cdpAgg.finished++;
    open.delete(e.requestId);
  });
  cdp.on("Network.loadingFailed", (e) => {
    if (!open.has(e.requestId)) return;
    open.delete(e.requestId);
    cdpAgg.failed++;
    if (e.canceled) cdpAgg.canceled++;
  });

  await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 90000 });

  const probe = await page.evaluate(() => {
    const h = window.KadimHero;
    const rel = h && String(h.releaseFrame);
    return {
      exists: !!h,
      hasUpdateTimeline: typeof h?.updateTimeline === "function",
      hasSticky: typeof h?.getStickyRange === "function",
      hasEnsure: typeof h?.ensureTargetHasSlot === "function",
      neverEvictCurrent: !!(rel && rel.includes("currentFrame")),
      windowRadius: h?.storyConfig?.windowRadius,
      maxConcurrent: h?.storyConfig?.maxConcurrentLoads,
      frameCount: h?.storyConfig?.frameCount,
      stickyExtra: h?.storyConfig?.stickyInFlightExtra ?? null,
    };
  });

  if (!probe.exists || !probe.hasUpdateTimeline) {
    await context.close();
    return { label, error: "inject failed", probe };
  }

  try {
    await page.waitForFunction(
      () => {
        const s = window.KadimHero?.getState?.();
        return s === "READY" || s === "PLAYING" || s === "PAUSED";
      },
      { timeout: 120000 }
    );
  } catch {
    await context.close();
    return { label, error: "hero not ready", probe };
  }

  // Silence Bridge scroll driver interference during scripted timeline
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

  await page.waitForTimeout(500);

  const durationMs = 22000;
  const steps = 220;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const easedRaw = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    // Cap below 1.0 so finish()/pin does not freeze mid-comparison
    const eased = Math.min(0.98, easedRaw);
    await page.evaluate((progress) => {
      const hero = window.KadimHero;
      // Identical timeline input across variants
      if (hero.getState && hero.getState() === "FINISHED") {
        // allow pre-P0/HEAD finish lock — soft reopen if method exists
        if (typeof hero.setState === "function" && hero.sceneStates?.PLAYING) {
          try {
            hero.state = hero.sceneStates.PLAYING;
          } catch (_) {}
        }
      }
      hero.updateTimeline(progress);
      window.__regSample();
    }, eased);
    await page.waitForTimeout(durationMs / steps);
    // 3 extra samples between steps
    for (let s = 0; s < 3; s++) {
      await page.evaluate(() => window.__regSample());
      await page.waitForTimeout(durationMs / steps / 6);
    }
  }

  const pageM = await page.evaluate(() => {
    const r = window.__reg;
    const hero = window.KadimHero;
    const sorted = [...r.lag].sort((a, b) => a - b);
    const at = (q) =>
      sorted.length
        ? sorted[Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1)))]
        : null;
    const avg = sorted.length
      ? sorted.reduce((a, b) => a + b, 0) / sorted.length
      : null;
    return {
      samples: r.samples,
      notReady: r.notReady,
      notReadyPct: r.samples ? +((100 * r.notReady) / r.samples).toFixed(1) : null,
      lagP50: at(0.5),
      lagP95: at(0.95),
      lagAvg: avg != null ? +avg.toFixed(2) : null,
      paintedAdvances: r.paintedAdvances,
      longTaskCount: r.longTasks.length,
      longTaskMax: r.longTasks.length ? +Math.max(...r.longTasks).toFixed(1) : 0,
      longTaskSum: +r.longTasks.reduce((a, b) => a + b, 0).toFixed(1),
      end: {
        state: hero.getState?.(),
        current: hero.currentFrame,
        target: hero.timeline?.targetFrame,
        loaded: hero.uniqueLoadedCount,
        active: hero.activeLoads,
      },
    };
  });

  await context.close();

  return {
    label,
    probe,
    abortRate: pct(cdpAgg.canceled, cdpAgg.requests),
    cdp: cdpAgg,
    playback: pageM,
  };
}

async function main() {
  const early = gitShow("a2f7354");
  const head = gitShow("2e755e7");
  const wt = fs.readFileSync(path.resolve("js/modules/kadim.hero.js"), "utf8");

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

  const variants = [];
  variants.push(
    await runVariant(browser, "B 2e755e7 HEAD committed (live-like) FIRST", head)
  );
  variants.push(
    await runVariant(
      browser,
      "A a2f7354 (2026-07-11 earliest same 407 WebP assets) SECOND",
      early
    )
  );
  variants.push(
    await runVariant(browser, "C working-tree P0 sticky (uncommitted) THIRD", wt)
  );

  await browser.close();

  const report = {
    testedAt: new Date().toISOString(),
    url: URL,
    method:
      "Identical live WebP + identical updateTimeline(eased progress) 22s/220 steps — preload isolation",
    gitFacts: {
      day1: "e759abb 2026-07-10 — sliding window + abort-on-release (272 JPG)",
      firstSameAssets: "a2f7354 2026-07-11 — 407 WebP; preload fn hashes == e759abb",
      neverEvict: "ff14d46 2026-07-23 — releaseFrame skips currentFrame",
      headEqualsFf14Preload: "2e755e7 preload hashes == ff14d46",
      p0Sticky: "working tree only — not in HEAD",
    },
    variants,
  };

  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
