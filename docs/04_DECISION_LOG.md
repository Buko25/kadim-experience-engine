# DECISION LOG

## 2026-07-29

039: **Live hold — no playback deploy until perceived multi-device fail** — Work PC re-ran home bisect protocol (`live-hero-bisect-measure.mjs`) on live `/eserler/`. Home-night BAD absolute numbers **not reproduced**: live deployed + `2e755e7` + `ff14d46` all **GOOD** vs thresholds (lagP95&lt;30, notReady&lt;15%). `a2f7354` still best (lag~3, NR~0%) — relative gap remains but below gate. **Policy:** do **not** change live (no Hero/Bridge WIP deploy). Continue experience tests across environments/devices/networks. Only open a fix track when a **repeatable perceived** issue is logged (device, browser, cold/warm, steps). Evidence: `scripts/bisect-results/WORKPC_COMPARE_2026-07-29.json`. Playback WIP (`aa2bd84` / 036–038) stays reference, not release.

## 2026-07-28

038: **Isolated Playback Recovery experiments (ff14d46)** — Baseline = exact `ff14d46` hero. One-change A/B on live `/eserler/`:
- **A** disable mid-scrub `emitNearEndIfNeeded` → longTask **4076→448** (gallery competition removed); lag/notReady improved modestly but still BAD (175 / 29.9%).
- **B** Astra `classList` only on state change → best lag/painted among singles (86 / 141); longTask unchanged; still BAD.
- **C** allow evict currentFrame → weaker than B; still BAD.
None restored `a2f7354` cinematic (lagP95~3, notReady~0%). **Recommend A only.** Remaining blocker: lag persists without gallery → not only near-end; next isolate remaining `ff14d46` scrub costs (Astra/never-evict) separately. Candidate A kept in WT (`emitNearEnd` on `finish()` only).

037: **P0 Hero Abort Policy + Concurrent Throughput** — RCA (036 era): target not-ready driven by concurrent slots filled with network + 33% window-slide abort thrash; decode/cache/ImageBitmap/target-eviction ~0%. Fix in `kadim.hero.js` only (no windowRadius/look-ahead change): (1) sticky in-flight — never `src=""` cancel on window slide; GC after load if outside sticky band (`stickyInFlightExtra=18`); keep nearby ready frames in sticky band; (2) `ensureTargetHasSlot()` — center always queue-front; preempt farthest in-flight only if `dist > windowRadius`. Live inject measure: abort **33.3%→6.6%**, not-ready **73%→8.6%**, lag P95 **322→38**. Long tasks rose (more completed downloads) — out of P0 scope. Deploy `js/modules/kadim.hero.js`.

036b: **Bridge 1.0.4 zip packaging** — 1.0.3 failed WP install on Linux (Hostinger): Windows `Compress-Archive` / `ZipFile.CreateFromDirectory` write backslash entry paths; unzip creates invalid layout → “plugin not installed”. Repack 1.0.4 with forward-slash ZipArchive entries (parity with working 1.0.1). Same BFCache/LOADING guards as 1.0.3.

036: **Release Blocker — Lifecycle & BFCache** —
- **A (LOADING finish spam):** `updateTimeline()` called `finish()` at `progress >= 1` while Hero still `LOADING` (invalid SM transition → console spam). Guard: only `finish()` from `READY|PLAYING|PAUSED`. Bridge/lab scroll skip timeline drive until those states.
- **B (Chrome Back / BFCache):** Bridge had no `pageshow` restore; BFCache left stacking/viewport classes stale so WP content painted over Hero. Fix: `history.scrollRestoration = "manual"` + `pageshow` (`persisted`) → re-apply `setHeroViewportState`, `settleLayout`, `onScroll`; hard reload if Hero disposed.
- Files: `kadim.hero.js`, Bridge shortcode boot (**1.0.3**), `engine-test.html`. No new state machine / Architecture Freeze intact.

035: **Bug 3 — Gallery FS mid-scroll alignment** — Click-to-FS while gallery not at viewport top pinned FLIP at `rect.top > 0`, leaving Hero strip. Fix in `enterFullscreenSmooth` only: save `scrollY`, one-shot `alignGalleryRootToViewport()` before FLIP, restore scroll on soft exit. No Hero/Gallery render/algorithm change.

## 2026-07-27

