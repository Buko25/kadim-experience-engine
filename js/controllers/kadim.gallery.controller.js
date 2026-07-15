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

    const DEFAULT_TIMING = {
        SCROLL_BRIDGE_DOWN_EXIT: 420,
        SCROLL_BRIDGE_UP_ENTER: 420,
        SCROLL_BRIDGE_UP_HERO: 720,
        SCROLL_BRIDGE_FOLLOW_MS: 1200,
        VIEWPORT_TRANSITION_MS: 700
    };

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

        _hasBootedOnce: false,

        _scrollLocked: false,

        _releaseIntent: 0,

        _wheelHandler: null,

        _touchHandler: null,

        _keyHandler: null,

        _autoReleaseTimer: null,

        viewportMode: "none",

        scrollBridgeActive: false,

        _scrollBridgeBound: false,

        _scrollBridgeHandler: null,

        _downIntent: 0,

        _upIntent: 0,

        _followUntil: 0,

        _followHandler: null,

        _viewportTimer: null,

        shellElements: SHELL_ELEMENTS,

        getTiming(key) {

            if (
                window.KadimConstants &&
                window.KadimConstants.Timing &&
                typeof window.KadimConstants.Timing[key] === "number"
            ) {
                return window.KadimConstants.Timing[key];
            }

            return DEFAULT_TIMING[key];

        },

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
            const firstEntry = !this._hasBootedOnce;

            this.enableScrollLock();

            if (document.body) {
                document.body.classList.remove(
                    "kadim-hero-active",
                    "kadim-hero-finalizing",
                    "kadim-gallery-released",
                    "kadim-gallery-hidden"
                );
                document.body.classList.add("kadim-gallery-ready");

                if (firstEntry) {
                    document.body.classList.add("kadim-gallery-first-entry");
                } else {
                    document.body.classList.remove("kadim-gallery-first-entry");
                }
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

                GalleryController._hasBootedOnce = true;
                GalleryController.viewportMode = "fullscreen";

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
                        self.exitFullscreenSmooth("wheel-intent");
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
                        self.exitFullscreenSmooth("escape");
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
                        "[KADIM][STATUS] Gallery scroll lock auto-release — fullscreen kept"
                    );

                    self.releaseScrollLockOnly("auto-timeout");
                    self.enableScrollBridge();

                }, autoReleaseMs);

                console.log("[KADIM][STATUS] Gallery scroll lock enabled");

            }, delay);

        },

        enterFullscreenViewport() {

            if (document.body) {
                document.body.classList.remove("kadim-gallery-released");
                document.body.classList.add("kadim-gallery-ready");
            }

            this.viewportMode = "fullscreen";

        },

        enterInlineViewport() {

            if (document.body) {
                document.body.classList.remove("kadim-gallery-ready", "kadim-gallery-entering", "kadim-gallery-exiting");
                document.body.classList.add("kadim-gallery-released");
            }

            this.viewportMode = "inline";

        },

        releaseGalleryViewport() {

            this.enterInlineViewport();

        },

        clearAutoReleaseTimer() {

            if (this._autoReleaseTimer !== null) {
                window.clearTimeout(this._autoReleaseTimer);
                this._autoReleaseTimer = null;
            }

        },

        clearViewportTimer() {

            if (this._viewportTimer !== null) {
                window.clearTimeout(this._viewportTimer);
                this._viewportTimer = null;
            }

        },

        releaseScrollLockOnly(reason) {

            if (!this._scrollLocked) return;

            this._scrollLocked = false;
            this._releaseIntent = 0;

            this.clearAutoReleaseTimer();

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

        },

        enableScrollBridge() {

            if (this._scrollBridgeBound || !this.started) return;

            this._scrollBridgeHandler = this.handleScrollBridge.bind(this);
            window.addEventListener("wheel", this._scrollBridgeHandler, { passive: false });
            this._scrollBridgeBound = true;
            this.scrollBridgeActive = true;

            console.log("[KADIM][STATUS] Gallery scroll bridge enabled");

        },

        disableScrollBridge() {

            this.scrollBridgeActive = false;

            if (this._scrollBridgeHandler) {
                window.removeEventListener("wheel", this._scrollBridgeHandler);
                this._scrollBridgeHandler = null;
            }

            this._scrollBridgeBound = false;
            this._downIntent = 0;
            this._upIntent = 0;
            this.stopFollowWindow();

        },

        isGalleryApproachingFromBelow() {

            const wrapper = this.getShellElement("wrapper");

            if (!wrapper) return false;

            const rect = wrapper.getBoundingClientRect();
            const vh = window.innerHeight;

            return rect.top < vh * 0.88 && rect.bottom > vh * 0.05;

        },

        handleScrollBridge(event) {

            if (
                !this.scrollBridgeActive ||
                !this.started ||
                (window.KadimHero && typeof window.KadimHero.isReverseScrubActive === "function" &&
                    window.KadimHero.isReverseScrubActive())
            ) {
                return;
            }

            const downTh = this.getTiming("SCROLL_BRIDGE_DOWN_EXIT");
            const upEnterTh = this.getTiming("SCROLL_BRIDGE_UP_ENTER");
            const upHeroTh = this.getTiming("SCROLL_BRIDGE_UP_HERO");

            if (this.viewportMode === "fullscreen") {

                if (event.deltaY > 0) {
                    this._downIntent += event.deltaY;
                    this._upIntent = 0;

                    if (this._downIntent >= downTh) {
                        if (event.cancelable) event.preventDefault();
                        this._downIntent = 0;
                        this.exitFullscreenSmooth("scroll-down");
                        return;
                    }

                    if (event.cancelable) event.preventDefault();
                    return;
                }

                if (event.deltaY < 0) {
                    this._upIntent += Math.abs(event.deltaY);
                    this._downIntent = 0;

                    if (this._upIntent >= upHeroTh) {
                        if (event.cancelable) event.preventDefault();
                        this._upIntent = 0;
                        this.enterHeroReverse();
                        return;
                    }

                    if (event.cancelable) event.preventDefault();
                }

                return;

            }

            if (this.viewportMode === "inline") {

                if (event.deltaY < 0 && this.isGalleryApproachingFromBelow()) {
                    this._upIntent += Math.abs(event.deltaY);

                    if (this._upIntent >= upEnterTh) {
                        if (event.cancelable) event.preventDefault();
                        this._upIntent = 0;
                        this.enterFullscreenSmooth("scroll-up");
                    }

                    return;
                }

                this._upIntent = 0;

            }

        },

        exitFullscreenSmooth(reason) {

            if (this.viewportMode !== "fullscreen") return;

            const self = this;
            const transitionMs = this.getTiming("VIEWPORT_TRANSITION_MS");

            this.releaseScrollLockOnly(reason || "scroll-down");
            this._downIntent = 0;
            this._upIntent = 0;

            if (document.body) {
                document.body.classList.add("kadim-gallery-exiting");
            }

            this.clearViewportTimer();

            this._viewportTimer = window.setTimeout(function () {

                self.enterInlineViewport();

                if (document.body) {
                    document.body.classList.remove("kadim-gallery-exiting");
                }

                console.log("[KADIM][STATUS] Gallery exited fullscreen:", reason || "scroll-down");

                if (window.KadimEvents && window.KadimConstants) {
                    window.KadimEvents.emit(
                        window.KadimConstants.Events.GALLERY_LEFT,
                        { reason: reason || "scroll-down" }
                    );
                }

                self.enableScrollBridge();

            }, transitionMs);

        },

        enterFullscreenSmooth(reason) {

            if (this.viewportMode !== "inline") return;

            const self = this;
            const transitionMs = this.getTiming("VIEWPORT_TRANSITION_MS");
            const followMs = this.getTiming("SCROLL_BRIDGE_FOLLOW_MS");

            this._downIntent = 0;
            this._upIntent = 0;

            if (document.body) {
                document.body.classList.remove("kadim-gallery-released", "kadim-gallery-hidden");
                document.body.classList.add("kadim-gallery-entering", "kadim-gallery-ready");
            }

            this.viewportMode = "fullscreen";
            this.startFollowWindow(followMs);

            this.clearViewportTimer();

            this._viewportTimer = window.setTimeout(function () {

                if (document.body) {
                    document.body.classList.remove("kadim-gallery-entering");
                }

                const wrapper = self.getShellElement("wrapper");

                if (wrapper && typeof wrapper.scrollIntoView === "function") {
                    wrapper.scrollIntoView({ block: "center", behavior: "smooth" });
                }

                console.log("[KADIM][STATUS] Gallery re-entered fullscreen:", reason || "scroll-up");

                if (window.KadimEvents && window.KadimConstants) {
                    window.KadimEvents.emit(
                        window.KadimConstants.Events.GALLERY_REENTERED,
                        { reason: reason || "scroll-up" }
                    );
                }

            }, transitionMs);

        },

        startFollowWindow(durationMs) {

            const self = this;
            let followDelta = 0;

            this.stopFollowWindow();

            this._followUntil = Date.now() + durationMs;

            this._followHandler = function (event) {

                if (Date.now() > self._followUntil) {
                    self.stopFollowWindow();
                    return;
                }

                if (event.deltaY >= 0) return;

                followDelta += event.deltaY;

                const wrapper = self.getShellElement("wrapper");

                if (!wrapper) return;

                const offset = Math.max(-96, Math.min(0, followDelta * 0.28));
                wrapper.style.transform = "translateY(" + offset + "px)";

            };

            window.addEventListener("wheel", this._followHandler, { passive: true });

            window.setTimeout(function () {
                self.stopFollowWindow();
            }, durationMs);

        },

        stopFollowWindow() {

            if (this._followHandler) {
                window.removeEventListener("wheel", this._followHandler);
                this._followHandler = null;
            }

            const wrapper = this.getShellElement("wrapper");

            if (wrapper) {
                wrapper.style.transform = "";
            }

            this._followUntil = 0;

        },

        enterHeroReverse() {

            if (this.viewportMode !== "fullscreen") return;

            console.log("[KADIM][STATUS] Entering hero reverse from gallery");

            this.disableScrollBridge();
            this.releaseScrollLockOnly("hero-reverse");
            this.stopFollowWindow();
            this.clearViewportTimer();

            if (document.body) {
                document.body.classList.remove(
                    "kadim-gallery-ready",
                    "kadim-gallery-released",
                    "kadim-gallery-entering",
                    "kadim-gallery-exiting"
                );
                document.body.classList.add("kadim-hero-reverse-active", "kadim-gallery-hidden");
            }

            this.viewportMode = "none";

            if (window.KadimEngine && typeof window.KadimEngine.resume === "function") {
                window.KadimEngine.resume();
            }

            if (
                window.KadimHero &&
                typeof window.KadimHero.beginReverseScrub === "function"
            ) {
                window.KadimHero.beginReverseScrub();
            }

        },

        onHeroReverseEnded() {

            if (document.body) {
                document.body.classList.remove("kadim-hero-reverse-active", "kadim-gallery-hidden");
                document.body.classList.add("kadim-gallery-released");
            }

            const wrapper = this.getShellElement("wrapper");

            if (wrapper) {
                wrapper.classList.add("is-visible", "is-loaded");
            }

            this.viewportMode = "inline";
            this._downIntent = 0;
            this._upIntent = 0;
            this.enableScrollBridge();

            console.log("[KADIM][STATUS] Hero reverse ended — gallery inline restored");

        },

        releaseScrollLock(reason) {

            this.releaseScrollLockOnly(reason);
            this.exitFullscreenSmooth(reason || "manual");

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

            const configPromise = transitionPayload && transitionPayload.frameUrl
                ? Promise.resolve(Object.assign({}, this.config || {}, transitionPayload))
                : this.ensureConfig();

            return configPromise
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
                    self.releaseScrollLockOnly("start-failed");
                    self.prepareShellIdle();
                    console.error("[KADIM][GALLERY] start() failed", error);
                    throw error;

                });

        },

        destroy() {

            this.clearAutoReleaseTimer();
            this.clearViewportTimer();
            this.disableScrollBridge();
            this.stopFollowWindow();
            this.releaseScrollLockOnly("destroy");

            if (document.body) {
                document.body.classList.remove(
                    "kadim-gallery-ready",
                    "kadim-gallery-scroll-lock",
                    "kadim-gallery-released",
                    "kadim-gallery-entering",
                    "kadim-gallery-exiting",
                    "kadim-gallery-hidden",
                    "kadim-hero-reverse-active",
                    "kadim-gallery-first-entry"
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
            this._hasBootedOnce = false;
            this.viewportMode = "none";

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
