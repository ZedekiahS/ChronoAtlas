import type { ChinaMapLocation } from "./navigation";

// Keep the map URL usable before the narrative and source texts are loaded.
// One year can contain several stops. Dates here are the map frame, e.g.
// Jiameng is dated to the decision in 212, not to the arrival in 211.
export const coreYears = [
  184, 191, 194, 199, 200, 201, 207, 208, 208, 208,
  209, 210, 211, 212, 214, 219, 219, 221, 222, 223,
];
export type JourneyMode = "core" | "208";
export type JourneyCursor = { mode: JourneyMode; index: number };

export function journeyYear({ mode, index }: JourneyCursor) {
  return mode === "208" ? 208 : coreYears[index];
}

export function readJourney(params: URLSearchParams, location: ChinaMapLocation | null): JourneyCursor | null {
  if (!location || location.mapMode) return null;
  const journey = params.get("journey");
  if (journey !== "liu-bei-core" && journey !== "liu-bei") return null;
  const mode = journey === "liu-bei-core" ? "core" : "208";
  const index = Number(params.get("stop") ?? 1) - 1;
  if (!Number.isInteger(index) || index < 0 || index >= (mode === "core" ? coreYears.length : 9)) return null;
  return journeyYear({ mode, index }) === location.year ? { mode, index } : null;
}

export function journeyQuery({ mode, index }: JourneyCursor) {
  if (mode === "208" && !index) return "&journey=liu-bei";
  return "&journey=" + (mode === "core" ? "liu-bei-core" : "liu-bei") + "&stop=" + (index + 1);
}
