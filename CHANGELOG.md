# CHANGELOG

All notable changes to Kadim Experience Engine.

## [Unreleased] — v8.1 WordPress Validation

### Pending
- Live staging device / navigation checklist sign-off

## [8.0.0-staging-prep] — 2026-07-27

### Integration only (Decision 029)
- WP loader: dynamic base URI + `KadimHost` bridge + unified `7.3.0-rc1` asset ver
- Gallery/Transition honor `KadimHost` for config/assets (lab defaults unchanged)
- `wp/kadim-elementor-mount.html` + `wp/kadim-staging-bootstrap.php`
- `docs/WP_STAGING_REPORT.md` — live smoke pending

## [Unreleased] — v8 WordPress Staging

### Production readiness
- Feature Freeze declared — no new UX / animation / responsive redesign
- Production feature flags (`js/core/kadim.flags.js`) + console log gate (`kadim.log-gate.js`)
- WP loader enqueues flags first; optional `KADIM_DEBUG` for staging STATUS/VERBOSE
- Lab enables full debug flags in `engine-test.html` (reversible)
- Hero framing production matrix **LOCKED** (Desktop/Tablet 1.00; phones 0.91 / 0.87)
- Release engineering docs: audit, notes, deploy, rollback, architecture closure, readiness report

### Docs
- `docs/PRODUCTION_AUDIT.md`
- `docs/RELEASE_NOTES.md`
- `docs/DEPLOYMENT_CHECKLIST.md`
- `docs/ROLLBACK_PLAN.md`
- `docs/ARCHITECTURE_CLOSURE_v73.md`
- `docs/PRODUCTION_READINESS_REPORT.md`

## [7.2.x] — 2026-07

### Responsive & polish (Decision train 026 → 026e)
- **026** Experience Root responsive Phase A
- **026a** Soft Morph quarantine (Responsive must not own FLIP geometry)
- **026b** Experience Root stacking during fullscreen (`z-index: 50`, keep isolation)
- **026c** Observation deferred until camouflage gone; touch post-finish handoff
- **026d** Touch input routing (`pan-y`, scene-card hit-through, lab mouse-only scrub)
- **026e** Hero cinematic framing profiles (portrait phones breathe)

### Host architecture
- **025 / 025b** Option B Hardened Same-Document Host Boundary + contract

## [7.1.x] — 2026-07

- UX Manifest polish, cinematic Phase C (easing / breath / soft-enter)
- Experience clarity (Observation cue, Soft Exit copy, Return chip)

## [7.0.x] — 2026-07

- Lab QA harness, cleanup waves, reverse scrub contracts
- Stacked gallery ↔ hero handoff (021a lineage)

## [1.0.0-alpha] — 2026-06-30

- Genesis event-driven engine bootstrap
