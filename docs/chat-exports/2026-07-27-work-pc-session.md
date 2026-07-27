# Chat Export — Kadim Experience Engine (Work PC)

**Date:** 2026-07-27  
**Source:** agent-transcript `fe7278b9-b5ba-4d8d-a95e-c2c5e811d5a2`  
**Also:** `2026-07-27-work-pc-session.jsonl` (full machine transcript)

Cursor sohbetleri hesaba sync olmaz. Ev PC: `@docs/HANDOFF_CONTINUE.md` + bu dosya + `@docs/WP_STAGING_REPORT.md`.

---

## Session arc (özet)

### A — Touch routing regression (026d)
Manuel tablet: Hero merkez ölü, debug HUD/scrub çalışıyor.  
RCA: `.scene-card` hit-steal + `touch-action: none`.  
Fix: `pan-y`, scene-card `pointer-events: none`, lab scrub mouse-only.

### B — Hero cinematic framing (026e)
Portrait phone breathing; Desktop/Tablet 1.00.  
Matrix LOCKED (Laptop/Tablet targets reserved — not applied).

### C — Production Readiness v7.3 RC1 (027)
Feature Freeze · `KadimFlags` · log-gate · audit · release docs · tag `v7.3.0-rc1`.

### D — Git train (028)
`main` / `develop` / `release/v7.3.0-rc1` / tag.  
WordPress owns hosting · Experience Root owns runtime.

### E — WordPress Staging v8.0 (029)
Loader `KadimHost` bridge · `wp/` mount snippets · `WP_STAGING_REPORT.md`.  
Live staging checklist → Ev PC (v8.1).

---

## Key commits

| Hash | Message |
|------|---------|
| `bdfb852` | fix: 026c–026e lifecycle / touch / framing |
| `9b89ea6` | release: v7.3.0-rc1 (027–028) |
| *(follow-up)* | feat(wp): v8.0 staging host glue (029) |

---

## Evde devam prompt’u

```text
@docs/HANDOFF_CONTINUE.md @docs/WP_STAGING_REPORT.md @docs/05_PROJECT_STATUS.md
v8.0 staging host glue hazır; canlı WP staging checklist ve v8.1 validation’dan devam et.
Engine redesign yok — sadece entegrasyon.
```

---

## Decisions in this arc

025 · 025b · 026 · 026a · 026b · 026c · 026d · 026e · 027 · 028 · 029
