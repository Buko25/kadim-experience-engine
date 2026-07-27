# WORDPRESS STAGING REPORT — v8.0

**Date:** 2026-07-27  
**Baseline:** `v7.3.0-rc1` (Decisions **025–028**)  
**Branch:** `release/v7.3.0-rc1` / `develop` / `main`  
**Rule:** Integrate only — RC1 behavioral parity. No engine redesign.

---

## Integration status

| Area | Status | Notes |
|------|--------|-------|
| Package / tag | ✅ | `v7.3.0-rc1` |
| Host Boundary mount contract | ✅ Documented | `#kadim-experience-root` + World 2 outside |
| WP loader enqueue graph | ✅ | Flags → log-gate → constants → … → responsive |
| Dynamic base URI + `KadimHost` bridge | ✅ Integration | `kadim_engine_base_uri()`, `KADIM_ENGINE_URI`, filter |
| Elementor mount HTML | ✅ | `wp/kadim-elementor-mount.html` |
| Theme bootstrap snippet | ✅ | `wp/kadim-staging-bootstrap.php` |
| gallery.config.json | ✅ Present | Staging must confirm `frameUrl` + video path |
| Live staging URL smoke (Desktop→Android) | ⏳ **Pending on WP host** | This PC has no live WP staging session in-sprint |
| Device matrix checklist | ⏳ Pending | Run on staging URL (home / staging server) |

**Overall:** **Package + host glue READY for staging deploy.**  
**Full RC1 parity sign-off:** awaits live WordPress staging validation (v8.1).

---

## What was done (integration-only)

1. **`kadim-engine-loader.php`**
   - Resolves engine base URI (constant / theme / plugins_url / default `/kadim-engine/`)
   - Injects `window.KadimHost = { baseUri, configUrl, version }`
   - Unified cache-bust version `7.3.0-rc1` on enqueue
2. **Config / asset host hooks** (fallback-preserving)
   - Gallery + Transition `resolveConfigUrl` honor `KadimHost`
   - Transition `resolveAssetUrl` rewrites `/kadim-engine/...` when `KadimHost.baseUri` set
   - Lab `/test/` paths unchanged → RC1 lab parity
3. **`wp/` host snippets** for Elementor mount + bootstrap require

Runtime Story / SM / framing / touch / Observation **not** redesigned.

---

## Objectives checklist (prep vs live)

| Objective | Prep | Live WP |
|-----------|------|---------|
| 1 Mount cleanly | ✅ snippets + loader | ⏳ |
| 2 Lifecycle init | ✅ boot graph | ⏳ |
| 3 Assets + versioning | ✅ ver + KadimHost | ⏳ |
| 4 Responsive | ✅ same RC1 CSS/JS | ⏳ |
| 5 Fullscreen lifecycle | ✅ unchanged | ⏳ |
| 6 Gallery init | ✅ config bridge | ⏳ |
| 7 Story Engine startup | ✅ unchanged | ⏳ |

---

## Validation checklist (run on staging URL)

### Devices / orientation
- [ ] Desktop · Laptop · Tablet · iPhone · Android  
- [ ] Landscape · Portrait  

### Navigation
- [ ] Reload · Browser Back · Browser Forward · Page Refresh  
- [ ] Multiple Entry/Exit cycles  

### Assets
- [ ] `gallery.config.json` loads (Network 200)  
- [ ] Frame sequence (407 WebP)  
- [ ] Logo video `Logo_hareketli.mp4`  
- [ ] Fonts / audio (if enabled)  
- [ ] Lazy/windowed frame loads  
- [ ] Cache / `?ver=7.3.0-rc1`  

### WordPress host
- [ ] Elementor: root not wrapping World 2  
- [ ] iframe (PlayCanvas) sizing  
- [ ] Container / scroll isolation  
- [ ] `body` overflow during pin / FS  
- [ ] z-index (026b root 50 during FS; rails above)  
- [ ] safe-area  

---

## Remaining issues

1. **No live WP staging URL exercised in this work session** — parity not signed off yet.  
2. **Gallery shell injection** — lab uses `gallery-test-bed.js`; WP must include `css/gallery-shell.html` (or equivalent) into `#kadim-gallery-mount` without loading the test bed.  
3. **Hero `assetBase`** — lab sets `../assets/img/` in page script; WP theme must set production-relative base once (host config, not Story redesign).  
4. **Mixed legacy ver strings** were unified in loader; confirm CDN purge after first deploy.

---

## Known limitations

- PlayCanvas content is external (`frameUrl`); engine cannot fix iframe-origin bugs.  
- Feature Freeze: no Laptop 0.98 / Tablet 0.94 framing.  
- Lab HUD/scrub not shipped to WP (flags quiet).  
- Astra / Elementor theme CSS may still fight sticky — host CSS quarantine may be needed (WP adapts).

---

## Recommended fixes (host-side, next)

1. Deploy `kadim-engine/` under child theme **or** alias `/kadim-engine/` → package.  
2. `functions.php`: `require` `wp/kadim-staging-bootstrap.php` (+ optional `KADIM_ENGINE_URI`).  
3. Elementor: paste `wp/kadim-elementor-mount.html`; World 2 sections **below**, outside root.  
4. Inject gallery shell into `#kadim-gallery-mount` (PHP `file_get_contents` of `css/gallery-shell.html` Freeze).  
5. Set Hero asset base for WP in a tiny host inline script (paths only).  
6. Run full device checklist → fill v8.1 validation report.

---

## Deployment readiness

| Gate | Ready? |
|------|--------|
| RC1 tag recoverable | ✅ `v7.3.0-rc1` |
| Integration glue | ✅ |
| Staging server smoke | ⏳ |
| Production (v8.2) | ❌ after v8.1 |

**Verdict:** Safe to **deploy package to WordPress staging** and begin live checklist.  
**Not yet:** “full RC1 parity on WP” certificate — that is **v8.1**.

---

## Ev PC next steps

```text
1. git fetch --tags && git checkout release/v7.3.0-rc1   # or develop / main
2. Read docs/HANDOFF_CONTINUE.md + this report
3. Deploy package to staging theme/webroot
4. Run Validation Checklist above
5. Update this report checkboxes / open v8.1 Validation Decision
```
