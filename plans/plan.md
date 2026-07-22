# Mimari İnceleme: FIRST_PASS vs STACKED

**Tarih:** 2026-07-19  
**Durum:** Uygulandı (Decision 021 / v7.0)  
**Karar:** **C — Mimari yeniden ayrılmalı** — `KadimPhase` + dispose/arm API’leri canlı.

> Cursor iç plan kopyası ayrıca şurada olabilir:  
> `%USERPROFILE%\.cursor\plans\mimari_first_vs_stacked_*.plan.md`  
> Bu dosya proje kökünde görünür kopyadır: `plans/plan.md`

---

Kod yazılmadı. Analiz mevcut kod tabanına ve senin UX ayrımına dayanır.

```mermaid
flowchart TB
  subgraph today [Bugunku Durum]
    H[KadimHero tek modul]
    G[GalleryController tek modul]
    H --> flags["_stackedMode + reverse + pin + finish"]
    G --> flags2["_stackedMode + enterHeroReverse + soft morph"]
    flags --> ifs["if stacked / if firstPass"]
    flags2 --> ifs
  end

  subgraph target [Hedef Ayrim]
    FP[FirstPassLifecycle]
    ST[StackedLifecycle]
    Shared[Shared: frames + gallery morph + config]
    FP -->|"dispose after soft exit"| ST
    Shared --> FP
    Shared --> ST
  end
```

---

## 1. Bu gerçekten mimari bir problem mi? Kurtarılabilir mi?

**Evet, mimari problem.** Patch ile kurtarılamaz.

Kanıt:

- Aynı objeler üzerinde **iki UX paradigması** yaşıyor: tiyatral fixed/pin/camouflage/FS **ve** native sticky stack.
- `_stackedMode` **iki modülde kopya** (`js/modules/kadim.hero.js`, `js/controllers/kadim.gallery.controller.js`); senkron manuel, sessiz sapma mümkün.
- Reverse scrub **ölü değil** — early-return ile bastırılıyor (`prepareReverseScrub` / `beginReverseScrub` / `enterHeroReverse` / `handlePostFinishWheel`).
- `updateTimeline` sonunda FIRST_PASS `finish()` çağırır, STACKED erken `return` — aynı metod, zıt sözleşme.
- Lab (`test/engine-test.html`) hero'yu **koşulsuz `position: fixed`** yapıyor; stacked sticky ancak CSS `!important` ile ayakta (`css/kadim.gallery.transition.css`).

Son 15 revizyon semptomu tedavi etti; **sahiplik (ownership)** çözülmedi. Bu yüzden stabil hissettirmiyor.

---

## 2. Aynı controller içinde mi, ayrılmalı mı?

**Ayrılmalı.**

Aynı controller içinde `if (stacked)` sürdürülebilir değil çünkü:

| Konu | FIRST_PASS | STACKED |
|------|------------|---------|
| Scroll sahibi | Gate + post-finish wheel + reverse | Browser scroll |
| Hero position | `fixed` + pin | `sticky` |
| `progress >= 1` | `finish()` / pin / camouflage | Son frame tut, sayfa aksın |
| Gallery girişi | Overlay reveal + mandatory lock | Belgede zaten var; soft FS morph |
| Hero dönüş | Overlay reverse / handoff | Doğal sticky scrub |

Bunlar feature flag değil, **farklı yaşam döngüsü**.

---

## 3. LandingEngine + StoryEngine mantıklı mı?

**İsim olarak evet; iki tam kopya engine hayır.**

Önerilen ayrım:

| Katman | Sorumluluk | Yaşam |
|--------|------------|--------|
| **SharedKernel** | Frame preload/render, `progress↔frame`, gallery config, soft FS morph (FLIP/spacer) | Uygulama boyunca |
| **FirstPassLifecycle** ("Landing") | Fixed hero, near-end preload, pin, camouflage, FS+3s, soft center exit | Boot → soft exit → **dispose** |
| **StackedLifecycle** ("Story") | Sticky track, scroll→timeline, gallery/WP yığını, soft FS browse | Soft exit sonrası → sayfa sonu |

"İki bağımsız engine" = iki **lifecycle owner**, tek paylaşılan renderer. PlayCanvas / shell / frame asset'leri çoğaltılmaz.

---

## 4. FIRST_PASS dispose edilmeli mi?

**Evet — soft center exit sonrası sert dispose.**

Dispose etmesi gerekenler:

- `kadim-hero-active` / pin / finalizing / under-camouflage
- Scroll gate + post-finish wheel
- Reverse scrub API ve listener'lar
- Transition first-pass dinleyicileri (yeniden kamuflaj yok)
- `finish()` → pin sözleşmesi

Dispose **etmemesi** gerekenler:

- Frame buffer / canvas / `renderFrame`
- Gallery iframe (zaten boot olmuş)
- Soft morph helpers (spacer, FLIP)

Bugünkü `enableStackedMode()` class temizliği + early-return **dispose değil**; dead code yolu açık kalıyor.

---

## 5. STACKED tamamen yeni lifecycle + sadece browser scroll mu?

**Evet.**

STACKED kuralları:

- Tek scroll kaynağı: `window` scroll → `progressFromHeroScroll()` → timeline
- Sticky hero track; track bitince doğal unstick → gallery
- Yukarıda native scrub (son→0); overlay yok
- Gallery: inline default; tık/Esc soft morph **SharedKernel**'de kalır
- `enterHeroReverse`, `enterInlineFromHeroReentry`, post-finish pin: **çağrılmamalı / silinmeli** (stacked dünyasında)

---

## 6. fixed ve sticky aynı component üzerinde doğru mu?

