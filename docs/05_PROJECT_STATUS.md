# PROJECT STATUS

Date: 2026-07-29

## Status
**v8.1.7 — LIVE HOLD (Decision 039) — no playback changes on production**

### Active policy (Cursor / any PC must follow)
1. **Do not deploy** Hero/Bridge playback WIP to live.
2. Continue **multi-device / multi-environment** experience tests only.
3. Open a fix track **only** when a **repeatable perceived** issue is logged.
4. Home-night bisect (`ff14d46` first-bad, Candidate A) remains **reference**, not a release mandate.

### Work PC re-measure (same script as home)
| Variant | Home night | Work PC now |
|---|---|---|
| `a2f7354` | GOOD lag 3 / NR 0% | GOOD lag 3 / NR 0% |
| `ff14d46` | BAD lag 77 / NR 18% | GOOD lag 22 / NR 8% |
| `2e755e7` | BAD lag 77 / NR 32% | GOOD lag 19 / NR 8% |
| Live deployed | — | GOOD lag 25 / NR 8% |

Evidence: `scripts/bisect-results/WORKPC_COMPARE_2026-07-29.json` · Decision **039**

Prior:
**v8.1.6 — Decision 038 experiments (WIP — cinematic NOT restored)**

`kadim.hero.js` only:
- Sticky in-flight (no window-slide abort; sticky band = radius+18)
- `ensureTargetHasSlot()` + farthest preempt when `dist > windowRadius`

Live measure (route-inject local hero on `/eserler/`):

| Metric | Before | After | Gate |
|---|---|---|---|
| Abort rate | 33.3% | **6.6%** | <10% ✅ |
| Target not ready | 73% | **8.6%** | <15% ✅ |
| Lag P95 | 322 | **38** | — |
| Long task max/sum | 220 / 776 | 743 / 3820 | worse (more completes) |
| Smoothness | not-cinematic | acceptable | — |

Deploy: `js/modules/kadim.hero.js` → `/kadim-engine/js/modules/`

Prior:
**v8.1.4 — Bridge 1.0.4 packaging fix (WP install)**

1.0.3 zip failed on Hostinger: Windows `Compress-Archive` wrote `\` paths; Linux WP could not see a valid plugin.  
**1.0.4** repacked with Unix `/` entries (same as working 1.0.1/1.0.2).

Package: `kadim-experience-bridge-1.0.4.zip` (repo root)

Prior:
**v8.1.3 — Release Blocker A/B (Lifecycle + BFCache)**

Decision **036**:
- Hero: `finish()` only from `READY|PLAYING|PAUSED` (stops LOADING spam)
- Bridge **1.0.3**: scroll ignores non-ready states; `pageshow` BFCache restore + manual scrollRestoration
- Lab: same scroll guard in `engine-test.html`

Deploy:
1. `js/modules/kadim.hero.js` → `/kadim-engine/js/modules/`
2. Bridge **1.0.3** zip → WP plugins

Verify:
- A: open experience, fast-scroll during Hero load → no `Cannot finish from: LOADING`
- B: leave page → Chrome Back → Hero viewport restored, WP not over Hero

Prior:
**v8.1.2 — Bug 3 Gallery FS mid-scroll alignment**

Click-to-FS while mid-scroll: align gallery root to viewport `(0,0)` before FLIP; restore prior `scrollY` on soft exit.  
File: `js/controllers/kadim.gallery.controller.js` only (Decision **035**).

Deploy: `js/controllers/kadim.gallery.controller.js` → `/kadim-engine/js/controllers/`

Prior:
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
