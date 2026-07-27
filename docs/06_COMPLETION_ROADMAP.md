# COMPLETION ROADMAP

Date: 2026-07-27

Goal: ship production WordPress release without breaking Architecture Freeze, the UX Manifest (`09_UX_MANIFESTO.md`), or the **Host Boundary Contract** (`HOST_BOUNDARY_CONTRACT.md`).

## Ownership (locked)

| Layer | Owner |
|-------|--------|
| **Hosting** | WordPress / Elementor / Astra |
| **Runtime** | Experience Root (`#kadim-experience-root`) |
| **Scene content** | PlayCanvas (nested iframe) |

The Experience Engine is **feature-complete** (through Decision **027** / `7.3.0-rc1`).  
From this point: **integrate · deploy · validate · release** — do **not** redesign the engine.  
Preserve every runtime contract in Decisions **025–027**.

## Release train (master)

| Version | Focus | Status |
|---------|--------|--------|
| **v7.0.2** | Stable Baseline (Lab QA) | ✅ |
| **v7.0.3** | Cleanup Wave | ✅ |
| **v7.1** | UX Polish | ✅ |
| **v7.2** | Responsive (+ 026a–026e polish) | ✅ |
| **v7.3** | Production Readiness (**RC1**) | ✅ `7.3.0-rc1` |
| **v8** | WordPress Staging (mount + config) | ▶ next |
| **v8.1** | WordPress Validation | ▶ |
| **v8.2** | Production Deployment | ▶ |
| **v9** | Official Release | ▶ |

## Git strategy

```
main
└── yalnızca kararlı sürümler

develop
└── aktif geliştirme / entegrasyon iskeleti

release/v7.3.0-rc1
└── WordPress hazırlıkları (v8 mount)

tag
└── v7.3.0-rc1
```

Rules: atomic, well-documented commits; do **not** squash Decisions 025–027 history; every deployment milestone must be recoverable from Git.  
Detail: `docs/GIT_RELEASE_STRATEGY.md`

---

## v8 — WordPress Staging ▶

**Rule:** WordPress allocates space and enqueues assets. Experience Root owns runtime behaviour.

**In scope**
- Sealed-root mount per `HOST_BOUNDARY_CONTRACT.md`
- `kadim-engine-loader.php` / theme enqueue on staging
- `gallery.config.json` + asset paths for the environment
- `DEPLOYMENT_CHECKLIST.md` smoke on staging URL

**Out of scope**
- New engine features, UX redesign, animation retimes, responsive redesign
- Applying reserved Laptop 0.98 / Tablet 0.94 framing
- Architecture Freeze / gallery-shell Freeze breaks

## v8.1 — WordPress Validation ▶

Device + journey re-validation on the real WP host (FirstPass, Soft Exit, Return, phones).

## v8.2 — Production Deployment ▶

Production cutover using `ROLLBACK_PLAN.md` + pinned tag.

## v9 — Official Release ▶

Sign-off; `main` carries the official stable tag.

---

## Closed trains

### v7.3 — Production Readiness ✅
Feature Freeze · flags · audit · RC1 docs · Decision **027**

### v7.2 — Responsive ✅
026 · 026a · 026b · 026c · 026d · 026e (framing matrix **LOCKED**)

### v7.1 — UX ✅
024 → 024c under Manifest

### v7.0.3 / v7.0.2 ✅
Cleanup · Lab QA baseline
