# Changelog

All notable changes to TrashLit. Newest first.

## 2026-12-25: Map-first Hyderabad UI & slippy map engine (branch `antigravity/scaffold-platform`)

### Added
- **Zero-dependency slippy map engine (`web/map.js`):** Standard Web Mercator (`EPSG:3857`) high-DPI canvas map clamped to Hyderabad Metro (`z11–z18`, `17.15–17.65° N, 78.15–78.75° E`, no country borders) with keyless `Street` (OSM), `Dark` (CSS-inverted OSM sharing tile cache), and `Topo` (OpenTopoMap `z11–z17`) basemap switching, cursor-anchored wheel zoom, drag/pinch pan, parent-tile fallback cache, camera bookmarks, dynamic metric scale bar, live coordinate telemetry, dual-layer GeoJSON overlay rendering, and hit-test selection.
- **Provenance tracking for basemaps:** Added `osm_standard_tiles` and `opentopomap_tiles` to `data/manifests/sources_registry.json` and `NOTICE.md` (streamed live in browser, not downloaded). Updated `data/scripts/validate_manifest.py` and `tests/test_data_kit.py` so `basemap_only` sources cannot populate hotspot layers.

### Changed
- **Editorial map-first UI (`web/index.html`, `web/styles.css`, `web/app.js`):** Replaced the box-heavy empty form screen with a full-viewport (`100vw × 100vh`) live map, light/dark glassmorphic HUD, collapsible `land_msw` / `waterway_nala` layer switches, drag-and-drop local GeoJSON validator, feature inspection popover (with sensitivity-range bar), and slide-over provenance drawer.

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
