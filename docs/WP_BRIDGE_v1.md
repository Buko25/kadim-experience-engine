# Kadim Experience Bridge v1.0.2

**Decision:** 031 + 032 + 033  
**Date:** 2026-07-28  
**Role:** WordPress ↔ Experience Engine host bridge only

---

## Evaluation of the proposed architecture

| Proposal | Verdict |
|----------|---------|
| Engine stays at `public_html/kadim-engine/` | ✅ Matches Host Boundary Option B |
| Plugin is not the Engine | ✅ Required |
| Thin `require` of `kadim-engine-loader.php` | ✅ |
| Shortcode mount instead of raw HTML widget | ✅ Adopted (full mount + gallery shell) |
| Read-only Tools health page (no settings) | ✅ Adopted |
| Name **Bridge** over Loader | ✅ Adopted |
| Empty `<div id="kadim-experience-root">` only | ❌ Insufficient — needs Hero canvas + gallery shell |

**Accepted model:**

```text
WordPress → Kadim Experience Bridge → Experience Engine (/kadim-engine/)
```

---

## Install on Hostinger

1. Engine package already at `public_html/kadim-engine/` (deploy-fixed ZIP).  
2. Upload plugin folder to:

```text
wp-content/plugins/kadim-experience-bridge/
```

   (from repo `wp/kadim-experience-bridge/` or plugin ZIP)

3. WP Admin → Plugins → activate **Kadim Experience Bridge**  
4. Experience page → shortcode widget:

```text
[kadim_experience]
```

5. Place normal Elementor/World 2 content **after** the shortcode.  
6. Tools → **Kadim Experience** → confirm Status READY.

Optional `wp-config.php` (usually unnecessary if defaults apply):

```php
define('KADIM_ENGINE_PATH', ABSPATH . 'kadim-engine/');
define('KADIM_ENGINE_URI', home_url('/kadim-engine'));
// define('KADIM_DEBUG', true); // staging only
```

---

## What the Bridge does

* Defines path/URI constants for `/kadim-engine/`  
* Requires `kadim-engine-loader.php` (enqueue + `KadimHost`)  
* `[kadim_experience]` → sealed root + canvas + injected `gallery-shell.html`  
* **Production Hero boot (1.0.1):** after `kadim-hero`, lab-parity `init` → `kadim:hero:ready` → `start` + FirstPass scroll→timeline  
* **Elementor layout quarantine (1.0.2):** neutralize boxed padding/`--content-width` around mount; post-init double-rAF + `load` settle calls `hero.resize()`  
* Admin notice if package missing  
* Tools health: loader, config, frames, CSS, JS, shell, video, version, host bridge  

### Why boot lives in Bridge (not bootstrap.js)

`kadim.bootstrap.js` only starts `KadimEngine` and emits `ENGINE_READY`.  
`KadimHero.init()` is host-owned (lab `bootHero`). Without it, no frame preload and the canvas stays black.

### Why first-layout settle lives in Bridge

`init()` sizes the canvas from `#hero-stage` **before** `kadim-hero-active` (fixed full viewport).  
Elementor `.e-con` boxed flex (`--content-width` ≤1140px, default padding) shrinks that first measure → partial Hero + black band until a later resize. Host settle + wrapper CSS; Engine untouched.  


## What it never does

* Story / Hero / Gallery / Soft Morph / Observation / Touch / framing changes  
* Settings UI that reconfigures runtime  
* Delete `/kadim-engine/` on uninstall  

---

## Files

```text
wp/kadim-experience-bridge/
  kadim-experience-bridge.php
  uninstall.php
  readme.txt
  includes/
    class-kadim-bridge-health.php
    class-kadim-bridge-shortcode.php
    class-kadim-bridge-admin.php
```
