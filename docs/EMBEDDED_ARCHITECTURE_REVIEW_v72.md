# EMBEDDED ARCHITECTURE REVIEW — v7.2 Direction

**Date:** 2026-07-23 (review) · **Accepted:** 2026-07-24  
**Status:** **APPROVED** — Option B · formal contract: `HOST_BOUNDARY_CONTRACT.md` (Decision **025** / **025b**)  
**Baseline:** v7.1 stable desktop reference · `8ffd1df`  
**UX authority:** `09_UX_MANIFESTO.md`  
**Existing WP stance:** `14_WORDPRESS_BOUNDARY.md`, `23_WORDPRESS_INTEGRATION.md`, `kadim-engine-loader.php`

---

## 1. Executive Summary

Kadim is no longer “a WordPress page with effects.” It is an **Experience Engine** that WordPress **hosts**. Elementor / Astra / future WooCommerce form a **second world** (normal content). Those worlds must share **one continuous scroll** after Soft Exit (Manifest / Return Experience), but they must not share CSS/JS ownership.

**Hard constraint (non-negotiable):**  
After Hero + Gallery Soft Exit, the user continues scrolling into **completely normal WordPress content** in the **same scroll timeline**. Any embedding that breaks unified document scroll fails the UX contract.

**Decision (approved 2026-07-24):**  
Adopt a **Hardened Same-Document Host Boundary** — not a full-engine iframe, not a full Shadow DOM app. Binding contract: `HOST_BOUNDARY_CONTRACT.md`.

| Layer | Approach |
|-------|----------|
| Document scroll | **Native** (one `window` / one page) |
| Engine mount | Sealed root `#kadim-experience-root` (Elementor only places the mount) |
| Engine CSS/JS | Prefixed, layered, enqueue-isolated; **no Elementor widgets inside the root** |
| PlayCanvas | Keep **nested iframe** (already isolated Scene Launcher) |
| WP World 2 | Starts **below** the sealed root — Astra/Elementor own that DOM only |

Full-engine **iframe** maximizes CSS/JS isolation but **fails or heavily taxes** continuous scroll + sticky + Soft Exit → WP. **Shadow DOM** for the whole engine conflicts with sticky/fixed, fullscreen, and nested PlayCanvas. Use them only as **surgical** tools later, not as the primary host model.

Responsive (v7.2+) and WP staging (v8) should assume this boundary first; breakpoint work without a host model will be rework.

---

## 2. Two Worlds Model

