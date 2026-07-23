# CLEANUP REPORT — Sprint v7.0.3 (Analysis Only)

**Date:** 2026-07-23  
**Baseline:** v7.0.2 Lab QA PASS · commit `ff14d46` (+ QA docs)  
**Constraint:** **No source modifications.** Architecture Freeze. Behavior unchanged.  
**Gates still green (assumed unchanged):** `hero-reverse` 30/30 · `lab-qa-v702` 69/69  

---

## 1. Executive Summary

v7.0.1–v7.0.2 lifecycle split (`KadimPhase` FirstPass → Stacked) left behind **aliases, defensive early-returns, dual “first-pass done” flags, console noise, and CSS duplication** from the 020→021 patch era. Most of this is **not safe to delete wholesale**: FirstPass still uses reverse scrub and `enterInlineFromHeroReentry` **before** soft exit.

| Bucket | Count (actionable) | Est. net reduction if done carefully |
|--------|--------------------|--------------------------------------|
| **SAFE TO REMOVE** | 8 items | ~0.5–2 KB + 6 empty stubs |
| **VERIFY BEFORE REMOVAL** | 12 items | ~2–8 KB JS if FirstPass reverse policy confirmed; CSS merge later |
| **KEEP** | Core runtime + reference quarantine | — |

**Verdict:** Proceed to an **implementation sprint** only after this report is accepted. Recommended first PR = SAFE bucket only (aliases + empty stubs + unused constant). Do **not** delete reverse scrub stack without a Scenario product decision.

---

## 2. Architecture Observations

1. **Single phase owner works.** Dual `_stackedMode` is already gone (Decision 021; specs assert absence). Cleanup must not reintroduce flags.
2. **Two UX eras coexist by design.** FirstPass = fixed/pin/camouflage/FS/reverse. Stacked = sticky native scroll + soft FS morph. Code that is “dead in Stacked” can still be **live in FirstPass**.
3. **Lab ≠ WP load graph.**
   - Lab (`test/engine-test.html`): scenes + gallery-transition CSS; bootstrap **after** modules; no `kadim.engine.css`.
   - WP (`kadim-engine-loader.php`): engine → gallery-transition → scenes; bootstrap **before** Hero/Gallery modules.
4. **Largest prune surface:** `js/modules/kadim.hero.js` (~70 KB) and `js/controllers/kadim.gallery.controller.js` (~55 KB).
5. **Architecture Freeze:** `css/gallery-shell.html` immutable; PlayCanvas ownership unchanged; no ES-module rewrite in Cleanup.
6. **Reference quarantine (Decision 014):** `eski_proje.html`, `eski_proje_referans.js`, `css/eski.css` — never enqueue.

```mermaid
flowchart LR
  subgraph safe [SAFE first PR]
    A[empty index stubs]
    B[enableStackedMode / isStackedMode]
    C[slideOutForGallery]
    D[SCROLL_LOCK_AUTO_RELEASE_MS]
  end
  subgraph verify [VERIFY later]
    E[FirstPass reverse policy]
    F[scroll bridge simplify]
    G[console STATUS gate]
    H[engine vs scenes CSS]
  end
  subgraph keep [KEEP]
    P[KadimPhase]
    S[gallery-shell]
    R[eski_* reference]
    K[soft FS morph]
  end
  safe --> verify
  verify -.-> keep
```

---

## 3. SAFE TO REMOVE

Probably unused · no runtime dependency found in lab/WP scripts.

