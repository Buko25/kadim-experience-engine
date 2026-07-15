/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Hero Controller
File    : kadim.hero.controller.js
Version : 1.0.0-alpha
Status  : Development

====================================================
*/

(function (window) {

    "use strict";

    console.log("[KADIM][HERO] Controller Initializing...");

    const HeroController = {

        state: window.KadimConstants.HeroStates.IDLE,

        initialized: false,

        started: false,

        finished: false,

        init() {

            if (this.initialized) return;

            this.initialized = true;

            this.state = window.KadimConstants.HeroStates.INITIALIZED;

            console.log("[KADIM][HERO] Initialized");

        },

        start() {

            if (this.started) return;

            this.started = true;

            this.state = window.KadimConstants.HeroStates.RUNNING;

            console.log("[KADIM][HERO] Started");

        },

        finish() {

            if (this.finished) return;

            this.finished = true;

            this.state = window.KadimConstants.HeroStates.FINISHED;

            console.log("[KADIM][HERO] Finished");

        },

        resumeFromReverse() {

            this.finished = false;
            this.started = true;
            this.state = window.KadimConstants.HeroStates.RUNNING;

            console.log("[KADIM][HERO] Resumed from reverse scrub");

        },

        destroy() {

            this.state = window.KadimConstants.HeroStates.DESTROYED;

            this.initialized = false;

            this.started = false;

            this.finished = false;

            console.log("[KADIM][HERO] Destroyed");

        },

        getState() {

            return this.state;

        }

    };

    window.KadimHeroController = HeroController;

    window.KadimEngine.register(

        window.KadimConstants.Modules.HERO,

        HeroController

    );

    console.log("[KADIM][HERO] Controller Ready.");

})(window);
