#!/usr/bin/env python3
"""Validate real TrashLit GeoJSON layers against domain, tier, provenance, and bounds rules."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

DOMAINS = frozenset({"land_msw", "waterway_nala"})
SPATIAL_TIERS = frozenset({"observed", "infrastructure", "modelled_risk"})
VERIFICATION_STATUSES = frozenset({"verified", "field_reported", "unverified"})
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2}))?$")

HYDERABAD_BBOX = {
    "min_lat": 17.15,
    "max_lat": 17.65,
    "min_lon": 78.15,
    "max_lon": 78.75,
}


def _iter_lon_lat_pairs(coords: object) -> list[tuple[float, float]]:
    pairs: list[tuple[float, float]] = []
    if not isinstance(coords, list):
        return pairs
    if len(coords) >= 2 and isinstance(coords[0], (int, float)) and isinstance(coords[1], (int, float)):
        pairs.append((float(coords[0]), float(coords[1])))
        return pairs
    for item in coords:
        pairs.extend(_iter_lon_lat_pairs(item))
    return pairs


def _non_empty_str(val: object) -> bool:
    return isinstance(val, str) and bool(val.strip())


def validate_geojson(path: Path, strict_bounds: bool = True) -> list[str]:
    errors: list[str] = []
    if not path.is_file():
        return [f"GeoJSON file not found: {path}"]

    try:
        doc = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"invalid JSON in {path}: {exc}"]

    if not isinstance(doc, dict) or doc.get("type") != "FeatureCollection":
        return ["GeoJSON root must be a FeatureCollection"]

    features = doc.get("features")
    if not isinstance(features, list):
        return ["FeatureCollection.features must be a list"]

    for idx, feat in enumerate(features):
        label = f"features[{idx}]"
        if not isinstance(feat, dict) or feat.get("type") != "Feature":
            errors.append(f"{label}: must be a GeoJSON Feature")
            continue

        props = feat.get("properties")
        if not isinstance(props, dict):
            errors.append(f"{label}: missing properties object")
            continue

        if not _non_empty_str(props.get("id")):
            errors.append(f"{label}: properties.id must be a non-empty string")
        if props.get("domain") not in DOMAINS:
            errors.append(f"{label}: properties.domain must be one of {sorted(DOMAINS)}")

        tier = props.get("evidence_tier")
        if tier == "context_benchmark":
            errors.append(f"{label}: context_benchmark records are forbidden in spatial GeoJSON layers")
            continue
        if tier not in SPATIAL_TIERS:
            errors.append(f"{label}: properties.evidence_tier must be one of {sorted(SPATIAL_TIERS)}")

        if tier == "observed":
            if not _non_empty_str(props.get("source_id")):
                errors.append(f"{label}: observed feature requires properties.source_id")
            if not (_non_empty_str(props.get("observed_at")) and ISO_DATE_RE.match(props["observed_at"])):
                errors.append(f"{label}: observed feature requires ISO properties.observed_at")
            if props.get("verification_status") not in VERIFICATION_STATUSES:
                errors.append(
                    f"{label}: observed feature requires verification_status in {sorted(VERIFICATION_STATUSES)}"
                )
        elif tier == "infrastructure":
            if not _non_empty_str(props.get("source_id")):
                errors.append(f"{label}: infrastructure feature requires properties.source_id")
            if not _non_empty_str(props.get("asset_type")):
                errors.append(f"{label}: infrastructure feature requires properties.asset_type")
            if not (_non_empty_str(props.get("snapshot_date")) and ISO_DATE_RE.match(props["snapshot_date"])):
                errors.append(f"{label}: infrastructure feature requires ISO properties.snapshot_date")
            if not _non_empty_str(props.get("licence")):
                errors.append(f"{label}: infrastructure feature requires properties.licence")
        elif tier == "modelled_risk":
            if props.get("is_observed") is not False:
                errors.append(f"{label}: modelled_risk feature must set is_observed: false")
            if props.get("range_type") != "sensitivity_range":
                errors.append(f"{label}: modelled_risk feature must set range_type: 'sensitivity_range'")
            low, mid, high = props.get("score_low"), props.get("score_mid"), props.get("score_high")
            if not all(isinstance(v, (int, float)) for v in (low, mid, high)):
                errors.append(f"{label}: modelled_risk requires numeric score_low/score_mid/score_high")
            elif not (0 <= low <= mid <= high <= 100):
                errors.append(f"{label}: scores must satisfy 0 <= score_low <= score_mid <= score_high <= 100")

        geom = feat.get("geometry")
        if not isinstance(geom, dict) or not _non_empty_str(geom.get("type")):
            errors.append(f"{label}: missing valid geometry")
            continue

        pairs = _iter_lon_lat_pairs(geom.get("coordinates"))
        if not pairs:
            errors.append(f"{label}: geometry has no coordinate pairs")
            continue

        for lon, lat in pairs:
            if not (-180.0 <= lon <= 180.0 and -90.0 <= lat <= 90.0):
                errors.append(f"{label}: invalid WGS84 coordinate ({lat}, {lon})")
                break
            if strict_bounds and not (
                HYDERABAD_BBOX["min_lat"] <= lat <= HYDERABAD_BBOX["max_lat"]
                and HYDERABAD_BBOX["min_lon"] <= lon <= HYDERABAD_BBOX["max_lon"]
            ):
                errors.append(f"{label}: coordinate ({lat}, {lon}) outside HYDERABAD_BBOX")
                break

    return errors


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        print("Usage: python3 data/scripts/validate_geojson.py <path-to-geojson>", file=sys.stderr)
        return 2
    path = Path(argv[1])
    errors = validate_geojson(path)
    if errors:
        print("GEOJSON_VALIDATION_FAILED", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1
    print(f"GEOJSON_OK ({path})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
