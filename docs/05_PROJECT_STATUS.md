# PROJECT STATUS

Date: 2026-07-22

## Status
**v7.0.1 — Stacked gallery→hero handoff** (Decision 021a)

### Behavior
1. **FIRST_PASS:** camouflage → FS + 3s → soft center exit
2. Soft exit → `KadimPhase.enterStacked()`
3. **STACKED:** sticky hero scrub; gallery below
4. **Handoff fix:** FirstPass `#scroll-track` spacer neutralized in stacked mode (`height: 0`)

### Tests
```
node test/hero-reverse.spec.js
```
