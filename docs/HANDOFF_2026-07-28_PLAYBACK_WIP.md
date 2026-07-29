# Handoff — 2026-07-28 gece (Playback Recovery WIP)

> **SUPERSEDED for release action by Decision 039 (2026-07-29).**  
> Do **not** deploy this WIP to live. Keep as technical reference only.  
> Active policy: live hold + multi-device testing until a repeatable perceived failure.

**Repo:** `kadim-experience-engine` · branch: `develop`  
**Status:** Playback recovery investigation archived as reference — live unchanged.

## Durum özeti (gece — historical)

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

### Kalan blocker (historical)

Exp A long task’ı GOOD seviyesine indirdi (gallery mid-scrub rekabeti gitti) ama **lag/not-ready yüksek kaldı**.  
Yani gallery preload tek başına lag’in tek nedeni değil.

### 2026-07-29 work PC update

Same measure script on live: home absolute BAD **not reproduced**; live deployed **GOOD**.  
See Decision **039** + `scripts/bisect-results/WORKPC_COMPARE_2026-07-29.json`.

### Working tree’de ne var (WIP)

`js/modules/kadim.hero.js`:
- Decision **036**: LOADING’den `finish()` yok
- Decision **037**: P0 sticky in-flight + `ensureTargetHasSlot`
- Decision **038-A**: `emitNearEndIfNeeded` sadece `finish()` içinde (mid-scrub yok)

Bridge **1.0.4**: BFCache `pageshow` restore + LOADING scroll guard  
Zip: `kadim-experience-bridge-1.0.4.zip` (forward-slash paths)

### Checklist (superseded by 039)

1. `git pull` develop  
2. **Do not deploy** playback WIP to live  
3. Multi-device experience tests only  
4. If perceived fail → log + then fix track  
5. Measure scripts remain for reference under `scripts/live-hero-*.mjs`

### Bilerek yapılmayanlar

- Exp B/C birleştirilmedi
- Temiz release / “sorun bitti” iddiası yok
- windowRadius / look-ahead büyütülmedi
