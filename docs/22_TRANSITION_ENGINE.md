# TRANSITION ENGINE

## TR

### Amaç
Hero → Gallery **ilk geçiş** overlay + logo videosunu yönetir.  
PlayCanvas iframe yüklemez; preload Gallery’nin işidir.

### First Pass akış (tek doğru sıra)
1. Dinler: `kadim:hero:finished` (**yalnızca first pass**)
2. Blur + siyah overlay gösterir
3. `gallery.config.json` → `transitionVideo` (`assets/video/Logo_hareketli.mp4`) oynatır
4. Emit: `kadim:transition:start`
5. Aynı anda: Hero viewport’tan yukarı kayar; Gallery fullscreen overlay **altında** yerleşir
6. Video `ended` **ve** iframe `ready` olunca overlay yavaş fade-out
7. Emit: `kadim:transition:ended` (+ legacy `kadim:transition:end`)

### Re-entry
Hero reverse sonrası tekrar Gallery’ye dönüşte Transition **çalışmaz**  
(logo + blur yok). Gallery doğrudan fullscreen viewport animasyonu yapar.

### Public API
- initialize() / init()
- start(payload?) — first pass only
- destroy()
- getState()

### Bağımlılıklar
- Video path: `gallery.config.json.transitionVideo`
- Overlay DOM: `#kadimTransition` / `#kadimIntroVideo` (`gallery-shell.html`)
- Ready gate: Gallery iframe ready (preload near-end’de başlamış olmalı)

### Master spec
Ayrıntılar: `07_EXPERIENCE_SCENARIO.md`

---

## EN

Transition owns the first-pass blur/logo overlay only. It does not load the iframe. Overlay fades only after video end AND iframe ready. Re-entry skips Transition entirely.
