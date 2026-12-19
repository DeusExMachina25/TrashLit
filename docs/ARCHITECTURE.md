# TrashLit Architecture

TrashLit is a **standalone, zero-dependency platform and engine** for mapping and assessing urban waste and waterway trash hotspots in Hyderabad. It shares no code, data stores, schemas, or runtime dependencies with `Floodlit` or `WaterHazard`.

## 1. Dual-domain separation
TrashLit treats land-side waste and waterway/nala trash as **distinct physical and operational systems** managed inside one repo and one engine:

1. **`land_msw` (Land-side MSW & GVPs)**
   - Covers street-level Garbage Vulnerable Points (GVPs), former community bin sites, transfer stations, market/vending waste pressure, and C&D edge dumping.
2. **`waterway_nala` (Waterway & Nala Trash)**
   - Covers open nalas, drains, culverts, bridge constrictions, lake inlets, floating/bankside debris accumulation, and interception infrastructure (screens, booms, skimmers).

Records from `land_msw` and `waterway_nala` are stored in separate bundle buckets and checked by `validateLayerBundle()` so they can never be silently merged.

## 2. Four evidence tiers
Every record carries an explicit `evidence_tier`:

| Tier | Spatial map layer? | Rules |
|---|---|---|
| `observed` | Yes (within its domain) | Verified real locations/reports with WGS84 coords, ISO `observed_at` date, `source_id`, and `verification_status`. |
| `infrastructure` | Yes (within its domain) | Dated real physical assets (transfer stations, bins, screens, booms) with `snapshot_date`, `source_id`, and `licence`. |
| `modelled_risk` | Yes (visually distinguished) | Must have `is_observed: false`, `range_type: "sensitivity_range"`, `0 <= score_low <= score_mid <= score_high <= 100`, and a full driver breakdown. |
| `context_benchmark` | **No** (card only) | National/state/city statistics (e.g. World Bank). Must carry `is_projection`, `provenance_verified`, and `map_plottable: false`. |

## 3. Core engine (`engine/src/`)
Pure ES modules shared identically between Node.js 22 (`tests/engine_audit.js`) and the browser (`web/app.js`):
- `constants.js` — frozen domain enums, evidence tiers, range label, and Hyderabad sanity bounding box (`17.15–17.65 N`, `78.15–78.75 E`).
- `schema.js` — strict validators for each tier and `validateLayerBundle()` enforcing zero cross-domain or cross-tier mixing.
- `scoring.js` — published-driver susceptibility scoring (`scoreLandCell`, `scoreWaterwaySegment`) with explicit sensitivity bands. Missing drivers are **never silently filled with optimism**: they are listed in `missing_drivers`, evaluated at `0` for `score_low` and `1` for the high-uncertainty bound (combined with the sensitivity margin and clamped to `[0, 100]`), widening the sensitivity range whenever data is incomplete.
- `index.js` — single public entry point.

Note: all score bands are **sensitivity ranges**, not statistical confidence intervals.

## 4. Data provenance kit (`data/`)
- `manifests/sources_registry.json` — single machine-readable registry of evaluated and candidate sources.
- `scripts/validate_manifest.py` — fails if any non-Hyderabad / non-dataset source is allowed onto a spatial map layer, or if `downloaded: true` points to a missing file.
- `scripts/validate_geojson.py` — CLI validator for future real GeoJSON files before ingestion.

## 5. Browser shell (`web/`)
Zero-build, zero-dependency static site (`index.html`, `styles.css`, `app.js`):
- Displays both domain panels (`land_msw`, `waterway_nala`) and the non-map `context_benchmark` slot.
- Renders an honest empty-state staging view until real Hyderabad datasets are approved and downloaded.
- Runs the real JS engine directly in the browser to validate user-selected local GeoJSON files without uploading anything to a server.
- Loads and displays the audited data source registry straight from `../data/manifests/sources_registry.json`.

## 6. Phased roadmap
- **MVP (`v0.1.0` scaffold):** Core engine, provenance registry, validators, automated audits, standalone web shell.
- **MVP data milestone (next, pending owner approval):** Verify licences and ingest approved real Hyderabad datasets (e.g. OSM base layers, Sept 2018 Urban Observatory SWM snapshot, real GHMC GVP list/field audits) + interactive map rendering (no country borders).
- **Phase 2:** Field & citizen report submission backend with photo verification and status tracking.
- **Phase 3:** Computer-vision pile detection prototype (trained/validated on local licensed imagery) and open-source routing (OSRM/VROOM + OSM once real depots, stops, and fleet constraints exist).
