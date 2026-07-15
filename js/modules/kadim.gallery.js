/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Gallery
File    : kadim.gallery.js
Version : 1.0.0-alpha
Status  : Development

Listens : kadim:transition:ended  → start iframe Scene Launcher
Emits   : kadim:gallery:loading / ready / entered / left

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
        _transitionEndedBound: false,
        _onTransitionEnded: null,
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
                this.bindTransitionEndedListener();
                return true;
            }

            console.log("[KADIM][GALLERY] Module Initialize");

            this.initialized = true;
            this.setState(this.sceneStates.INITIALIZED);
            this.bindTransitionEndedListener();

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

        /**
         * Gallery iframe activation — only after Transition Engine ended.
         */
        start(payload) {

            if (this._destroyed || !this.initialized) {
                console.warn("[KADIM][GALLERY] start() blocked — initialize first.");
                return false;
            }

            if (this.started) {
                return true;
            }

            console.log("[KADIM][GALLERY] Module Start (transition:ended)", payload || {});

            this.started = true;
            this._transitionPayload = payload || null;
            this.setState(this.sceneStates.LOADING);

            window.KadimEvents.emit(
                window.KadimConstants.Events.GALLERY_LOADING,
                {
                    source: "transition:ended",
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

        bindTransitionEndedListener() {

            if (this._transitionEndedBound || this._destroyed) return;

            if (!this._onTransitionEnded) {
                this._onTransitionEnded = this.handleTransitionEnded.bind(this);
            }

            const eventName =
                window.KadimConstants.Events.TRANSITION_ENDED ||
                "kadim:transition:ended";

            this._transitionEndedUnsubscribe = window.KadimEvents.on(eventName, this._onTransitionEnded);

            this._transitionEndedBound = true;

            console.log("[KADIM][GALLERY] Listening for", eventName);

        },

        handleTransitionEnded(payload) {

            if (this._destroyed) return;

            console.log("[KADIM][GALLERY] transition:ended received — loading iframe");

            if (!this.initialized) {
                this.initialize();
            }

            this.start(payload || {});

        },

        destroy() {

            console.log("[KADIM][GALLERY] Module Destroy");

            if (this._transitionEndedUnsubscribe) {
                this._transitionEndedUnsubscribe();
                this._transitionEndedUnsubscribe = null;
            }

            this._destroyed = true;
            this.started = false;
            this.initialized = false;
            this._transitionEndedBound = false;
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
