import type { ChinaMapLocation } from "./navigation";

// Keep the map URL usable before the narrative and source texts are loaded.
// One year can contain several stops. Dates here are the map frame, e.g.
// Jiameng is dated to the decision in 212, not to the arrival in 211.
export const coreYears = [
  184, 191, 194, 199, 200, 201, 207, 208, 208, 208,
  209, 210, 211, 212, 214, 219, 219, 221, 222, 223,
];
export const mainRoutes = ["core", "cao-cao", "sun-quan"] as const;
export type MainRoute = typeof mainRoutes[number];
export type JourneyMode = MainRoute | "208";
export type JourneyCursor = { mode: JourneyMode; index: number };

export const journeys = {
  core: { name: "刘备", slug: "liu-bei-core", years: coreYears },
  "208": { name: "刘备", slug: "liu-bei", years: Array<number>(9).fill(208) },
  "cao-cao": { name: "曹操", slug: "cao-cao", years: [
    189, 190, 192, 194, 196, 197, 198, 199, 200, 204,
    207, 208, 208, 208, 211, 213, 215, 216, 219, 220,
  ] },
  "sun-quan": { name: "孙权", slug: "sun-quan", years: [
    200, 203, 208, 208, 210, 211, 213, 214, 215, 215,
    219, 221, 222, 228, 229, 229, 233, 234, 250, 252,
  ] },
};

// The topic opens a complete biography. From the map, start at the first
// recorded stop in that year, never interpolate a location between stops.
export function journeyEntry(mode: MainRoute, year?: number): JourneyCursor {
  if (mode === "core" && year === 208) return { mode: "208", index: 0 };
  return { mode, index: year == null ? 0 : Math.max(0, journeys[mode].years.indexOf(year)) };
}

export function journeyYear({ mode, index }: JourneyCursor) {
  return journeys[mode].years[index];
}

export function readJourney(params: URLSearchParams, location: ChinaMapLocation | null): JourneyCursor | null {
  if (!location || location.mapMode) return null;
  const journey = params.get("journey");
  const mode = journey === "liu-bei" ? "208" : mainRoutes.find(key => journeys[key].slug === journey);
  if (!mode) return null;
  const index = Number(params.get("stop") ?? 1) - 1;
  if (!Number.isInteger(index) || index < 0 || index >= journeys[mode].years.length) return null;
  return journeyYear({ mode, index }) === location.year ? { mode, index } : null;
}

export function journeyQuery({ mode, index }: JourneyCursor) {
  if (mode === "208" && !index) return "&journey=liu-bei";
  return "&journey=" + journeys[mode].slug + "&stop=" + (index + 1);
}
