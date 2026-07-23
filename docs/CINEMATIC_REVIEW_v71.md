# CINEMATIC REVIEW — v7.1 Phase C (Analysis Only)

**Date:** 2026-07-23  
**Baseline:** v7.1 Phase B · `fa7b7ca`  
**Authority:** `09_UX_MANIFESTO.md`  
**Constraint:** **No implementation in this document.** Polish sprint follows only after explicit approval of selected items.  
**Hard freeze:** lifecycle · reverse · thresholds · Timing constants · scroll · sticky · PlayCanvas · WP · interaction model  

---

## 1. Executive Review

Kadim’in journey’si **sinematik olarak geçer not alır**: First Experience bir giriş sekansı gibi okunuyor; Return Experience hızlı ve kontrollü. Soft morph (`cubic-bezier(0.22, 1, 0.36, 1)` @ 750ms) şu anki en güçlü sinematik varlık.

Zayıf nokta **eğri tutarsızlığı** ve **bekleyiş anlarının “loading”e kayması**:
- Overlay fade **1.4s `ease`** (doğrusal-hisli) — morph’un premium eğrisinden kopuk  
- Logo bittikten sonra **spinner** (`is-loading`) — Manifest “yükleme ekranı yok” ilkesiyle çatışır  
- Observation / Soft Exit şeritleri **anımsal** beliriyor (mikro fade yok)  
- Gallery opacity reveal hâlâ generic `ease`; morph eğrisinden ayrı  

**Verdict:** Davranış tamam. Final polish = **aynı sürelerde daha iyi eğri, blur, logo ve mikro süreklilik** — süre / eşik / lifecycle dokunulmadan.

**Phase C split (locked):**
1. **Cinematic Review** ✅ (Decision **024b**)  
2. **Cinematic Polish** ✅ approved **C1+C2+C5+C6+C7** (Decision **024c**) — quiet motion only

**Polish motion law:** imperceptible as animation, perceptible as experience. No bounce / scale / spring / elastic.  

---

## 2. Journey Rating

Scale: **1–10** (cinematic immersion). Behavior correctness is assumed PASS from Lab QA.

### First Experience

| Beat | Score | One-line |
|------|-------|----------|
| Hero scrub / frame sequence | **8.0** | Strong spatial + story; scrub feels authored |
| Pin → camouflage cover | **7.5** | Cover is decisive; enter curve is plain |
| Logo under cover | **7.0** | Storyful; no soft logo in/out |
| Wait (logo ∧ ready) | **5.5** | Spinner kills cinema |
| Overlay fade → FS gallery | **7.0** | Long fade OK; `ease` feels soft-flat |
| Observation Time | **7.5** | Intent clear after Phase B; cue hard-cuts in |
| Soft Exit morph → stack | **9.0** | Best beat in the product |
| **First Experience overall** | **7.6** | Entrance works; mid-handoff polish needed |

### Return Experience

| Beat | Score | One-line |
|------|-------|----------|
| Sticky hero scrub | **8.5** | Natural web cinema |
| Stacked gallery card | **7.5** | Solid; chip/glow help (Phase B) |
| Click → soft FS | **8.5** | Morph curve carries quality |
| Soft Exit → stack | **9.0** | Same morph excellence |
| **Return Experience overall** | **8.4** | Already “felt but not noticed” |

### Composite

| | Score |
|--|-------|
| **Immersion** | 7.8 |
| **Emotional consistency** | 7.4 |
| **Transition quality** | 7.7 |
| **Polish level (today)** | 7.2 |
| **Ceiling after approved polish** | ~8.6 |

---

## 3. Transition-by-Transition Review

### T1 — Hero scrub (frame sequence)
- **Rhythm / pacing:** User-owned; good.  
- **Visual continuity:** Frame→frame is the story spine. Scene overlays (orbs/glass) add depth.  
- **Motion quality:** Spatial parallax present; scene CSS uses soft orb drift.  
- **Gap:** Scrub end → pin has little “settling breath” (not a timing-constant change — optional last-frame micro ease is riskier; keep low priority).

### T2 — Pin → Camouflage cover (`is-visible`, blur 24, 1.4s)
- **Timing perception:** 1.4s reads as intentional veil (keep duration).  
- **Fade quality:** `ease` = mid-linear feel; lacks cinematic ease-in / ease-out weight.  
- **Blur:** 24px enter is strong; good weight.  
- **Continuity:** Hero hide is instant under cover (correct).  

### T3 — Logo_hareketli under cover
- **Immersion:** Correct story beat (not a loader).  
- **Motion quality:** Video plays; **no CSS opacity rise/fall** on video/text.  
- **Typography:** `.kadim-transition-text` static opacity; shell copy still “Hazırlanıyor” (shell Freeze — content deferred).  
- **Gap:** After logo ends, **`is-loading` spinner** appears if iframe not ready — strongest anti-cinematic moment.

### T4 — Overlay fade-out → FS gallery (`is-fading-out`, blur 28, 1.4s)
- **Continuity:** Reveal under cover is architecturally correct.  
- **Blur jump:** 24 → 28 on fade-out is subtle but inconsistent.  
- **Fade:** Same plain `ease`.  
- **Emotional beat:** Should feel like “curtain lifts,” not “UI dissolves.”

