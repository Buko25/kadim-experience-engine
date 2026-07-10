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