027: **Production Readiness / Feature Freeze (v7.3 RC1)** — No new features, UX redesign, animation changes, or responsive redesign. Production cleanup via reversible `KadimFlags` + `kadim.log-gate.js` (HUD/lab/verbose/EMIT gated; code retained). Framing matrix **LOCKED**: Desktop 1.00 · Laptop reserved · Tablet validation parity · Large Phone 0.91 · Small Phone 0.87 — do **not** apply Laptop 0.98 / Tablet 0.94. Deliverables: `PRODUCTION_AUDIT.md`, `CHANGELOG.md`, `RELEASE_NOTES.md`, `DEPLOYMENT_CHECKLIST.md`, `ROLLBACK_PLAN.md`, `VERSION.md`, `ARCHITECTURE_CLOSURE_v73.md`, `PRODUCTION_READINESS_REPORT.md`. Runtime UX unchanged. → **RC1**.

028: **WordPress Integration Train** — Engine feature-complete after 027. **WordPress owns hosting; Experience Root owns runtime.** Permitted work only: integration, deployment, production validation, release. Preserve contracts **025–027**. Git: `main` = stable · `develop` = active · `release/v7.3.0-rc1` = WP prep · tag `v7.3.0-rc1`. Docs: `06_COMPLETION_ROADMAP.md`, `GIT_RELEASE_STRATEGY.md`.

029: **WordPress Staging Host Glue (v8.0)** — Integration-only. Loader resolves base URI + injects `KadimHost` (`baseUri`/`configUrl`/`version`); gallery/transition config+asset URL hooks honor host without changing lab defaults; `wp/` Elementor mount + bootstrap snippets. Report: `WP_STAGING_REPORT.md`. Live staging device matrix **pending** (v8.1). No Story/SM/framing/touch/responsive redesign. RC1 parity target.

034: **WP polish — transition video + FS gallery strip** — (1) Desktop intro video stretched fullscreen: Elementor `.elementor video{width:100%;max-width:100%}` (0,1,1) beat `.kadim-transition-video` (0,1,0) inside Shortcode mount. Fix: `#kadimTransition .kadim-transition-video` keeps 960px. (2) FS Gallery thin Hero strip at top: WP sticky remnant + `100vh`-only gallery vs Hero `100svh`. Fix: gallery FS `100%/min 100svh` + hide `#hero-stage` while `kadim-gallery-ready:not(.kadim-gallery-released)`; iframe `max-width:none` vs Elementor. CSS only in `kadim.gallery.transition.css` — no Hero/Gallery/Bootstrap/Responsive algorithm change.

033: **Bridge Elementor first-layout settle (v1.0.2)** — Live `/eserler/` partial Hero + black band on first paint, then corrects after ~200–400ms. RCA: `hero.init()` calls `applyCanvasDimensions()` **before** `setHeroViewportState(true)` (`kadim-hero-active` → fixed `100vw`/`100vh`). First measure uses Elementor boxed flex ancestors (`--content-width` ≤1140px, default 10px padding, `--height:auto`, `.elementor-widget-container{height:100%}`) + sticky `calc(100vh − --astra-menu-offset)`. Inline canvas px sizes lag until a later resize. Fix (Bridge only): host CSS quarantine on `:has(#kadim-experience-root)` wrappers + post-init double-rAF/`load`/`hero:ready` `hero.resize()` + `KadimResponsive.sync` settle. No Hero/Gallery/Responsive rewrite, no Engine CSS change.

032: **Bridge Hero production boot (v1.0.1)** — Live `/eserler/` black screen RCA: loader + DOM OK, but host never called `KadimHero.init()`. `kadim.bootstrap.js` only starts `KadimEngine` + `ENGINE_READY`; Hero preload starts only in `init()`. Lab boots via `bootHero()` → `kadim:hero:ready` → `start()` + FirstPass scroll→timeline. Fix: Bridge shortcode queues lab-parity inline after `kadim-hero` (init / ready→start / scroll). No Engine Story/SM/WP architecture change. Shortcode markup unchanged.

031: **Kadim Experience Bridge v1.0.0** — WP plugin at `wp/kadim-experience-bridge/`. WordPress → Bridge → `/kadim-engine/` runtime. Boots loader, `[kadim_experience]` full mount + gallery shell, Tools→Kadim Experience read-only health (no settings). Loader URI detection fixed for `ABSPATH/kadim-engine/` (avoid wrong `plugins_url`). Docs: `WP_BRIDGE_v1.md`. Engine Story/Hero/Gallery untouched.

