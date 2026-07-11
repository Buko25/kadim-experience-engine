# RENDER PIPELINE

## 🇹🇷 Türkçe

Mevcut akış:

Bootstrap
→ Loader
→ Hero
→ Timeline
→ Renderer
→ Canvas

Renderer yalnızca çizim yapar. Timeline frame üretir. Spatial Interaction aynı frame üzerinde derinlik kaydırması uygular. Scene Manager yaşam döngüsünü yönetir.

---

## 🇬🇧 English

Current flow:

Bootstrap
→ Loader
→ Hero
→ Timeline
→ Renderer
→ Canvas

Renderer only draws.
Timeline produces frames.
Spatial Interaction applies depth shift on the current frame.
Scene Manager controls lifecycle.
