# ROLLBACK PLAN — 7.3.0-rc1

## Goal

Restore last known-good Experience Engine without redesigning features.

## Triggers

- FirstPass / Soft Morph broken on staging
- Touch or scroll handoff regression vs validated devices
- Console / JS errors blocking gallery iframe
- Framing visibly wrong on Desktop/Tablet (parity broken)
- Host Boundary violation (World 2 trapped / FS stacking fail)

## Immediate actions (staging)

1. **Disable page mount** — remove/deactivate Experience section or shortcode so World 2 remains usable.
2. **Revert plugin/theme asset folder** to previous tagged release (e.g. last 7.2 validated build).
3. **Hard refresh / CDN purge** for `kadim-engine` JS/CSS.
4. Confirm `gallery.config.json` / PlayCanvas URL still valid for prior build.

## Code rollback

| Path | Action |
|------|--------|
| Git | `git checkout <previous-tag> --` engine tree or revert RC1 merge commit |
| WP | Replace `/kadim-engine/` directory with prior artifact |
| Flags-only incident | Keep RC1; set `KADIM_DEBUG` or leave quiet — flags do not change UX |

## Framing matrix

If someone applies Laptop 0.98 / Tablet 0.94:

1. Restore `FrameScaleApplied` laptop/tablet to `1.00`
2. Do **not** change Story / Timeline
3. Re-run Desktop + Tablet visual check

## Data / content

- No database migrations in this engine package
- PlayCanvas project is external — roll back engine host only unless iframe URL changed

## Verification after rollback

- [ ] FirstPass handoff
- [ ] Soft Exit
- [ ] Return FS
- [ ] Desktop/Tablet parity
- [ ] Node QA suites (if prior tag includes them)

## Communication

- Record incident + tag restored in Decision Log / Status
- Do not “hotfix redesign” under Feature Freeze — patch only if production-blocking
