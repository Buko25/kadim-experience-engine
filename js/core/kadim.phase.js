/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Experience Phase (single source of truth)
File    : js/core/kadim.phase.js
Version : 2.0.0

FIRST_PASS  → theatrical landing (fixed, camouflage, FS lock)
STACKED     → native sticky scroll story (after FirstPass dispose)

No duplicate mode flags. Modules ask KadimPhase; they do not own phase.

====================================================
*/

(function (window) {

    "use strict";

    if (window.KadimPhase) {
        console.warn("[KADIM][PHASE] Already initialized.");
        return;
    }

    if (!window.KadimConstants) {
        console.error("[KADIM][PHASE] Constants missing.");
        return;
    }

    const Phases = window.KadimConstants.ExperiencePhases;

    const Phase = {

        _phase: Phases.FIRST_PASS,

        _enteringStacked: false,

        get() {
            return this._phase;
        },

        isFirstPass() {
            return this._phase === Phases.FIRST_PASS;
        },

        isStacked() {
            return this._phase === Phases.STACKED;
        },

        /**
         * Soft center gallery exit completed → dispose FirstPass, arm Stacked.
         * Idempotent.
         */
        enterStacked(reason) {

            if (this._phase === Phases.STACKED || this._enteringStacked) {
                return false;
            }

            this._enteringStacked = true;

            console.log(
                "[KADIM][STATUS] Experience phase → STACKED",
                reason || "gallery soft-exit"
            );

            // Phase flips before arm so module guards see STACKED immediately
            this._phase = Phases.STACKED;

            if (document.body) {
                document.body.classList.remove(
                    "kadim-hero-active",
                    "kadim-hero-pinned",
                    "kadim-hero-finalizing",
                    "kadim-hero-under-camouflage",
                    "kadim-hero-sliding-out",
                    "kadim-hero-reverse-active",
                    "kadim-hero-reverse-scroll-lock",
                    "kadim-gallery-hidden",
                    "kadim-gallery-first-entry"
                );
                document.body.classList.add("kadim-stacked-mode");
            }

            if (
                window.KadimHero &&
                typeof window.KadimHero.disposeFirstPassLifecycle === "function"
            ) {
                window.KadimHero.disposeFirstPassLifecycle();
            }

            if (
                window.KadimTransition &&
                typeof window.KadimTransition.disposeFirstPassLifecycle === "function"
            ) {
                window.KadimTransition.disposeFirstPassLifecycle();
            }

            if (
                window.KadimGalleryController &&
                typeof window.KadimGalleryController.disposeFirstPassLifecycle === "function"
            ) {
                window.KadimGalleryController.disposeFirstPassLifecycle();
            }

            if (
                window.KadimHero &&
                typeof window.KadimHero.armStackedLifecycle === "function"
            ) {
                window.KadimHero.armStackedLifecycle();
            }

            if (
                window.KadimGalleryController &&
                typeof window.KadimGalleryController.armStackedLifecycle === "function"
            ) {
                window.KadimGalleryController.armStackedLifecycle();
            }

            this._enteringStacked = false;

            if (window.KadimEvents) {
                window.KadimEvents.emit(
                    window.KadimConstants.Events.EXPERIENCE_PHASE,
                    {
                        phase: this._phase,
                        reason: reason || "gallery soft-exit"
                    }
                );
            }

            return true;

        }

    };

    window.KadimPhase = Phase;

    console.log("[KADIM][PHASE] Ready — FIRST_PASS");

})(window);
