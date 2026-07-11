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

            /** Auto-release scroll lock so WP content below becomes reachable */
            SCROLL_LOCK_AUTO_RELEASE_MS: 30000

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