```
┌─────────────────────────────────────────────────────────┐
│  WordPress Host (Astra + Elementor shell)               │
│                                                         │
│  ┌─ WORLD 1: Kadim Experience Engine ─────────────────┐ │
│  │  Sealed root                                         │ │
│  │  Hero · frames · camouflage · Observation · Soft Exit│ │
│  │  Stacked sticky · Gallery morph · KadimPhase         │ │
│  │  PlayCanvas ──(iframe)── Scene Launcher              │ │
│  └──────────────────────────────────────────────────────┘ │
│                         ↓ same page scroll                 │
│  ┌─ WORLD 2: Normal WordPress content ────────────────┐ │
│  │  Elementor widgets · text · images · forms · footer  │ │
│  │  Future WooCommerce · Astra chrome                   │ │
│  └──────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

**Philosophy alignment:** Engine owns experience runtime. WP embeds and continues. Interference minimized by **DOM ownership**, not by pretending WP and the engine are one widget tree.

---

## 3. Options Under Review

| ID | Strategy | One-line |
|----|----------|----------|
| **A** | Native DOM (current path) | Engine scripts/styles in page; mount inside Elementor HTML/shortcode |
| **B** | Hardened same-document container | Native scroll + sealed root + CSS/JS firewall (recommended) |
| **C** | Shadow DOM (full engine) | Engine in shadow root for style isolation |
| **D** | Full-engine iframe | Entire experience in child browsing context |
| **E** | Hybrid | Light DOM for scroll/sticky shell; shadow/iframe only for hostile subtrees |
| **F** | Dedicated WP template / blank canvas | Engine page template with minimal Astra/Elementor chrome |

PlayCanvas is **already** an iframe (Scene Launcher). That is orthogonal and should remain.

---

## 4. Architecture Comparison Matrix

Scores: **1–5** (5 = best for Kadim’s constraints). Weight Manifest scroll continuity heavily.

| Criterion | A Native | B Hardened | C Shadow | D iframe | E Hybrid | F Template |
|-----------|----------|------------|----------|----------|----------|------------|
| CSS isolation | 2 | **4** | 5 | 5 | **4** | 3 |
| JS isolation | 2 | **4** | 3 | 5 | **4** | 3 |
| Event handling | 4 | **4** | 2 | 2 | 3 | 4 |
| Scroll sync → WP | **5** | **5** | 2 | 1 | **5** | 4 |
| Sticky / Soft Exit | **5** | **5** | 2 | 1 | **5** | 4 |
| PlayCanvas compat | 4 | **4** | 2 | 3 | **4** | 4 |
| Fullscreen (FS morph) | **4** | **4** | 2 | 3 | **4** | 4 |
| Performance | **4** | **4** | 3 | 2 | 3 | 4 |
| SEO (hero content) | 3 | 3 | 2 | 1 | 3 | 3 |
| Accessibility | **4** | **4** | 3 | 2 | 3 | 4 |
| WordPress compat | **5** | **5** | 3 | 3 | 4 | 4 |
| Elementor compat | 3 | **4** | 2 | 3 | **4** | 2 |
| Astra compat | 3 | **4** | 2 | 3 | **4** | 3 |
| Maintainability | 3 | **4** | 2 | 3 | 3 | 3 |
| Future extensibility | 3 | **5** | 3 | 4 | **5** | 3 |
| Manifest continuity | **5** | **5** | 2 | 1 | **5** | 4 |
| **Weighted fit** | Medium | **Best** | Poor | Poor* | Strong | Niche |

\*Unless rebuilt as scroll-proxy theatre (high cost, high fragility).

---

## 5. Pros / Cons by Option

### A — Native DOM (status quo direction)
**Pros:** Matches today’s lab/WP loader; sticky + Soft Exit → content natural; lowest migration cost.  
**Cons:** Astra/Elementor global CSS/JS can collide (`transform`, `overflow`, `z-index`, lazyload, smooth-scroll plugins). Future theme updates are unmanaged risk.  
**Verdict:** Acceptable short-term host; **insufficient** as the long-term contract without hardening.

### B — Hardened Same-Document Host Boundary *(recommended)*
**Pros:** Preserves Manifest scroll; keeps PlayCanvas iframe; clear ownership (`#kadim-experience-root`); CSS `@layer` / prefix / containment; Elementor used only as **mount stub**; engine enqueue stays independent (`kadim-engine-loader.php`).  
**Cons:** Not perfect isolation (same `window`); requires discipline (no Elementor widgets inside root); still needs Astra body-class coexistence (`kadim-*` already used).  
**Verdict:** Best balance of **isolation vs cinematic continuity**.

### C — Full Shadow DOM
**Pros:** Strong style encapsulation.  
**Cons:** `position: sticky` / `fixed` across shadow boundaries is unreliable; fullscreen + FLIP morph harder; nested PlayCanvas iframe + shadow is painful; events/retargeting complexity; a11y tooling weaker.  
**Verdict:** **Not** for the whole engine. Optional later for small chrome islands only.

### D — Full-engine iframe
**Pros:** Maximum CSS/JS isolation from Elementor/Astra; versionable “app URL.”  
**Cons:** **Breaks unified page scroll** into WP World 2 unless parent scroll is faked (postMessage, height mirroring, scrolljacking) — expensive and anti-cinematic; sticky hero across iframe edge fails; Soft Exit → Elementor content becomes a **navigation** or **scroll bridge hack**; double iframe (engine + PlayCanvas) hurts perf/focus (Esc lessons from v7.1). SEO for in-engine copy weaker.  
**Verdict:** Reject as primary model for Kadim’s Manifest. Revisit only if product accepts “experience page” then “content page” as **two URLs**.

### E — Hybrid (light DOM shell + surgical isolation)
**Pros:** Scroll/sticky/morph in light DOM; hostile third-party or future widgets can be iframed/shadowed; aligns with current PlayCanvas iframe.  
**Cons:** Two encapsulation stories to document; easy to over-engineer.  
**Verdict:** Compatible with **B**; treat as evolution path, not v7.2 day-one rewrite.

### F — Dedicated blank / engine template
**Pros:** Less Astra chrome during First Experience; cleaner `body` classes.  
**Cons:** Still need World 2 content below or on another template; Elementor editors fight blank templates; does not by itself solve CSS isolation.  
**Verdict:** Useful **hosting mode** on top of **B**, not a substitute.

---

## 6. Risk Assessment

| Risk | If ignored | Mitigation under B |
|------|------------|--------------------|
| Elementor CSS leaks into hero/gallery | Broken sticky, opacity, z-index | Sealed root + CSS layers + “no widgets inside root” rule |
| Astra header / smooth scroll | Viewport jump during First Experience | Existing `kadim-hero-*` body classes; document as host contract |
| Theme/plugin updates | Regressions after WP update | Engine versioned assets; smoke suite on staging (v8) |
| Full-engine iframe chosen for “safety” | Manifest scroll broken | Gate: any host change must demo Soft Exit → WP content continuous scroll |
| Shadow for whole app | Sticky/FS morph regressions | Forbid full-engine shadow |
| PlayCanvas focus (Esc) | Already learned in v7.1 | Keep Soft Exit strip primary; parent focus helpers |
| Responsive before host model | Duplicate responsive work | **Define B before v7.2 breakpoints** |

