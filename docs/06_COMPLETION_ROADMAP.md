# COMPLETION ROADMAP

Date: 2026-07-23

Goal: ship production WordPress release without breaking Architecture Freeze.

## Release train (master)

| Version | Focus | Status |
|---------|--------|--------|
| **v7.0.2** | Lab QA | ✅ PASS |
| **v7.0.3** | Cleanup (Plan Faz 5 budama) | ✅ Wave 1 SAFE done |
| **v7.1** | UX polish (Scenario v7 feel) | ← NEXT |
| **v7.2** | Responsive | Pending |
| **v7.3** | Performance | Pending |
| **v8** | WordPress staging / theme host | Pending |
| **v9** | Release sign-off | Pending |

WordPress entegrasyonu **v8**’e kaydırıldı (eski Phase 4 “Next” burada geçerli değil).

---

## v7.0.3 — Cleanup (scope)

- Remove / quarantine Stacked’te ölü FirstPass reverse paths (`enterHeroReverse` early-return ormanı)
- Simplify `handleScrollBridge` (stacked: FS soft-exit only)
- Drop deprecated aliases where safe (`enableStackedMode` thin alias review)
- Keep SharedKernel + soft FS morph + `KadimPhase` ownership
- **Do not** touch gallery-shell, PlayCanvas, or lifecycle split architecture
- Exit: Lab QA suites still green; Decision Log entry

---

## Historical phases (pre–release-train)

### Phase 1 - Production Stabilization
Status: Completed for code pass; live retest in **v8**

### Phase 2 - Hero Final QA
Status: **Completed** (v7.0.2)

### Phase 3 - Transition / Gallery Regression
Status: Lab contracts PASS (v7.0.2); headed polish in **v7.1** / WP proof in **v8**

### Phase 4 - WordPress Staging → now **v8**
### Phase 5 - Sign-off → now **v9**
