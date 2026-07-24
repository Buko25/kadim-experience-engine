# RESPONSIVE REGRESSION REPORT — v7.2 Phase A

**Date:** 2026-07-24  
**Status:** Root cause accepted · **Fix applied (Decision 026a)** — awaiting manual desktop verify  
**Baseline (known good):** v7.1 · Decision **024c** / commit `8ffd1df`  
**Suspect train:** Decision **026** Responsive Phase A  
**Fix:** Decision **026a** Responsive Morph Quarantine

---

## 1. Symptom (manual desktop)

**Return Experience** (`STACKED`):

1. User clicks inline gallery (click-to-browse).  
2. Soft fullscreen morph **appears to start**.  
3. Then:
   - Gallery **disappears** (or leaves inconsistent FS box)
   - Scroll position becomes **wrong**
   - Fullscreen / inline state feels **desynced**

This path was stable on v7.1. First Experience may still look fine; the break is centered on **Return → Soft FS re-entry** (`enterFullscreenSmooth`).

---

## 2. Root Cause Analysis

### Primary cause (high confidence)

**Phase A overrides the Soft Morph fullscreen geometry contract that v7.1 FLIP depends on.**

v7.1 fullscreen target (unchanged in `kadim.gallery.transition.css`):

```css
body.kadim-gallery-ready #kadimGaleriWrapper {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  /* + transition on width/height/top/left/… during morph */
}
```

Return click path (`enterFullscreenSmooth`):

1. FLIP: inline `position:fixed; top/left/width/height` from `getBoundingClientRect()`  
2. Body: remove `kadim-gallery-released`, add `kadim-gallery-entering` + `kadim-gallery-ready`  
3. Double `rAF` → `clearWrapperFlipStyles()` → CSS must own the FS box  
4. ~750ms → remove `entering`, scroll-lock

Phase A **also** applies (later cascade in `kadim.responsive.css`):

```css
body.kadim-gallery-ready #kadimGaleriWrapper {
  width: var(--kadim-app-width, 100vw);
  height: var(--kadim-app-height, 100svh);
}
```

And JS (`kadim.responsive.js`) continuously writes those vars as **pixel** values from `visualViewport` / `innerHeight`:

- `document.documentElement` + `#kadim-experience-root`  
- on `resize`, `orientationchange`, **`visualViewport` resize**, and **`visualViewport` scroll**  
- plus `syncPlayCanvasViewport()` (iframe attribute/style + `contentWindow` `resize` + `postMessage`)

**Why that breaks Return FS specifically:**

| Mechanism | Effect |
|-----------|--------|
| `inset: 0` **and** explicit `width`/`height` px | Over-constrained fixed box; morph target ≠ v7.1 viewport fill |
| Transitions still active under `kadim-gallery-entering` | FLIP → CSS handoff animates to a **different** target than `100vw`/`100vh` |
| Vars can change mid-morph (vv scroll/resize sync) | Width/height target moves during the 750ms window → box collapses / jumps off expectation |
| `syncPlayCanvasViewport` mid-morph | Iframe resize events while wrapper geometry is unstable → blank/disappear **look** |
| Slot spacer + `max-height: calc(var(--kadim-app-height) * 0.96)` | Document height / `scrollSlotToCenter` / follow-window math drifts → **wrong scroll** |

First-pass FS often still “works” because it never does the Return FLIP from a scrolled inline card under Stacked sticky layout. Return path is the stress case.

### Contributing cause (medium)

**`kadim.responsive.js` viewport listeners are too hot for cinematic morph.**

Binding `visualViewport.scroll` → debounced `sync()` means **page scroll** (and some browser chrome motions) rewrite `--kadim-app-*` and poke the PlayCanvas iframe. v7.1 had **no** such global layout driver. Gallery Soft Morph assumes geometry is stable for `VIEWPORT_TRANSITION_MS` (750).

### Structural change (verify; lower confidence as sole cause)

Lab Host Boundary wrap:

```html
#kadim-experience-root
  … hero + gallery mount …
#wp-content-stub   <!-- World 2 outside -->
```

Root CSS: `isolation: isolate` + `contain: style` — by spec these should **not** create a `position: fixed` containing block (unlike `transform` / `filter` / `contain: paint`). Still a DOM delta vs v7.1; DevTools should confirm fixed CB is still the viewport. Unlikely alone to match the symptom if CSS/JS overrides above remain.

### Not the cause

- Observation / Soft Exit **timings** (unchanged)  
- `KadimPhase` / state machine (unchanged)  
- Scroll **thresholds** (unchanged)  
- `gallery-shell.html` DOM (unchanged)  
- PlayCanvas **lifecycle / URL** (unchanged — only parent-driven resize signal is new)

---

## 3. Files involved

| File | Role in regression |
|------|--------------------|
| `css/kadim.responsive.css` | Overrides FS / exit-armed / exiting / spacer / sticky heights with `--kadim-app-*` |
| `js/modules/kadim.responsive.js` | Pixelizes viewport vars; vv scroll/resize; iframe sync |
| `css/kadim.gallery.transition.css` | Still defines Soft Morph FLIP contract (`inset:0` + vw/vh) — **not edited**, but now fights Phase A |
| `js/controllers/kadim.gallery.controller.js` | `enterFullscreenSmooth` / `clearWrapperFlipStyles` — **not edited**; victim of CSS/JS collision |
| `test/engine-test.html` | Experience Root wrap (structural) |
| `js/test/gallery-test-bed.js` | Mount prefers root (lab only) |
| `js/core/kadim.constants.js` | Breakpoints / `VIEWPORT_CHANGE` — not morph geometry |
| `kadim-engine-loader.php` | Enqueues responsive sheet **after** gallery CSS → overrides win |

