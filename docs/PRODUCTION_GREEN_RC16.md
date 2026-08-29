# PRODUCTION GREEN RC1.6

**Status:** Frozen production reference  
**Purpose:** Record the live GREEN Kadim Experience Engine state so it can be restored and so future work (including Kotanium Hero extraction) does not regress production.

This document describes **production only** (`/eserler/` + `/dijital-galeri/`). It does not redefine Decision Log or Project Status; those files may still contain older “test-only” wording and must not be treated as this freeze’s source of truth until separately updated.

---

## 1. Production Green Reference

Live production was validated **GREEN** after RC1.6 host + PlayCanvas promote.

| Item | Value |
|------|--------|
| Experience URL | `https://kadimmuhabbetler.com.tr/eserler/` |
| Gallery iframe | `https://kadimmuhabbetler.com.tr/dijital-galeri/` |
| Host version | **7.3.0-rc1.6** |
| Overall smoke | **GREEN** |

This is the working reference for “do not break production.”

---

## 2. Git Reference

| Item | Value |
|------|--------|
| Annotated tag | **`production-green-rc1.6`** |
| Freeze commit | **`99a2ee8582770b43d961a714ce0629fe1918ca84`** (`99a2ee8`) |
| Commit message | `chore: freeze production green rc1.6` |
| Tag message | Production GREEN reference for RC1.6. Preserve Hero 039 cinematic behavior. |
| Branch at freeze | `fix/gallery-park-ux` |

### Files included in the freeze commit

- `js/controllers/kadim.gallery.controller.js` — Soft Pause / Soft Resume + Hard Park failsafe
- `kadim-engine-loader.php` — version **7.3.0-rc1.6**
- `css/kadim.gallery.transition.css` — GPU park cover visibility

### Explicitly not part of the freeze commit

- Hero sources (Decision **039 LIVE HOLD** — unchanged)
- `js/utils/SesYonetici.js` (local dirty; not frozen)
- Untracked test/incident/tooling artifacts
- PlayCanvas publish tree (lives on Hostinger under `/dijital-galeri/`, not in this Git freeze)

---

## 3. Production Components

| Layer | Production role |
|-------|-----------------|
| WordPress page `/eserler/` | Host page; mounts Experience Root |
| `/kadim-engine/` host | Loader **7.3.0-rc1.6**, Gallery controller (soft park), transition CSS, Hero (held) |
| `/dijital-galeri/` | Production PlayCanvas publish package (Scene Launcher target) |
| Bridge / Elementor | Mount only (Host Boundary Option B) — not redefined by this freeze |

---

## 4. PlayCanvas Configuration

Validated on production `/dijital-galeri/` during final smoke / promote verification:

| Setting | Production GREEN |
|---------|------------------|
| Package path | `/dijital-galeri/` |
| `kadimGpuPark` | **Present / active** (in published `__game-scripts.js`) |
| `antialias` (settings) | **true** |
| Runtime MSAA samples | **4** (measured in headed production smoke) |

Not claimed here: Editor project IDs, unpublished script source paths, or any AA-off experimental build. Those are out of scope for this production reference.

---

## 5. Gallery Lifecycle

Production RC1.6 Gallery host behavior:

| Mode | Rule |
|------|------|
| Normal offscreen (e.g. Footer) | **Soft Pause** — keep iframe `src`, park GPU via `postMessage` (`kadim:gpu:park`) |
| Return to Gallery | **Soft Resume** — same iframe / same world when healthy |
| Failsafe only | **Hard Park** (`about:blank` + cold boot) on context loss / failed soft resume / dead canvas |
| Expected Footer → Gallery loops | **NO_RELOAD** perception; soft resume continuity |

Hard Park is **not** the normal Footer path.

---

## 6. Hero / Cinema State

| Item | State |
|------|--------|
| Decision **039** | **LIVE HOLD** — do not change Hero / 407 scheduler for Gallery work |
| Story | 407-frame cinematic playback |
| First Experience / Transition / camouflage / soft-exit / STACKED | Remain the production cinema path |
| Production final smoke | **No Hero / cinema regression** observed (Hero → Gallery cinematic path PASS) |

Gallery soft-park must not be merged into Hero Core. Hero algorithms are frozen relative to this production green baseline.

---

## 7. Production Validation

Production final smoke (`/eserler/`, headed, inject false) recorded:

- Deploy / host **7.3.0-rc1.6** + iframe `/dijital-galeri/`
- AA runtime **samples = 4**, antialias effective **true**
- Hero / Cinema **PASS** (no regression)
- Gallery open / keyboard / responsive **PASS**
- Footer → Gallery: soft resume, **NO_RELOAD**, hard park **0**, cold reload **0**, context lost **0**
- Overall **GREEN**

Evidence location (local tooling, not part of freeze commit): `scripts/incident-tmp/rc16-prod-final-smoke/`.

---

## 8. Rollback Reference

To roll back toward this production green state:

1. **Git:** check out tag **`production-green-rc1.6`** (commit `99a2ee8`) for the three host files above.
2. **Hostinger:** restore the Hostinger folder backup of `/dijital-galeri/` (and host trio if needed) taken before promote; Git does not contain the full PlayCanvas asset tree.
3. **CDN:** purge hCDN / LiteSpeed for `/dijital-galeri/` and `/kadim-engine/` after restore so stale long-cache assets do not stick.

Git tag alone is insufficient for PlayCanvas binary/assets rollback.

---

## 9. Important Non-Regression Rules

Do **not** change the following against this reference without an explicit new decision and re-validation:

- Hero / 407 frame scheduler / FirstPass / Transition / camouflage / soft-exit (039)
- Soft Pause as the normal Gallery offscreen path
- Hard Park reserved for failsafe only
- Production paths `/eserler/` and `/dijital-galeri/`
- Intentionally shipping AA off or removing `kadimGpuPark` from production

This Kadim production repo is **not** the Kotanium Hero extraction workspace. Extraction must use a separate clone/repository; do not delete/move/refactor Hero or Gallery here for framework work.

---

## 10. Known Documentation Status

| Document | Note |
|----------|------|
| **This file** | Authoritative **production GREEN RC1.6** freeze note |
| `docs/04_DECISION_LOG.md` | May still describe Decision 040 as test-only deploy — **not updated** in the freeze commit |
| `docs/05_PROJECT_STATUS.md` | May still say test-only / prod unchanged — **not updated** in the freeze commit |
| Older production/QA reports | Historical; do not override this freeze |

Until Decision Log / Project Status are explicitly revised, prefer **this manifest + Git tag `production-green-rc1.6`** for production rollback and non-regression questions.
