/**
 * Kadim v7.3 Production Readiness — contract harness (Node)
 * Run: node test/lab-production-v73.spec.js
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

var flags = read("js/core/kadim.flags.js");
var gate = read("js/core/kadim.log-gate.js");
var constants = read("js/core/kadim.constants.js");
var loader = read("kadim-engine-loader.php");
var lab = read("test/engine-test.html");
var versionDoc = read("docs/VERSION.md");
var readiness = read("docs/PRODUCTION_READINESS_REPORT.md");
var audit = read("docs/PRODUCTION_AUDIT.md");
var closure = read("docs/ARCHITECTURE_CLOSURE_v73.md");

console.log("\n[QA] v7.3 — Feature flags");

(function () {
    assert(flags.indexOf("LOG_EMIT: false") !== -1, "production default LOG_EMIT false");
    assert(flags.indexOf("LOG_STATUS: false") !== -1, "production default LOG_STATUS false");
    assert(flags.indexOf("HUD: false") !== -1, "production default HUD false");
    assert(flags.indexOf("enableLabDebug") !== -1, "reversible enableLabDebug");
    assert(gate.indexOf("[KADIM][EMIT]") !== -1, "log-gate filters EMIT");
    assert(gate.indexOf("restoreOriginalConsoleLog") !== -1, "log-gate reversible");
    assert(loader.indexOf("kadim-flags") !== -1, "loader enqueues flags first");
    assert(loader.indexOf("KADIM_DEBUG") !== -1, "staging KADIM_DEBUG hook");
    assert(lab.indexOf("kadim.flags.js") !== -1, "lab loads flags");
    assert(lab.indexOf("HUD: true") !== -1, "lab HUD on");
})();

console.log("\n[QA] v7.3 — Matrix lock + version");

(function () {
    assert(constants.indexOf('VERSION: "7.3.0-rc1"') !== -1, "constants VERSION rc1");
    assert(constants.indexOf("PRODUCTION MATRIX — LOCKED") !== -1 || constants.indexOf("LOCKED") !== -1, "matrix lock comment");
    assert(/FrameScaleApplied:\s*\{[^}]*laptop:\s*1\.00/s.test(constants), "laptop applied 1.00");
    assert(/FrameScaleApplied:\s*\{[^}]*tablet:\s*1\.00/s.test(constants), "tablet applied 1.00");
    assert(versionDoc.indexOf("7.3.0-rc1") !== -1, "VERSION.md rc1");
    assert(readiness.indexOf("Release Candidate") !== -1 || readiness.indexOf("RC1") !== -1, "readiness report RC1");
    assert(audit.indexOf("ScrollTrigger") !== -1, "audit covers ScrollTrigger N/A");
    assert(closure.indexOf("025b") !== -1 && closure.indexOf("026e") !== -1, "closure decision timeline");
    assert(closure.indexOf("027") !== -1, "closure includes 027");
    assert(fs.existsSync(path.join(root, "CHANGELOG.md")), "CHANGELOG.md exists");
    assert(fs.existsSync(path.join(root, "docs/DEPLOYMENT_CHECKLIST.md")), "DEPLOYMENT_CHECKLIST exists");
    assert(fs.existsSync(path.join(root, "docs/ROLLBACK_PLAN.md")), "ROLLBACK_PLAN exists");
    assert(fs.existsSync(path.join(root, "docs/RELEASE_NOTES.md")), "RELEASE_NOTES exists");
})();

console.log("\n----------------------------------------");
console.log("Production QA v7.3:", passed, "passed,", failed, "failed");
console.log("----------------------------------------\n");

process.exit(failed ? 1 : 0);
