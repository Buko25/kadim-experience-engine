/**
 * Kadim Responsive Phase A — contract harness (Node, no browser)
 * Run: node test/lab-responsive-v72.spec.js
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

var constants = read("js/core/kadim.constants.js");
var responsive = read("js/modules/kadim.responsive.js");
var css = read("css/kadim.responsive.css");
var lab = read("test/engine-test.html");
var loader = read("kadim-engine-loader.php");
var galleryCss = read("css/kadim.gallery.transition.css");
var timingBlock = constants.slice(
    constants.indexOf("Timing:"),
    constants.indexOf("Object.freeze(Constants.Timing)")
);

console.log("\n[QA] Responsive Phase A — Experience Root");

(function () {
    assert(lab.indexOf('id="kadim-experience-root"') !== -1, "lab has #kadim-experience-root");
    assert(lab.indexOf("kadim.responsive.css") !== -1, "lab loads kadim.responsive.css");
    assert(lab.indexOf("kadim.responsive.js") !== -1, "lab loads kadim.responsive.js");
    var rootAt = lab.indexOf('id="kadim-experience-root"');
    var mountAt = lab.indexOf('id="kadim-gallery-mount"');
    var world2At = lab.indexOf('id="wp-content-stub"');
    var rootCloseHint = lab.indexOf("<!-- /World 1 -->");
    assert(rootAt !== -1 && mountAt > rootAt && mountAt < world2At, "gallery mount inside root, before World 2");
    assert(rootCloseHint !== -1 && rootCloseHint < world2At, "World 1 closes before World 2 stub");
})();

console.log("\n[QA] Responsive Phase A — constants / module");

(function () {
    assert(constants.indexOf("SMALL_PHONE: 390") !== -1, "SMALL_PHONE breakpoint");
    assert(constants.indexOf("ULTRAWIDE: 1920") !== -1, "ULTRAWIDE breakpoint");
    assert(constants.indexOf("MOBILE: 768") !== -1, "MOBILE 768 preserved");
    assert(constants.indexOf("VIEWPORT_CHANGE") !== -1, "VIEWPORT_CHANGE event");
    assert(responsive.indexOf("getState") !== -1, "KadimResponsive.getState");
    assert(responsive.indexOf("syncPlayCanvasViewport") !== -1, "iframe viewport sync");
    assert(responsive.indexOf("GALLERY_MANDATORY_LOCK_MS") === -1, "responsive does not redefine lock ms");
    assert(loader.indexOf("kadim-responsive") !== -1, "PHP loader enqueues responsive");
    assert(loader.indexOf("kadim-flags") !== -1, "027: PHP loader enqueues flags");
    assert(loader.indexOf("kadim-log-gate") !== -1, "027: PHP loader enqueues log-gate");
})();

console.log("\n[QA] Responsive Phase A — CSS ownership");

(function () {
    assert(css.indexOf("--kadim-app-height") !== -1, "app height token");
    assert(css.indexOf("safe-area-inset") !== -1, "safe-area handling");
    assert(css.indexOf("@media (max-width: 390px)") !== -1, "small phone band");
    assert(css.indexOf("@media (min-width: 1920px)") !== -1, "ultrawide band");
    assert(css.indexOf("orientation: landscape") !== -1, "orientation rules");
    assert(css.indexOf("1.4s") === -1, "responsive CSS does not alter overlay 1.4s");
    assert(galleryCss.indexOf("opacity 1.4s") !== -1, "gallery overlay duration still 1.4s");
    assert(
        !/body\.kadim-gallery-ready[^{]*\{[^}]*width:\s*var\(--kadim-app-width/m.test(css),
        "026a: ready FS width not driven by --kadim-app-width"
    );
    assert(css.indexOf("Morph Quarantine") !== -1 || css.indexOf("026a") !== -1, "026a quarantine noted in CSS");
    assert(
        /kadim-gallery-ready:not\(\.kadim-gallery-released\)[\s\S]*z-index:\s*50/.test(css),
        "026b: Experience Root elevated above World 2 during FS"
    );
    assert(css.indexOf("isolation: isolate") !== -1, "026b: isolation kept");
})();

console.log("\n[QA] Responsive Phase A — timing freeze");

(function () {
    assert(timingBlock.indexOf("GALLERY_MANDATORY_LOCK_MS: 3000") !== -1, "Observation 3000 unchanged");
    assert(timingBlock.indexOf("VIEWPORT_TRANSITION_MS: 750") !== -1, "morph 750 unchanged");
    assert(timingBlock.indexOf("OVERLAY_FADE_MS: 1400") !== -1, "overlay 1400 unchanged");
    assert(timingBlock.indexOf("SCROLL_BRIDGE_DOWN_EXIT: 280") !== -1, "scroll bridge unchanged");
})();

console.log("\n[QA] Decision 026a — Morph Quarantine");

(function () {
    assert(responsive.indexOf("morphQuarantine") !== -1, "morphQuarantine flag");
    assert(responsive.indexOf("isMorphActive") !== -1, "isMorphActive()");
    assert(responsive.indexOf("enterMorphQuarantine") !== -1, "enterMorphQuarantine()");
    assert(responsive.indexOf("visualViewport") !== -1, "visualViewport still referenced");
    assert(responsive.indexOf('addEventListener("scroll"') === -1, "no visualViewport scroll listener");
    assert(responsive.indexOf("kadim-gallery-entering") !== -1, "detects entering class");
    assert(responsive.indexOf("_viewportTransitioning") !== -1, "detects controller morph flag");
})();

console.log("\n[QA] Decision 026e — Hero cinematic framing");

(function () {
    var hero = read("js/modules/kadim.hero.js");
    assert(constants.indexOf("HeroPresentation") !== -1, "026e HeroPresentation constants");
    assert(constants.indexOf("FrameScaleTarget") !== -1, "026e FrameScaleTarget matrix");
    assert(constants.indexOf("smallPhone: 0.87") !== -1, "026e small phone target 0.87");
    assert(constants.indexOf("largePhone: 0.91") !== -1, "026e large phone target 0.91");
    assert(constants.indexOf("FrameScaleApplied") !== -1, "026e FrameScaleApplied set");
    assert(responsive.indexOf("resolveHeroFrameScale") !== -1, "026e resolveHeroFrameScale");
    assert(responsive.indexOf("--kadim-hero-frame-scale") !== -1, "026e sets CSS frame scale token");
    assert(responsive.indexOf("heroFrameScale") !== -1, "026e getState heroFrameScale");
    assert(css.indexOf("--kadim-hero-frame-scale") !== -1, "026e CSS token declared");
    assert(css.indexOf('data-kadim-bp="small-phone"') !== -1, "026e small-phone attr fallback");
    assert(hero.indexOf("getHeroFrameScale") !== -1, "026e hero reads frame scale");
    assert(hero.indexOf("cover * frameScale") !== -1, "026e cover×frameScale draw");
    assert(timingBlock.indexOf("GALLERY_MANDATORY_LOCK_MS: 3000") !== -1, "026e does not touch Observation ms");
    assert(constants.indexOf("laptop: 1.00") !== -1 && constants.indexOf("FrameScaleApplied") !== -1, "027: laptop applied stays 1.00");
    assert(lab.indexOf("kadim.flags.js") !== -1, "027: lab loads flags");
    assert(lab.indexOf("LOG_STATUS: true") !== -1, "027: lab enables STATUS logs");
})();

console.log("\n----------------------------------------");
console.log("Responsive QA:", passed, "passed,", failed, "failed");
console.log("----------------------------------------\n");

process.exit(failed ? 1 : 0);
