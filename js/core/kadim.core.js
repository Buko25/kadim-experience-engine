/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Core
File    : kadim.core.js
Version : 1.0.0-alpha
Status  : Development

====================================================
*/

(function (window) {

    "use strict";

    if (window.KadimEngine) {
        console.warn("[KADIM][CORE] Already initialized.");
        return;
    }

    console.log("[KADIM][CORE] Initializing...");

    const modules = new Map();

    const Engine = {

        version: "1.0.0-alpha",

        state: window.KadimConstants.States.BOOT,

        startedAt: null,

		_galleryReadyBound: false,

        register(name, module) {

            if (modules.has(name)) {

                console.warn(
                    `[KADIM][CORE] Module already exists: ${name}`
                );

                return false;

            }

            modules.set(name, module);

            console.log(
                `[KADIM][CORE] Module registered: ${name}`
            );

            return true;

        },

        get(name) {

            return modules.get(name);

        },

        has(name) {

            return modules.has(name);

        },

        remove(name) {

            if (modules.delete(name)) {

                console.log(
                    `[KADIM][CORE] Module removed: ${name}`
                );

            }

        },

        setState(newState) {

            const oldState = this.state;

            this.state = newState;

            console.log(
                `[KADIM][STATE] ${oldState} → ${newState}`
            );

            if (window.KadimEvents) {

                window.KadimEvents.emit(
                    window.KadimConstants.Events.ENGINE_STATE,
                    {
                        previous: oldState,
                        current: newState
                    }
                );

            }

        },

        start() {

            this.startedAt = performance.now();

            this.setState(
				window.KadimConstants.States.READY
			);
            console.log(
                `[KADIM][CORE] Engine started`
            );

            if (window.KadimEvents) {

                window.KadimEvents.emit(
                    window.KadimConstants.Events.ENGINE_STARTED,
                    {
                        version: this.version
                    }
                );

            }

			this.bindGalleryReadyPause();

        },

		/**
		 * Global pause hook — used after Gallery Scene Launcher is ready.
		 */
		pause() {

			this.setState(window.KadimConstants.States.PAUSED);

			const hero = window.KadimHero;

			if (hero && typeof hero.pause === "function") {
				hero.pause();
			}

			console.log("[KADIM][STATUS] Engine paused (gallery ready)");

			return this.state;

		},

		resume() {

			this.setState(window.KadimConstants.States.RUNNING);

			const hero = window.KadimHero;

			if (
				hero &&
				typeof hero.setState === "function" &&
				hero.state === hero.sceneStates.PAUSED
			) {
				hero.setState(hero.sceneStates.PLAYING);
			}

			console.log("[KADIM][STATUS] Engine resumed");

			return this.state;

		},

		bindGalleryReadyPause() {

			if (this._galleryReadyBound || !window.KadimEvents || !window.KadimConstants) {
				return;
			}

			const self = this;

			window.KadimEvents.on(
				window.KadimConstants.Events.GALLERY_READY,
				function () {
					self.pause();
				}
			);

			this._galleryReadyBound = true;

		},

        destroy() {

			modules.forEach(function (module) {

				if (module && typeof module.destroy === "function") {
					module.destroy();
				}

			});

            modules.clear();

            this.setState(
				window.KadimConstants.States.DESTROYED
			);

            console.log(
                "[KADIM][CORE] Engine destroyed"
            );

        },

        info() {

            return {

                version: this.version,

                state: this.state,

                modules: [...modules.keys()],

                uptime: this.startedAt
                    ? performance.now() - this.startedAt
                    : 0

            };

        }

    };

    window.KadimEngine = Engine;

    console.log("[KADIM][CORE] Ready.");

})(window);
