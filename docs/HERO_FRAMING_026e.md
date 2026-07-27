# HERO CINEMATIC FRAMING POLISH — Decision 026e

**Date:** 2026-07-27  
**Type:** UX polish (not a bug fix)  
**Scope:** Portrait-phone Hero framing only  
**Forbidden:** Story Engine · Timeline · Frame sequence · Observation · Touch routing · State Machine · Fullscreen lifecycle · Gallery

---

## Observation

On small phones in portrait, the Hero fill (`cover`) felt slightly too tight — animation correct, but edge cropping ate more of the composition than desired. Goal: let the Hero **breathe** (~5–10% less visual zoom) without changing Desktop / Tablet look.

---

## Profile matrix

| Presentation profile | Target scale | **Production Applied (LOCKED)** | Notes |
|----------------------|-------------:|--------------------------------:|-------|
| Desktop              | 1.00         | **1.00**                        | Visual reference — frozen |
| Laptop               | 0.98         | **1.00**                        | Target **Reserved** — do not apply |
| Tablet               | 0.94         | **1.00**                        | **Validation parity** — do not apply 0.94 |
| Large Phone          | 0.91         | **0.91**                        | Portrait only |
| Small Phone          | 0.87         | **0.87**                        | Portrait only |

**v7.3 Feature Freeze (027):** this Applied matrix is LOCKED. Do not promote laptop/tablet targets.

---

## Integration into Responsive architecture

```
Breakpoints (constants)
    → KadimResponsive.resolveProfile(width, height)
        → profile.name + orientation
            → resolveHeroFrameScale(profile)
                → --kadim-hero-frame-scale on Experience Root / :root
                    → KadimHero.getHeroFrameScale()
                        → drawCoverImage: cover × frameScale
```

- **No device-model detection** — only existing fine bands (`small-phone`, `large-phone`, …) + orientation.
- Token: `--kadim-hero-frame-scale` (default `1`).
- CSS attribute fallbacks mirror Applied phone values before first JS sync.
- `getState().heroFrameScale` + `VIEWPORT_CHANGE.heroFrameScale` for lab/debug.
- Soft Morph quarantine (026a) unchanged — framing token is layout-only.

### Draw semantics

`frameScale < 1` draws the full story frame at `cover * frameScale` (centered). More source pixels remain visible → less edge crop; letterbox uses stage black (`#050505`). At `1.00`, behaviour matches prior full cover (+ existing spatial boost on desktop/tablet).

---

## Before / after (schematic)

![Before vs after Hero framing on portrait phone](assets/026e-hero-framing-before-after.png)

| Viewport | Expectation |
|----------|-------------|
| Desktop  | Identical to pre-026e |
| Tablet   | Identical to pre-026e |
| Large phone portrait | Slightly more breathing (~9%) |
| Small phone portrait | Noticeably less edge crop (~13%) |

Lab check: Chrome device mode → compare center crop of the same Hero frame at Desktop / iPad / large phone / small phone widths. Confirm `KadimResponsive.getState().heroFrameScale`.

---

## Files

| File | Change |
|------|--------|
| `js/core/kadim.constants.js` | `HeroPresentation` Target + Applied matrices |
| `js/modules/kadim.responsive.js` | `resolveHeroFrameScale`, CSS var sync, getState |
| `css/kadim.responsive.css` | Token + portrait phone attr fallbacks |
| `js/modules/kadim.hero.js` | `getHeroFrameScale` + framed `drawCoverImage` |
| `test/lab-responsive-v72.spec.js` | 026e contract asserts |

---

## Validation (Node)

`hero-reverse` · `lab-qa-v702` · `lab-responsive-v72` (includes 026e).
