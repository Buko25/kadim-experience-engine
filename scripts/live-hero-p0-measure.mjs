/**
 * P0 measure: inject local kadim.hero.js into live /eserler/ and compare RCA metrics.
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const URL = process.env.KADIM_LIVE_URL || "https://kadimmuhabbetler.com.tr/eserler/";
const HERO_JS = path.resolve("js/modules/kadim.hero.js");
const OUT = path.resolve("scripts/live-hero-p0-measure-result.json");

const BASELINE = {
  // From prior live RCA / perf (pre-P0), Decision 036 era
  abortRate: 33.3,
  targetNotReady: 73.0, // first perf pass notReadyRatio; RCA2 used 602/880=68.4% — use stated sprint target baseline
  targetNotReadyRca: 68.4, // 602/880 from last RCA
  lagP95: 322,
  longTaskMax: 220,
  longTaskSum: 776,
  smoothness: "not-cinematic",
};

function pct(n, d) {
  return d > 0 ? +((100 * n) / d).toFixed(1) : 0;
}

async function main() {
  const heroSource = fs.readFileSync(HERO_JS, "utf8");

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

  // Inject optimized Hero over live CDN/host copy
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

  const cdpAgg = {
    requests: 0,
    finished: 0,
    failed: 0,
    canceled: 0,
    fromCache: 0,
  };
  const byUrl = new Map();

  cdp.on("Network.requestWillBeSent", (e) => {
    if (!/\.webp(\?|$)/i.test(e.request.url)) return;
    cdpAgg.requests++;
    byUrl.set(e.request.url, {
      id: e.requestId,
      finished: false,
      fromCache: false,
      canceled: false,
    });
  });
  cdp.on("Network.requestServedFromCache", (e) => {
    for (const v of byUrl.values()) {
      if (v.id === e.requestId) {
        v.fromCache = true;
        cdpAgg.fromCache++;
      }
    }
  });
  cdp.on("Network.loadingFinished", (e) => {
    for (const v of byUrl.values()) {
      if (v.id === e.requestId) {
        v.finished = true;
        cdpAgg.finished++;
      }
    }
  });
  cdp.on("Network.loadingFailed", (e) => {
    for (const v of byUrl.values()) {
      if (v.id === e.requestId) {
        cdpAgg.failed++;
        if (e.canceled) {
          v.canceled = true;
          cdpAgg.canceled++;
        }
      }
    }
  });

  await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 90000 });

  // Confirm injection
  const injected = await page.evaluate(() => {
    const h = window.KadimHero;
    return {
      hasSticky: typeof h?.getStickyRange === "function",
      hasEnsure: typeof h?.ensureTargetHasSlot === "function",
      stickyExtra: h?.storyConfig?.stickyInFlightExtra ?? null,
      windowRadius: h?.storyConfig?.windowRadius ?? null,
    };
  });

  await page.waitForFunction(
    () => {
      const s = window.KadimHero?.getState?.();
      return s === "READY" || s === "PLAYING" || s === "PAUSED";
    },
    { timeout: 120000 }
  );

  if (!injected.hasSticky || !injected.hasEnsure) {
    console.error("P0 hero injection failed", injected);
    process.exit(2);
  }

  await page.evaluate(() => {
    const hero = window.KadimHero;
    const m = (window.__kadimP0 = {
      samples: 0,
      notReady: 0,
      lag: [],
      longTasks: [],
      A: {
        network_download: 0,
        webp_decode: 0,
        concurrent_load_limit: 0,
        sliding_window_eviction: 0,
        other: 0,
      },
    });

    try {
      const po = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          m.longTasks.push(e.duration);
        }
      });
      po.observe({ type: "longtask", buffered: true });
    } catch (_) {}

    window.__kadimP0Tick = function (netMap) {
      if (!window.__kadimP0Active) return;
      m.samples++;
      const target = hero.timeline?.targetFrame ?? -1;
      if (target < 0) return;
      const slot = hero.frameSlots[target];
      if (!slot) return;

      const lag = Math.abs(target - (hero.currentFrame || 0));
      m.lag.push(lag);

      if (hero.getReadyImage(target)) return;
      m.notReady++;

      const range = hero.getWindowRange(hero._windowCenter || target);
      const inWindow = target >= range.windowMin && target <= range.windowMax;
      const q = hero.loadQueue.indexOf(target);
      const active = hero.activeLoads;
      const maxC = hero.storyConfig.maxConcurrentLoads;

      if (!inWindow) m.A.sliding_window_eviction++;
      else if (slot.state === "loading") m.A.network_download++;
      else if (slot.state === "empty" && q !== -1 && active >= maxC)
        m.A.concurrent_load_limit++;
      else m.A.other++;
    };
  });

  const scrollMeta = await page.evaluate(() => {
    const h = window.KadimHero;
    const max = Math.max(
      0,
      (document.documentElement.scrollHeight || 0) - window.innerHeight
    );
    let lo = 0;
    let hi = Math.min(max, 8000);
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      window.scrollTo(0, mid);
      const p = h.progressFromHeroScroll();
      if (p < 0.98) lo = mid;
      else hi = mid;
    }
    window.scrollTo(0, 0);
    return { heroEndY: Math.round(hi) };
  });

  await page.waitForTimeout(600);
  await page.evaluate(() => {
    window.__kadimP0Active = true;
  });

  const durationMs = 22000;
  const steps = 220;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const y = Math.round(scrollMeta.heroEndY * eased);
    await page.evaluate((yy) => window.scrollTo(0, yy), y);

    const netMap = {};
    for (const [url, meta] of byUrl.entries()) {
      netMap[url] = meta;
    }

    for (let s = 0; s < 4; s++) {
      await page.evaluate((m) => window.__kadimP0Tick(m), netMap);
      await page.waitForTimeout(durationMs / steps / 4);
    }
  }

  await page.evaluate(() => {
    window.__kadimP0Active = false;
  });

  const pageM = await page.evaluate(() => {
    const m = window.__kadimP0;
    const hero = window.KadimHero;
    const p95 = (a) => {
      if (!a.length) return null;
      const s = [...a].sort((x, y) => x - y);
      return s[Math.min(s.length - 1, Math.floor(0.95 * (s.length - 1)))];
    };
    const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
    return {
      samples: m.samples,
      notReady: m.notReady,
      notReadyRatio: m.samples ? m.notReady / m.samples : null,
      lagP50: p95(m.lag) != null ? [...m.lag].sort((a, b) => a - b)[Math.floor(0.5 * (m.lag.length - 1))] : null,
      lagP95: p95(m.lag),
      lagAvg: avg(m.lag),
      longTaskCount: m.longTasks.length,
      longTaskMax: m.longTasks.length ? Math.max(...m.longTasks) : 0,
      longTaskSum: m.longTasks.reduce((a, b) => a + b, 0),
      buckets: m.A,
      end: {
        state: hero.getState(),
        current: hero.currentFrame,
        target: hero.timeline.targetFrame,
        loaded: hero.uniqueLoadedCount,
        active: hero.activeLoads,
        stickyExtra: hero.storyConfig.stickyInFlightExtra,
      },
    };
  });

  const abortRate = pct(cdpAgg.canceled, cdpAgg.requests);
  const notReadyPct = pct(pageM.notReady, pageM.samples);

  const smoothness =
    notReadyPct < 15 && (pageM.lagP95 ?? 999) < 30
      ? "cinematic-ok"
      : notReadyPct < 30 && (pageM.lagP95 ?? 999) < 80
        ? "acceptable"
        : "not-cinematic";

  const result = {
    testedAt: new Date().toISOString(),
    url: URL,
    injected,
    method: "Live page + route-fulfill local kadim.hero.js (P0) · 22s eased scrub",
    baseline: BASELINE,
    measured: {
      abortRate,
      targetNotReady: notReadyPct,
      lagP95: pageM.lagP95,
      lagP50: pageM.lagP50,
      lagAvg: pageM.lagAvg,
      longTaskMax: pageM.longTaskMax,
      longTaskSum: pageM.longTaskSum,
      longTaskCount: pageM.longTaskCount,
      smoothness,
      cdp: cdpAgg,
      page: pageM,
    },
    successCriteria: {
      abortRate: {
        target: "<10%",
        before: BASELINE.abortRate,
        after: abortRate,
        pass: abortRate < 10,
      },
      targetNotReady: {
        target: "<15%",
        before: BASELINE.targetNotReady,
        after: notReadyPct,
        pass: notReadyPct < 15,
      },
    },
    comparison: {
      abortRate: `${BASELINE.abortRate}% → ${abortRate}%`,
      targetNotReady: `${BASELINE.targetNotReady}% → ${notReadyPct}%`,
      lagP95: `${BASELINE.lagP95} → ${pageM.lagP95}`,
      longTaskMax: `${BASELINE.longTaskMax} → ${pageM.longTaskMax}`,
      longTaskSum: `${BASELINE.longTaskSum} → ${pageM.longTaskSum}`,
      smoothness: `${BASELINE.smoothness} → ${smoothness}`,
    },
  };

  fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  await browser.close();

  if (!result.successCriteria.abortRate.pass || !result.successCriteria.targetNotReady.pass) {
    process.exitCode = 3;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
