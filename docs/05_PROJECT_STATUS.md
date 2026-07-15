# PROJECT STATUS

Date: 2026-07-14

Current focus: Final Hero -> Transition -> Gallery handoff stabilization

Completed in this pass:
- Hero final frame gate added: `kadim:hero:finished` is emitted only after the last frame is ready, drawn, and confirmed on the next RAF.
- Hero finalizing viewport lock added to prevent Astra/WordPress header movement from pulling the Hero out of view.
- Transition now emits `kadim:transition:ended` while the black overlay is still visible, so Gallery can prepare fullscreen underneath before the overlay fades out.
- Gallery scroll lock now starts before wrapper activation; first-entry state is tracked separately from later re-entry.
- CSS isolation added for `kadim-hero-active`, `kadim-hero-finalizing`, and `kadim-gallery-transition`.

Open priority queue:
1. Re-test on live WordPress with Astra header active.
2. Validate first pass: final Hero frame -> blur/black overlay -> intro/logo -> PlayCanvas ready -> overlay fade-out.
3. Validate second pass: Hero reverse -> Gallery re-entry without black overlay.
4. Validate Gallery lock auto-release and smooth exit to WordPress content/footer.
5. Verify console and network panel remain error-free on Hostinger.

## Türkçe
**Çift yönlü Scroll Bridge — Hero ↔ Gallery ↔ WP içerik**

Tamamlandı:
- 30 sn sonra scroll kilidi kalkar; galeri **tam ekranda kalır** (gezmeye devam)
- Aşağı scroll (intent) → yumuşak tam ekran çıkış → WP içeriğine devam
- Alttan yukarı scroll → yumuşak tam ekrana geri giriş + kısa follow efekti
- Tam ekranda ısrarlı yukarı scroll → Hero tersten scrub (son frame → baş)
- Hero reverse bitince galeri inline restore + scroll bridge yeniden aktif

Test: `test/engine-test.html` — `#wp-content-stub` ile aşağı/yukarı geçişleri doğrula.

---
## English
**Bidirectional Scroll Bridge — Hero ↔ Gallery ↔ WP content**

- 30s: lock release, fullscreen kept
- Scroll down: smooth exit to inline / WP content
- Scroll up from below: smooth re-enter fullscreen with follow
- Persistent scroll up in fullscreen: hero reverse scrub to frame 0
