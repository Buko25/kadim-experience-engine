# HANDOFF — İş PC → Ev PC (v8 WordPress Staging)

**Tarih:** 2026-07-27  
**Amaç:** Evde WordPress staging canlı doğrulama + v8.1  
**Repo:** `https://github.com/Buko25/kadim-experience-engine`  
**Tag:** `v7.3.0-rc1`  
**Branches:** `main` · `develop` · `release/v7.3.0-rc1`

---

## 1. Neredeyiz?

| Katman | Durum |
|--------|--------|
| Engine | **Feature-complete** (025–028) |
| v7.3 RC1 | ✅ tagged |
| v8 Staging glue | ✅ loader `KadimHost` + `wp/` mount snippets + `WP_STAGING_REPORT.md` |
| Live WP staging smoke | ⏳ **Ev PC / staging sunucu** |
| Feature Freeze | Aktif — redesign yok |

**Ownership:** WordPress = hosting · Experience Root = runtime.

---

## 2. Bu oturum (özet)

1. v7.2: 026c lifecycle · 026d touch · 026e framing (LOCKED)  
2. v7.3: flags, audit, RC1 docs, Decision 027–028, Git train  
3. v8.0: WP host URI bridge, Elementor mount, staging report  
4. GitHub push + sohbet yedeği (bu handoff)

---

## 3. Kritik dosyalar

| Dosya | Ne |
|-------|-----|
| `docs/05_PROJECT_STATUS.md` | Anlık durum |
| `docs/WP_STAGING_REPORT.md` | v8 staging durumu + checklist |
| `docs/GIT_RELEASE_STRATEGY.md` | Branch modeli |
| `docs/HOST_BOUNDARY_CONTRACT.md` | Option B |
| `docs/ARCHITECTURE_CLOSURE_v73.md` | 025–027 kapanış |
| `wp/kadim-elementor-mount.html` | Mount HTML |
| `wp/kadim-staging-bootstrap.php` | functions.php require |
| `kadim-engine-loader.php` | Enqueue + `KadimHost` |
| `docs/chat-exports/2026-07-27-work-pc-session.md` | Sohbet yedeği |

---

## 4. Ev PC checklist

```text
1. git fetch origin --tags
2. git checkout release/v7.3.0-rc1   # veya main / develop (aynı RC1 + v8 glue)
3. @docs/HANDOFF_CONTINUE.md
4. @docs/WP_STAGING_REPORT.md
5. @docs/05_PROJECT_STATUS.md
6. Staging’e kadim-engine paketini koy; functions.php bootstrap
7. Elementor mount HTML; World 2 root DIŞINDA
8. Gallery shell’i #kadim-gallery-mount’a enjekte et (test-bed DEĞİL)
9. WP_STAGING_REPORT checklist’i işle → v8.1 Validation
```

Node (opsiyonel):
```text
node test/hero-reverse.spec.js
node test/lab-qa-v702.spec.js
node test/lab-responsive-v72.spec.js
node test/lab-production-v73.spec.js
```

---

## 5. Cursor Chat Transfer

- Repo yedek: `docs/chat-exports/2026-07-27-work-pc-session.md` (+ `.jsonl`)
- İsteğe bağlı: Chat Transfer eklentisi ile `.cursor-chat.json` export/import
- Hesap sohbet sync **yok** — Git handoff esas süreklilik

---

## 6. Yasaklar (Freeze)

- Engine redesign / timing / framing matrix / touch / SM değişiklikleri yok  
- Laptop 0.98 / Tablet 0.94 uygulanmaz  
- Sadece entegrasyon / host uyumu
