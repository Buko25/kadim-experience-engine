# WORDPRESS INTEGRATION

## TR

Motor WordPress'e bağımlı değildir.

WordPress sadece başlatıcıdır.

Önerilen akış:

functions.php
→ bootstrap.js
→ loader.js
→ Kadim Engine

Engine tema içinde 'kadim-engine' klasöründe izole tutulur.

Amaç:
- Tema kodunu kirletmemek
- Taşınabilirlik
- Kolay bakım

---

## EN

WordPress is only the host application. Business logic remains inside the engine.
