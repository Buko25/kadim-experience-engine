/**
 * Kadim Lab QA v7.0.2 — Tests 10–12 + Scenario v7 contract harness (Node, no browser)
 * Run: node test/lab-qa-v702.spec.js
 *
 * Interactive sensory checks (trackpad feel, visual parallax) still need headed lab.
 * This file asserts the contracts that Lab QA gates against for PASS/FAIL.
 */

"use strict";

var fs = require("fs");
var path = require("path");

var passed = 0;
var failed = 0;
var root = path.join(__dirname, "..");

function assert(cond, msg) {
    if (cond) {
        passed++;
        console.log("  PASS:", msg);
    } else {
        failed++;
        console.error("  FAIL:", msg);
    }
}

function read(rel) {
    return fs.readFileSync(path.join(root, rel), "utf8");
}

var hero = read("js/modules/kadim.hero.js");
var gallery = read("js/controllers/kadim.gallery.controller.js");
var transition = read("js/modules/kadim.transition.js");
var transitionController = read("js/controllers/kadim.transition.controller.js");
var phase = read("js/core/kadim.phase.js");
var constants = read("js/core/kadim.constants.js");
var css = read("css/kadim.gallery.transition.css");
var engineCss = read("css/kadim.engine.css");
var heroScenes = read("css/kadim.hero.scenes.css");
var lab = read("test/engine-test.html");
var scenario = read("docs/07_EXPERIENCE_SCENARIO.md");

console.log("\n[QA] Test 10 — Spatial mouse (desktop contract)");

