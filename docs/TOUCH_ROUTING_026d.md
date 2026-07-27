# TOUCH INPUT ROUTING — Decision 026d

**Date:** 2026-07-27  
**Source of truth:** Manual tablet / Chrome device-emulation (not Node QA)  
**Scope:** Touch hit-testing + `touch-action` + lab scrub routing only  
**Forbidden:** State Machine · UX Manifest · Responsive · Timing · Hero sequencing redesign

---

## Reproduced?

**Yes.** Manual behaviour matched the report:

| Surface | Touch drag |
|---------|------------|
| Bottom-left HUD / through HUD | Progressed (hit `#story-canvas` under `pointer-events: none` HUD, or scrub path) |
| Bottom-right DRAG SCRUB LAB | Progressed (real `<input type="range">`) |
| Center Hero image | Mostly dead |
| After last frame | Felt locked (no natural continue) |

---

## Answers

### 1. Why debug panels work but Hero does not?

- **Scrub panel** is a native range control — it owns the touch.
- **HUD** uses `pointer-events: none`, so some edge hits reach `#story-canvas`. Lab then used **pointer capture scrub** on the canvas (works for any pointer type).
- **Center Hero** is covered by `.scene-card` layers (`z-index: 50` above canvas `z-index: 5`). Cards were given `pointer-events: auto` when visible, so they **stole hits** from the canvas. Cards have no scrub handler; progress depends on **document scroll**. Simultaneously `#story-canvas` had `touch-action: none`, which **blocked pan-to-scroll** wherever the canvas was the target.

### 2. Which element intercepts?

Primary: **`.scene-card`** (hit steal).  
Secondary: **`#story-canvas` with `touch-action: none`** (blocks vertical pan → scroll).  
Lab-only aggravator: canvas `pointerdown` + `setPointerCapture` on **touch** competed with pan/scroll and post-finish handoff.

### 3. Is the Hero surface blocking touch?

**Yes** — via `touch-action: none` on the canvas (and missing pan-y on the stage), not via intentional “lock UX”.

### 4. Is `touch-action` correct?

**Was not.** Timeline owner is **page scroll** (same as wheel). Correct value: **`pan-y`** on `#story-canvas` / `#hero-stage`.

### 5. Why no natural scroll after the last frame?

026c added window `touchmove` → `accumulatePostFinishDown`, but mid-Hero touch never reliably reached scroll / canvas. With `overflow: hidden` while pinned, pan must become handoff intent; if the gesture never arrives (hit steal / capture / `touch-action: none`), the pin feels permanent. Routing fix lets touch reach the same post-finish path as wheel.

---

## Minimum fix (026d)

| File | Change |
|------|--------|
| `css/kadim.engine.css` | `#story-canvas` + `#hero-stage` → `touch-action: pan-y`; `.scene-card` → `pointer-events: none` |
| `css/kadim.hero.scenes.css` | Same canvas / scene-card rules |
| `js/modules/kadim.hero.js` | `applyPose`: always `pointerEvents = "none"` (no opacity→auto) |
| `test/engine-test.html` | Lab `pan-y`; canvas scrub **mouse-only** so touch uses scroll like wheel |

026c post-finish touch listeners **kept**.

---

## Why Node QA missed this

Suites assert **string contracts** (listener names, constants, class names). They do **not**:

- hit-test z-index / `pointer-events`
- emulate Chrome touch + `touch-action`
- compare tablet drag on center vs HUD vs scrub

026c could PASS while center Hero remained dead. Manual tablet remains the gate for touch routing.

---

## Validation

1. Chrome device mode (tablet) → drag on **center** of Hero → frames advance via scroll (parity with wheel).  
2. Last frame → continue down → handoff / transition (same threshold as wheel).  
3. Node: `hero-reverse` · `lab-qa-v702` · `lab-responsive-v72`.
