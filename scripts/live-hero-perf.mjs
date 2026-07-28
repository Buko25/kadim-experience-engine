/**
 * Live Hero playback — dual pass (slow cinematic + fast stress)
 * Uses installed Chrome channel to reduce headless rAF throttling.
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const URL = process.env.KADIM_LIVE_URL || "https://kadimmuhabbetler.com.tr/eserler/";
const OUT = path.resolve("scripts/live-hero-perf-result.json");

function pct(arr, q) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))];
}
function avg(arr) {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
}

async function runPass(page, cdp, name, { durationMs, steps, targetY, burst }) {
  const net = { webp: 0, webpFail: 0, webpMs: [], webpBytes: 0 };
  const timing = new Map();

  const onSent = (e) => {
    if (/\.webp(\?|$)/i.test(e.request.url)) {
      net.webp++;
      timing.set(e.requestId, e.timestamp);
    }
  };
  const onFin = (e) => {
    const t0 = timing.get(e.requestId);
    if (t0 == null) return;
    net.webpMs.push((e.timestamp - t0) * 1000);
    net.webpBytes += e.encodedDataLength || 0;
    timing.delete(e.requestId);
  };
  const onFail = (e) => {
    if (timing.has(e.requestId)) {
      net.webpFail++;
      timing.delete(e.requestId);
    }
  };

  cdp.on("Network.requestWillBeSent", onSent);
  cdp.on("Network.loadingFinished", onFin);
  cdp.on("Network.loadingFailed", onFail);

  await page.evaluate(() => {
    const p = (window.__kadimPerf = window.__kadimPerf || {});
    p.pass = {
      raf: [],
      lag: [],
      notReady: 0,
      samples: 0,
      jumps: 0,
      jumpSum: 0,
      lastFrame: -1,
      longTasks: [],
    };
    p.scrubActive = true;

    if (!p._ltObs) {
      try {
        p._ltObs = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (window.__kadimPerf.pass) {
              window.__kadimPerf.pass.longTasks.push({
                d: e.duration,
                t: e.startTime,
              });
            }
          }
        });
        p._ltObs.observe({ type: "longtask", buffered: true });
      } catch (_) {}
    }

    if (p._rafId) cancelAnimationFrame(p._rafId);
    let last = performance.now();
    const tick = (now) => {
      const pass = window.__kadimPerf.pass;
      const dt = now - last;
      last = now;
      if (window.__kadimPerf.scrubActive && pass) {
        if (dt > 0 && dt < 250) pass.raf.push(dt);
        const hero = window.KadimHero;
        if (hero?.timeline) {
          const target = hero.timeline.targetFrame;
          const current = hero.currentFrame;
          const ready =
            typeof hero.getReadyImage === "function"
              ? !!hero.getReadyImage(target)
              : true;
          pass.samples++;
          pass.lag.push(Math.abs(target - current));
          if (!ready) pass.notReady++;
          if (pass.lastFrame >= 0) {
            const j = Math.abs(target - pass.lastFrame);
            if (j > 2) {
              pass.jumps++;
              pass.jumpSum += j;
            }
          }
          pass.lastFrame = target;
        }
      }
      window.__kadimPerf._rafId = requestAnimationFrame(tick);
    };
    window.__kadimPerf._rafId = requestAnimationFrame(tick);
  });

  // Reset scroll start
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const y = Math.round(targetY * eased);
    await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: "instant" }), y);
    await page.waitForTimeout(durationMs / steps);
  }

  if (burst) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await page.evaluate((yy) => window.scrollTo(0, yy), targetY);
    await page.waitForTimeout(600);
  }

  await page.evaluate(() => {
    window.__kadimPerf.scrubActive = false;
  });

  const playback = await page.evaluate(() => {
    const pass = window.__kadimPerf.pass;
    const hero = window.KadimHero;
    const fps = pass.raf.map((d) => 1000 / d);
    const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
    const min = (a) => (a.length ? Math.min(...a) : null);
    const pct = (a, q) => {
      if (!a.length) return null;
      const s = [...a].sort((x, y) => x - y);
      return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))];
    };
    return {
      rafN: pass.raf.length,
      fpsAvg: avg(fps),
      fpsMin: min(fps),
      fpsP5: pct(fps, 0.05),
      fpsP50: pct(fps, 0.5),
      fpsP95: pct(fps, 0.95),
      dtP95: pct(pass.raf, 0.95),
      dtMax: min(pass.raf) != null ? Math.max(...pass.raf) : null,
      lagAvg: avg(pass.lag),
      lagP50: pct(pass.lag, 0.5),
      lagP95: pct(pass.lag, 0.95),
      lagMax: pass.lag.length ? Math.max(...pass.lag) : null,
      notReadyRatio: pass.samples ? pass.notReady / pass.samples : null,
      jumpEvents: pass.jumps,
      jumpAvg: pass.jumps ? pass.jumpSum / pass.jumps : 0,
      longTasks: pass.longTasks.length,
      longTaskMax: pass.longTasks.length ? Math.max(...pass.longTasks.map((x) => x.d)) : 0,
      longTaskSum: pass.longTasks.reduce((a, b) => a + b.d, 0),
      end: {
        state: hero?.getState?.(),
        progress: hero?.timeline?.progress,
        current: hero?.currentFrame,
        target: hero?.timeline?.targetFrame,
        loaded: hero?.uniqueLoadedCount,
        preloadDone: !!hero?.preloadCompleted,
        activeLoads: hero?.activeLoads,
        queue: hero?.loadQueue?.length,
      },
    };
  });

  cdp.off("Network.requestWillBeSent", onSent);
  cdp.off("Network.loadingFinished", onFin);
  cdp.off("Network.loadingFailed", onFail);

  return {
    name,
    durationMs,
    steps,
    targetY,
    playback,
    network: {
      webpRequests: net.webp,
      webpFail: net.webpFail,
      webpBytesMB: +(net.webpBytes / (1024 * 1024)).toFixed(2),
      webpAvgMs: avg(net.webpMs),
      webpP95Ms: pct(net.webpMs, 0.95),
      webpMaxMs: net.webpMs.length ? Math.max(...net.webpMs) : null,
    },
  };
}

async function main() {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: [
      "--disable-dev-shm-usage",
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Performance.enable");

  // Nudge animation frame rate in headless
  try {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  } catch (_) {}

  const tNav = Date.now();
  await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 90000 });
  const navMs = Date.now() - tNav;

  await page.waitForFunction(
    () => {
      const s = window.KadimHero?.getState?.();
      return s === "READY" || s === "PLAYING" || s === "PAUSED";
    },
    { timeout: 120000 }
  );

  const boot = await page.evaluate(() => {
    const h = window.KadimHero;
    return {
      bridge: document.querySelector("#kadim-experience-root")?.dataset?.kadimBridge,
      state: h.getState(),
      loaded: h.uniqueLoadedCount,
      frames: h.storyConfig.frameCount,
      bootstrapReady: h.bootstrapReady,
      maxConcurrent: h.storyConfig.maxConcurrentLoads,
      // window config if present
      windowRadius: h.storyConfig.windowRadius ?? h.storyConfig.loadWindow ?? null,
      storyConfigKeys: Object.keys(h.storyConfig || {}),
    };
  });

  // Discover hero scroll distance via progress mapping
  const scrollMeta = await page.evaluate(() => {
    const h = window.KadimHero;
    let y = 0;
    const max = Math.max(
      0,
      (document.documentElement.scrollHeight || 0) - window.innerHeight
    );
    // binary-ish find scrollY where progress ~ 0.98
    let lo = 0,
      hi = Math.min(max, 8000);
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      window.scrollTo(0, mid);
      const p =
        typeof h.progressFromHeroScroll === "function"
          ? h.progressFromHeroScroll()
          : 0;
      if (p < 0.98) lo = mid;
      else hi = mid;
    }
    y = hi;
    window.scrollTo(0, 0);
    return { max, heroEndY: Math.round(y), ih: window.innerHeight };
  });

  await page.waitForTimeout(1500);

  const slow = await runPass(page, cdp, "slow-cinematic", {
    durationMs: 22000,
    steps: 220,
    targetY: scrollMeta.heroEndY,
    burst: false,
  });

  await page.waitForTimeout(1000);

  const fast = await runPass(page, cdp, "fast-stress", {
    durationMs: 6000,
    steps: 60,
    targetY: scrollMeta.heroEndY,
    burst: true,
  });

  const metrics = await cdp.send("Performance.getMetrics");
  const metricMap = Object.fromEntries(metrics.metrics.map((m) => [m.name, m.value]));

  // User-eye verdict helpers
  const verdictFor = (pass) => {
    const lagP95 = pass.playback.lagP95 ?? 0;
    const notReady = pass.playback.notReadyRatio ?? 0;
    const fpsP50 = pass.playback.fpsP50 ?? 0;
    if (lagP95 <= 2 && notReady < 0.05) return "cinematic-ok";
    if (lagP95 <= 8 && notReady < 0.15) return "acceptable-with-skips";
    return "not-cinematic";
  };

  const result = {
    url: URL,
    testedAt: new Date().toISOString(),
    method:
      "Playwright + Chrome channel + CDP Network/Performance + in-page rAF/longtask (headless; FPS may be conservative)",
    navMs,
    boot,
    scrollMeta,
    passes: { slow, fast },
    chromeMetrics: {
      JSHeapUsedMB: +(metricMap.JSHeapUsedSize / 1048576).toFixed(2),
      LayoutDuration: metricMap.LayoutDuration,
      RecalcStyleDuration: metricMap.RecalcStyleDuration,
      ScriptDuration: metricMap.ScriptDuration,
      TaskDuration: metricMap.TaskDuration,
    },
    verdict: {
      slow: verdictFor(slow),
      fast: verdictFor(fast),
    },
  };

  fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
