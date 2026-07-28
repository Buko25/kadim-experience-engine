/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Hero
File    : kadim.hero.js
Version : 1.0.0-alpha
Status  : Development

====================================================
*/

(function (window) {

    "use strict";

    console.log("[KADIM][HERO] Module Initializing...");

    if (!window.KadimEngine) {
        console.error("[KADIM][HERO] Engine not found.");
        return;
    }

    if (!window.KadimHeroController) {
        console.error("[KADIM][HERO] Controller not found.");
        return;
    }

    const HeroModule = {

        initialized: false,

        canvas: null,
        context: null,
		
		storyConfig: {

			frameCount: 407,
			filePrefix: "Kedim_Frame_",
			fileExtension: "webp",
			framePad: 4,
			assetBase: "/kadim-engine/assets/img/",
			minimumFramesToStart: 24,
			windowRadius: 18,
			/**
			 * P0 Abort Policy: keep in-flight (+ nearby ready) frames beyond
			 * the hard window so scroll does not cancel useful downloads.
			 * sticky band = [center − (radius+extra), center + (radius+extra)]
			 */
			stickyInFlightExtra: 18,
			maxConcurrentLoads: 6,
			headerExtraOffset: 20,
			fallbackHeaderHeight: 140,

			/*
			====================================================
			Data-driven scene map (migrated from eski_proje)
			progress 0..1 → enter / hold / exit
			====================================================
			*/
			scenes: [
				{
					id: "scene-1",
					start: 0.02,
					end: 0.25,
					enterDuration: 0.15,
					exitDuration: 0.1,
					title: "Suyun<br>Hafızası",
					description: "Geleneksel dokunuş, dijital boyuta taşınıyor.",
					icon: "drop",
					enter: { opacity: 0, z: -1500, y: 500, rotateX: -30, scale: 0.6 },
					active: { opacity: 1, z: 0, y: 0, rotateX: 0, scale: 1 },
					exit: { opacity: 0, z: 800, y: -200, scale: 1.3, rotateX: 0 }
				},
				{
					id: "scene-2",
					start: 0.32,
					end: 0.55,
					enterDuration: 0.15,
					exitDuration: 0.1,
					title: "Fizik Kurallarının<br>Ötesinde",
					description: "Eserlerin ruhunu 3 boyutlu uzayda keşfedin.",
					icon: "diamond",
					enter: { opacity: 0, x: 1000, z: -500, rotateZ: 40, rotateY: -45, scale: 0.5 },
					active: { opacity: 1, x: 0, z: 0, rotateZ: 0, rotateY: 0, scale: 1 },
					exit: { opacity: 0, x: -800, z: 400, rotateZ: -20, scale: 0.8, rotateY: 0 }
				},
				{
					id: "scene-3",
					start: 0.62,
					end: 0.90,
					enterDuration: 0.15,
					exitDuration: 0.1,
					title: "Dijital<br>Galeri",
					description: "Gönülden hakikate açılan kapı...",
					icon: "none",
					variant: "gallery-cta",
					enter: { opacity: 0, z: 1200, y: -400, scale: 2.5 },
					active: { opacity: 1, z: 0, y: 0, scale: 1 },
					exit: { opacity: 0, z: -2000, rotateY: 180, scale: 0.2, y: 0 }
				}
			],

			environment: {
				orbParallax: true,
				artifactLoops: true,
				cardPointerTilt: true,
				pointerTiltMaxX: 30,
				pointerTiltMaxY: 20
			},

			curtain: {
				start: 1.0,
				end: 1.0
			}

		},

		_heroShellMounted: false,
		_sceneNodes: [],
		_envTweens: [],
		_scenePointerHandler: null,
		_reverseScrubActive: false,
		_reverseWheelHandler: null,
		_reverseScrollY: 0,
		_reverseScrollLockHandler: null,
		_stackedScrollBound: false,
		_stackedScrollHandler: null,
		_firstPassDisposed: false,
		_nearEndEmitted: false,
		_postFinishArmed: false,
		_postFinishDownIntent: 0,
		_postFinishWheelHandler: null,
		_handoffRequested: false,
		_scrollGateArmed: false,
		_scrollGateHandler: null,
		_menuOffsetHandler: null,
		_finishing: false,
		_finalFrameGateRaf: null,

		frameSlots: [],
		loadQueue: [],
		activeLoads: 0,
		loadGeneration: 0,
		_loadIdCounter: 0,
		_windowCenter: 0,
		uniqueLoadedCount: 0,
		bootstrapReady: false,
		preloadCompleted: false,
		failedCount: 0,
		storyStarted: false,
		currentFrame: -1,
		pendingFrame: null,
		renderScheduled: false,
		_forceRender: false,
		_rafId: null,
		_dpr: 1,
		_destroyed: true,
		_eventBindings: [],
		_resizeHandler: null,
		_orientationHandler: null,
		_resizeTimer: null,
		_resizeDebounceDelay: 200,
		_pointerHandler: null,
		_pointerLeaveHandler: null,
		_spatialRafId: null,
		gsapTimeline: null,
		state: "BOOT",
		_startRequested: false,

		/*
		====================================================
		Spatial Interaction
		Scroll owns timeline progress.
		Pointer only adds cinematic depth on the current frame.
		====================================================
		*/
		spatial: {
			enabled: false,
			allowed: false,
			intensity: 0,
			scaleBoost: 0,
			lerp: 0.08,
			targetX: 0,
			targetY: 0,
			currentX: 0,
			currentY: 0,
			dirty: false,
			epsilon: 0.0008
		},

		spatialProfiles: {
			mobile: {
				allowed: false,
				intensity: 0,
				scaleBoost: 0,
				lerp: 0.12
			},
			tablet: {
				allowed: true,
				intensity: 0.45,
				scaleBoost: 0.03,
				lerp: 0.1
			},
			desktop: {
				allowed: true,
				intensity: 1,
				scaleBoost: 0.055,
				lerp: 0.08
			}
		},

		sceneStates: {
			BOOT: "BOOT",
			LOADING: "LOADING",
			READY: "READY",
			PLAYING: "PLAYING",
			PAUSED: "PAUSED",
			FINISHED: "FINISHED",
			DESTROYED: "DESTROYED"
		},

		sceneEvents: {
			LOADING: ["kadim:hero:loading"],
			READY: ["kadim:hero:ready"],
			PLAYING: ["kadim:hero:start", "kadim:hero:started"],
			PAUSED: "kadim:hero:pause",
			FINISHED: ["kadim:hero:finish", "kadim:hero:finished"],
			DESTROYED: "kadim:hero:destroy"
		},

		stateTransitions: {
			BOOT: ["LOADING", "DESTROYED"],
			LOADING: ["READY", "DESTROYED"],
			READY: ["PLAYING", "PAUSED", "FINISHED", "DESTROYED"],
			PLAYING: ["PAUSED", "FINISHED", "DESTROYED"],
			PAUSED: ["PLAYING", "FINISHED", "DESTROYED"],
			FINISHED: ["DESTROYED", "PLAYING"],
			DESTROYED: ["BOOT"]
		},

        timeline: {
            progress: 0,
            targetFrame: 0,
            playing: false
        },

		getState() {

			return this.state;

		},

		getLifecyclePhase() {

			return window.KadimPhase ? window.KadimPhase.get() : "FIRST_PASS";

		},

		isReady() {

			return this.state === this.sceneStates.READY;

		},

		isPlaying() {

			return this.state === this.sceneStates.PLAYING;

		},

		isDestroyed() {

			return this.state === this.sceneStates.DESTROYED;

		},

		canTransitionTo(nextState) {

			if (nextState === this.state) return true;

			const allowedStates = this.stateTransitions[this.state] || [];

			return allowedStates.indexOf(nextState) !== -1;

		},

		emitStateEvent(previousState, nextState) {

			if (!window.KadimEvents) return;

			const eventNames = this.sceneEvents[nextState];

			if (!eventNames) return;

			const payload = {
				previous: previousState,
				current: nextState
			};

			if (nextState === this.sceneStates.FINISHED) {
				payload.progress = 1;
				payload.frame = this.timeline.targetFrame;
				payload.frameCount = this.storyConfig.frameCount;
			}

			const events = Array.isArray(eventNames)
				? eventNames
				: [eventNames];

			for (let i = 0; i < events.length; i++) {
				window.KadimEvents.emit(events[i], payload);
			}

		},

		applyStateSideEffects(nextState) {

			if (nextState === this.sceneStates.PLAYING) {
				this.timeline.playing = true;
				this.syncSpatialLifecycle();
				return;
			}

			if (nextState === this.sceneStates.FINISHED) {
				this.timeline.playing = false;
				this.freezeAfterFinish();
				return;
			}

			if (
				nextState === this.sceneStates.PAUSED ||
				nextState === this.sceneStates.DESTROYED ||
				nextState === this.sceneStates.BOOT
			) {
				this.timeline.playing = false;
			}

			this.syncSpatialLifecycle();

		},

		freezeAfterFinish() {

			this.disableSpatialInteraction(true);
			this.stopSpatialLoop();
			this.cancelRenderLifecycle();

		},

		setHeroViewportState(active, finalizing) {

			if (!document.body) return;

			// After FirstPass dispose, Stacked owns layout (sticky) — never re-fix fixed
			if (
				this._firstPassDisposed ||
				(window.KadimPhase && window.KadimPhase.isStacked())
			) {
				document.body.classList.remove(
					"kadim-hero-active",
					"kadim-hero-finalizing",
					"kadim-hero-pinned"
				);
				this.disarmHeroScrollGate();
				return;
			}

			if (active) {
				document.body.classList.add("kadim-hero-active");
				this.armHeroScrollGate();
			} else {
				document.body.classList.remove("kadim-hero-active");
				this.disarmHeroScrollGate();
			}

			if (finalizing) {
				document.body.classList.add("kadim-hero-finalizing");
			} else {
				document.body.classList.remove("kadim-hero-finalizing");
			}

		},

		isStackedLifecycle() {

			return !!(window.KadimPhase && window.KadimPhase.isStacked());

		},

		/**
		 * Tear down FIRST_PASS-only machinery. Shared kernel (frames/render) stays alive.
		 */
		disposeFirstPassLifecycle() {

			if (this._firstPassDisposed) return;

			console.log("[KADIM][STATUS] Hero FirstPassLifecycle disposed");

			this._firstPassDisposed = true;
			this._reverseScrubActive = false;
			this._finishing = false;
			this._handoffRequested = false;
			this._postFinishArmed = false;
			this._postFinishDownIntent = 0;

			this.clearFinalFrameGate();
			this.unlockReverseScroll();
			this.disarmPostFinishScroll();
			this.disarmHeroScrollGate();

			if (this._reverseWheelHandler) {
				window.removeEventListener("wheel", this._reverseWheelHandler);
				this._reverseWheelHandler = null;
			}

			if (this._postFinishWheelHandler) {
				window.removeEventListener("wheel", this._postFinishWheelHandler);
				this._postFinishWheelHandler = null;
			}

			if (document.body) {
				document.body.classList.remove(
					"kadim-hero-active",
					"kadim-hero-pinned",
					"kadim-hero-finalizing",
					"kadim-hero-under-camouflage",
					"kadim-hero-sliding-out",
					"kadim-hero-reverse-active",
					"kadim-hero-reverse-scroll-lock"
				);
			}

		},

		/**
		 * Arm STACKED scroll ownership (browser scroll → timeline).
		 */
		armStackedLifecycle() {

			if (this._destroyed || !this.initialized) return false;

			this.setState(this.sceneStates.PLAYING, { force: true });
			this.bindStackedScroll();

			const progress = this.progressFromHeroScroll();
			this.timeline.progress = progress;
			const frame = this.progressToFrameIndex(progress);
			this.timeline.targetFrame = frame;
			this.reconcileWindow(frame, "stacked-enter");
			this.renderFrame(frame, true);
			this.syncScenesToProgress(progress);
			this.syncCurtainToProgress(progress);
			this.syncAstraMenuVisibility(progress);

			if (
				window.KadimHeroController &&
				typeof window.KadimHeroController.resumeFromReverse === "function"
			) {
				window.KadimHeroController.resumeFromReverse();
			}

			console.log("[KADIM][STATUS] Hero StackedLifecycle armed");
			return true;

		},

		bindStackedScroll() {

			if (this._stackedScrollBound) return;

			const self = this;

			this._stackedScrollHandler = function () {

				if (self._destroyed || !self.isStackedLifecycle()) {
					return;
				}

				self.updateTimeline(self.progressFromHeroScroll());

			};

			window.addEventListener("scroll", this._stackedScrollHandler, { passive: true });
			this._stackedScrollBound = true;

		},

		unbindStackedScroll() {

			if (!this._stackedScrollBound) return;

			if (this._stackedScrollHandler) {
				window.removeEventListener("scroll", this._stackedScrollHandler);
			}

			this._stackedScrollHandler = null;
			this._stackedScrollBound = false;

		},

		getHeroTrackElement() {

			return (
				document.querySelector(".kadim-scroll-track") ||
				document.getElementById("scroll-track")
			);

		},

		getHeroScrollMax() {

			const track = this.getHeroTrackElement();

			if (!track) {
				return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
			}

			// Progress must end when the hero track ends — ignore WP/gallery below
			const trackBottom = track.offsetTop + track.offsetHeight;
			return Math.max(1, trackBottom - window.innerHeight);

		},

		progressFromHeroScroll() {

			const maxScroll = this.getHeroScrollMax();
			if (maxScroll <= 0) return 0;
			return Math.max(0, Math.min(1, window.scrollY / maxScroll));

		},

		armHeroScrollGate() {

			if (this._scrollGateArmed || this._destroyed) return;

			this._scrollGateArmed = true;

			if (!this._scrollGateHandler) {
				this._scrollGateHandler = this.handleHeroScrollGate.bind(this);
			}

			window.addEventListener("scroll", this._scrollGateHandler, { passive: false });
			window.addEventListener("wheel", this._scrollGateHandler, { passive: false });

		},

		disarmHeroScrollGate() {

			this._scrollGateArmed = false;

			if (this._scrollGateHandler) {
				window.removeEventListener("scroll", this._scrollGateHandler);
				window.removeEventListener("wheel", this._scrollGateHandler);
			}

		},

		handleHeroScrollGate(event) {

			if (!this._scrollGateArmed || this._destroyed) return;

			// After handoff / gallery owns viewport — stop clamping
			if (
				document.body &&
				(
					document.body.classList.contains("kadim-gallery-ready") ||
					document.body.classList.contains("kadim-gallery-transition") ||
					document.body.classList.contains("kadim-hero-under-camouflage")
				)
			) {
				return;
			}

			if (
				this.state !== this.sceneStates.PLAYING &&
				this.state !== this.sceneStates.READY &&
				this.state !== this.sceneStates.FINISHED &&
				this.state !== this.sceneStates.PAUSED
			) {
				return;
			}

			const maxScroll = this.getHeroScrollMax();

			// 026c: FINISHED + post-finish — convert overscroll into handoff intent (touch/trackpad)
			if (
				this.state === this.sceneStates.FINISHED &&
				this._postFinishArmed &&
				!this._handoffRequested
			) {
				if (window.scrollY > maxScroll) {
					const overshoot = window.scrollY - maxScroll;
					this.accumulatePostFinishDown(Math.max(overshoot, 16));
					window.scrollTo(0, maxScroll);
				}
				return;
			}

			if (window.scrollY > maxScroll) {
				if (event && event.type === "wheel" && event.cancelable) {
					event.preventDefault();
				}
				window.scrollTo(0, maxScroll);
			}

		},

		clearFinalFrameGate() {

			if (this._finalFrameGateRaf !== null) {
				cancelAnimationFrame(this._finalFrameGateRaf);
				this._finalFrameGateRaf = null;
			}

		},

		setState(nextState, options) {

			const force = options && options.force === true;

			if (!this.sceneStates[nextState]) {
				console.warn("[KADIM][HERO][STATE] Unknown state:", nextState);
				return false;
			}

			if (nextState === this.state) return true;

			if (!force && !this.canTransitionTo(nextState)) {
				console.warn(
					"[KADIM][HERO][STATE] Invalid transition:",
					this.state,
					"->",
					nextState
				);
				return false;
			}

			const previousState = this.state;

			this.state = nextState;
			this.applyStateSideEffects(nextState);

			console.log(
				"[KADIM][HERO][STATE]",
				previousState,
				"->",
				nextState
			);

			this.emitStateEvent(previousState, nextState);

			return true;

		},

		reset() {

			this.destroy();
			this.resetLifecycleState();

			return this.getState();

		},

		resetLifecycleState() {

			this.cancelRenderLifecycle();
			this.unbindEvents();
			this.killTimelines();
			this.abortPreloadLifecycle();

			this.frameSlots = [];
			this.loadQueue = [];
			this.activeLoads = 0;
			this._loadIdCounter = 0;
			this._windowCenter = 0;
			this.uniqueLoadedCount = 0;
			this.bootstrapReady = false;
			this.preloadCompleted = false;
			this.failedCount = 0;
			this.storyStarted = false;
			this.currentFrame = -1;
			this.pendingFrame = null;
			this.renderScheduled = false;
			this._forceRender = false;
			this._rafId = null;
			this._dpr = 1;
			this._orientationHandler = null;
			this._resizeTimer = null;
			this._pointerHandler = null;
			this._pointerLeaveHandler = null;
			this._finishing = false;
			this.clearFinalFrameGate();
			this.setHeroViewportState(false, false);
			this.stopSpatialLoop();
			this.resetSpatialState(true);
			this.gsapTimeline = null;
			this._startRequested = false;
			this.timeline.progress = 0;
			this.timeline.targetFrame = 0;
			this.timeline.playing = false;
			this.canvas = null;
			this.context = null;
			this.initialized = false;
			this._destroyed = true;
			this.setState(this.sceneStates.BOOT, { force: true });

		},

        init() {

            if (this.initialized) return;

			this.resetLifecycleState();

            this.canvas = document.getElementById("story-canvas");

            if (!this.canvas) {
                console.error("[KADIM][HERO] Canvas not found.");
                return;

            }

            console.log("[KADIM][HERO] Canvas Ready");
            if (!this.initializeCanvas()) return;
			this._destroyed = false;
			this.setHeroViewportState(true, false);
			this.setState(this.sceneStates.LOADING);
			this.initializeStory();
			this.bindEvents();
			this.preloadImages();
            this.initialized = true;
            console.log("[KADIM][HERO] Module Init");
            window.KadimHeroController.init();

        },

        initializeCanvas() {

            if (!this.canvas) return false;

			this.context = this.canvas.getContext("2d", { alpha: false });

			if (!this.context) {
				console.error("[KADIM][HERO] Canvas context unavailable.");
				return false;

			}

            this.applyCanvasDimensions();
            this.configureContext();

            const display = this.getDisplaySize();

            console.log(
                "[KADIM][HERO] Canvas Initialized",
                display.width,
                display.height,
                "dpr=" + this._dpr
            );

			return true;

        },

        getDisplaySize() {

            const parent = this.canvas.parentElement;

            return {
                width: parent ? parent.clientWidth : 0,
                height: parent ? parent.clientHeight : 0
            };

        },

        applyCanvasDimensions() {

            if (!this.canvas) return false;

            const display = this.getDisplaySize();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const width = Math.max(1, Math.floor(display.width));
			const height = Math.max(1, Math.floor(display.height));
			const backstoreWidth = Math.max(1, Math.floor(width * dpr));
			const backstoreHeight = Math.max(1, Math.floor(height * dpr));
            const changed = (
				this.canvas.width !== backstoreWidth ||
				this.canvas.height !== backstoreHeight ||
				this._dpr !== dpr
			);

            this._dpr = dpr;

			if (changed) {
				this.canvas.width = backstoreWidth;
				this.canvas.height = backstoreHeight;
			}

            this.canvas.style.width = width + "px";
            this.canvas.style.height = height + "px";

			return changed;

        },

        configureContext() {

            if (!this.context) return;

            const dpr = this._dpr || 1;

            this.context.setTransform(1, 0, 0, 1, 0, 0);
            this.context.scale(dpr, dpr);
            this.context.imageSmoothingEnabled = true;
            this.context.imageSmoothingQuality = "high";

        },

        drawCoverImage(image) {

            const display = this.getDisplaySize();
            const destWidth = display.width;
            const destHeight = display.height;

            if (!destWidth || !destHeight) return;

            const srcWidth = image.naturalWidth || image.width;
            const srcHeight = image.naturalHeight || image.height;

            if (!srcWidth || !srcHeight) return;

            /* 026e: profile frame scale (cover × scale). <1 = less edge crop / breathing */
            const frameScale = this.getHeroFrameScale();
            const cover = Math.max(destWidth / srcWidth, destHeight / srcHeight);
            const baseScale = cover * frameScale;

            let drawWidth = srcWidth * baseScale;
            let drawHeight = srcHeight * baseScale;

            const spatial = this.spatial;
            const intensity = spatial.allowed ? spatial.intensity : 0;
            const scaleBoost = spatial.scaleBoost * intensity;
            const spatialScale = 1 + scaleBoost;

            drawWidth *= spatialScale;
            drawHeight *= spatialScale;

            const maxShiftX = Math.max(0, (drawWidth - destWidth) / 2);
            const maxShiftY = Math.max(0, (drawHeight - destHeight) / 2);
            const dx = (destWidth - drawWidth) / 2 - spatial.currentX * maxShiftX;
            const dy = (destHeight - drawHeight) / 2 - spatial.currentY * maxShiftY;

            if (frameScale < 1) {
                this.context.fillStyle = "#050505";
                this.context.fillRect(0, 0, destWidth, destHeight);
            }

            this.context.drawImage(
                image,
                0,
                0,
                srcWidth,
                srcHeight,
                dx,
                dy,
                drawWidth,
                drawHeight
            );

        },

        /**
         * Decision 026e — read --kadim-hero-frame-scale (Responsive owns the token).
         */
        getHeroFrameScale() {

            if (
                window.KadimResponsive &&
                typeof window.KadimResponsive.heroFrameScale === "number" &&
                window.KadimResponsive.heroFrameScale > 0
            ) {
                return window.KadimResponsive.heroFrameScale;
            }

            let raw = "";

            try {
                raw = window.getComputedStyle(document.documentElement)
                    .getPropertyValue("--kadim-hero-frame-scale")
                    .trim();
            } catch (err) {
                return 1;
            }

            const n = parseFloat(raw);

            if (!isFinite(n) || n <= 0) return 1;

            return Math.min(1, Math.max(0.8, n));

        },

		getSpatialDrawTransform(destWidth, destHeight) {

			const spatial = this.spatial;
			const intensity = spatial.allowed ? spatial.intensity : 0;
			const scaleBoost = spatial.scaleBoost * intensity;
			const scale = 1 + scaleBoost;
			const drawWidth = destWidth * scale;
			const drawHeight = destHeight * scale;
			const maxShiftX = (drawWidth - destWidth) / 2;
			const maxShiftY = (drawHeight - destHeight) / 2;

			return {
				drawWidth: drawWidth,
				drawHeight: drawHeight,
				dx: (destWidth - drawWidth) / 2 - spatial.currentX * maxShiftX,
				dy: (destHeight - drawHeight) / 2 - spatial.currentY * maxShiftY
			};

		},

		getBreakpointName() {

			const breakpoints = window.KadimConstants && window.KadimConstants.Breakpoints
				? window.KadimConstants.Breakpoints
				: { MOBILE: 768, TABLET: 1024 };
			const width = window.innerWidth || 0;

			if (width <= breakpoints.MOBILE) return "mobile";
			if (width <= breakpoints.TABLET) return "tablet";

			return "desktop";

		},

		resolveSpatialProfile() {

			const profileName = this.getBreakpointName();
			const profile = this.spatialProfiles[profileName] || this.spatialProfiles.desktop;
			const coarsePointer = window.matchMedia
				? window.matchMedia("(pointer: coarse)").matches
				: false;

			if (profileName === "mobile" || (coarsePointer && profileName !== "desktop")) {
				return this.spatialProfiles.mobile;
			}

			return profile;

		},

		applySpatialProfile() {

			const profile = this.resolveSpatialProfile();

			this.spatial.allowed = profile.allowed === true;
			this.spatial.intensity = profile.intensity;
			this.spatial.scaleBoost = profile.scaleBoost;
			this.spatial.lerp = profile.lerp;

		},

		isSpatialStateActive() {

			return (
				this.state === this.sceneStates.READY ||
				this.state === this.sceneStates.PLAYING ||
				this.state === this.sceneStates.PAUSED
			);

		},

		syncSpatialLifecycle() {

			if (this._destroyed || !this.initialized) {
				this.disableSpatialInteraction(true);
				return;
			}

			this.applySpatialProfile();

			if (this.isSpatialStateActive() && this.spatial.allowed) {
				this.enableSpatialInteraction();
				return;
			}

			this.disableSpatialInteraction(false);

		},

		enableSpatialInteraction() {

			this.spatial.enabled = true;
			this.startSpatialLoop();

		},

		disableSpatialInteraction(hardReset) {

			this.spatial.enabled = false;
			this.spatial.targetX = 0;
			this.spatial.targetY = 0;

			if (hardReset) {
				this.resetSpatialState(true);
				this.stopSpatialLoop();
				return;
			}

			this.spatial.dirty = true;
			this.startSpatialLoop();

		},

		resetSpatialState(stopMotion) {

			this.spatial.targetX = 0;
			this.spatial.targetY = 0;
			this.spatial.currentX = 0;
			this.spatial.currentY = 0;
			this.spatial.dirty = false;

			if (stopMotion) {
				this.spatial.enabled = false;
			}

		},

		getSpatialState() {

			return {
				enabled: this.spatial.enabled,
				allowed: this.spatial.allowed,
				x: this.spatial.currentX,
				y: this.spatial.currentY,
				targetX: this.spatial.targetX,
				targetY: this.spatial.targetY,
				intensity: this.spatial.intensity
			};

		},

		normalizePointerPosition(clientX, clientY) {

			if (!this.canvas) {
				return { x: 0, y: 0 };
			}

			const rect = this.canvas.getBoundingClientRect();

			if (!rect.width || !rect.height) {
				return { x: 0, y: 0 };
			}

			const x = ((clientX - rect.left) / rect.width) * 2 - 1;
			const y = ((clientY - rect.top) / rect.height) * 2 - 1;

			return {
				x: Math.max(-1, Math.min(1, x)),
				y: Math.max(-1, Math.min(1, y))
			};

		},

		handlePointerMove(event) {

			if (this._destroyed || !this.initialized) return;
			if (!this.spatial.enabled) return;
			if (event.pointerType && event.pointerType !== "mouse") return;

			const point = this.normalizePointerPosition(event.clientX, event.clientY);

			this.spatial.targetX = point.x;
			this.spatial.targetY = point.y;
			this.spatial.dirty = true;
			this.startSpatialLoop();

		},

		handlePointerLeave() {

			if (this._destroyed || !this.initialized) return;

			this.spatial.targetX = 0;
			this.spatial.targetY = 0;
			this.spatial.dirty = true;
			this.startSpatialLoop();

		},

		startSpatialLoop() {

			if (this._spatialRafId !== null) return;

			const tick = () => {

				this._spatialRafId = null;

				if (this._destroyed || !this.initialized) return;

				const moved = this.updateSpatialMotion();

				if (moved) {
					this.requestSpatialRender();
				}

				if (this.shouldContinueSpatialLoop()) {
					this._spatialRafId = requestAnimationFrame(tick);
				}

			};

			this._spatialRafId = requestAnimationFrame(tick);

		},

		stopSpatialLoop() {

			if (this._spatialRafId === null) return;

			cancelAnimationFrame(this._spatialRafId);
			this._spatialRafId = null;

		},

		shouldContinueSpatialLoop() {

			if (this._destroyed || !this.initialized) return false;

			const spatial = this.spatial;
			const dx = Math.abs(spatial.targetX - spatial.currentX);
			const dy = Math.abs(spatial.targetY - spatial.currentY);

			return spatial.dirty || dx > spatial.epsilon || dy > spatial.epsilon;

		},

		updateSpatialMotion() {

			const spatial = this.spatial;
			const lerp = spatial.lerp;
			const previousX = spatial.currentX;
			const previousY = spatial.currentY;
			const nextX = previousX + (spatial.targetX - previousX) * lerp;
			const nextY = previousY + (spatial.targetY - previousY) * lerp;
			const settled =
				Math.abs(spatial.targetX - nextX) <= spatial.epsilon &&
				Math.abs(spatial.targetY - nextY) <= spatial.epsilon;

			spatial.currentX = settled ? spatial.targetX : nextX;
			spatial.currentY = settled ? spatial.targetY : nextY;
			spatial.dirty = !settled;

			return (
				Math.abs(spatial.currentX - previousX) > spatial.epsilon ||
				Math.abs(spatial.currentY - previousY) > spatial.epsilon
			);

		},

		requestSpatialRender() {

			if (this._destroyed || !this.initialized || !this.storyStarted) return;

			const frame = this.currentFrame >= 0
				? this.currentFrame
				: this.timeline.targetFrame;

			this.requestRender(frame, true);

		},
		
		initializeStory() {

			console.log("[KADIM][HERO] Story Configuration Ready");
			console.table({
				frameCount: this.storyConfig.frameCount,
				scenes: this.storyConfig.scenes.length,
				minimumFramesToStart: this.storyConfig.minimumFramesToStart
			});

			this.mountHeroShell();
			this.bindMenuOffset();
			this.startEnvironmentAnimations();
			this.syncScenesToProgress(0);

		},

		mountHeroShell() {

			if (this._heroShellMounted) return;

			const stage =
				document.querySelector(".kadim-sticky-hero") ||
				document.getElementById("hero-stage");

			if (!stage) {
				console.warn("[KADIM][HERO] Hero stage not found — scene DOM skipped");
				return;
			}

			if (!stage.querySelector(".atmosphere-layer")) {
				const atmosphere = document.createElement("div");
				atmosphere.className = "atmosphere-layer";
				stage.insertBefore(atmosphere, stage.firstChild);
			}

			if (!stage.querySelector(".orb1")) {
				const orb1 = document.createElement("div");
				orb1.className = "light-orb orb1";
				const orb2 = document.createElement("div");
				orb2.className = "light-orb orb2";
				stage.appendChild(orb1);
				stage.appendChild(orb2);
			}

			this._sceneNodes = [];

			const scenes = this.storyConfig.scenes || [];

			for (let i = 0; i < scenes.length; i++) {
				const spec = scenes[i];
				let node = document.getElementById(spec.id);

				if (!node) {
					node = this.buildSceneElement(spec);
					stage.appendChild(node);
				}

				node.setAttribute("data-start", String(spec.start));
				node.setAttribute("data-end", String(spec.end));
				node.style.opacity = "0";
				node.style.pointerEvents = "none";

				this._sceneNodes.push({
					id: spec.id,
					el: node,
					spec: spec
				});
			}

			if (!document.getElementById("kadim-gallery-trigger")) {
				const trigger = document.createElement("section");
				trigger.id = "kadim-gallery-trigger";
				trigger.setAttribute("aria-hidden", "true");
				document.body.appendChild(trigger);
			}

			if (!stage.querySelector("#hero-curtain")) {
				const curtain = document.createElement("div");
				curtain.id = "hero-curtain";
				curtain.setAttribute("aria-hidden", "true");
				stage.appendChild(curtain);
			}

			this._heroShellMounted = true;
			console.log("[KADIM][STATUS] Hero shell mounted — scenes:", this._sceneNodes.length);

		},

		buildSceneElement(spec) {

			const card = document.createElement("div");
			card.className = "scene-card story-scene";
			card.id = spec.id;

			if (spec.variant) {
				card.classList.add("scene-" + spec.variant);
			}

			card.innerHTML =
				'<div class="artifact a1"></div>' +
				'<div class="artifact a2"></div>' +
				'<div class="artifact a3"></div>' +
				'<div class="glass-panel">' +
					(spec.icon === "drop"
						? '<div class="scene-icon"><svg viewBox="0 0 100 100"><path d="M50 10 C70 35 85 50 85 68 C85 86 70 95 50 95 C30 95 15 86 15 68 C15 50 30 35 50 10" fill="#ffc136"/></svg></div>'
						: "") +
					(spec.icon === "diamond"
						? '<div class="scene-icon"><svg viewBox="0 0 100 100"><polygon points="50,10 90,40 50,90 10,40" fill="#8b5e3c"/></svg></div>'
						: "") +
					'<div class="title-stack">' +
						'<span class="title-back">' + spec.title + "</span>" +
						'<span class="title-main">' + spec.title + "</span>" +
						'<span class="title-front">' + spec.title + "</span>" +
					"</div>" +
					'<p class="kadim-desc">' + spec.description + "</p>" +
				"</div>";

			return card;

		},

		lerp(a, b, t) {

			return a + (b - a) * t;

		},

		lerpPose(fromPose, toPose, t) {

			const keys = ["opacity", "x", "y", "z", "scale", "rotateX", "rotateY", "rotateZ"];
			const out = {};

			for (let i = 0; i < keys.length; i++) {
				const key = keys[i];
				const a = typeof fromPose[key] === "number" ? fromPose[key] : (key === "opacity" || key === "scale" ? (key === "scale" ? 1 : 0) : 0);
				const b = typeof toPose[key] === "number" ? toPose[key] : a;
				out[key] = this.lerp(a, b, t);
			}

			return out;

		},

		applyPose(el, pose) {

			if (!el || !pose) return;

			const x = pose.x || 0;
			const y = pose.y || 0;
			const z = pose.z || 0;
			const scale = typeof pose.scale === "number" ? pose.scale : 1;
			const rx = pose.rotateX || 0;
			const ry = pose.rotateY || 0;
			const rz = pose.rotateZ || 0;

			el.style.opacity = String(pose.opacity);
			el.style.transform =
				"translate3d(" + x + "px," + y + "px," + z + "px) " +
				"rotateX(" + rx + "deg) rotateY(" + ry + "deg) rotateZ(" + rz + "deg) " +
				"scale(" + scale + ")";
			/* 026d: scene cards must not intercept touch — scroll owns the timeline */
			el.style.pointerEvents = "none";

		},

		resolveScenePose(spec, progress) {

			const enterStart = spec.start;
			const enterEnd = spec.start + (spec.enterDuration || 0.15);
			const exitStart = spec.end;
			const exitEnd = spec.end + (spec.exitDuration || 0.1);

			if (progress < enterStart) {
				return spec.enter;
			}

			if (progress < enterEnd) {
				const t = (progress - enterStart) / Math.max(0.0001, enterEnd - enterStart);
				return this.lerpPose(spec.enter, spec.active, Math.min(1, Math.max(0, t)));
			}

			if (progress < exitStart) {
				return spec.active;
			}

			if (progress < exitEnd) {
				const t = (progress - exitStart) / Math.max(0.0001, exitEnd - exitStart);
				return this.lerpPose(spec.active, spec.exit, Math.min(1, Math.max(0, t)));
			}

			return spec.exit;

		},

		syncScenesToProgress(progress) {

			if (!this._sceneNodes || !this._sceneNodes.length) return;

			for (let i = 0; i < this._sceneNodes.length; i++) {
				const entry = this._sceneNodes[i];
				const pose = this.resolveScenePose(entry.spec, progress);
				this.applyPose(entry.el, pose);
			}

		},

		syncCurtainToProgress(progress) {

			const curtain =
				document.getElementById("hero-curtain") ||
				document.querySelector("#hero-stage #hero-curtain");

			if (!curtain) return;

			// v3: last frame stays fully visible until camouflage — no pre-darken
			curtain.style.opacity = "0";

		},

		bindMenuOffset() {

			const self = this;

			function updateMenuOffset() {

				const header =
					document.querySelector(".site-header") ||
					document.querySelector(".main-header-bar");
				const headerHeight = header
					? header.offsetHeight
					: self.storyConfig.fallbackHeaderHeight;
				const offset = headerHeight + self.storyConfig.headerExtraOffset;

				document.documentElement.style.setProperty(
					"--astra-menu-offset",
					offset + "px"
				);

			}

			this._menuOffsetHandler = updateMenuOffset;
			updateMenuOffset();
			this.bindWindowEvent("resize", this._menuOffsetHandler);
			window.addEventListener("load", this._menuOffsetHandler);

		},

		startEnvironmentAnimations() {

			this.destroyEnvironmentAnimations();

			const env = this.storyConfig.environment || {};
			const gsap = window.gsap;

			if (!gsap || !env.artifactLoops) {
				document.documentElement.classList.add("kadim-env-css");
				return;
			}

			const tweens = this._envTweens;

			tweens.push(gsap.to(".orb1", {
				xPercent: 50,
				yPercent: 40,
				scale: 2.2,
				opacity: 0.95,
				duration: 6,
				repeat: -1,
				yoyo: true,
				ease: "sine.inOut"
			}));

			tweens.push(gsap.to(".orb2", {
				xPercent: -50,
				yPercent: -40,
				scale: 2.5,
				opacity: 0.85,
				duration: 7,
				repeat: -1,
				yoyo: true,
				ease: "sine.inOut"
			}));

			if (env.cardPointerTilt) {
				const self = this;
				const maxX = env.pointerTiltMaxX || 30;
				const maxY = env.pointerTiltMaxY || 20;

				this._scenePointerHandler = function (event) {

					if (self._destroyed || !self.isPlaying()) return;

					const x = (event.clientX / window.innerWidth - 0.5) * maxX;
					const y = (event.clientY / window.innerHeight - 0.5) * maxY;

					gsap.to(".scene-card", {
						rotationY: x,
						rotationX: -y,
						duration: 1,
						ease: "power2.out",
						overwrite: "auto"
					});

				};

				window.addEventListener("mousemove", this._scenePointerHandler);
			}

			console.log("[KADIM][STATUS] Environment animations started");

		},

		destroyEnvironmentAnimations() {

			document.documentElement.classList.remove("kadim-env-css");

			if (this._scenePointerHandler) {
				window.removeEventListener("mousemove", this._scenePointerHandler);
				this._scenePointerHandler = null;
			}

			for (let i = 0; i < this._envTweens.length; i++) {
				const tween = this._envTweens[i];
				if (tween && typeof tween.kill === "function") {
					tween.kill();
				}
			}

			this._envTweens.length = 0;

			if (window.gsap) {
				window.gsap.killTweensOf(".orb1");
				window.gsap.killTweensOf(".orb2");
				window.gsap.killTweensOf(".scene-card");
				window.gsap.killTweensOf(".a1");
				window.gsap.killTweensOf(".a2");
				window.gsap.killTweensOf(".a3");
			}

		},

		destroySceneRuntime() {

			this.destroyEnvironmentAnimations();

			if (this._menuOffsetHandler) {
				window.removeEventListener("load", this._menuOffsetHandler);
				this._menuOffsetHandler = null;
			}

			this._sceneNodes = [];
			this._heroShellMounted = false;

		},
		
		buildFrameUrl(index) {

			const config = this.storyConfig;
			const pad = config.framePad || 4;
			const base = this.resolveAssetBase();
			const frameNumber = String(index + 1).padStart(pad, "0");

			return (
				base +
				config.filePrefix +
				frameNumber +
				"." +
				config.fileExtension
			);

		},

		resolveAssetBase() {

			const configured = this.storyConfig.assetBase;

			if (configured && typeof configured === "string") {
				return configured.charAt(configured.length - 1) === "/"
					? configured
					: configured + "/";
			}

			if (
				window.location &&
				typeof window.location.pathname === "string" &&
				window.location.pathname.indexOf("/test/") !== -1
			) {
				return "../assets/img/";
			}

			return "/kadim-engine/assets/img/";

		},

		progressToFrameIndex(progress) {

			const clamped = Math.max(0, Math.min(1, progress));
			const lastIndex = Math.max(0, this.storyConfig.frameCount - 1);

			return Math.round(clamped * lastIndex);

		},

		frameIndexToProgress(frameIndex) {

			const lastIndex = Math.max(0, this.storyConfig.frameCount - 1);

			if (lastIndex === 0) return 0;

			return Math.max(0, Math.min(1, frameIndex / lastIndex));

		},
		
		initFrameSlots() {

			this.frameSlots = [];

			for (let i = 0; i < this.storyConfig.frameCount; i++) {

				this.frameSlots.push({
					state: "empty",
					image: null,
					loadId: 0,
					everLoaded: false,
					_releaseAfterLoad: false
				});

			}

		},

		getWindowRange(center) {

			const config = this.storyConfig;
			let windowMin = Math.max(0, center - config.windowRadius);
			let windowMax = Math.min(config.frameCount - 1, center + config.windowRadius);

			if (!this.bootstrapReady) {
				windowMin = 0;
				windowMax = Math.max(windowMax, config.minimumFramesToStart - 1);
			}

			return { windowMin, windowMax };

		},

		/**
		 * Soft keep-alive band around the hard window (P0 sticky in-flight).
		 */
		getStickyRange(center) {

			const config = this.storyConfig;
			const extra =
				typeof config.stickyInFlightExtra === "number"
					? config.stickyInFlightExtra
					: config.windowRadius;
			const radius = config.windowRadius + Math.max(0, extra);

			let stickyMin = Math.max(0, center - radius);
			let stickyMax = Math.min(config.frameCount - 1, center + radius);

			if (!this.bootstrapReady) {
				stickyMin = 0;
				stickyMax = Math.max(stickyMax, config.minimumFramesToStart - 1);
			}

			return { stickyMin, stickyMax };

		},

		isInsideStickyRange(index, center) {

			const range = this.getStickyRange(
				typeof center === "number" ? center : this._windowCenter || 0
			);
			return index >= range.stickyMin && index <= range.stickyMax;

		},

		releaseFrame(index) {

			const slot = this.frameSlots[index];

			if (!slot || slot.state === "empty") return;

			// Never evict the frame currently on canvas (avoids blank/jump mid-scrub)
			if (index === this.currentFrame) return;

			if (!this.bootstrapReady && index < this.storyConfig.minimumFramesToStart) {
				return;
			}

			const center = this._windowCenter || 0;

			// P0 Abort Policy: never cancel in-flight downloads on window slide.
			// Let them finish; GC after load if still outside the sticky band.
			if (slot.state === "loading") {
				slot._releaseAfterLoad = true;
				return;
			}

			// Keep nearby ready frames that scroll is likely to revisit.
			if (slot.state === "ready" && this.isInsideStickyRange(index, center)) {
				return;
			}

			this.cancelFrameLoad(slot);

			this.loadQueue = this.loadQueue.filter(function (queuedIndex) {
				return queuedIndex !== index;
			});

		},

		/**
		 * After a sticky in-flight load completes: drop it if still far from center.
		 */
		finalizeStickyRelease(index) {

			const slot = this.frameSlots[index];

			if (!slot) return;

			const wantsRelease = slot._releaseAfterLoad === true;
			slot._releaseAfterLoad = false;

			if (index === this.currentFrame) return;
			if (!this.bootstrapReady && index < this.storyConfig.minimumFramesToStart) {
				return;
			}

			const center = this._windowCenter || 0;

			if (this.isInsideStickyRange(index, center)) {
				return;
			}

			if (wantsRelease || slot.state === "ready") {
				const range = this.getWindowRange(center);
				if (index < range.windowMin || index > range.windowMax) {
					this.cancelFrameLoad(slot);
				}
			}

		},

		cancelFrameLoad(slot) {

			const wasLoading = slot.state === "loading";

			slot.loadId = ++this._loadIdCounter;
			slot._releaseAfterLoad = false;

			if (slot.image) {
				slot.image.onload = null;
				slot.image.onerror = null;
				slot.image.src = "";
			}

			if (wasLoading) {
				this.activeLoads = Math.max(0, this.activeLoads - 1);
			}

			slot.state = "empty";
			slot.image = null;

		},

		releaseAllFrames() {

			for (let i = 0; i < this.frameSlots.length; i++) {

				const slot = this.frameSlots[i];

				if (!slot || slot.state === "empty") continue;

				this.cancelFrameLoad(slot);

			}

			this.loadQueue = [];
			this.activeLoads = 0;

		},

		abortPreloadLifecycle() {

			this.loadGeneration++;
			this.loadQueue = [];
			this.releaseAllFrames();
			this.activeLoads = 0;

		},

		enqueueLoad(index) {

			const slot = this.frameSlots[index];

			if (!slot) return;
			if (slot.state === "ready" || slot.state === "loading") return;
			if (this.loadQueue.indexOf(index) !== -1) return;

			this.loadQueue.push(index);

		},

		prioritizeFrame(index) {

			const queueIndex = this.loadQueue.indexOf(index);

			if (queueIndex === -1) return;

			this.loadQueue.splice(queueIndex, 1);
			this.loadQueue.unshift(index);

		},

		processLoadQueue() {

			if (this._destroyed) return;

			const config = this.storyConfig;

			while (
				this.activeLoads < config.maxConcurrentLoads &&
				this.loadQueue.length > 0
			) {

				const index = this.loadQueue.shift();
				const slot = this.frameSlots[index];

				if (!slot) continue;
				if (slot.state === "ready" || slot.state === "loading") continue;

				if (slot.state === "failed") {
					slot.state = "empty";
				}

				this.loadFrame(index);

			}

		},

		loadFrame(index) {

			if (this._destroyed) return;

			const slot = this.frameSlots[index];

			if (!slot || slot.state === "loading" || slot.state === "ready") return;

			slot.state = "loading";

			const loadId = ++this._loadIdCounter;
			const generation = this.loadGeneration;

			slot.loadId = loadId;

			const image = new Image();

			slot.image = image;

			image.onload = () => {

				if (generation !== this.loadGeneration || slot.loadId !== loadId) return;

				slot.state = "ready";
				slot.loadId = 0;
				this.activeLoads--;

				image.onload = null;
				image.onerror = null;

				if (!slot.everLoaded) {
					slot.everLoaded = true;
					this.uniqueLoadedCount++;
				}

				console.log(
					"[KADIM][HERO] Frame Ready",
					index + 1,
					"/",
					this.storyConfig.frameCount
				);

				this.emitPreloadProgress(this.bootstrapReady ? "window" : "bootstrap");
				this.checkBootstrapReady();

				if (this.uniqueLoadedCount === this.storyConfig.frameCount) {
					this.preloadCompleted = true;
					console.log("[KADIM][HERO] Full Story Preload Completed");
				}

				if (this.pendingFrame === index) {
					this.requestRender(index);
				}

				// P0: GC sticky in-flight completions that scrolled far away
				this.finalizeStickyRelease(index);

				this.processLoadQueue();
				this.ensureTargetHasSlot();

			};

			image.onerror = () => {

				if (generation !== this.loadGeneration || slot.loadId !== loadId) return;

				slot.state = "failed";
				slot.image = null;
				slot.loadId = 0;
				slot._releaseAfterLoad = false;
				this.failedCount++;
				this.activeLoads--;

				image.onload = null;
				image.onerror = null;
				image.src = "";

				console.error("[KADIM][HERO] Frame Load Failed", index + 1);

				this.emitPreloadProgress(this.bootstrapReady ? "window" : "bootstrap");
				this.processLoadQueue();
				this.ensureTargetHasSlot();

			};

			this.activeLoads++;
			image.src = this.buildFrameUrl(index);

		},

		/**
		 * P0 Concurrent Throughput: target (window center) must own a slot ASAP.
		 * If all slots are busy, preempt the farthest in-flight load only.
		 */
		ensureTargetHasSlot() {

			if (this._destroyed || !this.frameSlots.length) return;

			const center = this._windowCenter || 0;
			const slot = this.frameSlots[center];
			const config = this.storyConfig;

			if (!slot) return;
			if (slot.state === "ready" || slot.state === "loading") return;

			this.enqueueLoad(center);
			this.prioritizeFrame(center);

			if (this.activeLoads < config.maxConcurrentLoads) {
				this.processLoadQueue();
				return;
			}

			let farthest = -1;
			let farthestDist = -1;

			for (let i = 0; i < config.frameCount; i++) {
				if (i === center) continue;
				if (this.frameSlots[i].state !== "loading") continue;

				const dist = Math.abs(i - center);
				if (dist > farthestDist) {
					farthestDist = dist;
					farthest = i;
				}
			}

			// Only preempt frames clearly farther than the hard window edge
			if (farthest < 0 || farthestDist <= config.windowRadius) {
				return;
			}

			this.cancelFrameLoad(this.frameSlots[farthest]);
			this.loadQueue = this.loadQueue.filter(function (queuedIndex) {
				return queuedIndex !== farthest;
			});

			this.enqueueLoad(center);
			this.prioritizeFrame(center);
			this.processLoadQueue();

		},

		reconcileWindow(center, phase) {

			if (!this.frameSlots.length) return;

			this._windowCenter = center;

			const range = this.getWindowRange(center);
			const windowMin = range.windowMin;
			const windowMax = range.windowMax;
			const config = this.storyConfig;
			const priorityList = [];

			for (let i = 0; i < config.frameCount; i++) {

				if (i < windowMin || i > windowMax) {
					this.releaseFrame(i);
					continue;
				}

				const slot = this.frameSlots[i];

				if (slot.state === "empty" || slot.state === "failed") {
					priorityList.push({
						index: i,
						distance: Math.abs(i - center)
					});
				}

			}

			priorityList.sort(function (a, b) {
				return a.distance - b.distance;
			});

			this.loadQueue = this.loadQueue.filter(function (queuedIndex) {
				return queuedIndex >= windowMin && queuedIndex <= windowMax;
			});

			for (let j = 0; j < priorityList.length; j++) {
				this.enqueueLoad(priorityList[j].index);
			}

			this.loadQueue.sort(function (a, b) {
				return Math.abs(a - center) - Math.abs(b - center);
			});

			// Target first — always
			this.prioritizeFrame(center);

			this.processLoadQueue();
			this.ensureTargetHasSlot();
			this.emitPreloadProgress(phase || (this.bootstrapReady ? "window" : "bootstrap"));

		},

		ensureFrameLoad(index) {

			if (this._destroyed) return;

			this.enqueueLoad(index);
			this.prioritizeFrame(index);
			this.processLoadQueue();
			this.ensureTargetHasSlot();

		},

		getReadyImage(index) {

			const slot = this.frameSlots[index];

			if (!slot || slot.state !== "ready" || !slot.image) return null;
			if (!slot.image.complete) return null;

			return slot.image;

		},

		emitPreloadProgress(phase) {

			const config = this.storyConfig;
			const center = this._windowCenter || 0;
			const range = this.getWindowRange(center);
			let windowReady = 0;
			let bootstrapReadyCount = 0;

			for (let i = range.windowMin; i <= range.windowMax; i++) {
				if (this.frameSlots[i].state === "ready") {
					windowReady++;
				}
			}

			for (let j = 0; j < config.minimumFramesToStart; j++) {
				if (this.frameSlots[j].state === "ready") {
					bootstrapReadyCount++;
				}
			}

			window.KadimEvents.emit(
				window.KadimConstants.Events.HERO_PRELOAD_PROGRESS,
				{
					readyCount: this.uniqueLoadedCount,
					failedCount: this.failedCount,
					totalFrames: config.frameCount,
					bootstrapPercent: Math.round(
						(bootstrapReadyCount / config.minimumFramesToStart) * 100
					),
					windowReady: windowReady,
					windowSize: range.windowMax - range.windowMin + 1,
					centerFrame: center,
					phase: phase
				}
			);

		},

		checkBootstrapReady() {

			if (this.bootstrapReady) return;

			const config = this.storyConfig;

			for (let i = 0; i < config.minimumFramesToStart; i++) {
				if (this.frameSlots[i].state !== "ready") return;
			}

			this.bootstrapReady = true;
			this.storyStarted = true;
			this.setState(this.sceneStates.READY);

			console.log(
				"[KADIM][HERO] Bootstrap Ready",
				config.minimumFramesToStart,
				"frames"
			);

			window.KadimEvents.emit(
				window.KadimConstants.Events.HERO_PRELOAD_READY,
				{
					minimumFramesToStart: config.minimumFramesToStart,
					centerFrame: 0
				}
			);

			this.requestRender(0);
			this.reconcileWindow(0, "window");

			if (this._startRequested) {
				this.start();
			}

		},

		preloadImages() {

			console.log("[KADIM][HERO] Image Preload Started");

			this.initFrameSlots();
			this.loadQueue = [];
			this.activeLoads = 0;
			this.loadGeneration++;
			this._loadIdCounter = 0;
			this._windowCenter = 0;
			this.uniqueLoadedCount = 0;
			this.bootstrapReady = false;
			this.preloadCompleted = false;
			this.failedCount = 0;
			this.storyStarted = false;

			this.reconcileWindow(0, "bootstrap");

		},


        renderFrame(index, force) {

            if (!force && index === this.currentFrame) return true;
            if (!this.initialized || !this.context) return false;

            const image = this.getReadyImage(index);

            if (!image) {
                this.ensureFrameLoad(index);
                return false;
            }

            this.drawCoverImage(image);
            this.currentFrame = index;

            return true;

        },

        requestRender(index, force) {

			if (this._destroyed) return;

            this.pendingFrame = index;
			this._forceRender = force === true;

            if (this.renderScheduled) return;

            this.renderScheduled = true;

            this._rafId = requestAnimationFrame(() => {

                this.renderScheduled = false;
                this._rafId = null;

                if (!this.initialized || !this.context) {
                    this.pendingFrame = null;
					this._forceRender = false;
                    return;
                }

                if (this.pendingFrame === null) return;

                const frame = this.pendingFrame;
				const forceRender = this._forceRender === true;
				this._forceRender = false;
                const rendered = this.renderFrame(frame, forceRender);

                if (rendered) {
                    this.pendingFrame = null;
                } else {
                    this.requestRender(frame, forceRender);
                }

            });

        },

        updateTimeline(progress){

			if (this._destroyed || !this.initialized) return;

			// Reverse scrub owns the timeline — ignore scroll/lab sync (prevents frame jumps)
			if (this._reverseScrubActive) return;

			if (
				this.state === this.sceneStates.FINISHED ||
				this.state === this.sceneStates.DESTROYED
			) {
				return;
			}

            progress = Math.max(0, Math.min(1, progress));

            this.timeline.progress = progress;

            const frame = this.progressToFrameIndex(progress);

            if (frame !== this.timeline.targetFrame) {
                this.timeline.targetFrame = frame;
                this.reconcileWindow(frame, "scrub");
                this.requestRender(frame);
            }

			this.syncScenesToProgress(progress);
			this.syncCurtainToProgress(progress);
			this.syncAstraMenuVisibility(progress);

			// Stacked: hold last frame and let page continue into gallery — no pin/finish lock
			if (progress >= 1 && !this._reverseScrubActive) {
				if (this.isStackedLifecycle()) {
					return;
				}
				// LOADING/BOOT cannot transition to FINISHED — fast scroll must not spam finish()
				if (
					this.state !== this.sceneStates.READY &&
					this.state !== this.sceneStates.PLAYING &&
					this.state !== this.sceneStates.PAUSED
				) {
					return;
				}
				this.finish();
			}

        },

		emitNearEndIfNeeded(progress) {

			if (this._nearEndEmitted || this._reverseScrubActive || this._destroyed) {
				return;
			}

			const threshold = (
				window.KadimConstants &&
				window.KadimConstants.Timing &&
				window.KadimConstants.Timing.HERO_NEAR_END_PROGRESS
			) || 0.55;

			if (progress < threshold) return;

			this._nearEndEmitted = true;

			console.log("[KADIM][STATUS] Hero near-end — requesting gallery preload", progress);

			if (window.KadimEvents && window.KadimConstants) {
				window.KadimEvents.emit(
					window.KadimConstants.Events.HERO_NEAR_END,
					{
						progress: progress,
						frame: this.timeline.targetFrame,
						frameCount: this.storyConfig.frameCount
					}
				);
			}

		},

		syncAstraMenuVisibility(progress) {

			if (!document.body) return;

			if (progress <= 0.04) {
				document.body.classList.add("kadim-astra-menu-visible");
			} else {
				document.body.classList.remove("kadim-astra-menu-visible");
			}

		},

		hideUnderCamouflage() {

			if (document.body) {
				document.body.classList.add("kadim-hero-under-camouflage");
				document.body.classList.remove(
					"kadim-hero-sliding-out",
					"kadim-hero-active",
					"kadim-hero-finalizing",
					"kadim-hero-pinned"
				);
			}

			console.log("[KADIM][STATUS] Hero hidden under camouflage (user does not see swap)");

		},

		restoreAfterReverse() {

			if (document.body) {
				document.body.classList.remove(
					"kadim-hero-sliding-out",
					"kadim-hero-under-camouflage",
					"kadim-gallery-hidden"
				);
				document.body.classList.add("kadim-hero-active");
			}

		},

		armPostFinishScroll() {

			if (this._postFinishArmed || this._destroyed) return;

			this._postFinishArmed = true;
			this._postFinishDownIntent = 0;
			this._postFinishTouchY = null;
			this._handoffRequested = false;

			if (document.body) {
				document.body.classList.add("kadim-hero-pinned");
				document.body.classList.remove("kadim-hero-finalizing");
				document.body.classList.add("kadim-hero-active");
			}

			if (!this._postFinishWheelHandler) {
				this._postFinishWheelHandler = this.handlePostFinishWheel.bind(this);
			}

			if (!this._postFinishTouchHandler) {
				this._postFinishTouchHandler = this.handlePostFinishTouch.bind(this);
			}

			window.addEventListener("wheel", this._postFinishWheelHandler, { passive: false });
			window.addEventListener("touchstart", this._postFinishTouchHandler, { passive: true });
			window.addEventListener("touchmove", this._postFinishTouchHandler, { passive: false });

			console.log("[KADIM][STATUS] Hero pinned on last frame — await post-finish scroll");

		},

		disarmPostFinishScroll() {

			this._postFinishArmed = false;
			this._postFinishDownIntent = 0;
			this._postFinishTouchY = null;

			if (this._postFinishWheelHandler) {
				window.removeEventListener("wheel", this._postFinishWheelHandler);
			}

			if (this._postFinishTouchHandler) {
				window.removeEventListener("touchstart", this._postFinishTouchHandler);
				window.removeEventListener("touchmove", this._postFinishTouchHandler);
			}

			if (document.body) {
				document.body.classList.remove("kadim-hero-pinned");
			}

		},

		/**
		 * Shared FirstPass post-finish down intent (wheel + touch).
		 * Decision 026c — same threshold / handoff as wheel.
		 */
		accumulatePostFinishDown(delta) {

			if (!this._postFinishArmed || this._handoffRequested || this._destroyed) {
				return false;
			}

			if (this.state !== this.sceneStates.FINISHED) return false;

			const firstPassDone = !!(
				window.KadimTransitionController &&
				window.KadimTransitionController.firstPassComplete
			) || !!(
				window.KadimGalleryController &&
				window.KadimGalleryController._hasBootedOnce
			);

			if (this._firstPassDisposed || this.isStackedLifecycle()) {
				this.disarmPostFinishScroll();
				return false;
			}

			const downTh = (
				window.KadimConstants &&
				window.KadimConstants.Timing &&
				window.KadimConstants.Timing.POST_FINISH_DOWN_THRESHOLD
			) || 180;

			this._postFinishDownIntent += delta;

			if (this._postFinishDownIntent < downTh) {
				return false;
			}

			if (firstPassDone) {
				this.disarmPostFinishScroll();
				if (
					window.KadimGalleryController &&
					typeof window.KadimGalleryController.enterInlineFromHeroReentry === "function"
				) {
					window.KadimGalleryController.enterInlineFromHeroReentry("hero-pinned-reentry");
				}
				return true;
			}

			this.requestHandoff();
			return true;

		},

		handlePostFinishTouch(event) {

			if (!this._postFinishArmed || this._handoffRequested || this._destroyed) {
				return;
			}

			if (this.state !== this.sceneStates.FINISHED) return;

			if (this._firstPassDisposed || this.isStackedLifecycle()) {
				this.disarmPostFinishScroll();
				return;
			}

			if (event.type === "touchstart") {
				if (event.touches && event.touches[0]) {
					this._postFinishTouchY = event.touches[0].clientY;
				}
				return;
			}

			if (event.type !== "touchmove" || !event.touches || !event.touches[0]) {
				return;
			}

			if (this._postFinishTouchY === null || this._postFinishTouchY === undefined) {
				this._postFinishTouchY = event.touches[0].clientY;
				return;
			}

			const y = event.touches[0].clientY;
			const delta = this._postFinishTouchY - y;
			this._postFinishTouchY = y;

			if (delta > 0) {
				if (event.cancelable) {
					event.preventDefault();
				}
				this.accumulatePostFinishDown(delta);
				return;
			}

			if (delta < -2) {
				if (event.cancelable) {
					event.preventDefault();
				}
				this.disarmPostFinishScroll();
				this.beginReverseScrub();
			}

		},

		handlePostFinishWheel(event) {

			if (!this._postFinishArmed || this._handoffRequested || this._destroyed) {
				return;
			}

			if (this.state !== this.sceneStates.FINISHED) return;

			if (event.cancelable) {
				event.preventDefault();
			}

			if (this._firstPassDisposed || this.isStackedLifecycle()) {
				this.disarmPostFinishScroll();
				return;
			}

			if (event.deltaY > 0) {
				this.accumulatePostFinishDown(event.deltaY);
				return;
			}

			if (event.deltaY < 0) {
				this.disarmPostFinishScroll();
				this.beginReverseScrub();
			}

		},

		requestHandoff() {

			if (this._handoffRequested) return;

			this._handoffRequested = true;
			this.disarmPostFinishScroll();

			console.log("[KADIM][STATUS] Post-finish scroll — requesting camouflage handoff");

			if (window.KadimEvents && window.KadimConstants) {
				window.KadimEvents.emit(
					window.KadimConstants.Events.HANDOFF_REQUEST,
					{
						source: "post-finish-scroll",
						progress: 1,
						frame: this.timeline.targetFrame,
						frameCount: this.storyConfig.frameCount
					}
				);
			}

		},

		isReverseScrubActive() {

			return !!this._reverseScrubActive;

		},

		scrubToProgress(progress) {

			if (this._destroyed || !this.initialized) return;

			progress = Math.max(0, Math.min(1, progress));

			this.timeline.progress = progress;

			const frame = this.progressToFrameIndex(progress);

			if (frame !== this.timeline.targetFrame) {
				this.timeline.targetFrame = frame;
				this.reconcileWindow(frame, "scrub");
				this.requestRender(frame);
			}

			this.syncScenesToProgress(progress);
			this.syncCurtainToProgress(progress);

		},

		/**
		 * Clamp wheel → progress so a single fast tick cannot jump to frame 0.
		 */
		clampReverseWheelDelta(deltaY) {

			const sensitivity = Math.max(420, window.innerHeight * 0.75);
			const raw = deltaY / sensitivity;
			const maxStep = (
				window.KadimConstants &&
				window.KadimConstants.Timing &&
				typeof window.KadimConstants.Timing.REVERSE_SCRUB_MAX_STEP === "number"
			)
				? window.KadimConstants.Timing.REVERSE_SCRUB_MAX_STEP
				: 0.025;

			return Math.max(-maxStep, Math.min(maxStep, raw));

		},

		lockReverseScroll() {

			if (document.body) {
				document.body.classList.add("kadim-hero-reverse-scroll-lock");
			}

			this._reverseScrollY = window.scrollY;

			if (!this._reverseScrollLockHandler) {
				const self = this;
				this._reverseScrollLockHandler = function () {
					if (!self._reverseScrubActive) return;
					const pin = typeof self._reverseScrollY === "number"
						? self._reverseScrollY
						: window.scrollY;
					if (Math.abs(window.scrollY - pin) > 1) {
						window.scrollTo(0, pin);
					}
				};
			}

			window.addEventListener("scroll", this._reverseScrollLockHandler, { passive: false });

		},

		unlockReverseScroll() {

			if (document.body) {
				document.body.classList.remove("kadim-hero-reverse-scroll-lock");
			}

			if (this._reverseScrollLockHandler) {
				window.removeEventListener("scroll", this._reverseScrollLockHandler);
			}

		},

		/**
		 * Arm reverse BEFORE layout/CSS that collapses the hero track.
		 * Shows last frame immediately — no document scrub during reverse.
		 */
		prepareReverseScrub() {

			if (this._destroyed || !this.initialized) return false;

			// FirstPass-only; Stacked uses native scroll
			if (this._firstPassDisposed || this.isStackedLifecycle()) return false;

			this._reverseScrubActive = true;
			this._finishing = false;
			this._nearEndEmitted = false;
			this.clearFinalFrameGate();
			this.cancelRenderLifecycle();

			const lastFrame = this.storyConfig.frameCount - 1;
			const maxScroll = this.getHeroScrollMax();

			if (maxScroll > 0) {
				window.scrollTo(0, maxScroll);
				this._reverseScrollY = maxScroll;
			} else {
				this._reverseScrollY = window.scrollY;
			}

			// Reveal hero canvas under reverse layer before gallery hide flash
			this.setHeroViewportState(true, false);
			this.restoreAfterReverse();

			this.timeline.progress = 1;
			this.timeline.targetFrame = lastFrame;
			this.reconcileWindow(lastFrame, "reverse-prepare");
			this.renderFrame(lastFrame, true);
			this.syncScenesToProgress(1);
			this.syncCurtainToProgress(1);

			return true;

		},

		beginReverseScrub() {

			if (this._destroyed || !this.initialized) return false;

			// FirstPass-only; Stacked uses native scroll
			if (this._firstPassDisposed || this.isStackedLifecycle()) {
				console.log("[KADIM][STATUS] Reverse scrub skipped — StackedLifecycle");
				return false;
			}

			console.log("[KADIM][STATUS] Hero reverse scrub started");

			if (!this._reverseScrubActive) {
				this.prepareReverseScrub();
			}

			this.setHeroViewportState(true, false);
			this.restoreAfterReverse();

			this.disableSpatialInteraction(false);
			this.bindEvents();
			this.syncSpatialLifecycle();
			this.mountHeroShell();

			const lastFrame = this.storyConfig.frameCount - 1;
			const maxScroll = this.getHeroScrollMax();

			if (maxScroll > 0) {
				window.scrollTo(0, maxScroll);
				this._reverseScrollY = maxScroll;
			}

			this.timeline.progress = 1;
			this.timeline.targetFrame = lastFrame;
			this.cancelRenderLifecycle();
			this.reconcileWindow(lastFrame, "reverse-start");
			this.renderFrame(lastFrame, true);
			this.syncScenesToProgress(1);
			this.syncCurtainToProgress(1);
			this.syncAstraMenuVisibility(1);

			this.lockReverseScroll();

			this.setState(this.sceneStates.PLAYING, { force: true });

			if (
				window.KadimHeroController &&
				typeof window.KadimHeroController.resumeFromReverse === "function"
			) {
				window.KadimHeroController.resumeFromReverse();
			}

			if (!this._reverseWheelHandler) {
				this._reverseWheelHandler = this.handleReverseWheel.bind(this);
			}

			window.removeEventListener("wheel", this._reverseWheelHandler);
			window.addEventListener("wheel", this._reverseWheelHandler, { passive: false });

			if (window.KadimEvents && window.KadimConstants) {
				window.KadimEvents.emit(
					window.KadimConstants.Events.HERO_REVERSE_START,
					{
						progress: 1,
						frame: lastFrame
					}
				);
			}

			return true;

		},

		handleReverseWheel(event) {

			if (!this._reverseScrubActive || this._destroyed) return;

			if (event.cancelable) {
				event.preventDefault();
			}

			const delta = this.clampReverseWheelDelta(event.deltaY);
			const nextProgress = Math.max(
				0,
				Math.min(1, this.timeline.progress + delta)
			);

			this.scrubToProgress(nextProgress);
			this.syncAstraMenuVisibility(nextProgress);

			// Hold document scroll pinned — timeline only (no page travel into black)
			if (typeof this._reverseScrollY === "number") {
				window.scrollTo(0, this._reverseScrollY);
			}

			if (nextProgress <= 0.001) {
				this.endReverseScrub();
				return;
			}

			if (nextProgress >= 0.999 && event.deltaY > 0) {
				this._reverseScrubActive = false;
				this.unlockReverseScroll();

				if (this._reverseWheelHandler) {
					window.removeEventListener("wheel", this._reverseWheelHandler);
				}

				this.finish();
			}

		},

		endReverseScrub() {

			if (!this._reverseScrubActive) return;

			this._reverseScrubActive = false;
			this.unlockReverseScroll();

			if (this._reverseWheelHandler) {
				window.removeEventListener("wheel", this._reverseWheelHandler);
			}

			this.scrubToProgress(0);
			window.scrollTo(0, 0);

			console.log("[KADIM][STATUS] Hero reverse scrub ended — frame 0");

			if (window.KadimEvents && window.KadimConstants) {
				window.KadimEvents.emit(
					window.KadimConstants.Events.HERO_REVERSE_END,
					{
						progress: 0,
						frame: 0
					}
				);
			}

			if (
				window.KadimGalleryController &&
				typeof window.KadimGalleryController.onHeroReverseEnded === "function"
			) {
				window.KadimGalleryController.onHeroReverseEnded();
			}

		},

		pause() {

			if (this._destroyed || !this.initialized) return false;

			if (
				this.state !== this.sceneStates.PLAYING &&
				this.state !== this.sceneStates.READY
			) {
				return false;
			}

			return this.setState(this.sceneStates.PAUSED);

		},

        playTimeline(){

			if (this._destroyed) return;

            this.timeline.playing=true;

        },

        stopTimeline(){

            this.timeline.playing=false;

        },

		killTimelines() {

			this.stopTimeline();

			if (
				this.gsapTimeline &&
				typeof this.gsapTimeline.kill === "function"
			) {
				this.gsapTimeline.kill();
			}

			if (
				this.timeline &&
				this.timeline !== this.gsapTimeline &&
				typeof this.timeline.kill === "function"
			) {
				this.timeline.kill();
			}

			this.gsapTimeline = null;
			this.timeline.progress = 0;
			this.timeline.targetFrame = 0;
			this.timeline.playing = false;

		},


        renderFirstFrame() {

			if (this._destroyed || !this.initialized) return;

            this.requestRender(0);

        },

        resize() {

			if (this._destroyed || !this.initialized) return;
            if (!this.canvas) return;

			if (this.state === this.sceneStates.FINISHED) {
				this.applyCanvasDimensions();
				this.configureContext();

				const finishedFrame = this.currentFrame >= 0
					? this.currentFrame
					: this.storyConfig.frameCount - 1;

				this.renderFrame(finishedFrame, true);
				return;
			}

            this.applyCanvasDimensions();
            this.configureContext();
			this.syncSpatialLifecycle();

            if (!this.storyStarted) return;

            const frame = this.currentFrame >= 0
                ? this.currentFrame
                : this.timeline.targetFrame;

            this.requestRender(frame, true);

        },

		handleResizeEvent() {

			if (this._destroyed || !this.initialized) return;

			if (this._resizeTimer !== null) {
				clearTimeout(this._resizeTimer);
			}

			this._resizeTimer = window.setTimeout(() => {

				this._resizeTimer = null;
				this.resize();

			}, this._resizeDebounceDelay);

		},

        bindEvents() {

			this.unbindEvents();

            this._resizeHandler = this.handleResizeEvent.bind(this);
			this._orientationHandler = this.handleResizeEvent.bind(this);
			this._pointerHandler = this.handlePointerMove.bind(this);
			this._pointerLeaveHandler = this.handlePointerLeave.bind(this);

            this.bindWindowEvent("resize", this._resizeHandler);
			this.bindWindowEvent("orientationchange", this._orientationHandler);
			this.bindWindowEvent("pointermove", this._pointerHandler);
			this.bindWindowEvent("pointerleave", this._pointerLeaveHandler);
			this.bindDocumentEvent("mouseleave", this._pointerLeaveHandler);

			this.syncSpatialLifecycle();

        },

		bindWindowEvent(eventName, handler) {

			if (!eventName || !handler) return;

			for (let i = 0; i < this._eventBindings.length; i++) {
				const binding = this._eventBindings[i];

				if (
					binding.target === window &&
					binding.eventName === eventName &&
					binding.handler === handler
				) {
					return;
				}
			}

			window.addEventListener(eventName, handler);

			this._eventBindings.push({
				target: window,
				eventName: eventName,
				handler: handler
			});

		},

		bindDocumentEvent(eventName, handler) {

			if (!eventName || !handler || !document) return;

			for (let i = 0; i < this._eventBindings.length; i++) {
				const binding = this._eventBindings[i];

				if (
					binding.target === document &&
					binding.eventName === eventName &&
					binding.handler === handler
				) {
					return;
				}
			}

			document.addEventListener(eventName, handler);

			this._eventBindings.push({
				target: document,
				eventName: eventName,
				handler: handler
			});

		},

        unbindEvents() {

			if (this._resizeTimer !== null) {
				clearTimeout(this._resizeTimer);
				this._resizeTimer = null;
			}

			this.stopSpatialLoop();

			for (let i = 0; i < this._eventBindings.length; i++) {

				const binding = this._eventBindings[i];
				const target = binding.target || window;

				target.removeEventListener(
					binding.eventName,
					binding.handler
				);

			}

			this._eventBindings.length = 0;
			this._resizeHandler = null;
			this._orientationHandler = null;
			this._pointerHandler = null;
			this._pointerLeaveHandler = null;

        },

		cancelRenderLifecycle() {

			if (this._rafId !== null) {
				cancelAnimationFrame(this._rafId);
				this._rafId = null;
			}

			this.stopSpatialLoop();
			this.renderScheduled = false;
			this.pendingFrame = null;
			this._forceRender = false;

		},

		completeFinishAfterFinalFrame(lastFrame) {

			if (this._destroyed || !this.initialized || !this._finishing) return;

			this.timeline.progress = 1;
			this.timeline.targetFrame = lastFrame;
			this.syncScenesToProgress(1);
			this.syncCurtainToProgress(1);

			const rendered = this.renderFrame(lastFrame, true);

			if (!rendered) {
				this.ensureFrameLoad(lastFrame, "finish-gate");
				this.clearFinalFrameGate();
				this._finalFrameGateRaf = requestAnimationFrame(() => {
					this._finalFrameGateRaf = null;
					this.completeFinishAfterFinalFrame(lastFrame);
				});
				return;
			}

			this.clearFinalFrameGate();
			this._finalFrameGateRaf = requestAnimationFrame(() => {

				this._finalFrameGateRaf = null;

				if (this._destroyed || !this.initialized || !this._finishing) return;

				console.log("[KADIM][HERO] Module Finish — pin last frame");

				this.destroyEnvironmentAnimations();
				this.cancelRenderLifecycle();
				this.stopSpatialLoop();

				const transitioned = this.setState(this.sceneStates.FINISHED);

				this._finishing = false;

				if (!transitioned) {
					this.setHeroViewportState(true, false);
					return;
				}

				this.setHeroViewportState(true, false);
				this.armPostFinishScroll();

				if (
					window.KadimHeroController &&
					typeof window.KadimHeroController.finish === "function"
				) {
					window.KadimHeroController.finish();
				}

			});

		},


        start() {

			if (this._destroyed || !this.initialized) return;
			if (this.isPlaying()) return;

			if (!this.isReady() && this.state !== this.sceneStates.PAUSED) {
				this._startRequested = true;
				return;
			}

            console.log("[KADIM][HERO] Module Start");
			this._startRequested = false;
            this.setState(this.sceneStates.PLAYING);

			if (
				window.KadimHeroController &&
				typeof window.KadimHeroController.start === "function"
			) {
				window.KadimHeroController.start();
			}
        },

        finish() {

			if (this._destroyed || !this.initialized) return;
			if (this.state === this.sceneStates.FINISHED) return;
			if (this._finishing) return;

			if (!this.canTransitionTo(this.sceneStates.FINISHED)) {
				console.warn(
					"[KADIM][HERO][STATE] Cannot finish from:",
					this.state
				);
				return;
			}

			// Hero absolute priority: gallery preload starts at finish, not mid-scrub (037 / ff14d46)
			this.emitNearEndIfNeeded(1);

			const lastFrame = this.storyConfig.frameCount - 1;

			this._finishing = true;
			this.setHeroViewportState(true, true);
			this.timeline.progress = 1;
			this.timeline.targetFrame = lastFrame;
			this.reconcileWindow(lastFrame, "finish");
			this.completeFinishAfterFinalFrame(lastFrame);

        },

        destroy() {

            console.log("[KADIM][HERO] Module Destroy");

			this.setState(this.sceneStates.DESTROYED);
			this._destroyed = true;
			this.cancelRenderLifecycle();
			this.killTimelines();
            this.unbindEvents();
			this.abortPreloadLifecycle();
			this.resetSpatialState(true);
			this.destroySceneRuntime();
			this._finishing = false;
			this.clearFinalFrameGate();
			this.setHeroViewportState(false, false);

			if (this._reverseWheelHandler) {
				window.removeEventListener("wheel", this._reverseWheelHandler);
				this._reverseWheelHandler = null;
			}

			this.unlockReverseScroll();
			this.disarmPostFinishScroll();
			this.disarmHeroScrollGate();
			this.unbindStackedScroll();
			this._postFinishWheelHandler = null;
			this._scrollGateHandler = null;
			this._handoffRequested = false;
			this._reverseScrubActive = false;
			this._firstPassDisposed = false;
			this._reverseScrollLockHandler = null;

            this.frameSlots = [];

			if (
				window.KadimHeroController &&
				typeof window.KadimHeroController.destroy === "function"
			) {
				window.KadimHeroController.destroy();
			}

            this.canvas = null;
            this.context = null;
            this.uniqueLoadedCount = 0;
            this.failedCount = 0;
            this.bootstrapReady = false;
            this.preloadCompleted = false;
            this.storyStarted = false;
            this.currentFrame = -1;
            this._windowCenter = 0;
            this._loadIdCounter = 0;
            this._dpr = 1;
			this._forceRender = false;
            this.initialized = false;

        }

    };

    window.KadimHero = HeroModule;
    console.log("[KADIM][HERO] Module Ready.");

})(window);
