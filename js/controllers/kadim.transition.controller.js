/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Transition Controller
File    : kadim.transition.controller.js
Version : 1.0.0-alpha
Status  : Development

Role    : Hero → Gallery intro overlay + video
          Parallel: triggers hidden Gallery iframe preload
          Emits kadim:transition:start / :ended

====================================================
*/

(function (window) {

    "use strict";

    console.log("[KADIM][TRANSITION] Controller Initializing...");

    if (!window.KadimConstants || !window.KadimEngine) {
        console.error("[KADIM][TRANSITION] Constants/Engine missing.");
        return;
    }

    const TRANSITION_ID = "kadimTransition";
    const INTRO_VIDEO_ID = "kadimIntroVideo";
    const FADE_OUT_MS = 1400;
    const VIDEO_FALLBACK_MS = 12000;

    const TransitionController = {

        state: "IDLE",

        initialized: false,

        started: false,

        config: null,

        _configPromise: null,

        _timer: null,

        getState() {

            return this.state;

        },

        resolveConfigUrl() {

            if (
                window.location &&
                typeof window.location.pathname === "string" &&
                window.location.pathname.indexOf("/test/") !== -1
            ) {
                return "../gallery.config.json";
            }

            return "/kadim-engine/gallery.config.json";

        },

        ensureConfig() {

            if (this.config) {
                return Promise.resolve(this.config);
            }

            if (this._configPromise) {
                return this._configPromise;
            }

            const configUrl = this.resolveConfigUrl();
            const self = this;

            this._configPromise = fetch(configUrl, { credentials: "same-origin" })
                .then(function (response) {

                    if (!response.ok) {
                        throw new Error("Transition config HTTP " + response.status);
                    }

                    return response.json();

                })
                .then(function (config) {

                    self.config = config || {};
                    return self.config;

                })
                .catch(function (error) {

                    self._configPromise = null;
                    console.error("[KADIM][TRANSITION] Config load failed", error);
                    throw error;

                });

            return this._configPromise;

        },

        showOverlay() {

            const overlay = document.getElementById(TRANSITION_ID);

            if (document.body) {
                document.body.classList.remove("kadim-gallery-ready");
                document.body.classList.add("kadim-gallery-transition");
                document.body.classList.remove("kadim-hero-finalizing");
            }

            if (!overlay) {
                console.warn("[KADIM][TRANSITION] #" + TRANSITION_ID + " not found");
                return null;
            }

            overlay.classList.remove("is-fading-out", "is-loading");
            overlay.classList.add("is-visible");

            return overlay;

        },

        hideOverlay() {

            const overlay = document.getElementById(TRANSITION_ID);

            if (document.body) {
                document.body.classList.remove("kadim-gallery-transition");
            }

            if (!overlay) {
                return Promise.resolve();
            }

            overlay.classList.add("is-fading-out");
            overlay.classList.remove("is-visible", "is-loading");

            return new Promise(function (resolve) {

                window.setTimeout(function () {
                    overlay.classList.remove("is-fading-out");
                    resolve();
                }, FADE_OUT_MS);

            });

        },

        prepareVideo(config) {

            const video = document.getElementById(INTRO_VIDEO_ID);

            if (!video) return null;

            video.removeAttribute("loop");
            video.removeAttribute("autoplay");
            video.loop = false;
            video.autoplay = false;
            video.muted = true;
            video.playsInline = true;
            video.setAttribute("playsinline", "");
            video.setAttribute("muted", "");

            if (config && config.transitionVideo) {
                const source = video.querySelector("source");

                if (source) {
                    source.src = config.transitionVideo;
                } else {
                    video.src = config.transitionVideo;
                }

                video.load();
            }

            return video;

        },

        playIntro(config) {

            this.showOverlay();
            const video = this.prepareVideo(config);

            if (!video) {
                return Promise.resolve({ skipped: true });
            }

            const self = this;

            return new Promise(function (resolve) {

                let settled = false;

                function finish(reason) {

                    if (settled) return;
                    settled = true;

                    video.onended = null;
                    video.onerror = null;
                    video.onloadeddata = null;
                    video.oncanplay = null;

                    if (self._timer !== null) {
                        window.clearTimeout(self._timer);
                        self._timer = null;
                    }

                    console.log("[KADIM][TRANSITION] Intro complete:", reason);
                    resolve({ skipped: false, reason: reason });

                }

                function triggerPlay() {

                    console.log("[KADIM][TRANSITION] video.play()");

                    const playResult = video.play();

                    if (playResult && typeof playResult.then === "function") {
                        playResult.catch(function (error) {
                            console.warn("[KADIM][TRANSITION] play blocked", error);
                            finish("play-blocked");
                        });
                    }

                }

                video.onended = function () {
                    finish("ended");
                };

                video.onerror = function () {
                    finish("error");
                };

                self._timer = window.setTimeout(function () {
                    finish("timeout");
                }, VIDEO_FALLBACK_MS);

                if (video.readyState >= 2) {
                    triggerPlay();
                } else {
                    video.onloadeddata = function () {
                        video.onloadeddata = null;
                        triggerPlay();
                    };
                    video.oncanplay = function () {
                        video.oncanplay = null;
                        triggerPlay();
                    };
                    window.setTimeout(function () {
                        if (!settled && video.paused) {
                            triggerPlay();
                        }
                    }, 250);
                }

            });

        },

        emitEnded(payload) {

            if (!window.KadimEvents || !window.KadimConstants) return;

            const detail = payload || {};

            // Primary Gallery handoff signal
            window.KadimEvents.emit(
                window.KadimConstants.Events.TRANSITION_ENDED,
                detail
            );

            // Legacy alias kept for compatibility
            window.KadimEvents.emit(
                window.KadimConstants.Events.TRANSITION_END,
                detail
            );

        },

        init() {

            if (this.initialized) {
                this.ensureConfig();
                return;
            }

            this.initialized = true;
            this.state = "INITIALIZED";
            this.ensureConfig();

            console.log("[KADIM][TRANSITION] Controller Initialized");

        },

        /**
         * Run intro after hero:finished.
         * Parallel: intro video + hidden Gallery iframe preload.
         * Emits ended only when both complete; overlay shows spinner if video ends first.
         */
        start(payload) {

            if (this.started) {
                return Promise.resolve({ alreadyStarted: true });
            }

            this.started = true;
            this.state = "RUNNING";

            const self = this;

            return this.ensureConfig()
                .then(function (config) {

                    const overlay = self.showOverlay();

                    if (window.KadimEvents && window.KadimConstants) {
                        window.KadimEvents.emit(
                            window.KadimConstants.Events.TRANSITION_START,
                            {
                                source: "hero:finished",
                                hero: payload || null
                            }
                        );
                    }

                    console.log("[KADIM][STATUS] Transition started — parallel gallery preload");

                    const preloadPromise = (
                        window.KadimGalleryController &&
                        typeof window.KadimGalleryController.preloadFrame === "function"
                    )
                        ? window.KadimGalleryController.preloadFrame(config)
                        : Promise.resolve({ skipped: true });

                    const introPromise = self.playIntro(config);

                    introPromise.then(function () {

                        if (
                            overlay &&
                            window.KadimGalleryController &&
                            !window.KadimGalleryController._iframeReady
                        ) {
                            overlay.classList.add("is-loading");
                            console.log("[KADIM][STATUS] Intro done — waiting for gallery preload");
                        }

                    });

                    return Promise.all([introPromise, preloadPromise])
                        .then(function (results) {

                            const introResult = results[0];

                            if (overlay) {
                                overlay.classList.remove("is-loading");
                            }

                            self.state = "ENDED";

                            const endedPayload = {
                                source: "transition",
                                reason: introResult && introResult.reason,
                                hero: payload || null,
                                ambientAudio: config.ambientAudio || null,
                                frameUrl: config.frameUrl || null,
                                iframePreloaded: true
                            };

                            console.log("[KADIM][STATUS] Transition ended - gallery reveal under overlay");

                            self.emitEnded(endedPayload);

                            return new Promise(function (resolve) {
                                requestAnimationFrame(function () {
                                    requestAnimationFrame(resolve);
                                });
                            }).then(function () {
                                return self.hideOverlay();
                            }).then(function () {
                                return endedPayload;
                            });


                        });

                })
                .catch(function (error) {

                    self.started = false;
                    self.state = "INITIALIZED";
                    console.error("[KADIM][TRANSITION] start() failed", error);
                    throw error;

                });

        },

        destroy() {

            if (this._timer !== null) {
                window.clearTimeout(this._timer);
                this._timer = null;
            }

            const overlay = document.getElementById(TRANSITION_ID);

            if (overlay) {
                overlay.classList.remove("is-visible", "is-fading-out", "is-loading");
            }

            if (document.body) {
                document.body.classList.remove("kadim-gallery-transition");
            }

            this.initialized = false;
            this.started = false;
            this.config = null;
            this._configPromise = null;
            this.state = "DESTROYED";

            console.log("[KADIM][TRANSITION] Controller Destroyed");

        }

    };

    window.KadimTransitionController = TransitionController;

    window.KadimEngine.register(
        window.KadimConstants.Modules.TRANSITION,
        TransitionController
    );

    console.log("[KADIM][TRANSITION] Controller Ready.");

})(window);
