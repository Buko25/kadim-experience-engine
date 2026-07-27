# PROJECT STATUS

Date: 2026-07-27

## Status
**v7.3.0-rc1 — Feature-complete · WordPress train starts (v8)**

Experience Engine runtime is closed (Decisions **025–027**).  
**WordPress owns hosting. Experience Root owns runtime.** Integrate — do not redesign.

### Framing matrix — LOCKED
```
Desktop ............ 1.00
Laptop ............. Reserved (applied 1.00)
Tablet ............. Validation Parity (1.00)
Large Phone ........ 0.91
Small Phone ........ 0.87
```

### Release train
```
v7.0.2 Stable Baseline     ✅
v7.0.3 Cleanup             ✅
v7.1   UX Polish           ✅
v7.2   Responsive          ✅
v7.3   Production RC1      ✅ 7.3.0-rc1
v8     WordPress Staging   ▶
v8.1   WP Validation       ▶
v8.2   Production Deploy   ▶
v9     Official Release    ▶
```

### Git
```
main · develop · release/v7.3.0-rc1 · tag v7.3.0-rc1
```
See `docs/GIT_RELEASE_STRATEGY.md` · Roadmap `docs/06_COMPLETION_ROADMAP.md`

### Next (v8 only)
1. Sealed-root mount on WP staging  
2. Enqueue + `gallery.config.json` + assets  
3. `DEPLOYMENT_CHECKLIST.md` smoke  
4. No engine feature work
