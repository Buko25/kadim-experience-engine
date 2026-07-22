# COMPLETION ROADMAP

Date: 2026-07-14

Goal: reach production-ready WordPress deployment without drifting from the frozen architecture.

---

## Phase 1 - Production Stabilization

Status: Completed for code pass; live retest required

- Verify EventBus unsubscribe behavior in lab.
- Confirm `KadimEvents.off()` removes wrapped callbacks.
- Confirm Core, Transition, Gallery and Audio leave no dead listeners after `destroy()`.
- Confirm `css/kadim.engine.css` loads in WordPress and does not conflict with theme CSS.

Exit criteria:

- Restart/destroy test passes for Hero, Transition, Gallery and Audio.
- Console remains error-free.
- No missing CSS/JS asset in browser network panel.

---

## Phase 2 - Hero Final QA

Status: Pending

- Test 10: Spatial mouse interaction on desktop.
- Test 11: `progress=1` moves Hero to `FINISHED` and emits `kadim:hero:finished`.
- Test 12: FINISHED state freezes render/spatial RAF loops while keeping the final frame visible.

Exit criteria:

- Update `docs/ENGINE_HEALTH_REPORT.md` Tests 10-12 from PENDING to PASS.

---

## Phase 3 - Transition / Gallery Regression

Status: **Blocked on Scenario v2 coding** — see `07_EXPERIENCE_SCENARIO.md`

- Validate near-end preload (`kadim:hero:near-end` → hidden iframe).
- Validate first pass: finished → blur + Logo_hareketli → Hero slide-out → Gallery under overlay → fade when video∧ready.
- Validate PlayCanvas splash never visible.
- Validate mandatory gallery lock, then insistent down → soft exit → WP/footer.
- Validate up re-entry fullscreen **without** logo/video.
- Validate insistent up → Hero reverse + Astra near frame 0.
- Validate destroy/restart without duplicate listeners.

Exit criteria:

- Lab E2E matches Scenario v2; live WP retest passes.

---

## Phase 4 - WordPress Staging

Status: Next

- Verify loader paths under the real theme/domain.
- Verify `gallery.config.json` path and iframe target.
- Verify transition video path.
- Verify optional ambient audio path.
- Verify Hostinger cache/CDN behavior with 407 WebP frames.
- Verify Astra header hide/show does not move the locked Hero or black transition viewport.

Exit criteria:

- No 404 for engine assets.
- Hero, Transition, Gallery and Audio work through the full user journey.

---

## Phase 5 - Sign-off

Status: Pending

- Update `docs/05_PROJECT_STATUS.md`.
- Update `docs/ENGINE_HEALTH_REPORT.md`.
- Update `docs/04_DECISION_LOG.md`.
- Keep legacy reference files marked as reference-only.

Exit criteria:

- Project can be resumed from docs without hidden assumptions.