030: **WordPress Live Validation blocked (v8.1)** — Probed `kadimmuhabbetler.com.tr`: homepage Astra/Woo 200; `/kadim-engine/*` **404**; no `#kadim-experience-root` / `KadimHost`. Device/lifecycle matrix **blocked**. Cause: Hosting / asset delivery / configuration — **not** Engine. RC1 Node contracts still PASS. Engine unmodified. Production **NO-GO**. Report: `WP_VALIDATION_REPORT.md`. Next: deploy package → remount → re-run matrix.

026e: **Hero Cinematic Framing Polish** — UX polish (not bugfix). Portrait phones felt too tight under full `cover`. Introduces profile-driven `HeroPresentation` matrix (Desktop 1.00 · Laptop 0.98 · Tablet 0.94 · Large Phone 0.91 · Small Phone 0.87 targets). **Applied / LOCKED:** portrait `large-phone` 0.91 / `small-phone` 0.87 only; desktop/laptop/tablet at 1.00. Wired via Responsive → `--kadim-hero-frame-scale` → Hero `drawCoverImage`. Report: `docs/HERO_FRAMING_026e.md`. → **Matrix frozen by 027.**

026d: **Touch Input Routing** — Manual tablet / device-emulation is source of truth; 026c incomplete for mid-Hero. Debug HUD/scrub worked; center Hero did not; post-finish still felt locked. RCA: `.scene-card` (`z-index: 50`, JS `pointer-events: auto` when visible) stole hits from `#story-canvas`; canvas `touch-action: none` blocked pan→scroll; lab canvas pointer-capture on touch competed with scroll. Fix: `touch-action: pan-y` on canvas/stage; scene cards always `pointer-events: none` (CSS + `applyPose`); lab scrub mouse-only. 026c post-finish touch kept. No SM / Manifest / Responsive / Timing / sequencing changes. Report: `docs/TOUCH_ROUTING_026d.md`. Why QA missed: static string asserts ≠ hit-testing.

026c: **UX Lifecycle Restoration** — Two FirstPass UX regressions (not Responsive). **(1) Observation Time** must start only after transition video ended AND gallery ready AND camouflage fade done — was starting on under-overlay `reveal` (~3s Soft Exit while logo still playing). Fix: `enableScrollLock({ deferObservation })` on first reveal; `beginFirstExperienceObservation()` after `hideOverlay()`. **(2) Tablet touch** post-finish handoff — wheel-only pin left touch stalled at last frame (scroll gate clamp). Fix: shared `accumulatePostFinishDown`, `touchstart`/`touchmove` post-finish listeners, FINISHED overscroll → handoff intent; lab canvas drag continues into handoff. Timings / Manifest / SM / Story unchanged (`GALLERY_MANDATORY_LOCK_MS` still 3000). → **Amended by 026d (mid-Hero hit-testing / touch-action).**

## 2026-07-24

026b: **Fullscreen Experience Root stacking** — Geometry RCA (`docs/GEOMETRY_ROOT_CAUSE.md`): `isolation: isolate` on `#kadim-experience-root` traps FS `z-index` so World 2 paints above the gallery. **Least-invasive fix:** keep `isolation`; while `body.kadim-gallery-ready:not(.kadim-gallery-released)` set Experience Root `z-index: 50` (> World 2 `1`, < Soft Exit rails on `body` at 119–120). No DOM reparent, no isolation removal, no timing/SM/Hero/PlayCanvas/Responsive-morph changes. Isolation removal deferred unless this regresses.

026a: **Responsive Morph Quarantine** — Soft Morph / FLIP / fullscreen gallery geometry restored to v7.1 ownership (`kadim.gallery.transition.css` + gallery controller). Responsive Phase A kept (root, tokens, breakpoints, safe-area, typography) but **must not** override ready/entering/exiting/exit-armed wrapper sizes, must not sync on `visualViewport.scroll`, and must not resize iframe while morph is active (`morphQuarantine` / `isMorphActive`). Report: `docs/RESPONSIVE_REGRESSION_REPORT.md`. No Manifest / SM / timing / threshold / shell changes.

