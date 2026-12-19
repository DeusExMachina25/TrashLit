import {
  DOMAINS,
  EVIDENCE_TIERS,
  RANGE_TYPE,
  SENSITIVITY_DISCLAIMER,
} from "./constants.js";
import { validateModelledRiskUnit } from "./schema.js";

// Published-driver weights (not tuned to validation reports). Sum = 1.00.
export const LAND_DRIVER_SPEC = Object.freeze({
  former_bin_site_proximity: Object.freeze({
    weight: 0.25,
    description: "Proximity to former community bin sites (ASCI 2023 Hyderabad GVP survey driver)",
  }),
  collection_service_gap: Object.freeze({
    weight: 0.25,
    description: "Distance or schedule gap to active collection/transfer infrastructure",
  }),
  street_sweeping_market_pressure: Object.freeze({
    weight: 0.2,
    description: "Street-sweeping dumping and market/vending waste pressure",
  }),
  vacant_or_edge_exposure: Object.freeze({
    weight: 0.15,
    description: "Vacant plots, construction/C&D edges, and transformer corners",
  }),
  historical_gvp_recurrence: Object.freeze({
    weight: 0.15,
    description: "Normalized recurrence from prior verified GVP audits",
  }),
});

// Published-driver weights (not tuned to validation reports). Sum = 1.00.
export const WATERWAY_DRIVER_SPEC = Object.freeze({
  bankside_dumping_pressure: Object.freeze({
    weight: 0.3,
    description: "Adjacent land-side dumping / GVP pressure along nala banks",
  }),
  choke_point_geometry: Object.freeze({
    weight: 0.25,
    description: "Culvert, bridge, constriction, or lake-inlet trapping geometry",
  }),
  urban_catchment_runoff_load: Object.freeze({
    weight: 0.2,
    description: "Upstream dense commercial or residential drainage load",
  }),
  interception_gap: Object.freeze({
    weight: 0.15,
    description: "Absence of trash screens, booms, or skimmer/trapping infrastructure",
  }),
  historical_accumulation_recurrence: Object.freeze({
    weight: 0.1,
    description: "Normalized recurrence from prior observed floating/bank debris logs",
  }),
});

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

function scoreWithSpec({ id, domain, spec, drivers = {}, uncertaintyMargin = 0.12 }) {
  if (typeof id !== "string" || id.trim().length === 0) {
    throw new Error("id must be a non-empty string");
  }
  if (typeof uncertaintyMargin !== "number" || !Number.isFinite(uncertaintyMargin) || uncertaintyMargin < 0 || uncertaintyMargin > 0.5) {
    throw new Error("uncertaintyMargin must be a finite number in [0, 0.5]");
  }

  let observedWeightSum = 0;
  let missingWeightSum = 0;
  let weightedKnownSum = 0;
  const missingDrivers = [];
  const driverContributions = {};
  const normalizedDrivers = {};

  for (const [key, meta] of Object.entries(spec)) {
    const raw = drivers[key];
    if (raw === undefined || raw === null) {
      missingDrivers.push(key);
      missingWeightSum += meta.weight;
      normalizedDrivers[key] = null;
      driverContributions[key] = {
        value: null,
        weight: meta.weight,
        contribution_pts: 0,
        status: "missing",
      };
      continue;
    }

    if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0 || raw > 1) {
      throw new Error(`driver "${key}" must be a finite number in [0, 1] or null/undefined`);
    }

    observedWeightSum += meta.weight;
    const weighted = raw * meta.weight;
    weightedKnownSum += weighted;
    normalizedDrivers[key] = raw;
    driverContributions[key] = {
      value: raw,
      weight: meta.weight,
      contribution_pts: round1(weighted * 100),
      status: "provided",
    };
  }

  // Missing drivers contribute 0 to low/mid bounds and up to 1.0 * weight to high bound,
  // ensuring incomplete evidence visibly widens the sensitivity range rather than hiding uncertainty.
  const lowRaw = clamp01(weightedKnownSum - uncertaintyMargin * observedWeightSum);
  const midRaw = clamp01(weightedKnownSum);
  const highRaw = clamp01(
    weightedKnownSum + missingWeightSum + uncertaintyMargin * observedWeightSum
  );

  const unit = {
    id,
    domain,
    evidence_tier: EVIDENCE_TIERS.MODELLED_RISK,
    is_observed: false,
    range_type: RANGE_TYPE,
    score_low: round1(lowRaw * 100),
    score_mid: round1(midRaw * 100),
    score_high: round1(highRaw * 100),
    uncertainty_margin: uncertaintyMargin,
    missing_drivers: missingDrivers,
    drivers: normalizedDrivers,
    driver_contributions: driverContributions,
    disclaimer: SENSITIVITY_DISCLAIMER,
  };

  const check = validateModelledRiskUnit(unit);
  if (!check.valid) {
    throw new Error(`scored unit failed validation: ${check.errors.join("; ")}`);
  }

  return unit;
}

export function scoreLandCell({ id, drivers, uncertaintyMargin = 0.12 }) {
  return scoreWithSpec({
    id,
    domain: DOMAINS.LAND_MSW,
    spec: LAND_DRIVER_SPEC,
    drivers,
    uncertaintyMargin,
  });
}

export function scoreWaterwaySegment({ id, drivers, uncertaintyMargin = 0.12 }) {
  return scoreWithSpec({
    id,
    domain: DOMAINS.WATERWAY_NALA,
    spec: WATERWAY_DRIVER_SPEC,
    drivers,
    uncertaintyMargin,
  });
}
