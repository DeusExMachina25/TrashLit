import {
  DOMAINS,
  EVIDENCE_TIERS,
  SENSITIVITY_DISCLAIMER,
  createEmptyBundle,
  validateLayerBundle,
} from "../engine/src/index.js";
import { HYDERABAD_VIEWS, TrashLitMap } from "./map.js";

const appEl = document.getElementById("app");
const mapCanvas = document.getElementById("mapCanvas");
const mapViewport = document.getElementById("mapViewport");
const dropOverlay = document.getElementById("dropOverlay");

const areaJumpEl = document.getElementById("areaJump");
const basemapButtons = [...document.querySelectorAll("[data-basemap]")];
const geojsonInputEl = document.getElementById("geojsonInput");

const layerPanelEl = document.getElementById("layerPanel");
const toggleLayerPanelBtn = document.getElementById("toggleLayerPanelBtn");
const engineStatusEl = document.getElementById("engineStatus");
const contextCountEl = document.getElementById("contextCount");
const openContextLink = document.getElementById("openContextLink");

const statusDotEl = document.getElementById("statusDot");
const statusTextEl = document.getElementById("statusText");
const statusToggleBtn = document.getElementById("statusToggleBtn");
const statusDetailsEl = document.getElementById("statusDetails");

const zoomInBtn = document.getElementById("zoomInBtn");
const zoomOutBtn = document.getElementById("zoomOutBtn");
const resetViewBtn = document.getElementById("resetViewBtn");
const scaleLabelEl = document.getElementById("scaleLabel");
const scaleBarEl = document.getElementById("scaleBar");
const cursorCoordsEl = document.getElementById("cursorCoords");
const zoomReadoutEl = document.getElementById("zoomReadout");
const attributionTextEl = document.getElementById("attributionText");

const featurePopoverEl = document.getElementById("featurePopover");
const closePopoverBtn = document.getElementById("closePopoverBtn");
const popoverBadgeEl = document.getElementById("popoverBadge");
const popoverTitleEl = document.getElementById("popoverTitle");
const popoverFieldsEl = document.getElementById("popoverFields");
const popoverRangeWrapEl = document.getElementById("popoverRangeWrap");
const rangeBandEl = document.getElementById("rangeBand");
const rangeMidEl = document.getElementById("rangeMid");
const rangeLowEl = document.getElementById("rangeLow");
const rangeMidTextEl = document.getElementById("rangeMidText");
const rangeHighEl = document.getElementById("rangeHigh");

const openSourcesBtn = document.getElementById("openSourcesBtn");
const sourcesBtnLabelEl = document.getElementById("sourcesBtnLabel");
const closeSourcesBtn = document.getElementById("closeSourcesBtn");
const drawerBackdropEl = document.getElementById("drawerBackdrop");
const sourcesDrawerEl = document.getElementById("sourcesDrawer");
const drawerTabButtons = [...document.querySelectorAll("[data-tab]")];
const sourcesDrawerBodyEl = document.getElementById("sourcesDrawerBody");
const sourcesDrawerErrorEl = document.getElementById("sourcesDrawerError");

let registrySources = [];
let activeDrawerTab = "audited_external";
let lastLoadedFeatures = [];