026: **Responsive Experience Engine – Phase A** — Implement Experience-Root–owned responsive layout under approved Host Boundary (Option B). New `css/kadim.responsive.css` + `js/modules/kadim.responsive.js`: viewport tokens, safe-area, typography scale, overlay/rail/gallery/FS sizing, breakpoint + orientation profiles, resize sync, PlayCanvas iframe layout signal. Lab wraps World 1 in `#kadim-experience-root`; World 2 stub outside. Constants: fine breakpoints + `VIEWPORT_CHANGE`; **Timing / state machine / Manifest / Soft Exit / Observation / scroll thresholds / gallery-shell / PlayCanvas lifecycle unchanged.** Report: `docs/RESPONSIVE_REPORT_v72.md`. Gate: hero-reverse + lab-qa-v702 + lab-responsive-v72. → **Amended by 026a (morph quarantine).**

025b: **Host Boundary Contract** — Formalizes approved Option B as `docs/HOST_BOUNDARY_CONTRACT.md`. Worlds 1/2, sealed root ownership, Elementor = mount only, allowed communication, forbidden coupling, mount strategy, future compatibility. **No implementation / no Responsive code.** Numbering note: **025a** already reserved for cross-machine handoff; contract uses **025b**. Next: v7.2 Phase A — Responsive Experience Planning under this contract.

025 (amended): **APPROVED** — Option B **Hardened Same-Document Host Boundary** is the official host architecture for Kadim Experience Engine. All Responsive (v7.2) and WordPress (v8) work must follow this model. Full-engine iframe (D) and full Shadow DOM (C) remain rejected as primary. PlayCanvas stays nested iframe. Contract: Decision **025b** / `HOST_BOUNDARY_CONTRACT.md`. Original review: `EMBEDDED_ARCHITECTURE_REVIEW_v72.md`.

## 2026-07-23

025a: Cross-machine handoff — `docs/HANDOFF_CONTINUE.md` created so work can resume on another PC without Cursor chat history. Points to Status, Manifest, Decision 025 embed review, and next gate (Option B accept/reject → v7.2). *(Gate closed 2026-07-24 by 025 approved + 025b.)*

025: Embedded Architecture Review (v7.2 planning) — `docs/EMBEDDED_ARCHITECTURE_REVIEW_v72.md`. Two worlds: Experience Engine vs normal WP/Elementor/Astra. **Advisory recommendation: Hardened Same-Document Host Boundary (Option B)** — sealed `#kadim-experience-root`, Elementor = mount only, PlayCanvas stays iframe, unified scroll Soft Exit → WP preserved. Full-engine iframe (D) and full Shadow DOM (C) rejected as primary (break sticky/Manifest continuity). **No implementation.** Responsive (v7.2) waits for human accept/reject of B. → **Superseded status: APPROVED 2026-07-24 (see amended 025 + 025b).**

024c: v7.1 Phase C Cinematic Polish (approved C1+C2+C5+C6+C7). Imperceptible-as-animation / perceptible-as-experience. **C1** overlay fade easing → `cubic-bezier(0.22, 1, 0.36, 1)` @ 1.4s (ms unchanged). **C2** camouflage spinner removed; opacity-only breath on logo/text. **C5** gallery opacity/visibility uses morph bezier @ 0.75s. **C6/C7** Observation + Soft Exit soft-enter: 6px rise + fade @ 280ms, `cubic-bezier(0.33, 0, 0.2, 1)` — no bounce/scale/spring. Fade-out blur aligned to 24px. Timing constants / lifecycle / thresholds untouched. Review: `docs/CINEMATIC_REVIEW_v71.md`.

024b: v7.1 Phase C — Cinematic Review (analysis only). Blueprint: `docs/CINEMATIC_REVIEW_v71.md`. First/Return journey rated; soft morph is reference-quality; priority polish = overlay fade easing (same 1.4s), anti-spinner under camouflage, shared morph bezier for opacity, Observation/Soft Exit micro-enters. **No code.** Timing/lifecycle/thresholds frozen. Next: human approve C1–C7 subset → Cinematic Polish.

024a: v7.1 Phase B Experience Clarity — Perception-only polish under Manifest. (1) Observation Time cue during First Experience 3s window (no spinner/countdown/progress; lock ms unchanged). (2) Soft Exit rail copy: strip primary, Esc secondary. (3) Return Experience CSS hover glow + “Tam ekran” ::after chip (no buttons). (4) Lab copy aligned (no auto-FS / reverse / loading promises). Shell microcopy deferred (gallery-shell Freeze). No threshold/timing/lifecycle/reverse/scroll changes. Plan: `docs/UX_PLAN_v71.md`. Gate: lab suites green.

