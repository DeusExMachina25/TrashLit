# TrashLit Data Kit

Real-data provenance ledger and validation scripts for TrashLit.

- `manifests/sources_registry.json` — single machine-readable ledger of audited external sources and candidate Hyderabad sources.
- `scripts/validate_manifest.py` — checks schema completeness, blocks non-Hyderabad sources from spatial layers, and verifies that any `downloaded: true` entry actually exists on disk.
- `scripts/validate_geojson.py` — validates a GeoJSON `FeatureCollection` against TrashLit domain, evidence-tier, provenance, and Hyderabad bounding-box rules.
- `raw/` and `processed/` — git-ignored folders reserved for real approved downloads (currently empty).

## Policy
1. Ask the owner before downloading any external dataset.
2. Never put synthetic Hyderabad hotspots into `raw/` or `processed/`.
3. Record exact URL, snapshot date, and licence in both `NOTICE.md` and `manifests/sources_registry.json`.

## Usage
```bash
python3 data/scripts/validate_manifest.py
python3 data/scripts/validate_geojson.py path/to/real_layer.geojson
```
