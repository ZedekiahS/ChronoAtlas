import { useEffect, useMemo, useRef, useState } from "react";
import { geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land110 from "world-atlas/land-110m.json";
import provinceData from "../../data/rome-provinces-200.v1.json" with { type: "json" };
import controlData from "../../data/rome-control-193-284.v1.json" with { type: "json" };
import compiled from "../../data/generated/rome-map-control-annual.v1.json" with { type: "json" };
import { compiledControlAt, mapYearChanges, type CompiledMapControl } from "./mapControlAnnual.ts";
import type { CompiledRomeControl, RomeControlData, RomePeriod } from "./romeMapControl.ts";
import { focusPeriodForYear } from "./threeKingdomsPeriod.ts";
import { romeMapHeight, romeMapWidth, romeProjection } from "./romeProjection.ts";
import { romePlacesAt, romeRiverFeatures } from "./romeMapLayers.ts";
import romeHillshadeUrl from "../assets/terrain/rome-hillshade.webp";
import "./rome-map.css";

type LonLat = [number, number];
export type RomeProvince = { id: string; name: string; zh: string; label: LonLat; rings: LonLat[][] };

export const romeProvinces = provinceData.provinces as unknown as RomeProvince[];
const data = controlData as unknown as RomeControlData;
const table = compiled as unknown as CompiledRomeControl;
export const romeMapRange = table.years;

const width = romeMapWidth;
const height = romeMapHeight;
const projection = romeProjection;
const toPath = geoPath(projection);
const landTopology = land110 as unknown as Topology<{ land: GeometryCollection }>;
const landPath = toPath(feature(landTopology, landTopology.objects.land)) ?? "";
const riverPaths = romeRiverFeatures().map(river => ({ ...river, d: toPath(river.geometry) ?? "" }));
const LAYER_KEY = "chronoatlas.romeMapLayers";
function readLayers() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(LAYER_KEY) ?? "{}");
    return { terrain: stored.terrain !== false, places: stored.places !== false };
  } catch {
    return { terrain: true, places: true };
  }
}

function ringsPath(rings: LonLat[][]) {
  return rings.map(ring => "M" + ring.map(point => projection(point)!.map(value => value.toFixed(1)).join(",")).join("L") + "Z").join("");
}
const provincePaths = new Map(romeProvinces.map(province => [province.id, ringsPath(province.rings)]));
// Which province holds a point (even-odd over all rings, in lon/lat), so a click on a city marker selects the province under it.
function provinceAt([lon, lat]: LonLat) {
  return romeProvinces.find(province => {
    let inside = false;
    for (const ring of province.rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
    return inside;
  })?.id ?? null;
}
const provinceLabels = new Map(romeProvinces.map(province => [province.id, projection(province.label)!]));
// Small provinces get a label only when hovered or selected, so the map stays readable.
function projectedArea(ring: LonLat[]) {
  const points = ring.map(point => projection(point)!);
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum / 2);
}
const provinceAreas = new Map(romeProvinces.map(province => [province.id, province.rings.reduce((sum, ring) => sum + projectedArea(ring), 0)]));
const smallProvinces = new Set(romeProvinces.filter(province => projectedArea(province.rings[0]) < 700).map(province => province.id));
// Largest first, so when two names would collide the bigger province keeps its label.
const provincesByArea = [...romeProvinces].sort((a, b) => provinceAreas.get(b.id)! - provinceAreas.get(a.id)!);

/** Map labels are set in CSS pixels, so they stay readable however wide the map is drawn. */
export const ROME_LABEL_PX = 12;
export const ROME_PLACE_LABEL_PX = 11.5;
type Box = [number, number, number, number];
const overlaps = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
function textWidth(text: string, size: number) {
  let width = 0;
  for (const char of text) width += /[\u2e80-\uffff]/.test(char) ? size : size * 0.58;
  return width;
}
/**
 * Which province names to draw: the active province always, then the others from largest to
 * smallest, skipping any whose name would touch one already placed or a town label.
 */
