# PUBLIC API

## TR

Hero Engine dışarıya yalnızca gerekli metodları açmalıdır.

Mevcut API

initialize()
start()
restart()
destroy()
getState()
getSpatialState()
updateTimeline(progress)
finish()

Kurallar

- İç fonksiyonları public yapma.
- Public API geriye dönük uyumluluğunu koru.
- İsim değiştirmeden önce karar kaydı oluştur.

---

## EN

Expose only stable methods. Preserve backwards compatibility whenever possible.
