import assert from "node:assert/strict";
import {
  DOMAINS,
  EVIDENCE_TIERS,
  LAND_DRIVER_SPEC,
  RANGE_TYPE,
  WATERWAY_DRIVER_SPEC,
  createEmptyBundle,
  scoreLandCell,
  scoreWaterwaySegment,
  validateContextBenchmark,
  validateInfrastructureAsset,
  validateLayerBundle,
  validateModelledRiskUnit,
  validateObservedHotspot,
} from "../engine/src/index.js";

// All sample records below are strictly in-memory synthetic unit-test fixtures (never saved in data/ or plotted in web/).

// 1. Driver weights sum to 1.00 for both independent domains.
const landWeightSum = Object.values(LAND_DRIVER_SPEC).reduce((acc, d) => acc + d.weight, 0);
const waterWeightSum = Object.values(WATERWAY_DRIVER_SPEC).reduce((acc, d) => acc + d.weight, 0);
assert.ok(Math.abs(landWeightSum - 1.0) < 1e-9, `LAND_DRIVER_SPEC weights sum to ${landWeightSum}`);
assert.ok(Math.abs(waterWeightSum - 1.0) < 1e-9, `WATERWAY_DRIVER_SPEC weights sum to ${waterWeightSum}`);

// 2. Empty canonical bundle is valid and completely empty.
const emptyBundle = createEmptyBundle();
const emptyCheck = validateLayerBundle(emptyBundle);
assert.equal(emptyCheck.valid, true, `Empty bundle failed: ${emptyCheck.errors.join("; ")}`);
assert.equal(emptyCheck.counts.land_msw.observed, 0);
assert.equal(emptyCheck.counts.waterway_nala.observed, 0);
assert.equal(emptyCheck.counts.context_benchmarks, 0);

// 3. Reject World Bank national record if marked map_plottable: true.
const badNational = {
  id: "wb-india-test",
  evidence_tier: EVIDENCE_TIERS.CONTEXT_BENCHMARK,
  geography_level: "national",
  metric: "msw_generation_tonnes_per_year",
  value: 1,
  unit: "test_unit",
  year: 2030,
  is_projection: true,
  source_id: "worldbank_data360_csv",
  provenance_verified: false,
  map_plottable: true,
};
assert.equal(validateContextBenchmark(badNational).valid, false);
assert.equal(validateContextBenchmark({ ...badNational, map_plottable: false }).valid, true);

// 4. Reject national benchmark placed into a spatial bucket.
const contaminatedContextBundle = createEmptyBundle();
contaminatedContextBundle.land_msw.observed.push({ ...badNational, map_plottable: false, domain: DOMAINS.LAND_MSW });
assert.equal(validateLayerBundle(contaminatedContextBundle).valid, false);

// 5. Observed & infrastructure validation catches missing provenance, invalid domain, and out-of-bounds coords.
const validObservedLand = {
  id: "obs-land-1",
  domain: DOMAINS.LAND_MSW,
  evidence_tier: EVIDENCE_TIERS.OBSERVED,
  lat: 17.42,
  lon: 78.47,
  observed_at: "2026-12-19",
  source_id: "test_fixture",
  verification_status: "verified",
};
assert.equal(validateObservedHotspot(validObservedLand).valid, true);
assert.equal(validateObservedHotspot({ ...validObservedLand, source_id: "" }).valid, false);
assert.equal(validateObservedHotspot({ ...validObservedLand, domain: "flood_depth" }).valid, false);
assert.equal(validateObservedHotspot({ ...validObservedLand, lat: 22.57, lon: 88.36 }).valid, false); // West Bengal rejected under strictBounds

const validInfraWater = {
  id: "infra-water-1",
  domain: DOMAINS.WATERWAY_NALA,
  evidence_tier: EVIDENCE_TIERS.INFRASTRUCTURE,
  asset_type: "trash_screen",
  lat: 17.41,
  lon: 78.48,
  snapshot_date: "2026-12-19",
  source_id: "test_fixture",
  licence: "ODbL",
};
assert.equal(validateInfrastructureAsset(validInfraWater).valid, true);
assert.equal(validateInfrastructureAsset({ ...validInfraWater, licence: "" }).valid, false);

