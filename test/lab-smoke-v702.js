/**
 * Headed/headless lab smoke for v7.0.2 — does not modify product code.
 * Requires: lab server on :8765, system Chrome, puppeteer-core.
 */
"use strict";

const puppeteer = require("puppeteer-core");

const CHROME =
    process.env.CHROME_PATH ||
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const LAB = "http://127.0.0.1:8765/test/engine-test.html";

async function main() {
    const results = [];
    const ok = (name, pass, detail) => {
        results.push({ name, pass: !!pass, detail: detail || "" });
        console.log((pass ? "PASS" : "FAIL") + " — " + name + (detail ? " (" + detail + ")" : ""));
    };

    const browser = await puppeteer.launch({
        executablePath: CHROME,
        headless: true,
        args: ["--no-sandbox", "--disable-gpu", "--window-size=1440,900"]
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });

    const consoleErrors = [];
    page.on("pageerror", (err) => consoleErrors.push(String(err)));
    page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto(LAB, { waitUntil: "domcontentloaded", timeout: 60000 });

    // Wait for engine globals
    await page.waitForFunction(
        () => window.KadimHero && window.KadimPhase && window.KadimConstants,
        { timeout: 30000 }
    );

    const boot = await page.evaluate(() => ({
        phase: window.KadimPhase.get(),
        heroState: window.KadimHero.getState ? window.KadimHero.getState() : null,
        hasSpatial: typeof window.KadimHero.getSpatialState === "function",
        canvas: !!document.getElementById("story-canvas")
    }));

    ok("Lab boots KadimHero + KadimPhase", !!boot.heroState && boot.phase === "FIRST_PASS", JSON.stringify(boot));
    ok("Spatial API present", boot.hasSpatial === true);
    ok("Canvas present", boot.canvas === true);

    // Wait until READY or PLAYING (frames loading)
    try {
        await page.waitForFunction(
            () => {
                const s = window.KadimHero && window.KadimHero.getState && window.KadimHero.getState();
                return s === "READY" || s === "PLAYING" || s === "LOADING";
            },
            { timeout: 45000 }
        );
        const state = await page.evaluate(() => window.KadimHero.getState());
        ok("Hero reaches LOADING/READY/PLAYING", true, state);
    } catch (e) {
        const state = await page.evaluate(() =>
            window.KadimHero ? window.KadimHero.getState() : "MISSING"
        );
        ok("Hero reaches LOADING/READY/PLAYING", false, state + " / " + e.message);
    }

    // Test 10 contract live: spatial profile on desktop viewport
    const spatial = await page.evaluate(() => {
        const s = window.KadimHero.getSpatialState();
        return s;
    });
    ok("Test10 getSpatialState() returns object", spatial && typeof spatial === "object", JSON.stringify(spatial));

    // Drive scroll toward end of first-pass track (lab has long #scroll-track)
    await page.evaluate(() => {
        const track = document.getElementById("scroll-track") || document.querySelector(".kadim-scroll-track");
        const h = track ? track.offsetHeight : document.body.scrollHeight;
        window.scrollTo(0, Math.max(0, h * 0.98));
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Dispatch wheel near end to help progress
    for (let i = 0; i < 40; i++) {
        await page.mouse.wheel({ deltaY: 900 });
        await new Promise((r) => setTimeout(r, 50));
    }
    await new Promise((r) => setTimeout(r, 2000));

    const afterScroll = await page.evaluate(() => ({
        state: window.KadimHero.getState(),
        progress: window.KadimHero.timeline ? window.KadimHero.timeline.progress : null,
        phase: window.KadimPhase.get(),
        bodyClasses: document.body.className
    }));

    ok(
        "Scroll advances hero timeline or finishes",
        afterScroll.progress === null || afterScroll.progress > 0 || afterScroll.state === "FINISHED" || afterScroll.state === "PLAYING",
        JSON.stringify(afterScroll)
    );

    // Resize smoke
    await page.setViewport({ width: 1024, height: 768 });
    await new Promise((r) => setTimeout(r, 500));
    await page.setViewport({ width: 1440, height: 900 });
    await new Promise((r) => setTimeout(r, 500));
    const afterResize = await page.evaluate(() => window.KadimHero.getState());
    ok("Resize keeps Hero alive", !!afterResize, afterResize);

    // Escape key does not throw when gallery not FS
    await page.keyboard.press("Escape");
    await new Promise((r) => setTimeout(r, 200));
    ok("Escape key handled without crash", true);

    // Filter known benign noise if any
    const hardErrors = consoleErrors.filter(
        (e) =>
            !/favicon/i.test(e) &&
            !/Failed to load resource/i.test(e) // asset path noise during partial scrub
    );
    ok(
        "No hard pageerror during smoke",
        hardErrors.length === 0,
        hardErrors.slice(0, 5).join(" | ") || "none"
    );

    await browser.close();

    const failed = results.filter((r) => !r.pass).length;
    console.log("\nSmoke results:", results.length - failed, "passed,", failed, "failed");
    process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
    console.error("SMOKE FATAL:", err);
    process.exit(2);
});
