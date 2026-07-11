# TRANSITION ENGINE

## TR

### Amaç
Hero → Gallery geçişini yönetir. Gallery iframe yüklemez.

### Akış
1. Dinler: `kadim:hero:finished`
2. Overlay gösterir + intro video `play()`
3. Emit: `kadim:transition:start`
4. Video bitince overlay fade-out
5. Emit: `kadim:transition:ended` (+ legacy `kadim:transition:end`)

### Public API
- initialize() / init()
- start(payload?)
- destroy()
- getState()

### Gallery bağı
Gallery Engine yalnızca `kadim:transition:ended` sonrası iframe `src` atar.

---

## EN

Transition Engine owns the intro overlay/video between Hero and Gallery. It emits `kadim:transition:ended` when complete so Gallery can safely start iframe loading.
