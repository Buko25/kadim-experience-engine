# WORDPRESS STAGING REPORT — v8.0 → v8.1

**Updated:** 2026-07-28 (v8.1 live probe)  
**Baseline:** `v7.3.0-rc1` + host glue `a6038fa`  
**Live validation detail:** `docs/WP_VALIDATION_REPORT.md`

---

## Integration status

| Area | Status | Notes |
|------|--------|-------|
| Package / tag | ✅ | `v7.3.0-rc1` |
| Host Boundary mount contract | ✅ Documented | `#kadim-experience-root` + World 2 outside |
| WP loader enqueue graph | ✅ In repo | Flags → … → responsive |
| Dynamic base URI + `KadimHost` | ✅ In repo | Needs live enqueue to prove |
| Elementor mount HTML | ✅ | `wp/kadim-elementor-mount.html` |
| Theme bootstrap snippet | ✅ | `wp/kadim-staging-bootstrap.php` |
| gallery.config.json (repo) | ✅ | |
| **Live `/kadim-engine/*` on host** | ❌ **404** | Package **not deployed** on `kadimmuhabbetler.com.tr` |
| Homepage Experience Root | ❌ | 0 markers in HTML |
| Device matrix | ⛔ Blocked | See WP_VALIDATION_REPORT |

**Overall:** Host glue ready in Git. **Live staging deploy missing → v8.1 cannot sign parity.**

---

## Live probe summary (v8.1)

Probed `https://kadimmuhabbetler.com.tr/` (Astra/Woo homepage):

- Site 200 ✅  
- `kadim-engine` scripts/DOM ❌  
- `/kadim-engine/gallery.config.json` ❌ 404  
- Theme/plugin alternate paths ❌ 404  
- `staging.` subdomain ❌ unreachable  

Cause bucket: **Hosting / Asset delivery / Configuration** — not Engine.

---

## Objectives checklist

| Objective | Prep (repo) | Live WP |
|-----------|-------------|---------|
| 1 Mount cleanly | ✅ | ❌ not present |
| 2 Lifecycle init | ✅ | ⛔ |
| 3 Assets + versioning | ✅ | ❌ 404 |
| 4 Responsive | ✅ | ⛔ |
| 5 Fullscreen lifecycle | ✅ | ⛔ |
| 6 Gallery init | ✅ | ⛔ |
| 7 Story Engine startup | ✅ | ⛔ |

---

## Validation checklist (still required after deploy)

### Devices / orientation
- [ ] Desktop · Laptop · Tablet · iPhone · Android  
- [ ] Landscape · Portrait  

### Navigation
- [ ] Reload · Browser Back · Browser Forward · Page Refresh  
- [ ] Multiple Entry/Exit cycles  

### Assets
- [ ] `gallery.config.json` Network 200  
- [ ] Frame sequence WebP  
- [ ] Logo video  
- [ ] Cache `?ver=7.3.0-rc1`  

### WordPress host
- [ ] Elementor root isolation  
- [ ] iframe sizing  
- [ ] scroll / overflow / z-index / safe-area  

---

## Remaining issues

1. **Critical:** Deploy engine package to WP host (web-root `/kadim-engine/` or theme + `KADIM_ENGINE_URI`).  
2. Require loader from `functions.php`.  
3. Mount Elementor page + gallery shell injection.  
4. Set Hero `assetBase` for WP paths.  
5. Re-run v8.1 matrix → flip this report + `WP_VALIDATION_REPORT.md` to PASS.

---

## Known limitations

Unchanged from v8.0: PlayCanvas external, Feature Freeze, lab HUD not in WP, Astra sticky risk after mount.

---

## Deployment readiness

| Gate | Ready? |
|------|--------|
| RC1 tag | ✅ |
| Integration glue (Git) | ✅ |
| Staging server has package | ❌ |
| v8.1 parity sign-off | ❌ |
| Production v8.2 | ❌ **NO-GO** |

**Verdict:** Do **not** claim RC1 parity on WordPress until deploy + matrix PASS (`WP_VALIDATION_REPORT.md`).

---

## Deploy checklist (unblock v8.1)

```text
1. Deploy package from Git (main / release/v7.3.0-rc1 @ a6038fa+)
2. functions.php → require wp/kadim-staging-bootstrap.php
3. Optional: define('KADIM_ENGINE_URI', get_stylesheet_directory_uri().'/kadim-engine');
4. Elementor: wp/kadim-elementor-mount.html — World 2 outside root
5. Inject css/gallery-shell.html into #kadim-gallery-mount
6. Set Hero assetBase for WP
7. Verify Network 200: gallery.config.json, kadim.flags.js, frame 0001, logo video
8. Re-run WP_VALIDATION_REPORT matrix → PASS before v8.2
```
