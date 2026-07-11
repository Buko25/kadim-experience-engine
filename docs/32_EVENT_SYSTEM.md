# EVENT SYSTEM

## TR

Olaylar modüller arası iletişim içindir.

Zincir:

`kadim:hero:finished`
→ Transition (`kadim:transition:start` … `kadim:transition:ended`)
→ Gallery (`kadim:gallery:loading` → `ready` → `entered`)

Hero handoff:
- `kadim:hero:finished` → Transition Engine başlar
- Payload: `{ previous, current, progress, frame, frameCount }`

Transition:
- `kadim:transition:start`
- `kadim:transition:ended` — Gallery iframe tetikleyicisi
- `kadim:transition:end` — legacy alias (aynı anda emit)

Gallery:
- `kadim:gallery:loading`
- `kadim:gallery:ready`
- `kadim:gallery:entered`
- `kadim:gallery:left`

Kurallar

- Aynı olayı iki farklı isimle oluşturma (ended birincil; end yalnızca alias).
- Event isimlerini değiştirme.
- Yeni event ekleniyorsa dokümantasyonu güncelle.

---

## EN

Event chain: hero:finished → transition:ended → gallery iframe load.
