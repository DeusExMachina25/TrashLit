import { DOMAINS, EVIDENCE_TIERS, HYDERABAD_BBOX } from "../engine/src/index.js";

const TILE_SIZE = 256;
const MIN_ZOOM = 11;
const MAX_ZOOM = 18;
const MAX_CACHED_TILES = 220;
const INITIAL_VIEW = Object.freeze({ lat: 17.4065, lon: 78.4772, zoom: 12 });

export const BASEMAPS = Object.freeze({
  street: Object.freeze({
    id: "street",
    tileSourceId: "osm",
    label: "Street",
    theme: "light",
    maxTileZoom: 18,
    subdomains: [],
    urlTemplate: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    tileFilter: "none",
    attribution: "© OpenStreetMap contributors",
    bg: "#eae6dc",
  }),
  dark: Object.freeze({
    id: "dark",
    tileSourceId: "osm",
    label: "Dark",
    theme: "dark",
    maxTileZoom: 18,
    subdomains: [],
    urlTemplate: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    tileFilter: "invert(94%) hue-rotate(180deg) brightness(0.92) contrast(0.92) saturate(0.75)",
    attribution: "© OpenStreetMap contributors",
    bg: "#0e1218",
  }),
  topo: Object.freeze({
    id: "topo",
    tileSourceId: "opentopomap",
    label: "Topo",
    theme: "light",
    maxTileZoom: 17,
    subdomains: ["a", "b", "c"],
    urlTemplate: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    tileFilter: "none",
    attribution: "© OpenStreetMap contributors · © OpenTopoMap (CC-BY-SA)",
    bg: "#ebe8df",
  }),
});

// Pure camera viewport bookmarks — never plotted as data markers.
export const HYDERABAD_VIEWS = Object.freeze([
  Object.freeze({ id: "city", label: "Citywide Hyderabad", lat: 17.4065, lon: 78.4772, zoom: 12 }),
  Object.freeze({ id: "hussain_sagar", label: "Hussain Sagar", lat: 17.4239, lon: 78.4738, zoom: 14 }),
  Object.freeze({ id: "musi", label: "Musi River Corridor", lat: 17.3713, lon: 78.4804, zoom: 14 }),
  Object.freeze({ id: "durgam_cheruvu", label: "Durgam Cheruvu", lat: 17.4310, lon: 78.3895, zoom: 15 }),
  Object.freeze({ id: "saroornagar", label: "Saroornagar Lake", lat: 17.3563, lon: 78.5269, zoom: 15 }),
  Object.freeze({ id: "kukatpally", label: "Kukatpally Nala / IDL Lake", lat: 17.4849, lon: 78.4138, zoom: 14 }),
  Object.freeze({ id: "jawahar_nagar", label: "Jawahar Nagar MSW Zone", lat: 17.5236, lon: 78.5916, zoom: 14 }),
]);

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function latLonToWorldPx(lat, lon, zoom) {
  const clampedLat = clamp(lat, -85.05112878, 85.05112878);
  const scale = TILE_SIZE * 2 ** zoom;
  const x = ((lon + 180) / 360) * scale;
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function worldPxToLatLon(px, py, zoom) {
  const scale = TILE_SIZE * 2 ** zoom;
  const lon = (px / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * py) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat, lon };
}

