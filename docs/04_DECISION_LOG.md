# DECISION LOG

## 2026-07-14

015: Final Handoff Protocol - Hero does not emit `kadim:hero:finished` immediately at `progress >= 1`; it first confirms the last frame is loaded, drawn, and held for one RAF. During this gate the body receives `kadim-hero-finalizing` so Astra/WordPress header motion cannot move the Hero viewport.

016: Overlay-First Gallery Reveal - Transition now emits `kadim:transition:ended` while the black overlay is still visible. Gallery prepares fullscreen and scroll lock underneath, then the overlay fades out. This prevents the live-site black gap / upward page jump before PlayCanvas appears.

017: First Entry vs Re-entry - Gallery tracks whether the iframe has booted once. The first pass may use black/video/preload transition; later returns from Hero reverse use direct fullscreen Gallery re-entry without replaying the black transition.

## 2026-07-13

014: Production Stabilization Pass — Legacy reference files (`eski_proje.html`, `eski_proje_referans.js`, `css/eski.css`) are reference-only and must not become production runtime. EventBus unsubscribe lifecycle was stabilized; Transition/Gallery/Core/Audio now keep destroy-safe subscription handles. Core no longer references specific module globals directly. Missing `css/kadim.engine.css` was created from the old visual foundation. Current completion route is EventBus QA -> Hero Tests 10-12 -> Gallery/Transition regression -> WordPress staging.

## Türkçe
001: Architecture Freeze.
002: GitHub + VS Code geliştirme.
003: Modül bazlı teslim.
004: Engine tema içinde kadim-engine klasöründe yaşar.
005: Hero Spatial Interaction — scroll timeline’ı yönetir; mouse yalnızca derinlik parallax’ı uygular. Mobilde kapalı, tablette düşük yoğunluk, masaüstünde tam. Overlay’ler için `KadimHero.getSpatialState()` kullanılır; frame başına event emit edilmez.
006: Hero Finished — `progress >= 1` state’i FINISHED yapar, `kadim:hero:finished` emit eder, RAF/spatial freeze uygular. Bu event Transition handoff’unun ana tetikleyicisidir.
007: Gallery Engine Sprint başlangıcı — mevcut `controllers/` + `modules/` katmanlarına Gallery iskeleti eklendi. Hero ile aynı IIFE + WP enqueue teslim modeli korunur (Architecture Freeze; gerçek ES `import/export` ayrı mimari revizyon ister). `kadim:hero:finished` Gallery `start()` için otomatik tetikleyicidir.
008: Gallery = Scene Launcher — asset yükleme PlayCanvas’a aittir. URL kaynağı yalnızca `gallery.config.json` (`frameUrl`). DOM kaynağı `css/gallery-shell.html` (değiştirilemez). Controller `start()` `#kadimFrame` src ataması yapar.
009: Gallery Test Injector — `js/test/gallery-test-bed.js` lab’de shell DOM’unu inject eder, `kadim:hero:finished` fireEvent ile Scene Launcher’ı doğrular.
010: CSS ve Audio Stabilization tamamlandı — `kadim.gallery.transition.css` (blur/fade/16:9), intro `video.onended` → gallery reveal, `SesYonetici.js` `kadim:gallery:ready` öncesi ses engeli + gesture start. Gallery Engine: Production-Ready.
011: Logic Migration — eski_proje sahne/animasyon mantığı Hero `storyConfig` (data-driven) + timeline sync’e taşındı. Gallery yalnızca shell registry tutar. `KadimEngine.pause()` gallery:ready sonrası. destroy() env/scene temizliği zorunlu.
012: Gallery Sequence + Scroll Lock — Transition idle’da gizli. iframe `src` yalnızca wrapper reveal sonrası. Scroll lock galeride; wheel-intent/Escape ile release (`kadim:gallery:left`).
013: Transition ↔ Gallery bridge — Transition Engine `kadim:transition:ended` emit eder; Gallery bu olayı dinleyerek iframe yükler. `hero:finished` artık doğrudan Gallery’yi başlatmaz.

---
## English
001: Architecture Freeze.
002: GitHub + VS Code workflow.
003: Module-based delivery.
004: Engine resides in the theme under kadim-engine.
005: Hero Spatial Interaction — scroll owns the timeline; mouse only applies depth parallax. Disabled on mobile, reduced on tablet, full on desktop. Overlays read `KadimHero.getSpatialState()`; no per-frame event emit.
006: Hero Finished — `progress >= 1` moves state to FINISHED, emits `kadim:hero:finished`, and freezes RAF/spatial. This event is the primary Transition handoff trigger.
007: Gallery Engine Sprint start — Gallery skeleton added under existing `controllers/` + `modules/` layers. Same IIFE + WP enqueue delivery model as Hero is preserved (Architecture Freeze; true ES `import/export` needs a separate architecture revision). `kadim:hero:finished` auto-triggers Gallery `start()`.
008: Gallery = Scene Launcher — PlayCanvas owns assets. URL source is only `gallery.config.json` (`frameUrl`). DOM source is immutable `css/gallery-shell.html`. Controller `start()` assigns `#kadimFrame` src.
009: Gallery Test Injector — `js/test/gallery-test-bed.js` injects shell DOM in the lab and validates Scene Launcher via `kadim:hero:finished` fireEvent.
010: CSS and Audio Stabilization complete — `kadim.gallery.transition.css` (blur/fade/16:9), intro `video.onended` → gallery reveal, `SesYonetici.js` blocks audio until `kadim:gallery:ready` then starts on user gesture. Gallery Engine: Production-Ready.
011: Logic Migration — legacy scene/animation logic moved into Hero `storyConfig` (data-driven) + timeline sync. Gallery keeps shell registry only. `KadimEngine.pause()` after gallery:ready. destroy() must clear env/scene runtime.
012: Gallery Sequence + Scroll Lock — Transition stays hidden until hero:finished. iframe `src` assigned only after wrapper reveal. Scroll lock while in gallery; release via wheel-intent/Escape (`kadim:gallery:left`).
013: Transition ↔ Gallery bridge — Transition Engine emits `kadim:transition:ended`; Gallery listens and then loads the iframe. `hero:finished` no longer starts Gallery directly.
