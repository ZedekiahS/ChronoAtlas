import data from "../../data/china-map-influence-215-219.v1.json" with { type: "json" };
import type { CompiledPeriod } from "./mapControlAnnual.ts";
import { mapControllerName } from "./provinces.ts";
import { mapFactionLabel, mapFactionPaint } from "./publishedMapControl.ts";

const byBlock = new Map(data.records.map(row => [row.featureId, row]));

// A regional estimate is a map annotation. Never give it to the annual control or handover logic.
export function mapInfluenceAt(period: CompiledPeriod | undefined, year: number, blockId: string) {
  if (!period || period.handoverPlace || (period.type !== "unresolved" && period.type !== "changing")) return;
  const row = byBlock.get(blockId);
  return row && row.startYear <= year && year <= row.endYear ? row : undefined;
}

export function mapDisplayPaint(period: CompiledPeriod | undefined, year: number, blockId: string) {
  const row = mapInfluenceAt(period, year, blockId);
  return row ? { kind: "influence", controllers: row.controllers } as const : mapFactionPaint(period);
}

export function mapDisplayLabel(period: CompiledPeriod | undefined, year: number, blockId: string) {
  const row = mapInfluenceAt(period, year, blockId);
  if (!row) return mapFactionLabel(period, year, blockId);
  const names = row.controllers.map(id => mapControllerName(id, year)).join("、");
  return names + row.basis + "（推定）" + (period?.type === "changing" ? " · 年内局势有变" : "");
}
