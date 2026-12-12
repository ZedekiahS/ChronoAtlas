import firstBatch from "../../data/china-map-influence-215-219.v1.json" with { type: "json" };
import additions from "../../data/china-map-influence-184-280.v1.json" with { type: "json" };
import type { CompiledPeriod } from "./mapControlAnnual.ts";
import { mapControllerName } from "./provinces.ts";
import { mapFactionLabel, mapFactionPaint } from "./publishedMapControl.ts";

// Index the dated notes once, including separate north/south map fragments and the 280 layer.
const rows = [
  ...firstBatch.records.map(({ featureId, ...row }) => ({ ...row, featureIds: [featureId] })),
  ...additions.records,
];
const byDate = new Map<string, typeof rows[number]>();
for (const row of rows) {
  for (const id of row.featureIds) {
    for (let y = row.startYear; y <= row.endYear; y++) byDate.set(y + "/" + id, row);
  }
}

// A regional estimate is a map annotation. Never give it to the annual control or handover logic.
export function mapInfluenceAt(period: CompiledPeriod | undefined, year: number, blockId: string) {
  if (!period || period.handoverPlace || (period.type !== "unresolved" && period.type !== "changing")) return;
  return byDate.get(year + "/" + blockId);
}

// Pick a light or dark ink by the luma of the faction's #RRGGBB fill.
export function influenceDotColor(base: string) {
  const rgb = Number.parseInt(base.slice(1), 16);
  const luma = .299 * (rgb >> 16) + .587 * ((rgb >> 8) & 255) + .114 * (rgb & 255);
  return luma < 128 ? "#fff0ce" : "#352e28";
}

export function mapDisplayPaint(period: CompiledPeriod | undefined, year: number, blockId: string) {
  const row = mapInfluenceAt(period, year, blockId);
  return row ? { kind: "influence", controllers: row.controllers } as const : mapFactionPaint(period);
}

export function mapDisplayLabel(period: CompiledPeriod | undefined, year: number, blockId: string) {
  const row = mapInfluenceAt(period, year, blockId);
  if (!row) return mapFactionLabel(period, year, blockId);
  const names = row.controllers.map(id => mapControllerName(id, year)).join("、");
  const label = row.basis === "年初势力" ? "年初属" + names : names + row.basis;
  return label + "（推定）" + (period?.type === "changing" ? " · 年内局势有变" : "");
}
