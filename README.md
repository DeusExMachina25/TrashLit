# TrashLit

Standalone dual-layer urban waste and waterway trash hotspot platform and engine for **Hyderabad**.

> **Strict isolation:** TrashLit is completely independent from `Floodlit` (and `WaterHazard`) — its own repository, engine, schemas, data provenance ledger, and web interface. Zero shared code or runtime coupling.

## Core design principle
TrashLit separates **two spatial domains** and **four evidence tiers** so nothing is conflated or misrepresented:

- **Domain 1 — `land_msw`:** Land-side municipal solid waste, Garbage Vulnerable Points (GVPs), former bin sites, and transfer/collection infrastructure.
- **Domain 2 — `waterway_nala`:** Nala, drain, culvert, and lake-inlet floating/bankside trash accumulation and interception infrastructure.

Within each domain, TrashLit keeps three distinct spatial tiers (plus one strictly non-map tier):
1. **`observed`** — Verified real reports, GVP lists, or timestamped field audits.
2. **`infrastructure`** — Dated real civic assets (transfer stations, bins, screens, booms) with source and licence.
3. **`modelled_risk`** — Transparent susceptibility scores (`is_observed: false`) reported as **sensitivity ranges**, never statistical confidence intervals.
4. **`context_benchmark`** — Non-map national/state/city statistics (e.g. World Bank India records once provenance-verified; projections labelled as projections).

## MVP vs. later phases
- **MVP (current scaffold — `v0.1.0`):**
  - Zero-dependency dual-layer validation & sensitivity-range scoring engine (`engine/src/`).
  - Data provenance registry & audit scripts (`data/`), recording the audit of 4 candidate external sources and listing real Hyderabad sources pending owner approval.
  - Standalone dark-slate web shell (`web/`) with separated `land_msw` / `waterway_nala` layer controls, honest empty-state staging area, dynamic source audit table, and local in-browser GeoJSON validator.
- **Phase 2 (later):** Verified real Hyderabad data ingestion (pending owner approval), interactive map basemap (no country borders), ward scorecards, and field/citizen report intake.
- **Phase 3 (later):** Computer-vision pile detection prototype (e.g. referencing local GVP camera literature) and open-source collection route optimization (only once real depots, stops, trucks, and constraints exist).

## Directory layout
```text
TrashLit/
├── AGENTS.md / CLAUDE.md / GEMINI.md   # Shared rules for all AI agents
├── NOTICE.md                           # Third-party attribution & licence ledger
├── CHANGELOG.md                        # Dated change log
├── docs/
│   ├── ARCHITECTURE.md                 # Engine & dual-layer architecture
│   ├── DATA_SOURCES.md                 # Audited candidate sources & Hyderabad prospects
│   ├── DECISIONS.md                    # Architectural decisions (D1–D3)
│   └── HANDOFF.md                      # Living handoff & active work table
├── engine/src/                         # Pure ESM core engine (Node 22 + browser)
├── data/
│   ├── manifests/sources_registry.json # Machine-readable provenance ledger
│   ├── scripts/                        # Manifest & GeoJSON validators (Python stdlib)
│   ├── raw/                            # Git-ignored real downloads (.gitkeep only)
│   └── processed/                      # Git-ignored processed layers (.gitkeep only)
├── web/                                # Standalone zero-dependency browser UI
└── tests/                              # Offline engine & data-kit audits
```

## Quickstart
Requires **Node.js 22+** and **Python 3.12+** (zero external packages needed).

```bash
# Run both automated audits
npm run audit
# (or individually)
node tests/engine_audit.js     # prints TRASHLIT_ENGINE_AUDIT_OK
python3 tests/test_data_kit.py # prints TRASHLIT_DATA_KIT_OK

# Preview the standalone web shell locally
npm run serve
# Then open http://localhost:4173/web/
```

No external datasets are downloaded yet. See [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md) and [`NOTICE.md`](NOTICE.md) before adding data.
