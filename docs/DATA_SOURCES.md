# Data Sources Audit & Prospects

Last updated: **2026-12-19**. TrashLit follows a strict **real-data-only** rule: zero synthetic Hyderabad hotspots, and no dataset is downloaded without owner approval and licence verification.

See `data/manifests/sources_registry.json` for the machine-readable version enforced by `data/scripts/validate_manifest.py`.

---

## 1. Audited external sources (fit for the Hyderabad hotspot map)

| Source | What it can support | Fit for the Hyderabad hotspot map |
|---|---|---|
| **World Bank Data360 API and attached CSV** | National waste benchmarks and context | Country-level only: it has India records, but **no Hyderabad records or map points**. It could support a clearly labelled **national context card**, not a city hotspot layer. Some India rows lack source details in the CSV, so each metric's provenance needs checking before use. Projection years must be labelled as projections. The World Bank catalog also lists a separate city-level dataset; its Hyderabad coverage and source details would need checking before deciding whether it helps. [World Bank catalog](https://datacatalog.worldbank.org/infrastructure-data/search/dataset/0039597/what-a-waste-global-database) · [Data360 API specs](https://github.com/worldbank/open-api-specs) |
| **DWSD paper and dataset** | Waste-image segmentation research | Contains annotated waste images from **West Bengal**, not Hyderabad locations or reports. It may be useful for a future image-analysis prototype, but it is **not evidence of where Hyderabad hotspots are**. Check the dataset record's licence before reusing its files. [Paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC11848783/) · [Mendeley Data record](https://data.mendeley.com/datasets/gr99ny6b8p.1) |
| **Recycleye WasteNet** | Industrial waste-sorting computer vision | Describes a large set of material-recovery-facility images, but **doesn't provide a public download or reuse licence**. It is **not a source of hotspot locations**. Use would depend on access and permission from Recycleye. [WasteNet](https://recycleye.com/wastenet/) |
| **Esri waste collection solver article** | Reference for possible future route planning | A **route-optimization example, not a dataset**. Applying it in Hyderabad would require local collection stops, roads, depots, vehicle details and service constraints, plus the relevant Esri licensing or service access. Its fleet-travel savings claim is **not a Hyderabad result**. [Esri India article](https://www.esri.in/en-in/newsroom/blog/arcgis-waste-collection-solver-india) · [Esri solver documentation](https://doc.esri.com/en/arcgis-pro/latest/help/analysis/networks/waste-collection-analysis-layer.html) |

### Summary verdict
**None of the four sources above may populate TrashLit's `observed`, `infrastructure`, or `modelled_risk` map layers.** That guardrail is enforced automatically by `data/scripts/validate_manifest.py` and `engine/src/schema.js`.

---

## 2. Candidate real Hyderabad sources (NOT downloaded yet — owner approval required)

These sources are candidates to verify before deciding what to download for real Hyderabad layers:

| Candidate ID | Source | Domain / tier | Why it is relevant | Open checks before download |
|---|---|---|---|---|
| `worldbank_what_a_waste_city_level` | World Bank *What a Waste* city-level dataset | `context_benchmark` (city) | Separate city-level companion to the national CSV | Check whether Hyderabad is included, year, primary source, and licence. |
| `hyderabad_urban_observatory_swm_2018` | [Hyderabad Urban Observatory](https://hyderabad.urbanobservatory.in/data/) | `land_msw` / `infrastructure` | Sept 2018 geolocated GHMC Solid Waste Transfer Stations & Dumper Bins (former bin sites are a known GVP driver) | Verify download format, licence/redistribution terms, and mark clearly as Sept 2018 historical snapshot. |
| `osm_hyderabad_extract` | [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) | `land_msw` + `waterway_nala` / `infrastructure` & base context | Roads, markets, waste facilities, nalas/drains, and lakes | Verify extract bounds, snapshot date, and maintain `© OpenStreetMap contributors` attribution. |
| `ghmc_gvp_list` | GHMC Garbage Vulnerable Points (GVP) list / field audits | `land_msw` / `observed` | Actual municipal/verified illegal dumping points | Not yet obtained; intake schema is ready in `engine/src/schema.js`. |
| `epic_india_jawahar_nagar_2026` | [EPIC India / TERI / GHMC Jawahar Nagar MSW study (Dec 2026)](https://epic.uchicago.in/wp-content/uploads/2026/12/True-cost-of-MCW-1.pdf) | `context_benchmark` (city) | City-level processing cost/methane framing | Benchmark reference only — not hotspot points. Verify citation terms. |
| `asci_hyderabad_gvp_2023` | ASCI Hyderabad GVP survey (Feb 2023) | Driver citation reference | Published local drivers of GVP formation (former bin sites, street sweeping, collection gaps) | Obtain primary report to verify exact percentages before citing figures in UI. |
| `iiith_sangareddy_gvp_cv_2025` | [IIIT-H / United Way Hyderabad GVP IoT+CV paper](https://arxiv.org/pdf/2511.07325) | Future Phase 3 CV reference | Telangana street-level GVP camera monitoring (Sangareddy, not Hyderabad map points) | Check dataset release/licence separately before any CV prototype. |
