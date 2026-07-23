# COMPLETION ROADMAP

Date: 2026-07-23

Goal: ship production WordPress release without breaking Architecture Freeze **or** the UX Manifest (`09_UX_MANIFESTO.md`).

## Release train (master)

| Version | Focus | Status |
|---------|--------|--------|
| **v7.0.2** | Lab QA | ✅ PASS |
| **v7.0.3** | Cleanup Wave 1 (SAFE) | ✅ done |
| **v7.1** | UX A→B→C Review→C Polish (C1+C2+C5+C6+C7) | ✅ complete |
| **v7.2** | Responsive — **after** embed architecture decision | ⏳ Review: `EMBEDDED_ARCHITECTURE_REVIEW_v72.md` |
| **v7.2** | Responsive | Pending |
| **v7.3** | Performance *(must not break UX contract)* | Pending |
| **v8** | WordPress staging / theme host | Pending |
| **v9** | Release sign-off | Pending |

---

## v7.1 — UX (under Manifest)

**Phase A — Manifest Integration (docs only)** ✅  
- `09_UX_MANIFESTO.md` = highest UX contract  
- Align Vision / Philosophy / Scenario / State / Index / Status  
- Decision **024**

**Phase B — Beautify running experience** (code OK; lifecycle frozen)  
- Feedback during 3s observation (do **not** shorten)  
- Honest exit affordances (rail / Esc)  
- Click-to-FS discoverability on Return  
- Lab copy = First / Return (no auto-FS / no reverse promises)  
- Gate: existing lab suites stay green  

**Out of v7.1:** reverse removal, CSS foundation merge, WP, Architecture Freeze breaks.

---

## v7.0.3 — Cleanup (closed)

Wave 1 SAFE removals complete. VERIFY bucket deferred; reverse removal only via product decision (Manifest §3).

---

## Historical phases (pre–release-train)

### Phase 1 - Production Stabilization → live retest in **v8**
### Phase 2 - Hero Final QA → ✅ v7.0.2
### Phase 3 - Transition / Gallery → lab ✅; headed polish **v7.1 B**; WP **v8**
### Phase 4 - WordPress → **v8**
### Phase 5 - Sign-off → **v9**
