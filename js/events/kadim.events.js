/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Event Bus
File    : kadim.events.js
Version : 1.0.0-alpha
Status  : Development

====================================================
*/

/* =================================================
İSİM STANDARDI 
kadim:engine:started
kadim:engine:ready
kadim:hero:loading
kadim:hero:started
kadim:hero:finished
kadim:transition:start
kadim:transition:end
kadim:transition:ended
kadim:gallery:loading
kadim:gallery:ready
kadim:gallery:entered
kadim:gallery:left
kadim:content:entered
kadim:footer:entered
================================================*/


(function (window) {

    "use strict";

    if (window.KadimEvents) {
        console.warn("[KADIM][EVENTS] Already initialized.");
        return;
    }

    console.log("[KADIM][EVENTS] Initializing...");

    const listenerRegistry = new Map();

    function remember(eventName, callback, handler) {

        if (!listenerRegistry.has(eventName)) {
            listenerRegistry.set(eventName, new Map());
        }

        const callbacks = listenerRegistry.get(eventName);

        if (!callbacks.has(callback)) {
            callbacks.set(callback, new Set());
        }

        callbacks.get(callback).add(handler);

    }

    function forget(eventName, callback, handler) {

        const callbacks = listenerRegistry.get(eventName);

        if (!callbacks) return;

        const handlers = callbacks.get(callback);

        if (!handlers) return;

        handlers.delete(handler);

        if (handlers.size === 0) {
            callbacks.delete(callback);
        }

        if (callbacks.size === 0) {
            listenerRegistry.delete(eventName);
        }

    }

    const KadimEvents = {

        version: "1.0.0-alpha",

        emit(eventName, data = {}) {

            console.log(
                `[KADIM][EMIT] ${eventName}`,
                data
            );

            window.dispatchEvent(

                new CustomEvent(eventName, {
                    detail: data
                })

            );

        },

        on(eventName, callback) {

            if (!eventName || typeof callback !== "function") {
                return function noop() {};
            }

            function handler(event) {

                callback(event.detail);

            }

            window.addEventListener(

                eventName,

                handler

            );

            remember(eventName, callback, handler);

            return function unsubscribe() {

                window.removeEventListener(eventName, handler);
                forget(eventName, callback, handler);

            };

        },

        once(eventName, callback) {

            if (!eventName || typeof callback !== "function") {
                return function noop() {};
            }

            let unsubscribe = null;

            function handler(event) {

                callback(event.detail);

                if (unsubscribe) {
                    unsubscribe();
                }

            }

            window.addEventListener(

                eventName,

                handler

            );

            remember(eventName, callback, handler);

            unsubscribe = function () {

                window.removeEventListener(eventName, handler);
                forget(eventName, callback, handler);

            };

            return unsubscribe;

        },

        off(eventName, callback) {

            const callbacks = listenerRegistry.get(eventName);

            if (!callbacks) return;

            const handlers = callbacks.get(callback);

            if (!handlers) return;

            handlers.forEach(function (handler) {

                window.removeEventListener(eventName, handler);

            });

            callbacks.delete(callback);

            if (callbacks.size === 0) {
                listenerRegistry.delete(eventName);
            }

        }

    };

    Object.freeze(KadimEvents);

    window.KadimEvents = KadimEvents;

    console.log("[KADIM][EVENTS] Ready.");

})(window);
