# WORDPRESS BOUNDARY

## 🇹🇷 Türkçe

WordPress yalnızca motoru **host** eder (başlatır + mount sağlar).

```text
functions.php / loader
→ mount (#kadim-experience-root)
→ Kadim Engine (World 1)
→ Soft Exit
→ normal WP içeriği (World 2, aynı sayfa)
```

İş mantığı tema / Elementor’a yayılmaz.  
**Resmi host sözleşmesi:** `HOST_BOUNDARY_CONTRACT.md` (Option B).

---

## 🇬🇧 English

WordPress only **hosts** the engine (boot + mount).

```text
functions.php / loader
→ mount (#kadim-experience-root)
→ Kadim Engine (World 1)
→ Soft Exit
→ normal WP content (World 2, same page)
```

Business logic stays inside the engine.  
**Official host contract:** `HOST_BOUNDARY_CONTRACT.md` (Option B).
