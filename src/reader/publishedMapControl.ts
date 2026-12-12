import data from "../../data/generated/china-map-control-annual.v1.json" with { type: "json" };
import { compiledControlAt, mapYearChanges, type CompiledMapControl, type CompiledPeriod } from "./mapControlAnnual.ts";
import { mapControllerName, sharedFactionLabel } from "./provinces.ts";
import { isNortheastBlock } from "./northeastPeoples.ts";
import { frontierAreaAt } from "./frontierAreas.ts";

const table = data as unknown as CompiledMapControl;
export const mapPlaybackRange = table.years;
export type MapControlStatus = "effective-control" | "contested" | "frontier" | "nominal-control" | "regional-influence";
export type DisplayedControl = {
  blockId: string; startYear: number; endYear: number; controller: string;
  status: MapControlStatus; confidence: "high" | "medium" | "low";
};

export function changesForMapYear(year: number) {
  return mapYearChanges(table, year);
}

export function mapPeriodAt(blockId: string, year: number) {
  return compiledControlAt(table, blockId, year);
}

export function singleMapControl(blockId: string, period: CompiledPeriod | undefined): DisplayedControl | null {
  if (!period?.controlRange || (period.type !== "evidence" && period.type !== "template")) return null;
  const [startYear, endYear] = period.controlRange;
  return { blockId, startYear, endYear, controller: period.controllers[0],
    status: period.status as MapControlStatus, confidence: period.confidence as DisplayedControl["confidence"] };
}

export function mapControlAt(blockId: string, year: number) {
  return singleMapControl(blockId, mapPeriodAt(blockId, year));
}

export function mapControlHistory(blockId: string) {
  const history: DisplayedControl[] = [];
  for (const period of table.blocks[blockId]?.periods ?? []) {
    const control = singleMapControl(blockId, period);
    if (control && history.at(-1)?.startYear !== control.startYear) history.push(control);
  }
  return history;
}

export function mapSharedLabel(period: CompiledPeriod) {
  return sharedFactionLabel({ basis: period.sharedBasis ?? "" });
}

export function mapFactionPaint(period: CompiledPeriod | undefined) {
  if (period?.handoverPlace) return { kind: "handover", controllers: period.handoverFrom ? [period.handoverFrom] : [] } as const;
  if (period?.type === "shared") return { kind: "shared", controllers: period.controllers } as const;
  if (period?.type === "evidence" || period?.type === "template") return { kind: "single", controllers: period.controllers } as const;
  return { kind: period?.type === "changing" ? "changing" : "unverified", controllers: [] as string[] } as const;
}

export function mapFactionLabel(period: CompiledPeriod | undefined, year: number, blockId?: string) {
  if (period?.handoverPlace) {
    const from = period.handoverFrom ? `易手前属${mapControllerName(period.handoverFrom, year)}` : "易手前势力待考";
    return `${period.handoverPlace}年内易手（${from}）` + (period.type === "unresolved" ? " · 全年归属待核实" : "");
  }
  const area = frontierAreaAt(blockId, year, period);
  if (area) return area.label + "活动地域 · 各地辖界待考";
  if (period?.type === "unresolved" && isNortheastBlock(blockId, year)) return "活动地域示意 · 各地辖界待考";
  if (!period || period.type === "unresolved") return "全年归属待核实";
  if (period.type === "changing") return "年内局势有变";
  const names = period.controllers.map(id => mapControllerName(id, year)).join("、");
  if (period.type === "shared") return names + "（" + mapSharedLabel(period) + "）";
  if (period.type === "template") return names + "（据旧图推定）";
  if (period.status === "regional-influence") return names + "势力范围（推定）";
  if (period.status === "nominal-control") return names + "（名义管辖）";
  return names;
}
