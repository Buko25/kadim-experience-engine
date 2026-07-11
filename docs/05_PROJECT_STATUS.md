# PROJECT STATUS

## Türkçe
**Tam deneyim akışı — Hero → Transition → Gallery (Lab hazır)**

Tamamlandı:
- Hero: 407 frame scroll, 3 data-driven sahne, frame sonuna yaklaşınca `#hero-curtain` karartma
- Transition: `hero:finished` → site logosu/video + kullanım metni overlay
- **Paralel preload**: Transition sırasında PlayCanvas iframe gizli yüklenir (PlayCanvas logosu gösterilmez)
- Video biter, iframe henüz hazır değilse overlay spinner (`is-loading`) kalır
- Her ikisi tamamlanınca `kadim:transition:ended` → Gallery wrapper sabit tam ekran reveal
- Scroll lock / release: wheel-intent, Escape veya **30s auto-release** → WP içeriğine scroll
- Lab: `test/engine-test.html` — shell inject, doğal scroll E2E, `[KADIM][STATUS]` logları

Test:
1. `test/engine-test.html` aç (yerel sunucu gerekli)
2. Aşağı scroll et veya scrub panel kullan
3. Perde + transition logo → galeri sabit tam ekran

Sıradaki: WP tema enqueue doğrulama, production transition video path

---
## English
**Full experience flow — Hero → Transition → Gallery (Lab ready)**

Completed:
- Hero curtain near frame end; scenes via `storyConfig`
- Transition plays site intro while iframe preloads in background
- Overlay spinner if video ends before iframe load
- Gallery fixed fullscreen on `kadim-gallery-ready`
- Lab E2E via natural scroll in `test/engine-test.html`

Next: WP theme validation, production video asset path.
