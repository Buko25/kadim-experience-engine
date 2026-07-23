# PROJECT STATUS

Date: 2026-07-23

## Status
**v7.0.3 — Cleanup Wave 1 PASS** (baseline v7.0.2 / `0e042d8`)

### Release train (locked)
```
v7.0.2 QA          ✅ done
    ↓
v7.0.3 Cleanup     ✅ Wave 1 (SAFE) done → ready for v7.1
    ↓
v7.1   UX          ← NEXT
    ↓
v7.2   Responsive
    ↓
v7.3   Performance
    ↓
v8     WordPress
    ↓
v9     Release
```

### Cleanup Wave 1 (SAFE only)
Removed with **no lifecycle / FirstPass / Stacked / reverse / CSS changes**:
- Empty `index.html` stubs (6)
- `enableStackedMode` / `isStackedMode` aliases
- `slideOutForGallery` alias
- Unused `SCROLL_LOCK_AUTO_RELEASE_MS`

### Regression gate
- `hero-reverse.spec.js` 30/30
- `lab-qa-v702.spec.js` 69/69
- `lab-smoke-v702.js` 9/9 (FirstPass→STACKED)

### Behavior (unchanged since v7.0.1)
1. **FIRST_PASS:** camouflage → FS + 3s → soft center exit
2. Soft exit → `KadimPhase.enterStacked()`
3. **STACKED:** sticky hero scrub; gallery below
4. **Handoff:** stacked `#scroll-track` → `height: 0`

### Next
**v7.1 UX Polish** — VERIFY items remain deferred (`docs/CLEANUP_REPORT_v703.md`)
