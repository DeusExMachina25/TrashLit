# Changelog

All notable changes to TrashLit. Newest first.

## 2026-12-19: Standalone MVP scaffold (branch `antigravity/scaffold-platform`)

### Added
- **Standalone repository governance:** `AGENTS.md` (with `CLAUDE.md` and `GEMINI.md` pointers), `README.md`, `NOTICE.md`, `package.json` (zero dependencies), `.gitattributes`, `.gitignore`, `.github/workflows/ci.yml`, `.github/PULL_REQUEST_TEMPLATE.md`.
- **Documentation:** `docs/DATA_SOURCES.md` (recording the audit of World Bank Data360 CSV, DWSD West Bengal, Recycleye WasteNet, and Esri waste collection solver, plus Hyderabad candidate sources), `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` (D1–D3), and `docs/HANDOFF.md`.
- **Core dual-layer engine (`engine/src/`):** Pure ESM modules enforcing strict separation between `land_msw` and `waterway_nala` and across `observed`, `infrastructure`, `modelled_risk`, and `context_benchmark` evidence tiers, plus published-driver sensitivity-range scoring (`scoreLandCell`, `scoreWaterwaySegment`).
- **Data provenance kit (`data/`):** `data/manifests/sources_registry.json`, `data/scripts/validate_manifest.py`, `data/scripts/validate_geojson.py`, and `.gitkeep` placeholders for `raw/` and `processed/` (no external datasets downloaded).
- **Standalone web shell (`web/`):** Zero-dependency dark-slate UI with separate `land_msw` and `waterway_nala` layer controls, non-map context slot, honest empty-state staging area, dynamic source audit table, and local in-browser GeoJSON validator.
- **Automated audits (`tests/`):** `tests/engine_audit.js` (`TRASHLIT_ENGINE_AUDIT_OK`) and `tests/test_data_kit.py` (`TRASHLIT_DATA_KIT_OK`).

### Isolation
- Built strictly inside `DeusExMachina25/TrashLit`. `Floodlit` and `WaterHazard` were not modified or referenced at runtime.
