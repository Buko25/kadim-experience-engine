# HERO ENGINE

## TR

### Amaç
Hero Engine, KADIM EXPERIENCE ENGINE'in ilk üretim modülüdür. Kullanıcının siteye ilk giriş deneyimini yönetir.

### Sorumluluklar
- Canvas oluşturma
- Story Configuration yükleme
- Frame preload
- Timeline yönetimi
- Scene Manager ile yaşam döngüsü
- Renderer'a frame gönderme
- Spatial mouse derinlik etkileşimi
- Resize / orientation ile canvas ve spatial profil senkronu
- Hero durumunu dış API üzerinden raporlama

### Sorumlu Olmadığı Konular
- Gallery
- Sayfa geçişleri
- WordPress içerik yönetimi

### Yaşam Döngüsü
BOOT → LOADING → READY → PLAYING → PAUSED → FINISHED → DESTROYED

### Public API
- initialize() / init()
- start()
- destroy()
- restart() / reset()
- getState()
- getSpatialState()
- updateTimeline(progress)

### Spatial Interaction
- Aktif durumlar: READY, PLAYING, PAUSED
- Girdi: yalnızca `pointerType === "mouse"`
- Mobil: kapalı
- Tablet: düşük intensity
- Desktop: tam intensity
- Timeline’a dokunmaz; aynı frame yeniden çizilir

### Hero Finished
- `updateTimeline(1)` → `finish()`
- State: FINISHED
- Event: `kadim:hero:finished` `{ previous, current, progress, frame, frameCount }`
- Freeze: spatial + RAF iptal; son frame canvas’ta kalır

### Resize
- `resize` + `orientationchange`
- 200ms debounce
- Canvas DPR cap = 2
- Breakpoint’e göre spatial profil yenilenir
- FINISHED iken yalnızca sync redraw

### Mevcut Durum
Tamamlanan:
- Module Skeleton
- Canvas Initialization
- Story Configuration
- Image Preload
- Renderer
- Timeline
- Scene Manager
- Mouse Interaction
- Resize
- Hero Finished Event

Kalan:
- Final Tests / WordPress validation

---

## EN

Hero Engine is the first production module. It manages the complete hero experience from initialization to destruction and exposes a stable public API. Scroll owns story progress; spatial mouse only adds cinematic depth. It must remain focused on the hero only.