---

## 7. Recommended Architecture

### Name
**Hardened Same-Document Host Boundary (Option B), with Hybrid (E) as optional evolution.**

### Contract
1. **One document, one scroll.** World 1 then World 2 vertically.  
2. **Mount only:** Elementor (or PHP template) inserts an empty host node / shortcode — not the experience DOM tree.  
3. **Engine owns** everything under `#kadim-experience-root` (or equivalent), including gallery shell injection.  
4. **PlayCanvas remains iframe** (Scene Launcher — Architecture Freeze).  
5. **WP owns** everything below the root (Elementor sections, footer, Woo later).  
6. **No Elementor widgets inside the sealed root.**  
7. **Enqueue** via `kadim-engine-loader.php` (or successor) — not Elementor custom CSS/JS panels.  
8. **CSS firewall:** engine styles scoped; prefer `@layer kadim` / prefix; contain layout where safe (`contain: layout` carefully — test sticky).  
9. **JS firewall:** no dependency on Elementor frontend API; listen only to `window` scroll/resize and Kadim events.  
10. **Escape hatch:** if a future third-party block must sit mid-experience, isolate **that block** (iframe/shadow), never the whole engine.

### Non-goals for this recommendation
- Rewriting PlayCanvas hosting  
- Moving to SPA router  
- Splitting First/Return across two URLs  

---

## 8. Migration Complexity

| From → To | Effort | Notes |
|-----------|--------|-------|
| Today (loose native) → **B** | **Low–Medium** | Mostly mount rules, CSS layering, Elementor stub, docs; runtime mostly unchanged |
| Today → **D** full iframe | **Very High** | Scroll bridge redesign; Manifest risk |
| Today → **C** full shadow | **High** | Sticky/FS morph rewrite risk |
| **B** → **E** surgical hybrid | **Low** | Add isolation per hostile subtree |
| **B** + **F** blank template | **Low–Medium** | Theme template work in v8 |

**v7.2 implication:** Implement **responsive inside B’s sealed root**, not “responsive Elementor columns wrapping the engine.”

---

## 9. Responsive Implications

| Host model | Responsive approach |
|------------|---------------------|
| **B (recommended)** | Breakpoints owned by engine CSS under sealed root; mobile rotate overlay already engine-owned; Astra breakpoints must not redefine `#kadim-*` |
| **D iframe** | Dual responsive (parent + child); height negotiation hell |
| **C shadow** | `min-width` / `vh` quirks; weaker tooling |
| Elementor-driven responsive | **Avoid** for World 1 — Elementor should only stack World 2 sections |

**Rule for v7.2:** Responsive = **engine viewport contract**, not Elementor device modes applied to the cinematic root.

---

## 10. Future Compatibility

| Future need | Under B |
|-------------|---------|
| WooCommerce below experience | Natural — World 2 |
| Multi-language | WP host; engine strings/config separate |
| Second experience page | Second mount + same engine package |
| Headless / non-WP host | Possible — engine already WP-agnostic at core |
| Stronger isolation later | Add **E** for specific threats; keep scroll shell native |
| Analytics / GTM | Parent page; engine emits STATUS/events |

---

## 11. Decision Gate (human)

Before any v7.2 Responsive coding:

- [x] Accept **Option B** as host architecture  
- [x] Reject **full-engine iframe (D)** unless product accepts two-page UX  
- [x] Reject **full-engine Shadow DOM (C)**  
- [x] Confirm Elementor role = **mount stub only**  
- [ ] Schedule v8 WP staging against sealed-root contract  
- [ ] v7.2 Phase A — Responsive Experience Planning under `HOST_BOUNDARY_CONTRACT.md`

**This review does not change Architecture Freeze internals** (modules, gallery-shell, PlayCanvas ownership). It defines the **embedding boundary** around them.

---

## 12. Sign-off

| Item | Status |
|------|--------|
| Analysis only | ✅ |
| No code / no responsive / no architecture code change | ✅ |
| Blueprint for v7.2+ embedding | ✅ this file |
| Option B accepted | ✅ 2026-07-24 |
| Formal contract | ✅ `HOST_BOUNDARY_CONTRACT.md` (025b) |
| Next | v7.2 Phase A — Responsive Experience Planning |

*Decision **025** APPROVED · Contract **025b** · Model: **Hardened Same-Document Host Boundary (B)***
