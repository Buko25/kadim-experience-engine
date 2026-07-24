# HOST BOUNDARY CONTRACT

**Status:** APPROVED  
**Decision:** **025** (Option B accepted) · **025b** (this contract)  
**Date:** 2026-07-24  
**Architecture:** Hardened Same-Document Host Boundary  
**UX authority:** `09_UX_MANIFESTO.md`  
**Review blueprint:** `EMBEDDED_ARCHITECTURE_REVIEW_v72.md`  
**Related:** `14_WORDPRESS_BOUNDARY.md`, `23_WORDPRESS_INTEGRATION.md`, `03_ARCHITECTURE.md`

**Scope of this document:** Formal host architecture only.  
**Out of scope:** Implementation, Responsive coding, WordPress staging code.

---

## 1. Official model

Kadim Experience Engine uses **Option B — Hardened Same-Document Host Boundary**.

- One document, one native scroll timeline (Soft Exit → continue into the same WordPress page).
- Engine lives in a **sealed root** (example: `#kadim-experience-root`).
- WordPress / Elementor / Astra **host** the engine; they do not own its runtime.
- PlayCanvas remains a **nested iframe** (Scene Launcher). Unchanged.

Full-engine iframe (Option D) and full-engine Shadow DOM (Option C) are **rejected as primary** host models.

---

## 2. World 1 — Kadim Experience Engine

World 1 owns the experience runtime. Everything inside the sealed root belongs to the engine.

**Owns:**

| Domain | Examples |
|--------|----------|
| Hero / Story | Frame sequence, scrub, reverse (product-gated) |
| Timing / perception | Observation Time, Soft Morph, cinematic cues |
| Gallery | PlayCanvas Scene Launcher (iframe), fullscreen / soft morph |
| Exit | Soft Exit rail, Esc, return-to-page scroll handoff |
| Runtime | State machine (`KadimPhase`), controllers, scroll / fullscreen logic |
| Surface | CSS/JS under engine ownership inside the sealed root |

**Sealed root (contractual example):**

```text
#kadim-experience-root
```

Nothing outside this root should style, script, or re-parent World 1 internals.

---

## 3. World 2 — WordPress

World 2 is normal site content and chrome. It must never control the Experience Engine.

**Contains (non-exhaustive):**

- Elementor, Astra Pro
- Standard page content, forms, footer, widgets
- Future: WooCommerce, Gutenberg blocks as page content
- Theme / plugin scripts that belong to the host page

WordPress **only hosts** the engine (enqueue + mount). Business logic stays in World 1.

---

## 4. Host Boundary

Elementor is **not** responsible for the experience. Its only role is to provide a **mount point**.

```text
Elementor Section (mount stub only)
        ↓
Kadim Experience Root  (#kadim-experience-root)
        ↓
Engine Runtime (Hero · Gallery · Soft Exit · State)
        ↓
PlayCanvas iframe (Scene Launcher — unchanged)
        ↓
Soft Exit
        ↓
Return to normal WordPress content (same page scroll)
```

**Principle:** Responsive and layout behavior for the experience are designed **inside the Experience Root**. WordPress allocates space; it does not design the experience.

---

## 5. Ownership Rules

| Concern | Owner |
|---------|--------|
| Experience UX (First / Return) | World 1 + Manifest |
| Engine DOM inside sealed root | World 1 |
| PlayCanvas app / assets | PlayCanvas (via iframe) |
| Mount stub placement on page | World 2 (Elementor / template) |
| Content below Soft Exit | World 2 |
| Astra header/footer chrome | World 2 |
| Scroll continuity after Soft Exit | Shared document scroll; engine releases ownership of scroll lock |

**Architecture Freeze** (modules, gallery-shell immutability, Scene Launcher role) remains in force **inside** World 1. This contract defines the **embedding boundary around** that freeze — it does not reopen module internals.

---

## 6. Allowed Communication

| Channel | Direction | Purpose |
|---------|-----------|---------|
| Mount presence | WP → Engine | Root element exists; loader boots engine |
| Enqueue / asset URLs | WP → Engine | Scripts, styles, config paths |
| Public events / STATUS | Engine → page | Observability, analytics hooks (read-only consumers) |
| Soft Exit completion | Engine → document | Unlock / allow normal page scroll into World 2 |
| Config JSON | Host file → Engine | e.g. gallery config — no hard-coded WP URLs in engine logic |

Parent page may **listen**; it must not drive Hero/Gallery/state transitions.

---

## 7. Forbidden Coupling

- Elementor widgets **inside** `#kadim-experience-root`
- Theme/plugin CSS that targets engine internals (non-prefixed, global bleed)
- WP/Elementor JS calling into private engine modules or mutating engine DOM
- Engine business logic in `functions.php`, Elementor HTML widgets, or theme templates
- Treating the whole Experience as one Elementor “section design” problem
- Moving Soft Exit → WP into a **second page** or full-engine iframe solely for isolation
- Replacing PlayCanvas iframe with same-document PlayCanvas (out of scope; not planned)

---

## 8. Mount Strategy

1. Host page provides an empty sealed root (shortcode, HTML widget, or template hook).
2. Engine loader attaches to that root only.
3. World 2 content is **siblings below** (or otherwise outside) the root — never children of engine runtime nodes.
4. Sticky / fullscreen / morph run under engine CSS scoped to the root (and documented global helpers only when unavoidable, e.g. `body.kadim-*` phase classes).
5. After Soft Exit, user continues on the **same** document into World 2 (Manifest continuity).

v8 WordPress staging must implement against this mount contract — not invent a parallel embedding model.

---

## 9. Future Compatibility

| Need | Under this contract |
|------|---------------------|
| WooCommerce / shop blocks below experience | World 2 — natural |
| Multi-language | WP host; engine strings/config separate |
| Second experience page | Second mount + same engine package |
| Headless / non-WP host | Allowed — mount + enqueue abstraction |
| Stronger isolation later | Optional **Hybrid (E)** for hostile subtrees only; scroll shell stays native |
| Analytics / GTM | Parent page; engine emits events/STATUS |

---

## 10. Hierarchy (docs)

1. **`09_UX_MANIFESTO.md`** — UX intent (First / Return)  
2. **`HOST_BOUNDARY_CONTRACT.md`** — host / two-worlds architecture *(this file)*  
3. **`07_EXPERIENCE_SCENARIO.md`** — mechanical handoff/scroll under Manifest  
4. Architecture Freeze + Decision Log — internals and history  

On conflict about **where the engine lives relative to WordPress**, this contract wins over ad-hoc Elementor practice. On conflict about **UX intent**, Manifest wins.

---

## 11. Gate for v7.2+

- [x] Accept Option B  
- [x] Reject full-engine iframe (D) as primary  
- [x] Reject full-engine Shadow DOM (C) as primary  
- [x] Elementor = mount stub only  
- [x] v7.2 Phase A — Responsive Experience Engine (Decision **026**, `RESPONSIVE_REPORT_v72.md`)  
- [ ] v7.2 Phase B — headed viewport polish if needed  
- [ ] v8 WP staging against sealed-root mount  

*Decision 025b formalized the host model. Decision 026 implements Phase A layout under that model without changing timings or the state machine.*
