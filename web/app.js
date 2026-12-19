import {
  DOMAINS,
  EVIDENCE_TIERS,
  SENSITIVITY_DISCLAIMER,
  createEmptyBundle,
  validateLayerBundle,
} from "../engine/src/index.js";

const engineStatusEl = document.getElementById("engineStatus");
const bundleCountPillEl = document.getElementById("bundleCountPill");
const activeLayersSummaryEl = document.getElementById("activeLayersSummary");
const sourcesCountPillEl = document.getElementById("sourcesCountPill");
const sourcesTableBodyEl = document.getElementById("sourcesTableBody");
const sourcesErrorEl = document.getElementById("sourcesError");
const geojsonInputEl = document.getElementById("geojsonInput");
const validationOutputEl = document.getElementById("validationOutput");

function extractFirstLonLat(geometry) {
  if (!geometry || !geometry.coordinates) return null;
  let cursor = geometry.coordinates;
  while (Array.isArray(cursor) && Array.isArray(cursor[0])) {
    cursor = cursor[0];
  }
  if (
    Array.isArray(cursor) &&
    cursor.length >= 2 &&
    typeof cursor[0] === "number" &&
    typeof cursor[1] === "number"
  ) {
    return { lon: cursor[0], lat: cursor[1] };
  }
  return null;
}

function updateCounts(counts) {
  let spatialTotal = 0;
  for (const domain of [DOMAINS.LAND_MSW, DOMAINS.WATERWAY_NALA]) {
    for (const tier of [
      EVIDENCE_TIERS.OBSERVED,
      EVIDENCE_TIERS.INFRASTRUCTURE,
      EVIDENCE_TIERS.MODELLED_RISK,
    ]) {
      const value = counts[domain][tier];
      spatialTotal += value;
      const target = document.getElementById(`count-${domain}-${tier}`);
      if (target) target.textContent = `${value} loaded`;
    }
  }
  bundleCountPillEl.textContent = `${spatialTotal} spatial record${spatialTotal === 1 ? "" : "s"}`;
}

function updateActiveSummary() {
  const checked = [...document.querySelectorAll('.layer-toggle input[type="checkbox"]:checked')];
  if (checked.length === 0) {
    activeLayersSummaryEl.textContent = "All spatial layers hidden.";
    return;
  }
  const landCount = checked.filter((el) => el.dataset.domain === DOMAINS.LAND_MSW).length;
  const waterCount = checked.filter((el) => el.dataset.domain === DOMAINS.WATERWAY_NALA).length;
  activeLayersSummaryEl.textContent = `${landCount} land_msw layer(s) and ${waterCount} waterway_nala layer(s) selected.`;
}

function initEngineCheck() {
  const emptyBundle = createEmptyBundle();
  const res = validateLayerBundle(emptyBundle);
  updateCounts(res.counts);
  if (res.valid) {
    engineStatusEl.textContent = "Engine ready · 0 errors";
    engineStatusEl.className = "pill pill-ok";
  } else {
    engineStatusEl.textContent = `Engine error (${res.errors.length})`;
    engineStatusEl.className = "pill pill-err";
  }
}

function fitBadgeClass(fit) {
  if (fit === "not_suitable") return "fit-badge fit-reject";
  if (fit === "primary_target" || fit === "infrastructure_only" || fit === "infrastructure_and_context") {
    return "fit-badge fit-ok";
  }
  return "fit-badge fit-check";
}

function renderSourcesTable(registry) {
  const sources = Array.isArray(registry?.sources) ? registry.sources : [];
  sourcesCountPillEl.textContent = `${sources.length} tracked sources`;
  sourcesTableBodyEl.textContent = "";

  if (sources.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.className = "muted";
    td.textContent = "No sources listed in registry.";
    tr.appendChild(td);
    sourcesTableBodyEl.appendChild(tr);
    return;
  }

  for (const src of sources) {
    const tr = document.createElement("tr");

    const nameTd = document.createElement("td");
    const titleDiv = document.createElement("div");
    titleDiv.className = "source-name";
    titleDiv.textContent = src.name;
    const idCode = document.createElement("code");
    idCode.className = "source-id";
    idCode.textContent = src.id;
    nameTd.append(titleDiv, idCode);

    const scopeTd = document.createElement("td");
    scopeTd.textContent = src.scope;

    const fitTd = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = fitBadgeClass(src.hyderabad_hotspot_fit);
    badge.textContent = src.hyderabad_hotspot_fit;
    fitTd.appendChild(badge);

    const layerTd = document.createElement("td");
    const layerCode = document.createElement("code");
    layerCode.textContent = src.allowed_layer;
    layerTd.appendChild(layerCode);

    const licenceTd = document.createElement("td");
    licenceTd.textContent = src.licence_status;

    const dlTd = document.createElement("td");
    dlTd.textContent = src.downloaded ? "Yes" : "No";

    const notesTd = document.createElement("td");
    const noteText = document.createElement("div");
    noteText.textContent = src.notes;
    notesTd.appendChild(noteText);

    if (Array.isArray(src.urls) && src.urls.length > 0) {
      const linksWrap = document.createElement("div");
      linksWrap.className = "source-links";
      src.urls.forEach((url, idx) => {
        if (typeof url !== "string" || !url.startsWith("https://")) return;
        const a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        try {
          a.textContent = new URL(url).hostname + (src.urls.length > 1 ? ` (${idx + 1})` : "");
        } catch {
          a.textContent = `Reference ${idx + 1}`;
        }
        linksWrap.appendChild(a);
      });
      notesTd.appendChild(linksWrap);
    }

    tr.append(nameTd, scopeTd, fitTd, layerTd, licenceTd, dlTd, notesTd);
    sourcesTableBodyEl.appendChild(tr);
  }
}

