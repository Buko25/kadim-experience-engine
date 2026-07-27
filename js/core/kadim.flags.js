/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Production Feature Flags (v7.3)
File    : kadim.flags.js
Status  : Release Candidate

Defaults = production (debug OFF).
Lab / staging may override BEFORE this file loads,
or mutate window.KadimFlags afterward (reversible).

Do NOT remove debug code paths — only gate them.

====================================================
*/

(function (window) {

    "use strict";

    var defaults = {
        /** Lab document (engine-test.html) */
        LAB: false,

        /** Debug HUD / scrub / lab-hint surfaces */
        HUD: false,

        /** gallery-test-bed.js intended for lab only */
        TEST_BED: false,

        /** [KADIM][EMIT] on every event */
        LOG_EMIT: false,

        /** [KADIM][STATUS] lifecycle breadcrumbs */
        LOG_STATUS: false,

        /** Other [KADIM]* module Init/Ready/Listening logs */
        LOG_VERBOSE: false,

        /** console.error / console.warn always allowed */
        LOG_ERRORS: true
    };

    var incoming = (window.KadimFlags && typeof window.KadimFlags === "object")
        ? window.KadimFlags
        : {};

    var flags = {};
    var key;

    for (key in defaults) {
        if (Object.prototype.hasOwnProperty.call(defaults, key)) {
            flags[key] = defaults[key];
        }
    }

    for (key in incoming) {
        if (Object.prototype.hasOwnProperty.call(incoming, key)) {
            flags[key] = incoming[key];
        }
    }

    window.KadimFlags = flags;

    /**
     * Re-enable lab/debug surfaces without rebuilding.
     * Example: KadimFlags.enableLabDebug()
     */
    window.KadimFlags.enableLabDebug = function () {
        flags.LAB = true;
        flags.HUD = true;
        flags.TEST_BED = true;
        flags.LOG_EMIT = true;
        flags.LOG_STATUS = true;
        flags.LOG_VERBOSE = true;
        flags.LOG_ERRORS = true;
        if (document.documentElement) {
            document.documentElement.classList.remove("kadim-flags-no-hud");
            document.documentElement.classList.add("kadim-flags-lab");
        }
        return flags;
    };

    /**
     * Force production gating (reversible counterpart).
     */
    window.KadimFlags.enableProductionQuiet = function () {
        flags.LAB = false;
        flags.HUD = false;
        flags.TEST_BED = false;
        flags.LOG_EMIT = false;
        flags.LOG_STATUS = false;
        flags.LOG_VERBOSE = false;
        flags.LOG_ERRORS = true;
        if (document.documentElement) {
            document.documentElement.classList.add("kadim-flags-no-hud");
            document.documentElement.classList.remove("kadim-flags-lab");
        }
        return flags;
    };

    if (document.documentElement) {
        if (flags.LAB) {
            document.documentElement.classList.add("kadim-flags-lab");
        }
        if (!flags.HUD) {
            document.documentElement.classList.add("kadim-flags-no-hud");
        }
    }

    if (flags.LOG_VERBOSE) {
        console.log("[KADIM][FLAGS] Ready", {
            LAB: flags.LAB,
            HUD: flags.HUD,
            LOG_STATUS: flags.LOG_STATUS,
            LOG_EMIT: flags.LOG_EMIT,
            LOG_VERBOSE: flags.LOG_VERBOSE
        });
    }

})(window);
