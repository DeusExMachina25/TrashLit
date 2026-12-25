# TrashLit Handoff

Living status document so any agent (Claude Code, Codex, Antigravity) or the owner can pick up immediately.

## Current state (2026-12-25)
- **Branch:** `antigravity/scaffold-platform` (default branch on `DeusExMachina25/TrashLit`; `main` not created yet).
- **Version:** `v0.1.0` standalone MVP with full-viewport interactive Hyderabad slippy map (`web/map.js`), floating editorial light/dark glass HUD, drag-and-drop GeoJSON validation, and slide-over provenance drawer.
- **Data downloaded:** **None.** Basemap tiles stream live from OpenStreetMap (`Street` and CSS-inverted `Dark`) and OpenTopoMap (`Topo`) with zero API keys, strictly clamped to Hyderabad Metro (`z11–z18`, no country borders). Zero synthetic Hyderabad hotspots exist anywhere in `data/` or `web/`.
- **Isolation:** Completely separate from `Floodlit` and `WaterHazard` (`Floodlit` untouched).

## Who is working on what
Every agent adds a row before starting and removes it when the PR merges or closes.

| Agent | Branch / PR | Files | Started |
|---|---|---|---|
| Antigravity | `antigravity/scaffold-platform` | Standalone scaffold + map-first Hyderabad UI (`web/map.js`, `web/index.html`, `web/styles.css`, `web/app.js`, registry/docs) | 2026-12-19 |

## How to run
Requires Node.js 22+ and Python 3.12+ (zero external installs):
```bash
node tests/engine_audit.js       # expects TRASHLIT_ENGINE_AUDIT_OK
python3 tests/test_data_kit.py   # expects TRASHLIT_DATA_KIT_OK
npm run serve                    # serves http://localhost:4173/web/
```

## Decisions made (and why)
- **D1:** Standalone repo, platform, and engine isolated from `Floodlit`.
- **D2:** Dual-layer MVP (`land_msw` + `waterway_nala` strictly separated in one engine).
- **D3:** Four audited external sources excluded from hotspot map layers; strict `observed` / `infrastructure` / `modelled_risk` / `context_benchmark` tier separation enforced by validators.

## Open items & questions for owner
1. **Push permission:** Confirm whether to push `antigravity/scaffold-platform` to the public GitHub repo `DeusExMachina25/TrashLit` (and whether to initialize `main` with this scaffold or open a PR).
2. **Real Hyderabad data approval:** Decide which candidate sources to inspect/download first:
   - World Bank *What a Waste* city-level dataset (check if Hyderabad is present and verify provenance)
   - Hyderabad Urban Observatory (Sept 2018 GHMC Solid Waste Transfer Stations & Dumper Bins — verify licence first)
   - OpenStreetMap Hyderabad extract (ODbL — roads, markets, nalas/waterways, waste facilities)
   - Any local file you already have (e.g. the World Bank national CSV or a GHMC GVP list)
3. **Primary source checks:** Locate primary copy/licence for the ASCI 2023 Hyderabad GVP survey and EPIC India / GHMC Dec 2026 Jawahar Nagar study before quoting specific figures in the UI.

## Next steps
1. Owner reviews and approves pushing the initial scaffold to `DeusExMachina25/TrashLit`.
2. Owner approves inspecting/downloading selected real Hyderabad datasets and verifies their licences in `NOTICE.md`.
3. Add interactive map rendering (no country borders) wired to real validated `land_msw` and `waterway_nala` GeoJSON layers.
