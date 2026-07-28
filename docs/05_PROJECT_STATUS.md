# PROJECT STATUS

Date: 2026-07-28

## Status
**v8.1.1 — Production polish landed; desktop OK — final experience matrix pending**

Live `/eserler/`: Bridge 1.0.2 + transition CSS polish (034). Desktop reportedly clean.  
**Next:** complete final experience / device tests (FirstPass → Gallery → Soft Exit → Stacked → WP).

Chat backup: `docs/chat-exports/2026-07-28-wp-integration-session.md`

Prior:
**v8.1.1 — Production polish: transition video + FS gallery strip (Decision 034)**

CSS-only in `kadim.gallery.transition.css` (deploy `/kadim-engine/css/`):
1. Transition video: beat Elementor `video{width:100%}` → restore 960px logo area  
2. FS Gallery: `100svh` parity + hide Hero while gallery-ready → no top Hero strip  

Prior:
**v8.1 — Live Production QA (audit) — Bridge 1.0.2 on `/eserler/`**

Report: `docs/WP_PRODUCTION_QA_FINAL.md`  
Live: Bridge **1.0.2** + boot/settle ✅ · quarantine CSS ❌ not in HTML · empty Elementor spacer 120px (by-design ignored in FirstPass fixed Hero)

Prior:
**v8.0.9 — Bridge Elementor first-layout settle (v1.0.2)**

Architecture accepted:

```text
WordPress → Kadim Experience Bridge → /kadim-engine/ (Runtime)
```

Plugin: `wp/kadim-experience-bridge/` · Docs: `docs/WP_BRIDGE_v1.md` · Decisions **031–033**

### Live layout RCA (2026-07-28 `/eserler/`)
- Runtime OK after settle; first paint: partial Hero + black band  
- Cause: canvas measured inside Elementor boxed flex **before** `kadim-hero-active` fixed viewport  
- Fix: Bridge **1.0.2** host CSS quarantine + post-init `resize` settle (Decision **033**)

### Hostinger next
1. Deploy Bridge **1.0.2** (`kadim-experience-bridge-1.0.2.zip`)  
2. Elementor container: Content Width **Full Width**, padding **0** (optional, CSS covers it)  
3. Hard-refresh `/eserler/` → first frame should fill without flash  
4. Resume v8.1 live matrix

### Release train
```
v8.0.7 Experience Bridge  ✅ v1.0.0
v8.0.8 Bridge Hero boot   ✅ v1.0.1
v8.0.9 Elementor layout   ✅ v1.0.2 (deploy pending)
v8.1 WP Live Validation   ⏳ after 1.0.2 on host
```
