# STATE MACHINE

## 🇹🇷 Türkçe

### Experience phases (UX Manifest → runtime)
`09_UX_MANIFESTO.md` iki deneyim tanımlar; motor `KadimPhase` ile uygular:

| Manifest | `KadimPhase` |
|----------|--------------|
| First Experience | `FIRST_PASS` |
| Return Experience | `STACKED` |

Geçiş: First soft center exit → `KadimPhase.enterStacked()` → FirstPass dispose → Stacked arm.

### Hero yaşam döngüsü (Scene Manager)

BOOT
→ LOADING
→ READY
→ PLAYING
→ PAUSED
→ FINISHED
→ DESTROYED

Not: Return Experience’te timeline scrub sırasında Hero genelde **PLAYING** kalır (pin/FINISHED kilidi First Experience’e aittir).

---

## 🇬🇧 English

### Experience phases
See `09_UX_MANIFESTO.md`. Runtime: `FIRST_PASS` (First Experience) → `STACKED` (Return Experience) via `KadimPhase.enterStacked()`.

### Hero lifecycle
BOOT → LOADING → READY → PLAYING → PAUSED → FINISHED → DESTROYED  
Managed by Scene Manager. In Return Experience, scrub typically stays **PLAYING** (FINISHED pin is First Experience).
