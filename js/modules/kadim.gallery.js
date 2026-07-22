/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Gallery
File    : kadim.gallery.js
Version : 1.1.0-alpha
Status  : Development

Listens :
  kadim:hero:near-end      → hidden preload
  kadim:transition:start   → reveal under overlay (first pass)
Emits   : kadim:gallery:loading / ready / entered / left / reentered

====================================================
*/

(function (window) {

    "use strict";

    console.log("[KADIM][GALLERY] Module Initializing...");

    if (!window.KadimEngine) {
        console.error("[KADIM][GALLERY] Engine not found.");
        return;
    }

    if (!window.KadimGalleryController) {
        console.error("[KADIM][GALLERY] Controller not found.");
        return;
    }

    if (!window.KadimEvents || !window.KadimConstants) {
        console.error("[KADIM][GALLERY] Events/Constants not found.");
        return;
    }

    const GalleryModule = {

        initialized: false,
        started: false,
        _destroyed: false,
        _nearEndBound: false,
        _transitionStartBound: false,
        _transitionEndedBound: false,
        _onNearEnd: null,
        _onTransitionStart: null,
        _onTransitionEnded: null,
        _nearEndUnsubscribe: null,
        _transitionStartUnsubscribe: null,
        _transitionEndedUnsubscribe: null,
        _transitionPayload: null,

        state: "IDLE",

        sceneStates: {
            IDLE: "IDLE",
            INITIALIZED: "INITIALIZED",
            LOADING: "LOADING",
            READY: "READY",
            RUNNING: "RUNNING",
            DESTROYED: "DESTROYED"
        },

        getState() {

            return this.state;

        },

        setState(nextState) {

            if (!this.sceneStates[nextState]) {
                console.warn("[KADIM][GALLERY][STATE] Unknown state:", nextState);
                return false;
            }

            if (nextState === this.state) return true;

            const previousState = this.state;
            this.state = nextState;

            console.log(
                "[KADIM][GALLERY][STATE]",
                previousState,
                "->",
                nextState
            );

            return true;

        },

        initialize() {

            if (this._destroyed) {
                this._destroyed = false;
            }

            if (this.initialized) {
                this.bindListeners();
                return true;
            }

            console.log("[KADIM][GALLERY] Module Initialize");

            this.initialized = true;
            this.setState(this.sceneStates.INITIALIZED);
            this.bindListeners();

            if (
                window.KadimGalleryController &&
                typeof window.KadimGalleryController.init === "function"
            ) {
                window.KadimGalleryController.init();
            }

            return true;

        },

        init() {

            return this.initialize();

        },

        bindListeners() {

            this.bindNearEndListener();
            this.bindTransitionStartListener();
            this.bindTransitionEndedListener();

        },

        bindNearEndListener() {

            if (this._nearEndBound || this._destroyed) return;

            this._onNearEnd = this.handleNearEnd.bind(this);

            const eventName =
                window.KadimConstants.Events.HERO_NEAR_END ||
                "kadim:hero:near-end";

            this._nearEndUnsubscribe = window.KadimEvents.on(eventName, this._onNearEnd);
            this._nearEndBound = true;

            console.log("[KADIM][GALLERY] Listening for", eventName);

        },

        bindTransitionStartListener() {

            if (this._transitionStartBound || this._destroyed) return;

            this._onTransitionStart = this.handleTransitionStart.bind(this);

            const eventName =
                window.KadimConstants.Events.TRANSITION_START ||
                "kadim:transition:start";

            this._transitionStartUnsubscribe = window.KadimEvents.on(
                eventName,
                this._onTransitionStart
            );

            this._transitionStartBound = true;

            console.log("[KADIM][GALLERY] Listening for", eventName);

        },

        bindTransitionEndedListener() {

            if (this._transitionEndedBound || this._destroyed) return;

            this._onTransitionEnded = this.handleTransitionEnded.bind(this);

            const eventName =
                window.KadimConstants.Events.TRANSITION_ENDED ||
                "kadim:transition:ended";

            this._transitionEndedUnsubscribe = window.KadimEvents.on(
                eventName,
                this._onTransitionEnded
            );

            this._transitionEndedBound = true;

            console.log("[KADIM][GALLERY] Listening for", eventName);

        },

        handleNearEnd(payload) {

            if (this._destroyed) return;

            console.log("[KADIM][STATUS] near-end — hidden PlayCanvas preload");

            if (!this.initialized) {
                this.initialize();
            }

            window.KadimGalleryController.ensureConfig()
                .then(function (config) {
                    return window.KadimGalleryController.preloadFrame(config);
                })
                .catch(function (error) {
                    console.error("[KADIM][GALLERY] near-end preload failed", error);
                });

        },

        handleTransitionStart(payload) {

            if (this._destroyed) return;

            console.log("[KADIM][STATUS] transition:start — gallery reveal under overlay");

            if (!this.initialized) {
                this.initialize();
            }

            this.start(payload || {});

        },

        handleTransitionEnded(payload) {

            if (this._destroyed) return;

            // Overlay fade gate — ensure started/entered if somehow missed start
            if (!this.started) {
                console.log("[KADIM][GALLERY] transition:ended fallback — starting reveal");
                this.start(payload || {});
                return;
            }

            console.log("[KADIM][STATUS] transition:ended — overlay fade in progress");

        },

        /**
         * Reveal gallery under overlay (first pass) or ensure active.
         */
        start(payload) {

            if (this._destroyed || !this.initialized) {
                console.warn("[KADIM][GALLERY] start() blocked — initialize first.");
                return false;
            }

            if (this.started) {
                return true;
            }

            console.log("[KADIM][GALLERY] Module Start (under overlay)", payload || {});

            this.started = true;
            this._transitionPayload = payload || null;
            this.setState(this.sceneStates.LOADING);

            window.KadimEvents.emit(
                window.KadimConstants.Events.GALLERY_LOADING,
                {
                    source: "transition:start",
                    transition: payload || null
                }
            );

            const self = this;

            window.KadimGalleryController.start(payload || {})
                .then(function (result) {

                    if (self._destroyed) return;

                    self.setState(self.sceneStates.READY);
                    window.KadimEvents.emit(
                        window.KadimConstants.Events.GALLERY_READY,
                        {
                            source: "iframe",
                            frameUrl: result && result.frameUrl,
                            ambientAudio: result && result.ambientAudio,
                            transition: payload || null
                        }
                    );

                    self.setState(self.sceneStates.RUNNING);
                    window.KadimEvents.emit(
                        window.KadimConstants.Events.GALLERY_ENTERED,
                        {
                            source: "iframe",
                            frameUrl: result && result.frameUrl,
                            transition: payload || null
                        }
                    );

                })
                .catch(function (error) {

                    self.started = false;
                    self.setState(self.sceneStates.INITIALIZED);
                    console.error("[KADIM][GALLERY] Scene launch failed", error);

                });

            return true;

        },

        destroy() {

            console.log("[KADIM][GALLERY] Module Destroy");

            if (this._nearEndUnsubscribe) {
                this._nearEndUnsubscribe();
                this._nearEndUnsubscribe = null;
            }

            if (this._transitionStartUnsubscribe) {
                this._transitionStartUnsubscribe();
                this._transitionStartUnsubscribe = null;
            }

            if (this._transitionEndedUnsubscribe) {
                this._transitionEndedUnsubscribe();
                this._transitionEndedUnsubscribe = null;
            }

            this._destroyed = true;
            this.started = false;
            this.initialized = false;
            this._nearEndBound = false;
            this._transitionStartBound = false;
            this._transitionEndedBound = false;
            this._onNearEnd = null;
            this._onTransitionStart = null;
            this._onTransitionEnded = null;
            this._transitionPayload = null;
            this.setState(this.sceneStates.DESTROYED);

            if (
                window.KadimGalleryController &&
                typeof window.KadimGalleryController.destroy === "function"
            ) {
                window.KadimGalleryController.destroy();
            }

        }

    };

    window.KadimGallery = GalleryModule;

    GalleryModule.initialize();

    console.log("[KADIM][GALLERY] Module Ready.");

})(window);
