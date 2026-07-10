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

			frameCount: 272,
			frameFolder: "hero-ebru",
			filePrefix: "ezgif-frame-",
			fileExtension: "jpg",
			minimumFramesToStart: 20,
			windowRadius: 15,
			maxConcurrentLoads: 4

		},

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
		_rafId: null,
		_dpr: 1,
		_destroyed: true,
		_eventBindings: [],
		_resizeHandler: null,
		_orientationHandler: null,
		_resizeTimer: null,
		_resizeDebounceDelay: 200,
		gsapTimeline: null,
		state: "BOOT",
		_startRequested: false,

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
			READY: ["PLAYING", "DESTROYED"],
			PLAYING: ["PAUSED", "FINISHED", "DESTROYED"],
			PAUSED: ["PLAYING", "FINISHED", "DESTROYED"],
			FINISHED: ["DESTROYED"],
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
				return;
			}

			if (
				nextState === this.sceneStates.PAUSED ||
				nextState === this.sceneStates.FINISHED ||
				nextState === this.sceneStates.DESTROYED ||
				nextState === this.sceneStates.BOOT
			) {
				this.timeline.playing = false;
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
			this._rafId = null;
			this._dpr = 1;
			this._orientationHandler = null;
			this._resizeTimer = null;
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

            const srcRatio = srcWidth / srcHeight;
            const destRatio = destWidth / destHeight;

            let sx;
            let sy;
            let cropWidth;
            let cropHeight;

            if (srcRatio > destRatio) {
                cropHeight = srcHeight;
                cropWidth = srcHeight * destRatio;
                sx = (srcWidth - cropWidth) / 2;
                sy = 0;
            } else {
                cropWidth = srcWidth;
                cropHeight = srcWidth / destRatio;
                sx = 0;
                sy = (srcHeight - cropHeight) / 2;
            }

            this.context.drawImage(
                image,
                sx,
                sy,
                cropWidth,
                cropHeight,
                0,
                0,
                destWidth,
                destHeight
            );

        },
		
		initializeStory() {

			console.log("[KADIM][HERO] Story Configuration Ready");
			console.table(this.storyConfig);
		},
		
		buildFrameUrl(index) {

			const config = this.storyConfig;

			return (
				"https://kadimmuhabbetler.com.tr/wp-content/uploads/" +
				config.frameFolder +
				"/" +
				config.filePrefix +
				String(index + 1).padStart(3, "0") +
				"." +
				config.fileExtension
			);
		},
		
		initFrameSlots() {

			this.frameSlots = [];

			for (let i = 0; i < this.storyConfig.frameCount; i++) {

				this.frameSlots.push({
					state: "empty",
					image: null,
					loadId: 0,
					everLoaded: false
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

		releaseFrame(index) {

			const slot = this.frameSlots[index];

			if (!slot || slot.state === "empty") return;

			if (!this.bootstrapReady && index < this.storyConfig.minimumFramesToStart) {
				return;
			}

			this.cancelFrameLoad(slot);

			this.loadQueue = this.loadQueue.filter(function (queuedIndex) {
				return queuedIndex !== index;
			});

		},

		cancelFrameLoad(slot) {

			const wasLoading = slot.state === "loading";

			slot.loadId = ++this._loadIdCounter;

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

				this.processLoadQueue();

			};

			image.onerror = () => {

				if (generation !== this.loadGeneration || slot.loadId !== loadId) return;

				slot.state = "failed";
				slot.image = null;
				slot.loadId = 0;
				this.failedCount++;
				this.activeLoads--;

				image.onload = null;
				image.onerror = null;
				image.src = "";

				console.error("[KADIM][HERO] Frame Load Failed", index + 1);

				this.emitPreloadProgress(this.bootstrapReady ? "window" : "bootstrap");
				this.processLoadQueue();

			};

			this.activeLoads++;
			image.src = this.buildFrameUrl(index);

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

			this.processLoadQueue();
			this.emitPreloadProgress(phase || (this.bootstrapReady ? "window" : "bootstrap"));

		},

		ensureFrameLoad(index) {

			if (this._destroyed) return;

			this.enqueueLoad(index);
			this.prioritizeFrame(index);
			this.processLoadQueue();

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


        renderFrame(index) {

            if (index === this.currentFrame) return true;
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

        requestRender(index) {

			if (this._destroyed) return;

            this.pendingFrame = index;

            if (this.renderScheduled) return;

            this.renderScheduled = true;

            this._rafId = requestAnimationFrame(() => {

                this.renderScheduled = false;
                this._rafId = null;

                if (!this.initialized || !this.context) {
                    this.pendingFrame = null;
                    return;
                }

                if (this.pendingFrame === null) return;

                const frame = this.pendingFrame;
                const rendered = this.renderFrame(frame);

                if (rendered) {
                    this.pendingFrame = null;
                } else {
                    this.requestRender(frame);
                }

            });

        },

        updateTimeline(progress){

			if (this._destroyed || !this.initialized) return;

            progress=Math.max(0,Math.min(1,progress));

            this.timeline.progress=progress;

            const frame=Math.round(progress*(this.storyConfig.frameCount-1));

            if(frame!==this.timeline.targetFrame){
                this.timeline.targetFrame=frame;
                this.reconcileWindow(frame, "scrub");
                this.requestRender(frame);
            }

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

            this.applyCanvasDimensions();
            this.configureContext();

            if (!this.storyStarted) return;

            const frame = this.currentFrame >= 0
                ? this.currentFrame
                : this.timeline.targetFrame;

            this.currentFrame = -1;
            this.requestRender(frame);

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
            this.bindWindowEvent("resize", this._resizeHandler);
			this.bindWindowEvent("orientationchange", this._orientationHandler);

        },

		bindWindowEvent(eventName, handler) {

			if (!eventName || !handler) return;

			for (let i = 0; i < this._eventBindings.length; i++) {
				const binding = this._eventBindings[i];

				if (
					binding.eventName === eventName &&
					binding.handler === handler
				) {
					return;
				}
			}

			window.addEventListener(eventName, handler);

			this._eventBindings.push({
				eventName: eventName,
				handler: handler
			});

		},

        unbindEvents() {

			if (this._resizeTimer !== null) {
				clearTimeout(this._resizeTimer);
				this._resizeTimer = null;
			}

			for (let i = 0; i < this._eventBindings.length; i++) {

				const binding = this._eventBindings[i];

				window.removeEventListener(
					binding.eventName,
					binding.handler
				);

			}

			this._eventBindings.length = 0;
			this._resizeHandler = null;
			this._orientationHandler = null;

        },

		cancelRenderLifecycle() {

			if (this._rafId !== null) {
				cancelAnimationFrame(this._rafId);
				this._rafId = null;
			}

			this.renderScheduled = false;
			this.pendingFrame = null;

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

            console.log("[KADIM][HERO] Module Finish");
            this.setState(this.sceneStates.FINISHED);

			if (
				window.KadimHeroController &&
				typeof window.KadimHeroController.finish === "function"
			) {
				window.KadimHeroController.finish();
			}
        },

        destroy() {

            console.log("[KADIM][HERO] Module Destroy");

			this.setState(this.sceneStates.DESTROYED);
			this._destroyed = true;
			this.cancelRenderLifecycle();
			this.killTimelines();
            this.unbindEvents();
			this.abortPreloadLifecycle();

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
            this.initialized = false;

        }

    };

    window.KadimHero = HeroModule;
    console.log("[KADIM][HERO] Module Ready.");

})(window);
