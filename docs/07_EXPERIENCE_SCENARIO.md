# EXPERIENCE SCENARIO — Master Spec (v7.1)

**Durum:** Lifecycle split — FirstPass dispose → Stacked sticky  
**UX authority:** `09_UX_MANIFESTO.md` (Decision 024) — this file is the **mechanical implementation** of First / Return Experience  
**Öncelik:** Handoff/scroll *mekanik* detayında diğer teknik MD’lerden üstündür; UX *niyeti* çelişkisinde Manifest kazanır.

---

## 1. Tek cümlelik hedef

**First Experience:** kamuflaj → fullscreen Gallery (3sn gözlem) → soft exit.  
**Return Experience:** sayfa **yığın** — sticky Hero scrub 0↔1, sonra Gallery/WP normal akış.  
Gallery tık/Esc: yumuşak FS morph (Return’de FS yalnız kullanıcı isteğiyle).

---

## 2. First Experience → FirstPass (korunur)

Manifest: hikâye + davet + sinematik giriş; kısaltılamaz.

```
0.55 preload → pin → kamuflaj → fade → FS Gallery → 3s observation → soft center exit
→ KadimPhase.enterStacked()
→ disposeFirstPassLifecycle (Hero / Transition / Gallery)
→ armStackedLifecycle (Hero / Gallery)
```

Bu bir yükleme ekranı değil; **giriş sekansı**dır. PlayCanvas splash görünmez.

---

## 3. Return Experience → Stacked (2. ve sonraki)

Manifest: bekletme yok; hızlı erişim; normal web akışı; kontrol kullanıcıda.

| Scroll | Davranış |
|--------|----------|
| Hero track içinde aşağı | Frame 0 → last (sticky kilitli) |
| Last frame sonrası aşağı | Hero yukarı kayar, alttan Gallery gelir (yığın) |
| Gallery’den yukarı | Gallery aşağı kayar, Hero last frame üstten gelir; track içinde last → 0 |
| Gallery tık | Yumuşak FS; Esc/şerit → yumuşak küçülme (merkez) |
| FS iken yukarı | Soft exit → stacked scroll (overlay reverse YOK) |

Stacked davranışı FirstPass’e dönüştürülemez (otomatik kamuflaj/FS yok).

---

## 4. Kapatılan (Return / Stacked iken — dispose)

- `enterHeroReverse` / reverse overlay *(kaldırma yalnız ürün kararı — Manifest §3)*  
- `enterInlineFromHeroReentry` handoff  
- Post-finish pin kilidi  
- Camouflage / handoff listeners (Transition FirstPass)

---

## 5. Test

```
node test/hero-reverse.spec.js
node test/lab-qa-v702.spec.js
```

Lab: ilk geçiş FS → çık → yukarı/aşağı yığın scrub; tık FS morph. Lab CSS: `position:fixed` yalnız `body:not(.kadim-stacked-mode)`.
