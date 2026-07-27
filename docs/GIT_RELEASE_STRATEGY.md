# GIT RELEASE STRATEGY

**Effective:** v7.3.0-rc1 → v8 WordPress train  
**Authority:** Feature Freeze (Decision **027**) · Host Boundary (**025b**)

---

## Branch model

| Branch / ref | Role |
|--------------|------|
| `main` | **Only stable versions** (RC1 and later signed releases) |
| `develop` | Active integration work (WP mount scaffolding, docs, non-runtime host glue) |
| `release/v7.3.0-rc1` | WordPress preparations against the RC1 baseline |
| `tag v7.3.0-rc1` | Immutable recoverability for RC1 |

```
main
└── yalnızca kararlı sürümler

develop
└── aktif geliştirme

release/v7.3.0-rc1
└── WordPress hazırlıkları

tag
└── v7.3.0-rc1
```

---

## Rules

1. **No engine redesign** on any branch — integrate only.
2. **Preserve** runtime contracts from Decisions **025–027** (and framing matrix lock).
3. **Atomic commits** with clear why; reference Decision IDs when touching contracts.
4. **Do not squash** architectural history for 025–027 into opaque blobs.
5. Every deployment milestone (RC1, staging, production, official) must remain **recoverable** via tag or merge commit on `main`.
6. Hotfixes that touch runtime require a Decision amendment — not silent commits on `main`.

---

## Typical flow (v8)

1. Tag / branch `release/v7.3.0-rc1` from RC1 commit.
2. WordPress mount work on `release/v7.3.0-rc1` (or merge from `develop` into release).
3. Validate → merge release into `main` when staging-stable; tag `v8.0.0-staging` (or similar) when ready.
4. Production → tag `v8.2.0` (or agreed scheme); `main` fast-forward only with stables.
5. Official → `v9.0.0` on `main`.

---

## Forbidden on release / main

- Hero / Story / Timeline / Touch / FS / Responsive profile redesigns
- Applying Laptop `0.98` / Tablet `0.94` framing
- Deleting debug code that flags already gate (prefer flags)
- Force-push to `main` or rewriting published tags
