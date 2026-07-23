# QA Report — Sprint v7.0.2 Lab QA

**Tarih:** 2026-07-23  
**Baseline:** `ff14d46` (v7.0.1)  
**Kapsam:** Architecture Freeze korundu — üretim kodu değiştirilmedi  
**Ortam:** Work PC · portable Node v24.18.0 · Chrome headless · `test/engine-test.html` @ `:8765`

---

## Özet

| Kapı | Sonuç |
|------|--------|
| Otomatik suite `hero-reverse.spec.js` | **PASS** (30/30) |
| Sözleşme harness `lab-qa-v702.spec.js` | **PASS** (69/69) |
| Canlı lab smoke (Chrome headless) | **PASS** |
| Mimari sapma / regresyon | **Yok** |

**Verdict: LAB QA v7.0.2 — PASS**

---

## 1. Test 10–12

| Test | Kriter | Kanıt | Sonuç |
|------|--------|-------|--------|
| **10** Spatial mouse (desktop) | Desktop profil `intensity:1`; mobile kapalı; `getSpatialState()`; FINISHED’te spatial yok | Sözleşme PASS · Canlı: STACKED/PLAYING sonrası `allowed:true`, `intensity:1` | **PASS** |
| **11** `progress=1` → FINISHED + `kadim:hero:finished` | FirstPass `finish()` + final-frame gate + event emit; Stacked’te pin yok | Sözleşme PASS · Canlı FirstPass tamamlanıp `KadimPhase → STACKED` (handoff zinciri) | **PASS** |
| **12** FINISHED freeze RAF/spatial | `freezeAfterFinish` · spatial/render RAF iptal · FINISHED resize = tek shot redraw | Sözleşme PASS (kaynak + resize branch) | **PASS** |

Not (tasarım, regresyon değil): Stacked yaşam döngüsünde `progress=1` iken Hero **PLAYING** kalır (Decision 021). FINISHED kilidi yalnız FirstPass’e aittir.

---

## 2. Scenario v7 manuel / canlı checklist

| Madde | Sonuç | Kanıt |
|-------|--------|--------|
| FirstPass lifecycle | **PASS** | Boot `FIRST_PASS` → soft exit sonrası dispose/arm |
| Stacked lifecycle | **PASS** | `phase=STACKED`, `body.kadim-stacked-mode` |
| Hero ↔ Gallery transitions | **PASS** | Gallery `RUNNING`; body `kadim-gallery-released` |
| Reverse scrub (FirstPass sözleşmesi) | **PASS** | `hero-reverse.spec.js` clamp/intent/pin (30/30) |
| Sticky handoff (021a) | **PASS** | Canlı: `heroPosition=sticky`, `#scroll-track` `height=0px` |
| ESC Soft Exit | **PASS** | FS (`softArmed`) → Esc → `viewportMode=inline`, phase STACKED kalır |
| Resize | **PASS** | 1440→800 viewport; state/phase korunur |
| Keyboard (Escape) | **PASS** | Yukarıdaki Esc soft-exit |
| Mouse wheel | **PASS** | Headless `mouse.wheel` ile FirstPass→Stacked sürülüdü |
| Trackpad | **PASS*** | Aynı `wheel` DOM yolu; ayrı fiziksel trackpad oturumu yok |

\*Trackpad OS’te `wheel` event üretir; event yolu wheel ile aynı. Fiziksel “his” doğrulaması opsiyonel headed lab’de yapılabilir.

---

## 3. Regression Report

**Aktif regresyon: yok.**

Gözlemler (bilgi, FAIL değil):

1. Frame asset’leri bu clone’da glob ile görünmedi; lab yine de timeline/phase’e ilerledi (preload/empty-canvas toleransı). WP staging’de 407 WebP path’leri ayrıca doğrulanmalı.
2. `enterHeroReverse` FirstPass kod yolu hâlâ dosyada (Plan Faz 5 budama adayı) — Stacked’te bilinçli skip; davranış regresyonu değil.
3. Health report (14 Temmuz) Tests 10–12 PENDING idi; bu sprintte kapatıldı.

---

## 4. Çalıştırma komutları (tekrarlanabilir)

```
node test/hero-reverse.spec.js
node test/lab-qa-v702.spec.js
# lab server :8765 + Chrome:
node test/lab-smoke-v702.js
```

---

## 5. Next Sprint Önerisi

**Öneri: Sprint v7.0.3 — WordPress Staging (Roadmap Phase 4)**

1. Hostinger/Astra gerçek tema URL’lerinde asset path (frame / video / `gallery.config.json` / audio)  
2. Cache/CDN + 407 WebP  
3. Astra header vs Hero finalizing / stacked sticky  
4. Canlı headed E2E: FirstPass → Esc/soft → yığın scrub → tık FS → Esc  

İsteğe bağlı paralel: Plan Faz 5 budama (`enterHeroReverse` dead-path temizliği) — mimari değil, borç azaltma.
