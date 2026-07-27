# DEPLOYMENT CHECKLIST — 7.3.0-rc1

## Pre-flight

- [ ] Tag / branch for `7.3.0-rc1` recorded
- [ ] `KadimConstants.VERSION` = `7.3.0-rc1`
- [ ] Feature Freeze understood (no UX/responsive redesign on this branch)
- [ ] Framing matrix lock confirmed (no Laptop 0.98 / Tablet 0.94 apply)
- [ ] Node QA green locally:
  - [ ] `node test/hero-reverse.spec.js`
  - [ ] `node test/lab-qa-v702.spec.js`
  - [ ] `node test/lab-responsive-v72.spec.js`

## Host Boundary (Option B)

- [ ] `#kadim-experience-root` wraps World 1 only
- [ ] World 2 (WP/Elementor content) outside root
- [ ] `gallery-shell.html` structure unchanged (Freeze)
- [ ] PlayCanvas remains nested iframe
- [ ] Elementor = mount only (no experience logic)

## Assets

- [ ] Hero WebP sequence deployed (frame count matches `storyConfig`)
- [ ] `assets/video/Logo_hareketli.mp4` present for first-pass camouflage
- [ ] `gallery.config.json` points to production PlayCanvas URL
- [ ] Cache headers / CDN for frames validated

## WordPress enqueue

- [ ] `kadim-engine-loader.php` (or equivalent) loads **flags → log-gate → constants → …**
- [ ] Production: `KADIM_DEBUG` **undefined / false**
- [ ] Lab/test bed **not** enqueued on production pages
- [ ] CSS order: engine → gallery.transition → hero.scenes → responsive

## Smoke (staging URL)

- [ ] FirstPass: near-end preload → logo video → overlay fade when ready
- [ ] Observation cue only after camouflage gone (~3s lock)
- [ ] Soft Exit → WP content
- [ ] Return / soft fullscreen (no logo on re-entry)
- [ ] Hero reverse → Astra menu path (FirstPass)
- [ ] Desktop + Tablet framing identical to validated baseline
- [ ] Large/Small phone portrait breathing (0.91 / 0.87)
- [ ] Console quiet (no EMIT spam); errors still visible

## Sign-off

- [ ] Experience owner
- [ ] Frontend / WP owner
- [ ] Rollback plan reviewed (`docs/ROLLBACK_PLAN.md`)
