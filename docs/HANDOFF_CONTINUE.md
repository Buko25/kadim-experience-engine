# HANDOFF — Sohbet / Durum Özeti (İş PC → Ev PC)

**Tarih:** 2026-07-23  
**Amaç:** Bu sohbet kaybolsa bile projeyi başka makineden kaldığı yerden sürdürmek.  
**Repo:** `https://github.com/Buko25/kadim-experience-engine` · branch `main`

---

## 1. Şu an neredeyiz?

| Katman | Durum |
|--------|--------|
| Kod baseline (GitHub) | Son push: cinematic polish + Esc/typography hotfix |
| Son bilinen commit (iş PC) | `8ffd1df` — `feat: cinematic polish and Esc/typography hotfixes` |
| v7.1 | ✅ tamam (Manifest, Clarity, Cinematic, QA, hotfix) |
| v7.2 | ⏳ **önce embedding mimari kararı** (Responsive sonra) |

**Cursor sohbet geçmişi makineye özeldir** — hesaba sync olmaz. Süreklilik = **Git + bu dosya + Decision Log**.

---

## 2. Ürün felsefesi (kilit)

1. Bu bir “WordPress sayfası” değil → **bağımsız Experience Engine**; WP sadece host.  
2. UX üst sözleşme: `docs/09_UX_MANIFESTO.md`  
   - **First Experience** = `FIRST_PASS`  
   - **Return Experience** = `STACKED`  
3. Soft Exit sonrası kullanıcı **aynı sayfada** normal WP içeriğine scroll eder (Manifest).  
4. İki dünya: Engine (World 1) vs Elementor/Astra/Woo (World 2) — birbirine karışmamalı.

---

## 3. Bu sohbette yapılanlar (kronoloji)

1. Ev→iş PC: sohbet yok; `PROJECT_STATUS` + docs ile resume  
2. **v7.0.2** Lab QA PASS → baseline commit `0e042d8`  
3. Release train kilit: QA → Cleanup → UX → Responsive → Perf → WP → Release  
4. **v7.0.3 Cleanup Wave 1** SAFE silmeler → `ea85862`  
5. **v7.1 Phase A** UX Manifest docs (Decision **024**)  
6. **v7.1 Phase B** Experience Clarity (Observation cue, Soft Exit metni, Tam ekran chip) → `fa7b7ca`  
7. **v7.1 Phase C** Cinematic Review + Polish C1+C2+C5+C6+C7 (Decision **024b/024c**)  
8. Hotfix: Esc (iframe focus) + son sahne tipografi → `8ffd1df`  
9. **v7.2 öncesi** Embedded Architecture Review (Decision **025**) — **kod yok**

---

## 4. Kritik dokümanlar (okuma sırası)

| Dosya | Ne |
|-------|-----|
| `docs/05_PROJECT_STATUS.md` | Anlık durum |
| `docs/04_DECISION_LOG.md` | 024 → 025 kararlar |
| `docs/09_UX_MANIFESTO.md` | UX anayasası |
| `docs/07_EXPERIENCE_SCENARIO.md` | Handoff/scroll mekaniği |
| `docs/EMBEDDED_ARCHITECTURE_REVIEW_v72.md` | **v7.2 host mimari blueprint** |
| `docs/CINEMATIC_REVIEW_v71.md` | Sinematik inceleme |
| `docs/UX_PLAN_v71.md` | v7.1 plan |
| `docs/08_DEVELOPMENT_ENVIRONMENT.md` | Node yolu (makineye özel olabilir) |
| `.cursorrules` | AI anayasası (Manifest üstün) |

---

## 5. Mimari tavsiye (henüz insan onayı bekliyor)

**Option B — Hardened Same-Document Host Boundary**

- Tek doküman, tek scroll (Soft Exit → WP)  
- Mühürlü kök (`#kadim-experience-root`); Elementor = **sadece mount**  
- PlayCanvas iframe kalsın  
- **Tam engine iframe / full Shadow DOM** birincil model olarak önerilmedi (Manifest scroll’u kırar)

→ Detay: `docs/EMBEDDED_ARCHITECTURE_REVIEW_v72.md`  
→ **Sonraki adım:** Option B kabul/ret → sonra Responsive planı

---

## 6. Ev PC’de açılış checklist

```text
1. git pull origin main
2. docs/HANDOFF_CONTINUE.md (bu dosya) oku
3. docs/05_PROJECT_STATUS.md + docs/04_DECISION_LOG.md oku
4. Cursor’da yeni sohbet: “HANDOFF_CONTINUE ve PROJECT_STATUS’tan devam et”
5. Node varsa:
   node test/hero-reverse.spec.js
   node test/lab-qa-v702.spec.js
```

Lab: `test/engine-test.html` (statik sunucu ile).

---

## 7. Bilerek yapılmayan / ertelenen

- VERIFY cleanup (reverse budama vb.)  
- C3/C8–C11 cinematic opsiyoneller  
- gallery-shell “Hazırlanıyor” metni (Freeze)  
- Responsive implementasyon  
- WordPress staging (v8)  
- Option B kod migrasyonu (sadece review var)

---

## 8. Cursor’a yapıştırılacak kısa prompt

```text
@docs/HANDOFF_CONTINUE.md @docs/05_PROJECT_STATUS.md @docs/09_UX_MANIFESTO.md @docs/EMBEDDED_ARCHITECTURE_REVIEW_v72.md
Kaldığımız yerden devam et.
v7.1 tamam. Sırada: Embedded Architecture Option B kararını netleştir, sonra v7.2 Responsive planı.
Kod yazmadan önce Decision 025 review’a uy.
```

---

*Bu dosya sohbet hafızasının yerine geçer. Güncellendikçe commit + push et.*