export function placeRomeLabels(names: Map<string, string>, size: number, activeId: string | null, reserved: Box[] = []) {
  const placed: Box[] = [...reserved];
  const shown: string[] = [];
  const pad = size * 0.25;
  const order = activeId ? [romeProvinces.find(p => p.id === activeId)!, ...provincesByArea.filter(p => p.id !== activeId)] : provincesByArea;
  for (const province of order) {
    if (!province || (smallProvinces.has(province.id) && province.id !== activeId)) continue;
    const [x, y] = provinceLabels.get(province.id)!;
    const half = textWidth(names.get(province.id) ?? "", size) / 2 + pad;
    const box: Box = [x - half, y - size * 0.8 - pad, x + half, y + size * 0.35 + pad];
    if (province.id !== activeId && placed.some(other => overlaps(box, other))) continue;
    placed.push(box);
    shown.push(province.id);
  }
  return new Set(shown);
}

const confidenceLabels = { high: "高", medium: "中", low: "低" } as Record<string, string>;
const typeLabels = { evidence: "有专门记载", template: "常态统治（无逐年记载）" } as Record<string, string>;

export function romePeriodAt(provinceId: string, year: number) {
  return compiledControlAt(table as unknown as CompiledMapControl, provinceId, year) as RomePeriod | undefined;
}
export function romeControllerLabel(id: string, year: number, locale: "zh" | "en" = "zh") {
  if (id === "persia" && year < 224) return locale === "zh" ? "帕提亚" : "Parthia";
  return data.controllers[id]?.[locale] ?? id;
}
export function romeStatusLabel(status: string) {
  return data.statuses[status] ?? status;
}
function sourceLabel(ref: string, locale: "zh" | "en") {
  const [id, locator] = ref.split(" · ");
  const source = data.sources[id];
  return source ? (locator ? `${source[locale]} · ${locator}` : source[locale]) : ref;
}
function periodFill(period: RomePeriod | undefined) {
  if (!period) return "#2b2a26";
  return data.controllers[period.controllers[0]]?.color ?? "#6b665c";
}

/** Merged spans of the same controller and status, for a province's history list. */
export function romeProvinceHistory(provinceId: string) {
  const spans: { startYear: number; endYear: number; controller: string; status: string; confidence: string }[] = [];
  for (const period of table.blocks[provinceId]?.periods ?? []) {
    const last = spans.at(-1);
    if (last && last.controller === period.controllers[0] && last.status === period.status && last.endYear === period.startYear - 1) last.endYear = period.endYear;
    else spans.push({ startYear: period.startYear, endYear: period.endYear, controller: period.controllers[0], status: period.status, confidence: period.confidence });
  }
  return spans;
}

type Props = {
  year: number;
  onYearChange: (year: number) => void;
  playing: boolean;
  setPlaying: (playing: boolean) => void;
  selectedId: string | null;
  onSelect: (provinceId: string | null) => void;
  locale: "zh" | "en";
};

