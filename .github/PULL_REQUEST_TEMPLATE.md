## Summary
- What changed and why (plain language):

## Checklist
- [ ] **Standalone from Floodlit:** No shared code, branches, imports, or runtime coupling with `Floodlit` (or `WaterHazard`).
- [ ] **Real data & provenance:** Every external dataset is real, verified, and logged in `NOTICE.md` and `data/manifests/sources_registry.json`. Zero synthetic Hyderabad hotspots.
- [ ] **Domain & evidence-tier separation:** `land_msw` and `waterway_nala` remain strictly separated, and `observed`, `infrastructure`, `modelled_risk`, and `context_benchmark` tiers are not mixed.
- [ ] **Sensitivity-range wording:** Any score band is labelled a *sensitivity range*, not a statistical confidence interval.
- [ ] **No country borders** added to maps.
- [ ] **No secrets or large raw files** committed.
- [ ] **Handoff & changelog:** `docs/HANDOFF.md` and `CHANGELOG.md` updated.

## Checks run
- [ ] `node tests/engine_audit.js` -> `TRASHLIT_ENGINE_AUDIT_OK`
- [ ] `python3 tests/test_data_kit.py` -> `TRASHLIT_DATA_KIT_OK`
- [ ] Browser check on `web/` (0 console errors) if UI files changed
