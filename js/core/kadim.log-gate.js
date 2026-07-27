/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Console Log Gate (v7.3)
File    : kadim.log-gate.js
Status  : Release Candidate

Gates verbose [KADIM] console.log traffic behind KadimFlags.
Does NOT remove log call sites. Does NOT touch console.error/warn.
Reversible via KadimFlags + restoreOriginalConsoleLog().

Must load after kadim.flags.js.

====================================================
*/

(function (window, console) {

    "use strict";

    var flags = window.KadimFlags || {};

    if (flags.LOG_VERBOSE && flags.LOG_STATUS && flags.LOG_EMIT) {
        /* Lab / full debug — leave console.log untouched */
        return;
    }

    if (typeof console === "undefined" || typeof console.log !== "function") {
        return;
    }

    var originalLog = console.log.bind(console);

    window.__KADIM_ORIG_CONSOLE_LOG__ = originalLog;

    console.log = function kadimGatedLog() {

        var first = arguments.length ? arguments[0] : null;

        if (typeof first === "string" && first.indexOf("[KADIM]") === 0) {

            if (first.indexOf("[KADIM][EMIT]") === 0) {
                if (!flags.LOG_EMIT) return;
            } else if (first.indexOf("[KADIM][STATUS]") === 0) {
                if (!flags.LOG_STATUS) return;
            } else if (!flags.LOG_VERBOSE) {
                return;
            }

        }

        return originalLog.apply(console, arguments);

    };

    window.KadimFlags.restoreOriginalConsoleLog = function () {
        if (window.__KADIM_ORIG_CONSOLE_LOG__) {
            console.log = window.__KADIM_ORIG_CONSOLE_LOG__;
        }
    };

})(window, window.console);