| ID | Item | Location | Risk | Expected impact | Reasoning |
|----|------|----------|------|-----------------|-----------|
| S1 | Empty `index.html` stubs | `js/debug/`, `js/utils/`, `versions/`, `assets/audio/`, `assets/fonts/`, `assets/shaders/` (0 bytes) | **Low** | Cosmetic; no behavior | Never linked/enqueued. *(Hosting may use empty index to block listing — confirm Hostinger policy before delete.)* |
| S2 | `enableStackedMode()` | `kadim.gallery.controller.js` ~1214–1222 | **Low** | −~8 LOC | `@deprecated` alias; **zero callers** outside definition |
| S3 | `isStackedMode()` | same ~1225–1227 | **Low** | −~3 LOC | Alias of `isStackedLifecycle()`; no callers |
| S4 | `slideOutForGallery()` | `kadim.hero.js` ~2077–2081 | **Low** | −~5 LOC | Thin alias → `hideUnderCamouflage()`; **zero callers** |
| S5 | `SCROLL_LOCK_AUTO_RELEASE_MS` | `kadim.constants.js` ~205–206 + gallery controller default ~52 | **Low** | −2 definitions | Comment says “compat”; **never read** via `getTiming` (mandatory lock uses `GALLERY_MANDATORY_LOCK_MS`) |

**SAFE total estimate:** ~20–40 LOC JS + 6 empty files. **Behavior risk: none** if Hostinger listing stubs are acceptable to drop.

---

## 4. VERIFY BEFORE REMOVAL

May be referenced indirectly or still required for FirstPass.

| ID | Item | Location | Risk | Expected impact | Reasoning |
|----|------|----------|------|-----------------|-----------|
| V1 | Wholesale delete `enterHeroReverse` + Hero reverse scrub stack | Gallery ~1472–1538; Hero `prepare/begin/endReverseScrub`, reverse wheel | **High** | Large LOC cut **or** FirstPass break | Call sites still active when `!isStackedLifecycle()` (FS↑ ~1062, inline↑ ~1089). Scenario §4 kills reverse **in Stacked only** |
| V2 | Simplify `handleScrollBridge` (drop reverse reachability after dispose) | Gallery ~1020–1097 | **Medium** | Readability; small LOC | Stacked already branches to soft-exit; body can stay FirstPass-only. Safe *simplify*, not delete API |
| V3 | Delete `enterInlineFromHeroReentry` | Gallery ~1234–1324; Hero pin ~2193; Transition ~206 | **High** | Breaks FirstPass re-entry / no-black handoff (020d) | Live callers in Hero + Transition |
| V4 | Non-`[KADIM][STATUS]` `console.log` (~80+ beyond STATUS) | Across `js/` (~135 log/warn total; ~49 STATUS) | **Low** | Less WP console noise | Gate behind `DEBUG` or strip init chatter; keep STATUS + real warn/error |
| V5 | Deduplicate `kadim.engine.css` ↔ `kadim.hero.scenes.css` | Both define scroll-track, hero-stage, canvas, atmosphere, glass, etc. | **High** | −~3–5 KB CSS if merged wrong | Lab omits engine.css; WP loads both. Merge needs lab+WP matrix |
| V6 | Align lab to load `kadim.engine.css` | `engine-test.html` | **Medium** | Parity | Reduces “works in lab / differs in WP” drift |
| V7 | WP bootstrap order before modules | `kadim-engine-loader.php` vs lab | **Medium** | Boot race risk | Not a delete; verify/fix in v8 — note as debt |
| V8 | Duplicate “first pass done” (`firstPassComplete` ∨ `_hasBootedOnce`) | Transition + Hero post-finish | **Medium** | Clarity | Overlaps `KadimPhase`; consolidate helper without changing semantics |
| V9 | Gallery `disposeFirstPassLifecycle` does not strip wheel bridge | Gallery ~1191–1200 | **Medium** | Relies on runtime guards | Optional: stacked-only bridge arm (roadmap Faz 5) |
| V10 | Reverse-only CSS (`.kadim-hero-reverse-*`) | `kadim.gallery.transition.css` | **Medium** | CSS shrink if FirstPass reverse removed | Keep while V1 open |
| V11 | Lab WP-stub copy still mentions “Hero reverse scrub” | `engine-test.html` ~275 | **Low** | Docs/UX copy | Misleading vs Scenario v7 stacked |
| V12 | Redundant `_firstPassDisposed` ∧ `isStackedLifecycle()` checks | Hero/Gallery/Transition | **Low** | Minor simplify | Defensive after dispose; consolidate carefully |

