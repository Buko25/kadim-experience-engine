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
- Hero durumunu dış API üzerinden raporlama

### Sorumlu Olmadığı Konular
- Gallery
- Sayfa geçişleri
- WordPress içerik yönetimi

### Yaşam Döngüsü
BOOT → LOADING → READY → PLAYING → PAUSED → FINISHED → DESTROYED

### Public API
- initialize()
- start()
- destroy()
- restart()
- getState()

### Mevcut Durum
Tamamlanan:
- Module Skeleton
- Canvas Initialization
- Story Configuration
- Image Preload
- Renderer
- Timeline
- Scene Manager

Kalan:
- Mouse Interaction
- Hero Finished Event
- Final Tests

---

## EN

Hero Engine is the first production module. It manages the complete hero experience from initialization to destruction and exposes a stable public API. It must remain focused on the hero only.
