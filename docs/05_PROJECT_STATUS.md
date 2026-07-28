# PROJECT STATUS

Date: 2026-07-28

## Status
**v8.1 — WordPress Live Validation: BLOCKED (package not on host)**

Live probe of `kadimmuhabbetler.com.tr`: site up, **no** `/kadim-engine/` assets, **no** Experience Root.  
RC1 engine contracts still green. Cause = hosting/config — not engine.  
Rapor: `docs/WP_VALIDATION_REPORT.md` · Decision **030**

### Framing matrix — LOCKED
```
Desktop 1.00 · Laptop reserved · Tablet parity · Large Phone 0.91 · Small Phone 0.87
```

### Release train
```
v7.3 RC1                 ✅
v8.0 WP Staging glue     ✅ (Git)
v8.1 WP Live Validation  ❌ blocked — deploy missing
v8.2 Production Deploy   ⛔ NO-GO
v9   Official Release    ⛔
```

### Next
1. Deploy `kadim-engine` package + loader require + Elementor mount  
2. Confirm Network 200 for config / flags / frame / video  
3. Re-run full device matrix → update validation report to PASS
