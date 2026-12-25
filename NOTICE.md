# Notice — Data Sources & Licences

**Current status (2026-12-25):** **Zero third-party waste/hotspot datasets are downloaded or bundled in this repository.** The web UI streams live Hyderabad map tiles directly in the browser (listed below) and plots zero synthetic hotspots.

Every source downloaded in the future must be recorded here with its exact URL, snapshot date, reuse licence, attribution requirement, and owner approval date.

## Live basemap tiles (streamed in browser only — not bundled/downloaded)

| Source | URL(s) | Licence / attribution | Downloaded? | Notes |
|---|---|---|---|---|
| OpenStreetMap Standard raster tiles | https://tile.openstreetmap.org/ · https://operations.osmfoundation.org/policies/tiles/ | ODbL · `© OpenStreetMap contributors` | No | Powers both `Street` and CSS-inverted `Dark` modes with zero API keys; viewport clamped to Hyderabad Metro (no country borders). |
| OpenTopoMap terrain & contour tiles | https://opentopomap.org/about · https://www.openstreetmap.org/copyright | CC BY-SA 3.0 (OpenTopoMap) / ODbL (OpenStreetMap data) · `© OpenStreetMap contributors · © OpenTopoMap (CC-BY-SA)` | No | Optional `Topo` basemap toggle streamed live in the browser (`z11–z17`, clamped to Hyderabad Metro). |

## Evaluated external sources (NOT downloaded; NOT used as Hyderabad hotspot layers)

| Source | URL(s) | Licence / reuse status | Downloaded? | Status in TrashLit |
|---|---|---|---|---|
| World Bank Data360 API & attached CSV | https://datacatalog.worldbank.org/infrastructure-data/search/dataset/0039597/what-a-waste-global-database · https://github.com/worldbank/open-api-specs | World Bank Open Data terms (check individual indicator provenance; some India rows lack source details in CSV) | No | National context card only, after provenance verification and projection labelling. Not a city hotspot layer. |
| DWSD paper and dataset (West Bengal) | https://pmc.ncbi.nlm.nih.gov/articles/PMC11848783/ · https://data.mendeley.com/datasets/gr99ny6b8p.1 | Unverified — check Mendeley Data record licence before reusing any files | No | Not used for hotspots. Candidate reference for a future CV prototype only. |
| Recycleye WasteNet | https://recycleye.com/wastenet/ | Proprietary / no public download or reuse licence stated | No | Rejected unless written access and licence are granted by Recycleye. |
| Esri waste collection solver article | https://www.esri.in/en-in/newsroom/blog/arcgis-waste-collection-solver-india · https://doc.esri.com/en/arcgis-pro/latest/help/analysis/networks/waste-collection-analysis-layer.html | Commercial ArcGIS documentation/article (not a dataset) | No | Reference methodology only; not a Hyderabad dataset or result. |

## Candidate Hyderabad sources (awaiting verification & owner approval before download)

| Source | URL | Licence / reuse status | Downloaded? | Notes |
|---|---|---|---|---|
| World Bank *What a Waste* city-level dataset | https://datacatalog.worldbank.org/infrastructure-data/search/dataset/0039597/what-a-waste-global-database | Needs check on dataset record & Hyderabad row provenance | No | Separate from the national CSV; verify Hyderabad coverage before deciding. |
| Hyderabad Urban Observatory (GHMC Sept 2018 SWM layers) | https://hyderabad.urbanobservatory.in/data/ | Needs licence & redistribution check | No | Candidate dated infrastructure snapshot (Solid Waste Transfer Stations, Dumper Bins). |
| OpenStreetMap Hyderabad extract | https://www.openstreetmap.org/copyright | ODbL (attribution required: `© OpenStreetMap contributors`) | No | Candidate base context (roads, markets, nalas/waterways, waste facilities). |
| GHMC GVP lists / municipal field audits | Not yet obtained | Public record / RTI — verify upon receipt | No | Needed for real `observed` `land_msw` hotspots. |
| EPIC India / TERI / GHMC Jawahar Nagar MSW study (Dec 2026) | https://epic.uchicago.in/wp-content/uploads/2026/12/True-cost-of-MCW-1.pdf | Published report — verify citation terms | No | City processing benchmark reference only (not hotspot coordinates). |
| ASCI Hyderabad GVP survey (Feb 2023) | Document referenced via public summaries | Needs primary source & licence verification | No | Qualitative/statistical reference for published GVP drivers. |
| IIIT-H / United Way Hyderabad Sangareddy GVP IoT+CV paper (Nov 2025) | https://arxiv.org/pdf/2511.07325 | Academic preprint — verify dataset access/licence separately | No | Future Phase 3 CV literature reference (Sangareddy, not Hyderabad GVP map). |