024: UX Manifest Integration (v7.1 Phase A) — `docs/09_UX_MANIFESTO.md` is the highest-level UX contract: **First Experience** / **Return Experience**. Core principles + prohibitions (First not shortened; Return not forced into First; reverse only by product decision; tech must not break UX). Scenario (`07`) is the mechanical implementation; on UX intent conflict Manifest wins. Docs aligned (Index, Vision, Philosophy, Scenario, State Machine, Status, Roadmap). **No source/lifecycle/architecture changes.** Next: v7.1 Phase B beautify under Manifest.

023b: Cleanup Wave 1 (SAFE) — Removed unused aliases (`enableStackedMode`, `isStackedMode`, `slideOutForGallery`), unused `SCROLL_LOCK_AUTO_RELEASE_MS`, and empty directory `index.html` stubs. No FirstPass/Stacked/reverse/scroll-bridge/CSS changes. Regression: hero-reverse 30/30, lab-qa-v702 69/69, lab-smoke 9/9. Report: `docs/CLEANUP_REPORT_v703.md`. Next: **v7.1 UX** (VERIFY bucket deferred).

023: Release train locked — `v7.0.2 QA → v7.0.3 Cleanup → v7.1 UX → v7.2 Responsive → v7.3 Performance → v8 WordPress → v9 Release`. WordPress staging deferred to **v8** (not immediate next). Next sprint = **v7.0.3 Cleanup** (Plan Faz 5 budama; Architecture Freeze). Master: `docs/05_PROJECT_STATUS.md`, `docs/06_COMPLETION_ROADMAP.md`.

023a: Cleanup analysis only — `docs/CLEANUP_REPORT_v703.md`. No production source changes. SAFE wave = aliases + unused `SCROLL_LOCK_AUTO_RELEASE_MS` + empty stubs. FirstPass reverse / `enterInlineFromHeroReentry` / stacked `!important` CSS = VERIFY/KEEP (still live before soft exit). Implementation awaits Wave 1 approval.

022: Lab QA v7.0.2 — No architecture change. Tests 10–12 + Scenario v7 contracts verified via `test/hero-reverse.spec.js`, `test/lab-qa-v702.spec.js`, and Chrome headless smoke on `test/engine-test.html`. Live evidence: FirstPass→STACKED, sticky hero, `#scroll-track` height 0, Esc FS→inline. No product-code regressions. Report: `docs/QA_REPORT_v702.md`. *(Next superseded by Decision 023: Cleanup before WordPress.)*

## 2026-07-19

021: Lifecycle split (Decision C) — Dual `_stackedMode` removed. `KadimPhase` (`js/core/kadim.phase.js`) is single source of truth: `FIRST_PASS` → `STACKED` via `enterStacked()` after gallery soft center exit. FirstPass dispose tears pin/reverse/handoff/camouflage listeners; Stacked arms sticky scroll only. Shared kernel (frames, render, gallery morph, PlayCanvas, shell) stays. Lab fixed/sticky conflict fixed (`body:not(.kadim-stacked-mode)`). Master: `docs/07_EXPERIENCE_SCENARIO.md` v7. Plan: `plans/plan.md`.

021a: Stacked gallery→hero handoff — Black gap was FirstPass-only `#scroll-track` (lab `height: 700vh`) still active after sticky arm. Neutralize in `body.kadim-stacked-mode` with `height: 0` — no progress/lifecycle changes.

## 2026-07-22

020f: Stacked mode (v6.5) — After first gallery soft-exit, enable sticky native scroll stack. Hero scrub 0↔1 in track; past last frame gallery enters from below. Up from gallery = natural sticky reverse scrub. Disable overlay reverse / inline handoff while stacked. Soft FS morph retained. First-pass camouflage+FS unchanged. *(Superseded for architecture by 021; UX intent retained.)*

020e: Soft gallery FS morph — Esc/rail/click exit shrinks fullscreen → centered 16:9 card (`kadim-gallery-exiting` + slot spacer prevents black layout collapse). Click-to-browse expands with FLIP. Document slot reserved while fixed. VIEWPORT_TRANSITION_MS 750.

