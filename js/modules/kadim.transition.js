/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Transition
File    : kadim.transition.js
Version : 1.0.0-alpha
Status  : Development

Listens : kadim:hero:finished
Emits   : kadim:transition:start, kadim:transition:ended

====================================================
*/

(function (window) {

    "use strict";

    console.log("[KADIM][TRANSITION] Module Initializing...");

    if (!window.KadimEngine || !window.KadimTransitionController) {
        console.error("[KADIM][TRANSITION] Engine/Controller missing.");
        return;
    }

    if (!window.KadimEvents || !window.KadimConstants) {
        console.error("[KADIM][TRANSITION] Events/Constants missing.");
        return;
    }

    const TransitionModule = {

        initialized: false,

        started: false,

        _destroyed: false,

        _heroBound: false,

        _onHeroFinished: null,

        _heroFinishedUnsubscribe: null,

        state: "IDLE",

        getState() {

            return this.state;

        },

        initialize() {

            if (this._destroyed) {
                this._destroyed = false;
            }

            if (this.initialized) {
                this.bindHeroFinishedListener();
                return true;
            }

            this.initialized = true;
            this.state = "INITIALIZED";

            if (typeof window.KadimTransitionController.init === "function") {
                window.KadimTransitionController.init();
            }

            this.bindHeroFinishedListener();

            console.log("[KADIM][TRANSITION] Module Initialize");

            return true;

        },

        init() {

            return this.initialize();

        },

        bindHeroFinishedListener() {

            if (this._heroBound || this._destroyed) return;

            this._onHeroFinished = this.handleHeroFinished.bind(this);

            this._heroFinishedUnsubscribe = window.KadimEvents.on(
                window.KadimConstants.Events.HERO_FINISHED,
                this._onHeroFinished
            );

            this._heroBound = true;

            console.log(
                "[KADIM][TRANSITION] Listening for",
                window.KadimConstants.Events.HERO_FINISHED
            );

        },

        handleHeroFinished(payload) {

            if (this._destroyed) return;

            console.log("[KADIM][TRANSITION] hero:finished — starting transition");

            if (!this.initialized) {
                this.initialize();
            }

            this.start(payload || {});

        },

        start(payload) {

            if (this._destroyed || !this.initialized) return false;

            if (this.started) return true;

            this.started = true;
            this.state = "RUNNING";

            const self = this;

            window.KadimTransitionController.start(payload || {})
                .then(function () {

                    if (self._destroyed) return;
                    self.state = "ENDED";

                })
                .catch(function (error) {

                    self.started = false;
                    self.state = "INITIALIZED";
                    console.error("[KADIM][TRANSITION] failed", error);

                });

            return true;

        },

        destroy() {

            if (this._heroFinishedUnsubscribe) {
                this._heroFinishedUnsubscribe();
                this._heroFinishedUnsubscribe = null;
            }

            this._destroyed = true;
            this.initialized = false;
            this.started = false;
            this._heroBound = false;
            this._onHeroFinished = null;
            this.state = "DESTROYED";

            if (
                window.KadimTransitionController &&
                typeof window.KadimTransitionController.destroy === "function"
            ) {
                window.KadimTransitionController.destroy();
            }

            console.log("[KADIM][TRANSITION] Module Destroyed");

        }

    };

    window.KadimTransition = TransitionModule;

    TransitionModule.initialize();

    console.log("[KADIM][TRANSITION] Module Ready.");

})(window);
