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

            window.addEventListener(

                eventName,

                function (event) {

                    callback(event.detail);

                }

            );

        },

        once(eventName, callback) {

            window.addEventListener(

                eventName,

                function handler(event) {

                    callback(event.detail);

                    window.removeEventListener(
                        eventName,
                        handler
                    );

                }

            );

        },

        off(eventName, callback) {

            window.removeEventListener(
                eventName,
                callback
            );

        }

    };

    Object.freeze(KadimEvents);

    window.KadimEvents = KadimEvents;

    console.log("[KADIM][EVENTS] Ready.");

})(window);