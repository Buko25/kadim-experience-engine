# Chat exports — nasıl kullanılır?

Bu klasördeki dosyalar **Cursor Chat Transfer Import ile açılmaz.**

## Neden?

| Dosya | Format | Ne için |
|--------|--------|---------|
| `*.md` | Okunabilir Markdown | Yeni sohbette `@docs/chat-exports/...md` ile bağlam |
| `*.jsonl` | Agent transcript (satır satır `role`/`message`) | Ham yedek / `export-agent-chat.js` kaynağı |
| `*.cursor-chat.json` | Cursor SQLite export (`allComposers` + `composers` + `bubbles`) | **Yalnızca** Chat Transfer → Import |

Chat Transfer Import şunu ister:

```json
{
  "allComposers": [ ... ],
  "composers": { "<id>": "..." },
  "bubbles": { "<id>": [ ... ] }
}
```

`2026-07-28-wp-integration-session.jsonl` ise agent transcript’tir (ör. `{"role":"user","message":{...}}`).  
`.md` JSON bile değildir. Bu yüzden Import “tanımıyor” / Invalid export file format der — dosya bozuk değil, **yanlış araç**.

## Bu PC’de ne yapmalısın?

### A) Bağlam (çalışır — önerilen)

Yeni Agent sohbetinde:

```text
@docs/HANDOFF_CONTINUE.md
@docs/05_PROJECT_STATUS.md
@docs/chat-exports/2026-07-28-wp-integration-session.md
Kaldığımız yerden devam et.
```

### B) Sol panelde eski chat listesi gibi görmek

İş PC’de (sohbetin yaşadığı makinede):

1. Cursor Chat Transfer → **Export Chats**
2. `birsey.cursor-chat.json` kaydet
3. O dosyayı bu PC’ye kopyala
4. Burada **Import Chats** → `.cursor-chat.json` seç
5. Cursor’ı tamamen kapatıp aç

`scripts/export-agent-chat.js` **asla** `.cursor-chat.json` üretmez; agent transcript → md/jsonl çevirir.

## Yeni transcript yedeği almak

```powershell
node scripts/export-agent-chat.js `
  "$env:USERPROFILE\.cursor\projects\<proje>\agent-transcripts\<id>\<id>.jsonl" `
  docs/chat-exports/YYYY-MM-DD-session.md
```
