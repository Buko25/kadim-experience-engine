# GEOMETRY ROOT CAUSE — Fullscreen / Stacking

**Date:** 2026-07-24  
**Status:** Analysis only — **no fix applied**  
**Related:** Decision **026** (Experience Root wrap) · **026a** (morph quarantine — orthogonal)  
**Baseline:** v7.1 (`8ffd1df`) — gallery mount was **not** inside an isolated Experience Root

---

## 1. Symptom (refined)

Return Experience → gallery click → Soft Morph → fullscreen:

- Morph **starts** correctly (FLIP runs).  
- Fullscreen **state** is entered (`kadim-gallery-ready`, `viewportMode = fullscreen`).  
- Visually the gallery sits **behind** following page content (lab: `#wp-content-stub` / World 2).  
- Gallery can appear to **drift upward** without intentional user scroll.  
- Dragging the scrollbar **up** moves page content down and the gallery becomes visible again.

This is **not** primarily a responsive sizing / Soft Morph math bug.  
**026a** stops Responsive from rewriting FLIP geometry; it does **not** restore viewport-level painting.

---

## 2. Answers (direct)

| # | Question | Answer |
|---|----------|--------|
| **1** | Which element is moving / being covered? | `#kadimGaleriWrapper` (fullscreen gallery). World 2 (`#wp-content-stub` / WP flow **after** the experience) paints **over** it. |
| **2** | Which element should remain fixed to the viewport? | `#kadimGaleriWrapper` in `body.kadim-gallery-ready` — `position: fixed; inset: 0; z-index: 100` (v7.1 contract in `kadim.gallery.transition.css`). Exit rail / observe cue likewise. |
| **3** | Which ancestor creates the wrong context? | **`#kadim-experience-root`** (Phase A Host Boundary wrap). Gallery shell lives **inside** this root; World 2 is a **following sibling outside** it. |
| **4** | Which CSS property causes this? | **`isolation: isolate`** on `#kadim-experience-root` / `.kadim-experience-root` (`kadim.responsive.css`). It creates a **stacking context** that **traps** the gallery’s `z-index: 100`. |
| **5** | Minimal fix? | Stop trapping fullscreen layers in the root stacking context — see §6. |

---

## 3. DOM / paint model

### v7.1 (worked)

```text
body
  .kadim-scroll-track / #hero-stage
  #kadim-gallery-mount
    #kadimGaleriWrapper   ← position:fixed; z-index:100  (viewport stacking)
  #wp-content-stub        ← z-index:1
```

Fixed gallery competed in the **top-level** stacking tree → `100 > 1` → covered the page.

### v7.2 Phase A (broken)

```text
body
  #kadim-experience-root     ← isolation: isolate  → NEW STACKING CONTEXT (z-index: auto ≈ 0)
    .kadim-scroll-track …
    #kadim-gallery-mount     ← stacked-mode z-index:1 (local to root)
      #kadimGaleriWrapper    ← fixed; z-index:100  **but only inside root’s context**
  #wp-content-stub           ← position:relative; z-index:1  (sibling of root)
```

Paint order among body children:

1. `#kadim-experience-root` stacking context (auto / 0) — **includes** the “fullscreen” gallery  
2. `#wp-content-stub` stacking context (**z-index: 1**) — **wins**

Result: gallery is still `position: fixed` to the **viewport geometrically**, but is **composited under** World 2. Scrolling the page moves the covering content; the gallery “reappears.” Feels like the FS layer is “attached to the page.”

Lab reinforces World 2:

```css
#wp-content-stub.kadim-lab-content { position: relative; z-index: 1; }
body.kadim-stacked-mode #wp-content-stub { z-index: 1; }
```

---

## 4. Why this matches the observation

| Observation | Mechanism |
|-------------|-----------|
| Morph starts OK | FLIP + classes unchanged; geometry path can still run |
| FS “entered” but behind page | State/CSS fixed OK; **paint order** wrong |
| WP after gallery visible on top | Sibling stub `z-index: 1` > isolated root `auto` |
| Scrollbar up → gallery visible | Covering World 2 moves away; fixed gallery was underneath |
| “Moves up” without user scroll | Follow-window / lock / spacer scroll adjustments + covered FS → perceived drift (secondary) |

### Containing block note

`isolation: isolate` creates a **stacking context**, not (by itself) a `position: fixed` **containing block** (unlike `transform` / `filter` / `contain: paint`).  

So the primary failure mode is **stacking / paint order**, not “fixed became absolute to root.”  
DevTools check: computed `position: fixed` on wrapper; “containing block” should still be viewport — yet element is obscured by later siblings.

