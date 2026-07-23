# PROJECT STATUS

Date: 2026-07-23

## Status
**v7.1 Phase B — Experience Clarity PASS**

Baseline: v7.0.3 · `ea85862`  
UX: `09_UX_MANIFESTO.md` · Plan: `docs/UX_PLAN_v71.md` · Decision **024a**

### Release train
```
v7.0.3 Cleanup     ✅
v7.1   UX          ✅ Phase A docs · ✅ Phase B clarity → next v7.2 or polish C
v7.2   Responsive
…
```

### Phase B (clarity only — no timing/threshold/lifecycle change)
1. **Observation Time** cue (no spinner/countdown/progress)
2. **Soft Exit** strip copy — primary strip; Esc secondary
3. **Return** hover glow + “Tam ekran” chip (CSS)
4. Lab copy → Manifest terms

### Behavior (unchanged)
First Experience → Soft Exit → Return (Stacked) · FS = click · lock **3000ms**

### Regression gate
`hero-reverse` · `lab-qa-v702` · `lab-smoke-v702` must stay green
