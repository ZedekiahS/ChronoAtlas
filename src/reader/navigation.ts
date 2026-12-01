import { northeastPeopleId } from "./northeastPeoples.ts";

export const RELEASE_ID = "red-cliffs-208-209.v3";
export const DEFAULT_MAP_VIEW = "0 0 100 80";
export type Panel = { kind: "place" | "event" | "person" | "faction"; id: string } | { kind: "source"; id: string; locator?: string };
export type ChinaMapMode = "political" | "terrain" | "three-d" | "commandery";
export type ChinaMapLocation = { year: number; block: string | null; view: string; faction: string; trail: Panel[]; colorMode?: "faction" | "province"; province?: string; mapMode?: ChinaMapMode; peopleId?: string };
export type ChinaPlaceLocation = { year: number; block: string | null; fromMap: ChinaMapLocation | null };
export function parseTrail(value: string | null): Panel[] {
  try {
    const parsed: unknown = JSON.parse(value ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(p => p && ["place", "event", "person", "source", "faction"].includes(p.kind) && typeof p.id === "string" && p.id.length < 100).slice(-12) : [];
  } catch { return []; }
}
export function normalizeMapView(value: string | null): string {
  const numbers = (value ?? "").trim().split(/[ ,]+/).map(Number);
  if (numbers.length !== 4 || !numbers.every(Number.isFinite) || numbers[2] < 8 || numbers[2] > 160 || numbers[3] < 6 || numbers[3] > 128 || Math.abs(numbers[0]) > 160 || Math.abs(numbers[1]) > 128) return DEFAULT_MAP_VIEW;
  return numbers.map(n => Number(n.toFixed(3))).join(" ");
}
export function readChinaMapLocation(search: string): ChinaMapLocation | null {
  const params = new URLSearchParams(search);
  const legacy = params.get("reading") === "red-cliffs-208-209.v1";
  if (params.get("page") !== "china" && !legacy) return null;
  const requestedYear = Number(params.get("year"));
  const year = Number.isInteger(requestedYear) && requestedYear >= 184 && requestedYear <= 317 ? requestedYear : 220;
  const mapMode = params.get("mapMode");
  const block = legacy ? "南郡" : params.get("block")?.slice(0, 100) || null;
  const peopleId = northeastPeopleId(block, year, params.get("people"));
  return {
    year, block, ...(peopleId ? { peopleId } : {}),
    // Withdrawn page used a different projection; never reuse its viewport.
    view: legacy ? DEFAULT_MAP_VIEW : normalizeMapView(params.get("mapView")),
    faction: legacy ? "" : (params.get("faction") ?? "").slice(0, 100),
    colorMode: params.get("colorBy") === "province" ? "province" : "faction",
    province: (params.get("province") ?? "").slice(0, 100),
    ...(mapMode === "terrain" || mapMode === "three-d" || mapMode === "commandery" ? { mapMode } : {}),
    trail: parseTrail(params.get(legacy ? "trail" : "read")),
  };
}
export function needsMapHistoryEntry(previous: ChinaMapLocation | null, next: ChinaMapLocation, visitingReadingStop: boolean): boolean {
  if (!previous) return false;
  return previous.block !== next.block
    || (previous.colorMode ?? "faction") !== (next.colorMode ?? "faction")
    || (previous.year === next.year ? previous.peopleId !== next.peopleId : visitingReadingStop)
    || JSON.stringify(previous.trail) !== JSON.stringify(next.trail);
}
export function chinaMapUrl(state: ChinaMapLocation): string {
  const params = new URLSearchParams({ page: "china", year: String(state.year) });
  if (state.block) params.set("block", state.block);
  const peopleId = northeastPeopleId(state.block, state.year, state.peopleId);
  if (peopleId) params.set("people", peopleId);
  params.set("mapView", normalizeMapView(state.view));
  if (state.faction) params.set("faction", state.faction);
  if (state.colorMode === "province") params.set("colorBy", "province");
  if (state.province) params.set("province", state.province);
  if (state.mapMode && state.mapMode !== "political") params.set("mapMode", state.mapMode);
  if (state.trail.length) params.set("read", JSON.stringify(state.trail));
  return `?${params}`;
}
export function readChinaPlaceLocation(search: string): ChinaPlaceLocation | null {
  const params = new URLSearchParams(search);
  if (params.get("page") !== "place-detail") return null;
  const fromMap = readChinaMapLocation(params.get("fromMap") ?? "");
  const value = params.get("year");
  const year = value ? Number(value) : NaN;
  return {
    year: Number.isSafeInteger(year) ? year : fromMap?.year ?? 220,
    block: params.get("block")?.slice(0, 100) || null,
    fromMap,
  };
}
export function chinaPlaceUrl(state: ChinaPlaceLocation): string {
  const params = new URLSearchParams({ page: "place-detail", year: String(state.year) });
  if (state.block) params.set("block", state.block);
  if (state.fromMap) params.set("fromMap", chinaMapUrl(state.fromMap));
  return `?${params}`;
}
export function changeReading(trail: Panel[], panel: Panel): Panel[] { return [...trail, panel].slice(-12); }
export type ReaderMapLink = { featureId: string; year: number; releaseId: string; placeId: string; placeName?: string; openingEventId?: string };
/** The published reading for a map block in a year, from /api/reader/map-links. */
export function readerLinkForBlock(links: readonly ReaderMapLink[] | null, block: string | null, year: number): ReaderMapLink | null {
  if (!links || !block) return null;
  return links.find(link => link.featureId === block && link.year === year) ?? null;
}
export function findMapPlaceMatches(
  query: string, year: number, blocks: readonly { block: { id: string; name: string }; displayName: string }[],
  links: readonly ReaderMapLink[] | null,
) {
  const search = query.trim();
  if (!search) return [];
  const readings = new Map(links?.filter(link => link.year === year).map(link => [link.featureId, link]));
  const matches = [];
  for (const { block, displayName } of blocks) {
    const link = readings.get(block.id);
    const name = link?.placeName;
    const matchesPlace = name?.includes(search) ?? false;
    if (matchesPlace || displayName.includes(search) || block.name.includes(search)) {
      const label = matchesPlace && name !== displayName ? `${name} · ${displayName}` : displayName;
      matches.push({ blockId: block.id, label, link, matchesPlace });
    }
  }
  return matches.sort((a, b) => Number(b.matchesPlace) - Number(a.matchesPlace)).slice(0, 12);
}
export function readingTrailForBlock(links: readonly ReaderMapLink[] | null, origin: Pick<ChinaMapLocation, "block" | "year" | "trail"> | null, block: string | null, year: number): Panel[] {
  if (!origin?.trail.length || origin.block !== block) return [];
  if (origin.year === year) return origin.trail;
  const from = readerLinkForBlock(links, block, origin.year);
  const to = readerLinkForBlock(links, block, year);
  return from && to && from.releaseId === to.releaseId && from.placeId === to.placeId ? origin.trail : [];
}
export function publishedPlaceForBlock(release: { scope: { years: number[] }; map: { featureLinks: { featureId: string; placeId: string; years?: number[] }[] } } | null, block: string | null, year: number): string | null {
  if (!release?.scope.years.includes(year)) return null;
  return release.map.featureLinks.find(link => link.featureId === block && (!link.years || link.years.includes(year)))?.placeId ?? null;
}
