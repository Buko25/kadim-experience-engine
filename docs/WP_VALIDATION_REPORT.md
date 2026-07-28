# WORDPRESS VALIDATION REPORT — v8.1

**Date:** 2026-07-28  
**Sprint:** WordPress Live Validation  
**Baseline:** RC1 tag `v7.3.0-rc1` + host glue commit `a6038fa` (Decision **029**)  
**Type:** Validation only — no engine feature / UX / timing / framing changes  
**Live host probed:** `https://kadimmuhabbetler.com.tr/`

---

## Executive verdict

**RC1 behavioral parity on WordPress: NOT ACHIEVED.**

| Gate | Result |
|------|--------|
| RC1 package integrity (Node contracts) | ✅ PASS (`lab-production-v73` 23/23) |
| Live WP Experience Engine mount | ❌ **FAIL — package not deployed** |
| Device / browser matrix | ⛔ Blocked (nothing to validate on host) |
| Production recommendation | **NO-GO** until deploy + full matrix PASS |

Root cause class: **Hosting / Configuration / Asset delivery** — not Engine.

---

## Live probe evidence (2026-07-28)

| Check | Result | Classification |
|-------|--------|----------------|
| Site up (`kadimmuhabbetler.com.tr`) | ✅ 200 HTML (Astra + Woo) | WordPress host OK |
| Homepage contains `#kadim-experience-root` | ❌ 0 hits | Mount missing |
| Homepage enqueues `kadim-engine` / `KadimHost` | ❌ 0 hits | Loader not active |
| `/kadim-engine/gallery.config.json` | ❌ 404 | Asset delivery |
| `/kadim-engine/js/core/kadim.flags.js` | ❌ 404 | Asset delivery |
| `/kadim-engine/assets/video/Logo_hareketli.mp4` | ❌ 404 | Asset delivery |
| `/kadim-engine/assets/img/Kedim_Frame_0001.webp` | ❌ 404 | Asset delivery |
| Theme path `…/astra/kadim-engine/…` | ❌ 404 | Not installed under Astra |
| Theme path `…/astra-child/kadim-engine/…` | ❌ 404 | Child theme path empty |
| Plugin path `…/plugins/kadim-engine/…` | ❌ 404 | Not a plugin install |
| `staging.kadimmuhabbetler.com.tr` | ❌ unreachable | No separate staging host found |
| PlayCanvas `…/dijital-galeri/` | ✅ 200 (bot challenge HTML possible) | External scene OK-ish |
| `?p=experience` | ✅ 200 but **no** engine markers | Wrong/placeholder page |

**Conclusion:** WordPress site is live; **Experience Engine package is not published** on that host. Lifecycle / device validation cannot start.

---

## Validation matrix

Legend: ✅ Pass · ❌ Fail · ⏳ Not run · ⛔ Blocked by deploy

### Devices / orientation / browsers

| Surface | Portrait | Landscape | Chrome | Safari | Edge |
|---------|----------|-----------|--------|--------|------|
| Desktop | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |
| Laptop | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |
| Tablet | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |
| iPhone | ⛔ | ⛔ | ⛔ | ⛔ | — |
| Android | ⛔ | ⛔ | ⛔ | — | — |

### Lifecycle (RC1 parity targets)

| Item | Status | Notes |
|------|--------|-------|
| Engine mount | ❌ | No Experience Root in DOM |
| Experience Root startup | ⛔ | |
| Story initialization | ⛔ | |
| Hero playback | ⛔ | |
| Frame sequence | ⛔ | Frames 404 at default URI |
| Gallery initialization | ⛔ | Config 404 |
| Observation lifecycle | ⛔ | |
| Fullscreen lifecycle | ⛔ | |
| Return Experience | ⛔ | |
| Soft Exit | ⛔ | |
| Multiple enter/exit | ⛔ | |

### WordPress host concerns

| Item | Status | Notes |
|------|--------|-------|
| Elementor integration | ⛔ | Mount HTML not on page |
| Container sizing | ⛔ | |
| Asset paths | ❌ | `/kadim-engine/*` 404 |
| Dynamic Base URI | ⛔ | Loader never enqueued |
| gallery.config.json | ❌ | 404 at default path |
| Versioning (`7.3.0-rc1`) | ⛔ | |
| Cache behavior | ⛔ | |
| Browser refresh / back / forward | ⛔ | |
| Safe area | ⛔ | |
| Scroll isolation | ⛔ | |

---

## Detected regressions (vs RC1)

| Observation | Cause bucket | Engine change needed? |
|-------------|--------------|------------------------|
| No Experience on live WP | **Hosting** — package not deployed | **No** |
| All `/kadim-engine/` assets 404 | **Asset delivery / Configuration** | **No** |
| No `KadimHost` / flags scripts | **WordPress** — loader not required in theme | **No** |
| Homepage is shop/marketing only | **Configuration** — no Elementor Experience page | **No** |

No RC1 runtime regression was observed **inside the engine package** (Node production contracts still green).  
Difference vs RC1 lab: **host has not integrated the package yet**.

---

## Compatibility notes

1. Repo glue (`KadimHost`, `wp/` snippets, Decision **029**) remains correct for when the package is deployed.  
2. Until files exist under a reachable base URI, Dynamic Base URI cannot be proven live.  
3. PlayCanvas URL in `gallery.config.json` responds; treat as external dependency (may show bot interstitial to automated clients).  
4. Astra is present on production homepage — sticky/overflow fights remain a **host CSS** risk after mount (WP adapts, engine frozen).

---

## Remaining deployment risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| Deploy never completed / wrong path | **Critical** | Deploy `kadim-engine/` + `require` loader; set `KADIM_ENGINE_URI` if not web-root |
| Gallery shell missing on WP | High | Inject `css/gallery-shell.html` into `#kadim-gallery-mount` (not test-bed) |
| Hero `assetBase` unset on WP | High | One host inline path script |
| CDN / cache serving stale empty tree | Med | Purge after first deploy; confirm `?ver=7.3.0-rc1` |
| Theme CSS vs sticky Hero | Med | Host quarantine CSS after mount |
| Assuming homepage = Experience page | Med | Dedicated Elementor page with mount snippet |

---

## Production recommendation

**Do not proceed to v8.2 Production Deployment.**

### Required before re-running v8.1 matrix

1. Deploy Git `main` / `release/v7.3.0-rc1` package (`a6038fa` or newer) to staging/production host.  
2. `functions.php` → `wp/kadim-staging-bootstrap.php` (or equivalent require of loader).  
3. Elementor page with `wp/kadim-elementor-mount.html`; World 2 **outside** root.  
4. Inject gallery shell; set Hero asset base.  
5. Confirm Network 200 for:
   - `{base}/gallery.config.json`
   - `{base}/js/core/kadim.flags.js`
   - `{base}/assets/img/Kedim_Frame_0001.webp`
   - `{base}/assets/video/Logo_hareketli.mp4`
6. Re-run full device/browser/lifecycle matrix → update this report to PASS.

### Sign-off rule

v8.1 = **PASS** only when matrix cells are ✅ and behavior matches RC1 lab journeys (FirstPass → Soft Exit → Return → reverse as product-gated).

---

## Decision

**030 — WordPress Live Validation (blocked on deploy)**  
Live host probed; Experience Engine absent. Validation matrix blocked. Engine unmodified. Next: host deploy → resume matrix → v8.2 only after PASS.
