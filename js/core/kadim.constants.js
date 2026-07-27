/**/
/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Constants
File    : kadim.constants.js
Version : 7.3.0-rc1
Status  : Release Candidate

====================================================
*/

(function (window) {

    "use strict";

    if (window.KadimConstants) {
        console.warn("[KADIM][CONSTANTS] Already initialized.");
        return;
    }

    console.log("[KADIM][CONSTANTS] Initializing...");

    const Constants = {

        VERSION: "7.3.0-rc1",

        /* ==========================================
           ENGINE STATES
        ========================================== */

        States: {

            BOOT: "BOOT",

            INIT: "INIT",

            READY: "READY",

            RUNNING: "RUNNING",

            PAUSED: "PAUSED",

            DESTROYED: "DESTROYED"

        },
		
		/* ==========================================
		   HERO STATES
		========================================== */

		HeroStates: {

			IDLE: "IDLE",

			INITIALIZED: "INITIALIZED",

			RUNNING: "RUNNING",

			FINISHED: "FINISHED",

			DESTROYED: "DESTROYED"

		},

		/* ==========================================
		   GALLERY STATES
		========================================== */

		GalleryStates: {

			IDLE: "IDLE",

			INITIALIZED: "INITIALIZED",

			RUNNING: "RUNNING",

			DESTROYED: "DESTROYED"

		},

        /* ==========================================
           EXPERIENCE PHASE (single source of truth)
        ========================================== */

        ExperiencePhases: {

            FIRST_PASS: "FIRST_PASS",

            STACKED: "STACKED"

        },

        Modules: {

            HERO: "hero",

            GALLERY: "gallery",

            TRANSITION: "transition",

            SCROLL: "scroll",

            EXPERIENCE: "experience",

            RESPONSIVE: "responsive",

            DEBUG: "debug"

        },

        /* ==========================================
           EVENT BUS
        ========================================== */

        Events: {

            ENGINE_STARTED: "kadim:engine:started",

            ENGINE_READY: "kadim:engine:ready",

            ENGINE_STATE: "kadim:engine:state",

            HERO_LOADING: "kadim:hero:loading",

            HERO_PRELOAD_PROGRESS: "kadim:hero:preload:progress",

            HERO_PRELOAD_READY: "kadim:hero:preload:ready",

            HERO_STARTED: "kadim:hero:started",

            HERO_NEAR_END: "kadim:hero:near-end",

            HERO_FINISHED: "kadim:hero:finished",

            HANDOFF_REQUEST: "kadim:handoff:request",

            TRANSITION_START: "kadim:transition:start",

            TRANSITION_END: "kadim:transition:end",

            TRANSITION_ENDED: "kadim:transition:ended",

            GALLERY_LOADING: "kadim:gallery:loading",

            GALLERY_READY: "kadim:gallery:ready",

            GALLERY_ENTERED: "kadim:gallery:entered",

            GALLERY_LEFT: "kadim:gallery:left",

            GALLERY_REENTERED: "kadim:gallery:reentered",

            HERO_REVERSE_START: "kadim:hero:reverse:start",

            HERO_REVERSE_END: "kadim:hero:reverse:end",

            EXPERIENCE_PHASE: "kadim:experience:phase",

            CONTENT_ENTERED: "kadim:content:entered",

            FOOTER_ENTERED: "kadim:footer:entered",

            /** Experience Root viewport / breakpoint profile changed (layout only) */
            VIEWPORT_CHANGE: "kadim:viewport:change"

        },

        /* ==========================================
           RESPONSIVE BREAKPOINTS (Experience Root)
           Coarse MOBILE/TABLET/DESKTOP kept for Hero spatial profiles.
           Fine bands used by KadimResponsive (Phase A).
        ========================================== */

        Breakpoints: {

            SMALL_PHONE: 390,

            LARGE_PHONE: 480,

            MOBILE: 768,

            TABLET: 1024,

            DESKTOP: 1280,

            LAPTOP: 1440,

            ULTRAWIDE: 1920

        },

        /* ==========================================
           HERO PRESENTATION PROFILES (Decision 026e)
           Cinematic framing targets — layout only.
           Mapped by KadimResponsive → --kadim-hero-frame-scale.
           Not device-model detection.
        ========================================== */

        HeroPresentation: {

            /**
             * Target visual scales (cover × scale) — design matrix.
             * Laptop 0.98 / Tablet 0.94 are RESERVED — do NOT apply (v7.3 freeze).
             */
            FrameScaleTarget: {
                desktop: 1.00,
                laptop: 0.98,
                tablet: 0.94,
                largePhone: 0.91,
                smallPhone: 0.87
            },

            /**
             * PRODUCTION MATRIX — LOCKED (Decision 026e / v7.3 freeze).
             * Desktop 1.00 · Laptop reserved (1.00) · Tablet validation parity (1.00)
             * Large Phone 0.91 · Small Phone 0.87 (portrait).
             * Do NOT apply Laptop 0.98 or Tablet 0.94.
             */
            FrameScaleApplied: {
                desktop: 1.00,
                laptop: 1.00,
                tablet: 1.00,
                largePhone: 0.91,
                smallPhone: 0.87
            }

        },

        /* ==========================================
           DEFAULT TIMINGS (ms)
        ========================================== */

        Timing: {

            TRANSITION_DURATION: 4000,

            GALLERY_CHECK_INTERVAL: 250,

            SCROLL_LOCK_DELAY: 300,

            /** Hero progress — background PlayCanvas preload (earlier = warmer before logo ends) */
            HERO_NEAR_END_PROGRESS: 0.55,

            /** After iframe load, wait for PlayCanvas boot inside frame */
            PLAYCANVAS_SETTLE_MS: 5000,

            /** After last-frame pin, down-scroll intent to open camouflage */
            POST_FINISH_DOWN_THRESHOLD: 180,

            /** First Experience — Observation Time before Soft Exit arms (Manifest) */
            GALLERY_MANDATORY_LOCK_MS: 3000,

            SCROLL_BRIDGE_DOWN_EXIT: 280,

            SCROLL_BRIDGE_UP_ENTER: 420,

            SCROLL_BRIDGE_UP_HERO: 720,

            /** Inline → Hero reverse: lower so page cannot scroll into black dead zone */
            SCROLL_BRIDGE_UP_HERO_INLINE: 160,

            /** Max timeline progress change per wheel event during reverse (~10 frames / 407) */
            REVERSE_SCRUB_MAX_STEP: 0.025,

            SCROLL_BRIDGE_FOLLOW_MS: 1200,

            VIEWPORT_TRANSITION_MS: 750,

            OVERLAY_FADE_MS: 1400

        }

    };

    Object.freeze(Constants);
    Object.freeze(Constants.States);
    Object.freeze(Constants.Modules);
    Object.freeze(Constants.Events);
    Object.freeze(Constants.ExperiencePhases);
    Object.freeze(Constants.Breakpoints);
    Object.freeze(Constants.HeroPresentation);
    Object.freeze(Constants.HeroPresentation.FrameScaleTarget);
    Object.freeze(Constants.HeroPresentation.FrameScaleApplied);
    Object.freeze(Constants.Timing);

    window.KadimConstants = Constants;

    console.log("[KADIM][CONSTANTS] Ready.");

})(window);