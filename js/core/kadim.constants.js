/**/
/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Constants
File    : kadim.constants.js
Version : 1.0.0-alpha
Status  : Development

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

        VERSION: "1.0.0-alpha",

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
           ENGINE MODULES
        ========================================== */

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

            HERO_FINISHED: "kadim:hero:finished",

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

            CONTENT_ENTERED: "kadim:content:entered",

            FOOTER_ENTERED: "kadim:footer:entered"

        },

        /* ==========================================
           RESPONSIVE BREAKPOINTS
        ========================================== */

        Breakpoints: {

            MOBILE: 768,

            TABLET: 1024,

            DESKTOP: 1280

        },

        /* ==========================================
           DEFAULT TIMINGS (ms)
        ========================================== */

        Timing: {

            TRANSITION_DURATION: 4000,

            GALLERY_CHECK_INTERVAL: 250,

            SCROLL_LOCK_DELAY: 300,

            /** Release hard lock; gallery stays fullscreen until scroll-down exit */
            SCROLL_LOCK_AUTO_RELEASE_MS: 30000,

            SCROLL_BRIDGE_DOWN_EXIT: 420,

            SCROLL_BRIDGE_UP_ENTER: 420,

            SCROLL_BRIDGE_UP_HERO: 720,

            SCROLL_BRIDGE_FOLLOW_MS: 1200,

            VIEWPORT_TRANSITION_MS: 700

        }

    };

    Object.freeze(Constants);
    Object.freeze(Constants.States);
    Object.freeze(Constants.Modules);
    Object.freeze(Constants.Events);
    Object.freeze(Constants.Breakpoints);
    Object.freeze(Constants.Timing);

    window.KadimConstants = Constants;

    console.log("[KADIM][CONSTANTS] Ready.");

})(window);