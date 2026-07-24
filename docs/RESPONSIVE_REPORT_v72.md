# RESPONSIVE PHASE A — CHANGE REPORT (v7.2)

**Date:** 2026-07-24  
**Decision:** **026** — Responsive Experience Engine – Phase A  
**Architecture:** Host Boundary Option B (`HOST_BOUNDARY_CONTRACT.md`)  
**UX:** Manifest unchanged — layout/scale only

---

## What changed (and why)

| File | Why |
|------|-----|
| `css/kadim.responsive.css` | **New** — Experience-Root–owned viewport, typography, safe-area, rails, gallery/FS sizing, breakpoints (phone→ultrawide, orientation). |
| `js/modules/kadim.responsive.js` | **New** — Root discovery, profile attrs, `--kadim-app-*` sync, resize/orientation, iframe layout sync, `getState()`. |
| `js/core/kadim.constants.js` | Extended `Breakpoints` (+ SMALL_PHONE…ULTRAWIDE); added `VIEWPORT_CHANGE`. **Timing.* untouched.** |
| `kadim-engine-loader.php` | Enqueue responsive CSS/JS under Host Boundary. |
| `test/engine-test.html` | Wrap World 1 in `#kadim-experience-root`; load responsive assets; World 2 stub stays outside root. |
| `js/test/gallery-test-bed.js` | Mount gallery shell into Experience Root when present. |
| `css/kadim.engine.css` | Comment pointer to responsive token owner. |
| `test/lab-responsive-v72.spec.js` | **New** — Phase A contract harness. |
| Docs / Decision Log / Status / Roadmap / Index | Formalize 026 + phase status. |

---

## Intentionally not touched

| Area | Files (examples) | Reason |
|------|------------------|--------|
| UX Manifest / Scenario intent | `09_UX_MANIFESTO.md`, `07_EXPERIENCE_SCENARIO.md` | Highest UX contract |
| State machine / phase | `js/core/kadim.phase.js` | Lifecycle freeze |
| Observation / Soft Exit / Hero timings & thresholds | `KadimConstants.Timing`, gallery/hero controllers | “Do NOT change” list |
| Soft morph / overlay durations | `kadim.gallery.transition.css` transition ms (1.4s / 0.75s / 0.28s) | Cinematic contract |
| Story Engine / frames | `kadim.hero.js` story + spatial coarse profiles | Desktop reference + spatial policy kept |
| PlayCanvas lifecycle / shell DOM | `css/gallery-shell.html`, gallery module boot | Architecture Freeze — iframe stays Scene Launcher |
| Scroll bridge thresholds | gallery controller wheel intents | Interaction model freeze |
| Elementor / Astra layout | theme files | Host = mount only; no Elementor-driven responsive |
| VERIFY cleanup / reverse budama | hero reverse paths | Deferred product work |

---

## Breakpoint strategy (engine-owned)

| Band | Width (approx) |
|------|----------------|
| Small phone | ≤ 390 |
| Large phone | ≤ 480 / ≤ 768 |
| Tablet portrait / landscape | 769–1024 + orientation |
| Laptop | ≤ 1440 |
| Desktop | < 1920 |
| Ultrawide | ≥ 1920 |

Hero spatial still uses coarse **mobile / tablet / desktop** (`MOBILE` 768 / `TABLET` 1024).

---

## Validation

```text
node test/hero-reverse.spec.js
node test/lab-qa-v702.spec.js
node test/lab-responsive-v72.spec.js
# optional headed: lab-smoke-v702.js
```

Phase A = self-contained responsive **application shell** inside the sealed root. WordPress hosts; the engine owns experience layout.
