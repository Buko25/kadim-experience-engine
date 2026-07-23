# UX MANIFESTO — Highest UX Contract

**Version:** 1.0  
**Date:** 2026-07-23  
**Decision:** 024  
**Authority:** This document is the **highest-level UX contract**. Future UX decisions defer to it. Technical specs (`07_EXPERIENCE_SCENARIO.md`, modules, code) **implement** this manifesto — they do not override it.

**Implementation map (names):**
| Manifest | Engine (v7) |
|----------|-------------|
| **First Experience** | `FIRST_PASS` / FirstPassLifecycle |
| **Return Experience** | `STACKED` / StackedLifecycle |

Handoff/scroll *mechanics* live in `07_EXPERIENCE_SCENARIO.md` (must stay consistent with this manifesto).

---

## 1. Two Experiences

### First Experience
For the user who has not yet completed the opening sequence.

**Purpose**
- Tell the story
- Invite the user into the gallery
- Deliver a cinematic entrance

**Required**
- Hero scrub (frame sequence)
- Camouflage entrance (not a “loading screen”)
- **Observation Time** (**3 seconds**) in fullscreen gallery — intentional look, not a load delay
- First gallery open is fullscreen
- After Observation Time, **Soft Exit** arms (bottom strip primary; Esc secondary)

This is an **entrance sequence**, not a load spinner.

### Return Experience
After the first sequence completes (soft exit → stacked).

**Purpose**
- Never make the user wait again for the same theatrical gate
- Fast access to gallery content
- Present content in a normal web page flow

**Rules**
- Hero remains sticky
- Gallery runs stacked in the page
- Fullscreen only by **user intent** (click)
- Soft morph (expand / shrink) is preserved
- No automatic fullscreen; no replay of First Experience camouflage as the default path

---

## 2. Core UX Principles

1. The user must never perceive a naked **loading screen**.
2. The **PlayCanvas logo / splash must never be visible**.
3. Transitions must be **felt but not noticed** (continuity over spectacle after entrance).
4. Automatic fullscreen is allowed **only** in First Experience.
5. After First Experience, **control belongs to the user**.
6. Beauty work (v7.1+) polishes the **existing** journey — it does not invent a third experience mode.

---

## 3. Prohibitions

1. **First Experience must not be shortened** (no cutting scrub, camouflage, or the 3s observation window for convenience).
2. **Return Experience must not be converted back into First Experience** (no re-forcing theatrical auto-FS / camouflage as the default stacked path).
3. **Reverse behavior** may be removed only by an explicit **product decision** (not by opportunistic cleanup).
4. **Technical optimization must not break this UX contract** (performance, responsive, WP — later trains — may not erase First/Return rules).
5. Architecture Freeze and gallery-shell immutability still apply; polish happens *inside* the contract.

---

## 4. Documentation Hierarchy (UX)

```
09_UX_MANIFESTO.md          ← UX intent (why / what is allowed)
        ↓ implemented by
07_EXPERIENCE_SCENARIO.md   ← handoff/scroll mechanics (how)
        ↓ implemented by
KadimPhase + modules/CSS    ← runtime
```

Conflict rule:
- UX *intent* conflict → **Manifest wins**
- Mechanic detail within intent → **Scenario** (then Decision Log)
- Architecture Freeze still binds structure

---

## 5. Cross-Reference Map

| Document | Relation to Manifest | Alignment |
|----------|----------------------|-----------|
| `00_INDEX.md` | Reading order entry | Updated |
| `01_PROJECT_VISION.md` | Product vision hosts two experiences | Updated |
| `02_PROJECT_PHILOSOPHY.md` | Stability + UX contract | Updated |
| `03_ARCHITECTURE.md` | Engine implements Manifest | Pointer |
| `04_DECISION_LOG.md` | Decision 024 | Updated |
| `05_PROJECT_STATUS.md` | v7.1 Phase A | Updated |
| `06_COMPLETION_ROADMAP.md` | v7.1 scope under Manifest | Updated |
| `07_EXPERIENCE_SCENARIO.md` | Mechanic implementation of First/Return | Updated |
| `13_STATE_MACHINE.md` | Hero states + Experience phases | Updated |
| `30_AI_DEVELOPMENT_GUIDE.md` | AI must read Manifest before UX edits | Pointer |

Unaffected for Phase A (no wording change required): module refs `20`–`22`, WP `14`/`23`, testing `34`, health/QA reports (historical).

---

## 6. v7.1 Guidance (beautify, don’t rebuild)

Sprint v7.1 polishes the **running** First + Return experiences:

| Phase | Focus | Status |
|-------|--------|--------|
| A | Manifest docs | ✅ Decision 024 |
| B | Clarity: Observation cue, Soft Exit copy, Return “Tam ekran” hint, lab copy | ✅ Decision 024a |

Out of scope: lifecycle edits, reverse removal, CSS architecture merge, WordPress, shortening Observation Time.
