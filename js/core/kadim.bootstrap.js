/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Bootstrap
File    : kadim.bootstrap.js
Version : 1.0.0-alpha
Status  : Development

====================================================

BOOT ORDER

1. KadimEvents
2. KadimEngine
3. Bootstrap
4. Modules

====================================================
*/

(function (window) {

    "use strict";

    console.log("[KADIM][BOOT] Initializing...");

    // ------------------------------------------------
    // DEPENDENCY CHECK
    // ------------------------------------------------

    if (!window.KadimEvents) {

        console.error(
            "[KADIM][BOOT] KadimEvents not found."
        );

        return;

    }

    if (!window.KadimEngine) {

        console.error(
            "[KADIM][BOOT] KadimEngine not found."
        );

        return;

    }

    // ------------------------------------------------
    // ENGINE START
    // ------------------------------------------------

    window.KadimEngine.start();

    // ------------------------------------------------
    // READY
    // ------------------------------------------------

    console.log("[KADIM][BOOT] Engine Ready.");

    window.KadimEvents.emit(
        window.KadimConstants.Events.ENGINE_READY,
        {
            version: window.KadimEngine.version
        }
    );

})(window);
