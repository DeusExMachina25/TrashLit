#!/usr/bin/env python3
"""Validate data/manifests/sources_registry.json provenance guardrails."""

from __future__ import annotations

import json
import sys
from pathlib import Path

REQUIRED_FIELDS = (
    "id",
    "name",
    "urls",
    "scope",
    "hyderabad_hotspot_fit",
    "allowed_layer",
    "licence_status",
    "downloaded",
    "notes",
)

NON_HOTSPOT_SCOPES = frozenset({
    "national",
    "other_region",
    "industrial_mrf",
    "methodology_only",
    "basemap_only",
})

SPATIAL_LAYERS = frozenset({
    "observed",
    "infrastructure",
    "modelled_risk",
})

ALLOWED_LAYERS = frozenset({
    "observed",
    "infrastructure",
    "modelled_risk",
    "context_benchmark",
    "basemap_tiles",
    "none_future_cv",
    "none_rejected",
    "none_reference_only",
})


def validate_manifest(manifest_path: Path, repo_root: Path | None = None) -> list[str]:
    errors: list[str] = []
    if repo_root is None:
        repo_root = Path(__file__).resolve().parents[2]

    if not manifest_path.is_file():
        return [f"manifest file not found: {manifest_path}"]

    try:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"invalid JSON in {manifest_path}: {exc}"]

    if not isinstance(data, dict) or not isinstance(data.get("sources"), list):
        return ["manifest root must be an object with a 'sources' list"]

    seen_ids: set[str] = set()
    for idx, entry in enumerate(data["sources"]):
        label = f"sources[{idx}]"
        if not isinstance(entry, dict):
            errors.append(f"{label}: entry must be an object")
            continue

        entry_id = entry.get("id")
        if isinstance(entry_id, str) and entry_id.strip():
            label = f"source '{entry_id}'"
            if entry_id in seen_ids:
                errors.append(f"{label}: duplicate id")
            seen_ids.add(entry_id)

        for field in REQUIRED_FIELDS:
            if field not in entry:
                errors.append(f"{label}: missing required field '{field}'")

        if not isinstance(entry.get("urls"), list):
            errors.append(f"{label}: 'urls' must be a list")

        allowed_layer = entry.get("allowed_layer")
        if allowed_layer not in ALLOWED_LAYERS:
            errors.append(f"{label}: invalid allowed_layer '{allowed_layer}'")

        scope = entry.get("scope")
        if scope in NON_HOTSPOT_SCOPES and allowed_layer in SPATIAL_LAYERS:
            errors.append(
                f"{label}: scope '{scope}' cannot populate spatial layer '{allowed_layer}'"
            )

        downloaded = entry.get("downloaded")
        if not isinstance(downloaded, bool):
            errors.append(f"{label}: 'downloaded' must be a boolean")
        elif downloaded:
            local_path = entry.get("local_path")
            if not isinstance(local_path, str) or not local_path.strip():
                errors.append(f"{label}: downloaded=true requires a non-empty 'local_path'")
            else:
                target = (repo_root / local_path).resolve()
                if not target.exists():
                    errors.append(f"{label}: downloaded=true but local file missing: {local_path}")

    return errors


def main(argv: list[str]) -> int:
    repo_root = Path(__file__).resolve().parents[2]
    manifest_path = Path(argv[1]) if len(argv) > 1 else repo_root / "data/manifests/sources_registry.json"
    errors = validate_manifest(manifest_path, repo_root=repo_root)
    if errors:
        print("MANIFEST_VALIDATION_FAILED", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1
    print(f"MANIFEST_OK ({manifest_path})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