export default function RomeProvinceMap({ year, onYearChange, playing, setPlaying, selectedId, onSelect, locale }: Props) {
  const [first, last] = romeMapRange;
  const inRange = year >= first && year <= last;
  const shownYear = Math.min(last, Math.max(first, year));
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [compare, setCompare] = useState(true);
  const zh = locale === "zh";
  const [layers, setLayers] = useState(readLayers);
  // CSS pixels per map unit; the SVG scales with its column, so text sizes are divided by this.
  const svgRef = useRef<SVGSVGElement>(null);
  const [scale, setScale] = useState(0.62);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const drawn = entry.contentRect.width;
      if (drawn > 0) setScale(drawn / width);
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);
  const toggleLayer = (layer: "terrain" | "places") => setLayers(current => {
    const next = { ...current, [layer]: !current[layer] };
    try { window.localStorage.setItem(LAYER_KEY, JSON.stringify(next)); } catch { /* private mode */ }
    return next;
  });

  useEffect(() => {
    if (!playing) return;
    if (shownYear >= last) { setPlaying(false); return; }
    const timer = window.setTimeout(() => onYearChange(shownYear + 1), 850);
    return () => window.clearTimeout(timer);
  }, [playing, shownYear, last, onYearChange, setPlaying]);

  const changes = useMemo(() => inRange && shownYear > first
    ? mapYearChanges(table as unknown as CompiledMapControl, shownYear) : new Map(), [inRange, shownYear, first]);
  // Only a change of controller or status counts; a new source note alone is not shown.
  const controllerChanges = [...changes.entries()].filter(([, change]) => !!change.before &&
    (change.before.controllers[0] !== change.now.controllers[0] || change.before.status !== change.now.status));
  const changedIds = new Set(controllerChanges.map(([id]) => id));
  const periods = useMemo(() => new Map(romeProvinces.map(province => [province.id, romePeriodAt(province.id, shownYear)])), [shownYear]);
  const places = useMemo(() => romePlacesAt(shownYear).map(place => ({ ...place, point: projection([place.lon, place.lat])! })), [shownYear]);
  // Provinces whose holder or status differs from the year shown before flash once.
  const previousFill = useRef<{ year: number; keys: Map<string, string> } | null>(null);
  const [flash, setFlash] = useState<{ year: number; ids: string[] } | null>(null);
  useEffect(() => {
    const keys = new Map([...periods].map(([id, period]) => [id, `${period?.controllers[0] ?? ""}|${period?.status ?? ""}`]));
    const previous = previousFill.current;
    previousFill.current = { year: shownYear, keys };
    if (!previous || previous.year === shownYear) return;
    const ids = [...keys].filter(([id, key]) => previous.keys.get(id) !== key).map(([id]) => id);
    setFlash(ids.length ? { year: shownYear, ids } : null);
    if (!ids.length) return;
    const timer = window.setTimeout(() => setFlash(current => current?.year === shownYear ? null : current), 2400);
    return () => window.clearTimeout(timer);
  }, [periods, shownYear]);
  const legend = [...new Set([...periods.values()].map(period => period?.controllers[0]).filter((id): id is string => !!id))];
  const activeId = hoveredId ?? selectedId;
  const active = romeProvinces.find(province => province.id === activeId);
  const activePeriod = active ? periods.get(active.id) : undefined;
  const phase = focusPeriodForYear("rome", shownYear);
  const labelSize = ROME_LABEL_PX / scale;
  const placeLabelSize = ROME_PLACE_LABEL_PX / scale;
  const shownLabels = useMemo(() => {
    const names = new Map(romeProvinces.map(province => [province.id, zh ? province.zh : province.name]));
    const towns: Box[] = layers.places ? places.filter(place => place.role).map(place => {
      const [x, y] = place.point;
      const size = place.icon === "imperial" ? 5 : place.icon === "seat" ? 4 : 2.2;
      const start = x - size;
      return [start, y - placeLabelSize * 0.7, x + size + 3 + textWidth(zh ? place.zh : place.en, placeLabelSize), y + placeLabelSize * 0.7];
    }) : [];
    return placeRomeLabels(names, labelSize, activeId, towns);
  }, [zh, labelSize, placeLabelSize, activeId, places, layers.places]);

  function togglePlay() {
    if (playing) { setPlaying(false); return; }
    if (!inRange || shownYear >= last) onYearChange(first);
    setPlaying(true);
  }

  return <div className="rome-atlas">
    <div className="rome-atlas-bar">
      <strong>{zh ? `公元 ${shownYear} 年` : `${shownYear} CE`}</strong>
      {phase && <span>{phase[locale][0]}</span>}
      <button type="button" onClick={togglePlay}>{playing ? (zh ? "暂停" : "Pause") : shownYear >= last ? (zh ? `从 ${first} 年重播` : `Replay from ${first}`) : (zh ? "逐年播放" : "Play")}</button>
      <button type="button" aria-pressed={compare} onClick={() => setCompare(value => !value)}>{zh ? "标出与上年不同" : "Mark changes"}</button>
      <button type="button" aria-pressed={layers.terrain} onClick={() => toggleLayer("terrain")}>{zh ? "地形" : "Terrain"}</button>
      <button type="button" aria-pressed={layers.places} onClick={() => toggleLayer("places")}>{zh ? "城市" : "Cities"}</button>
    </div>
    {!inRange && <p className="rome-atlas-range-note">{zh ? `罗马行省图只覆盖 ${first}–${last} 年，这里显示 ${shownYear} 年。` : `The Roman province map covers ${first}–${last}; showing ${shownYear}.`}</p>}
    <div className="rome-atlas-stage">
    <svg ref={svgRef} className="rome-atlas-map" viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label={zh ? `${shownYear} 年罗马行省控制图` : `Roman provincial control, ${shownYear}`} onClick={() => onSelect(null)}>
      <defs>
        <pattern id="rome-contested" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="3" height="7" fill="rgba(12,10,8,0.55)" />
        </pattern>
        <pattern id="rome-lost" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <rect width="1.4" height="5" fill="rgba(12,10,8,0.45)" />
        </pattern>
      </defs>
      <rect className="rome-atlas-sea" width={width} height={height} />
      <path className="rome-atlas-land" d={landPath} />
      {romeProvinces.map(province => {
        const period = periods.get(province.id);
        const d = provincePaths.get(province.id)!;
        const changed = compare && changedIds.has(province.id);
        const classes = ["rome-atlas-province", period?.type === "template" ? "baseline" : "recorded",
          period?.lowConfidence ? "low-confidence" : "", province.id === activeId ? "active" : "", changed ? "changed" : ""].join(" ");
        return <g key={province.id}>
          <path className={classes} d={d} fill={periodFill(period)} fillRule="evenodd" tabIndex={0}
            aria-label={`${province.zh}：${period ? romeControllerLabel(period.controllers[0], shownYear) : ""}`}
            onMouseEnter={() => setHoveredId(province.id)} onMouseLeave={() => setHoveredId(null)}
            onFocus={() => setHoveredId(province.id)} onBlur={() => setHoveredId(null)}
            onClick={event => { event.stopPropagation(); onSelect(province.id); }} />
          {(period?.status === "contested" || period?.status === "occupied") && <path className="rome-atlas-hatch" d={d} fill="url(#rome-contested)" fillRule="evenodd" />}
          {period?.status === "abandoned" && <path className="rome-atlas-hatch" d={d} fill="url(#rome-lost)" fillRule="evenodd" />}
        </g>;
      })}
      {layers.terrain && <g className="rome-atlas-terrain" aria-hidden="true" pointerEvents="none">
        <image className="map-hillshade" href={romeHillshadeUrl} x="0" y="0" width={width} height={height} preserveAspectRatio="none" />
        {riverPaths.map(river => <path key={river.id} className={`map-river tier-${river.tier}`} d={river.d} />)}
      </g>}
      {flash?.ids.map(id => <path key={`${flash.year}-${id}`} className="cmd-year-flash" d={provincePaths.get(id)} fillRule="evenodd" aria-hidden="true" />)}
      {romeProvinces.map(province => {
        if (!shownLabels.has(province.id)) return null;
        const [x, y] = provinceLabels.get(province.id)!;
        return <text key={province.id} className={"rome-atlas-label" + (province.id === activeId ? " is-active" : "")} x={x} y={y}
          style={{ fontSize: labelSize, strokeWidth: labelSize * 0.26 }}>{zh ? province.zh : province.name}</text>;
      })}
      {layers.places && <g className="map-places rome-atlas-places" aria-hidden="true">
        {places.map(place => {
          const [x, y] = place.point;
          const size = place.icon === "imperial" ? 5 : place.icon === "seat" ? 4 : 2.2;
          return <g key={place.id} className={`map-place ${place.icon}`} transform={`translate(${x} ${y})`}
            onClick={event => { event.stopPropagation(); onSelect(provinceAt([place.lon, place.lat])); }}>
            <title>{(zh ? place.zh : place.en) + (place.role ? ` · ${zh ? place.role.zh : place.role.en}（${place.role.from}–${place.role.to}） · ${place.role.source}` : "")}</title>
            {place.icon === "imperial" ? <><rect x={-size} y={-size} width={size * 2} height={size * 2} /><rect className="inner" x={-size * .45} y={-size * .45} width={size * .9} height={size * .9} /></>
              : place.icon === "seat" ? <rect x={-size} y={-size} width={size * 2} height={size * 2} />
              : place.icon === "pass" ? <path d="M-3 2L0-2.6L3 2" /> : <circle r={size} />}
            {place.role && <text x={size + 3} y="0" dominantBaseline="central"
              style={{ fontSize: placeLabelSize }}>{zh ? place.zh : place.en}</text>}
          </g>;
        })}
      </g>}
    </svg>
    <div className="rome-atlas-legend">
      {legend.map(id => <span key={id}><i style={{ background: data.controllers[id]?.color }} />{romeControllerLabel(id, shownYear, locale)}</span>)}
      <span><i className="hatch" />{zh ? "战事、争夺或被占" : "War, contested or occupied"}</span>
      <span><i className="faint" />{zh ? "常态统治（无逐年记载）" : "Ordinary rule (no specific record)"}</span>
    </div>
    </div>
    <aside className="rome-atlas-card" aria-live="polite">
      {active && activePeriod ? <>
        <h3>{active.zh}<small>{active.name}</small></h3>
        <p className="rome-atlas-controller"><i style={{ background: periodFill(activePeriod) }} />
          {romeControllerLabel(activePeriod.controllers[0], shownYear, locale)} · {romeStatusLabel(activePeriod.status)}</p>
        <p className="rome-atlas-meta">{typeLabels[activePeriod.type] ?? activePeriod.type} · {zh ? "可信度" : "Confidence"} {confidenceLabels[activePeriod.confidence] ?? activePeriod.confidence}
          {activePeriod.controlRange && ` · ${activePeriod.controlRange[0]}–${activePeriod.controlRange[1]}`}</p>
        <p>{table.notes[activePeriod.note]}</p>
        <ul className="rome-atlas-sources">{table.sourceSets[activePeriod.sourceSet].map(ref => <li key={ref}>{sourceLabel(ref, locale)}</li>)}</ul>
        {selectedId === active.id && <details className="rome-atlas-history">
          <summary>{zh ? `${first}–${last} 年归属变化` : "Control history"}</summary>
          <ol>{romeProvinceHistory(active.id).map(span => <li key={span.startYear} className={span.startYear <= shownYear && shownYear <= span.endYear ? "current" : ""}>
            <button type="button" onClick={() => onYearChange(span.startYear)}>{span.startYear === span.endYear ? span.startYear : `${span.startYear}–${span.endYear}`}</button>
            {romeControllerLabel(span.controller, span.startYear, locale)} · {romeStatusLabel(span.status)}
          </li>)}</ol>
        </details>}
      </> : <>
        <h3>{phase ? phase[locale][0] : (zh ? "罗马行省" : "Roman provinces")}</h3>
        {phase && <p>{phase[locale][1]}</p>}
        {compare && controllerChanges.length > 0 && <section className="rome-atlas-changes">
          <h4>{zh ? `与 ${shownYear - 1} 年相比` : `Since ${shownYear - 1}`}</h4>
          <ul>{controllerChanges.map(([id, change]) => {
            const province = romeProvinces.find(item => item.id === id)!;
            const before = change.before!;
            const sameController = before.controllers[0] === change.now.controllers[0];
            const from = sameController ? romeStatusLabel(before.status) : romeControllerLabel(before.controllers[0], shownYear - 1, locale);
            const to = sameController ? romeStatusLabel(change.now.status) : romeControllerLabel(change.now.controllers[0], shownYear, locale);
            return <li key={id}><button type="button" onClick={() => onSelect(id)}>{zh ? province.zh : province.name}</button>{`${from} → ${to}`}</li>;
          })}</ul>
        </section>}
        <p className="rome-atlas-hint">{zh ? "点选行省查看当年归属、依据和可信度。" : "Select a province for its control, sources and confidence."}</p>
      </>}
      <details className="rome-atlas-about">
        <summary>{zh ? "地图说明" : "About this map"}</summary>
        <p>{zh
          ? "行省边界据古代世界地图中心（AWMC）公元 200 年数据绘制（ODbL 许可，源自《巴林顿地图集》），补画了少数缺失的边界。193–284 年各年沿用同一套边界，行省拆分和改名在说明中交代。斜线表示当年有战事、争夺或被敌方攻占；颜色较浅的省份表示当年没有专门记载，按常态统治处理。"
          : "Borders follow the Ancient World Mapping Center's AD 200 data (ODbL, from the Barrington Atlas) with a few missing lines added. The same borders are used for every year 193–284. Hatching marks war, contested control or enemy occupation; lighter provinces have no specific record for the year."}</p>
      </details>
    </aside>
  </div>;
}
