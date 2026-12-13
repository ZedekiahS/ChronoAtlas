// Both atlases read compiled periods. A lookup must not import the China compiler or its sources.
import type { CompiledMapControl, CompiledPeriod } from "./mapControlAnnual.ts";

export function compiledControlAt(table: CompiledMapControl, blockId: string, year: number) {
  return table.blocks[blockId]?.periods.find(period => period.startYear <= year && year <= period.endYear);
}

export type MapYearChange = {
  canonicalId: string;
  kind: "handover" | "template" | "inferred" | "basis";
  before?: CompiledPeriod;
  now: CompiledPeriod;
  sourcesChanged: boolean;
  confidenceChanged: boolean;
};

/** Key by this year's visible block id; canonical ids link the two map datasets at 280. */
export function mapYearChanges(table: CompiledMapControl, year: number) {
  const previous = new Map<string, CompiledPeriod>();
  const changes = new Map<string, MapYearChange>();
  for (const [id, block] of Object.entries(table.blocks)) {
    const before = compiledControlAt(table, id, year - 1);
    if (before) previous.set(block.canonicalId, before);
  }
  for (const [id, block] of Object.entries(table.blocks)) {
    const now = compiledControlAt(table, id, year);
    if (!now) continue;
    const before = previous.get(block.canonicalId);
    const sourcesChanged = !!before && before.sourceSet !== now.sourceSet;
    const confidenceChanged = !!before && before.confidence !== now.confidence;
    let kind: MapYearChange["kind"];
    if (now.handoverPlace) kind = "handover";
    else if (before && before.controllers.length && now.controllers.length &&
      (before.controllers.length !== now.controllers.length || before.controllers.some(name => !now.controllers.includes(name)))) {
      kind = before.type === "template" || now.type === "template" ? "template" : "inferred";
    } else if (before && (sourcesChanged || confidenceChanged || before.status !== now.status || before.type !== now.type)) {
      kind = "basis";
    } else continue;
    changes.set(id, { canonicalId: block.canonicalId, kind, before, now, sourcesChanged, confidenceChanged });
  }
  return changes;
}

export function changedBlocks(table: CompiledMapControl, year: number) {
  return [...mapYearChanges(table, year).values()].filter(change => change.kind === "handover").map(change => change.canonicalId);
}

export function basisChangedBlocks(table: CompiledMapControl, year: number) {
  return [...mapYearChanges(table, year).values()].filter(change => change.kind === "basis").map(change => change.canonicalId);
}
