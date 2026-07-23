# UX PLAN — v7.1

**Authority:** `09_UX_MANIFESTO.md` (Decision 024)  
**Code baseline:** v7.0.3 · `ea85862`  
**Goal:** Clarify the running First / Return experiences without changing behavior.

---

## Phase A — Manifest Integration ✅
Docs only. Decision **024**.

## Phase B — Experience Clarity ✅ (this sprint)

| # | Theme | Change | Behavior |
|---|--------|--------|----------|
| 1 | Observation Time | Cue strip during First Experience 3s window: “Galeri hazır — First Experience” · no spinner / countdown / progress | Lock **3000ms** unchanged |
| 2 | Soft Exit affordance | Exit rail copy: primary = strip (scroll/click); Esc = secondary | Thresholds / Esc binding unchanged |
| 3 | Return affordance | Stacked + released: hover glow + “Tam ekran” chip (CSS `::after`, not a button) | Click-to-FS logic unchanged |
| 4 | Copy alignment | Lab hints + stub text → Manifest terms; STATUS logs renamed Observation Time | No reverse / auto-FS promises |

**Deferred (Architecture Freeze):** `css/gallery-shell.html` transition microcopy (“Hazırlanıyor…”) — shell immutable; revisit only with explicit shell Decision.

**Out of scope (unchanged):** lifecycle, reverse path, thresholds, timings, sticky, scroll math, PlayCanvas, WP.

---

## Phase C (cinematic)
1. **Review** ✅ — `docs/CINEMATIC_REVIEW_v71.md` (Decision 024b)  
2. **Polish** ✅ — approved **C1+C2+C5+C6+C7** (Decision 024c); quiet motion only

---

## Validation gate
```
node test/hero-reverse.spec.js
node test/lab-qa-v702.spec.js
node test/lab-smoke-v702.js
```
Behavior identical to `ea85862`; perception clearer.
