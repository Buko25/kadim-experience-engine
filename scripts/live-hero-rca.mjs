/**
 * RCA pass 2 — deeper attribution
 * A) Immediate blocker for target-not-ready (mutually exclusive)
 * B) What the 6 active loads are doing (network vs post-download decode)
 * C) Time-budget of successful loads (network vs decode) via CDP
 * D) Abort / cache / ImageBitmap facts
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const URL = process.env.KADIM_LIVE_URL || "https://kadimmuhabbetler.com.tr/eserler/";
const OUT = path.resolve("scripts/live-hero-rca-result.json");

function pct(n, d) {
  return d > 0 ? +((100 * n) / d).toFixed(1) : 0;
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
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");

  /** url -> latest network phases */
  const byUrl = new Map();
  const cdpAgg = {
    requests: 0,
    finished: 0,
    failed: 0,
    canceled: 0,
    fromCache: 0,
    encoded: 0,
    netMs: [],
  };

  cdp.on("Network.requestWillBeSent", (e) => {
    if (!/\.webp(\?|$)/i.test(e.request.url)) return;
    cdpAgg.requests++;
    byUrl.set(e.request.url, {
      id: e.requestId,
      url: e.request.url,
      tReq: e.timestamp,
      tResp: null,
      tEnd: null,
      fromCache: false,
      canceled: false,
      failed: false,
      finished: false,
      encoded: 0,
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

  cdp.on("Network.responseReceived", (e) => {
    for (const v of byUrl.values()) {
      if (v.id === e.requestId) v.tResp = e.timestamp;
    }
  });

  cdp.on("Network.loadingFinished", (e) => {
    for (const v of byUrl.values()) {
      if (v.id === e.requestId) {
        v.tEnd = e.timestamp;
        v.finished = true;
        v.encoded = e.encodedDataLength || 0;
        cdpAgg.finished++;
        cdpAgg.encoded += v.encoded;
        if (v.tReq != null && v.tEnd != null) {
          cdpAgg.netMs.push((v.tEnd - v.tReq) * 1000);
        }
      }
    }
  });

  cdp.on("Network.loadingFailed", (e) => {
    for (const v of byUrl.values()) {
      if (v.id === e.requestId) {
        v.failed = true;
        v.canceled = !!e.canceled;
        cdpAgg.failed++;
        if (e.canceled) cdpAgg.canceled++;
      }
    }
  });

  await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForFunction(
    () => {
      const s = window.KadimHero?.getState?.();
      return s === "READY" || s === "PLAYING" || s === "PAUSED";
    },
    { timeout: 120000 }
  );

  await page.evaluate(() => {
    const hero = window.KadimHero;
    const rca = (window.__kadimRca2 = {
      samples: 0,
      notReady: 0,
      // A) immediate blocker
      A: {
        sliding_window_eviction: 0,
        network_download: 0, // target state=loading AND bytes not finished (CDP/RT)
        webp_decode: 0, // target state=loading AND response finished, awaiting load
        network_error: 0,
        browser_cache: 0, // loading from cache (served from cache)
        concurrent_load_limit: 0, // empty + queued + activeLoads>=max
        prioritization: 0, // empty + queued + activeLoads<max + not front
        scheduler: 0, // empty + queued + capacity + front but not started
        abort_reloading: 0, // loading after recent abort on same index
        imagebitmap: 0,
        other: 0,
      },
      // B) when concurrent_limit: what are active slots doing?
      activeBusy: {
        network: 0,
        decode: 0,
        unknown: 0,
        count: 0,
      },
      // C) load lifecycle
      loads: {
        started: 0,
        completed: 0,
        aborted: 0,
        errored: 0,
        netMs: [],
        decodeMs: [],
        totalMs: [],
        cacheHits: 0,
      },
      everLoadedMissing: 0,
      neverLoaded: 0,
      // D) distance of target vs current (lag)
      lagSum: 0,
      // facts
      imageBitmapUsed: /createImageBitmap/.test(String(hero.loadFrame)),
    });

    const NativeImage = window.Image;
    window.Image = function () {
      const img = new NativeImage();
      const desc = Object.getOwnPropertyDescriptor(
        HTMLImageElement.prototype,
        "src"
      );
      Object.defineProperty(img, "src", {
        configurable: true,
        enumerable: true,
        get() {
          return desc.get.call(this);
        },
        set(url) {
          if (url) {
            const t0 = performance.now();
            rca.loads.started++;
            queueMicrotask(() => {
              for (let i = 0; i < hero.frameSlots.length; i++) {
                if (hero.frameSlots[i].image === img) {
                  hero.frameSlots[i]._rca2 = {
                    t0,
                    url,
                    aborted: false,
                    netDoneAt: null,
                    index: i,
                  };
                }
              }
            });
            img.addEventListener(
              "load",
              () => {
                const t1 = performance.now();
                rca.loads.completed++;
                rca.loads.totalMs.push(t1 - t0);
                for (let i = 0; i < hero.frameSlots.length; i++) {
                  const s = hero.frameSlots[i];
                  if (s.image === img && s._rca2) {
                    const netDone = s._rca2.netDoneAt;
                    if (netDone != null) {
                      rca.loads.netMs.push(netDone - t0);
                      rca.loads.decodeMs.push(t1 - netDone);
                    }
                  }
                }
              },
              { once: true }
            );
            img.addEventListener(
              "error",
              () => {
                rca.loads.errored++;
              },
              { once: true }
            );
          }
          return desc.set.call(this, url);
        },
      });
      return img;
    };
    window.Image.prototype = NativeImage.prototype;

    const origCancel = hero.cancelFrameLoad.bind(hero);
    hero.cancelFrameLoad = function (slot) {
      if (slot?.state === "loading") {
        rca.loads.aborted++;
        if (slot._rca2) slot._rca2.aborted = true;
      }
      return origCancel(slot);
    };

    // Expose helper for Node to push CDP net-done signals via evaluate
    window.__kadimMarkNetDone = function (absUrl, fromCache) {
      const hero = window.KadimHero;
      for (let i = 0; i < hero.frameSlots.length; i++) {
        const s = hero.frameSlots[i];
        if (!s?._rca2 || s.state !== "loading") continue;
        const u = s._rca2.url;
        const abs = new URL(u, location.href).href;
        if (abs === absUrl || u === absUrl || absUrl.endsWith(u.replace(/^\//, ""))) {
          if (s._rca2.netDoneAt == null) {
            s._rca2.netDoneAt = performance.now();
            s._rca2.fromCache = !!fromCache;
            if (fromCache) rca.loads.cacheHits++;
          }
        }
      }
    };

    window.__kadimClassifyTick = function (netByUrl) {
      // netByUrl: { absUrl: { finished, fromCache, failed, canceled } }
      if (!window.__kadimRcaActive) return;

      const hero = window.KadimHero;
      rca.samples++;
      const target = hero.timeline?.targetFrame ?? -1;
      if (target < 0) return;

      const slot = hero.frameSlots[target];
      if (!slot) return;
      if (hero.getReadyImage(target)) return;

      rca.notReady++;
      rca.lagSum += Math.abs(target - (hero.currentFrame || 0));
      if (slot.everLoaded) rca.everLoadedMissing++;
      else rca.neverLoaded++;

      const range = hero.getWindowRange(hero._windowCenter || target);
      const inWindow = target >= range.windowMin && target <= range.windowMax;
      const q = hero.loadQueue.indexOf(target);
      const active = hero.activeLoads;
      const maxC = hero.storyConfig.maxConcurrentLoads;
      const url = hero.buildFrameUrl(target);
      const abs = new URL(url, location.href).href;
      const net = netByUrl[abs] || netByUrl[url] || null;

      let bucket = "other";

      if (!inWindow) {
        bucket = "sliding_window_eviction";
      } else if (slot.state === "failed") {
        bucket = "network_error";
      } else if (slot.state === "loading") {
        if (slot._rca2?.aborted) {
          bucket = "abort_reloading";
        } else if (slot._rca2?.fromCache || net?.fromCache) {
          if (slot._rca2?.netDoneAt != null || net?.finished) {
            bucket = "browser_cache"; // cache hit, still decoding
          } else {
            bucket = "browser_cache";
          }
        } else if (slot._rca2?.netDoneAt != null || net?.finished) {
          bucket = "webp_decode";
        } else {
          bucket = "network_download";
        }
      } else if (slot.state === "empty") {
        if (q === -1) {
          bucket = "prioritization";
        } else if (active >= maxC) {
          bucket = "concurrent_load_limit";
          // Inspect what active loaders are doing
          rca.activeBusy.count++;
          for (let i = 0; i < hero.frameSlots.length; i++) {
            const s = hero.frameSlots[i];
            if (s.state !== "loading") continue;
            const u2 = s._rca2?.url ? new URL(s._rca2.url, location.href).href : null;
            const n2 = u2 ? netByUrl[u2] : null;
            if (s._rca2?.netDoneAt != null || n2?.finished) rca.activeBusy.decode++;
            else if (n2 || s._rca2) rca.activeBusy.network++;
            else rca.activeBusy.unknown++;
          }
        } else if (q > 0) {
          bucket = "prioritization";
        } else {
          bucket = "scheduler";
        }
      } else if (slot.state === "ready" && slot.image && !slot.image.complete) {
        bucket = "webp_decode";
      }

      rca.A[bucket]++;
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
    window.__kadimRcaActive = true;
  });

  // Drive scroll from Node; sample classification every step + rAF burst
  const durationMs = 22000;
  const steps = 220;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const y = Math.round(scrollMeta.heroEndY * eased);
    await page.evaluate((yy) => window.scrollTo(0, yy), y);

    // Mark finished downloads into page
    const finishedSnapshot = [];
    for (const [url, meta] of byUrl.entries()) {
      if (meta.finished || meta.fromCache) {
        finishedSnapshot.push({
          url,
          fromCache: meta.fromCache,
          finished: meta.finished,
        });
      }
    }
    if (finishedSnapshot.length) {
      await page.evaluate((items) => {
        for (const it of items) {
          window.__kadimMarkNetDone(it.url, it.fromCache);
        }
      }, finishedSnapshot);
    }

    // Build net map for classifier
    const netMap = {};
    for (const [url, meta] of byUrl.entries()) {
      netMap[url] = {
        finished: meta.finished,
        fromCache: meta.fromCache,
        failed: meta.failed,
        canceled: meta.canceled,
      };
    }

    // Multiple samples per step to catch decode windows
    for (let s = 0; s < 4; s++) {
      await page.evaluate((m) => window.__kadimClassifyTick(m), netMap);
      await page.waitForTimeout(durationMs / steps / 4);
    }
  }

  await page.evaluate(() => {
    window.__kadimRcaActive = false;
  });

  const pageRca = await page.evaluate(() => {
    const r = window.__kadimRca2;
    const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
    const p95 = (a) => {
      if (!a.length) return null;
      const s = [...a].sort((x, y) => x - y);
      return s[Math.min(s.length - 1, Math.floor(0.95 * (s.length - 1)))];
    };
    return {
      samples: r.samples,
      notReady: r.notReady,
      A: r.A,
      activeBusy: r.activeBusy,
      everLoadedMissing: r.everLoadedMissing,
      neverLoaded: r.neverLoaded,
      avgLag: r.notReady ? r.lagSum / r.notReady : 0,
      imageBitmapUsed: r.imageBitmapUsed,
      loads: {
        started: r.loads.started,
        completed: r.loads.completed,
        aborted: r.loads.aborted,
        errored: r.loads.errored,
        cacheHits: r.loads.cacheHits,
        netMsAvg: avg(r.loads.netMs),
        netMsP95: p95(r.loads.netMs),
        decodeMsAvg: avg(r.loads.decodeMs),
        decodeMsP95: p95(r.loads.decodeMs),
        totalMsAvg: avg(r.loads.totalMs),
        totalMsP95: p95(r.loads.totalMs),
        decodeSampleN: r.loads.decodeMs.length,
      },
      end: {
        state: window.KadimHero.getState(),
        current: window.KadimHero.currentFrame,
        target: window.KadimHero.timeline.targetFrame,
        loaded: window.KadimHero.uniqueLoadedCount,
        active: window.KadimHero.activeLoads,
        queue: window.KadimHero.loadQueue.length,
        center: window.KadimHero._windowCenter,
      },
      config: {
        windowRadius: window.KadimHero.storyConfig.windowRadius,
        maxConcurrent: window.KadimHero.storyConfig.maxConcurrentLoads,
      },
    };
  });

  const n = pageRca.notReady || 1;
  const A = pageRca.A;

  // User-facing mutually exclusive % (immediate blocker)
  const attribution = {
    Network: pct(A.network_download + A.network_error, n),
    "Browser cache": pct(A.browser_cache, n),
    "WebP decode": pct(A.webp_decode, n),
    ImageBitmap: pct(A.imagebitmap, n),
    "Sliding window eviction": pct(A.sliding_window_eviction, n),
    Scheduler: pct(A.scheduler, n),
    "Concurrent load limit": pct(A.concurrent_load_limit, n),
    "Abort policy": pct(A.abort_reloading, n),
    Prioritization: pct(A.prioritization, n),
    Other: pct(A.other, n),
  };

  // Normalize
  const sum = Object.values(attribution).reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 100) >= 0.2) {
    attribution.Other = pct(
      Math.max(0, A.other + (n - Object.values(A).reduce((x, y) => x + y, 0))),
      n
    );
    // force fix drift on Other
    const sum2 = Object.values(attribution).reduce((a, b) => a + b, 0);
    attribution.Other = +((attribution.Other + (100 - sum2)).toFixed(1));
  }

  // When blocked on concurrent limit, why are slots busy?
  const busyN =
    pageRca.activeBusy.network +
    pageRca.activeBusy.decode +
    pageRca.activeBusy.unknown;
  const concurrentBusySplit = {
    network: pct(pageRca.activeBusy.network, busyN || 1),
    decode: pct(pageRca.activeBusy.decode, busyN || 1),
    unknown: pct(pageRca.activeBusy.unknown, busyN || 1),
  };

  // Effective causal blend:
  // concurrent_limit samples inherit the busy-split of active loaders
  // e.g. if 70% concurrent and those are 90% network → add 63% to network causal
  const concPct = attribution["Concurrent load limit"];
  const causal = {
    Network: +(
      attribution.Network +
      (concPct * concurrentBusySplit.network) / 100
    ).toFixed(1),
    "Browser cache": attribution["Browser cache"],
    "WebP decode": +(
      attribution["WebP decode"] +
      (concPct * concurrentBusySplit.decode) / 100
    ).toFixed(1),
    ImageBitmap: attribution.ImageBitmap,
    "Sliding window eviction": attribution["Sliding window eviction"],
    Scheduler: attribution.Scheduler,
    "Concurrent load limit": 0, // redistributed into network/decode
    "Abort policy": attribution["Abort policy"],
    Prioritization: attribution.Prioritization,
    Other: +(
      attribution.Other +
      (concPct * concurrentBusySplit.unknown) / 100
    ).toFixed(1),
  };

  const causalSum = Object.values(causal).reduce((a, b) => a + b, 0);
  if (Math.abs(causalSum - 100) >= 0.2) {
    causal.Other = +((causal.Other + (100 - causalSum)).toFixed(1));
  }

  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const p95 = (a) => {
    if (!a.length) return null;
    const s = [...a].sort((x, y) => x - y);
    return s[Math.min(s.length - 1, Math.floor(0.95 * (s.length - 1)))];
  };

  // Time budget on completed loads (page-side where netDone marked)
  const loadBudget = pageRca.loads;
  const budgetParts = {
    networkShare: null,
    decodeShare: null,
  };
  if (loadBudget.netMsAvg != null && loadBudget.decodeMsAvg != null) {
    const t = loadBudget.netMsAvg + loadBudget.decodeMsAvg;
    if (t > 0) {
      budgetParts.networkShare = pct(loadBudget.netMsAvg, t);
      budgetParts.decodeShare = pct(loadBudget.decodeMsAvg, t);
    }
  }

  const result = {
    url: URL,
    testedAt: new Date().toISOString(),
    method:
      "22s scrub · per-step classify · CDP Network finish marks · concurrent busy split",
    config: pageRca.config,
    facts: {
      imageBitmapUsed: pageRca.imageBitmapUsed,
      browserCacheHitsCDP: cdpAgg.fromCache,
      abortCancelRate: pct(cdpAgg.canceled, cdpAgg.requests),
      webpRequests: cdpAgg.requests,
      webpFinished: cdpAgg.finished,
      webpCanceled: cdpAgg.canceled,
      cdpNetMsAvg: avg(cdpAgg.netMs),
      cdpNetMsP95: p95(cdpAgg.netMs),
      encodedMB: +(cdpAgg.encoded / 1048576).toFixed(2),
      neverLoadedShareOfNotReady: pct(pageRca.neverLoaded, n),
      everLoadedThenMissing: pct(pageRca.everLoadedMissing, n),
      avgLagFrames: +pageRca.avgLag.toFixed(1),
    },
    immediateBlockerPercent: attribution,
    concurrentSlotsBusyWith: concurrentBusySplit,
    causalPercent_redistributed: causal,
    successfulLoadTimeBudget: {
      ...budgetParts,
      netMsAvg: loadBudget.netMsAvg,
      decodeMsAvg: loadBudget.decodeMsAvg,
      totalMsAvg: loadBudget.totalMsAvg,
      sampleN: loadBudget.decodeSampleN,
      note: "decode = Image load event after CDP/network finish mark",
    },
    raw: pageRca,
    interpretation: null,
  };

  // Pick root cause narrative from causal %
  const ranked = Object.entries(causal).sort((a, b) => b[1] - a[1]);
  result.interpretation = {
    primary: ranked[0],
    secondary: ranked[1],
    ranked,
    doNotChangeWindowYet:
      attribution["Sliding window eviction"] < 5
        ? "Target is almost never outside the window (window tracks target). Increasing windowRadius alone does not address the dominant blocker until concurrent/network capacity is understood."
        : "Target frequently outside window — window size/look-ahead may be warranted.",
  };

  fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
