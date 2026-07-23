# AI DEVELOPMENT GUIDE

## TR

### Amaç
Bu rehber, Codex, Cursor, Gemini ve benzeri araçların aynı mühendislik yaklaşımıyla çalışmasını sağlamak için hazırlanmıştır.

### Çalışma Sırası
1. PROJECT_STATUS.md
2. **UX_MANIFESTO.md (`09`)** — UX kararı varsa zorunlu
3. DECISION_LOG.md
4. EXPERIENCE_SCENARIO.md (`07`) — handoff/scroll mekaniği
5. İlgili modül dokümanı
6. Kod

### Karar Kuralları
- Eksik bilgi varsa tahmin etme.
- Mimariyi değiştirme.
- UX niyeti için `09_UX_MANIFESTO.md` üstündür; Scenario onu uygular.
- First Experience kısaltma / Return→First zorlama yasak.
- Mevcut dosyaları geliştir.
- Tam modül teslim et.
- Her teslim sonunda dokümantasyonu güncelle.

---

## EN

Read project status and **`09_UX_MANIFESTO.md`** first for any UX work. Preserve architecture. Scenario (`07`) implements Manifest mechanics. Avoid assumptions; update documentation after every completed module.
