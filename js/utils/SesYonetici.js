/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : SesYonetici (Audio Manager)
File    : js/utils/SesYonetici.js
Version : 1.2.0-alpha
Status  : Development

Rules:
- Optional parent ambientAudio from gallery.config.json
- Embedded PlayCanvas audio: must receive a real click inside the iframe
  (do NOT capture/steal parent clicks — that broke in-gallery sound)
- On gallery entered: ensure iframe is clickable; optional postMessage unlock
  only as supplement, never instead of iframe clicks

====================================================
*/

(function (window) {

    "use strict";

    if (window.KadimSesYonetici) {
        console.warn("[KADIM][AUDIO] Already initialized.");
        return;
    }

    console.log("[KADIM][AUDIO] Initializing...");

    const SesYonetici = {

        galleryReady: false,
        audioStarted: false,
        audio: null,
        audioSrc: null,
        _gestureBound: false,
        _gestureHandlers: null,
        _iframePointerHandler: null,
        _galleryReadyUnsubscribe: null,
        _galleryEnteredUnsubscribe: null,
        _domReadyHandler: null,

        init(options) {

            if (options && options.audioSrc) {
                this.audioSrc = options.audioSrc;
            }

            this.bindGalleryReadyGate();
            console.log("[KADIM][AUDIO] Ready — waiting for gallery ready/entered");

            return this;

        },

        resolveAssetUrl(url) {

            if (!url || typeof url !== "string") return url;

            const inLab = (
                window.location &&
                typeof window.location.pathname === "string" &&
                window.location.pathname.indexOf("/test/") !== -1
            );

            if (!inLab) return url;

            if (url.indexOf("/kadim-engine/assets/") === 0) {
                return ".." + url.replace("/kadim-engine", "");
            }

            if (url.indexOf("/assets/") === 0) {
                return ".." + url;
            }

            return url;

        },

        pullAudioSrc(payload) {

            var src = null;

            if (payload && payload.ambientAudio) {
                src = payload.ambientAudio;
            } else if (
                window.KadimGalleryController &&
                window.KadimGalleryController.config &&
                window.KadimGalleryController.config.ambientAudio
            ) {
                src = window.KadimGalleryController.config.ambientAudio;
            }

            if (src && String(src).trim()) {
                this.audioSrc = this.resolveAssetUrl(String(src).trim());
            }

        },

        onGalleryAudioGate(payload) {

            this.galleryReady = true;
            this.pullAudioSrc(payload);

            if (
                window.KadimGalleryController &&
                typeof window.KadimGalleryController.ensureIframeInteractive === "function"
            ) {
                window.KadimGalleryController.ensureIframeInteractive();
            }

            this.bindIframePointerUnlock();

            if (this.audioSrc) {
                this.armAmbientGestureStart();
            }

            console.log(
                "[KADIM][STATUS] Audio gate open — iframe clicks free for embedded sound",
                this.audioSrc ? "(+ ambient armed)" : "(embedded only)"
            );

        },

        bindGalleryReadyGate() {

            if (!window.KadimEvents || !window.KadimConstants) {
                console.error("[KADIM][AUDIO] Events/Constants missing.");
                return;
            }

            const self = this;

            if (!this._galleryReadyUnsubscribe) {
                this._galleryReadyUnsubscribe = window.KadimEvents.on(
                    window.KadimConstants.Events.GALLERY_READY,
                    function (payload) {
                        self.onGalleryAudioGate(payload);
                    }
                );
            }

            if (!this._galleryEnteredUnsubscribe) {
                this._galleryEnteredUnsubscribe = window.KadimEvents.on(
                    window.KadimConstants.Events.GALLERY_ENTERED,
                    function (payload) {
                        self.onGalleryAudioGate(payload);
                    }
                );
            }

        },

        /**
         * Parent receives pointerdown on the iframe element (not inside cross-origin doc).
         * Send unlock hints; do not preventDefault — click must reach PlayCanvas.
         */
        bindIframePointerUnlock() {

            const frame = document.getElementById("kadimFrame");

            if (!frame || this._iframePointerHandler) return;

            const self = this;

            this._iframePointerHandler = function () {

                if (
                    document.body &&
                    document.body.classList.contains("kadim-gallery-released")
                ) {
                    return;
                }

                self.postUnlockToIframe();

            };

            frame.addEventListener("pointerdown", this._iframePointerHandler);
            frame.addEventListener("click", this._iframePointerHandler);

        },

        postUnlockToIframe() {

            const frame = document.getElementById("kadimFrame");

            if (!frame || !frame.contentWindow) return;

            try {
                frame.contentWindow.focus();
            } catch (error) {
                // ignore
            }

            const messages = [
                { type: "kadim:audio:unlock" },
                { type: "kadim:unmute" },
                { type: "play" },
                { source: "kadim-engine", action: "unmute" }
            ];

            for (let i = 0; i < messages.length; i++) {
                try {
                    frame.contentWindow.postMessage(messages[i], "*");
                } catch (error) {
                    // ignore
                }
            }

        },

        ensureAudioElement() {

            if (this.audio) return this.audio;

            if (!this.audioSrc) return null;

            this.audio = new Audio(this.audioSrc);
            this.audio.loop = true;
            this.audio.preload = "auto";
            this.audio.volume = 0.7;

            return this.audio;

        },

        armAmbientGestureStart() {

            if (this._gestureBound || this.audioStarted || !this.audioSrc) return;

            const self = this;

            function onGesture() {

                if (!self.galleryReady || self.audioStarted) return;
                self.startAmbientFromGesture();

            }

            this._gestureHandlers = {
                click: onGesture,
                keydown: onGesture
            };

            // bubble phase only — never capture (must not steal iframe clicks)
            window.addEventListener("click", this._gestureHandlers.click);
            window.addEventListener("keydown", this._gestureHandlers.keydown);

            this._gestureBound = true;

        },

        disarmAmbientGestureStart() {

            if (!this._gestureBound || !this._gestureHandlers) return;

            window.removeEventListener("click", this._gestureHandlers.click);
            window.removeEventListener("keydown", this._gestureHandlers.keydown);

            this._gestureHandlers = null;
            this._gestureBound = false;

        },

        startAmbientFromGesture() {

            if (this.audioStarted || !this.galleryReady) return;

            const audio = this.ensureAudioElement();

            if (!audio) return;

            this.audioStarted = true;
            this.disarmAmbientGestureStart();

            const playResult = audio.play();

            if (playResult && typeof playResult.then === "function") {
                playResult
                    .then(function () {
                        console.log("[KADIM][STATUS] Ambient audio playing");
                    })
                    .catch(function (error) {
                        console.error("[KADIM][AUDIO] Ambient blocked", error);
                        SesYonetici.audioStarted = false;
                        SesYonetici.armAmbientGestureStart();
                    });
            }

        },

        stop() {

            this.disarmAmbientGestureStart();

            if (this.audio) {
                this.audio.pause();
                this.audio.currentTime = 0;
            }

            this.audioStarted = false;

        },

        destroy() {

            this.stop();

            const frame = document.getElementById("kadimFrame");

            if (frame && this._iframePointerHandler) {
                frame.removeEventListener("pointerdown", this._iframePointerHandler);
                frame.removeEventListener("click", this._iframePointerHandler);
            }

            this._iframePointerHandler = null;

            if (this._galleryReadyUnsubscribe) {
                this._galleryReadyUnsubscribe();
                this._galleryReadyUnsubscribe = null;
            }

            if (this._galleryEnteredUnsubscribe) {
                this._galleryEnteredUnsubscribe();
                this._galleryEnteredUnsubscribe = null;
            }

            if (this.audio) {
                this.audio.src = "";
                this.audio = null;
            }

            this.galleryReady = false;
            this.audioStarted = false;
            this.audioSrc = null;

            console.log("[KADIM][AUDIO] Destroyed");

        },

        getState() {

            return {
                galleryReady: this.galleryReady,
                audioStarted: this.audioStarted,
                hasSource: !!this.audioSrc,
                gestureBound: this._gestureBound
            };

        }

    };

    window.KadimSesYonetici = SesYonetici;

    if (document.readyState === "loading") {
        SesYonetici._domReadyHandler = function () {
            SesYonetici.init();
            document.removeEventListener("DOMContentLoaded", SesYonetici._domReadyHandler);
            SesYonetici._domReadyHandler = null;
        };
        document.addEventListener("DOMContentLoaded", SesYonetici._domReadyHandler);
    } else {
        SesYonetici.init();
    }

    console.log("[KADIM][AUDIO] Module Ready.");

})(window);