---

## 5. KEEP

Required for current architecture / policy.

| ID | Item | Risk if removed | Reasoning |
|----|------|-----------------|-----------|
| K1 | `KadimPhase` + `enterStacked` / dispose / arm | **Critical** | Decision 021 SoT |
| K2 | Shared kernel: frames, render, soft FS morph (FLIP/spacer), Esc/rail | **Critical** | Scenario v7 stacked UX |
| K3 | `css/gallery-shell.html` | **Critical** | Architecture Freeze — immutable DOM |
| K4 | Production modules listed in lab + WP enqueue | **Critical** | Runtime |
| K5 | `eski_proje.html`, `eski_proje_referans.js`, `css/eski.css` | **High** if enqueued; **Low** if quarantined | Decision 014 reference-only |
| K6 | Stacked sticky `!important` + `#scroll-track { height: 0 }` | **High** | Lab QA sticky + 021a handoff; fights FirstPass fixed |
| K7 | FirstPass reverse scrub **while FirstPass is product-required** | **High** | Still called before soft exit |
| K8 | Test harnesses (`hero-reverse`, `lab-qa-v702`, `lab-smoke`, `engine-test`, gallery-test-bed) | **High** | Green gate |
| K9 | `SesYonetici.js`, EventBus, Constants, Core, Controllers | **Critical** | Production path |
| K10 | FLIP `offsetWidth` flush / instant handoff classes | **High** | Animation correctness (020d/020e) |
| K11 | Absence of `_stackedMode` | — | Already cleaned; keep asserting in tests |

---

## 6. Risk Assessment

| Risk | Items | Guidance |
|------|-------|----------|
| **Low** | S1–S5, V4 (logging), V11, V12 | Ship in first cleanup PR with regression suites |
| **Medium** | V2, V6–V9 | Separate PR + headed lab smoke |
| **High** | V1, V3, V5, stripping K6 `!important` | Requires Scenario/product confirm + WP matrix; not “Cleanup day 1” |

**Regression gate for any cleanup PR:**
```
node test/hero-reverse.spec.js
node test/lab-qa-v702.spec.js
# + lab-smoke / headed Esc + sticky spot-check
```

---

## 7. Recommended Cleanup Order

| Step | Scope | Category | Stop condition |
|------|-------|----------|----------------|
| **1** | Empty stubs (S1) if hosting OK | SAFE | None broken |
| **2** | Remove aliases S2–S4 + unused constant S5 | SAFE | Suites green |
| **3** | STATUS-only / DEBUG gate for console (V4) | VERIFY | Lab STATUS still visible |
| **4** | Scroll-bridge readability: Stacked soft-exit only in comments/structure (V2) — **keep** FirstPass reverse calls | VERIFY | FirstPass reverse still works |
| **5** | Product decision: keep vs kill FirstPass reverse | VERIFY → SAFE or KEEP | Update Scenario MD first |
| **6** | Only then prune reverse CSS / dead early-returns (V1/V10) | VERIFY | Full Scenario v7 E2E |
| **7** | CSS engine↔scenes merge + lab enqueue parity (V5/V6) | VERIFY | Lab + WP visual parity |
| **8** | WP boot-order / destroy-restart | Defer to **v8** | — |

**Explicitly out of v7.0.3 Cleanup:** gallery-shell edits, PlayCanvas, Architecture Freeze breaks, WordPress theme work (v8), UX redesign (v7.1).

---

## 8. Estimated Code Reduction

| Wave | Optimistic | Conservative | Notes |
|------|------------|--------------|-------|
| SAFE only (steps 1–2) | ~40 LOC + 6 empty files | ~25 LOC | Near-zero risk |
| + logging gate (step 3) | −50–80 log lines (not logic) | Noise reduction | No feature LOC |
| + bridge simplify (step 4) | ~30–80 LOC | ~20 LOC | Structure, not feature kill |
| + FirstPass reverse removal (only if product OK) | ~200–400 LOC JS + CSS | High regression cost | **Not assumed** |
| CSS merge (later) | ~2–4 KB duplicate rules | Needs careful cascade | High risk |

