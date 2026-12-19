export const DOMAINS = Object.freeze({
  LAND_MSW: "land_msw",
  WATERWAY_NALA: "waterway_nala",
});

export const DOMAIN_VALUES = Object.freeze(Object.values(DOMAINS));

export const EVIDENCE_TIERS = Object.freeze({
  OBSERVED: "observed",
  INFRASTRUCTURE: "infrastructure",
  MODELLED_RISK: "modelled_risk",
  CONTEXT_BENCHMARK: "context_benchmark",
});

export const EVIDENCE_TIER_VALUES = Object.freeze(Object.values(EVIDENCE_TIERS));

export const VERIFICATION_STATUSES = Object.freeze([
  "verified",
  "field_reported",
  "unverified",
]);

export const GEOGRAPHY_LEVELS = Object.freeze(["national", "state", "city"]);

export const RANGE_TYPE = "sensitivity_range";

// Sanity bounding box for Hyderabad spatial layers (not an administrative border).
export const HYDERABAD_BBOX = Object.freeze({
  minLat: 17.15,
  maxLat: 17.65,
  minLon: 78.15,
  maxLon: 78.75,
});

export const SENSITIVITY_DISCLAIMER =
  "Modelled susceptibility output (not an observed hotspot). Ranges are sensitivity ranges reflecting driver and missing-data uncertainty, not statistical confidence intervals.";
