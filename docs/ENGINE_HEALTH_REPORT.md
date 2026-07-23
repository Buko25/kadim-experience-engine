# KADIM ENGINE HEALTH REPORT

Date: 2026-07-23

Status: Lab QA v7.0.2 PASS (Tests 10–12 closed); live WordPress/Astra staging is next

---

## Module Closure

| Area | Status |
|------|--------|
| Canvas + DPR | Complete |
| Story preload (sliding window) | Complete |
| Timeline / scroll scrub | Complete |
| Scene Manager (state machine) | Complete |
| Spatial mouse interaction | Complete |
| Resize / orientation | Complete |
| Hero Finished Event | Complete |

---

## Hero Finished Contract

- Trigger: `updateTimeline(progress)` when `progress >= 1`
- State: `PLAYING|PAUSED|READY` → `FINISHED`
- Global event: `kadim:hero:finished`
- Payload: `{ previous, current, progress: 1, frame, frameCount }`
- On FINISHED: spatial frozen, RAF loops cancelled; last frame kept on canvas
- FINISHED resize: one-shot sync redraw only (no spatial / no render loop)

---

## Regression Summary

| Test | Result |
|------|--------|
| Test 1 - Hero first open | PASS |
| Test 2 - Restart x10 | PASS |
| Test 3 - Resize debounce | PASS |
| Test 4 - Missing frame retry | PASS |
| Test 5 - Destroy / memory cleanup | PASS |
| Test 6 - Timeline scrubbing | PASS |
| Test 7 - Rapid scroll sliding window | PASS |
| Test 8 - Mobile orientation resize | PASS |
| Test 9 - Console zero errors | PASS |
| Test 10 - Spatial mouse (desktop) | PASS (v7.0.2 Lab QA) |
| Test 11 - progress=1 → FINISHED + event | PASS (v7.0.2 Lab QA; FirstPass) |
| Test 12 - FINISHED freezes RAF/spatial | PASS (v7.0.2 Lab QA) |

---

## Known Bugs

No active code-level Hero module bugs are known after the final handoff pass.

Resolved stabilization issues:

- `css/kadim.engine.css` was missing while WordPress loader enqueued it. The foundation stylesheet now exists.
- `KadimEvents.on()` did not provide a reliable unsubscribe path. EventBus now returns unsubscribe functions and supports wrapper-aware `off()`.
- Transition, Gallery, Core and Audio subscriptions now store unsubscribe handles for destroy-safe cleanup.
- Live handoff risk addressed: Hero now waits for confirmed final-frame draw before `kadim:hero:finished`.
- Live handoff risk addressed: Gallery prepares fullscreen underneath the still-visible black overlay before the overlay fades out.
- Live handoff risk addressed: Astra/WordPress header movement is isolated during Hero finalization and Gallery transition.

Remaining validation items:

- Lab QA Tests 10-12 closed in v7.0.2 (`docs/QA_REPORT_v702.md`).
- Gallery / Transition destroy-restart regression still needs a dedicated pass.
- Hostinger staging should verify iframe, video and audio paths with the real theme URL structure.
- Live WP retest should verify the first transition and stacked sticky journey on Astra.

---

## Technical Debt

- Sliding window radius is fixed at `15`; future responsive tuning may reduce radius on low-memory mobile devices.
- Hero frame URLs now resolve from configurable `storyConfig.assetBase` (lab: `../assets/img/`, WP default: `/kadim-engine/assets/img/`).
- Frame files on disk use prefix `Kedim_Frame_` (407 WebP). Rename to `Kadim_Frame_` only if assets are renamed; update `filePrefix` accordingly.
- Event documentation is still pending in `EVENTS.md`.
- Full browser/device QA should still be repeated after final WordPress theme integration.
- Bidirectional re-entry from FINISHED → PLAYING is intentionally not in the state machine; reverse scroll continuity is owned by Transition/Gallery later.

---

## Performance Notes

- Hero preload uses sparse caching with `maxConcurrentLoads: 4`.
- Initial interaction unlocks after `minimumFramesToStart: 20`.
- Resize and orientation changes are debounced at 200ms.
- Canvas DPR is capped at 2.
- Spatial mouse is disabled on mobile, reduced on tablet, full on desktop.
- FINISHED cancels render + spatial RAF to free GPU/CPU before Transition/Gallery work.
- FINISHED is now gated by final-frame readiness plus one RAF confirmation, trading a tiny delay for a stable visual handoff.

---

## Next Sprint Risks

- Transition module must listen to `kadim:hero:finished` as the primary handoff trigger.
- Scene transitions should call `KadimHero.destroy()` before DOM removal in AJAX/SPA navigation paths.
- Gallery integration should preserve the existing event-driven boundary.
- Final lab QA should cover Tests 10–12 before WordPress sign-off.
