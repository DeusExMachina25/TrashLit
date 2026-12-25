#!/usr/bin/env python3
"""Offline audit tests for TrashLit data provenance manifest and GeoJSON validators."""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
SCRIPTS_DIR = REPO_ROOT / "data" / "scripts"
sys.path.insert(0, str(SCRIPTS_DIR))

from validate_geojson import validate_geojson  # noqa: E402
from validate_manifest import validate_manifest  # noqa: E402


def main() -> int:
    manifest_path = REPO_ROOT / "data" / "manifests" / "sources_registry.json"
    manifest_errors = validate_manifest(manifest_path, repo_root=REPO_ROOT)
    assert not manifest_errors, f"sources_registry.json failed: {manifest_errors}"

    registry = json.loads(manifest_path.read_text(encoding="utf-8"))
    by_id = {entry["id"]: entry for entry in registry["sources"]}

    expected_audited = {
        "worldbank_data360_csv": "context_benchmark",
        "dwsd_west_bengal": "none_future_cv",
        "recycleye_wastenet": "none_rejected",
        "esri_waste_collection_solver": "none_reference_only",
    }
    for src_id, expected_layer in expected_audited.items():
        assert src_id in by_id, f"missing audited source: {src_id}"
        entry = by_id[src_id]
        assert entry["allowed_layer"] == expected_layer, (
            f"{src_id}: expected allowed_layer={expected_layer}, got {entry['allowed_layer']}"
        )
        assert entry["hyderabad_hotspot_fit"] == "not_suitable", f"{src_id} must be not_suitable"
        assert entry["downloaded"] is False, f"{src_id} must not be downloaded"

    # Guardrail check: non-Hyderabad source cannot be mapped to a spatial layer.
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)

        bad_manifest = tmp / "bad_manifest.json"
        bad_manifest.write_text(
            json.dumps({
                "sources": [{
                    "id": "bad_wb",
                    "name": "Bad national entry",
                    "urls": [],
                    "scope": "national",
                    "hyderabad_hotspot_fit": "not_suitable",
                    "allowed_layer": "observed",
                    "licence_status": "test",
                    "downloaded": False,
                    "notes": "Should be rejected by validate_manifest",
                }]
            }),
            encoding="utf-8",
        )
        assert validate_manifest(bad_manifest, repo_root=tmp), "expected bad_manifest to fail"

        bad_basemap = tmp / "bad_basemap.json"
        bad_basemap.write_text(
            json.dumps({
                "sources": [{
                    "id": "bad_tiles",
                    "name": "Bad basemap entry",
                    "urls": [],
                    "scope": "basemap_only",
                    "hyderabad_hotspot_fit": "basemap_only",
                    "allowed_layer": "observed",
                    "licence_status": "ODbL",
                    "downloaded": False,
                    "notes": "Basemap tiles must not populate observed hotspots",
                }]
            }),
            encoding="utf-8",
        )
        assert validate_manifest(bad_basemap, repo_root=tmp), "expected bad_basemap to fail"

        # Missing local file when downloaded=true must fail.
        missing_dl = tmp / "missing_dl.json"
        missing_dl.write_text(
            json.dumps({
                "sources": [{
                    "id": "ghost_file",
                    "name": "Ghost",
                    "urls": [],
                    "scope": "hyderabad_city",
                    "hyderabad_hotspot_fit": "primary_target",
                    "allowed_layer": "observed",
                    "licence_status": "test",
                    "downloaded": True,
                    "local_path": "data/raw/does_not_exist.geojson",
                    "notes": "Should fail because file is absent",
                }]
            }),
            encoding="utf-8",
        )
        assert validate_manifest(missing_dl, repo_root=tmp), "expected missing downloaded file to fail"

        # Valid in-memory dual-layer GeoJSON fixture (written only to temp dir).
        good_geojson = tmp / "good.geojson"
        good_geojson.write_text(
            json.dumps({
                "type": "FeatureCollection",
                "features": [
                    {
                        "type": "Feature",
                        "geometry": {"type": "Point", "coordinates": [78.47, 17.42]},
                        "properties": {
                            "id": "obs-land-fixture",
                            "domain": "land_msw",
                            "evidence_tier": "observed",
                            "source_id": "test_fixture",
                            "observed_at": "2026-12-19",
                            "verification_status": "verified",
                        },
                    },
                    {
                        "type": "Feature",
                        "geometry": {"type": "Point", "coordinates": [78.48, 17.41]},
                        "properties": {
                            "id": "infra-water-fixture",
                            "domain": "waterway_nala",
                            "evidence_tier": "infrastructure",
                            "source_id": "test_fixture",
                            "asset_type": "trash_screen",
                            "snapshot_date": "2026-12-19",
                            "licence": "ODbL",
                        },
                    },
                ],
            }),
            encoding="utf-8",
        )
        good_errors = validate_geojson(good_geojson)
        assert not good_errors, f"expected good.geojson to pass, got {good_errors}"

        # Missing provenance and invalid domain must fail.
        bad_geojson = tmp / "bad.geojson"
        bad_geojson.write_text(
            json.dumps({
                "type": "FeatureCollection",
                "features": [
                    {
                        "type": "Feature",
                        "geometry": {"type": "Point", "coordinates": [78.47, 17.42]},
                        "properties": {
                            "id": "bad-domain",
                            "domain": "invalid_domain",
                            "evidence_tier": "observed",
                            "observed_at": "2026-12-19",
                            "verification_status": "verified",
                        },
                    }
                ],
            }),
            encoding="utf-8",
        )
        assert validate_geojson(bad_geojson), "expected bad.geojson to fail"

        # context_benchmark must be rejected from spatial GeoJSON.
        ctx_geojson = tmp / "ctx.geojson"
        ctx_geojson.write_text(
            json.dumps({
                "type": "FeatureCollection",
                "features": [
                    {
                        "type": "Feature",
                        "geometry": {"type": "Point", "coordinates": [78.47, 17.42]},
                        "properties": {
                            "id": "wb-ctx",
                            "domain": "land_msw",
                            "evidence_tier": "context_benchmark",
                        },
                    }
                ],
            }),
            encoding="utf-8",
        )
        assert validate_geojson(ctx_geojson), "expected context_benchmark GeoJSON to fail"

    print("TRASHLIT_DATA_KIT_OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
