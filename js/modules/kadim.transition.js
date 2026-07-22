/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Transition
File    : kadim.transition.js
Version : 1.2.0-alpha
Status  : Development

First pass : kadim:handoff:request (post-finish scroll)
Re-entry   : kadim:hero:finished → soft gallery (no logo)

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

        _handoffBound: false,

        _onHeroFinished: null,

        _onHandoffRequest: null,

        _heroFinishedUnsubscribe: null,

        _handoffUnsubscribe: null,

        state: "IDLE",

        getState() {

            return this.state;

        },

        initialize() {

            if (this._destroyed) {
                this._destroyed = false;
            }

            if (this.initialized) {
                this.bindListeners();
                return true;
            }

            this.initialized = true;
            this.state = "INITIALIZED";

            if (typeof window.KadimTransitionController.init === "function") {
                window.KadimTransitionController.init();
            }

            this.bindListeners();

            console.log("[KADIM][TRANSITION] Module Initialize");

            return true;

        },

        init() {

            return this.initialize();

        },

        bindListeners() {

            this.bindHandoffListener();
            this.bindHeroFinishedListener();

        },

        bindHandoffListener() {

            if (this._handoffBound || this._destroyed) return;

            this._onHandoffRequest = this.handleHandoffRequest.bind(this);

            const eventName =
                window.KadimConstants.Events.HANDOFF_REQUEST ||
                "kadim:handoff:request";

            this._handoffUnsubscribe = window.KadimEvents.on(
                eventName,
                this._onHandoffRequest
            );

            this._handoffBound = true;

            console.log("[KADIM][TRANSITION] Listening for", eventName);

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
                window.KadimConstants.Events.HERO_FINISHED,
                "(re-entry only)"
            );

        },

        isFirstPassDone() {

            const ctrl = window.KadimTransitionController;
            const gallery = window.KadimGalleryController;

            return !!(
                (ctrl && ctrl.firstPassComplete) ||
                (gallery && gallery._hasBootedOnce)
            );

        },

        handleHandoffRequest(payload) {

            if (this._destroyed) return;

            if (window.KadimPhase && window.KadimPhase.isStacked()) {
                return;
            }

            if (!this.initialized) {
                this.initialize();
            }

            if (this.isFirstPassDone() || this.started) {
                return;
            }

            console.log("[KADIM][STATUS] Handoff request — first-pass camouflage");

            this.start(payload || {});

        },

        handleHeroFinished(payload) {

            if (this._destroyed) return;

            if (window.KadimPhase && window.KadimPhase.isStacked()) {
                return;
            }

            if (!this.initialized) {
                this.initialize();
            }

            // First pass: pin only — handoff waits for post-finish scroll
            if (!this.isFirstPassDone()) {
                console.log("[KADIM][STATUS] Hero finished — pinned (await post-finish scroll)");
                return;
            }

            console.log("[KADIM][STATUS] Hero finished re-entry — StackedLifecycle owns scroll");

            if (
                (window.KadimPhase && window.KadimPhase.isStacked()) ||
                (window.KadimHero &&
                    typeof window.KadimHero.isStackedLifecycle === "function" &&
                    window.KadimHero.isStackedLifecycle())
            ) {
                return;
            }

            if (
                window.KadimGalleryController &&
                typeof window.KadimGalleryController.enterInlineFromHeroReentry === "function"
            ) {
                window.KadimGalleryController.enterInlineFromHeroReentry("hero-finished-reentry");
            }

        },

        /**
         * Unbind FirstPass handoff/pin listeners — Stacked does not use camouflage.
         */
        disposeFirstPassLifecycle() {

            if (this._handoffUnsubscribe) {
                this._handoffUnsubscribe();
                this._handoffUnsubscribe = null;
            }

            if (this._heroFinishedUnsubscribe) {
                this._heroFinishedUnsubscribe();
                this._heroFinishedUnsubscribe = null;
            }

            this._handoffBound = false;
            this._heroBound = false;
            this.started = true;
            this.state = "DISPOSED_FIRST_PASS";

            console.log("[KADIM][STATUS] Transition FirstPassLifecycle disposed");

        },

        start(payload) {

            if (this._destroyed || !this.initialized) return false;

            if (this.started || this.isFirstPassDone()) return true;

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

            if (this._handoffUnsubscribe) {
                this._handoffUnsubscribe();
                this._handoffUnsubscribe = null;
            }

            this._destroyed = true;
            this.initialized = false;
            this.started = false;
            this._heroBound = false;
            this._handoffBound = false;
            this._onHeroFinished = null;
            this._onHandoffRequest = null;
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
