import {
  DOMAIN_VALUES,
  DOMAINS,
  EVIDENCE_TIERS,
  GEOGRAPHY_LEVELS,
  HYDERABAD_BBOX,
  RANGE_TYPE,
  VERIFICATION_STATUSES,
} from "./constants.js";

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isIsoDateString(value) {
  if (!isNonEmptyString(value)) return false;
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2}))?$/.test(value)) {
    return false;
  }
  return !Number.isNaN(Date.parse(value));
}

function validateCoordinates(lat, lon, { strictBounds = true } = {}) {
  const errors = [];
  const warnings = [];

  if (typeof lat !== "number" || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    errors.push("lat must be a finite number in [-90, 90]");
  }
  if (typeof lon !== "number" || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    errors.push("lon must be a finite number in [-180, 180]");
  }

  if (errors.length === 0) {
    const inside =
      lat >= HYDERABAD_BBOX.minLat &&
      lat <= HYDERABAD_BBOX.maxLat &&
      lon >= HYDERABAD_BBOX.minLon &&
      lon <= HYDERABAD_BBOX.maxLon;
    if (!inside) {
      const msg = `coordinates (${lat}, ${lon}) fall outside HYDERABAD_BBOX`;
      if (strictBounds) {
        errors.push(msg);
      } else {
        warnings.push(msg);
      }
    }
  }

  return { errors, warnings };
}

