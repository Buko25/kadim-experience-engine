(function () {
    "use strict";

    const STORY_CONFIG = {
        frameCount: 272,
        frameFolder: "hero-ebru",
        filePrefix: "ezgif-frame-",
        fileExtension: "jpg",
        minFramesToStart: 20,
        headerExtraOffset: 20,
        fallbackHeaderHeight: 140
    };

    if (window.__kadimStoryEngineStarted) {
        console.warn("MOTOR: Kadim Story Engine zaten baslatildi.");
        return;
    }
    window.__kadimStoryEngineStarted = true;

    function getHeader() {
        return document.querySelector(".site-header") || document.querySelector(".main-header-bar");
    }

    function updateMenuOffset() {
        const header = getHeader();
        const headerHeight = header ? header.offsetHeight : STORY_CONFIG.fallbackHeaderHeight;
        const offset = headerHeight + STORY_CONFIG.headerExtraOffset;

        document.documentElement.style.setProperty("--astra-menu-offset", `${offset}px`);
        console.log("MOTOR: Menu yuksekligi guncellendi:", `${offset}px`);
    }

    function scheduleMenuOffsetUpdate() {
        window.requestAnimationFrame(updateMenuOffset);
    }

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const existing = document.querySelector(`script[src="${src}"]`);
            if (existing) {
                existing.addEventListener("load", resolve, { once: true });
                existing.addEventListener("error", reject, { once: true });
                return;
            }

            const script = document.createElement("script");
            script.src = src;
            script.async = true;
            script.onload = resolve;
            script.onerror = () => reject(new Error(`Script yuklenemedi: ${src}`));
            document.head.appendChild(script);
        });
    }

    async function ensureGsap() {
        if (typeof window.gsap === "undefined") {
            console.log("MOTOR: GSAP bulunamadi, CDN uzerinden yukleniyor...");
            await loadScript("https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js");
        }

        if (typeof window.ScrollTrigger === "undefined") {
            console.log("MOTOR: ScrollTrigger bulunamadi, CDN uzerinden yukleniyor...");
            await loadScript("https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js");
        }

        if (typeof window.gsap === "undefined" || typeof window.ScrollTrigger === "undefined") {
            throw new Error("GSAP veya ScrollTrigger kullanilabilir degil.");
        }
    }

    function animateEnvironment() {
        if (typeof window.gsap === "undefined" || window.__kadimEnvironmentStarted) return;
        window.__kadimEnvironmentStarted = true;

        const { gsap } = window;

        gsap.to(".orb1", {
            xPercent: 50,
            yPercent: 40,
            scale: 2.2,
            opacity: 0.95,
            duration: 6,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut"
        });

        gsap.to(".orb2", {
            xPercent: -50,
            yPercent: -40,
            scale: 2.5,
            opacity: 0.85,
            duration: 7,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut"
        });

        gsap.utils.toArray(".a1").forEach((el, i) => {
            gsap.fromTo(
                el,
                { scale: 1.5, opacity: 0.9, filter: "blur(10px)", z: 100, xPercent: -50, yPercent: -50 },
                {
                    scale: 5,
                    opacity: 0.1,
                    xPercent: 200,
                    yPercent: 200,
                    duration: 4 + i * 0.5,
                    repeat: -1,
                    ease: "power2.out",
                    delay: i * 0.2
                }
            );
        });

        gsap.utils.toArray(".a2").forEach((el, i) => {
            gsap.fromTo(
                el,
                { scale: 0.5, opacity: 1, filter: "blur(2px)", z: 0, xPercent: 50, yPercent: 50 },
                {
                    scale: 2,
                    opacity: 0.1,
                    xPercent: -150,
                    yPercent: -100,
                    rotationZ: 180,
                    duration: 5 + i * 0.5,
                    repeat: -1,
                    yoyo: true,
                    ease: "power1.inOut",
                    delay: i * 0.3
                }
            );
        });

        gsap.utils.toArray(".a3").forEach((el) => {
            gsap.fromTo(
                el,
                { scale: 0.3, opacity: 0.5, filter: "blur(8px)", z: -300, xPercent: 0, yPercent: 0 },
                {
                    scale: 0.1,
                    opacity: 0.1,
                    xPercent: 100,
                    yPercent: -100,
                    duration: 8,
                    repeat: -1,
                    yoyo: true,
                    ease: "sine.inOut"
                }
            );
        });

        console.log("MOTOR: Cevre animasyonlari baslatildi.");
    }

    function getSceneTiming(scene) {
        const start = Number.parseFloat(scene.getAttribute("data-start"));
        const end = Number.parseFloat(scene.getAttribute("data-end"));

        return {
            start: Number.isFinite(start) ? start : 0,
            end: Number.isFinite(end) ? end : 1
        };
    }

    function addSceneAnimation(timeline, selector, fromVars, toVars, exitVars) {
        const scene = document.querySelector(selector);

        if (!scene) {
            console.warn(`MOTOR: Sahne bulunamadi: ${selector}`);
            return;
        }

        const timing = getSceneTiming(scene);

        timeline
            .fromTo(scene, fromVars, { ...toVars, duration: 0.15 }, timing.start)
            .to(scene, { ...exitVars, duration: 0.1 }, timing.end);
    }

    function startCoreEngine() {
        const { gsap, ScrollTrigger } = window;
        gsap.registerPlugin(ScrollTrigger);

        const canvas = document.getElementById("story-canvas");
        if (!canvas) {
            console.error("HATA: story-canvas bulunamadi.");
            return;
        }

        const ctx = canvas.getContext("2d");
        if (!ctx) {
            console.error("HATA: Canvas 2D context alinamadi.");
            return;
        }

        const scrollTrack = document.querySelector(".kadim-scroll-track");
        if (!scrollTrack) {
            console.error("HATA: .kadim-scroll-track bulunamadi.");
            return;
        }

        const images = [];
        const loadedFrames = new Set();
        let completedCount = 0;
        let storyStarted = false;
        let lastRenderedFrame = 0;
        const sequence = { frame: 0 };

        function resizeCanvas() {
            const parent = canvas.parentElement;
            canvas.width = parent ? parent.clientWidth : window.innerWidth;
            canvas.height = parent ? parent.clientHeight : window.innerHeight;
        }

        function drawLoading(percent) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = "#8b5e3c";
            ctx.font = "bold 24px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(`Eser Tuvale Aliniyor... %${percent}`, canvas.width / 2, canvas.height / 2);
        }

        function drawLoadError() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = "#8b5e3c";
            ctx.font = "bold 20px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("Gorseller yuklenemedi. Lutfen dosya yollarini kontrol edin.", canvas.width / 2, canvas.height / 2);
        }

        function frameUrl(index) {
            const frameNumber = String(index + 1).padStart(3, "0");
            return `https://kadimmuhabbetler.com.tr/wp-content/uploads/${STORY_CONFIG.frameFolder}/${STORY_CONFIG.filePrefix}${frameNumber}.${STORY_CONFIG.fileExtension}`;
        }

        function nearestLoadedFrame(targetFrame) {
            if (loadedFrames.has(targetFrame)) return targetFrame;

            for (let distance = 1; distance < STORY_CONFIG.frameCount; distance++) {
                const before = targetFrame - distance;
                const after = targetFrame + distance;

                if (before >= 0 && loadedFrames.has(before)) return before;
                if (after < STORY_CONFIG.frameCount && loadedFrames.has(after)) return after;
            }

            return lastRenderedFrame;
        }

        function render() {
            const requestedFrame = Math.floor(sequence.frame);
            const frameIndex = nearestLoadedFrame(requestedFrame);
            const img = images[frameIndex];

            if (!img || !img.complete || img.naturalWidth === 0) return;

            lastRenderedFrame = frameIndex;
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            const ratio = Math.max(canvas.width / img.width, canvas.height / img.height);
            const x = (canvas.width - img.width * ratio) / 2;
            const y = (canvas.height - img.height * ratio) / 2;

            ctx.drawImage(img, x, y, img.width * ratio, img.height * ratio);
        }

        function maybeStartStory() {
            if (storyStarted) return;

            const enoughFramesLoaded = loadedFrames.size >= STORY_CONFIG.minFramesToStart;
            const allImagesCompleted = completedCount === STORY_CONFIG.frameCount;

            if (!enoughFramesLoaded && !allImagesCompleted) return;

            if (loadedFrames.size === 0) {
                drawLoadError();
                console.error("HATA: Hicbir story frame'i yuklenemedi.");
                return;
            }

            storyStarted = true;
            runGSAP();
        }

        function preloadFrames() {
            for (let i = 0; i < STORY_CONFIG.frameCount; i++) {
                const img = new Image();

                img.onload = () => {
                    loadedFrames.add(i);
                    completedCount++;

                    const percent = Math.min(
                        100,
                        Math.floor((loadedFrames.size / STORY_CONFIG.minFramesToStart) * 100)
                    );

                    if (!storyStarted) drawLoading(percent);
                    maybeStartStory();
                };

                img.onerror = () => {
                    completedCount++;
                    console.warn("MOTOR: Frame yuklenemedi:", img.src);
                    maybeStartStory();
                };

                img.src = frameUrl(i);
                images.push(img);
            }
        }

        function runGSAP() {
            render();

            window.addEventListener("mousemove", (e) => {
                const x = (e.clientX / window.innerWidth - 0.5) * 30;
                const y = (e.clientY / window.innerHeight - 0.5) * 20;

                gsap.to(".scene-card", {
                    rotationY: x,
                    rotationX: -y,
                    duration: 1,
                    ease: "power2.out"
                });
            });

            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: scrollTrack,
                    start: "top top",
                    end: "bottom bottom",
                    scrub: 1.5
                }
            });

            animateEnvironment();

            tl.to(sequence, {
                frame: STORY_CONFIG.frameCount - 1,
                snap: "frame",
                ease: "none",
                onUpdate: render,
                duration: 1
            }, 0);

            addSceneAnimation(
                tl,
                "#scene-1",
                { opacity: 0, z: -1500, y: 500, rotationX: -30, scale: 0.6 },
                { opacity: 1, z: 0, y: 0, rotationX: 0, scale: 1, ease: "power3.out" },
                { opacity: 0, z: 800, y: -200, scale: 1.3, ease: "power2.in" }
            );

            addSceneAnimation(
                tl,
                "#scene-2",
                { opacity: 0, x: 1000, z: -500, rotationZ: 40, rotationY: -45, scale: 0.5 },
                { opacity: 1, x: 0, z: 0, rotationZ: 0, rotationY: 0, scale: 1, ease: "back.out(1.2)" },
                { opacity: 0, x: -800, z: 400, rotationZ: -20, scale: 0.8, ease: "power2.in" }
            );

            addSceneAnimation(
                tl,
                "#scene-3",
                { opacity: 0, z: 1200, y: -400, scale: 2.5 },
                { opacity: 1, z: 0, y: 0, scale: 1, ease: "expo.out" },
                { opacity: 0, z: -2000, rotationY: 180, scale: 0.2, ease: "power3.inOut" }
            );

            // HERO FINISHED EVENT
            ScrollTrigger.create({

                trigger: "#kadim-gallery-trigger",

                start: "top center",

                once: true,

                onEnter: () => {

                    console.log("[KADIM][HERO] FINISHED");

                    window.dispatchEvent(

                        new CustomEvent("kadim:hero:finished",{

                            detail:{

                                frame: STORY_CONFIG.frameCount,

                                timestamp: Date.now()

                            }

                        })

                    );

                }

            });

            ScrollTrigger.refresh();
        }

        resizeCanvas();
        drawLoading(0);
        preloadFrames();

        window.addEventListener("resize", () => {
            resizeCanvas();
            updateMenuOffset();
            if (storyStarted) render();
            ScrollTrigger.refresh();
        });
    }

    async function initKadimStoryEngine() {
        console.log("USTA MODU: Cekirdek uyandiriliyor...");

        updateMenuOffset();
        window.addEventListener("load", scheduleMenuOffsetUpdate);
        window.addEventListener("resize", scheduleMenuOffsetUpdate);

        try {
            await ensureGsap();
            startCoreEngine();
        } catch (error) {
            console.error("HATA: Kadim Story Engine baslatilamadi.", error);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initKadimStoryEngine, { once: true });
    } else {
        initKadimStoryEngine();
    }
}());
