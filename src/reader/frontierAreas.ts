import data from "../../data/china-frontier-peoples.v1.json" with { type: "json" };
import type { CompiledPeriod } from "./mapControlAnnual.ts";

type FrontierArea = {
  featureId: string;
  label: string;
  color: string;
  note: string;
  sources: { title: string; url: string; locator: string }[];
  periods?: { startYear: number; endYear: number; note: string }[];
};

export const frontierAreas: FrontierArea[] = data.areas;
const byFeature = new Map(frontierAreas.map(area => [area.featureId, area]));

export function frontierAreaAt(blockId: string | undefined, year: number, period?: Pick<CompiledPeriod, "type">) {
  if (!blockId || period?.type !== "unresolved" || year < data.firstYear || year > data.lastYear) return undefined;
  return byFeature.get(blockId.replace(/^jin-280-317:/, ""));
}

export const plateauFeature = "羌、马儿敢、邓麻、象";
export function frontierAreaFill(area: FrontierArea) {
  if (area.featureId === plateauFeature) return "url(#frontier-plateau)";
  if (area.featureId === "鲜卑") return "url(#frontier-steppe)";
  return area.color;
}