function formatCoord(lat, lon) {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lon).toFixed(4)}° ${ew}`;
}

function updateScaleBar(metersPerPx) {
  const niceSteps = [50, 100, 200, 500, 1000, 2000, 5000, 10000];
  const targetMaxPx = 92;
  let chosen = niceSteps[0];
  for (const m of niceSteps) {
    if (m / metersPerPx <= targetMaxPx) {
      chosen = m;
    }
  }
  const px = Math.max(28, Math.round(chosen / metersPerPx));
  scaleBarEl.style.width = `${px}px`;
  scaleLabelEl.textContent = chosen >= 1000 ? `${chosen / 1000} km` : `${chosen} m`;
}

function readVisibilityMap() {
  const map = {};
  document.querySelectorAll(".toggle-row input[type='checkbox']").forEach((el) => {
    map[`${el.dataset.domain}:${el.dataset.tier}`] = el.checked;
  });
  return map;
}

function populateAreaJump() {
  areaJumpEl.textContent = "";
  for (const view of HYDERABAD_VIEWS) {
    const opt = document.createElement("option");
    opt.value = view.id;
    opt.textContent = view.label;
    areaJumpEl.appendChild(opt);
  }
}

populateAreaJump();

const map = new TrashLitMap(mapCanvas, {
  basemap: "street",
  onViewChange({ lat, lon, zoom, metersPerPx, basemap }) {
    zoomReadoutEl.textContent = `z${zoom.toFixed(1).replace(/\.0$/, "")}`;
    cursorCoordsEl.textContent = formatCoord(lat, lon);
    updateScaleBar(metersPerPx);
    attributionTextEl.textContent = basemap.attribution;
  },
  onCursorMove({ lat, lon }) {
    cursorCoordsEl.textContent = formatCoord(lat, lon);
  },
  onBasemapChange(basemap) {
    appEl.dataset.theme = basemap.theme;
    basemapButtons.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.basemap === basemap.id);
    });
    attributionTextEl.textContent = basemap.attribution;
  },
  onFeatureSelect(feature) {
    renderFeaturePopover(feature);
  },
  onTileError(basemap) {
    setStatus(
      "warn",
      `Basemap tiles unavailable (${basemap.label}) — showing Hyderabad coordinate graticule instead.`,
      []
    );
  },
});

map.setVisibility(readVisibilityMap());

function setStatus(level, message, details = []) {
  statusDotEl.className = "status-dot";
  if (level === "err") statusDotEl.classList.add("is-err");
  if (level === "warn") statusDotEl.classList.add("is-warn");
  statusTextEl.textContent = message;

  if (details.length > 0) {
    statusToggleBtn.hidden = false;
    statusDetailsEl.textContent = "";
    const head = document.createElement("strong");
    head.textContent = level === "err" ? "Validation details" : "Layer summary";
    const ul = document.createElement("ul");
    details.slice(0, 14).forEach((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      ul.appendChild(li);
    });
    if (details.length > 14) {
      const li = document.createElement("li");
      li.textContent = `…and ${details.length - 14} more.`;
      ul.appendChild(li);
    }
    statusDetailsEl.append(head, ul);
  } else {
    statusToggleBtn.hidden = true;
    statusDetailsEl.hidden = true;
    statusToggleBtn.textContent = "Details";
  }
}

function updateCounts(counts) {
  for (const domain of [DOMAINS.LAND_MSW, DOMAINS.WATERWAY_NALA]) {
    for (const tier of [
      EVIDENCE_TIERS.OBSERVED,
      EVIDENCE_TIERS.INFRASTRUCTURE,
      EVIDENCE_TIERS.MODELLED_RISK,
    ]) {
      const el = document.getElementById(`count-${domain}-${tier}`);
      if (el) el.textContent = String(counts[domain][tier]);
    }
  }
  contextCountEl.textContent = String(counts.context_benchmarks || 0);
}

function initEngineCheck() {
  const res = validateLayerBundle(createEmptyBundle());
  updateCounts(res.counts);
  if (res.valid) {
    engineStatusEl.textContent = "Engine OK · 0 records";
    engineStatusEl.className = "engine-line";
  } else {
    engineStatusEl.textContent = `Engine error (${res.errors.length})`;
    engineStatusEl.className = "engine-line is-error";
  }
}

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

function collectBounds(features) {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLon = Infinity;
  let maxLon = -Infinity;

  const walk = (node) => {
    if (!Array.isArray(node)) return;
    if (typeof node[0] === "number" && typeof node[1] === "number") {
      const [lon, lat] = node;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      return;
    }
    node.forEach(walk);
  };

  features.forEach((f) => walk(f?.geometry?.coordinates));
  if (!Number.isFinite(minLat)) return null;
  return { minLat, minLon, maxLat, maxLon };
}

function handleGeoJsonFile(fileName, text) {
  let doc;
  try {
    doc = JSON.parse(text);
  } catch (err) {
    setStatus("err", `${fileName}: invalid JSON`, [err.message]);
    statusDetailsEl.hidden = false;
    statusToggleBtn.textContent = "Hide";
    return;
  }

  if (!doc || doc.type !== "FeatureCollection" || !Array.isArray(doc.features)) {
    setStatus("err", `${fileName}: expected a GeoJSON FeatureCollection`, [
      'Root object must have type: "FeatureCollection" and a features array.',
    ]);
    statusDetailsEl.hidden = false;
    statusToggleBtn.textContent = "Hide";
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
      routingErrors.push(`features[${idx}]: context_benchmark records cannot be plotted on the map`);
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
    bundle[domain][tier].push({
      ...props,
      lat: typeof props.lat === "number" ? props.lat : coord?.lat,
      lon: typeof props.lon === "number" ? props.lon : coord?.lon,
    });
  });

  const validation = validateLayerBundle(bundle);
  const allErrors = [...routingErrors, ...validation.errors];

  if (allErrors.length > 0) {
    setStatus("err", `${fileName}: rejected (${allErrors.length} error${allErrors.length === 1 ? "" : "s"})`, allErrors);
    statusDetailsEl.hidden = false;
    statusToggleBtn.textContent = "Hide";
    return;
  }

  lastLoadedFeatures = doc.features;
  updateCounts(validation.counts);

  const totalSpatial = doc.features.length;
  engineStatusEl.textContent = `Engine OK · ${totalSpatial} spatial record${totalSpatial === 1 ? "" : "s"}`;
  engineStatusEl.className = "engine-line";

  // Automatically enable modelled_risk switches if the loaded file contains them.
  if (validation.counts.land_msw.modelled_risk > 0) {
    const el = document.querySelector('input[data-domain="land_msw"][data-tier="modelled_risk"]');
    if (el) el.checked = true;
  }
  if (validation.counts.waterway_nala.modelled_risk > 0) {
    const el = document.querySelector('input[data-domain="waterway_nala"][data-tier="modelled_risk"]');
    if (el) el.checked = true;
  }

  map.setFeatures(lastLoadedFeatures, readVisibilityMap());

  const bounds = collectBounds(lastLoadedFeatures);
  if (bounds) {
    map.fitBounds(bounds.minLat, bounds.minLon, bounds.maxLat, bounds.maxLon);
  }

  const lines = [
    `land_msw -> observed: ${validation.counts.land_msw.observed}, infrastructure: ${validation.counts.land_msw.infrastructure}, modelled_risk: ${validation.counts.land_msw.modelled_risk}`,
    `waterway_nala -> observed: ${validation.counts.waterway_nala.observed}, infrastructure: ${validation.counts.waterway_nala.infrastructure}, modelled_risk: ${validation.counts.waterway_nala.modelled_risk}`,
  ];
  if (
    validation.counts.land_msw.modelled_risk > 0 ||
    validation.counts.waterway_nala.modelled_risk > 0
  ) {
    lines.push(SENSITIVITY_DISCLAIMER);
  }
  setStatus("ok", `Loaded ${totalSpatial} verified feature${totalSpatial === 1 ? "" : "s"} from ${fileName}`, lines);
}

function renderFeaturePopover(feature) {
  if (!feature || !feature.properties) {
    featurePopoverEl.hidden = true;
    return;
  }

  const props = feature.properties;
  const isWater = props.domain === DOMAINS.WATERWAY_NALA;
  popoverBadgeEl.textContent = `${props.domain} · ${props.evidence_tier}`;
  popoverBadgeEl.className = isWater ? "popover-badge is-water" : "popover-badge";
  popoverTitleEl.textContent = props.name || props.id || "Feature";

  popoverFieldsEl.textContent = "";
  const pairs = [
    ["id", props.id],
    ["source", props.source_id],
    ["observed", props.observed_at],
    ["snapshot", props.snapshot_date],
    ["asset", props.asset_type],
    ["status", props.verification_status],
    ["licence", props.licence],
  ].filter(([, val]) => val !== undefined && val !== null && val !== "");

  for (const [k, v] of pairs) {
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = String(v);
    popoverFieldsEl.append(dt, dd);
  }

  if (
    props.evidence_tier === EVIDENCE_TIERS.MODELLED_RISK &&
    typeof props.score_low === "number" &&
    typeof props.score_mid === "number" &&
    typeof props.score_high === "number"
  ) {
    popoverRangeWrapEl.hidden = false;
    rangeBandEl.style.left = `${props.score_low}%`;
    rangeBandEl.style.width = `${Math.max(1, props.score_high - props.score_low)}%`;
    rangeMidEl.style.left = `${props.score_mid}%`;
    rangeLowEl.textContent = `Low ${props.score_low}`;
    rangeMidTextEl.textContent = `Mid ${props.score_mid}`;
    rangeHighEl.textContent = `High ${props.score_high}`;
  } else {
    popoverRangeWrapEl.hidden = true;
  }

  featurePopoverEl.hidden = false;
}

function fitBadgeMeta(fit) {
  if (fit === "not_suitable") return { cls: "fit-pill fit-reject", label: "Not suitable" };
  if (fit === "basemap_only") return { cls: "fit-pill fit-base", label: "Basemap only" };
  if (fit === "primary_target" || fit === "infrastructure_only" || fit === "infrastructure_and_context") {
    return { cls: "fit-pill fit-ok", label: fit.replaceAll("_", " ") };
  }
  return { cls: "fit-pill fit-check", label: fit.replaceAll("_", " ") };
}

function renderDrawerBody() {
  sourcesDrawerBodyEl.textContent = "";

  if (activeDrawerTab === "context_cards") {
    const card = document.createElement("div");
    card.className = "empty-card";
    card.textContent =
      "0 non-map context benchmark cards loaded. World Bank India records may appear here only after per-metric provenance verification and explicit projection labels.";
    sourcesDrawerBodyEl.appendChild(card);
    return;
  }

  const items = registrySources.filter((s) => s.category === activeDrawerTab);
  if (items.length === 0) {
    const card = document.createElement("div");
    card.className = "empty-card";
    card.textContent = "No entries in this category.";
    sourcesDrawerBodyEl.appendChild(card);
    return;
  }

  for (const src of items) {
    const card = document.createElement("article");
    card.className = "source-card";

    const head = document.createElement("div");
    head.className = "source-card-head";

    const titleWrap = document.createElement("div");
    const h3 = document.createElement("h3");
    h3.textContent = src.name;
    const idEl = document.createElement("div");
    idEl.className = "source-id";
    idEl.textContent = src.id;
    titleWrap.append(h3, idEl);

    const badgeInfo = fitBadgeMeta(src.hyderabad_hotspot_fit);
    const pill = document.createElement("span");
    pill.className = badgeInfo.cls;
    pill.textContent = badgeInfo.label;

    head.append(titleWrap, pill);

    const meta = document.createElement("div");
    meta.className = "source-meta";
    const metaPairs = [
      ["scope", src.scope],
      ["layer", src.allowed_layer],
      ["licence", src.licence_status],
      ["downloaded", src.downloaded ? "Yes" : "No"],
    ];
    for (const [k, v] of metaPairs) {
      const span = document.createElement("span");
      span.append(`${k}: `);
      const code = document.createElement("code");
      code.textContent = v;
      span.appendChild(code);
      meta.appendChild(span);
    }

    const notes = document.createElement("p");
    notes.className = "source-notes";
    notes.textContent = src.notes;

    card.append(head, meta, notes);

    if (Array.isArray(src.urls) && src.urls.length > 0) {
      const links = document.createElement("div");
      links.className = "source-links";
      src.urls.forEach((url, idx) => {
        if (typeof url !== "string" || !url.startsWith("https://")) return;
        const a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        try {
          a.textContent = new URL(url).hostname + (src.urls.length > 1 ? ` (${idx + 1})` : "") + " ↗";
        } catch {
          a.textContent = `Reference ${idx + 1} ↗`;
        }
        links.appendChild(a);
      });
      card.appendChild(links);
    }

    sourcesDrawerBodyEl.appendChild(card);
  }
}

function setDrawerOpen(open, tabId) {
  if (tabId) {
    activeDrawerTab = tabId;
    drawerTabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    renderDrawerBody();
  }
  sourcesDrawerEl.classList.toggle("is-open", open);
  sourcesDrawerEl.setAttribute("aria-hidden", String(!open));
  drawerBackdropEl.hidden = !open;
  openSourcesBtn.setAttribute("aria-expanded", String(open));
}

async function loadRegistry() {
  try {
    const resp = await fetch("../data/manifests/sources_registry.json", { cache: "no-store" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const registry = await resp.json();
    registrySources = Array.isArray(registry?.sources) ? registry.sources : [];
    sourcesBtnLabelEl.textContent = `Sources · ${registrySources.length}`;
    renderDrawerBody();
  } catch (err) {
    sourcesBtnLabelEl.textContent = "Sources";
    sourcesDrawerErrorEl.hidden = false;
    sourcesDrawerErrorEl.textContent = `Could not load ../data/manifests/sources_registry.json (${err.message}).`;
  }
}

// Collapse layer panel by default on narrow mobile screens.
function syncMobileCollapse() {
  if (window.innerWidth <= 720) {
    layerPanelEl.classList.add("is-collapsed");
    toggleLayerPanelBtn.setAttribute("aria-expanded", "false");
  }
}

// Wire controls
areaJumpEl.addEventListener("change", () => {
  const target = HYDERABAD_VIEWS.find((v) => v.id === areaJumpEl.value);
  if (target) map.flyTo(target.lat, target.lon, target.zoom, 520);
});

basemapButtons.forEach((btn) => {
  btn.addEventListener("click", () => map.setBasemap(btn.dataset.basemap));
});

toggleLayerPanelBtn.addEventListener("click", () => {
  const collapsed = layerPanelEl.classList.toggle("is-collapsed");
  toggleLayerPanelBtn.setAttribute("aria-expanded", String(!collapsed));
  toggleLayerPanelBtn.setAttribute(
    "aria-label",
    collapsed ? "Expand layers panel" : "Collapse layers panel"
  );
});

document.querySelectorAll(".toggle-row input[type='checkbox']").forEach((input) => {
  input.addEventListener("change", () => map.setVisibility(readVisibilityMap()));
});

zoomInBtn.addEventListener("click", () => map.zoomIn());
zoomOutBtn.addEventListener("click", () => map.zoomOut());
resetViewBtn.addEventListener("click", () => {
  areaJumpEl.value = "city";
  map.resetView();
});

statusToggleBtn.addEventListener("click", () => {
  const nextHidden = !statusDetailsEl.hidden;
  statusDetailsEl.hidden = nextHidden;
  statusToggleBtn.textContent = nextHidden ? "Details" : "Hide";
});

closePopoverBtn.addEventListener("click", () => {
  featurePopoverEl.hidden = true;
  map.setSelectedFeature(null);
});

openSourcesBtn.addEventListener("click", () => setDrawerOpen(true));
openContextLink.addEventListener("click", () => setDrawerOpen(true, "context_cards"));
closeSourcesBtn.addEventListener("click", () => setDrawerOpen(false));
drawerBackdropEl.addEventListener("click", () => setDrawerOpen(false));

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    setDrawerOpen(false);
    featurePopoverEl.hidden = true;
    map.setSelectedFeature(null);
  }
});

drawerTabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    activeDrawerTab = btn.dataset.tab;
    drawerTabButtons.forEach((other) => {
      const active = other === btn;
      other.classList.toggle("is-active", active);
      other.setAttribute("aria-selected", String(active));
    });
    renderDrawerBody();
  });
});

geojsonInputEl.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  handleGeoJsonFile(file.name, text);
  geojsonInputEl.value = "";
});

// Drag-and-drop GeoJSON onto the map
let dragDepth = 0;
mapViewport.addEventListener("dragenter", (e) => {
  if (!e.dataTransfer?.types?.includes("Files")) return;
  e.preventDefault();
  dragDepth += 1;
  dropOverlay.hidden = false;
});
mapViewport.addEventListener("dragover", (e) => {
  if (!e.dataTransfer?.types?.includes("Files")) return;
  e.preventDefault();
});
mapViewport.addEventListener("dragleave", () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) dropOverlay.hidden = true;
});
mapViewport.addEventListener("drop", async (e) => {
  e.preventDefault();
  dragDepth = 0;
  dropOverlay.hidden = true;
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  const text = await file.text();
  handleGeoJsonFile(file.name, text);
});

syncMobileCollapse();
initEngineCheck();
loadRegistry();
