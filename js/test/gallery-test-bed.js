/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Gallery Test Bed / Lab Shell Injector
File    : js/test/gallery-test-bed.js
Version : 1.1.0-alpha
Status  : Development

Purpose :
- Inject immutable gallery-shell.html DOM before Hero → Transition → Gallery E2E
- Validate Scene Launcher after natural scroll handoff (34_TESTING_GUIDE)
- Does NOT fire kadim:hero:finished manually

====================================================
*/

(function (window, document) {

    "use strict";

    var SHELL_URL = "../css/gallery-shell.html";
    var CONFIG_URL = "../gallery.config.json";
    var MOUNT_ID = "kadim-gallery-mount";
    var TEST_TIMEOUT_MS = 45000;
    var LOG_PREFIX = "[KADIM][GALLERY][TEST]";

    function log() {
        var args = Array.prototype.slice.call(arguments);
        args.unshift(LOG_PREFIX);
        console.log.apply(console, args);
    }

    function fail(message, detail) {
        console.error(LOG_PREFIX, "FAIL —", message, detail || "");
        window.__KADIM_GALLERY_TEST_PASS__ = false;
        return false;
    }

    function pass(message) {
        console.log(LOG_PREFIX, "PASS —", message);
        window.__KADIM_GALLERY_TEST_PASS__ = true;
        return true;
    }

    function ensureLabStyles() {

        if (document.getElementById("kadim-gallery-test-styles")) return;

        var style = document.createElement("style");
        style.id = "kadim-gallery-test-styles";
        style.textContent = [
            "#" + MOUNT_ID + "{position:relative;width:100%;margin:0;padding:0;}",
            "body.kadim-gallery-ready #" + MOUNT_ID + "{position:static;width:100%;height:0;overflow:visible;}"
        ].join("");

        document.head.appendChild(style);

    }

    function ensureMount() {

        var mount = document.getElementById(MOUNT_ID);

        if (mount) return mount;

        mount = document.createElement("div");
        mount.id = MOUNT_ID;
        mount.setAttribute("data-kadim-test", "gallery-shell");

        /* Host Boundary: prefer sealed Experience Root over bare body */
        var root = document.getElementById("kadim-experience-root");
        (root || document.body).appendChild(mount);

        return mount;

    }

    function injectShellMarkup(htmlText, mount) {

        var parser = new DOMParser();
        var doc = parser.parseFromString(htmlText, "text/html");
        var transition = doc.getElementById("kadimTransition");
        var wrapper = doc.getElementById("kadimGaleriWrapper");

        if (!transition || !wrapper) {
            throw new Error("gallery-shell.html missing #kadimTransition or #kadimGaleriWrapper");
        }

        if (document.getElementById("kadimTransition")) {
            document.getElementById("kadimTransition").remove();
        }

        if (document.getElementById("kadimGaleriWrapper")) {
            document.getElementById("kadimGaleriWrapper").remove();
        }

        mount.innerHTML = "";
        mount.appendChild(document.importNode(transition, true));
        mount.appendChild(document.importNode(wrapper, true));

        bindShellOrientationHelper();

        log("Injected gallery-shell DOM (transition + wrapper)");

        return {
            transition: document.getElementById("kadimTransition"),
            wrapper: document.getElementById("kadimGaleriWrapper"),
            frame: document.getElementById("kadimFrame")
        };

    }

    function bindShellOrientationHelper() {

        var overlay = document.getElementById("kadimRotateOverlay");

        if (!overlay) return;

        function checkOrientation() {

            var isPortrait = window.innerHeight > window.innerWidth;
            var isMobile = window.innerWidth < 900;

            overlay.style.display = (isMobile && isPortrait) ? "flex" : "none";

        }

        checkOrientation();
        window.addEventListener("resize", checkOrientation);
        window.addEventListener("orientationchange", checkOrientation);

    }

    function reinitializeGalleryController() {

        if (
            window.KadimGalleryController &&
            typeof window.KadimGalleryController.init === "function"
        ) {
            window.KadimGalleryController.init();
        }

        if (
            window.KadimGallery &&
            typeof window.KadimGallery.initialize === "function"
        ) {
            window.KadimGallery.initialize();
        }

    }

    function injectGalleryShell() {

        ensureLabStyles();
        var mount = ensureMount();

        return fetch(SHELL_URL, { credentials: "same-origin" })
            .then(function (res) {

                if (!res.ok) {
                    throw new Error("Shell fetch HTTP " + res.status);
                }

                return res.text();

            })
            .then(function (htmlText) {

                var nodes = injectShellMarkup(htmlText, mount);

                if (!nodes.frame) {
                    throw new Error("#kadimFrame missing after inject");
                }

                reinitializeGalleryController();

                return nodes;

            });

    }

    function assertStartup() {

        if (!window.KadimGallery) {
            return fail("KadimGallery missing");
        }

        if (!window.KadimGalleryController) {
            return fail("KadimGalleryController missing");
        }

        if (typeof window.KadimGallery.getState !== "function") {
            return fail("getState() missing on KadimGallery");
        }

        log("Startup OK — Gallery.getState() =", window.KadimGallery.getState());
        return true;

    }

    function validateIframeAgainstConfig(config) {

        var frame = document.getElementById("kadimFrame");

        if (!frame) {
            return fail("#kadimFrame not in DOM after inject");
        }

        if (!config || !config.frameUrl) {
            return fail("gallery.config.json missing frameUrl");
        }

        var actual = frame.getAttribute("src") || frame.src || "";
        var expected = config.frameUrl;

        if (
            actual.indexOf(expected.replace(/\/$/, "")) === -1 &&
            actual.indexOf(expected) === -1
        ) {
            return fail("iframe src mismatch", {
                expected: expected,
                actual: actual
            });
        }

        log("iframe src matches config.frameUrl", actual);
        return true;

    }

    function runHeroSceneSanityCheck() {

        var hero = window.KadimHero;

        if (!hero || !hero.storyConfig || !hero.storyConfig.scenes) {
            return fail("Hero storyConfig.scenes missing after migration");
        }

        if (hero.storyConfig.scenes.length < 3) {
            return fail("Expected 3 migrated scenes", hero.storyConfig.scenes.length);
        }

        if (typeof hero.mountHeroShell === "function") {
            hero.mountHeroShell();
        }

        if (typeof hero.syncScenesToProgress === "function") {
            hero.syncScenesToProgress(0.12);
        }

        var scene1 = document.getElementById("scene-1");

        if (!scene1) {
            return fail("Migrated scene DOM nodes missing");
        }

        var opacity = parseFloat(scene1.style.opacity || "0");

        if (!(opacity > 0.2)) {
            return fail("Scene-1 not active at progress 0.12", opacity);
        }

        if (
            !window.KadimGalleryController ||
            !window.KadimGalleryController.shellElements ||
            !window.KadimGalleryController.shellElements.frame
        ) {
            return fail("Gallery shellElements registry missing");
        }

        log("Sanity Check OK — scenes + shell registry");
        return true;

    }

    function bindE2EValidation() {

        if (!window.KadimEvents || !window.KadimConstants) return;

        var settled = false;

        window.KadimEvents.on(
            window.KadimConstants.Events.GALLERY_ENTERED,
            function () {

                if (settled) return;
                settled = true;

                fetch(CONFIG_URL, { credentials: "same-origin" })
                    .then(function (res) { return res.json(); })
                    .then(function (config) {

                        if (!validateIframeAgainstConfig(config)) return;

                        var state = window.KadimGallery.getState();

                        if (state !== "READY" && state !== "RUNNING") {
                            fail("Unexpected Gallery state after E2E", state);
                            return;
                        }

                        pass("E2E validated — Hero scroll → Transition → Gallery");

                    })
                    .catch(function (error) {
                        fail(error && error.message ? error.message : String(error));
                    });

            }
        );

        window.setTimeout(function () {

            if (settled) return;

            log(
                "E2E pending — scroll to frame end for full Hero → Transition → Gallery flow"
            );

        }, TEST_TIMEOUT_MS);

    }

    function runLabBootstrap() {

        log("=== Lab bootstrap (shell inject + sanity) ===");

        if (!assertStartup()) return;

        if (!runHeroSceneSanityCheck()) return;

        bindE2EValidation();

        console.log(
            "[KADIM][STATUS] Lab ready — scroll down through Hero; " +
            "curtain + transition logo preload PlayCanvas in background"
        );

    }

    window.KadimLab = window.KadimLab || {};

    window.KadimLab.whenShellReady = injectGalleryShell()
        .then(function () {
            runLabBootstrap();
            return true;
        })
        .catch(function (error) {
            fail(error && error.message ? error.message : String(error), error);
            throw error;
        });

})(window, document);
