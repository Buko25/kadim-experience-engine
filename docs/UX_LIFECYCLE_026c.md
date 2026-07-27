# UX LIFECYCLE RESTORATION — Decision 026c

**Date:** 2026-07-27  
**Status:** Implemented  
**Scope:** First Experience Observation gating + tablet touch post-finish handoff  
**Not in scope:** Responsive redesign, Manifest, SM, Story, timing constant values

---

## Task 1 — Observation after cinematic ready

### Bug
`revealGalleryWrapperAndActivate` called `enableScrollLock()` on `transition:start` (gallery under camouflage while `Logo_hareketli` plays). Observation 3s started immediately → Soft Exit could arm while the transition video was still playing.

### Intended contract
1. Hero finishes → camouflage  
2. Transition video plays to end  
3. Gallery iframe ready  
4. Overlay fades  
5. **Then** Observation Time (3000 ms)  
6. Soft Exit arms  

### Fix
| Piece | Change |
|-------|--------|
| `kadim.gallery.controller.js` | First reveal: `enableScrollLock({ deferObservation: true })` — scroll lock only |
| | New `beginFirstExperienceObservation()` starts the real 3s Observation |
| `kadim.transition.controller.js` | After `hideOverlay()` → `beginFirstExperienceObservation()` |

`GALLERY_MANDATORY_LOCK_MS` remains **3000**.

---

## Task 2 — Touch scroll handoff at last frame

### Bug
Post-finish pin listened to **wheel only**. Touch / overscroll hit `handleHeroScrollGate` clamp at `maxScroll` while `FINISHED` → dead zone. Mouse wheel still reached handoff.

### Fix
| Piece | Change |
|-------|--------|
| `kadim.hero.js` | `accumulatePostFinishDown()` shared by wheel + touch |
| | `touchstart` / `touchmove` on post-finish pin |
| | FINISHED overscroll in scroll gate → handoff intent |
| `test/engine-test.html` | Canvas drag past last frame continues into handoff |

Threshold unchanged: `POST_FINISH_DOWN_THRESHOLD` (180).

---

## Validation

```text
node test/hero-reverse.spec.js
node test/lab-qa-v702.spec.js
node test/lab-responsive-v72.spec.js
```

Manual: Desktop First Experience · Tablet touch Hero → handoff · Return FS · Soft Exit.

**Follow-up:** Mid-Hero center touch still dead on tablet → Decision **026d** / `docs/TOUCH_ROUTING_026d.md` (hit-test + `pan-y`).

---

## Untouched

UX Manifest, State Machine, Story Engine, Soft Exit ms, Hero timing constants, PlayCanvas lifecycle, Responsive morph quarantine / FS stacking (026a/026b).
