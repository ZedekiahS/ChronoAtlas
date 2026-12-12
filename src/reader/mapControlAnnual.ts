import {
  controlChanges, controlChangeForFeature, factionEvidenceForFeature, factionEvidenceIdForMapBlock, factionHoldForFeature,
  reviewedMapFactionTimeline, sharedFactionForFeature,
} from "./provinces.ts";

/**
 * One annual map state per block. This is the single place where the base map, the reviewed
 * overlays, shared areas and in-year changes are combined; the map, the audit and the compiled
 * table in data/generated/ all read it.
 */
export type AnnualControlType = "evidence" | "shared" | "changing" | "template" | "unresolved";
export const annualControlTypeLabels: Record<AnnualControlType, string> = {
  evidence: "逐地有据", shared: "同期分据", changing: "年内有变", template: "沿用底图", unresolved: "待考",
};
export type AnnualControl = {
  type: AnnualControlType;
  controllers: string[];
  status: string;
  /** Confidence of the underlying base or reviewed record, as shown on the detail page. */
  confidence: string;
  lowConfidence: boolean;
  /** Feature id under which notes, sources and changes for this block-year are filed. */
  evidenceFeatureId: string;
  sourceRefs: string[];
  handoverPlace?: string;
  /** Faction at the named place immediately before its documented transfer, not a whole-year controller. */
  handoverFrom?: string;
  /** Span of the underlying control record; consecutive display states may split that span. */
  controlRange?: [number, number];
  sharedBasis?: string;
};
type Block = { id: string; controlBlockId?: string | null; canonicalBlockId?: string | null };
type ControlRecord = { blockId: string; startYear: number; endYear: number; controller: string; status?: string; confidence?: string; sources?: string[] };

export function annualControlResolver(records: ControlRecord[], blocks: Block[]) {
  type R = ControlRecord;
  const reviewed = reviewedMapFactionTimeline(records, blocks) as R[];
  const byBlock = new Map<string, R[]>();
  for (const row of reviewed) byBlock.set(row.blockId, [...(byBlock.get(row.blockId) ?? []), row]);
  return function annualControl(block: Block, year: number): AnnualControl & { record?: R } {
    const evidenceFeatureId = factionEvidenceIdForMapBlock(block, year);
    const rows = (byBlock.get(block.id) ?? []).filter(row => row.startYear <= year && year <= row.endYear);
    const single = rows[0];
    const shared = sharedFactionForFeature(evidenceFeatureId, year);
    const change = controlChangeForFeature(evidenceFeatureId, year);
    if (rows.length + Number(!!shared) + Number(!!change) > 1) throw new Error("Conflicting display: " + year + "/" + block.id);
    const evidence = factionEvidenceForFeature(evidenceFeatureId, year);
    const site = controlChanges.siteHandovers.find(row => row.featureId === block.id && row.year === year);
    const handoverPlace = site?.handoverPlace ?? (evidenceFeatureId === block.id ? change?.handoverPlace : undefined);
    const handoverFrom = site ? site.handoverFrom : evidenceFeatureId === block.id ? change?.handoverFrom : undefined;
    const type: AnnualControlType = shared ? "shared" : change ? "changing"
      : single && evidence ? "evidence" : single ? "template" : "unresolved";
    const refs = shared?.sourceIds ?? change?.phases.flatMap(phase => phase.sourceIds)
      ?? evidence?.sources.map(source => source.id + " · " + source.summary)
      ?? factionHoldForFeature(evidenceFeatureId, year)?.sources.map(source => source.id) ?? single?.sources ?? [];
    return {
      type,
      controllers: shared?.controllers ?? (single ? [single.controller] : []),
      status: single?.status ?? "",
      confidence: single?.confidence ?? "",
      lowConfidence: type === "template" && single?.confidence === "low",
      controlRange: single ? [single.startYear, single.endYear] : shared ? [shared.startYear, shared.endYear] : undefined,
      sharedBasis: shared?.basis,
      evidenceFeatureId,
      sourceRefs: [...new Set([...refs, ...(site?.citations.map(ref => ref.sourceId + " · " + ref.locator) ?? [])])].sort(),
      ...(handoverPlace ? { handoverPlace } : {}),
      ...(handoverPlace && handoverFrom ? { handoverFrom } : {}),
      record: single,
    };
  };
}

export type CompiledPeriod = Omit<AnnualControl, "evidenceFeatureId" | "sourceRefs"> & {
  startYear: number; endYear: number; evidenceFeatureId?: string; sourceSet: number;
};
export type CompiledMapControl = {
  schemaVersion: 1;
  years: [number, number];
  datasets: { id: string; startYear: number; endYear: number; blockCount: number }[];
  sourceSets: string[][];
  blocks: { [blockId: string]: { canonicalId: string; dataset: string; periods: CompiledPeriod[] } };
};

/** Run-length encodes the annual states so identical consecutive years share one period. */
export function compileMapControl(datasets: { id: string; startYear: number; endYear: number; blocks: Block[]; records: ControlRecord[] }[]): CompiledMapControl {
  const blocks: CompiledMapControl["blocks"] = {};
  const sourceSets: string[][] = [];
  const sourceIndexes = new Map<string, number>();
  for (const dataset of datasets) {
    const resolve = annualControlResolver(dataset.records, dataset.blocks);
    for (const block of dataset.blocks) {
      const periods: CompiledPeriod[] = [];
      for (let year = dataset.startYear; year <= dataset.endYear; year++) {
        const { record: _record, evidenceFeatureId, sourceRefs, ...state } = resolve(block, year);
        const sourceKey = JSON.stringify(sourceRefs);
        let sourceSet = sourceIndexes.get(sourceKey);
        if (sourceSet === undefined) {
          sourceSet = sourceSets.length;
          sourceSets.push(sourceRefs);
          sourceIndexes.set(sourceKey, sourceSet);
        }
        const period: CompiledPeriod = { startYear: year, endYear: year, sourceSet, ...state };
        if (evidenceFeatureId !== block.id) period.evidenceFeatureId = evidenceFeatureId;
        const last = periods.at(-1);
        const same = last && last.endYear === year - 1 && JSON.stringify({ ...last, startYear: 0, endYear: 0 }) === JSON.stringify({ ...period, startYear: 0, endYear: 0 });
        if (same) last.endYear = year; else periods.push(period);
      }
      blocks[block.id] = { canonicalId: block.canonicalBlockId ?? block.id.replace(/^jin-280-317:/, ""), dataset: dataset.id, periods };
    }
  }
  return {
    schemaVersion: 1,
    sourceSets,
    years: [Math.min(...datasets.map(d => d.startYear)), Math.max(...datasets.map(d => d.endYear))],
    datasets: datasets.map(d => ({ id: d.id, startYear: d.startYear, endYear: d.endYear, blockCount: d.blocks.length })),
    blocks,
  };
}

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
