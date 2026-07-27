/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Transition Controller
File    : kadim.transition.controller.js
Version : 1.2.0-alpha
Status  : Development

Role    : First-pass camouflage only
          1) Cover last frame with blur/logo
          2) Under cover: hide Hero + prepare Gallery fullscreen
          3) Fade only when video ended AND iframe ready
          User never sees PlayCanvas splash or Hero/Gallery swap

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
    const VIDEO_FALLBACK_MS = 12000;
    const COVER_SETTLE_MS = 120;

    const TransitionController = {

        state: "IDLE",

        initialized: false,

        started: false,

        firstPassComplete: false,

        config: null,

        _configPromise: null,

        _timer: null,

        getState() {

            return this.state;

        },

        getFadeMs() {

            return (
                window.KadimConstants &&
                window.KadimConstants.Timing &&
                window.KadimConstants.Timing.OVERLAY_FADE_MS
            ) || 1400;

        },

        resolveConfigUrl() {

            if (window.KadimHost && typeof window.KadimHost.configUrl === "string" && window.KadimHost.configUrl) {
                return window.KadimHost.configUrl;
            }

            if (
                window.KadimHost &&
                typeof window.KadimHost.baseUri === "string" &&
                window.KadimHost.baseUri
            ) {
                return String(window.KadimHost.baseUri).replace(/\/?$/, "/") + "gallery.config.json";
            }

            if (
                window.location &&
                typeof window.location.pathname === "string" &&
                window.location.pathname.indexOf("/test/") !== -1
            ) {
                return "../gallery.config.json";
            }

            return "/kadim-engine/gallery.config.json";

        },

        resolveAssetUrl(url) {

            if (!url || typeof url !== "string") return url;

            const inLab = (
                window.location &&
                typeof window.location.pathname === "string" &&
                window.location.pathname.indexOf("/test/") !== -1
            );

            if (inLab) {
                if (url.indexOf("/kadim-engine/assets/") === 0) {
                    return ".." + url.replace("/kadim-engine", "");
                }

                if (url.indexOf("/assets/") === 0) {
                    return ".." + url;
                }

                return url;
            }

            /* WP host: rewrite /kadim-engine/... against KadimHost.baseUri when set */
            if (
                window.KadimHost &&
                typeof window.KadimHost.baseUri === "string" &&
                window.KadimHost.baseUri &&
                url.indexOf("/kadim-engine/") === 0
            ) {
                return String(window.KadimHost.baseUri).replace(/\/?$/, "/") +
                    url.replace(/^\/kadim-engine\//, "");
            }

            return url;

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

                    if (self.config.transitionVideo) {
                        self.config.transitionVideo = self.resolveAssetUrl(
                            self.config.transitionVideo
                        );
                    }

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
                document.body.classList.remove("kadim-gallery-ready", "kadim-gallery-released");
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
            const fadeMs = this.getFadeMs();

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
                }, fadeMs);

            });

        },

        waitCoverOpaque() {

            return new Promise(function (resolve) {

                requestAnimationFrame(function () {
                    requestAnimationFrame(function () {
                        window.setTimeout(resolve, COVER_SETTLE_MS);
                    });
                });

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
                const videoUrl = config.transitionVideo;

                if (source) {
                    source.src = videoUrl;
                } else {
                    video.src = videoUrl;
                }

                video.load();
            }

            return video;

        },

        playIntro(config) {

            const video = this.prepareVideo(config);

            if (!video) {
                return Promise.resolve({ skipped: true, reason: "no-video" });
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

                    console.log("[KADIM][STATUS] Logo_hareketli play() under camouflage");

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

            window.KadimEvents.emit(
                window.KadimConstants.Events.TRANSITION_ENDED,
                detail
            );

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
         * Camouflage handoff (first pass only):
         * Cover last frame → invisible swap under cover → fade when ready.
         */
        start(payload) {

            if (this.started || this.firstPassComplete) {
                return Promise.resolve({ alreadyStarted: true });
            }

            this.started = true;
            this.state = "RUNNING";

            const self = this;

            return this.ensureConfig()
                .then(function (config) {

                    const overlay = self.showOverlay();

                    console.log("[KADIM][STATUS] Camouflage cover on last frame");

                    return self.waitCoverOpaque().then(function () {

                        if (
                            window.KadimHero &&
                            typeof window.KadimHero.hideUnderCamouflage === "function"
                        ) {
                            window.KadimHero.hideUnderCamouflage();
                        }

                        if (window.KadimEvents && window.KadimConstants) {
                            window.KadimEvents.emit(
                                window.KadimConstants.Events.TRANSITION_START,
                                {
                                    source: "handoff:request",
                                    firstPass: true,
                                    hero: payload || null,
                                    frameUrl: config.frameUrl || null,
                                    ambientAudio: config.ambientAudio || null
                                }
                            );
                        }

                        console.log("[KADIM][STATUS] Under cover — gallery prepare + logo");

                        const readyPromise = (
                            window.KadimGalleryController &&
                            typeof window.KadimGalleryController.waitUntilIframeReady === "function"
                        )
                            ? window.KadimGalleryController.waitUntilIframeReady(config)
                            : Promise.resolve({ skipped: true });

                        const introPromise = self.playIntro(config);

                        introPromise.then(function () {

                            if (
                                overlay &&
                                window.KadimGalleryController &&
                                !window.KadimGalleryController._iframeReady
                            ) {
                                overlay.classList.add("is-loading");
                                console.log("[KADIM][STATUS] Logo done — breath wait for PlayCanvas ready");
                            }

                        });

                        return Promise.all([introPromise, readyPromise])
                            .then(function (results) {

                                const introResult = results[0];

                                if (overlay) {
                                    overlay.classList.remove("is-loading");
                                }

                                self.state = "ENDED";
                                self.firstPassComplete = true;

                                const endedPayload = {
                                    source: "transition",
                                    firstPass: true,
                                    reason: introResult && introResult.reason,
                                    hero: payload || null,
                                    ambientAudio: config.ambientAudio || null,
                                    frameUrl: config.frameUrl || null,
                                    iframePreloaded: true
                                };

                                console.log("[KADIM][STATUS] Ready under cover — fading camouflage");

                                self.emitEnded(endedPayload);

                                return new Promise(function (resolve) {
                                    requestAnimationFrame(function () {
                                        requestAnimationFrame(resolve);
                                    });
                                }).then(function () {
                                    return self.hideOverlay();
                                }).then(function () {
                                    console.log("[KADIM][STATUS] Camouflage gone — gallery revealed");
                                    // 026c: Observation starts only after video ended + iframe ready + fade done
                                    if (
                                        window.KadimGalleryController &&
                                        typeof window.KadimGalleryController.beginFirstExperienceObservation === "function"
                                    ) {
                                        window.KadimGalleryController.beginFirstExperienceObservation();
                                    }
                                    return endedPayload;
                                });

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
            this.firstPassComplete = false;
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
