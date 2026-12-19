# Notice — Data Sources & Licences

**Current status (2026-12-19):** **Zero third-party datasets are downloaded or bundled in this repository.** TrashLit ships only its standalone engine, validation scripts, documentation, and empty web shell.

Every source downloaded in the future must be recorded here with its exact URL, snapshot date, reuse licence, attribution requirement, and owner approval date.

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
