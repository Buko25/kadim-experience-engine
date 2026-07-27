/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Responsive (Experience Root)
File    : kadim.responsive.js
Version : 7.2.0-phase-a
Status  : Development

Owns:
  - Experience Root discovery / data attributes
  - Breakpoint + orientation profile
  - CSS custom property sync (--kadim-app-height / width / hero-frame-scale)
  - Hero presentation profile → frame scale (Decision 026e)
  - Resize + orientation handling
  - PlayCanvas iframe viewport sync signal (idle only)

Does NOT own:
  - Timings, thresholds, state machine, Soft Exit logic
  - Hero story timeline / frame sequence / Observation duration
  - Soft Morph / fullscreen FLIP geometry (Decision 026a)

====================================================
*/

(function (window, document) {

    "use strict";

    if (window.KadimResponsive) {
        console.warn("[KADIM][RESPONSIVE] Already initialized.");
        return;
    }

    console.log("[KADIM][RESPONSIVE] Initializing...");

    var ROOT_ID = "kadim-experience-root";
    var ROOT_CLASS = "kadim-experience-root";
    var DEBOUNCE_MS = 120;
    var STATUS = "[KADIM][STATUS]";

    function readBreakpoints() {

        var bp = window.KadimConstants && window.KadimConstants.Breakpoints
            ? window.KadimConstants.Breakpoints
            : null;

        return {
            SMALL_PHONE: (bp && bp.SMALL_PHONE) || 390,
            LARGE_PHONE: (bp && bp.LARGE_PHONE) || 480,
            MOBILE: (bp && bp.MOBILE) || 768,
            TABLET: (bp && bp.TABLET) || 1024,
            DESKTOP: (bp && bp.DESKTOP) || 1280,
            LAPTOP: (bp && bp.LAPTOP) || 1440,
            ULTRAWIDE: (bp && bp.ULTRAWIDE) || 1920
        };

    }

    var Responsive = {

        version: "7.2.0-phase-a",

        ready: false,

        /** Decision 026a — true while Soft Morph owns geometry */
        morphQuarantine: false,

        root: null,

        profile: {
            name: "desktop",
            coarse: "desktop",
            orientation: "landscape",
            width: 0,
            height: 0,
            isTouch: false
        },

        /** Decision 026e — current Hero cinematic frame scale */
        heroFrameScale: 1,

        _resizeTimer: null,

        _boundSync: null,

        _vvHandler: null,

        _morphWatchBound: false,

        /**
         * Public test / debug surface (34_TESTING_GUIDE).
         */
        getState: function () {

            return {
                ready: this.ready,
                version: this.version,
                morphQuarantine: this.morphQuarantine,
                rootId: this.root ? this.root.id : null,
                heroFrameScale: this.heroFrameScale,
                profile: {
                    name: this.profile.name,
                    coarse: this.profile.coarse,
                    orientation: this.profile.orientation,
                    width: this.profile.width,
                    height: this.profile.height,
                    isTouch: this.profile.isTouch
                }
            };

        },

        /**
         * 026e: profile-driven; Applied set LOCKED (v7.3) — laptop/tablet stay 1.00.
         */
        resolveHeroFrameScale: function (profile) {

            var hp = window.KadimConstants && window.KadimConstants.HeroPresentation
                ? window.KadimConstants.HeroPresentation
                : null;
            var applied = (hp && hp.FrameScaleApplied) || {};
            var desktop = typeof applied.desktop === "number" ? applied.desktop : 1;
            var laptop = typeof applied.laptop === "number" ? applied.laptop : 1;
            var tablet = typeof applied.tablet === "number" ? applied.tablet : 1;
            var largePhone = typeof applied.largePhone === "number" ? applied.largePhone : 0.91;
            var smallPhone = typeof applied.smallPhone === "number" ? applied.smallPhone : 0.87;

            if (!profile) return desktop;

            var name = profile.name || "desktop";
            var orientation = profile.orientation || "landscape";

            if (name === "small-phone" && orientation === "portrait") {
                return smallPhone;
            }

            if (name === "large-phone" && orientation === "portrait") {
                return largePhone;
            }

            if (name === "laptop") {
                return laptop;
            }

            if (name === "tablet-portrait" || name === "tablet-landscape") {
                return tablet;
            }

            /* phone-landscape, desktop, ultrawide → desktop reference */
            return desktop;

        },

        /**
         * Soft Morph / FLIP window — gallery controller owns geometry.
         */
        isMorphActive: function () {

            var body = document.body;

            if (body) {
                if (
                    body.classList.contains("kadim-gallery-entering") ||
                    body.classList.contains("kadim-gallery-exiting")
                ) {
                    return true;
                }
            }

            var gallery = window.KadimGalleryController;

            if (gallery && gallery._viewportTransitioning === true) {
                return true;
            }

            return false;

        },

        enterMorphQuarantine: function (reason) {

            if (this.morphQuarantine) return;

            this.morphQuarantine = true;

            if (this._resizeTimer !== null) {
                window.clearTimeout(this._resizeTimer);
                this._resizeTimer = null;
            }

            console.log(STATUS, "Responsive morph quarantine ON", reason || "");

        },

        exitMorphQuarantine: function (reason) {

            if (!this.morphQuarantine && !this.isMorphActive()) {
                return;
            }

            this.morphQuarantine = false;
            console.log(STATUS, "Responsive morph quarantine OFF", reason || "");
            this.sync("morph-end");

        },

        ensureRoot: function () {

            var existing = document.getElementById(ROOT_ID);

            if (existing) {
                if (!existing.classList.contains(ROOT_CLASS)) {
                    existing.classList.add(ROOT_CLASS);
                }
                this.root = existing;
                return existing;
            }

            var created = document.createElement("div");
            created.id = ROOT_ID;
            created.className = ROOT_CLASS;
            created.setAttribute("data-kadim-host", "experience-root");

            if (document.body && document.body.firstChild) {
                document.body.insertBefore(created, document.body.firstChild);
            } else if (document.body) {
                document.body.appendChild(created);
            }

            this.root = created;
            console.log(STATUS, "Responsive created #" + ROOT_ID + " (host mount)");
            return created;

        },

        resolveProfile: function (width, height) {

            var bp = readBreakpoints();
            var orientation = height > width ? "portrait" : "landscape";
            var name = "desktop";
            var coarse = "desktop";
            var isTouch = false;

            try {
                isTouch = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
            } catch (e) {
                isTouch = false;
            }

            if (width <= bp.SMALL_PHONE) {
                name = "small-phone";
                coarse = "mobile";
            } else if (width <= bp.LARGE_PHONE) {
                name = "large-phone";
                coarse = "mobile";
            } else if (width <= bp.MOBILE) {
                name = orientation === "landscape" ? "phone-landscape" : "large-phone";
                coarse = "mobile";
            } else if (width <= bp.TABLET) {
                name = orientation === "landscape" ? "tablet-landscape" : "tablet-portrait";
                coarse = "tablet";
            } else if (width <= bp.LAPTOP) {
                name = "laptop";
                coarse = "desktop";
            } else if (width < bp.ULTRAWIDE) {
                name = "desktop";
                coarse = "desktop";
            } else {
                name = "ultrawide";
                coarse = "desktop";
            }

            return {
                name: name,
                coarse: coarse,
                orientation: orientation,
                width: width,
                height: height,
                isTouch: isTouch
            };

        },

        measureViewport: function () {

            var width = window.innerWidth || document.documentElement.clientWidth || 0;
            var height = window.innerHeight || document.documentElement.clientHeight || 0;

            if (window.visualViewport) {
                if (typeof window.visualViewport.width === "number" && window.visualViewport.width > 0) {
                    width = Math.round(window.visualViewport.width);
                }
                if (typeof window.visualViewport.height === "number" && window.visualViewport.height > 0) {
                    height = Math.round(window.visualViewport.height);
                }
            }

            return { width: width, height: height };

        },

        applyCssVars: function (width, height, profile) {

            var root = this.root || document.documentElement;
            var pxH = height > 0 ? height + "px" : "100dvh";
            var pxW = width > 0 ? width + "px" : "100vw";
            var frameScale = this.resolveHeroFrameScale(profile || this.profile);
            var frameScaleStr = String(frameScale);

            this.heroFrameScale = frameScale;

            root.style.setProperty("--kadim-app-height", pxH);
            root.style.setProperty("--kadim-app-width", pxW);
            root.style.setProperty("--kadim-hero-frame-scale", frameScaleStr);
            document.documentElement.style.setProperty("--kadim-app-height", pxH);
            document.documentElement.style.setProperty("--kadim-app-width", pxW);
            document.documentElement.style.setProperty("--kadim-hero-frame-scale", frameScaleStr);

        },

        applyProfileAttributes: function (profile) {

            var root = this.root || this.ensureRoot();
            var body = document.body;

            root.setAttribute("data-kadim-bp", profile.name);
            root.setAttribute("data-kadim-bp-coarse", profile.coarse);
            root.setAttribute("data-kadim-orient", profile.orientation);
            root.setAttribute("data-kadim-touch", profile.isTouch ? "1" : "0");

            if (body) {
                body.setAttribute("data-kadim-bp", profile.name);
                body.setAttribute("data-kadim-bp-coarse", profile.coarse);
                body.setAttribute("data-kadim-orient", profile.orientation);
            }

        },

        /**
         * Idle-only iframe layout signal.
         * Forbidden during Soft Morph (026a).
         */
        syncPlayCanvasViewport: function () {

            if (this.morphQuarantine || this.isMorphActive()) {
                return;
            }

            var frame = document.getElementById("kadimFrame");
            if (!frame) return;

            frame.setAttribute("width", "100%");
            frame.setAttribute("height", "100%");
            frame.style.width = "100%";
            frame.style.height = "100%";

            try {
                if (frame.contentWindow) {
                    frame.contentWindow.dispatchEvent(new Event("resize"));
                }
            } catch (err) {
                /* cross-origin — CSS sizing still applies */
            }

            try {
                frame.contentWindow && frame.contentWindow.postMessage({
                    source: "kadim-experience-engine",
                    type: "kadim:viewport:resize",
                    profile: this.profile.name,
                    width: this.profile.width,
                    height: this.profile.height
                }, "*");
            } catch (err2) {
                /* ignore */
            }

        },

        sync: function (reason) {

            if (this.isMorphActive()) {
                this.enterMorphQuarantine(reason || "morph-active");
                return this.getState();
            }

            if (this.morphQuarantine && reason !== "morph-end") {
                return this.getState();
            }

            var measure = this.measureViewport();
            var next = this.resolveProfile(measure.width, measure.height);
            var changed =
                next.name !== this.profile.name ||
                next.orientation !== this.profile.orientation ||
                next.width !== this.profile.width ||
                next.height !== this.profile.height;

            this.profile = next;
            this.applyCssVars(next.width, next.height, next);
            this.applyProfileAttributes(next);
            this.syncPlayCanvasViewport();

            if (changed) {
                console.log(
                    STATUS,
                    "Responsive profile",
                    next.name,
                    next.orientation,
                    next.width + "x" + next.height,
                    "frameScale=" + this.heroFrameScale,
                    reason ? "(" + reason + ")" : ""
                );
            }

            if (window.KadimEvents && window.KadimConstants && window.KadimConstants.Events.VIEWPORT_CHANGE) {
                window.KadimEvents.emit(window.KadimConstants.Events.VIEWPORT_CHANGE, {
                    profile: next.name,
                    coarse: next.coarse,
                    orientation: next.orientation,
                    width: next.width,
                    height: next.height,
                    heroFrameScale: this.heroFrameScale,
                    reason: reason || "sync"
                });
            }

            return this.getState();

        },

        handleViewportEvent: function () {

            var self = this;

            if (this.isMorphActive()) {
                this.enterMorphQuarantine("viewport-during-morph");
                return;
            }

            if (this._resizeTimer !== null) {
                window.clearTimeout(this._resizeTimer);
            }

            this._resizeTimer = window.setTimeout(function () {
                self._resizeTimer = null;
                self.sync("resize");
            }, DEBOUNCE_MS);

        },

        bind: function () {

            if (this._boundSync) return;

            this._boundSync = this.handleViewportEvent.bind(this);
            window.addEventListener("resize", this._boundSync);
            window.addEventListener("orientationchange", this._boundSync);

            /* 026a: visualViewport.resize only — never scroll (scroll fought Soft Morph) */
            if (window.visualViewport) {
                this._vvHandler = this._boundSync;
                window.visualViewport.addEventListener("resize", this._vvHandler);
            }

        },

        bindMorphWatch: function () {

            if (this._morphWatchBound || !window.KadimEvents || !window.KadimConstants) {
                return;
            }

            var self = this;
            var Events = window.KadimConstants.Events;

            function releaseQuarantine(reason) {
                window.setTimeout(function () {
                    if (!self.isMorphActive()) {
                        self.exitMorphQuarantine(reason);
                    }
                }, 0);
            }

            if (Events.GALLERY_REENTERED) {
                window.KadimEvents.on(Events.GALLERY_REENTERED, function () {
                    releaseQuarantine("gallery-reentered");
                });
            }

            if (Events.GALLERY_LEFT) {
                window.KadimEvents.on(Events.GALLERY_LEFT, function () {
                    releaseQuarantine("gallery-left");
                });
            }

            if (typeof MutationObserver === "function" && document.body) {
                var observer = new MutationObserver(function () {
                    if (self.isMorphActive()) {
                        self.enterMorphQuarantine("body-class");
                    } else if (self.morphQuarantine) {
                        releaseQuarantine("body-class-clear");
                    }
                });
                observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
            }

            this._morphWatchBound = true;

        },

        unbind: function () {

            if (this._boundSync) {
                window.removeEventListener("resize", this._boundSync);
                window.removeEventListener("orientationchange", this._boundSync);
                this._boundSync = null;
            }

            if (this._vvHandler && window.visualViewport) {
                window.visualViewport.removeEventListener("resize", this._vvHandler);
                this._vvHandler = null;
            }

            if (this._resizeTimer !== null) {
                window.clearTimeout(this._resizeTimer);
                this._resizeTimer = null;
            }

        },

        init: function () {

            if (this.ready) return this.getState();

            this.ensureRoot();
            this.bind();
            this.bindMorphWatch();
            this.sync("init");
            this.ready = true;

            console.log(STATUS, "Responsive ready", this.profile.name);

            return this.getState();

        },

        destroy: function () {

            this.unbind();
            this.ready = false;
            this.morphQuarantine = false;
            console.log(STATUS, "Responsive destroyed");

        }

    };

    window.KadimResponsive = Responsive;

    if (window.KadimEngine && typeof window.KadimEngine.register === "function") {
        window.KadimEngine.register(
            window.KadimConstants && window.KadimConstants.Modules
                ? window.KadimConstants.Modules.RESPONSIVE
                : "responsive",
            Responsive
        );
    }

    function boot() {
        Responsive.init();

        if (window.KadimEvents && window.KadimConstants && window.KadimConstants.Events.GALLERY_READY) {
            window.KadimEvents.on(window.KadimConstants.Events.GALLERY_READY, function () {
                if (!Responsive.isMorphActive()) {
                    Responsive.sync("gallery-ready");
                }
            });
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }

})(window, document);
