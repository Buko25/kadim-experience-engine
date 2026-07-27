# RELEASE NOTES — 7.3.0-rc1

**Kadim Experience Engine**  
**Release Candidate 1** · 2026-07-27

---

## Highlights

Manual validation complete on Desktop, iPad, iPhone, and Android.  
Responsive Phase A is stable. Hero framing matrix is **locked**.  
This release prepares the engine for WordPress staging under Feature Freeze.

## What ships

- Full FirstPass → Gallery → Soft Exit → Stacked → Return experience
- Bidirectional scroll / touch parity (026c / 026d)
- Experience-Root responsive layout (026 / 026a / 026b)
- Portrait-phone cinematic framing (026e) — Desktop/Tablet unchanged at 1.00
- Production-quiet console (flags) with lab/debug reversible

## What does not ship in RC1

- WordPress theme integration cutover (v8)
- Laptop 0.98 / Tablet 0.94 framing (explicitly reserved — not applied)
- New features, UX redesigns, animation retimes

## Locked framing matrix

| Profile | Scale |
|---------|------:|
| Desktop | 1.00 |
| Laptop | Reserved (applied 1.00) |
| Tablet | Validation parity (1.00) |
| Large Phone (portrait) | 0.91 |
| Small Phone (portrait) | 0.87 |

## Operator notes

- Production: default `KadimFlags` = quiet
- Staging debug: `define('KADIM_DEBUG', true);` in WP
- Lab: `test/engine-test.html` enables HUD + STATUS + VERBOSE + EMIT
- Restore logs in a quiet build: `KadimFlags.enableLabDebug()` then reload gate if needed

## Decision timeline (closure)

025 → 025b → 026 → 026a → 026b → 026c → 026d → 026e → **027 (v7.3 Production Readiness)**

See `docs/ARCHITECTURE_CLOSURE_v73.md`.
