import placeData from "../../data/map-layers/rome-places.v1.json" with { type: "json" };
import riverData from "../../data/map-layers/rome-rivers.v1.json" with { type: "json" };

type LonLat = [number, number];
export type RomePlaceRole = { from: number; to: number; role: "imperial" | "seat"; zh: string; en: string; source: string };
export type RomePlace = { id: string; zh: string; en: string; lon: number; lat: number; kind: "city" | "pass"; to?: number; roles?: RomePlaceRole[] };
export type RomePlaceAtYear = RomePlace & { icon: "imperial" | "seat" | "city" | "pass"; role?: RomePlaceRole };

export const romePlaces = placeData.places as RomePlace[];
export const romeRivers = riverData.rivers as { id: string; name: string; tier: 1 | 2 | 3; lines: LonLat[][] }[];

/** Places standing in `year`, with a capital or seat icon only in the years it was one. */
export function romePlacesAt(year: number): RomePlaceAtYear[] {
  return romePlaces.filter(place => !place.to || year <= place.to).map(place => {
    const role = place.roles?.find(row => year >= row.from && year <= row.to);
    return { ...place, icon: role?.role ?? place.kind, role };
  });
}

/** Rivers as GeoJSON for d3's geoPath, which clips them to the projection. */
export function romeRiverFeatures() {
  return romeRivers.map(river => ({
    id: river.id, tier: river.tier, name: river.name,
    geometry: { type: "MultiLineString" as const, coordinates: river.lines },
  }));
}