### T5 — Observation Time (3s)
- **Intent:** Phase B cue clarifies “gallery ready / entering.”  
- **Motion:** Cue **pops** (no fade/slide). Strip gradient is fine.  
- **Forbidden:** No countdown / progress / spinner (already respected).  

### T6 — Soft Exit arm → morph to stacked card
- **Best-in-class:** `0.75s cubic-bezier(0.22, 1, 0.36, 1)` on geometry.  
- **Gap:** Exit rail appears hard; morph easing not shared by rail/chip micro-anims (`ease` / `0.35s`).  

### T7 — Return: sticky scrub ↔ stacked gallery
- **Spatial feeling:** Excellent native stack.  
- **Visual weight:** Card shadow OK; hover glow Phase B is light polish.  

### T8 — Return: click soft FS / Soft Exit
- **Same morph curve** — emotional consistency with First Soft Exit.  
- Keep as reference standard for all other motion.

---

## 4. Improvement Proposals

*All proposals keep Timing constants unchanged (`OVERLAY_FADE_MS` 1400, `VIEWPORT_TRANSITION_MS` 750, Observation 3000, etc.).*

| ID | Area | Proposal | Priority | Risk | Expected visual impact |
|----|------|----------|----------|------|------------------------|
| **C1** | Overlay fade easing | Replace overlay `ease` with cinematic curve e.g. `cubic-bezier(0.22, 1, 0.36, 1)` or softer `cubic-bezier(0.4, 0, 0.2, 1)` **at same 1.4s** | **P0** | Low | Curtain feels authored, matches morph DNA |
| **C2** | Anti-spinner | Remove/replace camouflage `is-loading` spinner with breath: logo/text opacity pulse or soft gold line (no %) | **P0** | Low–Med | Eliminates “loading screen” feel; Manifest-aligned |
| **C3** | Blur continuity | Keep enter/exit blur at one cinematic value (e.g. 24) or animate blur with same curve | **P1** | Low | Smoother veil; less “filter pop” |
| **C4** | Logo / text micro | Soft opacity in (100–200ms CSS, not Timing API) when cover shown; text fade slightly after logo | **P1** | Low | Entrance feels composed |
| **C5** | Gallery opacity reveal | Align wrapper `opacity/visibility` transition to **same morph bezier** @ 0.75s | **P1** | Low | One motion language |
| **C6** | Observation cue enter | Fade/slide-up cue (~200–300ms CSS) when Observation starts | **P1** | Low | Cue feels part of film, not HUD slap |
| **C7** | Soft Exit rail enter | Same micro-enter as C6 when Soft Exit arms | **P1** | Low | Strip arrives with rhythm |
| **C8** | Return chip / glow | Use morph-family easing on chip opacity & glow (already 0.35–0.45s) | **P2** | Low | Consistency |
| **C9** | Curtain micro | Soften `#hero-curtain` 0.12s linear → short ease-out (still ~120ms) | **P2** | Low | Less mechanical snap |
| **C10** | Spatial / scene depth | Optional: slightly richer orb/glass opacity curves in scenes CSS only | **P2** | Med | Atmosphere; watch perf |
| **C11** | Shell microcopy | Replace “Hazırlanıyor” with Manifest entrance language | **Blocked** | — | Requires shell Decision (Architecture Freeze) |

**Explicitly not proposed:** changing 1400/750/3000 ms · threshold tweaks · lifecycle · reverse · sticky · PlayCanvas settle ms · new interactions.

---

## 5. Implementation Order (for future Polish sprint)

Only after item-by-item approval:

```
Wave 1 (P0)     C1 fade easing  →  C2 anti-spinner
Wave 2 (P1)     C3 blur  →  C5 opacity curve  →  C4 logo/text micro
Wave 3 (P1)     C6 Observation enter  →  C7 Soft Exit enter
Wave 4 (P2)     C8–C10 as optional dessert
Shell (later)   C11 with explicit Freeze exception Decision
```

**Regression gate after each wave:**
```
node test/hero-reverse.spec.js
node test/lab-qa-v702.spec.js
node test/lab-smoke-v702.js
```
+ headed lab: First camouflage→Observation→Soft Exit; Return click FS→Soft Exit.

---

## 6. Decision Gate (human)

Approve a subset before any code:

- [ ] **C1** Overlay fade easing (same 1.4s)  
- [ ] **C2** Remove camouflage spinner / cinematic wait  
- [ ] **C3** Blur continuity  
- [ ] **C4** Logo/text micro fade  
- [ ] **C5** Gallery opacity = morph bezier  
- [ ] **C6** Observation cue micro-enter  
- [ ] **C7** Soft Exit rail micro-enter  
- [ ] **C8–C10** Optional P2  
- [ ] **C11** Shell copy (separate Decision)

Default recommendation if “approve core only”: **C1 + C2 + C5 + C6 + C7**.

---

## 7. Sign-off

| Item | Status |
|------|--------|
| Analysis only | ✅ |
| No source changes in Phase C Review | ✅ |
| Blueprint for Cinematic Polish | ✅ this file |
| Next | Human approval → Phase C Polish (selected IDs only) |

*Decision **024b** · Sprint v7.1 Phase C — Cinematic Review*