export function validateObservedHotspot(record, options = {}) {
  const errors = [];
  const warnings = [];

  if (!record || typeof record !== "object") {
    return { valid: false, errors: ["record must be an object"], warnings };
  }
  if (!isNonEmptyString(record.id)) errors.push("id must be a non-empty string");
  if (!DOMAIN_VALUES.includes(record.domain)) {
    errors.push(`domain must be one of: ${DOMAIN_VALUES.join(", ")}`);
  }
  if (record.evidence_tier !== EVIDENCE_TIERS.OBSERVED) {
    errors.push(`evidence_tier must be "${EVIDENCE_TIERS.OBSERVED}"`);
  }
  const coordCheck = validateCoordinates(record.lat, record.lon, options);
  errors.push(...coordCheck.errors);
  warnings.push(...coordCheck.warnings);

  if (!isIsoDateString(record.observed_at)) {
    errors.push("observed_at must be a valid ISO date string (YYYY-MM-DD or ISO-8601)");
  }
  if (!isNonEmptyString(record.source_id)) {
    errors.push("source_id must be a non-empty string");
  }
  if (!VERIFICATION_STATUSES.includes(record.verification_status)) {
    errors.push(`verification_status must be one of: ${VERIFICATION_STATUSES.join(", ")}`);
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateInfrastructureAsset(record, options = {}) {
  const errors = [];
  const warnings = [];

  if (!record || typeof record !== "object") {
    return { valid: false, errors: ["record must be an object"], warnings };
  }
  if (!isNonEmptyString(record.id)) errors.push("id must be a non-empty string");
  if (!DOMAIN_VALUES.includes(record.domain)) {
    errors.push(`domain must be one of: ${DOMAIN_VALUES.join(", ")}`);
  }
  if (record.evidence_tier !== EVIDENCE_TIERS.INFRASTRUCTURE) {
    errors.push(`evidence_tier must be "${EVIDENCE_TIERS.INFRASTRUCTURE}"`);
  }
  if (!isNonEmptyString(record.asset_type)) {
    errors.push("asset_type must be a non-empty string");
  }
  const coordCheck = validateCoordinates(record.lat, record.lon, options);
  errors.push(...coordCheck.errors);
  warnings.push(...coordCheck.warnings);

  if (!isIsoDateString(record.snapshot_date)) {
    errors.push("snapshot_date must be a valid ISO date string (YYYY-MM-DD or ISO-8601)");
  }
  if (!isNonEmptyString(record.source_id)) {
    errors.push("source_id must be a non-empty string");
  }
  if (!isNonEmptyString(record.licence)) {
    errors.push("licence must be a non-empty string");
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateContextBenchmark(record) {
  const errors = [];
  const warnings = [];

  if (!record || typeof record !== "object") {
    return { valid: false, errors: ["record must be an object"], warnings };
  }
  if (!isNonEmptyString(record.id)) errors.push("id must be a non-empty string");
  if (record.evidence_tier !== EVIDENCE_TIERS.CONTEXT_BENCHMARK) {
    errors.push(`evidence_tier must be "${EVIDENCE_TIERS.CONTEXT_BENCHMARK}"`);
  }
  if (!GEOGRAPHY_LEVELS.includes(record.geography_level)) {
    errors.push(`geography_level must be one of: ${GEOGRAPHY_LEVELS.join(", ")}`);
  }
  if (!isNonEmptyString(record.metric)) errors.push("metric must be a non-empty string");
  if (typeof record.value !== "number" || !Number.isFinite(record.value)) {
    errors.push("value must be a finite number");
  }
  if (!isNonEmptyString(record.unit)) errors.push("unit must be a non-empty string");
  if (!Number.isInteger(record.year) || record.year < 1900 || record.year > 2100) {
    errors.push("year must be an integer between 1900 and 2100");
  }
  if (typeof record.is_projection !== "boolean") {
    errors.push("is_projection must be a boolean");
  }
  if (!isNonEmptyString(record.source_id)) {
    errors.push("source_id must be a non-empty string");
  }
  if (typeof record.provenance_verified !== "boolean") {
    errors.push("provenance_verified must be a boolean");
  }
  if (record.map_plottable !== false) {
    errors.push("context_benchmark records must set map_plottable: false (never plotted on hotspot map)");
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateModelledRiskUnit(record) {
  const errors = [];
  const warnings = [];

  if (!record || typeof record !== "object") {
    return { valid: false, errors: ["record must be an object"], warnings };
  }
  if (!isNonEmptyString(record.id)) errors.push("id must be a non-empty string");
  if (!DOMAIN_VALUES.includes(record.domain)) {
    errors.push(`domain must be one of: ${DOMAIN_VALUES.join(", ")}`);
  }
  if (record.evidence_tier !== EVIDENCE_TIERS.MODELLED_RISK) {
    errors.push(`evidence_tier must be "${EVIDENCE_TIERS.MODELLED_RISK}"`);
  }
  if (record.is_observed !== false) {
    errors.push("modelled_risk records must set is_observed: false");
  }
  if (record.range_type !== RANGE_TYPE) {
    errors.push(`range_type must be "${RANGE_TYPE}"`);
  }

  const { score_low: low, score_mid: mid, score_high: high } = record;
  const numericOk =
    typeof low === "number" &&
    typeof mid === "number" &&
    typeof high === "number" &&
    Number.isFinite(low) &&
    Number.isFinite(mid) &&
    Number.isFinite(high);

  if (!numericOk) {
    errors.push("score_low, score_mid, and score_high must be finite numbers");
  } else {
    if (low < 0 || high > 100) {
      errors.push("scores must lie within [0, 100]");
    }
    if (!(low <= mid && mid <= high)) {
      errors.push("scores must satisfy score_low <= score_mid <= score_high");
    }
  }

  if (!record.drivers || typeof record.drivers !== "object" || Object.keys(record.drivers).length === 0) {
    errors.push("drivers breakdown must be a non-empty object");
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function createEmptyBundle() {
  return {
    [DOMAINS.LAND_MSW]: {
      [EVIDENCE_TIERS.OBSERVED]: [],
      [EVIDENCE_TIERS.INFRASTRUCTURE]: [],
      [EVIDENCE_TIERS.MODELLED_RISK]: [],
    },
    [DOMAINS.WATERWAY_NALA]: {
      [EVIDENCE_TIERS.OBSERVED]: [],
      [EVIDENCE_TIERS.INFRASTRUCTURE]: [],
      [EVIDENCE_TIERS.MODELLED_RISK]: [],
    },
    context_benchmarks: [],
  };
}

export function validateLayerBundle(bundle, options = {}) {
  const errors = [];
  const counts = {
    [DOMAINS.LAND_MSW]: {
      [EVIDENCE_TIERS.OBSERVED]: 0,
      [EVIDENCE_TIERS.INFRASTRUCTURE]: 0,
      [EVIDENCE_TIERS.MODELLED_RISK]: 0,
    },
    [DOMAINS.WATERWAY_NALA]: {
      [EVIDENCE_TIERS.OBSERVED]: 0,
      [EVIDENCE_TIERS.INFRASTRUCTURE]: 0,
      [EVIDENCE_TIERS.MODELLED_RISK]: 0,
    },
    context_benchmarks: 0,
  };

  if (!bundle || typeof bundle !== "object") {
    return { valid: false, errors: ["bundle must be an object"], counts };
  }

  for (const domain of DOMAIN_VALUES) {
    const group = bundle[domain];
    if (!group || typeof group !== "object") {
      errors.push(`missing domain bucket: ${domain}`);
      continue;
    }

    const tierValidators = [
      [EVIDENCE_TIERS.OBSERVED, (r) => validateObservedHotspot(r, options)],
      [EVIDENCE_TIERS.INFRASTRUCTURE, (r) => validateInfrastructureAsset(r, options)],
      [EVIDENCE_TIERS.MODELLED_RISK, (r) => validateModelledRiskUnit(r)],
    ];

    for (const [tier, validator] of tierValidators) {
      const items = group[tier];
      if (!Array.isArray(items)) {
        errors.push(`${domain}.${tier} must be an array`);
        continue;
      }
      counts[domain][tier] = items.length;
      items.forEach((item, index) => {
        if (!item || typeof item !== "object") {
          errors.push(`${domain}.${tier}[${index}]: record must be an object`);
          return;
        }
        if (item.domain !== domain) {
          errors.push(
            `${domain}.${tier}[${index}]: domain mismatch (found "${item.domain}", expected "${domain}")`
          );
        }
        if (item.evidence_tier !== tier) {
          errors.push(
            `${domain}.${tier}[${index}]: evidence_tier mismatch (found "${item.evidence_tier}", expected "${tier}")`
          );
        }
        const res = validator(item);
        for (const err of res.errors) {
          errors.push(`${domain}.${tier}[${index}]: ${err}`);
        }
      });
    }
  }

  if (!Array.isArray(bundle.context_benchmarks)) {
    errors.push("context_benchmarks must be an array");
  } else {
    counts.context_benchmarks = bundle.context_benchmarks.length;
    bundle.context_benchmarks.forEach((item, index) => {
      const res = validateContextBenchmark(item);
      for (const err of res.errors) {
        errors.push(`context_benchmarks[${index}]: ${err}`);
      }
    });
  }

  return { valid: errors.length === 0, errors, counts };
}
