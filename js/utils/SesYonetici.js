/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : SesYonetici (Audio Manager)
File    : js/utils/SesYonetici.js
Version : 1.0.0-alpha
Status  : Development

Rules:
- Do NOT start audio before kadim:gallery:ready
- After ready, start only on first user gesture (click/scroll/touch/keydown)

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
        _galleryReadyUnsubscribe: null,
        _domReadyHandler: null,

        init(options) {

            if (options && options.audioSrc) {
                this.audioSrc = options.audioSrc;
            }

            this.bindGalleryReadyGate();
            console.log("[KADIM][AUDIO] Ready — waiting for kadim:gallery:ready");

            return this;

        },

        bindGalleryReadyGate() {

            if (!window.KadimEvents || !window.KadimConstants) {
                console.error("[KADIM][AUDIO] Events/Constants missing.");
                return;
            }

            if (this._galleryReadyUnsubscribe) return;

            const self = this;

            this._galleryReadyUnsubscribe = window.KadimEvents.on(
                window.KadimConstants.Events.GALLERY_READY,
                function (payload) {

                    if (self.galleryReady) return;

                    self.galleryReady = true;

                    if (payload && payload.ambientAudio) {
                        self.audioSrc = payload.ambientAudio;
                    } else if (
                        window.KadimGalleryController &&
                        window.KadimGalleryController.config &&
                        window.KadimGalleryController.config.ambientAudio
                    ) {
                        self.audioSrc = window.KadimGalleryController.config.ambientAudio;
                    }

                    console.log(
                        "[KADIM][AUDIO] gallery:ready received — arming gesture start"
                    );

                    self.armGestureStart();

                }
            );

        },

        ensureAudioElement() {

            if (this.audio) return this.audio;

            if (!this.audioSrc) {
                console.warn(
                    "[KADIM][AUDIO] No ambientAudio configured — gesture armed but play is no-op"
                );
                return null;
            }

            this.audio = new Audio(this.audioSrc);
            this.audio.loop = true;
            this.audio.preload = "auto";
            this.audio.volume = 0.7;

            return this.audio;

        },

        armGestureStart() {

            if (this._gestureBound || this.audioStarted) return;

            const self = this;

            function onGesture() {

                if (!self.galleryReady) {
                    console.log("[KADIM][AUDIO] Gesture ignored — gallery not ready");
                    return;
                }

                self.startFromGesture();

            }

            this._gestureHandlers = {
                click: onGesture,
                scroll: onGesture,
                touchstart: onGesture,
                keydown: onGesture
            };

            window.addEventListener("click", this._gestureHandlers.click, { once: false });
            window.addEventListener("scroll", this._gestureHandlers.scroll, { once: false, passive: true });
            window.addEventListener("touchstart", this._gestureHandlers.touchstart, { once: false, passive: true });
            window.addEventListener("keydown", this._gestureHandlers.keydown, { once: false });

            this._gestureBound = true;

            console.log("[KADIM][AUDIO] Gesture listeners armed (click/scroll/touch/keydown)");

        },

        disarmGestureStart() {

            if (!this._gestureBound || !this._gestureHandlers) return;

            window.removeEventListener("click", this._gestureHandlers.click);
            window.removeEventListener("scroll", this._gestureHandlers.scroll);
            window.removeEventListener("touchstart", this._gestureHandlers.touchstart);
            window.removeEventListener("keydown", this._gestureHandlers.keydown);

            this._gestureHandlers = null;
            this._gestureBound = false;

        },

        startFromGesture() {

            if (this.audioStarted) return;
            if (!this.galleryReady) return;

            this.audioStarted = true;
            this.disarmGestureStart();

            const audio = this.ensureAudioElement();

            if (!audio) {
                console.log("[KADIM][AUDIO] Start skipped — no audio source");
                return;
            }

            const playResult = audio.play();

            if (playResult && typeof playResult.then === "function") {
                playResult
                    .then(function () {
                        console.log("[KADIM][AUDIO] Playback started after user gesture");
                    })
                    .catch(function (error) {
                        console.error("[KADIM][AUDIO] Playback blocked", error);
                        SesYonetici.audioStarted = false;
                        SesYonetici.armGestureStart();
                    });
            } else {
                console.log("[KADIM][AUDIO] Playback started after user gesture");
            }

        },

        stop() {

            this.disarmGestureStart();

            if (this.audio) {
                this.audio.pause();
                this.audio.currentTime = 0;
            }

            this.audioStarted = false;

        },

        destroy() {

            this.stop();

            if (this._galleryReadyUnsubscribe) {
                this._galleryReadyUnsubscribe();
                this._galleryReadyUnsubscribe = null;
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
