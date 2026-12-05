import type { CompiledMapControl, CompiledPeriod } from "./mapControlAnnual.ts";

/**
 * Roman provincial control for 193–284, compiled into the same block × year table shape as the
 * China map (see mapControlAnnual.ts), so playback and year-on-year comparison work the same way.
 * Input: data/rome-control-193-284.v1.json. Output: data/generated/rome-map-control-annual.v1.json.
 */
export type RomeStatus = "effective-control" | "contested" | "nominal-rome" | "occupied" | "client" | "abandoned";
export type RomeConfidence = "high" | "medium" | "low";
export type RomeControlRecord = {
  provinces: string[];
  startYear: number;
  endYear: number;
  controller: string;
  status: RomeStatus;
  confidence: RomeConfidence;
  sources: string[];
  note: string;
};
export type RomeControlData = {
  range: [number, number];
  baseline: { controller: string; status: RomeStatus; confidence: RomeConfidence; sources: string[]; note: string };
  statuses: Record<string, string>;
  controllers: Record<string, { zh: string; en: string; color: string }>;
  sources: Record<string, { zh: string; en: string; kind: string }>;
  records: RomeControlRecord[];
};
export type RomePeriod = CompiledPeriod & { note: number };
export type CompiledRomeControl = Omit<CompiledMapControl, "blocks"> & {
  notes: string[];
  blocks: { [provinceId: string]: { canonicalId: string; dataset: string; periods: RomePeriod[] } };
};

export const romeDatasetId = "rome-provinces-200";

/** Throws on unknown provinces, controllers, statuses or sources, and on two records for one province-year. */
export function validateRomeControl(data: RomeControlData, provinceIds: readonly string[]) {
  const known = new Set(provinceIds);
  const seen = new Map<string, number>();
  const [first, last] = data.range;
  data.records.forEach((record, index) => {
    const where = `record ${index} (${record.provinces.join(",")} ${record.startYear}-${record.endYear})`;
    if (!data.controllers[record.controller]) throw new Error(`${where}: unknown controller ${record.controller}`);
    if (!data.statuses[record.status]) throw new Error(`${where}: unknown status ${record.status}`);
    if (!["high", "medium", "low"].includes(record.confidence)) throw new Error(`${where}: bad confidence`);
    if (record.startYear > record.endYear || record.startYear < first || record.endYear > last) throw new Error(`${where}: years outside ${first}-${last}`);
    if (!record.sources.length) throw new Error(`${where}: no sources`);
    for (const ref of record.sources) {
      const id = ref.split(" · ")[0];
      if (!data.sources[id]) throw new Error(`${where}: unknown source ${id}`);
    }
    for (const province of record.provinces) {
      if (!known.has(province)) throw new Error(`${where}: unknown province ${province}`);
      for (let year = record.startYear; year <= record.endYear; year++) {
        const key = province + "/" + year;
        if (seen.has(key)) throw new Error(`${where}: overlaps record ${seen.get(key)} at ${key}`);
        seen.set(key, index);
      }
    }
  });
}

export function romeRecordAt(data: RomeControlData, provinceId: string, year: number) {
  return data.records.find(record => record.startYear <= year && year <= record.endYear && record.provinces.includes(provinceId));
}

export function compileRomeControl(data: RomeControlData, provinceIds: readonly string[]): CompiledRomeControl {
  validateRomeControl(data, provinceIds);
  const [startYear, endYear] = data.range;
  const sourceSets: string[][] = [];
  const sourceIndexes = new Map<string, number>();
  const notes: string[] = [];
  const noteIndexes = new Map<string, number>();
  const intern = <T>(list: T[], index: Map<string, number>, value: T) => {
    const key = JSON.stringify(value);
    let at = index.get(key);
    if (at === undefined) { at = list.length; list.push(value); index.set(key, at); }
    return at;
  };
  const blocks: CompiledRomeControl["blocks"] = {};
  for (const id of provinceIds) {
    const periods: RomePeriod[] = [];
    for (let year = startYear; year <= endYear; year++) {
      const record = romeRecordAt(data, id, year);
      const row = record ?? data.baseline;
      const period: RomePeriod = {
        startYear: year,
        endYear: year,
        // A dated record backed by sources counts as evidence; the baseline is ordinary provincial rule.
        type: record ? "evidence" : "template",
        controllers: [row.controller],
        status: row.status,
        confidence: row.confidence,
        lowConfidence: row.confidence === "low",
        controlRange: record ? [record.startYear, record.endYear] : undefined,
        sourceSet: intern(sourceSets, sourceIndexes, [...row.sources].sort()),
        note: intern(notes, noteIndexes, row.note),
      };
      if (!record) delete period.controlRange;
      const previous = periods.at(-1);
      const same = previous && JSON.stringify({ ...previous, startYear: 0, endYear: 0 }) === JSON.stringify({ ...period, startYear: 0, endYear: 0 });
      if (same) previous.endYear = year; else periods.push(period);
    }
    blocks[id] = { canonicalId: id, dataset: romeDatasetId, periods };
  }
  return {
    schemaVersion: 1,
    years: [startYear, endYear],
    datasets: [{ id: romeDatasetId, startYear, endYear, blockCount: provinceIds.length }],
    sourceSets,
    notes,
    blocks,
  };
}
