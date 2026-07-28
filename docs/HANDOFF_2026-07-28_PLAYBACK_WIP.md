# Handoff — 2026-07-28 gece (Playback Recovery WIP)

**Repo:** `kadim-experience-engine` · branch: `develop` (WIP — temiz release değil)  
**Amaç:** Yarın iş PC’de kaldığımız yerden devam.

## Durum özeti

Cinematic Hero henüz geri gelmedi. Bisect + Decision 038 deneyleri bitti; **Candidate A** tutuldu, kalan blocker açık.

### Kesin bulgular

1. **İlk kötü commit:** `ff14d46` (2026-07-23, stacked lifecycle / sticky handoff)
2. Preload çekirdeği (`reconcileWindow` / `loadFrame` / queue) day-1’den beri aynı
3. `a2f7354` (2026-07-11) aynı live WebP + aynı scrub ile **objectively daha akıcı** (lag P95 ~3–4, not-ready ~0–5%)

### Decision 038 — izole deneyler (ff14d46 baseline)

| Exp | Değişiklik | Lag P95 | Not-ready | Long task Σ | Painted | Sonuç |
|---|---|---:|---:|---:|---:|---|
| Baseline | ff14d46 aynen | 228 | 40.9% | 4076 | 94 | BAD |
| **A** | mid-scrub `emitNearEndIfNeeded` kapalı | 175 | 29.9% | **448** | 118 | **Candidate A — KEEP** |
| B | Astra classList sadece state değişince | 86 | 21% | 4390 | 141 | tek başına yetmez |
| C | never-evict kaldır | 116 | 26.5% | 13720 | 127 | zayıf / no |

**Tek öneri: Experiment A.**  
`a2f7354` sinematik seviyesine **hiçbiri** ulaşmadı.

### Kalan blocker

Exp A long task’ı GOOD seviyesine indirdi (gallery mid-scrub rekabeti gitti) ama **lag/not-ready yüksek kaldı**.  
Yani gallery preload tek başına lag’in tek nedeni değil. Sırada: `ff14d46` içindeki kalan scrub maliyetlerini **tek tek** izole et (Astra guard, never-evict) — birleştirmeden.

### Working tree’de ne var (WIP)

`js/modules/kadim.hero.js`:
- Decision **036**: LOADING’den `finish()` yok
- Decision **037**: P0 sticky in-flight + `ensureTargetHasSlot`
- Decision **038-A**: `emitNearEndIfNeeded` sadece `finish()` içinde (mid-scrub yok)

Bridge **1.0.4**: BFCache `pageshow` restore + LOADING scroll guard  
Zip: `kadim-experience-bridge-1.0.4.zip` (forward-slash paths)

### Yarın iş PC checklist

1. `git pull` develop (WIP)
2. Deploy henüz “temiz release” değil — özellikle `kadim.hero.js` live’a atmadan önce A/B doğrula
3. Sonraki iterasyon: Exp B’yi **ayrı** dene (Astra guard only) — gerekirse Exp A üzerine, ama önce tek değişken
4. Hedef soru: “`a2f7354` gibi hissettiriyor mu?” → hayırsa devam
5. Ölçüm scriptleri:
   - `scripts/live-hero-bisect-measure.mjs`
   - `scripts/live-hero-regression-ab.mjs`
   - `scripts/bisect-variants/` (A/B/C dosyaları)

### Bilerek yapılmayanlar

- Exp B/C birleştirilmedi
- Temiz release / “sorun bitti” iddiası yok
- windowRadius / look-ahead büyütülmedi