// 6. Modelled risk validation rejects inverted sensitivity ranges or is_observed !== false.
assert.equal(
  validateModelledRiskUnit({
    id: "risk-bad-1",
    domain: DOMAINS.LAND_MSW,
    evidence_tier: EVIDENCE_TIERS.MODELLED_RISK,
    is_observed: true,
    range_type: RANGE_TYPE,
    score_low: 20,
    score_mid: 40,
    score_high: 60,
    drivers: { former_bin_site_proximity: 0.5 },
  }).valid,
  false
);
assert.equal(
  validateModelledRiskUnit({
    id: "risk-bad-2",
    domain: DOMAINS.LAND_MSW,
    evidence_tier: EVIDENCE_TIERS.MODELLED_RISK,
    is_observed: false,
    range_type: RANGE_TYPE,
    score_low: 70,
    score_mid: 40,
    score_high: 60,
    drivers: { former_bin_site_proximity: 0.5 },
  }).valid,
  false
);
assert.equal(
  validateModelledRiskUnit({
    id: "risk-bad-3",
    domain: DOMAINS.LAND_MSW,
    evidence_tier: EVIDENCE_TIERS.MODELLED_RISK,
    is_observed: false,
    range_type: "confidence_interval",
    score_low: 20,
    score_mid: 40,
    score_high: 60,
    drivers: { former_bin_site_proximity: 0.5 },
  }).valid,
  false
);

// 7. Sensitivity-range scoring invariants: monotonicity, [0, 100] bounds, wider band when drivers missing.
const landLow = scoreLandCell({
  id: "cell-low",
  drivers: {
    former_bin_site_proximity: 0.1,
    collection_service_gap: 0.1,
    street_sweeping_market_pressure: 0.1,
    vacant_or_edge_exposure: 0.1,
    historical_gvp_recurrence: 0.1,
  },
});
const landHigh = scoreLandCell({
  id: "cell-high",
  drivers: {
    former_bin_site_proximity: 0.9,
    collection_service_gap: 0.9,
    street_sweeping_market_pressure: 0.9,
    vacant_or_edge_exposure: 0.9,
    historical_gvp_recurrence: 0.9,
  },
});
const landCompleteMid = scoreLandCell({
  id: "cell-complete",
  drivers: {
    former_bin_site_proximity: 0.4,
    collection_service_gap: 0.4,
    street_sweeping_market_pressure: 0.4,
    vacant_or_edge_exposure: 0.4,
    historical_gvp_recurrence: 0.4,
  },
});
const landMissingDriver = scoreLandCell({
  id: "cell-missing",
  drivers: {
    former_bin_site_proximity: 0.4,
    collection_service_gap: 0.4,
    street_sweeping_market_pressure: 0.4,
    vacant_or_edge_exposure: 0.4,
    historical_gvp_recurrence: null,
  },
});

assert.equal(landLow.is_observed, false);
assert.equal(landLow.range_type, "sensitivity_range");
assert.ok(landLow.score_mid < landHigh.score_mid, "scoreLandCell should be monotonic");
assert.ok(landLow.score_low >= 0 && landHigh.score_high <= 100, "scores must stay in [0, 100]");
assert.ok(landMissingDriver.missing_drivers.includes("historical_gvp_recurrence"));
assert.ok(
  landMissingDriver.score_high - landMissingDriver.score_low >
    landCompleteMid.score_high - landCompleteMid.score_low,
  "missing drivers must widen the sensitivity range"
);

const waterSeg = scoreWaterwaySegment({
  id: "seg-1",
  drivers: {
    bankside_dumping_pressure: 0.6,
    choke_point_geometry: 0.8,
    urban_catchment_runoff_load: 0.5,
    interception_gap: 1.0,
    historical_accumulation_recurrence: null,
  },
});
assert.equal(waterSeg.domain, DOMAINS.WATERWAY_NALA);
assert.equal(waterSeg.is_observed, false);
assert.equal(waterSeg.range_type, "sensitivity_range");
assert.ok(waterSeg.missing_drivers.includes("historical_accumulation_recurrence"));

// 8. Layer separation catches cross-domain and cross-tier contamination.
const validDualBundle = createEmptyBundle();
validDualBundle.land_msw.observed.push(validObservedLand);
validDualBundle.land_msw.modelled_risk.push(landCompleteMid);
validDualBundle.waterway_nala.infrastructure.push(validInfraWater);
validDualBundle.waterway_nala.modelled_risk.push(waterSeg);
validDualBundle.context_benchmarks.push({ ...badNational, map_plottable: false });
assert.equal(validateLayerBundle(validDualBundle).valid, true);

const crossDomain = createEmptyBundle();
crossDomain.land_msw.observed.push({ ...validObservedLand, domain: DOMAINS.WATERWAY_NALA });
assert.equal(validateLayerBundle(crossDomain).valid, false);

const crossTier = createEmptyBundle();
crossTier.land_msw.observed.push(landCompleteMid);
assert.equal(validateLayerBundle(crossTier).valid, false);

console.log("TRASHLIT_ENGINE_AUDIT_OK");
