# ARCHITECTURE

## Türkçe
Architecture Freeze aktiftir. Katmanlar: Kernel, Controllers, Modules, Rendering, Animation, Utilities. WordPress sadece host görevi görür.

Bu mimari, UX niyetini **uygular**; tanımlamaz. UX sözleşmesi: `09_UX_MANIFESTO.md` (First Experience → `FIRST_PASS`, Return Experience → `STACKED` / `KadimPhase`).

---
## English
Architecture Freeze is active. WordPress acts as the host while the engine contains the business logic.

The architecture **implements** UX intent from `09_UX_MANIFESTO.md` (First Experience → `FIRST_PASS`, Return Experience → `STACKED` via `KadimPhase`); it does not redefine that contract.
