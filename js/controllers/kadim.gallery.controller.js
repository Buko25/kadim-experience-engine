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
        SCROLL_BRIDGE_DOWN_EXIT: 280,
        SCROLL_BRIDGE_UP_ENTER: 420,
        SCROLL_BRIDGE_UP_HERO: 720,
        SCROLL_BRIDGE_UP_HERO_INLINE: 160,
        REVERSE_SCRUB_MAX_STEP: 0.025,
        SCROLL_BRIDGE_FOLLOW_MS: 1200,
        VIEWPORT_TRANSITION_MS: 700,
        GALLERY_MANDATORY_LOCK_MS: 3000,
        PLAYCANVAS_SETTLE_MS: 5000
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

        _preloadPromise: null,

        _mandatoryLockUntil: 0,

        _firstEntryLockActive: false,

        /** First Experience: Observation deferred until video ended + gallery ready + camouflage gone */
        _observationDeferred: false,

        _softExitArmed: false,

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

        _exitRail: null,

        _exitRailWheelHandler: null,

        _observeCue: null,

        _exitKeyHandler: null,

        _inlineClickBound: false,

        _inlineClickHandler: null,

        _viewportTransitioning: false,

        _slotSpacer: null,

        _firstPassDisposed: false,

        /** ScrollY saved when opening FS from mid-page click — restored on soft exit */
        _preFullscreenScrollY: null,

        /** Hard park: iframe blanked (GPU failsafe). Soft park uses _softParked. */
        _gpuParked: false,

        /** Soft park: iframe kept, PlayCanvas autoRender/timeScale paused via postMessage. */
        _softParked: false,

        _contextLost: false,

        _softParkCount: 0,

        _hardParkCount: 0,

        _softResumeCount: 0,

        _hardBootCount: 0,

        _softResumeToken: 0,

        _parkObs: null,

        _approachObs: null,

        _gpuMsgBound: false,

        _bootGen: 0,

        _fsPending: null,

        _parkQueued: false,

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

        /** Park/resume telemetry for stress tests (34_TESTING_GUIDE). */
        getParkTelemetry() {

            return {
                softParked: !!this._softParked,
                hardParked: !!this._gpuParked,
                contextLost: !!this._contextLost,
                softParkCount: this._softParkCount | 0,
                hardParkCount: this._hardParkCount | 0,
                softResumeCount: this._softResumeCount | 0,
                hardBootCount: this._hardBootCount | 0,
                iframeReady: !!this._iframeReady,
                frameBlank: this.isFrameBlank(),
                sceneReady: this.isGallerySceneReady(),
                viewportMode: this.viewportMode || null
            };

        },

        getShellElement(key) {

            const id = this.shellElements[key];
            return id ? document.getElementById(id) : null;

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

        postGpuCommand(type) {

            const frame = this.getShellElement("frame") || this._frame;

            if (!frame || !frame.contentWindow) return;

            let target = "*";
            try {
                if (frame.src && frame.src.indexOf("about:blank") === -1) {
                    target = new URL(frame.src, window.location.href).origin;
                }
            } catch (error) {
                target = "*";
            }

            try {
                frame.contentWindow.postMessage({
                    source: "kadim-experience-engine",
                    type: type
                }, target);
            } catch (error2) {
                // ignore
            }

        },

        isFrameBlank() {

            const frame = this.getShellElement("frame") || this._frame;

            if (!frame) return true;

            const src = frame.getAttribute("src") || frame.src || "";

            return !src || src.indexOf("about:blank") !== -1;

        },

        isGallerySceneReady() {

            return (
                !this._softParked &&
                !this._gpuParked &&
                !this._contextLost &&
                this._iframeReady &&
                !this.isFrameBlank() &&
                this.isGalleryCanvasAlive()
            );

        },

        getFrameDocument() {

            const frame = this.getShellElement("frame") || this._frame;

            if (!frame) return null;

            try {
                return frame.contentDocument || null;
            } catch (error) {
                return null;
            }

        },

        isGalleryCanvasAlive() {

            const doc = this.getFrameDocument();

            if (!doc) {
                return !this.isFrameBlank();
            }

            const canvas = doc.querySelector("canvas");

            if (!canvas || canvas.width < 2 || canvas.height < 2) return false;

            try {
                const gl =
                    canvas.getContext("webgl2") ||
                    canvas.getContext("webgl") ||
                    canvas.getContext("experimental-webgl");
                if (gl && typeof gl.isContextLost === "function" && gl.isContextLost()) return false;
            } catch (error) {
                return false;
            }

            return !this.hasPlayCanvasSplash(doc);

        },

        hasPlayCanvasSplash(doc) {

            doc = doc || this.getFrameDocument();

            if (!doc) return false;

            const splash = doc.getElementById("application-splash-wrapper") || doc.getElementById("application-splash");

            if (!splash) return false;

            const style = window.getComputedStyle(splash);

            return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0";

        },

        suppressPlayCanvasSplash() {

            const doc = this.getFrameDocument();

            if (!doc) return;

            if (!doc.getElementById("kadim-host-hide-splash")) {
                const style = doc.createElement("style");
                style.id = "kadim-host-hide-splash";
                style.textContent =
                    "#application-splash-wrapper,#application-splash,#application-splash img{" +
                    "display:none!important;visibility:hidden!important;opacity:0!important;" +
                    "width:0!important;height:0!important;overflow:hidden!important;}";
                (doc.head || doc.documentElement).appendChild(style);
            }

            const splash = doc.getElementById("application-splash-wrapper");

            if (splash) {
                splash.style.setProperty("display", "none", "important");
                splash.style.setProperty("visibility", "hidden", "important");
            }

        },

        revealGalleryScene() {

            this.suppressPlayCanvasSplash();

            if (!this.isGallerySceneReady()) {
                this.showGpuCover(true);
                return false;
            }

            this.hideGpuCover();
            return true;

        },

        isWrapperOffscreen() {

            const wrapper = this.getShellElement("wrapper");

            if (!wrapper) return true;

            const rect = wrapper.getBoundingClientRect();

            return rect.bottom <= 0 || rect.top >= window.innerHeight;

        },

        flushGpuPark() {

            if (this.viewportMode === "fullscreen") return;
            if (this._viewportTransitioning) return;
            if (!this._hasBootedOnce) return;

            const offscreen = this.isWrapperOffscreen();

            if (!offscreen && !this._parkQueued) return;

            this._parkQueued = false;

            if (!offscreen) return;

            this.softParkGallery("wrapper-offscreen-flush");

        },

        canApproachPreload() {

            if (!this._hasBootedOnce) return false;
            if (this.viewportMode === "fullscreen") return false;
            if (this._viewportTransitioning) return false;
            if (this.viewportMode !== "inline" && !this.isStackedLifecycle()) return false;
            return true;

        },

        captureGalleryCover() {

            const wrapper = this.getShellElement("wrapper");
            const frame = this.getShellElement("frame") || this._frame;

            if (!wrapper || !frame) return;

            try {
                const doc = frame.contentDocument;
                const canvas = doc && doc.querySelector("canvas");

                if (!canvas || !canvas.width || !canvas.height) return;

                const url = canvas.toDataURL("image/jpeg", 0.72);

                if (!url || url.length < 64) return;

                wrapper.style.setProperty("--kadim-gallery-cover", "url(\"" + url + "\")");
                wrapper.classList.add("kadim-gallery-has-cover");
            } catch (error) {
                // same-origin only; keep last cover or CSS fallback
            }

        },

        showGpuCover(waiting) {

            const wrapper = this.getShellElement("wrapper");

            if (!wrapper) return;

            wrapper.classList.add("kadim-gallery-gpu-parked");
            wrapper.classList.toggle("kadim-gallery-gpu-waiting", !!waiting);
            wrapper.classList.add("is-visible");

            if (waiting) {
                wrapper.classList.remove("is-loaded");
            }

        },

        hideGpuCover() {

            const wrapper = this.getShellElement("wrapper");

            if (!wrapper) return;

            wrapper.classList.remove("kadim-gallery-gpu-parked", "kadim-gallery-gpu-waiting");
            wrapper.classList.add("is-loaded");

        },

        /**
         * Soft Pause — keep iframe src, pause child GPU via postMessage.
         * Normal Footer → Gallery path. Does NOT blank the iframe.
         */
        softParkGallery(reason) {

            if (this.viewportMode === "fullscreen") return;
            if (this._viewportTransitioning) return;

            const frame = this.getShellElement("frame") || this._frame;

            if (!frame) return;
            if (this._gpuParked && this.isFrameBlank()) return;
            if (this._softParked && !this.isFrameBlank()) return;

            this._softResumeToken = (this._softResumeToken | 0) + 1;
            this.captureGalleryCover();
            this.postGpuCommand("kadim:gpu:park");

            this._softParked = true;
            this._softParkCount = (this._softParkCount | 0) + 1;

            this.showGpuCover(false);

            console.log("[KADIM][STATUS] Gallery GPU soft park", reason || "offscreen");

        },

        /**
         * Hard Park — about:blank failsafe (rc1.5).
         * Only for context loss / dead canvas / failed soft resume.
         * @param {string} [reason]
         * @param {{ force?: boolean }} [opts] force=true bypasses FS/transition guards
         */
        hardParkGallery(reason, opts) {

            const force = !!(opts && opts.force);

            if (!force && this.viewportMode === "fullscreen") return;
            if (!force && this._viewportTransitioning) return;

            const frame = this.getShellElement("frame") || this._frame;

            if (!frame) return;
            if (this._gpuParked && this.isFrameBlank()) return;

            this._softResumeToken = (this._softResumeToken | 0) + 1;
            this.captureGalleryCover();
            this.postGpuCommand("kadim:gpu:park");

            this._bootGen += 1;
            this._softParked = false;
            this._gpuParked = true;
            this._iframeReady = false;
            this._preloadPromise = null;
            this._hardParkCount = (this._hardParkCount | 0) + 1;

            this.showGpuCover(false);

            try {
                frame.removeAttribute("src");
                frame.src = "about:blank";
            } catch (error) {
                // ignore
            }

            console.log("[KADIM][STATUS] Gallery GPU hard park", reason || "failsafe");

        },

        /** @deprecated Prefer softParkGallery; kept as soft-first entry for callers. */
        parkGalleryGpu(reason) {

            this.softParkGallery(reason);

        },

        softResumeGallery(reason) {

            const self = this;
            const frame = this.getShellElement("frame") || this._frame;

            if (!frame || this.isFrameBlank()) {
                return Promise.resolve(false);
            }

            const token = (this._softResumeToken = (this._softResumeToken | 0) + 1);
            this._softResumeCount = (this._softResumeCount | 0) + 1;
            this.postGpuCommand("kadim:gpu:resume");
            this.suppressPlayCanvasSplash();

            return new Promise(function (resolve) {
                window.requestAnimationFrame(function () {
                    window.setTimeout(function () {
                        if (token !== self._softResumeToken) {
                            /* Re-parked (or hard) during resume — do not escalate. */
                            resolve(false);
                            return;
                        }

                        if (self._contextLost || !self.isGalleryCanvasAlive()) {
                            console.warn(
                                "[KADIM][GALLERY] Soft resume failed — escalating to hard park",
                                reason || "resume"
                            );
                            self.hardParkGallery("soft-resume-failed", { force: true });
                            resolve(false);
                            return;
                        }

                        self._softParked = false;
                        self.revealGalleryScene();
                        console.log("[KADIM][STATUS] Gallery GPU soft resume", reason || "approach");
                        resolve(true);
                    }, 48);
                });
            });

        },

        ensureFrameAlive() {

            const frame = document.getElementById(FRAME_ID) || this._frame;

            if (!frame) {
                return Promise.resolve(null);
            }

            this._frame = frame;

            const self = this;

            if (this.isGallerySceneReady()) {
                this.postGpuCommand("kadim:gpu:resume");
                this.revealGalleryScene();
                return Promise.resolve({
                    frame: frame,
                    preloaded: true,
                    soft: true
                });
            }

            if (
                this._softParked &&
                !this._gpuParked &&
                !this.isFrameBlank() &&
                !this._contextLost
            ) {
                this.showGpuCover(true);
                return this.softResumeGallery("ensure-alive").then(function (ok) {
                    if (ok && self.isGallerySceneReady()) {
                        return {
                            frame: frame,
                            preloaded: true,
                            soft: true
                        };
                    }
                    /* Soft resume cancelled by re-park — keep soft path, no hard boot. */
                    if (self._softParked && !self.isFrameBlank() && !self._contextLost) {
                        return {
                            frame: frame,
                            preloaded: false,
                            soft: true,
                            deferred: true
                        };
                    }
                    return self.ensureFrameAliveHardBoot(frame);
                });
            }

            if (this._preloadPromise) {
                this.showGpuCover(true);
                return this._preloadPromise;
            }

            return this.ensureFrameAliveHardBoot(frame);

        },

        ensureFrameAliveHardBoot(frame) {

            const self = this;

            const boot = function (config) {
                self._bootGen += 1;
                self._softParked = false;
                self._gpuParked = false;
                self._contextLost = false;
                self._iframeReady = false;
                self._hardBootCount = (self._hardBootCount | 0) + 1;
                self.showGpuCover(true);
                self.showGalleryBootBar();
                console.log("[KADIM][GALLERY] Reloading iframe after hard park", config.frameUrl);
                self._preloadPromise = self.waitForFrameLoad(frame, config.frameUrl)
                    .then(function (result) {
                        if (self._gpuParked || self.isFrameBlank()) {
                            throw new Error("[KADIM][GALLERY] boot aborted — parked");
                        }
                        self.suppressPlayCanvasSplash();
                        self.revealGalleryScene();
                        return result;
                    })
                    .catch(function (error) {
                        self._preloadPromise = null;
                        self.showGpuCover(true);
                        throw error;
                    });
                return self._preloadPromise;
            };

            if (this.config && this.config.frameUrl) {
                return boot(this.config);
            }

            return this.ensureConfig().then(boot);

        },

        bindGpuParkObserver() {

            if (this._parkObs || typeof IntersectionObserver === "undefined") return;

            const wrapper = this.getShellElement("wrapper");

            if (!wrapper) return;

            const self = this;

            this._parkObs = new IntersectionObserver(function (entries) {
                const entry = entries[0];
                if (!entry) return;
                if (!self._hasBootedOnce) return;
                if (self.viewportMode === "fullscreen") return;
                if (self._viewportTransitioning) {
                    self._parkQueued = !entry.isIntersecting;
                    return;
                }
                if (entry.isIntersecting) return;
                self.softParkGallery("wrapper-offscreen");
            }, {
                root: null,
                threshold: 0,
                rootMargin: "0px"
            });

            this._approachObs = new IntersectionObserver(function (entries) {
                const entry = entries[0];
                if (!entry || !entry.isIntersecting) return;
                if (!self.canApproachPreload()) return;
                if (!self._softParked && !self._gpuParked && !self.isFrameBlank()) return;
                self.ensureFrameAlive();
            }, {
                root: null,
                threshold: 0.01,
                rootMargin: "180px 0px"
            });

            this._parkObs.observe(wrapper);
            this._approachObs.observe(wrapper);

            /* Scroll fallback: IO can miss programmatic scrollTo edges. */
            if (!this._parkScrollBound) {
                this._parkScrollBound = true;
                let scrollParkTimer = null;
                window.addEventListener("scroll", function () {
                    if (scrollParkTimer) return;
                    scrollParkTimer = window.setTimeout(function () {
                        scrollParkTimer = null;
                        self.flushGpuPark();
                    }, 120);
                }, { passive: true });
            }

        },

        bindFrameGpuMessages() {

            if (this._gpuMsgBound) return;

            this._gpuMsgBound = true;

            const self = this;

            window.addEventListener("message", function (event) {
                const data = event.data;
                if (!data || data.source !== "kadim-playcanvas") return;

                if (data.event === "gallery-ready") {
                    if (self._gpuParked || self.isFrameBlank()) return;
                    self._iframeReady = true;
                    self._contextLost = false;
                    self.suppressPlayCanvasSplash();
                    if (!self._softParked) {
                        self.revealGalleryScene();
                    }
                    return;
                }

                if (data.event === "webgl-context-restored") {
                    self._contextLost = false;
                    console.log("[KADIM][STATUS] iframe webglcontextrestored");
                    return;
                }

                if (data.event !== "webgl-context-lost") return;

                self._bootGen += 1;
                self._preloadPromise = null;
                self._contextLost = true;
                self._softParked = false;
                self._iframeReady = false;
                self.showGpuCover(true);
                console.warn("[KADIM][GALLERY] iframe webglcontextlost");

                if (self.viewportMode === "fullscreen") {
                    /* Keep iframe mounted during FS; mark hard + cold boot in place. */
                    self._gpuParked = true;
                    self._hardParkCount = (self._hardParkCount | 0) + 1;
                    self.ensureFrameAlive();
                    return;
                }

                if (!self.isWrapperOffscreen()) {
                    self.hardParkGallery("child-context-lost-visible");
                    self.ensureFrameAlive();
                    return;
                }

                self.hardParkGallery("child-context-lost");
            });

        },

        waitForFrameLoad(frame, frameUrl) {

            const self = this;

            return new Promise(function (resolve, reject) {

                let settled = false;
                const bootGen = self._bootGen;

                function cleanup() {
                    frame.removeEventListener("load", onLoad);
                    frame.removeEventListener("error", onError);
                }

                function onLoad() {

                    if (settled) return;

                    if (!frame.src || frame.src.indexOf("about:blank") !== -1) {
                        if (self._bootGen !== bootGen || self._gpuParked) {
                            settled = true;
                            cleanup();
                            reject(new Error("[KADIM][GALLERY] boot aborted — parked"));
                        }
                        return;
                    }

                    if (self._bootGen !== bootGen || self._gpuParked) {
                        return;
                    }

                    settled = true;
                    cleanup();

                    console.log("[KADIM][GALLERY] iframe load complete — settling PlayCanvas");
                    self.suppressPlayCanvasSplash();
                    self.showGpuCover(true);

                    const settleMs = (
                        window.KadimConstants &&
                        window.KadimConstants.Timing &&
                        window.KadimConstants.Timing.PLAYCANVAS_SETTLE_MS
                    ) || 5000;

                    window.setTimeout(function () {
                        if (self._bootGen !== bootGen || self._gpuParked || self.isFrameBlank()) {
                            reject(new Error("[KADIM][GALLERY] boot aborted — parked"));
                            return;
                        }
                        self._iframeReady = true;
                        self.suppressPlayCanvasSplash();
                        console.log("[KADIM][STATUS] PlayCanvas settle done", settleMs + "ms");
                        resolve({
                            frame: frame,
                            frameUrl: frameUrl
                        });
                    }, settleMs);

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
         * Hidden preload at Hero near-end (wrapper stays hidden).
         */
        preloadFrame(config) {

            if (this._iframeReady) {
                return Promise.resolve({
                    frame: this._frame || document.getElementById(FRAME_ID),
                    frameUrl: config && config.frameUrl,
                    preloaded: true
                });
            }

            if (this._preloadPromise) {
                return this._preloadPromise;
            }

            const frame = document.getElementById(FRAME_ID);

            if (!frame) {
                return Promise.reject(
                    new Error("[KADIM][GALLERY] #" + FRAME_ID + " not found for preload.")
                );
            }

            this._frame = frame;

            const frameUrl = config.frameUrl;
            const self = this;

            console.log("[KADIM][STATUS] Gallery preload started (hidden)", frameUrl);

            this._preloadPromise = this.waitForFrameLoad(frame, frameUrl)
                .then(function (result) {
                    self._iframeReady = true;
                    return result;
                })
                .catch(function (error) {
                    self._preloadPromise = null;
                    throw error;
                });

            return this._preloadPromise;

        },

        waitUntilIframeReady(config) {

            if (this._iframeReady) {
                return Promise.resolve({
                    frame: this._frame,
                    frameUrl: config && config.frameUrl,
                    preloaded: true
                });
            }

            if (this._preloadPromise) {
                return this._preloadPromise;
            }

            const self = this;

            return this.ensureConfig().then(function (cfg) {
                const merged = Object.assign({}, cfg, config || {});
                return self.preloadFrame(merged);
            });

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

            // Must be fullscreen BEFORE enableScrollLock → mountExitRail
            // (rail/Esc were skipped when mode was still "none")
            this.viewportMode = "fullscreen";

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

            this.ensureGallerySlotSpacer();
            // First Experience: lock scroll under camouflage, but do NOT start Observation
            // until transition video ended AND gallery ready AND camouflage faded (026c).
            this.enableScrollLock({ deferObservation: firstEntry });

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
                GalleryController.ensureIframeInteractive();
                // Do not restart mandatory lock — only ensure soft-exit if already armed
                if (GalleryController._softExitArmed) {
                    GalleryController.armSoftExit();
                }
                GalleryController.bindInlineClickToBrowse();
                GalleryController.bindGpuParkObserver();
                GalleryController.bindFrameGpuMessages();

                return result;

            });

        },

        isSoftExitArmed() {

            return !!this._softExitArmed && !this._firstEntryLockActive;

        },

        armSoftExit() {

            this._softExitArmed = true;
            this._firstEntryLockActive = false;
            this._mandatoryLockUntil = 0;

            this.removeObservationCue();
            this.mountExitRail();
            this.bindExitHotkeys();
            this.ensureParentKeyboardFocus();

            console.log("[KADIM][STATUS] Gallery soft-exit armed");

        },

        enableScrollLock(options) {

            options = options || {};

            if (document.body) {
                document.body.classList.add("kadim-gallery-scroll-lock");
            }

            this._scrollLocked = true;
            this._releaseIntent = 0;
            this.enableScrollBridge();

            const forceImmediate = !!options.immediateExit;
            const deferObservation = !!options.deferObservation;
            const mandatoryMs = forceImmediate ? 0 : this.getTiming("GALLERY_MANDATORY_LOCK_MS");

            // First Experience under camouflage — hold Soft Exit until beginFirstExperienceObservation()
            if (deferObservation && !forceImmediate) {
                this.clearAutoReleaseTimer();
                this._observationDeferred = true;
                this._softExitArmed = false;
                this._firstEntryLockActive = false;
                this._mandatoryLockUntil = 0;
                this.removeObservationCue();
                this.unbindExitHotkeys();
                if (this._exitRail) {
                    this._exitRail.remove();
                    this._exitRail = null;
                    this._exitRailWheelHandler = null;
                }
                if (document.body) {
                    document.body.classList.remove("kadim-gallery-exit-armed");
                }
                console.log("[KADIM][STATUS] Gallery scroll lock — Observation deferred (await video+ready+reveal)");
                return;
            }

            // Browse re-entry or zero lock → arm immediately
            if (forceImmediate || mandatoryMs <= 0) {
                this.clearAutoReleaseTimer();
                this._observationDeferred = false;
                this._firstEntryLockActive = false;
                this._mandatoryLockUntil = 0;
                this.armSoftExit();
                return;
            }

            // First-entry lock already counting — do not reset
            if (this._firstEntryLockActive && this._autoReleaseTimer !== null) {
                console.log("[KADIM][STATUS] Gallery Observation Time still active");
                return;
            }

            // Already armed from a prior cycle in same fullscreen session
            if (this._softExitArmed && !this._firstEntryLockActive) {
                this.armSoftExit();
                return;
            }

            this._observationDeferred = false;
            this._softExitArmed = false;
            this._firstEntryLockActive = true;
            this._mandatoryLockUntil = Date.now() + mandatoryMs;

            // Hide Soft Exit rail / Esc during Observation Time (timing unchanged)
            if (this._exitRail) {
                this._exitRail.remove();
                this._exitRail = null;
                this._exitRailWheelHandler = null;
            }
            this.unbindExitHotkeys();

            if (document.body) {
                document.body.classList.remove("kadim-gallery-exit-armed");
            }

            this.mountObservationCue();

            const self = this;

            this.clearAutoReleaseTimer();
            this._autoReleaseTimer = window.setTimeout(function () {

                self._autoReleaseTimer = null;
                self._firstEntryLockActive = false;
                self._mandatoryLockUntil = 0;

                if (self.viewportMode === "fullscreen") {
                    self.armSoftExit();
                }

                console.log("[KADIM][STATUS] Gallery Observation Time ended");

            }, mandatoryMs);

            console.log("[KADIM][STATUS] Gallery Observation Time", mandatoryMs + "ms");

        },

        /**
         * Decision 026c — start Observation only after cinematic video ended,
         * gallery ready, and camouflage fade completed.
         */
        beginFirstExperienceObservation() {

            if (this._destroyed) return false;

            if (this._firstEntryLockActive && this._autoReleaseTimer !== null) {
                console.log("[KADIM][STATUS] Gallery Observation Time already running");
                return false;
            }

            if (this._softExitArmed && !this._firstEntryLockActive && !this._observationDeferred) {
                return false;
            }

            if (!this._observationDeferred && this._hasBootedOnce && this._softExitArmed) {
                return false;
            }

            console.log("[KADIM][STATUS] Camouflage gone — starting First Experience Observation");
            this._observationDeferred = false;
            this.enableScrollLock();
            return true;

        },

        ensureIframeInteractive() {

            const frame = document.getElementById(FRAME_ID);

            if (!frame) return;

            frame.style.pointerEvents = "auto";
            frame.setAttribute(
                "allow",
                "autoplay; fullscreen; xr-spatial-tracking; clipboard-read; clipboard-write"
            );

            // Fullscreen: clicks must reach PlayCanvas (embedded audio unlock)
            if (this.viewportMode === "fullscreen") {
                frame.classList.remove("kadim-frame-scroll-passthrough");
            }

        },

        setInlineScrollPassthrough(enabled) {

            const frame = document.getElementById(FRAME_ID);

            if (!frame) return;

            if (enabled) {
                frame.classList.add("kadim-frame-scroll-passthrough");
                frame.style.pointerEvents = "none";
            } else {
                frame.classList.remove("kadim-frame-scroll-passthrough");
                frame.style.pointerEvents = "auto";
            }

        },

        enterFullscreenViewport() {

            if (document.body) {
                document.body.classList.remove("kadim-gallery-released");
                document.body.classList.add("kadim-gallery-ready");
            }

            this.viewportMode = "fullscreen";
            this.setInlineScrollPassthrough(false);
            this.ensureIframeInteractive();

        },

        enterInlineViewport() {

            if (document.body) {
                document.body.classList.remove(
                    "kadim-gallery-ready",
                    "kadim-gallery-entering",
                    "kadim-gallery-exiting",
                    "kadim-gallery-scroll-lock"
                );
                document.body.classList.add("kadim-gallery-released");
            }

            this.viewportMode = "inline";
            this._softExitArmed = false;
            this._firstEntryLockActive = false;
            this._mandatoryLockUntil = 0;
            this.clearAutoReleaseTimer();
            this.clearWrapperFlipStyles();
            this.setInlineScrollPassthrough(true);
            this.removeExitRail();
            this.removeGallerySlotSpacer();
            this.bindInlineClickToBrowse();

        },

        ensureGallerySlotSpacer() {

            const mount = document.getElementById("kadim-gallery-mount");
            const wrapper = document.getElementById(WRAPPER_ID);

            if (!mount || !wrapper) return null;

            let spacer = document.getElementById("kadimGallerySlotSpacer");

            if (!spacer) {
                spacer = document.createElement("div");
                spacer.id = "kadimGallerySlotSpacer";
                spacer.className = "kadim-gallery-slot-spacer";
                spacer.setAttribute("aria-hidden", "true");
                mount.insertBefore(spacer, wrapper);
            }

            this._slotSpacer = spacer;
            return spacer;

        },

        removeGallerySlotSpacer() {

            const spacer = document.getElementById("kadimGallerySlotSpacer") || this._slotSpacer;

            if (spacer && spacer.parentNode) {
                spacer.parentNode.removeChild(spacer);
            }

            this._slotSpacer = null;

        },

        scrollSlotToCenter() {

            const spacer = document.getElementById("kadimGallerySlotSpacer");
            const wrapper = document.getElementById(WRAPPER_ID);
            const target = spacer || wrapper;

            if (!target) return;

            const rect = target.getBoundingClientRect();
            const absoluteTop = rect.top + window.scrollY;
            const centered = absoluteTop - (window.innerHeight - rect.height) / 2;

            window.scrollTo(0, Math.max(0, centered));

        },

        /**
         * Bug 3: one-shot align gallery root to viewport top before FS FLIP.
         * Mid-scroll click otherwise pins FLIP at rect.top > 0 and leaves Hero strip.
         */
        alignGalleryRootToViewport() {

            const wrapper = this.getShellElement("wrapper");

            if (!wrapper) return;

            const rect = wrapper.getBoundingClientRect();

            if (Math.abs(rect.top) < 1) return;

            window.scrollTo(0, Math.max(0, window.scrollY + rect.top));

        },

        clearWrapperFlipStyles() {

            const wrapper = document.getElementById(WRAPPER_ID);

            if (!wrapper) return;

            wrapper.style.position = "";
            wrapper.style.top = "";
            wrapper.style.left = "";
            wrapper.style.right = "";
            wrapper.style.bottom = "";
            wrapper.style.width = "";
            wrapper.style.height = "";
            wrapper.style.margin = "";
            wrapper.style.borderRadius = "";
            wrapper.style.transform = "";
            wrapper.style.zIndex = "";
            wrapper.style.transition = "";
            wrapper.style.maxWidth = "";
            wrapper.style.maxHeight = "";
            wrapper.style.inset = "";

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

        /**
         * First Experience — Observation Time cue (clarity only).
         * No spinner / countdown / progress. Timing unchanged.
         */
        mountObservationCue() {

            if (this.viewportMode !== "fullscreen") return;
            if (this._observeCue) return;

            const cue = document.createElement("div");
            cue.id = "kadimGalleryObserveCue";
            cue.className = "kadim-gallery-observe-cue";
            cue.setAttribute("role", "status");
            cue.setAttribute("aria-live", "polite");
            cue.innerHTML =
                "<span>Galeri hazır — First Experience</span>" +
                "<small>Gözlem anı · Soft Exit birazdan açılır</small>";

            document.body.appendChild(cue);
            this._observeCue = cue;

            if (document.body) {
                document.body.classList.add("kadim-gallery-observing");
            }

            console.log("[KADIM][STATUS] Gallery Observation Time cue");

        },

        removeObservationCue() {

            if (this._observeCue) {
                this._observeCue.remove();
                this._observeCue = null;
            }

            if (document.body) {
                document.body.classList.remove("kadim-gallery-observing");
            }

        },

        /**
         * Soft Exit strip — primary leave surface (wheel/click).
         * Esc is secondary; cross-origin iframe may steal keyboard focus.
         */
        mountExitRail() {

            if (this.viewportMode !== "fullscreen") return;

            this.removeObservationCue();

            if (this._exitRail) {
                if (document.body) {
                    document.body.classList.add("kadim-gallery-exit-armed");
                }
                return;
            }

            const rail = document.createElement("div");
            rail.id = "kadimGalleryExitRail";
            rail.className = "kadim-gallery-exit-rail";
            rail.setAttribute("role", "button");
            rail.setAttribute("tabindex", "0");
            rail.setAttribute("aria-label", "Soft Exit — şeridi kullanın");
            rail.innerHTML =
                "<span>Soft Exit — bu şeridi kullanın</span>" +
                "<small>Aşağı kaydırın veya tıklayın · Esc ikincil</small>";

            const self = this;

            this._exitRailWheelHandler = function (event) {

                if (self.viewportMode !== "fullscreen" || !self.isSoftExitArmed()) return;

                if (event.deltaY > 0) {
                    if (event.cancelable) event.preventDefault();
                    self._downIntent += event.deltaY;

                    if (self._downIntent >= (self.getTiming("SCROLL_BRIDGE_DOWN_EXIT") || 280)) {
                        self._downIntent = 0;
                        self.exitFullscreenSmooth("exit-rail");
                    }
                }

            };

            rail.addEventListener("wheel", this._exitRailWheelHandler, { passive: false });
            rail.addEventListener("click", function () {
                if (!self.isSoftExitArmed()) return;
                self.exitFullscreenSmooth("exit-rail-click");
            });
            rail.addEventListener("mouseenter", function () {
                self.ensureParentKeyboardFocus();
            });
            rail.addEventListener("keydown", function (event) {
                if (!self.isSoftExitArmed()) return;
                if (event.key === "Enter" || event.key === " ") {
                    if (event.cancelable) event.preventDefault();
                    self.exitFullscreenSmooth("exit-rail-key");
                    return;
                }
                if (event.key === "Escape" || event.key === "Esc") {
                    if (event.cancelable) event.preventDefault();
                    self.exitFullscreenSmooth("escape-rail");
                }
            });

            document.body.appendChild(rail);
            this._exitRail = rail;

            if (document.body) {
                document.body.classList.add("kadim-gallery-exit-armed");
            }

            this.ensureParentKeyboardFocus();

            console.log("[KADIM][STATUS] Gallery Soft Exit rail armed");

        },

        /**
         * Cross-origin PlayCanvas steals keyboard focus — Esc never reaches parent.
         * Soft Exit: blur iframe + focus exit strip so Esc/secondary shortcut works.
         */
        ensureParentKeyboardFocus() {

            if (this.viewportMode !== "fullscreen" || !this.isSoftExitArmed()) {
                return;
            }

            const frame = document.getElementById(FRAME_ID);

            if (frame && typeof frame.blur === "function") {
                try {
                    frame.blur();
                } catch (error) {
                    /* ignore */
                }
            }

            if (this._exitRail && typeof this._exitRail.focus === "function") {
                try {
                    this._exitRail.focus({ preventScroll: true });
                } catch (error) {
                    try {
                        this._exitRail.focus();
                    } catch (error2) {
                        /* ignore */
                    }
                }
            } else if (typeof window.focus === "function") {
                try {
                    window.focus();
                } catch (error) {
                    /* ignore */
                }
            }

        },

        bindExitHotkeys() {

            if (this._exitKeyHandler) return;

            const self = this;

            this._exitKeyHandler = function (event) {

                if (self.viewportMode !== "fullscreen" || !self.isSoftExitArmed()) return;

                if (event.key === "Escape" || event.key === "Esc") {
                    if (event.cancelable) event.preventDefault();
                    self.exitFullscreenSmooth("escape");
                }

            };

            window.addEventListener("keydown", this._exitKeyHandler, true);
            document.addEventListener("keydown", this._exitKeyHandler, true);

        },

        unbindExitHotkeys() {

            if (!this._exitKeyHandler) return;

            window.removeEventListener("keydown", this._exitKeyHandler, true);
            document.removeEventListener("keydown", this._exitKeyHandler, true);
            this._exitKeyHandler = null;

        },

        removeExitRail() {

            this.removeObservationCue();

            if (this._exitRail) {
                if (this._exitRailWheelHandler) {
                    this._exitRail.removeEventListener("wheel", this._exitRailWheelHandler);
                }
                this._exitRail.remove();
                this._exitRail = null;
            }

            this._exitRailWheelHandler = null;
            this.unbindExitHotkeys();

            if (document.body) {
                document.body.classList.remove("kadim-gallery-exit-armed");
            }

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
            this.removeExitRail();

        },

        isGalleryApproachingFromBelow() {

            const wrapper = this.getShellElement("wrapper");

            if (!wrapper) return false;

            const rect = wrapper.getBoundingClientRect();
            const vh = window.innerHeight;

            return rect.top < vh * 0.88 && rect.bottom > vh * 0.05;

        },

        /**
         * Inline upward: gallery approaching top of viewport / hero track —
         * catch early so page cannot scroll into black (hidden hero) zone.
         */
        isNearHeroZone() {

            const wrapper = this.getShellElement("wrapper");
            const vh = window.innerHeight;

            if (!wrapper) {
                return window.scrollY < vh * 1.2;
            }

            const rect = wrapper.getBoundingClientRect();

            // Gallery top in upper 70% OR already above fold while scrolling up
            return rect.top < vh * 0.7 && rect.bottom > -vh * 0.2;

        },

        bindInlineClickToBrowse() {

            if (this._inlineClickBound) return;

            const wrapper = this.getShellElement("wrapper");

            if (!wrapper) return;

            const self = this;

            this._inlineClickHandler = function () {

                if (self.viewportMode !== "inline") return;

                self.enterFullscreenSmooth("click");

            };

            wrapper.addEventListener("click", this._inlineClickHandler);
            wrapper.classList.add("kadim-gallery-click-to-browse");
            this._inlineClickBound = true;

        },

        unbindInlineClickToBrowse() {

            const wrapper = this.getShellElement("wrapper");

            if (wrapper && this._inlineClickHandler) {
                wrapper.removeEventListener("click", this._inlineClickHandler);
                wrapper.classList.remove("kadim-gallery-click-to-browse");
            }

            this._inlineClickHandler = null;
            this._inlineClickBound = false;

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
            const upHeroTh = this.getTiming("SCROLL_BRIDGE_UP_HERO");

            if (this.viewportMode === "fullscreen") {

                // Mandatory lock: hold viewport, no exit / no hero reverse
                if (!this.isSoftExitArmed()) {
                    if (event.cancelable) event.preventDefault();
                    return;
                }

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

                        // Stacked: soft-exit to inline, then native scroll reaches hero
                        if (this.isStackedLifecycle()) {
                            this.exitFullscreenSmooth("scroll-up-to-stack");
                            return;
                        }

                        this.enterHeroReverse();
                        return;
                    }

                    if (event.cancelable) event.preventDefault();
                }

                return;

            }

            // Inline upward near hero — FirstPass only (reverse overlay)
            if (this.viewportMode === "inline") {

                if (this.isStackedLifecycle() || this._firstPassDisposed) {
                    this._upIntent = 0;
                    return;
                }

                if (event.deltaY < 0 && this.isNearHeroZone()) {
                    if (event.cancelable) event.preventDefault();

                    const inlineTh = this.getTiming("SCROLL_BRIDGE_UP_HERO_INLINE") || 160;
                    this._upIntent += Math.abs(event.deltaY);

                    if (this._upIntent >= inlineTh) {
                        this._upIntent = 0;
                        this.enterHeroReverse();
                    }

                    return;
                }

                this._upIntent = 0;

            }

        },

        exitFullscreenSmooth(reason) {

            if (this.viewportMode !== "fullscreen") return;
            if (this._viewportTransitioning) return;

            const self = this;
            const transitionMs = this.getTiming("VIEWPORT_TRANSITION_MS") || 750;

            this._viewportTransitioning = true;
            this.releaseScrollLockOnly(reason || "scroll-down");
            this.removeExitRail();
            this._downIntent = 0;
            this._upIntent = 0;
            this._softExitArmed = false;

            const restoreY = this._preFullscreenScrollY;
            this._preFullscreenScrollY = null;

            // Keep document slot — layout must not collapse into black void
            this.ensureGallerySlotSpacer();

            if (typeof restoreY === "number") {
                // Return to the scroll position from which FS was opened
                window.scrollTo(0, Math.max(0, restoreY));
            } else {
                this.scrollSlotToCenter();
            }

            const wrapper = this.getShellElement("wrapper");

            if (wrapper) {
                // Force style flush so FS → center morph actually animates
                void wrapper.offsetWidth;
            }

            if (document.body) {
                document.body.classList.remove(
                    "kadim-gallery-scroll-lock",
                    "kadim-gallery-exit-armed",
                    "kadim-instant-handoff"
                );
                document.body.classList.add("kadim-gallery-exiting");
                // keep kadim-gallery-ready → CSS morphs FS → centered card
            }

            this.clearViewportTimer();

            this._viewportTimer = window.setTimeout(function () {

                self.enterInlineViewport();

                window.requestAnimationFrame(function () {
                    if (typeof restoreY === "number") {
                        window.scrollTo(0, Math.max(0, restoreY));
                    } else {
                        const wrapper = self.getShellElement("wrapper");
                        if (wrapper) {
                            const rect = wrapper.getBoundingClientRect();
                            const absoluteTop = rect.top + window.scrollY;
                            const centered = absoluteTop - (window.innerHeight - rect.height) / 2;
                            window.scrollTo(0, Math.max(0, centered));
                        }
                    }
                    window.setTimeout(function () {
                        self.flushGpuPark();
                    }, 80);
                });

                if (document.body) {
                    document.body.classList.remove("kadim-gallery-exiting");
                }

                self._viewportTransitioning = false;
                self.flushGpuPark();

                console.log(
                    "[KADIM][STATUS] Gallery exited fullscreen (soft center):",
                    reason || "scroll-down"
                );

                if (window.KadimEvents && window.KadimConstants) {
                    window.KadimEvents.emit(
                        window.KadimConstants.Events.GALLERY_LEFT,
                        { reason: reason || "scroll-down" }
                    );
                }

                self.enableScrollBridge();

                // Soft center exit completed → dispose FirstPass, arm Stacked
                if (window.KadimPhase && typeof window.KadimPhase.enterStacked === "function") {
                    window.KadimPhase.enterStacked(reason || "gallery soft-exit");
                }

            }, transitionMs);

        },

        isStackedLifecycle() {

            return !!(window.KadimPhase && window.KadimPhase.isStacked());

        },

        /**
         * Tear down FirstPass-only gallery bridges (reverse handoff path).
         * Soft FS morph + PlayCanvas shell stay alive.
         */
        disposeFirstPassLifecycle() {

            if (this._firstPassDisposed) return;

            this._firstPassDisposed = true;
            this._upIntent = 0;
            this._downIntent = 0;

            console.log("[KADIM][STATUS] Gallery FirstPassLifecycle disposed");

        },

        /**
         * Arm STACKED gallery behavior (native page scroll; FS morph kept).
         */
        armStackedLifecycle() {

            this.enableScrollBridge();

            console.log("[KADIM][STATUS] Gallery StackedLifecycle armed");

        },

        /**
         * FirstPass re-entry helper — no-op once Stacked owns the page.
         */
        enterInlineFromHeroReentry(reason) {

            if (this.isStackedLifecycle() || this._firstPassDisposed) {
                return;
            }

            this._downIntent = 0;
            this._upIntent = 0;
            this._softExitArmed = false;
            this._firstEntryLockActive = false;
            this._mandatoryLockUntil = 0;
            this._viewportTransitioning = false;

            this.clearViewportTimer();
            this.clearAutoReleaseTimer();
            this.stopFollowWindow();
            this.removeExitRail();
            this.removeGallerySlotSpacer();
            this.clearWrapperFlipStyles();

            if (this._scrollLocked) {
                this.releaseScrollLockOnly(reason || "hero-reentry-inline");
            }

            if (document.body) {
                document.body.classList.remove(
                    "kadim-gallery-ready",
                    "kadim-gallery-entering",
                    "kadim-gallery-exiting",
                    "kadim-gallery-scroll-lock",
                    "kadim-gallery-hidden",
                    "kadim-gallery-exit-armed",
                    "kadim-hero-sliding-out",
                    "kadim-hero-reverse-active",
                    "kadim-hero-reverse-scroll-lock",
                    "kadim-hero-pinned",
                    "kadim-hero-finalizing",
                    "kadim-hero-under-camouflage",
                    "kadim-hero-active"
                );
                document.body.classList.add(
                    "kadim-gallery-released",
                    "kadim-instant-handoff"
                );
            }

            const wrapper = this.getShellElement("wrapper");

            if (wrapper) {
                wrapper.classList.add("is-visible", "is-loaded");
                wrapper.style.transition = "none";
            }

            this.viewportMode = "inline";
            this.setInlineScrollPassthrough(true);
            this.bindInlineClickToBrowse();
            this.enableScrollBridge();

            // Instant jump — no smooth scroll (that caused “gallery rising from black”)
            if (wrapper) {
                const top = wrapper.getBoundingClientRect().top + window.scrollY;
                const target = Math.max(0, top - Math.round(window.innerHeight * 0.08));
                window.scrollTo(0, target);
            }

            window.requestAnimationFrame(function () {
                if (document.body) {
                    document.body.classList.remove("kadim-instant-handoff");
                }
                if (wrapper) {
                    wrapper.style.transition = "";
                }
            });

            console.log(
                "[KADIM][STATUS] Gallery hero re-entry inline instant:",
                reason || "hero-reentry"
            );

            if (window.KadimEvents && window.KadimConstants) {
                window.KadimEvents.emit(
                    window.KadimConstants.Events.GALLERY_REENTERED,
                    {
                        reason: reason || "hero-reentry",
                        mode: "inline",
                        instant: true
                    }
                );
            }

        },

        showGalleryBootBar() {

            const wrapper = this.getShellElement("wrapper");

            if (wrapper) {
                wrapper.classList.add("is-visible");
                wrapper.classList.remove("is-loaded");
            }

            const loader = document.getElementById(LOADING_BAR_ID);

            if (loader) {
                loader.style.display = "";
                loader.style.animation = "none";
                void loader.offsetWidth;
                loader.style.animation = "";
            }

        },

        enterFullscreenSmooth(reason) {

            // Guard: only click (or legacy) may FS after first boot — hero reentry blocked
            if (
                this._hasBootedOnce &&
                reason &&
                (reason.indexOf("hero-") === 0 || reason === "scroll-up")
            ) {
                this.enterInlineFromHeroReentry(reason);
                return;
            }

            if (this.viewportMode === "fullscreen") return;
            if (this._viewportTransitioning) return;

            const self = this;

            if (this._fsPending) {
                this._fsPending = reason || this._fsPending;
                this.showGpuCover(true);
                this.ensureFrameAlive();
                return;
            }

            if (!this.isGallerySceneReady()) {
                this._fsPending = reason || "click";
                this.showGpuCover(true);
                this.showGalleryBootBar();
                console.log("[KADIM][GALLERY] Click-to-browse waiting for Gallery READY");
                this.ensureFrameAlive()
                    .then(function () {
                        const pending = self._fsPending;
                        self._fsPending = null;
                        if (!pending) return;
                        if (self.viewportMode === "fullscreen") return;
                        if (!self.isGallerySceneReady()) {
                            self.showGpuCover(true);
                            console.warn("[KADIM][GALLERY] READY missing — staying on cover");
                            return;
                        }
                        self.flipToFullscreen(pending);
                    })
                    .catch(function (error) {
                        self._fsPending = null;
                        self.showGpuCover(true);
                        console.error("[KADIM][GALLERY] iframe reload after park failed", error);
                    });
                return;
            }

            this.flipToFullscreen(reason);

        },

        flipToFullscreen(reason) {

            if (this.viewportMode === "fullscreen") return;
            if (this._viewportTransitioning) return;

            const self = this;
            const transitionMs = this.getTiming("VIEWPORT_TRANSITION_MS") || 750;
            const followMs = this.getTiming("SCROLL_BRIDGE_FOLLOW_MS");

            this._viewportTransitioning = true;
            this._downIntent = 0;
            this._upIntent = 0;

            // Bug 3: save scroll, then align gallery root to viewport (0,0) before FLIP
            this._preFullscreenScrollY = window.scrollY;
            this.alignGalleryRootToViewport();

            // FLIP: reserve slot, pin at current rect, expand to FS
            this.ensureGallerySlotSpacer();

            const wrapper = this.getShellElement("wrapper");

            if (wrapper) {
                const rect = wrapper.getBoundingClientRect();
                wrapper.style.transition = "none";
                wrapper.style.position = "fixed";
                wrapper.style.top = rect.top + "px";
                wrapper.style.left = rect.left + "px";
                wrapper.style.width = rect.width + "px";
                wrapper.style.height = rect.height + "px";
                wrapper.style.margin = "0";
                wrapper.style.borderRadius = "12px";
                wrapper.style.transform = "none";
                wrapper.style.zIndex = "100";
                wrapper.style.maxWidth = "none";
                wrapper.style.maxHeight = "none";
                wrapper.classList.add("is-visible", "is-loaded");
            }

            if (document.body) {
                document.body.classList.remove(
                    "kadim-gallery-released",
                    "kadim-gallery-hidden",
                    "kadim-hero-sliding-out",
                    "kadim-hero-reverse-active",
                    "kadim-instant-handoff"
                );
                document.body.classList.add("kadim-gallery-entering", "kadim-gallery-ready");
            }

            this.viewportMode = "fullscreen";
            this.setInlineScrollPassthrough(false);
            this.ensureIframeInteractive();
            this.suppressPlayCanvasSplash();
            this.revealGalleryScene();
            this.startFollowWindow(followMs);

            window.requestAnimationFrame(function () {
                window.requestAnimationFrame(function () {
                    self.clearWrapperFlipStyles();
                });
            });

            this.clearViewportTimer();

            this._viewportTimer = window.setTimeout(function () {

                if (document.body) {
                    document.body.classList.remove("kadim-gallery-entering");
                }

                self.clearWrapperFlipStyles();
                self._viewportTransitioning = false;

                console.log("[KADIM][STATUS] Gallery entered fullscreen (soft):", reason || "click");

                if (window.KadimEvents && window.KadimConstants) {
                    window.KadimEvents.emit(
                        window.KadimConstants.Events.GALLERY_REENTERED,
                        { reason: reason || "click", mode: "fullscreen" }
                    );
                }

                self.enableScrollLock({ immediateExit: true });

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

            if (this.isStackedLifecycle() || this._firstPassDisposed) {
                console.log("[KADIM][STATUS] Hero reverse skipped — StackedLifecycle");
                return;
            }

            if (this.viewportMode !== "fullscreen" && this.viewportMode !== "inline") return;

            console.log("[KADIM][STATUS] Entering hero reverse from gallery");

            this.disableScrollBridge();
            this.releaseScrollLockOnly("hero-reverse");
            this.stopFollowWindow();
            this.clearViewportTimer();
            this.clearAutoReleaseTimer();
            this._softExitArmed = false;
            this._firstEntryLockActive = false;
            this._mandatoryLockUntil = 0;

            // Paint last hero frame FIRST — then cover with reverse layer (no gallery-hidden black)
            if (
                window.KadimHero &&
                typeof window.KadimHero.prepareReverseScrub === "function"
            ) {
                window.KadimHero.prepareReverseScrub();
            }

            if (document.body) {
                document.body.classList.remove(
                    "kadim-gallery-ready",
                    "kadim-gallery-entering",
                    "kadim-gallery-exiting",
                    "kadim-gallery-scroll-lock",
                    "kadim-gallery-exit-armed",
                    "kadim-gallery-hidden",
                    "kadim-hero-under-camouflage"
                );
                document.body.classList.add(
                    "kadim-hero-reverse-active",
                    "kadim-instant-handoff"
                );
                // Keep gallery in DOM under hero (z-index) — do not opacity:0 (black flash)
                if (!document.body.classList.contains("kadim-gallery-released")) {
                    document.body.classList.add("kadim-gallery-released");
                }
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

            window.requestAnimationFrame(function () {
                if (document.body) {
                    document.body.classList.remove("kadim-instant-handoff");
                }
            });

        },

        onHeroReverseEnded() {

            if (document.body) {
                document.body.classList.remove(
                    "kadim-hero-reverse-active",
                    "kadim-hero-reverse-scroll-lock",
                    "kadim-gallery-hidden"
                );
                document.body.classList.add("kadim-gallery-released");
            }

            const wrapper = this.getShellElement("wrapper");

            if (wrapper) {
                wrapper.classList.add("is-visible", "is-loaded");
            }

            this.viewportMode = "inline";
            this._softExitArmed = false;
            this._downIntent = 0;
            this._upIntent = 0;
            this.setInlineScrollPassthrough(true);
            this.enableScrollBridge();
            this.bindInlineClickToBrowse();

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
            this.bindFrameGpuMessages();

        },

        /**
         * Reveal under transition overlay (first pass) or activate after ended.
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
                "[KADIM][GALLERY] Controller Started — reveal under overlay",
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
                                "[KADIM][STATUS] Scene launched under overlay",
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
            this.unbindInlineClickToBrowse();
            this.removeGallerySlotSpacer();
            this.clearWrapperFlipStyles();
            this.releaseScrollLockOnly("destroy");

            if (this._parkObs) {
                this._parkObs.disconnect();
                this._parkObs = null;
            }

            if (this._approachObs) {
                this._approachObs.disconnect();
                this._approachObs = null;
            }

            this._gpuParked = false;
            this._softParked = false;
            this._contextLost = false;
            this._fsPending = null;
            this._parkQueued = false;

            if (document.body) {
                document.body.classList.remove(
                    "kadim-gallery-ready",
                    "kadim-gallery-scroll-lock",
                    "kadim-gallery-released",
                    "kadim-gallery-entering",
                    "kadim-gallery-exiting",
                    "kadim-gallery-hidden",
                    "kadim-gallery-exit-armed",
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
            this._preloadPromise = null;
            this._mandatoryLockUntil = 0;
            this._firstEntryLockActive = false;
            this._observationDeferred = false;
            this._softExitArmed = false;
            this._firstPassDisposed = false;
            this._preFullscreenScrollY = null;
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
