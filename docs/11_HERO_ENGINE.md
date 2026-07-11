# HERO ENGINE

## 🇹🇷 Türkçe

Hero Engine mevcut projedeki ilk üretim modülüdür.

Tamamlananlar:
- Module Skeleton
- Canvas Initialization
- Story Configuration
- Image Preload
- Renderer
- Timeline
- Scene Manager
- Mouse Interaction (Spatial Parallax)
- Resize (debounce + breakpoint profile)
- Hero Finished Event

Kalanlar:
- Final Testing / WordPress validation

Hero Engine yalnızca Hero deneyiminden sorumludur. Gallery veya diğer modüllerin mantığını içermez.

Spatial model:
- Scroll → frame progress
- Mouse → aynı frame üzerinde derinlik kaydırması
- `getSpatialState()` → cam panel / 3D kart overlay’leri için okuma API’si

Finished contract:
- `progress >= 1` → state `FINISHED`
- emit `kadim:hero:finished` (sistem handoff tetikleyicisi)
- RAF + spatial freeze

---

## 🇬🇧 English

Hero Engine is the first production module.

Completed:
- Module Skeleton
- Canvas Initialization
- Story Configuration
- Image Preload
- Renderer
- Timeline
- Scene Manager
- Mouse Interaction (Spatial Parallax)
- Resize (debounce + breakpoint profile)
- Hero Finished Event

Remaining:
- Final Testing / WordPress validation

Hero Engine is responsible only for the Hero experience.

Spatial model:
- Scroll drives frame progress
- Mouse applies depth shift on the current frame
- `getSpatialState()` exposes values for glass / 3D card overlays