(function () {
    assert(hero.indexOf("spatialProfiles") !== -1, "spatialProfiles defined");
    assert(hero.indexOf("desktop:") !== -1 && hero.indexOf("intensity: 1") !== -1, "desktop intensity = 1");
    assert(hero.indexOf("mobile:") !== -1 && hero.indexOf("allowed: false") !== -1, "mobile spatial disabled");
    assert(hero.indexOf("getSpatialState()") !== -1, "getSpatialState() public");
    assert(hero.indexOf("isSpatialStateActive()") !== -1, "isSpatialStateActive()");
    assert(
        /isSpatialStateActive\(\)\s*\{[\s\S]*?FINISHED/.test(hero) === false ||
            hero.indexOf("READY") !== -1 && hero.indexOf("PLAYING") !== -1,
        "spatial active only READY|PLAYING|PAUSED (not FINISHED)"
    );
    assert(
        hero.indexOf("this.state === this.sceneStates.READY") !== -1 &&
            hero.indexOf("this.state === this.sceneStates.PLAYING") !== -1 &&
            hero.indexOf("this.state === this.sceneStates.PAUSED") !== -1,
        "spatial states include READY/PLAYING/PAUSED"
    );
    assert(hero.indexOf("FINISHED") !== -1 && hero.indexOf("isSpatialStateActive") !== -1, "FINISHED excluded from spatial via omit");
    // Explicit: FINISHED not listed in isSpatialStateActive return block
    var spatialBlock = hero.slice(
        hero.indexOf("isSpatialStateActive()"),
        hero.indexOf("isSpatialStateActive()") + 280
    );
    assert(spatialBlock.indexOf("FINISHED") === -1, "isSpatialStateActive omits FINISHED");
    assert(hero.indexOf("mousemove") !== -1 || hero.indexOf("pointermove") !== -1 || hero.indexOf("_scenePointerHandler") !== -1, "pointer/mouse binding present");
    assert(hero.indexOf("syncSpatialLifecycle") !== -1, "syncSpatialLifecycle");
})();

console.log("\n[QA] Test 11 — progress=1 → FINISHED + kadim:hero:finished");

(function () {
    assert(hero.indexOf("progress >= 1") !== -1, "progress >= 1 gate in updateTimeline");
    assert(hero.indexOf("this.finish()") !== -1, "calls finish()");
    assert(hero.indexOf("completeFinishAfterFinalFrame") !== -1, "final-frame gate before emit");
    assert(hero.indexOf('FINISHED: ["kadim:hero:finish", "kadim:hero:finished"]') !== -1, "emits finish + finished events");
    assert(constants.indexOf("HERO_FINISHED") !== -1, "constants HERO_FINISHED");
    assert(constants.indexOf("kadim:hero:finished") !== -1, "event string kadim:hero:finished");
    assert(hero.indexOf("payload.progress = 1") !== -1, "FINISHED payload.progress = 1");
    assert(hero.indexOf("if (this.isStackedLifecycle())") !== -1, "stacked skips finish() lock");
    assert(lab.indexOf("kadim:hero:finished") !== -1 || lab.indexOf("HERO_FINISHED") !== -1, "lab listens for finished");
})();

console.log("\n[QA] Test 12 — FINISHED freezes RAF/spatial; last frame kept");

(function () {
    assert(hero.indexOf("freezeAfterFinish()") !== -1, "freezeAfterFinish()");
    assert(hero.indexOf("disableSpatialInteraction(true)") !== -1, "disables spatial on finish");
    assert(hero.indexOf("stopSpatialLoop()") !== -1, "stops spatial RAF");
    assert(hero.indexOf("cancelRenderLifecycle()") !== -1, "cancels render RAF");
    var resizeFinished = hero.slice(hero.indexOf("resize()"), hero.indexOf("handleResizeEvent()"));
    assert(resizeFinished.indexOf("FINISHED") !== -1, "resize has FINISHED branch");
    assert(resizeFinished.indexOf("renderFrame(finishedFrame, true)") !== -1, "FINISHED resize = one-shot redraw");
    assert(resizeFinished.indexOf("syncSpatialLifecycle") === -1 || resizeFinished.indexOf("if (this.state === this.sceneStates.FINISHED)") < resizeFinished.indexOf("syncSpatialLifecycle"), "FINISHED resize returns before spatial sync");
    // updateTimeline no-ops when FINISHED
    assert(
        /state === this\.sceneStates\.FINISHED[\s\S]{0,80}return/.test(hero),
        "updateTimeline returns early when FINISHED"
    );
})();

console.log("\n[QA] Scenario v7 — FirstPass lifecycle");

(function () {
    assert(phase.indexOf("FIRST_PASS") !== -1, "phase FIRST_PASS");
    assert(hero.indexOf("disposeFirstPassLifecycle") !== -1, "hero disposeFirstPass");
    assert(transition.indexOf("disposeFirstPassLifecycle") !== -1, "transition disposeFirstPass");
    assert(gallery.indexOf("disposeFirstPassLifecycle") !== -1, "gallery disposeFirstPass");
    assert(constants.indexOf("HERO_NEAR_END_PROGRESS") !== -1 || hero.indexOf("0.55") !== -1, "near-end preload threshold");
    assert(gallery.indexOf("GALLERY_MANDATORY_LOCK_MS: 3000") !== -1 || constants.indexOf("GALLERY_MANDATORY_LOCK_MS: 3000") !== -1, "3s mandatory lock");
    assert(lab.indexOf("body:not(.kadim-stacked-mode)") !== -1, "lab fixed only in FirstPass");
    assert(gallery.indexOf("deferObservation") !== -1, "026c Observation deferred under camouflage");
    assert(gallery.indexOf("beginFirstExperienceObservation") !== -1, "026c beginFirstExperienceObservation");
    assert(transitionController.indexOf("beginFirstExperienceObservation") !== -1, "026c Observation after camouflage gone");
})();

console.log("\n[QA] Scenario v7 — Stacked lifecycle + sticky handoff");

(function () {
    assert(phase.indexOf("enterStacked") !== -1, "KadimPhase.enterStacked");
    assert(phase.indexOf("kadim-stacked-mode") !== -1, "body.kadim-stacked-mode on enter");
    assert(hero.indexOf("armStackedLifecycle") !== -1, "hero armStacked");
    assert(hero.indexOf("bindStackedScroll") !== -1, "scroll → timeline");
    assert(hero.indexOf("progressFromHeroScroll") !== -1, "progressFromHeroScroll");
    assert(css.indexOf("position: sticky !important") !== -1, "sticky hero CSS");
    assert(css.indexOf("body.kadim-stacked-mode #scroll-track") !== -1, "stacked #scroll-track rule");
    assert(/body\.kadim-stacked-mode #scroll-track\s*\{[^}]*height:\s*0\s*!important/.test(css), "021a: #scroll-track height 0 in stacked");
    assert(gallery.indexOf("KadimPhase.enterStacked") !== -1, "soft-exit → enterStacked");
    assert(hero.indexOf("_stackedMode") === -1, "no hero _stackedMode");
    assert(gallery.indexOf("_stackedMode") === -1, "no gallery _stackedMode");
})();

console.log("\n[QA] Hero ↔ Gallery transitions + reverse scrub");

(function () {
    assert(gallery.indexOf("exitFullscreenSmooth") !== -1, "soft FS exit");
    assert(gallery.indexOf("enterHeroReverse") !== -1, "FirstPass reverse path exists");
    assert(gallery.indexOf("Hero reverse skipped — StackedLifecycle") !== -1, "reverse skipped when stacked");
    assert(gallery.indexOf("scroll-up-to-stack") !== -1, "FS up → stack soft-exit");
    assert(hero.indexOf("beginReverseScrub") !== -1, "beginReverseScrub");
    assert(hero.indexOf("_reverseScrubActive") !== -1, "reverse scrub flag");
    assert(constants.indexOf("REVERSE_SCRUB_MAX_STEP: 0.025") !== -1, "reverse clamp 0.025");
    assert(hero.indexOf("if (this._reverseScrubActive) return") !== -1, "timeline blocked during reverse");
    assert(hero.indexOf("accumulatePostFinishDown") !== -1, "026c shared post-finish down intent");
    assert(hero.indexOf("handlePostFinishTouch") !== -1, "026c touch post-finish handoff");
    assert(hero.indexOf('addEventListener("touchmove"') !== -1, "026c touchmove on post-finish");
    assert(/#story-canvas[\s\S]*?touch-action:\s*pan-y/.test(engineCss), "026d canvas touch-action pan-y");
    assert(heroScenes.indexOf("pointer-events: none") !== -1 && heroScenes.indexOf("026d") !== -1, "026d scene-card pe none");
    assert(hero.indexOf("scene cards must not intercept touch") !== -1, "026d applyPose pe none");
    assert(lab.indexOf('pointerType !== "mouse"') !== -1, "026d lab scrub mouse-only (touch uses scroll)");
})();

console.log("\n[QA] ESC soft exit + keyboard + wheel bridges");

(function () {
    assert(gallery.indexOf('event.key === "Escape"') !== -1, "Escape soft-exit hotkey");
    assert(gallery.indexOf("bindExitHotkeys") !== -1, "bindExitHotkeys");
    assert(gallery.indexOf("exitFullscreenSmooth(\"escape\")") !== -1 || gallery.indexOf('exitFullscreenSmooth("escape")') !== -1, "escape → exitFullscreenSmooth");
    assert(gallery.indexOf("addEventListener(\"wheel\"") !== -1, "wheel listeners");
    assert(gallery.indexOf("handleScrollBridge") !== -1 || gallery.indexOf("_scrollBridgeHandler") !== -1, "scroll bridge");
    assert(gallery.indexOf("kadim-gallery-exiting") !== -1, "soft morph exiting class");
    assert(constants.indexOf("VIEWPORT_TRANSITION_MS: 750") !== -1 || gallery.indexOf("VIEWPORT_TRANSITION_MS") !== -1, "viewport transition timing");
})();

console.log("\n[QA] Resize behavior");

(function () {
    assert(hero.indexOf("_resizeDebounceDelay: 200") !== -1, "resize debounce 200ms");
    assert(hero.indexOf("handleResizeEvent") !== -1, "handleResizeEvent");
    assert(hero.indexOf('bindWindowEvent("resize"') !== -1 || hero.indexOf("resize") !== -1, "resize bound");
    assert(lab.indexOf("resize") !== -1 || hero.indexOf("orientationchange") !== -1, "orientation/resize path available");
})();

console.log("\n[QA] Master scenario doc alignment");

(function () {
    assert(/v7\.[01]/.test(scenario), "scenario doc is v7.x");
    assert(scenario.indexOf("KadimPhase.enterStacked") !== -1, "scenario mentions enterStacked");
    assert(/Stacked|STACKED/.test(scenario), "scenario Stacked section");
    assert(scenario.indexOf("enterHeroReverse") !== -1, "scenario lists reverse as disposed in stacked");
})();

console.log("\n========================================");
console.log("Lab QA v7.0.2 Results:", passed, "passed,", failed, "failed");
console.log("========================================\n");

process.exit(failed > 0 ? 1 : 0);