function metersPerPixel(lat, zoom) {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function pointInRing(px, py, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i].x;
    const yi = ring[i].y;
    const xj = ring[j].x;
    const yj = ring[j].y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function domainColors(domain, theme) {
  if (domain === DOMAINS.WATERWAY_NALA) {
    return theme === "dark"
      ? { stroke: "#22d3ee", fill: "rgba(34, 211, 238, 0.22)", halo: "#0b1219", solid: "#06b6d4" }
      : { stroke: "#0284c7", fill: "rgba(2, 132, 199, 0.18)", halo: "#ffffff", solid: "#0284c7" };
  }
  return theme === "dark"
    ? { stroke: "#f59e0b", fill: "rgba(245, 158, 11, 0.24)", halo: "#0b1219", solid: "#f59e0b" }
    : { stroke: "#b45309", fill: "rgba(217, 119, 6, 0.18)", halo: "#ffffff", solid: "#d97706" };
}

export class TrashLitMap {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.basemap = BASEMAPS[options.basemap] || BASEMAPS.street;

    this.lat = INITIAL_VIEW.lat;
    this.lon = INITIAL_VIEW.lon;
    this.zoom = INITIAL_VIEW.zoom;

    this.width = 0;
    this.height = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.tileCache = new Map();
    this.tileSuccessCount = 0;
    this.tileFailureCount = 0;
    this.tileErrorNotified = false;

    this.features = [];
    this.visibility = {
      [`${DOMAINS.LAND_MSW}:${EVIDENCE_TIERS.OBSERVED}`]: true,
      [`${DOMAINS.LAND_MSW}:${EVIDENCE_TIERS.INFRASTRUCTURE}`]: true,
      [`${DOMAINS.LAND_MSW}:${EVIDENCE_TIERS.MODELLED_RISK}`]: false,
      [`${DOMAINS.WATERWAY_NALA}:${EVIDENCE_TIERS.OBSERVED}`]: true,
      [`${DOMAINS.WATERWAY_NALA}:${EVIDENCE_TIERS.INFRASTRUCTURE}`]: true,
      [`${DOMAINS.WATERWAY_NALA}:${EVIDENCE_TIERS.MODELLED_RISK}`]: false,
    };
    this.selectedFeatureId = null;
    this.hoveredFeatureId = null;

    this.onViewChange = options.onViewChange || (() => {});
    this.onCursorMove = options.onCursorMove || (() => {});
    this.onFeatureSelect = options.onFeatureSelect || (() => {});
    this.onBasemapChange = options.onBasemapChange || (() => {});
    this.onTileError = options.onTileError || (() => {});

    this.renderPending = false;
    this.animFrameId = null;

    // Pointer / gesture state
    this.activePointers = new Map();
    this.isDragging = false;
    this.dragMoved = false;
    this.lastPointer = null;
    this.lastPinchDist = null;
    this.lastPinchMid = null;

    this.bindEvents();
    this.resize();
    this.emitView();
  }

  bindEvents() {
    this.handleResize = () => this.resize();
    window.addEventListener("resize", this.handleResize);

    if (typeof ResizeObserver !== "undefined" && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas.parentElement);
    }

    this.canvas.addEventListener("pointerdown", (e) => this.onPointerDown(e));
    window.addEventListener("pointermove", (e) => this.onPointerMove(e));
    window.addEventListener("pointerup", (e) => this.onPointerUp(e));
    window.addEventListener("pointercancel", (e) => this.onPointerUp(e));

    this.canvas.addEventListener("wheel", (e) => this.onWheel(e), { passive: false });
    this.canvas.addEventListener("dblclick", (e) => this.onDoubleClick(e));
    this.canvas.addEventListener("pointerleave", () => {
      if (!this.isDragging) {
        this.hoveredFeatureId = null;
        this.canvas.style.cursor = "grab";
      }
    });
  }

  destroy() {
    window.removeEventListener("resize", this.handleResize);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
  }

  resize() {
    const parent = this.canvas.parentElement || document.documentElement;
    const rect = parent.getBoundingClientRect();
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.scheduleRender();
  }

  cancelAnimation() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  clampCenter() {
    this.lat = clamp(this.lat, HYDERABAD_BBOX.minLat, HYDERABAD_BBOX.maxLat);
    this.lon = clamp(this.lon, HYDERABAD_BBOX.minLon, HYDERABAD_BBOX.maxLon);
    this.zoom = clamp(this.zoom, MIN_ZOOM, MAX_ZOOM);
  }

  emitView() {
    this.onViewChange({
      lat: this.lat,
      lon: this.lon,
      zoom: this.zoom,
      metersPerPx: metersPerPixel(this.lat, this.zoom),
      basemap: this.basemap,
    });
  }

  screenToLatLon(sx, sy) {
    const center = latLonToWorldPx(this.lat, this.lon, this.zoom);
    const wx = center.x + (sx - this.width / 2);
    const wy = center.y + (sy - this.height / 2);
    return worldPxToLatLon(wx, wy, this.zoom);
  }

  latLonToScreen(lat, lon) {
    const center = latLonToWorldPx(this.lat, this.lon, this.zoom);
    const pt = latLonToWorldPx(lat, lon, this.zoom);
    return {
      x: this.width / 2 + (pt.x - center.x),
      y: this.height / 2 + (pt.y - center.y),
    };
  }

  getBasemap() {
    return this.basemap;
  }

  setBasemap(id) {
    const next = BASEMAPS[id];
    if (!next || next.id === this.basemap.id) return;
    this.basemap = next;
    this.tileSuccessCount = 0;
    this.tileFailureCount = 0;
    this.tileErrorNotified = false;
    this.onBasemapChange(next);
    this.emitView();
    this.scheduleRender();
  }

  setFeatures(features, visibilityMap) {
    if (Array.isArray(features)) {
      this.features = features;
    }
    if (visibilityMap) {
      this.visibility = { ...this.visibility, ...visibilityMap };
    }
    this.scheduleRender();
  }

  setVisibility(visibilityMap) {
    this.visibility = { ...this.visibility, ...visibilityMap };
    this.scheduleRender();
  }

  setSelectedFeature(featureId) {
    this.selectedFeatureId = featureId || null;
    this.scheduleRender();
  }

  flyTo(lat, lon, targetZoom, durationMs = 450) {
    this.cancelAnimation();
    const endLat = clamp(lat, HYDERABAD_BBOX.minLat, HYDERABAD_BBOX.maxLat);
    const endLon = clamp(lon, HYDERABAD_BBOX.minLon, HYDERABAD_BBOX.maxLon);
    const endZoom = clamp(targetZoom, MIN_ZOOM, MAX_ZOOM);

    if (durationMs <= 0) {
      this.lat = endLat;
      this.lon = endLon;
      this.zoom = endZoom;
      this.emitView();
      this.scheduleRender();
      return;
    }

    const startLat = this.lat;
    const startLon = this.lon;
    const startZoom = this.zoom;
    const startTime = performance.now();

    const step = (now) => {
      const t = clamp((now - startTime) / durationMs, 0, 1);
      const eased = 1 - (1 - t) ** 3;
      this.lat = startLat + (endLat - startLat) * eased;
      this.lon = startLon + (endLon - startLon) * eased;
      this.zoom = startZoom + (endZoom - startZoom) * eased;
      this.clampCenter();
      this.emitView();
      this.scheduleRender();
      if (t < 1) {
        this.animFrameId = requestAnimationFrame(step);
      } else {
        this.animFrameId = null;
      }
    };

    this.animFrameId = requestAnimationFrame(step);
  }

  fitBounds(minLat, minLon, maxLat, maxLon, paddingPx = 88) {
    const cLat = (minLat + maxLat) / 2;
    const cLon = (minLon + maxLon) / 2;
    let bestZoom = MAX_ZOOM;
    const availW = Math.max(160, this.width - paddingPx * 2);
    const availH = Math.max(160, this.height - paddingPx * 2);

    for (let z = MAX_ZOOM; z >= MIN_ZOOM; z -= 0.25) {
      const sw = latLonToWorldPx(minLat, minLon, z);
      const ne = latLonToWorldPx(maxLat, maxLon, z);
      const spanW = Math.abs(ne.x - sw.x);
      const spanH = Math.abs(sw.y - ne.y);
      if (spanW <= availW && spanH <= availH) {
        bestZoom = z;
        break;
      }
    }
    this.flyTo(cLat, cLon, clamp(bestZoom, MIN_ZOOM, 16), 500);
  }

  zoomIn() {
    this.flyTo(this.lat, this.lon, Math.min(MAX_ZOOM, Math.round(this.zoom + 1)), 220);
  }

  zoomOut() {
    this.flyTo(this.lat, this.lon, Math.max(MIN_ZOOM, Math.round(this.zoom - 1)), 220);
  }

  resetView() {
    this.flyTo(INITIAL_VIEW.lat, INITIAL_VIEW.lon, INITIAL_VIEW.zoom, 420);
  }

  zoomAroundPoint(sx, sy, nextZoom) {
    this.cancelAnimation();
    const clampedZoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
    if (Math.abs(clampedZoom - this.zoom) < 1e-4) return;

    const anchorGeo = this.screenToLatLon(sx, sy);
    this.zoom = clampedZoom;

    const anchorWorld = latLonToWorldPx(anchorGeo.lat, anchorGeo.lon, this.zoom);
    const newCenterWorldX = anchorWorld.x - (sx - this.width / 2);
    const newCenterWorldY = anchorWorld.y - (sy - this.height / 2);
    const nextCenter = worldPxToLatLon(newCenterWorldX, newCenterWorldY, this.zoom);

    this.lat = nextCenter.lat;
    this.lon = nextCenter.lon;
    this.clampCenter();
    this.emitView();
    this.scheduleRender();
  }

  onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    this.cancelAnimation();
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.activePointers.size === 1) {
      this.isDragging = true;
      this.dragMoved = false;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.canvas.style.cursor = "grabbing";
    } else if (this.activePointers.size === 2) {
      const pts = [...this.activePointers.values()];
      this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      this.lastPinchMid = {
        x: (pts[0].x + pts[1].x) / 2,
        y: (pts[0].y + pts[1].y) / 2,
      };
    }
  }

  onPointerMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (sx >= 0 && sy >= 0 && sx <= this.width && sy <= this.height) {
      const cursorGeo = this.screenToLatLon(sx, sy);
      this.onCursorMove(cursorGeo);
    }

    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (this.activePointers.size === 2 && this.lastPinchDist && this.lastPinchMid) {
      const pts = [...this.activePointers.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const mid = {
        x: (pts[0].x + pts[1].x) / 2,
        y: (pts[0].y + pts[1].y) / 2,
      };
      if (dist > 0 && this.lastPinchDist > 0) {
        const dz = Math.log2(dist / this.lastPinchDist);
        this.zoomAroundPoint(mid.x - rect.left, mid.y - rect.top, this.zoom + dz);
      }
      this.lastPinchDist = dist;
      this.lastPinchMid = mid;
      this.dragMoved = true;
      return;
    }

    if (this.isDragging && this.lastPointer) {
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        this.dragMoved = true;
      }
      this.lastPointer = { x: e.clientX, y: e.clientY };

      const centerWorld = latLonToWorldPx(this.lat, this.lon, this.zoom);
      const next = worldPxToLatLon(centerWorld.x - dx, centerWorld.y - dy, this.zoom);
      this.lat = next.lat;
      this.lon = next.lon;
      this.clampCenter();
      this.emitView();
      this.scheduleRender();
      return;
    }

    if (sx >= 0 && sy >= 0 && sx <= this.width && sy <= this.height) {
      const hit = this.pickFeatureAt(sx, sy);
      const nextHover = hit ? hit.properties?.id || null : null;
      if (nextHover !== this.hoveredFeatureId) {
        this.hoveredFeatureId = nextHover;
        this.scheduleRender();
      }
      this.canvas.style.cursor = hit ? "pointer" : "grab";
    }
  }

  onPointerUp(e) {
    if (!this.activePointers.has(e.pointerId)) return;
    this.activePointers.delete(e.pointerId);

    if (this.activePointers.size < 2) {
      this.lastPinchDist = null;
      this.lastPinchMid = null;
    }

    if (this.activePointers.size === 0 && this.isDragging) {
      const wasClick = !this.dragMoved;
      this.isDragging = false;
      this.lastPointer = null;
      this.canvas.style.cursor = "grab";

      if (wasClick && e.target === this.canvas) {
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const hit = this.pickFeatureAt(sx, sy);
        this.selectedFeatureId = hit ? hit.properties?.id || null : null;
        this.onFeatureSelect(hit, { x: sx, y: sy });
        this.scheduleRender();
      }
    }
  }

  onWheel(e) {
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const normalized = clamp(-e.deltaY * 0.0022, -0.65, 0.65);
    this.zoomAroundPoint(sx, sy, this.zoom + normalized);
  }

  onDoubleClick(e) {
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const target = this.screenToLatLon(sx, sy);
    this.flyTo(target.lat, target.lon, Math.min(MAX_ZOOM, Math.round(this.zoom + 1)), 280);
  }

  tileKey(sourceId, z, x, y) {
    return `${sourceId}/${z}/${x}/${y}`;
  }

  buildTileUrl(basemap, z, x, y) {
    let url = basemap.urlTemplate
      .replace("{z}", String(z))
      .replace("{x}", String(x))
      .replace("{y}", String(y));
    if (basemap.subdomains.length > 0) {
      const sub = basemap.subdomains[Math.abs(x + y) % basemap.subdomains.length];
      url = url.replace("{s}", sub);
    }
    return url;
  }

  pruneCache() {
    while (this.tileCache.size > MAX_CACHED_TILES) {
      const oldestKey = this.tileCache.keys().next().value;
      this.tileCache.delete(oldestKey);
    }
  }

  requestTile(basemap, z, x, y) {
    const sourceId = basemap.tileSourceId || basemap.id;
    const key = this.tileKey(sourceId, z, x, y);
    if (this.tileCache.has(key)) {
      const entry = this.tileCache.get(key);
      // Refresh LRU order.
      this.tileCache.delete(key);
      this.tileCache.set(key, entry);
      return entry;
    }

    const img = new Image();
    img.decoding = "async";
    const entry = { img, status: "loading", sourceId, z, x, y };
    this.tileCache.set(key, entry);
    this.pruneCache();

    img.onload = () => {
      entry.status = "loaded";
      if ((this.basemap.tileSourceId || this.basemap.id) === sourceId) {
        this.tileSuccessCount += 1;
      }
      this.scheduleRender();
    };
    img.onerror = () => {
      entry.status = "error";
      if ((this.basemap.tileSourceId || this.basemap.id) === sourceId) {
        this.tileFailureCount += 1;
        if (this.tileSuccessCount === 0 && this.tileFailureCount >= 6 && !this.tileErrorNotified) {
          this.tileErrorNotified = true;
          this.onTileError(basemap);
        }
      }
      this.scheduleRender();
    };

    img.src = this.buildTileUrl(basemap, z, x, y);
    return entry;
  }

  findParentTile(sourceId, z, x, y) {
    let pz = z - 1;
    let px = Math.floor(x / 2);
    let py = Math.floor(y / 2);
    while (pz >= MIN_ZOOM - 2) {
      const candidate = this.tileCache.get(this.tileKey(sourceId, pz, px, py));
      if (candidate && candidate.status === "loaded") {
        const factor = 2 ** (z - pz);
        const sx = (x - px * factor) / factor;
        const sy = (y - py * factor) / factor;
        return {
          img: candidate.img,
          sx,
          sy,
          sw: 1 / factor,
          sh: 1 / factor,
        };
      }
      pz -= 1;
      px = Math.floor(px / 2);
      py = Math.floor(py / 2);
    }
    return null;
  }

  scheduleRender() {
    if (this.renderPending) return;
    this.renderPending = true;
    requestAnimationFrame(() => {
      this.renderPending = false;
      this.render();
    });
  }

  drawGraticule(ctx) {
    const isDark = this.basemap.theme === "dark";
    ctx.save();
    ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)";
    ctx.fillStyle = isDark ? "rgba(148, 163, 184, 0.55)" : "rgba(51, 65, 85, 0.55)";
    ctx.lineWidth = 1;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';

    const step = this.zoom >= 14 ? 0.02 : 0.05;
    const nw = this.screenToLatLon(0, 0);
    const se = this.screenToLatLon(this.width, this.height);

    const latStart = Math.floor(se.lat / step) * step;
    const lonStart = Math.floor(nw.lon / step) * step;

    for (let lat = latStart; lat <= nw.lat + step; lat += step) {
      const p = this.latLonToScreen(lat, this.lon);
      ctx.beginPath();
      ctx.moveTo(0, Math.round(p.y) + 0.5);
      ctx.lineTo(this.width, Math.round(p.y) + 0.5);
      ctx.stroke();
      ctx.fillText(`${lat.toFixed(2)}°N`, 12, p.y - 4);
    }
    for (let lon = lonStart; lon <= se.lon + step; lon += step) {
      const p = this.latLonToScreen(this.lat, lon);
      ctx.beginPath();
      ctx.moveTo(Math.round(p.x) + 0.5, 0);
      ctx.lineTo(Math.round(p.x) + 0.5, this.height);
      ctx.stroke();
      ctx.fillText(`${lon.toFixed(2)}°E`, p.x + 4, this.height - 12);
    }
    ctx.restore();
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Base background
    ctx.fillStyle = this.basemap.bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // Draw Web Mercator tiles
    const maxTileZoom = this.basemap.maxTileZoom ?? MAX_ZOOM;
    const tileZoom = clamp(Math.round(this.zoom), MIN_ZOOM, maxTileZoom);
    const scaleFactor = 2 ** (this.zoom - tileZoom);
    const drawSize = TILE_SIZE * scaleFactor;
    const maxTileIdx = 2 ** tileZoom;
    const sourceId = this.basemap.tileSourceId || this.basemap.id;

    const centerWorld = latLonToWorldPx(this.lat, this.lon, tileZoom);
    const leftWorld = centerWorld.x - this.width / (2 * scaleFactor);
    const topWorld = centerWorld.y - this.height / (2 * scaleFactor);
    const rightWorld = centerWorld.x + this.width / (2 * scaleFactor);
    const bottomWorld = centerWorld.y + this.height / (2 * scaleFactor);

    const minX = Math.max(0, Math.floor(leftWorld / TILE_SIZE));
    const maxX = Math.min(maxTileIdx - 1, Math.floor(rightWorld / TILE_SIZE));
    const minY = Math.max(0, Math.floor(topWorld / TILE_SIZE));
    const maxY = Math.min(maxTileIdx - 1, Math.floor(bottomWorld / TILE_SIZE));

    let drewAnyTile = false;
    ctx.save();
    ctx.filter = this.basemap.tileFilter || "none";
    for (let tx = minX; tx <= maxX; tx += 1) {
      for (let ty = minY; ty <= maxY; ty += 1) {
        const entry = this.requestTile(this.basemap, tileZoom, tx, ty);
        const dx = Math.floor((tx * TILE_SIZE - leftWorld) * scaleFactor);
        const dy = Math.floor((ty * TILE_SIZE - topWorld) * scaleFactor);
        const dw = Math.ceil(drawSize) + 1;
        const dh = Math.ceil(drawSize) + 1;

        if (entry.status === "loaded") {
          ctx.drawImage(entry.img, dx, dy, dw, dh);
          drewAnyTile = true;
        } else {
          const parent = this.findParentTile(sourceId, tileZoom, tx, ty);
          if (parent) {
            const natW = parent.img.naturalWidth || TILE_SIZE;
            const natH = parent.img.naturalHeight || TILE_SIZE;
            ctx.drawImage(
              parent.img,
              parent.sx * natW,
              parent.sy * natH,
              parent.sw * natW,
              parent.sh * natH,
              dx,
              dy,
              dw,
              dh
            );
            drewAnyTile = true;
          }
        }
      }
    }
    ctx.restore();

    if (!drewAnyTile) {
      this.drawGraticule(ctx);
    }

    // Subtle edge vignette for crisp editorial framing
    const vignette = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      Math.min(this.width, this.height) * 0.34,
      this.width / 2,
      this.height / 2,
      Math.max(this.width, this.height) * 0.72
    );
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, this.basemap.theme === "dark" ? "rgba(0,0,0,0.28)" : "rgba(15,23,42,0.06)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, this.width, this.height);

    // Dual-layer validated GeoJSON vector overlays
    this.renderVectorOverlay(ctx);

    ctx.restore();
  }

  isFeatureVisible(feat) {
    const props = feat?.properties;
    if (!props) return false;
    return Boolean(this.visibility[`${props.domain}:${props.evidence_tier}`]);
  }

  renderVectorOverlay(ctx) {
    if (!this.features.length) return;

    // Draw order: modelled_risk underneath, infrastructure middle, observed on top.
    const tierOrder = {
      [EVIDENCE_TIERS.MODELLED_RISK]: 0,
      [EVIDENCE_TIERS.INFRASTRUCTURE]: 1,
      [EVIDENCE_TIERS.OBSERVED]: 2,
    };

    const visible = this.features
      .filter((f) => this.isFeatureVisible(f))
      .sort((a, b) => (tierOrder[a.properties.evidence_tier] ?? 0) - (tierOrder[b.properties.evidence_tier] ?? 0));

    for (const feat of visible) {
      const props = feat.properties;
      const colors = domainColors(props.domain, this.basemap.theme);
      const isSelected = props.id && props.id === this.selectedFeatureId;
      const isHovered = props.id && props.id === this.hoveredFeatureId;
      const geom = feat.geometry;
      if (!geom) continue;

      if (geom.type === "Polygon" || geom.type === "MultiPolygon") {
        const polygons = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
        ctx.save();
        ctx.fillStyle = colors.fill;
        ctx.strokeStyle = colors.stroke;
        ctx.lineWidth = isSelected ? 3 : isHovered ? 2.5 : 1.75;
        if (props.evidence_tier === EVIDENCE_TIERS.MODELLED_RISK) {
          ctx.setLineDash([6, 4]);
        }
        for (const poly of polygons) {
          ctx.beginPath();
          poly.forEach((ring) => {
            ring.forEach(([lon, lat], i) => {
              const p = this.latLonToScreen(lat, lon);
              if (i === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            });
            ctx.closePath();
          });
          ctx.fill("evenodd");
          ctx.stroke();
        }
        ctx.restore();
      } else if (geom.type === "LineString" || geom.type === "MultiLineString") {
        const lines = geom.type === "LineString" ? [geom.coordinates] : geom.coordinates;
        ctx.save();
        ctx.strokeStyle = colors.stroke;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = isSelected ? 5.5 : isHovered ? 4.5 : 3.2;
        if (props.evidence_tier === EVIDENCE_TIERS.MODELLED_RISK) {
          ctx.setLineDash([8, 6]);
          ctx.globalAlpha = 0.85;
        }
        for (const line of lines) {
          ctx.beginPath();
          line.forEach(([lon, lat], i) => {
            const p = this.latLonToScreen(lat, lon);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.stroke();
        }
        ctx.restore();
      } else if (geom.type === "Point" || geom.type === "MultiPoint") {
        const pts = geom.type === "Point" ? [geom.coordinates] : geom.coordinates;
        for (const [lon, lat] of pts) {
          const p = this.latLonToScreen(lat, lon);
          this.drawPointMarker(ctx, p.x, p.y, props, colors, isSelected, isHovered);
        }
      }
    }
  }

  drawPointMarker(ctx, x, y, props, colors, isSelected, isHovered) {
    const scale = isSelected ? 1.3 : isHovered ? 1.15 : 1;
    ctx.save();
    ctx.translate(x, y);

    if (props.evidence_tier === EVIDENCE_TIERS.MODELLED_RISK) {
      const score = typeof props.score_mid === "number" ? clamp(props.score_mid, 0, 100) : 50;
      const r = (9 + (score / 100) * 14) * scale;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = colors.fill;
      ctx.fill();
      ctx.lineWidth = isSelected ? 2.5 : 1.75;
      ctx.strokeStyle = colors.stroke;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
    } else if (props.evidence_tier === EVIDENCE_TIERS.INFRASTRUCTURE) {
      const size = 6.5 * scale;
      ctx.beginPath();
      if (props.domain === DOMAINS.LAND_MSW) {
        // Rotated diamond for land_msw infrastructure
        ctx.moveTo(0, -size - 1.5);
        ctx.lineTo(size + 1.5, 0);
        ctx.lineTo(0, size + 1.5);
        ctx.lineTo(-size - 1.5, 0);
        ctx.closePath();
      } else {
        // Crisp square for waterway_nala infrastructure
        ctx.rect(-size, -size, size * 2, size * 2);
      }
      ctx.fillStyle = colors.solid;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = colors.halo;
      ctx.stroke();
    } else {
      // Observed hotspot circle
      const r = 6.5 * scale;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = colors.solid;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = colors.halo;
      ctx.stroke();

      if (props.domain === DOMAINS.WATERWAY_NALA) {
        ctx.beginPath();
        ctx.arc(0, 0, 2.2 * scale, 0, Math.PI * 2);
        ctx.fillStyle = colors.halo;
        ctx.fill();
      }
    }

    ctx.restore();
  }

  pickFeatureAt(sx, sy) {
    if (!this.features.length) return null;
    for (let i = this.features.length - 1; i >= 0; i -= 1) {
      const feat = this.features[i];
      if (!this.isFeatureVisible(feat)) continue;
      const geom = feat.geometry;
      if (!geom) continue;

      if (geom.type === "Point" || geom.type === "MultiPoint") {
        const pts = geom.type === "Point" ? [geom.coordinates] : geom.coordinates;
        for (const [lon, lat] of pts) {
          const p = this.latLonToScreen(lat, lon);
          if (Math.hypot(sx - p.x, sy - p.y) <= 13) return feat;
        }
      } else if (geom.type === "LineString" || geom.type === "MultiLineString") {
        const lines = geom.type === "LineString" ? [geom.coordinates] : geom.coordinates;
        for (const line of lines) {
          for (let j = 0; j < line.length - 1; j += 1) {
            const p1 = this.latLonToScreen(line[j][1], line[j][0]);
            const p2 = this.latLonToScreen(line[j + 1][1], line[j + 1][0]);
            if (pointToSegmentDist(sx, sy, p1.x, p1.y, p2.x, p2.y) <= 8) return feat;
          }
        }
      } else if (geom.type === "Polygon" || geom.type === "MultiPolygon") {
        const polygons = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
        for (const poly of polygons) {
          if (!poly[0]) continue;
          const ringScreen = poly[0].map(([lon, lat]) => this.latLonToScreen(lat, lon));
          if (pointInRing(sx, sy, ringScreen)) return feat;
        }
      }
    }
    return null;
  }
}
