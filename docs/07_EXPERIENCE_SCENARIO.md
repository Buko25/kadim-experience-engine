# EXPERIENCE SCENARIO — Master Spec (v7.0)

**Durum:** Lifecycle split — FirstPass dispose → Stacked sticky (2026-07-19)  
**Öncelik:** Bu belge handoff/scroll konusunda diğer tüm MD’lerden üstündür.

---

## 1. Tek cümlelik hedef

**İlk yükleme:** kamuflaj → fullscreen Gallery (3sn kilit) → soft exit.  
**Sonrası:** sayfa **yığın** — sticky Hero scrub 0↔1, sonra Gallery/WP normal akış.  
Gallery tık/Esc: yumuşak FS morph.

---

## 2. First Pass (korunur)

```
0.55 preload → pin → kamuflaj → fade → FS Gallery → 3s lock → soft center exit
→ KadimPhase.enterStacked()
→ disposeFirstPassLifecycle (Hero / Transition / Gallery)
→ armStackedLifecycle (Hero / Gallery)
```

---

## 3. Stacked (2. ve sonraki)

| Scroll | Davranış |
|--------|----------|
| Hero track içinde aşağı | Frame 0 → last (sticky kilitli) |
| Last frame sonrası aşağı | Hero yukarı kayar, alttan Gallery gelir (yığın) |
| Gallery’den yukarı | Gallery aşağı kayar, Hero last frame üstten gelir; track içinde last → 0 |
| Gallery tık | Yumuşak FS; Esc/şerit → yumuşak küçülme (merkez) |
| FS iken yukarı | Soft exit → stacked scroll (overlay reverse YOK) |

---

## 4. Kapatılan (Stacked iken — dispose)

- `enterHeroReverse` / reverse overlay
- `enterInlineFromHeroReentry` handoff
- Post-finish pin kilidi
- Camouflage / handoff listeners (Transition FirstPass)

---

## 5. Test

```
node test/hero-reverse.spec.js
```

Lab: ilk geçiş FS → çık → yukarı/aşağı yığın scrub; tık FS morph. Lab CSS: `position:fixed` yalnız `body:not(.kadim-stacked-mode)`.
