import placeData from "../../data/map-layers/china-places.v1.json" with { type: "json" };
import riverData from "../../data/map-layers/china-rivers.v1.json" with { type: "json" };
import hillshadeMeta from "../assets/terrain/china-hillshade.json" with { type: "json" };

type LonLat = [number, number];
type Project = (lon: number, lat: number) => [number, number];

export type PlaceRole = { from: number; to: number; role: "imperial" | "seat"; polity: string; source: string };
export type MapPlace = {
  id: string; name: string; lon: number; lat: number; kind: "city" | "pass";
  from?: number; names?: { from: number; to: number; name: string }[]; roles?: PlaceRole[];
};
export type PlaceAtYear = { id: string; name: string; lonLat: LonLat; icon: "imperial" | "seat" | "city" | "pass"; role?: PlaceRole };
export type MapRiver = { id: string; name: string; tier: 1 | 2 | 3; lines: LonLat[][] };

export const mapPlaces = placeData.places as MapPlace[];
export const mapRivers = riverData.rivers as MapRiver[];

/** Places standing in `year`, with the name and icon that year: a capital icon only while it is one. */
export function placesAt(year: number): PlaceAtYear[] {
  return mapPlaces.filter(place => !place.from || year >= place.from).map(place => {
    const role = place.roles?.find(row => year >= row.from && year <= row.to);
    const name = place.names?.find(row => year >= row.from && year <= row.to)?.name ?? place.name;
    return { id: place.id, name, lonLat: [place.lon, place.lat], icon: role?.role ?? place.kind, role };
  });
}

export function placeRoleLabel(place: PlaceAtYear) {
  if (!place.role) return place.icon === "pass" ? "关隘" : "城邑";
  return `${place.role.polity}${place.role.role === "imperial" ? "都城" : "治所"}（${place.role.from}–${place.role.to}）`;
}

/** Hand-placed river labels, on a stretch that the reader of this period cares about. */
const riverLabelAt: Record<string, LonLat> = {
  huang: [112.2, 35.0], jiang: [116.6, 29.95], han: [110.3, 32.75], huai: [115.0, 32.55],
  wei: [107.9, 34.48], xiang: [112.6, 27.4], gan: [115.6, 27.4], liao: [122.7, 42.0], xi: [109.0, 23.7],
};

/** A curve through every surveyed point. Up close, straight segments read as a chart line and not as water. */
function flowing(points: [number, number][]) {
  const at = (x: number, y: number) => x.toFixed(3) + "," + y.toFixed(3);
  return points.reduce((d, [x, y], i) => {
    if (!i) return "M" + at(x, y);
    const [a, b] = [points[i - 2] ?? points[i - 1], points[i - 1]];
    const next = points[i + 1] ?? [x, y];
    // Each handle stays shorter than its own segment, so uneven spacing cannot throw the line into a loop.
    const reach = Math.hypot(x - b[0], y - b[1]) / 3;
    const lean = ([p, q]: number[]) => { const size = Math.hypot(p, q); return size ? [p / size * reach, q / size * reach] : [0, 0]; };
    const [out, back] = [lean([x - a[0], y - a[1]]), lean([next[0] - b[0], next[1] - b[1]])];
    return d + "C" + at(b[0] + out[0], b[1] + out[1]) + " " + at(x - back[0], y - back[1]) + " " + at(x, y);
  }, "");
}

export function riverPaths(project: Project) {
  return mapRivers.map(river => ({
    id: river.id, name: river.name, tier: river.tier,
    d: river.lines.map(line => flowing(line.map(([lon, lat]) => project(lon, lat)))).join(""),
    label: riverLabelAt[river.id] ? project(...riverLabelAt[river.id]) : undefined,
  }));
}

export function hillshadeImage(project: Project, href: string) {
  const [west, south, east, north] = hillshadeMeta.bbox;
  const [x0, y0] = project(west, north);
  const [x1, y1] = project(east, south);
  return { href, x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

function inRing(point: LonLat, ring: number[][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > point[1]) !== (yj > point[1]) && point[0] < (xj - xi) * (point[1] - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Which block each place falls in, so the block tooltip can name its towns. */
export function placeBlockIndex(blocks: { id: string; geometry: { coordinates: number[][][] } }[]) {
  const index = new Map<string, string>();
  for (const place of mapPlaces) {
    const block = blocks.find(row => row.geometry.coordinates.some(ring => inRing([place.lon, place.lat], ring)));
    if (block) index.set(place.id, block.id);
  }
  return index;
}

// Reuse the point-in-polygon calculation during annual playback.
type PlaceBlocks = Parameters<typeof placeBlockIndex>[0];
const geometricPlaceBlocks = new WeakMap<PlaceBlocks, Map<string, string>>();

/** City labels open their historical reading block when it differs from the later geometry. */
export function placeReadingBlockIndex(blocks: PlaceBlocks, year: number): ReadonlyMap<string, string> {
  let index = geometricPlaceBlocks.get(blocks);
  if (!index) {
    index = placeBlockIndex(blocks);
    geometricPlaceBlocks.set(blocks, index);
  }
  // 《续汉书·郡国志》冀州魏郡列邺县。仅校正刘备赴邺至官渡阅读包末年，保留原点位。
  if (year >= 200 && year <= 204 && index.get("ye") === "广平郡" && blocks.some(block => block.id === "魏郡")) {
    return new Map(index).set("ye", "魏郡");
  }
  return index;
}

/**
 * Blocks whose fill differs from the previous year shown: these flash once when
 * the year changes, so a handover is noticed without opening the comparison.
 */
export function changedFillKeys(previous: Map<string, string> | null, next: Map<string, string>) {
  if (!previous) return [];
  return [...next].filter(([id, key]) => {
    const before = previous.get(id);
    if (before === undefined || before === key) return false;
    // A change in regional shading alone is not an acquisition. Keep documented site transfers.
    if (key.startsWith("influence:")) return false;
    return !before.startsWith("influence:") || key.startsWith("handover:");
  }).map(([id]) => id);
}