**Realistic v7.0.3 outcome:** **~1–3%** of JS surface area, **large readability win**, **technical debt score down** without behavior change.

---

## 9. Technical Debt Assessment

| Debt (from `plans/plan.md` §8) | Status after v7.0.2 | Cleanup relevance |
|--------------------------------|---------------------|-------------------|
| Dual `_stackedMode` | **Resolved** | KEEP resolved |
| Reverse scrub dead-but-alive | **Partially** — dead in Stacked, live in FirstPass | V1/V2 |
| `handleScrollBridge` four-way fork | **Still present** | V2 |
| `finish()` stacked-aware via caller | **Intentional** early return | KEEP |
| `firstPassDone` triple expression | **Still present** | V8 |
| Lab unconditional fixed | **Mitigated** (`body:not(.kadim-stacked-mode)`) | KEEP + V6 |
| Soft morph + stacked in one exit | **Acceptable** | KEEP |
| Scenario vs reverse-in-file | **Documented gap** | V1 product decision |
| Patch chronology 020→020f | Historical | Docs only |
| Specs mostly string contracts | **Improved** by smoke in v7.0.2 | KEEP harnesses |

**Debt grade:** **B−** → Cleanup SAFE wave targets **B**; reverse/CSS waves needed for **A−**. Remaining structural debt (WP boot order, CSS dual foundation) belongs to **v7.1 / v8**, not reckless deletes.

---

## 10. Inventory Snapshot (load map)

### Loaded by lab + WP
`kadim.constants`, `events`, `core`, `phase`, hero/transition/gallery controllers+modules, `SesYonetici`, `kadim.gallery.transition.css`, `kadim.hero.scenes.css`

### WP only
`kadim.engine.css`, `kadim-engine-loader.php` order (bootstrap early)

### Lab only
`js/test/gallery-test-bed.js`, inline lab HUD, Node specs/smoke

### Reference / never runtime
`eski_proje.html`, `eski_proje_referans.js`, `css/eski.css`

### Orphan stubs
Empty `index.html` under `js/debug`, `js/utils`, `versions`, `assets/{audio,fonts,shaders}`

### TODO/FIXME
**None** in `js/` / `css/` / `test/` (only `@deprecated` on `enableStackedMode`).

### `!important`
| File | ~Count | Action |
|------|--------|--------|
| `kadim.gallery.transition.css` | 23 | **KEEP** stacked overrides |
| `eski.css` | 41 | Reference only |
| `kadim.engine.css` / `kadim.hero.scenes.css` | 0 | Clean |

---

## 11. Opportunities (simplify / readability / consolidate)

1. **Single `isTheatricalFirstPass()` helper** replacing OR of `firstPassComplete` / `_hasBootedOnce` / `!KadimPhase.isStacked()`.
2. **Shared body-class cleanup allowlist** used by Phase + Hero dispose + Gallery exit.
3. **Debug flag** in Constants: `KadimConstants.DEBUG` gates non-STATUS logs.
4. **Document FirstPass reverse** explicitly in `07_EXPERIENCE_SCENARIO.md` (keep vs remove) before any reverse prune.
5. **One foundation stylesheet strategy** for WP+lab (post-Cleanup / v7.1).
6. **Do not** consolidate into a second Hero engine — Architecture Freeze.

---

## 12. Sign-off Checklist (analysis)

- [x] Full JS/CSS/HTML inventory vs lab & WP loaders  
- [x] SAFE / VERIFY / KEEP classification  
- [x] Risk + impact + reasoning per item  
- [x] Cleanup order + reduction estimate + debt grade  
- [x] **No production source modified**  

**Next action (human):** Approve Wave 1 (SAFE only) to begin implementation coding under Architecture Freeze + green test gate.

---

*Report author: Lab QA / Cleanup analysis pass · Sprint v7.0.3 · Decision train 023*