async function loadRegistry() {
  try {
    const resp = await fetch("../data/manifests/sources_registry.json", { cache: "no-store" });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const registry = await resp.json();
    renderSourcesTable(registry);
  } catch (err) {
    sourcesCountPillEl.textContent = "Registry unavailable";
    sourcesErrorEl.hidden = false;
    sourcesErrorEl.textContent =
      `Could not load ../data/manifests/sources_registry.json (${err.message}). ` +
      "Serve the repo root with `npm run serve` and open http://localhost:4173/web/ (browsers block fetch over file://).";
    sourcesTableBodyEl.textContent = "";
  }
}

function renderValidationResult({ ok, heading, lines }) {
  validationOutputEl.className = `validation-output ${ok ? "is-ok" : "is-err"}`;
  validationOutputEl.textContent = "";
  const strong = document.createElement("strong");
  strong.textContent = heading;
  validationOutputEl.appendChild(strong);
  if (lines.length > 0) {
    const ul = document.createElement("ul");
    for (const line of lines.slice(0, 12)) {
      const li = document.createElement("li");
      li.textContent = line;
      ul.appendChild(li);
    }
    if (lines.length > 12) {
      const li = document.createElement("li");
      li.textContent = `…and ${lines.length - 12} more.`;
      ul.appendChild(li);
    }
    validationOutputEl.appendChild(ul);
  }
}

function validateGeoJsonText(fileName, text) {
  let doc;
  try {
    doc = JSON.parse(text);
  } catch (err) {
    renderValidationResult({
      ok: false,
      heading: `${fileName}: invalid JSON`,
      lines: [err.message],
    });
    return;
  }

  if (!doc || doc.type !== "FeatureCollection" || !Array.isArray(doc.features)) {
    renderValidationResult({
      ok: false,
      heading: `${fileName}: expected a GeoJSON FeatureCollection`,
      lines: ['Root object must have type: "FeatureCollection" and a features array.'],
    });
    return;
  }

  const bundle = createEmptyBundle();
  const routingErrors = [];

  doc.features.forEach((feat, idx) => {
    const props = feat?.properties;
    if (!props || typeof props !== "object") {
      routingErrors.push(`features[${idx}]: missing properties object`);
      return;
    }

    const { domain, evidence_tier: tier } = props;
    if (tier === EVIDENCE_TIERS.CONTEXT_BENCHMARK) {
      routingErrors.push(
        `features[${idx}]: context_benchmark records are not allowed in spatial GeoJSON layers`
      );
      return;
    }
    if (domain !== DOMAINS.LAND_MSW && domain !== DOMAINS.WATERWAY_NALA) {
      routingErrors.push(`features[${idx}]: invalid domain "${domain}"`);
      return;
    }
    if (
      tier !== EVIDENCE_TIERS.OBSERVED &&
      tier !== EVIDENCE_TIERS.INFRASTRUCTURE &&
      tier !== EVIDENCE_TIERS.MODELLED_RISK
    ) {
      routingErrors.push(`features[${idx}]: invalid evidence_tier "${tier}"`);
      return;
    }

    const coord = extractFirstLonLat(feat.geometry);
    const record = {
      ...props,
      lat: typeof props.lat === "number" ? props.lat : coord?.lat,
      lon: typeof props.lon === "number" ? props.lon : coord?.lon,
    };
    bundle[domain][tier].push(record);
  });

  const result = validateLayerBundle(bundle);
  const allErrors = [...routingErrors, ...result.errors];

  if (allErrors.length > 0) {
    renderValidationResult({
      ok: false,
      heading: `${fileName}: failed validation (${allErrors.length} error${allErrors.length === 1 ? "" : "s"})`,
      lines: allErrors,
    });
    return;
  }

  updateCounts(result.counts);
  const hasModelled =
    result.counts.land_msw.modelled_risk > 0 || result.counts.waterway_nala.modelled_risk > 0;
  const lines = [
    `land_msw -> observed: ${result.counts.land_msw.observed}, infrastructure: ${result.counts.land_msw.infrastructure}, modelled_risk: ${result.counts.land_msw.modelled_risk}`,
    `waterway_nala -> observed: ${result.counts.waterway_nala.observed}, infrastructure: ${result.counts.waterway_nala.infrastructure}, modelled_risk: ${result.counts.waterway_nala.modelled_risk}`,
  ];
  if (hasModelled) lines.push(SENSITIVITY_DISCLAIMER);

  renderValidationResult({
    ok: true,
    heading: `${fileName}: valid (${doc.features.length} feature${doc.features.length === 1 ? "" : "s"})`,
    lines,
  });
}

document.querySelectorAll('.layer-toggle input[type="checkbox"]').forEach((input) => {
  input.addEventListener("change", updateActiveSummary);
});

geojsonInputEl.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  validateGeoJsonText(file.name, text);
});

initEngineCheck();
updateActiveSummary();
loadRegistry();
