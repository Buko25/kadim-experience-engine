# Decision 039 — Live Hold (2026-07-29)

**For Cursor on any PC:** read this + `@docs/05_PROJECT_STATUS.md` + `@docs/04_DECISION_LOG.md` before proposing live playback changes.

## Decision

**No live production changes** for Hero/Bridge playback recovery right now.

## Why

Work PC re-ran the home-night bisect measure script against live `/eserler/`. Absolute BAD from home was **not** reproduced; live feels and measures **GOOD** vs gates. Relative gap to `a2f7354` remains but is below threshold.

## Do

- Multi-device / multi-network experience testing
- Log only **repeatable perceived** failures (device, browser, cold/warm, steps)

## Do not

- Deploy WIP from `aa2bd84` / Decisions 036–038 to live “just in case”
- Resume speculative playback recovery without a perceived, reproducible issue

## Evidence

`scripts/bisect-results/WORKPC_COMPARE_2026-07-29.json`
