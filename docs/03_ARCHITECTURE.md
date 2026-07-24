# ARCHITECTURE

## Türkçe
Architecture Freeze aktiftir. Katmanlar: Kernel, Controllers, Modules, Rendering, Animation, Utilities.

### Host mimarisi (onaylı — Decision 025 / 025b)
**Hardened Same-Document Host Boundary (Option B).**

- Site iki dünyadır: **World 1** = Experience Engine (sealed root, örn. `#kadim-experience-root`); **World 2** = WordPress / Elementor / Astra / içerik.
- WordPress yalnızca **host + mount**; deneyimi kontrol etmez.
- PlayCanvas kendi **iframe**’inde kalır (Scene Launcher) — değişmez.
- Soft Exit sonrası kullanıcı **aynı sayfada** World 2’ye scroll eder (Manifest sürekliliği).

Sözleşme: `HOST_BOUNDARY_CONTRACT.md`  
Blueprint: `EMBEDDED_ARCHITECTURE_REVIEW_v72.md`

Bu mimari, UX niyetini **uygular**; tanımlamaz. UX sözleşmesi: `09_UX_MANIFESTO.md` (First Experience → `FIRST_PASS`, Return Experience → `STACKED` / `KadimPhase`).

---
## English
Architecture Freeze is active. Layers: Kernel, Controllers, Modules, Rendering, Animation, Utilities.

### Host architecture (approved — Decision 025 / 025b)
**Hardened Same-Document Host Boundary (Option B).**

- Two worlds: **World 1** = Experience Engine inside a sealed root (e.g. `#kadim-experience-root`); **World 2** = WordPress / Elementor / Astra / page content.
- WordPress is **host + mount only**; it does not own the experience runtime.
- PlayCanvas stays in its **iframe** (Scene Launcher) — unchanged.
- After Soft Exit, the user continues scrolling into World 2 on the **same** page (Manifest continuity).

Contract: `HOST_BOUNDARY_CONTRACT.md`  
Blueprint: `EMBEDDED_ARCHITECTURE_REVIEW_v72.md`

The architecture **implements** UX intent from `09_UX_MANIFESTO.md` (First Experience → `FIRST_PASS`, Return Experience → `STACKED` via `KadimPhase`); it does not redefine that contract.
