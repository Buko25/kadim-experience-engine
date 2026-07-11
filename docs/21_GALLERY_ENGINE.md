# GALLERY ENGINE

## TR

### Amaç
Gallery Engine bir **Scene Launcher**dır. PlayCanvas asset yüklemez; `gallery-shell.html` içindeki `#kadimFrame` iframe’ini `gallery.config.json` → `frameUrl` ile başlatır.

### Sprint durumu
**Production-Ready**
- Scene Launcher + intro transition
- `kadim.gallery.transition.css` (blur / fade / 16:9)
- `SesYonetici.js` — audio gated until `kadim:gallery:ready`, then user gesture

### Public API
- initialize() / init()
- start(payload?)
- destroy()
- getState()

### Config
Kaynak: `gallery.config.json` (hard-coded URL yok)
- `frameUrl` → iframe
- `transitionVideo` → `#kadimIntroVideo` source

### DOM (değiştirilemez)
`css/gallery-shell.html`
- `#kadimFrame`
- `#kadimGaleriWrapper`
- `#kadimTransition` / `#kadimIntroVideo`

### Event sözleşmesi
Dinler: `kadim:transition:ended` → `start()` (iframe)
Yayar: `kadim:gallery:loading` → `ready` → `entered` → `left`

### Sonraki
- Transition overlay senkronu
- Gallery Lock / Release

---

## EN

Gallery Engine is a Scene Launcher. It reads `gallery.config.json`, assigns `frameUrl` to `#kadimFrame`, and emits ready/entered after iframe load. PlayCanvas owns asset loading inside the frame.