---

## 4. Runtime sequence (Return click)

```text
STACKED · inline gallery (released + click-to-browse)
        ↓ click
enterFullscreenSmooth
        ↓
FLIP inline rect (fixed @ card)
        ↓
body: -released +entering +ready
        ↓
[Phase A] ready { width/height: var(--kadim-app-*) } overrides 100vw/100vh
        ↓
rAF×2 clearWrapperFlipStyles → CSS owns box under transition
        ↓
[Phase A] optional sync() from vv scroll/resize mid-750ms
        → vars change + iframe resize
        ↓
Visual: morph starts → box/iframe inconsistent → “disappears”
        + spacer/scroll math drifts → wrong scroll
        ↓
timer 750ms: -entering, enableScrollLock → state flag fullscreen
        but layout already broken
```

---

## 5. Why v7.1 did not show this

- No `--kadim-app-*` pixel pipeline  
- No responsive overrides on `kadim-gallery-ready` geometry  
- No `visualViewport` scroll → layout sync  
- No parent `syncPlayCanvasViewport` during morph  
- Soft Morph end state was always **viewport units + inset: 0**

---

## 6. Minimal safe fix (proposal only — do not implement yet)

Goal: **restore exact v7.1 Soft Morph / FS behavior**, keep Experience Root + non-morph responsive (type, safe-area, phone bands).

1. **CSS quarantine (primary)**  
   Remove or gate responsive rules that set `width`/`height`/`max-height` on:
   - `body.kadim-gallery-ready …`
   - `body.kadim-gallery-ready.kadim-gallery-exiting …`
   - `body.kadim-gallery-exit-armed.kadim-gallery-ready …`
   - sticky/hero FS surfaces that use `!important` with `--kadim-app-height`  
   Leave those to `kadim.gallery.transition.css` (vw/vh/svh as in v7.1).

2. **JS quarantine (primary)**  
   - Do **not** bind `visualViewport.scroll` for layout sync (keep `resize` / `orientationchange` only, preferably coarse).  
   - Do **not** call `syncPlayCanvasViewport` unless wrapper box actually changed; never during gallery morph (optional: skip while `body.kadim-gallery-entering|exiting` or expose a pause flag later).  
   - Prefer leaving `--kadim-app-*` as `100dvh`/`100vw` on desktop instead of continuous px writes (px sync only if a proven mobile need remains).

3. **Keep** Experience Root mount, breakpoint **tokens** for typography / safe-area / inline card padding — outside morph selectors.

4. **Do not** change gallery controller timings, FLIP logic, or phase machine in the first fix pass.

---

## 7. Risk assessment

| Fix approach | Restores v7.1 FS? | Keeps Responsive architecture? | Risk |
|--------------|-------------------|--------------------------------|------|
| Quarantine morph selectors + cool vv sync | **High** | Yes (root + token model stays) | Low — targeted rollback of collision only |
| Delete entire Phase A | High | No | Unnecessary loss of Host Boundary lab wrap / tokens |
| Patch only gallery controller | Uncertain | Partial | Medium — fights CSS vars forever; wrong layer |
| Add more JS compensation | Low/med | Yes but fragile | High — more race surface |

**Recommended direction:** quarantine (1)+(2). Smallest diff that reasserts: *Responsive must never own fullscreen Soft Morph geometry.*

---

## 8. Manual confirm checklist (post-fix)

In DevTools on Return click:

1. Computed `#kadimGaleriWrapper` after clearFlip: `width`/`height` should be **`100vw` / `100vh`** (from gallery.transition), not `--kadim-app-*` px.  
2. Fixed containing block = viewport.  
3. During 750ms: console may show `Responsive morph quarantine ON` — vars/iframe must **not** update.  
4. After morph: `quarantine OFF` + idle sync OK.

---

## 9. Fix applied — Decision 026a

### What changed

| File | Change |
|------|--------|
| `css/kadim.responsive.css` | Removed ready / exiting / exit-armed / sticky-FS size overrides. Kept tokens, safe-area rails/overlay pad, inline `max-width`, breakpoints/type. |
| `js/modules/kadim.responsive.js` | `morphQuarantine` + `isMorphActive`; skip sync/iframe during morph; drop `visualViewport.scroll`; MutationObserver + gallery events to arm/release. |
| `test/lab-responsive-v72.spec.js` | Asserts 026a quarantine contracts. |
| `docs/04_DECISION_LOG.md` | Decision **026a**. |

### Why this restores v7.1

Soft Morph again uses only `kadim.gallery.transition.css` geometry (`inset:0` + `100vw`/`100vh`) and gallery FLIP. Responsive cannot rewrite sizes or poke the iframe while `entering`/`exiting`/`_viewportTransitioning` is active.

### Why Responsive remains intact

Experience Root, Host Boundary, breakpoint profiles, safe-area chrome, typography clamps, and idle `--kadim-app-*` sync remain. Only morph/FS ownership was quarantined.

### Untouched (forbidden list)

Manifest, state machine, story, Observation/Soft Exit/Hero timings, PlayCanvas lifecycle, scroll thresholds, gallery-shell, Architecture Freeze internals.

---

## 10. Summary

**RCA:** Phase A owned FS morph geometry via CSS vars + hot viewport/iframe sync.  
**Fix 026a:** Morph owns geometry until complete; Responsive is passive during that window, then resumes.  
**Next:** Manual desktop Return click → Soft Morph → FS → Soft Exit parity with v7.1.