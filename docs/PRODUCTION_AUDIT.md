# PRODUCTION AUDIT — Kadim Experience Engine v7.3 RC1

**Date:** 2026-07-27  
**Scope:** Memory · listeners · RAF · resize · scroll · fullscreen · assets · console · errors · performance  
**Constraint:** Audit only — no behaviour redesign (Feature Freeze)

---

## Summary

| Area | Verdict | Notes |
|------|---------|-------|
| Memory / destroy | **Pass with notes** | Hero/Gallery/Core destroy paths exist; WP rarely calls destroy on navigation |
| Event listeners | **Pass with notes** | Pairing present; EventBus `off` + registry |
| RAF | **Pass** | Render + spatial cancelled on destroy / finish |
| Resize | **Pass** | Debounced Hero 200ms; Responsive 120ms; morph quarantine |
| ScrollTrigger | **N/A** | Not used (no GSAP ScrollTrigger) |
| Fullscreen / Soft Morph | **Pass** | FLIP quarantine (026a); iframe blanked on gallery destroy |
| Asset loading | **Pass with notes** | Sliding window preload; abort on destroy |
| Console | **Mitigated (v7.3)** | Flags + log-gate; errors/warns remain |
| Error handling | **Pass with notes** | Missing canvas/deps → error; iframe load/error handled |
| Performance | **Acceptable for RC** | 407 WebP frames; monitor on mid-tier Android |

---

## 1. Memory cleanup

### Present
- `KadimHero.destroy` / `resetLifecycleState`: clears frameSlots, canvas/context, spatial, reverse/post-finish arms, scroll gate, stacked scroll.
- `KadimGalleryController.destroy`: clears timers, bridges, body classes, iframe `src → about:blank`, spacer.
- `KadimEngine.destroy`: iterates registered modules.
- GSAP: `killTweensOf` on scene orbs/cards when tearing down artifact loops.

### Risks / follow-ups (non-blocking for RC1)
- Long SPA host sessions without `destroy` leave Image decode memory until tab close — document WP page-leave guidance.
- Frame slot images are GC’d when slots cleared; no explicit `img.src = ''` (optional harden later).
- PlayCanvas iframe memory owned by nested app — blanking iframe on destroy is the host contract.

---

## 2. Event listener cleanup

### Present
- Hero: unbind resize/orientation/pointer; remove wheel/touch/scroll handlers for reverse, post-finish, scroll gate, stacked.
- Gallery: remove wheel/touch/keydown bridges, exit hotkeys, rail wheel, follow window, inline click.
- Responsive: resize / orientationchange / `visualViewport.resize` (no scroll — 026a).
- `KadimEvents.off` + internal registry forget handlers.

### Risks
- Lab inline listeners in `engine-test.html` are page-lifetime only (acceptable).
- `SesYonetici` iframe pointer handler — verify remove on destroy if audio module destroyed mid-session.

---

## 3. RAF cleanup

| Loop | Arm | Disarm |
|------|-----|--------|
| Hero render | `requestRender` → rAF | `cancelRenderLifecycle` / destroy |
| Spatial | spatial rAF | `stopSpatialLoop` on finish/destroy |
| Final-frame gate | rAF | `clearFinalFrameGate` |

**Verdict:** Adequate for RC1.

---

## 4. Resize cleanup

- Hero: debounced `_resizeHandler` (200ms); FINISHED = one-shot redraw.
- Responsive: 120ms debounce; morph quarantine skips geometry sync.
- No unbounded resize listener growth detected.

---

## 5. ScrollTrigger cleanup

**Not applicable.** Engine does not use GSAP ScrollTrigger. Scroll ownership is native `window` scroll/wheel/touch + gallery bridges.

GSAP usage limited to optional decorative orb/card loops; killed on teardown.

---

## 6. Fullscreen cleanup

- Soft Morph / FS classes cleared on gallery destroy / soft exit.
- Experience Root z-index elevate (026b) tied to `kadim-gallery-ready:not(.kadim-gallery-released)`.
- Morph quarantine prevents Responsive fighting FLIP mid-transition.
- Soft Exit rails remain on `body` — intentional UX, not a leak.

---

## 7. Asset loading

- Hero: windowed preload around playhead; generation counter aborts stale loads.
- Near-end gallery preload gated by progress threshold.
- Gallery config JSON + iframe URL from `gallery.config.json` (no hard-coded production URLs in engine).
- **Risk:** Host must ensure CDN/cache headers for ~407 WebP; first-visit cost on cellular.

---

## 8. Console warnings / verbose logs

### Before v7.3
- `[KADIM][EMIT]` on every event + ~150 module `console.log`s.

### After v7.3
- `KadimFlags` defaults: quiet production.
- `kadim.log-gate.js` filters `[KADIM]*` logs by flag.
- Lab enables full logging via `engine-test.html` pre-flag override.
- Staging: `define('KADIM_DEBUG', true)` → STATUS + VERBOSE (EMIT still off by default in PHP inline).

`console.error` / `console.warn` never gated (`LOG_ERRORS`).

---

## 9. Error handling

| Case | Behaviour |
|------|-----------|
| Missing `#story-canvas` | `console.error`, init abort |
| Missing deps / double init | `console.warn` |
| Iframe load failure | gallery error path + listener cleanup |
| Autoplay / audio blocked | SesYonetici handles gate |
| Morph during resize | quarantine — no throw |

**Gap (non-blocking):** No global `window.onerror` reporter — optional host Sentry later.

---

## 10. Performance

| Item | Assessment |
|------|------------|
| Canvas DPR capped at 2 | Good |
| Cover draw + frameScale | Cheap |
| Touch `pan-y` / scroll timeline | Matches wheel |
| Gallery iframe | Heavy; intentional architecture |
| Mid-Hero scroll on low-end Android | Validated manually; watch thermal throttling |

No perf redesign in this sprint (Feature Freeze).

---

## 11. Production cleanup inventory (flags)

| Surface | Production | Lab |
|---------|------------|-----|
| Debug HUD / scrub / lab-hint | Absent / `kadim-flags-no-hud` | ON |
| gallery-test-bed | Not enqueued | Loaded |
| Verbose / STATUS / EMIT logs | OFF | ON |
| `getState()` APIs | Available (silent) | Used by HUD |

Code **not deleted** — reversible via `KadimFlags.enableLabDebug()`.

---

## Audit conclusion

**No release-blocking leaks or missing teardown found for RC1.**  
Follow-ups are documentation/host guidance and optional hardenings — not Feature Freeze violations.