**Aynı anda hayır. Aynı DOM düğümünde, sıralı evet.**

Doğru model:

1. FIRST_PASS: body class ile **fixed**
2. Dispose anında fixed class'ları kaldır
3. STACKED: yalnızca **sticky** (lab'daki koşulsuz fixed kalkmalı)

Bugün: lab `fixed` + production `sticky !important` = kırılgan denge. Bu, "sticky çalışmıyor / siyah / atlama" şikayetlerinin lab tarafındaki köklerinden biri.

---

## 7. Aşırı bağımlı dosyalar

| Bağımlılık | Neden tehlikeli |
|------------|-----------------|
| `js/modules/kadim.hero.js` ↔ `js/controllers/kadim.gallery.controller.js` | Scroll ownership + reverse + stacked flag çift yönlü |
| `js/modules/kadim.transition.js` ↔ ikisi | `firstPassComplete` / `_hasBootedOnce` / stacked check |
| `css/kadim.gallery.transition.css` ↔ body class ormanası | fixed/sticky/pin/reverse/exit-armed aynı sheet |
| `test/engine-test.html` ↔ production CSS | Koşulsuz fixed, production'ı yalanlar |
| Hero `updateTimeline` ↔ `finish` ↔ post-finish ↔ gallery handoff | Tek progress hattında 4 sözleşme |

---

## 8. Teknik borç listesi

1. Çift `_stackedMode` (Hero + Gallery), tek source of truth yok  
2. Reverse scrub dead-but-alive (early-return ormanı)  
3. `handleScrollBridge` dört yollu fork (fullscreen/inline × first/stacked)  
4. `finish()` stacked-aware değil; caller'a güveniyor  
5. `firstPassDone` üç yerde farklı ifade (`firstPassComplete` / `_hasBootedOnce`)  
6. Lab unconditional `position: fixed`  
7. Soft morph + stacked enable aynı exit callback'inde üst üste (020e+020f)  
8. Senaryo MD ile kod (reverse hâlâ dosyada) uyumsuzluğu  
9. Patch kronolojisi (020→020f) mimari borç biriktirdi  
10. Testler çoğunlukla source-string contract; gerçek sticky scroll E2E yok  

---

## 9. Refactor planı (adım adım — henüz kod yok)

### Faz 0 — Sözleşme kilidi
- Master: FIRST_PASS vs STACKED kabul kriterleri  
- Lab acceptance: stacked sticky gerçekten `getComputedStyle === sticky`

### Faz 1 — Tek mode owner
- `ExperiencePhase = FIRST_PASS | STACKED` tek yerde (ör. Core veya ince orchestrator)  
- Hero/Gallery flag kopyalarını kaldır; sadece okurlar

### Faz 2 — FirstPassLifecycle sınırı
- Pin, camouflage, mandatory lock, post-finish, reverse **yalnızca** bu lifecycle  
- Soft center exit = lifecycle `complete()` → `dispose()`

### Faz 3 — FirstPass dispose
- Listener/class/gate temizliği zorunlu checklist  
- Reverse public API stacked'te yok (sil veya FirstPass-only modüle taşı)

### Faz 4 — StackedLifecycle bağlama
- Sticky-only CSS; lab fixed kaldır  
- Scroll → timeline tek yol  
- Gallery soft morph Shared'da kalır; stacked scroll bridge reverse çağırmaz

### Faz 5 — Budama
- `enterHeroReverse` / `enterInlineFromHeroReentry` / post-finish stacked yollarını sil  
- `handleScrollBridge` sadeleştir (stacked'te sadece FS soft-exit gerekirse)

### Faz 6 — Doğrulama
- Lab: first pass bozulmadan  
- Stacked: 0→last→gallery→up→reverse scrub→down  
- Otomatik: phase transition + CSS position assert (string grep yetmez)

**Bilerek yapılmayacak:** PlayCanvas'ı yeniden yazmak; gallery-shell'e dokunmak; iki tam Hero kopyası.

---

## Karar (yalnızca biri)

# C — Mimari yeniden ayrılmalı

**Gerekçe:** İki UX aynı state machine'de yaşıyor; stacked bir bayrak değil, ayrı lifecycle. Mevcut `if (stacked)` ağı (A) ve yüzeysel sadeleştirme (B), reverse/pin/fixed-sticky çatışmasını ve çift flag'i kökten çözmez. Paylaşılan kernel + FirstPass dispose + Stacked native scroll ayrımı, senin tarif ettiğin ürün davranışının tek sürdürülebilir karşılığıdır.

**A neden değil:** 15 patch kanıtı; semptom düzeliyor, sahiplik düzelmiyor.  
**B neden değil:** Kısmi refactor bayrakları azaltır ama reverse/finish/lab-fixed aynı component'te kalır; borç yeniden birikir.

---

## Onay sonrası uygulama sırası (kodlama zamanı)

1. Phase enum + tek owner  
2. Lab CSS fixed kaldırma  
3. FirstPass dispose sözleşmesi  
4. Stacked sticky-only bağlama  
5. Reverse/handoff budama  
6. Senaryo MD + Decision 021 + gerçek lab checklist

---

## Kullanıcı UX özeti (hedef)

### FIRST_PASS (korunur)
Hero → kamuflaj → FS Gallery → 3sn kilit → soft küçülme merkez inline

### STACKED (ilk çıkıştan sonra)
Normal browser scroll yığını:

- Aşağı: frame 0→son (sticky) → hero yukarı → gallery alttan  
- Yukarı: gallery iner → son frame → reverse scrub son→0  
- Overlay reverse / camouflage / black / enterHeroReverse **yok**  
- Gallery tık/Esc soft morph **var**
