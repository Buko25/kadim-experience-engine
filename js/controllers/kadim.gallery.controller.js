/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Gallery Controller
File    : kadim.gallery.controller.js
Version : 1.0.0-alpha
Status  : Development

Role    : Scene Launcher + Scroll Lock
Sequence:
  1) Idle — gallery hidden, iframe blank
  2) Listen for kadim:transition:ended (via Gallery module)
  3) Reveal wrapper → set iframe src
  4) Scroll lock while gallery active

====================================================
*/

(function (window) {

    "use strict";

    console.log("[KADIM][GALLERY] Controller Initializing...");

    if (!window.KadimConstants) {
        console.error("[KADIM][GALLERY] Constants not found.");
        return;
    }

    if (!window.KadimEngine) {
        console.error("[KADIM][GALLERY] Engine not found.");
        return;
    }

    const FRAME_ID = "kadimFrame";
    const WRAPPER_ID = "kadimGaleriWrapper";
    const TRANSITION_ID = "kadimTransition";
    const LOADING_BAR_ID = "kadimLoadingBar";
    const ROTATE_OVERLAY_ID = "kadimRotateOverlay";
    const RELEASE_WHEEL_THRESHOLD = 480;

    const SHELL_ELEMENTS = {
        transition: TRANSITION_ID,
        wrapper: WRAPPER_ID,
        frame: FRAME_ID,
        loadingBar: LOADING_BAR_ID,
        rotateOverlay: ROTATE_OVERLAY_ID
    };

    const GalleryController = {

        state: window.KadimConstants.GalleryStates.IDLE,

        initialized: false,

        started: false,

        config: null,

        _configPromise: null,

        _frame: null,

        _iframeReady: false,

        _scrollLocked: false,

        _releaseIntent: 0,

        _wheelHandler: null,

        _touchHandler: null,

        _keyHandler: null,

        _autoReleaseTimer: null,

        shellElements: SHELL_ELEMENTS,

        getState() {

            return this.state;

        },

        getShellElement(key) {

            const id = this.shellElements[key];
            return id ? document.getElementById(id) : null;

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

            this._configPromise = fetch(configUrl, { credentials: "same-origin" })
                .then(function (response) {

                    if (!response.ok) {
                        throw new Error(
                            "Gallery config HTTP " + response.status + " @ " + configUrl
                        );
                    }

                    return response.json();

                })
                .then(function (config) {

                    if (!config || !config.frameUrl) {
                        throw new Error("gallery.config.json missing frameUrl");
                    }

                    GalleryController.config = config;
                    console.log("[KADIM][GALLERY] Config loaded", config);
                    return config;

                })
                .catch(function (error) {

                    GalleryController._configPromise = null;
                    console.error("[KADIM][GALLERY] Config load failed", error);
                    throw error;

                });

            return this._configPromise;

        },

        prepareShellIdle() {

            const wrapper = this.getShellElement("wrapper");
            const frame = this.getShellElement("frame");

            if (wrapper) {
                wrapper.classList.remove("is-visible", "is-loaded");
            }

            if (frame) {
                frame.removeAttribute("src");
                try {
                    frame.src = "about:blank";
                } catch (error) {
                    // ignore
                }
            }

            if (document.body) {
                document.body.classList.remove("kadim-gallery-scroll-lock");
            }

            this._iframeReady = false;

        },

        waitForFrameLoad(frame, frameUrl) {

            const self = this;

            return new Promise(function (resolve, reject) {

                let settled = false;

                function cleanup() {
                    frame.removeEventListener("load", onLoad);
                    frame.removeEventListener("error", onError);
                }

                function onLoad() {

                    if (settled) return;

                    if (!frame.src || frame.src.indexOf("about:blank") !== -1) {
                        return;
                    }

                    settled = true;
                    cleanup();

                    self._iframeReady = true;
                    console.log("[KADIM][GALLERY] iframe load complete");

                    resolve({
                        frame: frame,
                        frameUrl: frameUrl
                    });

                }

                function onError() {

                    if (settled) return;
                    settled = true;
                    cleanup();
                    reject(new Error("[KADIM][GALLERY] iframe failed to load: " + frameUrl));

                }

                frame.addEventListener("load", onLoad);
                frame.addEventListener("error", onError);

                    if (
                        frame.src &&
                        frame.src.indexOf("about:blank") === -1 &&
                        (
                            frame.src.indexOf(frameUrl.replace(/\/$/, "")) !== -1 ||
                            frame.src.indexOf(frameUrl) !== -1
                        ) &&
                        frame.contentWindow
                    ) {
                        try {
                            if (frame.contentDocument && frame.contentDocument.readyState === "complete") {
                                onLoad();
                                return;
                            }
                        } catch (error) {
                            // cross-origin — rely on load event
                        }
                    }

                frame.removeAttribute("src");
                frame.src = frameUrl;

            });

        },

        /**
         * Hidden preload during transition intro (wrapper stays hidden).
         */
        preloadFrame(config) {

            const frame = document.getElementById(FRAME_ID);

            if (!frame) {
                return Promise.reject(
                    new Error("[KADIM][GALLERY] #" + FRAME_ID + " not found for preload.")
                );
            }

            this._frame = frame;
            this._iframeReady = false;

            const frameUrl = config.frameUrl;

            console.log("[KADIM][STATUS] Gallery preload started (hidden)", frameUrl);

            return this.waitForFrameLoad(frame, frameUrl);

        },

        launchFrame(config) {

            const frame = document.getElementById(FRAME_ID);
            const loader = document.getElementById(LOADING_BAR_ID);

            if (!frame) {
                return Promise.reject(
                    new Error("[KADIM][GALLERY] #" + FRAME_ID + " not found in gallery-shell.")
                );
            }

            this._frame = frame;

            if (loader) {
                loader.style.display = "";
            }

            const frameUrl = config.frameUrl;

            if (this._iframeReady) {
                console.log("[KADIM][GALLERY] iframe already preloaded — skipping src set");
                return Promise.resolve({
                    frame: frame,
                    frameUrl: frameUrl,
                    preloaded: true
                });
            }

            console.log("[KADIM][GALLERY] Launching iframe src", frameUrl);

            return this.waitForFrameLoad(frame, frameUrl);

        },

        revealGalleryWrapperAndActivate(config) {

            const wrapper = document.getElementById(WRAPPER_ID);

            if (document.body) {
                document.body.classList.add("kadim-gallery-ready");
            }

            if (wrapper) {
                wrapper.classList.add("is-visible");
            }

            console.log("[KADIM][STATUS] Gallery wrapper visible — activating iframe");

            return this.launchFrame(config).then(function (result) {

                const loader = document.getElementById(LOADING_BAR_ID);

                if (wrapper) {
                    if (loader) {
                        window.setTimeout(function () {
                            wrapper.classList.add("is-loaded");
                            loader.style.display = "none";
                        }, 800);
                    } else {
                        wrapper.classList.add("is-loaded");
                    }
                }

                GalleryController.enableScrollLock();

                return result;

            });

        },

        enableScrollLock() {

            if (this._scrollLocked) return;

            this._scrollLocked = true;
            this._releaseIntent = 0;

            if (document.body) {
                document.body.classList.add("kadim-gallery-scroll-lock");
            }

            const delay = (
                window.KadimConstants &&
                window.KadimConstants.Timing &&
                window.KadimConstants.Timing.SCROLL_LOCK_DELAY
            ) || 300;

            const self = this;

            window.setTimeout(function () {

                if (!self._scrollLocked) return;

                self._wheelHandler = function (event) {

                    if (!self._scrollLocked) return;

                    event.preventDefault();

                    if (event.deltaY > 0) {
                        self._releaseIntent += event.deltaY;
                    } else {
                        self._releaseIntent = Math.max(0, self._releaseIntent + event.deltaY);
                    }

                    if (self._releaseIntent >= RELEASE_WHEEL_THRESHOLD) {
                        self.releaseScrollLock("wheel-intent");
                    }

                };

                self._touchHandler = function (event) {

                    if (!self._scrollLocked) return;

                    const wrapper = document.getElementById(WRAPPER_ID);

                    if (wrapper && event.target && wrapper.contains(event.target)) {
                        if (event.cancelable) {
                            event.preventDefault();
                        }
                    }

                };

                self._keyHandler = function (event) {

                    if (!self._scrollLocked) return;

                    if (event.key === "Escape") {
                        self.releaseScrollLock("escape");
                    }

                };

                window.addEventListener("wheel", self._wheelHandler, { passive: false });
                window.addEventListener("touchmove", self._touchHandler, { passive: false });
                window.addEventListener("keydown", self._keyHandler);

                const autoReleaseMs = (
                    window.KadimConstants &&
                    window.KadimConstants.Timing &&
                    window.KadimConstants.Timing.SCROLL_LOCK_AUTO_RELEASE_MS
                ) || 30000;

                if (self._autoReleaseTimer !== null) {
                    window.clearTimeout(self._autoReleaseTimer);
                }

                self._autoReleaseTimer = window.setTimeout(function () {

                    if (!self._scrollLocked) return;

                    console.log(
                        "[KADIM][STATUS] Gallery scroll lock auto-release",
                        autoReleaseMs + "ms"
                    );

                    self.releaseScrollLock("auto-timeout");

                }, autoReleaseMs);

                console.log("[KADIM][STATUS] Gallery scroll lock enabled");

            }, delay);

        },

        releaseGalleryViewport() {

            if (document.body) {
                document.body.classList.remove("kadim-gallery-ready");
                document.body.classList.add("kadim-gallery-released");
            }

        },

        clearAutoReleaseTimer() {

            if (this._autoReleaseTimer !== null) {
                window.clearTimeout(this._autoReleaseTimer);
                this._autoReleaseTimer = null;
            }

        },

        releaseScrollLock(reason) {

            if (!this._scrollLocked) return;

            this._scrollLocked = false;
            this._releaseIntent = 0;

            this.clearAutoReleaseTimer();
            this.releaseGalleryViewport();

            if (document.body) {
                document.body.classList.remove("kadim-gallery-scroll-lock");
            }

            if (this._wheelHandler) {
                window.removeEventListener("wheel", this._wheelHandler);
                this._wheelHandler = null;
            }

            if (this._touchHandler) {
                window.removeEventListener("touchmove", this._touchHandler);
                this._touchHandler = null;
            }

            if (this._keyHandler) {
                window.removeEventListener("keydown", this._keyHandler);
                this._keyHandler = null;
            }

            console.log("[KADIM][STATUS] Gallery scroll lock released:", reason || "manual");

            if (window.KadimEvents && window.KadimConstants) {
                window.KadimEvents.emit(
                    window.KadimConstants.Events.GALLERY_LEFT,
                    {
                        reason: reason || "manual"
                    }
                );
            }

        },

        init() {

            if (this.initialized) {
                this.ensureConfig();
                this.prepareShellIdle();
                return;
            }

            this.initialized = true;
            this.state = window.KadimConstants.GalleryStates.INITIALIZED;

            console.log("[KADIM][GALLERY] Controller Initialized");

            this.prepareShellIdle();
            this.ensureConfig();

        },

        /**
         * Called after kadim:transition:ended.
         * Reveals wrapper; iframe may already be preloaded during transition.
         */
        start(transitionPayload) {

            if (this.started) {
                return Promise.resolve({
                    alreadyStarted: true,
                    frameUrl: this.config && this.config.frameUrl,
                    preloaded: this._iframeReady
                });
            }

            this.started = true;
            this.state = window.KadimConstants.GalleryStates.RUNNING;

            console.log(
                "[KADIM][GALLERY] Controller Started — after transition:ended",
                this._iframeReady ? "(preloaded)" : "(cold load)"
            );

            const self = this;

            return this.ensureConfig()
                .then(function (config) {

                    const merged = {
                        frameUrl: (transitionPayload && transitionPayload.frameUrl) || config.frameUrl,
                        ambientAudio: (transitionPayload && transitionPayload.ambientAudio) || config.ambientAudio || null,
                        transitionVideo: config.transitionVideo
                    };

                    return self.revealGalleryWrapperAndActivate(merged)
                        .then(function (frameResult) {

                            console.log(
                                "[KADIM][STATUS] Scene launched",
                                frameResult.frameUrl
                            );

                            return {
                                frame: frameResult.frame,
                                frameUrl: frameResult.frameUrl,
                                ambientAudio: merged.ambientAudio
                            };

                        });

                })
                .catch(function (error) {

                    self.started = false;
                    self.state = window.KadimConstants.GalleryStates.INITIALIZED;
                    self.prepareShellIdle();
                    console.error("[KADIM][GALLERY] start() failed", error);
                    throw error;

                });

        },

        destroy() {

            this.clearAutoReleaseTimer();
            this.releaseScrollLock("destroy");

            if (document.body) {
                document.body.classList.remove(
                    "kadim-gallery-ready",
                    "kadim-gallery-scroll-lock",
                    "kadim-gallery-released"
                );
            }

            if (this._frame) {
                this._frame.removeAttribute("src");
                try {
                    this._frame.src = "about:blank";
                } catch (error) {
                    // ignore
                }
                this._frame = null;
            }

            this.prepareShellIdle();

            this.state = window.KadimConstants.GalleryStates.DESTROYED;
            this.initialized = false;
            this.started = false;
            this.config = null;
            this._configPromise = null;
            this._iframeReady = false;

            console.log("[KADIM][GALLERY] Controller Destroyed");

        }

    };

    window.KadimGalleryController = GalleryController;

    window.KadimEngine.register(
        window.KadimConstants.Modules.GALLERY,
        GalleryController
    );

    console.log("[KADIM][GALLERY] Controller Ready.");

})(window);
