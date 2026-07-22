# GALLERY ENGINE

## TR

### Amaç
Gallery Engine bir **Scene Launcher**dır. PlayCanvas asset yüklemez;  
`gallery-shell.html` içindeki `#kadimFrame` iframe’ini `gallery.config.json` → `frameUrl` ile başlatır.

### Preload vs Reveal
| Aşama | Ne zaman | Ne yapar |
|--------|----------|----------|
| **Preload** | Hero `progress ≈ 0.55` + settle 5s | iframe gizli; splash görünmez |
| **Reveal** | Transition overlay altında / **yalnızca first-pass** | fullscreen + **3s** mandatory lock → soft-exit |
| **Re-enter (Hero)** | Hero reverse sonrası tekrar geçiş | **inline** pencere (`enterInlineFromHeroReentry`) — FS yok |
| **Re-enter (click)** | Inline gallery **click** | yumuşak fullscreen browse, exit hemen |
| **Exit** | İsrarlı aşağı (rail / Esc / intent) — kilit sonrası | yumuşak inline → WP içerik |
| **Hero reverse** | Inline yukarı (hero eşiği) veya FS yukarı | FS’siz / FS’ten reverse scrub |

### Sprint durumu
**Scenario v6.1** — master: `07_EXPERIENCE_SCENARIO.md`

### Public API
- initialize() / init()
- preloadFrame(config?) — near-end
- start(payload?) — reveal / activate under overlay
- destroy()
- getState()

### Config
Kaynak: `gallery.config.json` (hard-coded URL yok)
- `frameUrl` → iframe
- `transitionVideo` → Transition Engine (logo)
- `ambientAudio` → SesYonetici

### DOM (değiştirilemez)
`css/gallery-shell.html`
- `#kadimFrame`
- `#kadimGaleriWrapper`
- `#kadimTransition` / `#kadimIntroVideo`

### Event sözleşmesi
Dinler:
- `kadim:hero:near-end` → preload
- `kadim:transition:start` / `ended` → reveal koordinasyonu (first pass)
- scroll bridge (re-enter / exit / reverse handoff)

Yayar:
- `kadim:gallery:loading` → `ready` → `entered` → `left` → `reentered`

### Scroll Lock / Exit (v5)
1. Fullscreen enter → soft-exit **hemen** armed (10 sn zorunlu süre yok)
2. Exit rail + Esc + wheel-intent → yumuşak inline
3. Inline: iframe pointer-events kapalı — mouse galeri üzerindeyken de **sayfa scroll** çalışır
4. Yukarı proximity → soft re-enter; ısrarlı yukarı → Hero reverse

---

## EN

Gallery is a Scene Launcher. Preload starts at Hero near-end. Reveal happens under the first-pass overlay. Later re-entries are viewport-only (no logo video).
