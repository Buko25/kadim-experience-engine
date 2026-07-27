# ARCHITECTURE CLOSURE SUMMARY — v7.3 RC1

**Date:** 2026-07-27  
**Status:** Experience Engine architecture closed for Release Candidate  
**Host model:** Option B — Hardened Same-Document Host Boundary

---

## Closure statement

The Kadim Experience Engine is **architecture-frozen** for RC1:

- Worlds 1 / 2 separation under `#kadim-experience-root`
- Gallery Engine = Scene Launcher (PlayCanvas iframe)
- Soft Morph / Observation / Soft Exit / Stacked lifecycle sealed by Decisions 025–026e
- Feature Freeze: no new features, UX redesign, animation retimes, or responsive redesign
- Production matrix for Hero framing **LOCKED**

WordPress deployment (v8) is an **integration** step, not an architecture reopen.

---

## Decision timeline (complete)

| ID | Title | Outcome |
|----|-------|---------|
| **025** | Embedded Architecture Review | Option B recommended → **APPROVED** as host model |
| **025b** | Host Boundary Contract | `HOST_BOUNDARY_CONTRACT.md` — Worlds, sealed root, Elementor = mount, PlayCanvas iframe |
| **026** | Responsive Phase A | Experience-Root tokens, breakpoints, `VIEWPORT_CHANGE`; Timing/SM/Manifest untouched |
| **026a** | Morph Quarantine | Responsive must not own Soft Morph / FLIP geometry |
| **026b** | FS root stacking | Keep `isolation`; elevate root `z-index: 50` during FS |
| **026c** | UX Lifecycle | Observation after camouflage; touch post-finish handoff |
| **026d** | Touch Input Routing | `pan-y`, scene-card hit-through; manual tablet = source of truth |
| **026e** | Hero Cinematic Framing | Profile matrix; portrait phones 0.91 / 0.87; Desktop/Tablet 1.00 |
| **027** | Production Readiness (v7.3) | Feature Freeze, flags, audit, RC1 docs — **this closure** |

---

## Locked production framing matrix

| Profile | Applied | Policy |
|---------|--------:|--------|
| Desktop | 1.00 | Unchanged |
| Laptop | 1.00 | Target 0.98 **Reserved — do not apply** |
| Tablet | 1.00 | Validation parity — **do not apply 0.94** |
| Large Phone (portrait) | 0.91 | Locked |
| Small Phone (portrait) | 0.87 | Locked |

---

## Module ownership (unchanged)

| Concern | Owner |
|---------|-------|
| Story / timeline / frames | Hero module |
| Camouflage / logo video | Transition |
| Gallery mount / Soft Morph / Soft Exit | Gallery controller |
| Layout tokens / frame scale token | Responsive |
| Host mount | WP / Elementor (outside engine logic) |
| PlayCanvas content | Nested iframe app |

---

## Lab vs production

| | Lab | Production WP |
|--|-----|----------------|
| Entry | `test/engine-test.html` | `kadim-engine-loader.php` |
| Flags | Full debug ON | Quiet defaults |
| Test bed / HUD | Present | Not enqueued |
| Behaviour | Same contracts | Same contracts |

---

## Out of scope for RC1 architecture

- Elementor widget authoring polish
- CDN / multi-region asset strategy
- PlayCanvas internal scene changes
- Promoting reserved laptop/tablet frame targets
