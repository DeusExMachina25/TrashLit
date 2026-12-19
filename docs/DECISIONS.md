# Architectural Decisions

## D1 — Standalone platform and engine isolated from Floodlit (2026-12-19)
- **Decision:** Build TrashLit strictly in its own repository (`DeusExMachina25/TrashLit`) with its own engine (`engine/src/`), data provenance kit (`data/`), UI (`web/`), CI, and `AGENTS.md`. Do not share files, branches, engines, or runtime coupling with `Floodlit` (or `WaterHazard`).
- **Why:** Prevents merge conflicts, keeps waste/GVP physics separate from flood hydraulics, and lets each project evolve and deploy cleanly on its own schedule.

## D2 — Dual-layer MVP: `land_msw` and `waterway_nala` as separate layers (2026-12-19)
- **Decision:** Support both **land-side MSW/GVPs** (`land_msw`) and **waterway/nala trash** (`waterway_nala`) inside one TrashLit engine, kept strictly in separate buckets, schemas, scoring specs, and UI layer groups.
- **Why:** Owner selected option **C** ("both as separate layers"). Land dumping and nala debris share the same city geography but have different drivers, assets, and verification workflows.

## D3 — Strict evidence-tier separation & exclusion of non-Hyderabad sources (2026-12-19)
- **Decision:** Enforce four evidence tiers (`observed`, `infrastructure`, `modelled_risk`, `context_benchmark`) in both Python and JS validators. Exclude the 4 audited sources (World Bank national CSV, DWSD West Bengal images, Recycleye WasteNet, Esri solver article) from all spatial map layers; only World Bank India records may appear later as a clearly labelled, provenance-checked non-map context card.
- **Why:** Protects credibility — national benchmarks, out-of-region images, unlicensed image sets, and routing documentation are not Hyderabad hotspot evidence.
