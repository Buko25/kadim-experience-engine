# DEPLOY PACKAGE VERIFICATION — v8.0.6

**Date:** 2026-07-28  
**Sprint:** Cross Platform Deployment Package Fix  
**Issue:** Previous ZIP used Windows `\` inside entry names → Hostinger/Linux treated names as flat files  
**Fix:** Regenerate ZIP with **forward-slash (`/`) entry paths only**  
**Runtime:** Unchanged (packaging only)

---

## Output artifact

| Item | Value |
|------|-------|
| **Fixed ZIP** | `kadim-experience-engine-v7.3.0-rc1-deploy-fixed.zip` |
| Size | ~56.55 MB |
| Source tree | `DEPLOY_PACKAGE/Hostinger/` |
| Method | .NET `ZipArchive` + `CreateEntryFromFile` with `entryName = rel.Replace("\\", "/")` |

**Do not use** the older `kadim-experience-engine-v7.3.0-rc1-deploy.zip` on Hostinger (backslash paths).

---

## Archive structure (verified)

Internal paths use `/` only. Examples:

```text
README_DEPLOY.md
INSTALLATION.md
PACKAGE_CONTENTS.md
VERSION_MANIFEST.md
DEPLOYMENT_CHECKLIST.md
kadim-engine/gallery.config.json
kadim-engine/kadim-engine-loader.php
kadim-engine/assets/img/Kedim_Frame_0001.webp
kadim-engine/assets/img/Kedim_Frame_0407.webp
kadim-engine/assets/video/Logo_hareketli.mp4
kadim-engine/css/gallery-shell.html
kadim-engine/js/core/kadim.flags.js
kadim-engine/wp/kadim-elementor-mount.html
```

Directory prefixes confirmed via entry name prefixes:

- `kadim-engine/`
- `kadim-engine/assets/`
- `kadim-engine/assets/img/`
- `kadim-engine/js/`
- `kadim-engine/css/`

---

## ZIP verification (automated)

| Check | Result |
|-------|--------|
| Total entries | 439 |
| Entries containing `\` | **0** |
| WebP frames | **407** |
| Files under `kadim-engine/assets/img/` | 407 |
| Files under `kadim-engine/js/` | 15 |
| Files under `kadim-engine/css/` | 5 |
| `gallery.config.json` | PASS |
| `kadim-engine-loader.php` | PASS |
| Deploy docs at ZIP root | PASS |
| `.git` / lab / test paths | Absent |

Sample listed paths (no backslashes):

```text
kadim-engine/assets/img/Kedim_Frame_0001.webp
kadim-engine/js/core/kadim.flags.js
INSTALLATION.md
```

---

## Cross-platform compatibility

| Platform | Expectation |
|----------|-------------|
| Windows Explorer / 7-Zip | Extracts hierarchy normally |
| Linux `unzip` | Creates real directories |
| Hostinger File Manager | Creates `kadim-engine/assets/img/…` folders (not literal `\` filenames) |
| macOS Archive Utility | Compatible (ZIP + `/` paths) |

ZIP spec: entry names are relative paths with `/` separators — required for portable ZIP.

---

## Hostinger compatibility

1. Upload **`…-deploy-fixed.zip`** to `public_html/`  
2. Extract  
3. Confirm File Manager shows nested folders, e.g. `kadim-engine` → `assets` → `img`  
4. Open `/kadim-engine/assets/img/Kedim_Frame_0001.webp` in browser → 200  
5. Continue with `INSTALLATION.md`

If you previously extracted the broken ZIP, **delete** any files whose names contain `\`, then extract the fixed archive into a clean `kadim-engine/` tree.

---

## Rules compliance

- No runtime / asset / feature changes  
- Packaging process only  
- RC1 payload identical; path encoding fixed
