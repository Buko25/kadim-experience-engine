/**
 * Kadim — Hero reverse scrub virtual tests (Node, no browser)
 * Run: node test/hero-reverse.spec.js
 */

"use strict";

var passed = 0;
var failed = 0;

function assert(cond, msg) {
    if (cond) {
        passed++;
        console.log("  PASS:", msg);
    } else {
        failed++;
        console.error("  FAIL:", msg);
    }
}

function clampReverseWheelDelta(deltaY, innerHeight, maxStep) {
    var sensitivity = Math.max(420, innerHeight * 0.75);
    var raw = deltaY / sensitivity;
    var step = typeof maxStep === "number" ? maxStep : 0.025;
    return Math.max(-step, Math.min(step, raw));
}

function progressToFrameIndex(progress, frameCount) {
    var clamped = Math.max(0, Math.min(1, progress));
    return Math.round(clamped * (frameCount - 1));
}

console.log("\n[TEST] Reverse wheel clamp (fast tick cannot jump to frame 0)");

(function () {
    var maxStep = 0.025;
    var h = 900;
    var hugeUp = clampReverseWheelDelta(-2000, h, maxStep);
    assert(hugeUp === -maxStep, "huge up wheel clamped to -" + maxStep);

    var progress = 1;
    var frames = 407;
    var startFrame = progressToFrameIndex(progress, frames);
    progress = Math.max(0, Math.min(1, progress + hugeUp));
    var nextFrame = progressToFrameIndex(progress, frames);
    var jump = startFrame - nextFrame;

    assert(startFrame === 406, "start at last frame 406");
    assert(jump <= 11, "single tick jumps at most ~10 frames, got " + jump);
    assert(nextFrame >= 395, "after one fast tick still near end, got " + nextFrame);
})();

console.log("\n[TEST] Many small ticks reverse smoothly end→start");

(function () {
    var maxStep = 0.025;
    var h = 900;
    var progress = 1;
    var frames = 407;
    var prevFrame = progressToFrameIndex(progress, frames);
    var maxJump = 0;
    var ticks = 0;

    while (progress > 0.001 && ticks < 500) {
        var d = clampReverseWheelDelta(-80, h, maxStep);
        progress = Math.max(0, Math.min(1, progress + d));
        var frame = progressToFrameIndex(progress, frames);
        var jump = Math.abs(prevFrame - frame);
        if (jump > maxJump) maxJump = jump;
        prevFrame = frame;
        ticks++;
    }

    assert(ticks > 30, "needs many ticks to reach start (got " + ticks + ")");
    assert(maxJump <= 12, "no single-tick frame jump > 12 (got " + maxJump + ")");
    assert(progressToFrameIndex(progress, frames) === 0, "ends at frame 0");
})();

console.log("\n[TEST] updateTimeline blocked while reverse active (logic contract)");

(function () {
    var hero = {
        _reverseScrubActive: true,
        _destroyed: false,
        initialized: true,
        timeline: { progress: 1, targetFrame: 406 },
        updateTimeline: function (progress) {
            if (this._destroyed || !this.initialized) return;
            if (this._reverseScrubActive) return;
            this.timeline.progress = progress;
        }
    };

    hero.updateTimeline(0);
    assert(hero.timeline.progress === 1, "progress stays 1 when reverse active");

    hero._reverseScrubActive = false;
    hero.updateTimeline(0.5);
    assert(hero.timeline.progress === 0.5, "progress updates when reverse inactive");
})();

console.log("\n[TEST] Inline reverse entry: preventDefault before threshold");

(function () {
    var upHeroInline = 160;
    var upIntent = 0;
    var prevented = false;
    var entered = false;

    function onInlineUp(deltaY) {
        // Always prevent while near hero (v6.2 contract)
        prevented = true;
        upIntent += Math.abs(deltaY);
        if (upIntent >= upHeroInline) {
            entered = true;
            upIntent = 0;
        }
    }

    onInlineUp(-40);
    assert(prevented === true, "preventDefault on first near-hero up tick");
    assert(entered === false, "not entered yet at 40");

    onInlineUp(-40);
    onInlineUp(-40);
    onInlineUp(-50);
    assert(entered === true, "enters reverse after ~160 intent");
})();

console.log("\n[TEST] Reverse scroll model: pin scrollY, timeline independent");

(function () {
    var reverseScrollY = 2400;
    var progress = 1;
    var pageScroll = reverseScrollY;

    function onReverseWheel(deltaY) {
        var d = clampReverseWheelDelta(deltaY, 900, 0.025);
        progress = Math.max(0, Math.min(1, progress + d));
        // v6.2: do NOT map progress → scrollY
        pageScroll = reverseScrollY;
    }

    onReverseWheel(-500);
    onReverseWheel(-500);
    onReverseWheel(-500);

    assert(pageScroll === 2400, "page scroll stays pinned during reverse");
    assert(progress < 1 && progress > 0.9, "progress moved slightly, not to 0 (got " + progress.toFixed(3) + ")");
})();

console.log("\n[TEST] Lifecycle split contracts (source)");

(function () {
    var fs = require("fs");
    var path = require("path");
    var root = path.join(__dirname, "..");
    var hero = fs.readFileSync(path.join(root, "js/modules/kadim.hero.js"), "utf8");
    var gallery = fs.readFileSync(path.join(root, "js/controllers/kadim.gallery.controller.js"), "utf8");
    var css = fs.readFileSync(path.join(root, "css/kadim.gallery.transition.css"), "utf8");
    var transition = fs.readFileSync(path.join(root, "js/modules/kadim.transition.js"), "utf8");
    var phase = fs.readFileSync(path.join(root, "js/core/kadim.phase.js"), "utf8");
    var lab = fs.readFileSync(path.join(root, "test/engine-test.html"), "utf8");

    assert(phase.indexOf("enterStacked") !== -1, "KadimPhase.enterStacked");
    assert(phase.indexOf("FIRST_PASS") !== -1, "phase FIRST_PASS");
    assert(phase.indexOf("STACKED") !== -1, "phase STACKED");
    assert(hero.indexOf("disposeFirstPassLifecycle") !== -1, "hero disposeFirstPassLifecycle");
    assert(hero.indexOf("armStackedLifecycle") !== -1, "hero armStackedLifecycle");
    assert(hero.indexOf("bindStackedScroll") !== -1, "hero bindStackedScroll");
    assert(hero.indexOf("_stackedMode") === -1, "hero has no _stackedMode flag");
    assert(gallery.indexOf("_stackedMode") === -1, "gallery has no _stackedMode flag");
    assert(gallery.indexOf("KadimPhase.enterStacked") !== -1, "gallery soft-exit → KadimPhase");
    assert(gallery.indexOf("scroll-up-to-stack") !== -1, "FS up exits to stack");
    assert(gallery.indexOf("Hero reverse skipped — StackedLifecycle") !== -1, "reverse skipped when stacked");
    assert(transition.indexOf("disposeFirstPassLifecycle") !== -1, "transition disposeFirstPassLifecycle");
    assert(css.indexOf("kadim-stacked-mode") !== -1, "stacked CSS");
    assert(css.indexOf("position: sticky !important") !== -1, "sticky hero in stacked");
    assert(lab.indexOf("kadim.phase.js") !== -1, "lab loads kadim.phase.js");
    assert(lab.indexOf("body:not(.kadim-stacked-mode)") !== -1, "lab fixed scoped to FirstPass");
})();

console.log("\n========================================");
console.log("Results:", passed, "passed,", failed, "failed");
console.log("========================================\n");

process.exit(failed > 0 ? 1 : 0);
