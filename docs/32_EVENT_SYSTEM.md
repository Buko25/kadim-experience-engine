# EVENT SYSTEM

## TR

Master: `07_EXPERIENCE_SCENARIO.md` **(v4)**

### First Pass

```
kadim:hero:near-end          (progress ≈ 0.70)
  → Gallery.preloadFrame()     [arka plan]

kadim:hero:finished
  → PIN last frame             [overlay YOK; viewport fixed]

kadim:handoff:request
  → post-finish aşağı scroll
  → kamuflaj (blur + logo + ortada talimat)

kadim:transition:start
  → cover sonrası gizli swap

kadim:gallery:ready
  → (cover hâlâ üstte)

kadim:transition:ended
  → camouflage fade → gallery:entered
```

### Kurallar
- Hero aktifken alttaki içerik görünmez (fixed + scroll clamp).
- Preload = **0.70**.
- Görsel handoff = `handoff:request` (finished değil).

---

## EN

v4: fixed hero, progress from hero-track only, preload at 0.70, camouflage on post-finish scroll.