`contain: style` on the root does **not** create a fixed CB and is secondary here.

Hero `perspective` / scene `transform`s are **inside** `#hero-stage`, not ancestors of the gallery wrapper — not the cause.

---

## 5. Why First Pass often looked fine

During First Experience, World 2 / mount peek is forced off:

```css
body.kadim-hero-active #wp-content-stub,
body.kadim-gallery-transition #wp-content-stub { visibility: hidden; }
```

Covering sibling is invisible → trapped gallery still looks fullscreen.  
**Return Experience** leaves World 2 visible → bug appears.

---

## 6. Minimal fix (proposal only)

**Goal:** Fullscreen layers paint above World 2 without abandoning Host Boundary.

### Recommended (smallest)

**A. Remove `isolation: isolate` from `#kadim-experience-root`.**

- Keeps sealed root mount + tokens.  
- Lets `#kadimGaleriWrapper { z-index: 100 }` compete again at the viewport/root stacking level against World 2 `z-index: 1`.  
- Optionally keep `contain: style` (no stacking trap).

### Acceptable alternative / belt-and-suspenders

**B. While fullscreen is active, raise the Experience Root above World 2:**

```css
body.kadim-gallery-ready:not(.kadim-gallery-released) #kadim-experience-root {
  position: relative;
  z-index: 50; /* > World 2 (1); < body Soft Exit rails (119–120) */
}
```

Works even if isolation is kept; root’s whole context (incl. FS gallery) paints above stub.

### Heavier (not minimal)

**C. Portal:** reparent `#kadimGaleriWrapper` (and rails) to `document.body` on FS enter — correct but touches gallery controller / Architecture surface area; avoid for first fix.

### Do not

- Change Soft Morph timings, FLIP math, state machine, Manifest.  
- “Fix” by only raising iframe z-index inside the trapped context (still under World 2).  
- Blame Responsive px sync as the main cause of **this** symptom (026a is separate).

---

## 7. Files involved

| File | Relevance |
|------|-----------|
| `css/kadim.responsive.css` | `isolation: isolate` on Experience Root (**causal**) |
| `test/engine-test.html` | Wraps gallery mount **inside** root; World 2 outside (**structural**) |
| `css/kadim.gallery.transition.css` | FS contract `fixed` + `z-index: 100` (correct; trapped) |
| `js/controllers/kadim.gallery.controller.js` | Enter FS / FLIP (not the paint bug) |
| Lab / stacked rules | `#wp-content-stub { z-index: 1 }` (exposes trap) |

---

## 8. Relation to 026a

| Decision | Problem | Status |
|----------|---------|--------|
| **026a** Morph Quarantine | Responsive rewrote FLIP/FS **sizes** mid-morph | Fixed in code; validates separately |
| **This report** | Experience Root **stacking** hides FS under World 2 | **Open** — geometry/paint |

Both can co-exist; this investigation supersedes “responsive sizing” as the explanation for **behind-page / scrollbar reveal**.

---

## 9. Manual confirm (before coding)

On Return FS, DevTools:

1. `#kadimGaleriWrapper` → `position: fixed`, `z-index: 100`.  
2. `#kadim-experience-root` → `isolation: isolate` present.  
3. Stacking: root context vs `#wp-content-stub` — stub wins.  
4. Temporarily disable `isolation` in Styles → gallery should cover page again (confirms RCA).

---

## 10. Summary

Fullscreen gallery is still `position: fixed`, but Phase A placed it under `#kadim-experience-root { isolation: isolate }`, so its `z-index` no longer beats World 2. The layer is **paint-trapped** in the experience stacking context; page content after the gallery covers it.  

**Minimal fix:** remove root `isolation` and/or elevate the root above World 2 while `kadim-gallery-ready` (not released).

---

## 11. Fix applied — Decision 026b (least invasive)

**Chosen:** Option **B** — elevate Experience Root during fullscreen; **keep `isolation: isolate`.**

```css
body.kadim-gallery-ready:not(.kadim-gallery-released) #kadim-experience-root {
  z-index: 50;
}
```

| Constraint | How met |
|------------|---------|
| Host Boundary intact | Root wrap unchanged |
| `isolation` kept | Still on root |
| Above World 2 | Root `50` > stub `1` |
| Soft Exit rails usable | Rails on `document.body` at 119–120 > root `50` |
| No timing / SM / Hero / PlayCanvas / Responsive morph changes | CSS only |

**Not done:** removing `isolation` (deferred; only if 026b regresses).

**File:** `css/kadim.responsive.css`  
**Decision:** **026b**

*Manual verify: Desktop Return → FS must fully cover WP/lab World 2 like v7.1.*