020d: Instant post-first-pass handoffs (v6.3). Keep first-load camouflage→FS. After boot: Hero→Gallery skips camouflage hide (no black); instant scrollTo gallery; Gallery→Hero paints last frame then covers without `gallery-hidden` opacity void; FS exit instant. Tests extended in `test/hero-reverse.spec.js`.

020c: Hero reverse scrub v6.2 — Fix black-screen / frame-skip on gallery→hero. Inline up near hero always `preventDefault` (threshold 160) so page cannot enter dead camouflaged hero track. Reverse uses pinned scroll + wheel-clamped timeline (`REVERSE_SCRUB_MAX_STEP: 0.025`); no progress→scrollY mapping. Tests: `test/hero-reverse.spec.js`.

020b: Gallery UX v6.1 — Auto-fullscreen only on first page load. After first pass, Hero→Gallery re-entry lands **inline** (`enterInlineFromHeroReentry`); fullscreen only via gallery click. Replaces `enterFullscreenSmooth("hero-*-reentry")` paths in hero/transition modules.

020: Gallery UX v6 — Click-to-Enter Fullscreen. First enter: mandatory lock **3s** (`GALLERY_MANDATORY_LOCK_MS: 3000`), then soft-exit (rail/Esc/intent). After leave: scroll never auto-fullscreen; browse FS only on gallery wrapper click. Inline upward near hero → Hero reverse without FS. Master: `docs/07_EXPERIENCE_SCENARIO.md` v6. Supersedes Decision 019 exit-timing / auto re-enter.

019: Gallery Exit UX v5 - *(Superseded by 020 for lock timing + click-to-browse; audio/iframe clickability still applies.)* Remove mandatory 10s gallery lock; soft-exit available immediately. Inline iframe must not capture wheel. Embedded PlayCanvas audio: fullscreen keeps iframe clickable; SesYonetici must not steal parent clicks.

## 2026-07-19

018c: Experience Scenario v4 - Hero viewport is FIXED during the story (not sticky). Progress maps only to the hero scroll-track so WP/gallery below cannot appear mid-story (~frame 296 leak). Background PlayCanvas preload starts at progress **0.70**. Last frame pins; camouflage (blur+logo+center instructions) opens on post-finish down-scroll; fade when video∧ready. Master: `docs/07_EXPERIENCE_SCENARIO.md`.

018b: Experience Scenario v3 - Last frame PIN until post-finish down-scroll. *(Superseded by 018c for fixed viewport + 0.70 preload.)*

018: Experience Scenario v2 (Master). *(Superseded by v3/v4.)*


## 2026-07-14

015: Final Handoff Protocol - Hero does not emit `kadim:hero:finished` immediately at `progress >= 1`; it first confirms the last frame is loaded, drawn, and held for one RAF. During this gate the body receives `kadim-hero-finalizing` so Astra/WordPress header motion cannot move the Hero viewport.

016: Overlay-First Gallery Reveal - Transition keeps the black overlay visible while Gallery prepares fullscreen underneath, then fades the overlay. (Superseded timing detail: iframe preload now begins at near-end per Decision 018; fade still waits for ready.)

017: First Entry vs Re-entry - Gallery tracks whether the iframe has booted once. The first pass uses black/video transition; later returns from Hero reverse use direct fullscreen Gallery re-entry without replaying the black transition.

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
012: Gallery Sequence + Scroll Lock — Transition idle’da gizli. Scroll lock galeride; wheel-intent ile soft exit (`kadim:gallery:left`). *(iframe zamanlaması Decision 018 ile near-end preload’a taşındı.)*
013: Transition ↔ Gallery bridge — `hero:finished` Transition’ı başlatır (first pass). Gallery iframe preload near-end’de; `transition:ended` overlay fade gate’idir, iframe tetikleyicisi değildir.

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
012: Gallery Sequence + Scroll Lock — Transition stays hidden until first-pass start. Scroll lock in gallery; soft exit via wheel-intent (`kadim:gallery:left`). *(iframe timing moved to near-end preload per Decision 018.)*
013: Transition ↔ Gallery bridge — `hero:finished` starts Transition (first pass only). Gallery iframe preloads at near-end; `transition:ended` is the overlay fade gate, not the iframe load trigger.
