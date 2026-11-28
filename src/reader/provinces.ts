import timeline from "../../data/china-province-affiliations.v1.json" with { type: "json" };
import reviewed208 from "../../data/china-province-208.v1.json" with { type: "json" };
import factionRegions from "../../data/china-faction-regions-208.v1.json" with { type: "json" };
import changes208 from "../../data/china-map-control-changes.v1.json" with { type: "json" };
import extraEvidence from "../../data/china-map-evidence-208-209.v1.json" with { type: "json" };
import transitions from "../../data/china-faction-transitions.v1.json" with { type: "json" };
import reviewed220 from "../../data/china-faction-220-229.v1.json" with { type: "json" };
import reviewed230 from "../../data/china-faction-from-230.v1.json" with { type: "json" };
import yellowTurbanControl from "../../data/china-faction-yellow-turban-review.v1.json" with { type: "json" };
import threeKingdomsAudit from "../../data/china-control-audit-three.v1.json" with { type: "json" };
import hexiAudit from "../../data/china-control-audit-hexi.v1.json" with { type: "json" };
import hanAudit from "../../data/china-control-audit-han.v1.json" with { type: "json" };
import jinAudit from "../../data/china-control-audit-jin.v1.json" with { type: "json" };
import jiangnanAudit from "../../data/china-control-audit-jiangnan.v1.json" with { type: "json" };
import weiCore from "../../data/china-control-core-wei.v1.json" with { type: "json" };
import southernCore from "../../data/china-control-core-south.v1.json" with { type: "json" };
import lateEast from "../../data/china-control-late-east.v1.json" with { type: "json" };
import lateWest from "../../data/china-control-late-west.v1.json" with { type: "json" };
import lateNorth from "../../data/china-control-late-north.v1.json" with { type: "json" };
import lateSouth from "../../data/china-control-late-south.v1.json" with { type: "json" };

export type MapColorMode = "faction" | "province";
export const UNVERIFIED_PROVINCE_COLOR = "#656967";
type DatedEvidence = {
  featureIds: string[];
  startYear: number;
  endYear: number;
  sourceIds: string[];
};
type PendingAffiliation = DatedEvidence & {
  note: string;
  label?: string;
  laterName?: boolean;
  countyBasisAllowed?: boolean;
  withholdFaction?: boolean;
};
type HistoricalName = DatedEvidence & { name: string; reviewStatus: string; note?: string };
type ProvinceCatalog = {
  sources: { id: string; title: string; url: string; summary: string }[];
  provinces: { id: string; name: string; color: string }[];
  records: (DatedEvidence & { id: string; provinceId: string; reviewStatus: string; note: string })[];
  territorialAffiliations: (DatedEvidence & { provinceId: string; note: string })[];
  provinceHolds: (DatedEvidence & { note: string })[];
  pending: PendingAffiliation[];
  names: HistoricalName[];
};

export const provinceCatalog: ProvinceCatalog = {
  sources: [...timeline.sources, ...reviewed208.sources, ...extraEvidence.sources],
  provinces: [...timeline.provinces, ...reviewed208.provinces],
  records: [...timeline.records, ...reviewed208.records],
  territorialAffiliations: [...reviewed208.territorialAffiliations, ...extraEvidence.territorialAffiliations],
  provinceHolds: extraEvidence.provinceHolds,
  pending: [...timeline.pending, ...reviewed208.pending],
  names: [...timeline.names, ...reviewed208.names],
};

type ControlPeriod = { blockId: string; startYear: number; endYear: number; controller?: string; status?: string };
type AnnualChange = typeof changes208.records[number];
type SharedArea = DatedEvidence & { controllers: string[]; basis: string; note: string };
type YearReview = {
  sources: ProvinceCatalog["sources"]; factions: RegionalRecord[];
  factionHolds: (DatedEvidence & { note: string })[];
  changes: AnnualChange[]; shared: SharedArea[];
  groupedChanges?: (Omit<AnnualChange, "featureId"> & { featureIds: string[] })[];
  localAccounts?: AnnualChange[];
};
const yearReviews: YearReview[] = [
  hanAudit, threeKingdomsAudit, hexiAudit, jinAudit, jiangnanAudit, weiCore, southernCore,
  lateEast, lateWest, lateNorth, lateSouth,
];
const sourcesById = new Map(provinceCatalog.sources.map(source => [source.id, source]));
const factionReviews = [transitions, reviewed220, reviewed230, yellowTurbanControl, ...yearReviews];
export function reviewedFactionPalette(controllers: { id: string; color: string }[]): Map<string, string> {
  const palette = new Map(controllers.map(controller => [controller.id, controller.color]));
  palette.set("刘岱", "#697faa");
  palette.set("孔融", "#679c83");
  palette.set("东汉", "#ae684d");
  palette.set("刘焉", "#848948");
  palette.set("董卓", "#9a657a");
  palette.set("张绣", "#9f7658");
  palette.set("西晋", "#728ca1");
  palette.set("孙吴", "#408870");
  palette.set("曹魏", "#b0653a");
  palette.set("张杨", "#789399");
  palette.set("王匡", "#9e9063");
  palette.set("韩馥", "#577ba0");
  palette.set("袁尚", "#867bad");
  palette.set("袁谭", "#b47f4c");
  palette.set("袁熙", "#577b91");
  palette.set("高干", "#719369");
  palette.set("刘虞", "#9c8b52");
  palette.set("张济", "#9d778e");
  palette.set("王朗", "#83749a");
  palette.set("孙策", "#438374");
  palette.set("段部鲜卑", "#7d905a");
  palette.set("陈敏", "#a48059");
  palette.set("杜弢部", "#a57078");
  palette.set("曹嶷", "#988055");
  palette.set("王机", "#917f9c");
  palette.set("梁硕", "#548b83");
  palette.set("高句丽", "#b68253");
  palette.set("张统部", "#836d94");
  palette.set("仇池杨氏", "#988048");
  palette.set("蒲洪部", "#8968a4");
  palette.set("姚弋仲部", "#96d9cf");
  palette.set("陈川部", "#947590");
  palette.set("鞠彭部", "#8e925a");
  palette.set("李特部", "#af7950");
  return palette;
}
const factionSourcesById = new Map([...provinceCatalog.sources, ...factionRegions.sources, ...factionReviews.flatMap(review => review.sources)].map(source => [source.id, source]));
// Expeditions and raids can be read even when the area's annual control did not change.
export const localAccounts = [...reviewed230.localAccounts, ...yearReviews.flatMap(review => review.localAccounts ?? [])];
export const controlChanges = {
  records: [...changes208.records, ...factionReviews.flatMap(review => review.changes),
    ...yearReviews.flatMap(review => (review.groupedChanges ?? []).flatMap(row => row.featureIds.map(featureId => ({
      featureId, year: row.year, phases: row.phases,
      place: row.place.replace("{地块}", featureId.split(":").at(-1)!),
    }))))],
  sources: [...changes208.sources, ...factionSourcesById.values()],
};
const changesByDate = new Map(controlChanges.records.map(row => [row.year + "/" + row.featureId, row]));
export function controlChangeForFeature(featureId: string, year: number) {
  return changesByDate.get(year + "/" + featureId);
}
export const sharedAreas = yearReviews.flatMap(review => review.shared);
export function sharedFactionLabel(area: Pick<SharedArea, "basis">) {
  return area.basis === "attested" ? "同期分据" : "推定分据";
}

export function sharedFactionForFeature(featureId: string, year: number) {
  const area = sharedAreas.find(row => row.startYear <= year && year <= row.endYear && row.featureIds.includes(featureId));
  if (!area) return undefined;
  return { ...area, sources: area.sourceIds.flatMap(id => factionSourcesById.get(id) ?? []) };
}

// A broad base span must not outlive its ruler or cover a succession year as uninterrupted rule.
// Independently sourced local inferences and dated accounts are applied after these base limits.
const baseTenure: Record<string, [number, number]> = {
  "刘璋": [195, 213], "李傕郭汜": [193, 195], "袁绍": [184, 201],
  "马腾韩遂": [184, 207], "士燮": [184, 225], "孙吴": [195, 279],
  "曹魏": [221, 264], "西晋": [266, 316],
};
export function unsupportedTemplateReason(record?: { blockId?: string; controller?: string; status?: string; sources?: readonly string[] } | null, year?: number) {
  if (!record) return undefined;
  if (record.blockId?.startsWith("jin-280-317:") && record.sources?.includes("Derived from QGIS 262CE commandery timeline")) {
    return "当地守方还缺少能落实到本地的记载。";
  }
  const tenure = baseTenure[record.controller ?? ""];
  if (year !== undefined && tenure && (year < tenure[0] || year > tenure[1])) {
    return "这一年跨越任职、政权更替或部众分合的时间界限，当地守方及交接时间仍待核实。";
  }
  if (["西晋诸王", "西晋残余", "地方势力"].includes(record.controller ?? "")) {
    return "这一时期各地的守方不同。现有记载尚不足以确定本地全年由谁控制。";
  }
  if (["蛮族", "西域", "鲜卑"].includes(record.controller ?? "")) return "史料中的地域或族群称呼不能确定这一整块地区的守方。";
  if (record.status === "contested") return "当地有势力争夺。各方所据城邑和控制时段仍待核实。";
  return undefined;
}
type RegionalEvidence = {
  controller: string;
  status: "regional-influence" | "nominal-control";
  note: string;
  sources: ProvinceCatalog["sources"];
};
type RegionalRecord = Omit<DatedEvidence, "sourceIds"> & {
  controller: string; note: string; status?: string; citations: { sourceId: string; locator: string }[];
};
const factionHolds: (DatedEvidence & { note: string })[] = [...extraEvidence.factionHolds, ...factionReviews.flatMap(review => review.factionHolds)];
export function factionHoldForFeature(blockId: string, year: number) {
  const row = factionHolds.find(row => row.startYear <= year && year <= row.endYear && row.featureIds.includes(blockId));
  if (!row) return undefined;
  return { note: row.note, sources: row.sourceIds.flatMap(id => factionSourcesById.get(id) ?? []) };
}
const nanjunGap: ControlPeriod = { blockId: "南郡", startYear: 208, endYear: 209 };
const regionalRecords: RegionalRecord[] = [
  ...factionRegions.records.map(row => ({ ...row, startYear: factionRegions.year, endYear: factionRegions.year })),
  ...extraEvidence.factions,
  ...factionReviews.flatMap(review => review.factions),
];
const regionalEvidence = new Map<number, Map<string, RegionalEvidence | null>>();
for (const row of regionalRecords) {
  const sources = row.citations.flatMap(citation => {
    const source = factionSourcesById.get(citation.sourceId);
    return source ? [{ ...source, summary: citation.locator }] : [];
  });
  if (!sources.length || sources.length !== row.citations.length) continue;
  const evidence: RegionalEvidence = {
    controller: row.controller, status: row.status === "nominal-control" ? "nominal-control" : "regional-influence",
    note: row.note, sources,
  };
  for (let year = row.startYear; year <= row.endYear; year++) {
    const byBlock = regionalEvidence.get(year) ?? new Map<string, RegionalEvidence | null>();
    regionalEvidence.set(year, byBlock);
    for (const blockId of row.featureIds) {
      const changedHands = (blockId === nanjunGap.blockId && year >= nanjunGap.startYear && year <= nanjunGap.endYear)
        || controlChangeForFeature(blockId, year) || sharedFactionForFeature(blockId, year);
      byBlock.set(blockId, changedHands || byBlock.has(blockId) || factionHoldForFeature(blockId, year) ? null : evidence);
    }
  }
}

export function factionEvidenceForFeature(featureId: string, year: number) {
  return regionalEvidence.get(year)?.get(featureId) ?? undefined;
}

// The 208–209 release confirms events in Jiangling, but no whole-year control of Nanjun.
const controlGaps: ControlPeriod[] = [nanjunGap];
for (const hold of [...factionHolds, ...sharedAreas]) {
  for (const blockId of hold.featureIds) controlGaps.push({ blockId, startYear: hold.startYear, endYear: hold.endYear });
}
for (const { featureId, year } of controlChanges.records) {
  controlGaps.push({ blockId: featureId, startYear: year, endYear: year });
}
for (const row of provinceCatalog.pending) {
  if (row.withholdFaction && row.sourceIds.length && row.sourceIds.every(id => sourcesById.has(id))) {
    for (const blockId of row.featureIds) {
      controlGaps.push({ blockId, startYear: row.startYear, endYear: row.endYear });
    }
  }
}
for (const [year, byBlock] of regionalEvidence) {
  for (const blockId of byBlock.keys()) controlGaps.push({ blockId, startYear: year, endYear: year });
}
const gapsByBlock = new Map<string, ControlPeriod[]>();
for (const gap of controlGaps) {
  const existing = gapsByBlock.get(gap.blockId);
  if (existing) existing.push(gap);
  else gapsByBlock.set(gap.blockId, [gap]);
}

// Keep supported portions of a control period, including in the sidebar chronology.
export function reviewedFactionTimeline<T extends ControlPeriod>(records: T[], mapBlockIds?: Iterable<string>, inherited = false) {
  const keptPeriods = records.flatMap(record => {
    if (!inherited && unsupportedTemplateReason(record)) return [];
    const tenure = inherited ? undefined : baseTenure[record.controller ?? ""];
    const startYear = Math.max(record.startYear, tenure?.[0] ?? record.startYear);
    const endYear = Math.min(record.endYear, tenure?.[1] ?? record.endYear);
    if (startYear > endYear) return [];
    let parts = [startYear === record.startYear && endYear === record.endYear ? record : { ...record, startYear, endYear }];
    for (const gap of gapsByBlock.get(record.blockId) ?? []) {
      if (gap.endYear < startYear || gap.startYear > endYear) continue;
      parts = parts.flatMap(part => {
        if (gap.endYear < part.startYear || gap.startYear > part.endYear) return [part];
        const kept: T[] = [];
        if (part.startYear < gap.startYear) kept.push({ ...part, endYear: gap.startYear - 1 });
        if (part.endYear > gap.endYear) kept.push({ ...part, startYear: gap.endYear + 1 });
        return kept;
      });
    }
    return parts;
  });
  const mapBlocks = mapBlockIds ? new Set(mapBlockIds) : undefined;
  type RegionalPeriod = ControlPeriod & Pick<RegionalEvidence, "controller" | "status"> & { confidence: "medium"; sources: string[] };
  const regionalPeriods: RegionalPeriod[] = [];
  const lastPeriod = new Map<string, { evidence: RegionalEvidence; period: RegionalPeriod }>();
  for (const [year, byBlock] of [...regionalEvidence].sort(([a], [b]) => a - b)) {
    const blocksInPeriod = mapBlocks ?? new Set(records
      .filter(record => record.startYear <= year && year <= record.endYear)
      .map(record => record.blockId));
    for (const [blockId, evidence] of byBlock) {
      if (!evidence || !blocksInPeriod.has(blockId)) continue;
      const last = lastPeriod.get(blockId);
      if (last?.evidence === evidence && last.period.endYear === year - 1) {
        last.period.endYear = year;
        continue;
      }
      const period: RegionalPeriod = {
        blockId, startYear: year, endYear: year, controller: evidence.controller,
        status: evidence.status, confidence: "medium", sources: evidence.sources.map(source => source.title),
      };
      regionalPeriods.push(period);
      lastPeriod.set(blockId, { evidence, period });
    }
  }
  return [...keptPeriods, ...regionalPeriods];
}

type MapControlBlock = { id: string; controlBlockId?: string | null };

export function factionEvidenceIdForMapBlock(block: MapControlBlock, year: number) {
  const parent = block.controlBlockId;
  if (!parent || parent === block.id) return block.id;
  const ownReview = gapsByBlock.get(block.id)?.some(gap => gap.startYear <= year && year <= gap.endYear);
  return ownReview ? block.id : parent;
}

export function reviewedMapFactionTimeline<T extends ControlPeriod>(records: T[], blocks: MapControlBlock[]) {
  const fragments = blocks.filter(block => block.controlBlockId && block.controlBlockId !== block.id);
  const fragmentIds = new Set(fragments.map(block => block.id));
  const primary = reviewedFactionTimeline(
    records.filter(record => !fragmentIds.has(record.blockId)),
    blocks.map(block => block.controlBlockId ?? block.id),
  );
  if (!fragments.length) return primary;
  // Fragments inherit the parent's reviewed periods. Their own dated evidence overrides only its years.
  const inherited = fragments.flatMap(fragment => primary
    .filter(period => period.blockId === fragment.controlBlockId)
    .map(period => ({ ...period, blockId: fragment.id })));
  return [...primary, ...reviewedFactionTimeline(inherited, fragmentIds, true)];
}

export function provinceForFeature(featureId: string, year: number, data = provinceCatalog) {
  const active = (r: DatedEvidence) =>
    r.featureIds.includes(featureId) && r.startYear <= year && r.endYear >= year;
  const pendingRows = data.pending.filter(active);
  const pending = pendingRows[0];
  const records = data.records.filter(active);
  const record = records.length === 1 ? records[0] : undefined;
  const province = record && data.provinces.find(p => p.id === record.provinceId);
  const sourceIds = pending?.sourceIds ?? record?.sourceIds ?? [];
  const cited = (ids: string[]) => ids.length > 0 && ids.every(id => data.sources.some(s => s.id === id));
  const hold = data.provinceHolds.find(active);
  const verified = !hold && !pending && record?.reviewStatus === "verified" && province && cited(sourceIds);
  const names = data.names.filter(active);
  const name = names.length === 1 && names[0].reviewStatus === "verified" && cited(names[0].sourceIds)
    ? names[0] : undefined;
  const supportedPending = pending && cited(pending.sourceIds) ? pending : undefined;
  // A later commandery can locate earlier counties even when its own title did not yet exist.
  const areas = data.territorialAffiliations.filter(active);
  const knownNameIssue = supportedPending?.laterName || supportedPending?.countyBasisAllowed;
  const area = !hold && !records.length && (!pendingRows.length || (pendingRows.length === 1 && knownNameIssue)) &&
    areas.length === 1 && cited(areas[0].sourceIds) ? areas[0] : undefined;
  const areaProvince = area && data.provinces.find(p => p.id === area.provinceId);
  const mappedProvince = verified ? province : areaProvince;
  const placeSources = data.sources.filter(s => supportedPending?.sourceIds.includes(s.id) || name?.sourceIds.includes(s.id));
  const sources = data.sources.filter(s => sourceIds.includes(s.id) || name?.sourceIds.includes(s.id) || area?.sourceIds.includes(s.id) || hold?.sourceIds.includes(s.id));
  let note = "这个地块在本年的州属尚未核实。";
  if (hold && cited(hold.sourceIds)) note = hold.note;
  else if (area && areaProvince) note = area.note;
  else if (pending && (supportedPending || pending.sourceIds.length === 0)) note = pending.note;
  else if (verified) note = record.note;
  else if (records.length > 1) note = "本年的州属记载有分歧。";
  const label = mappedProvince?.name ?? (hold ? "州属待核实" : supportedPending?.label) ?? "州属待核实";
  return {
    verified: Boolean(verified),
    inferred: Boolean(areaProvince),
    provinceId: mappedProvince?.id ?? "",
    label,
    mapLabel: areaProvince ? `${label}（据旧县推定）` : label,
    color: mappedProvince?.color ?? UNVERIFIED_PROVINCE_COLOR,
    displayName: name?.name ?? (supportedPending?.laterName ? `后来的${featureId}` : undefined),
    laterNameOnly: !name && supportedPending?.laterName === true,
    nameNote: name?.note,
    placeNote: supportedPending?.note ?? name?.note,
    placeSources,
    nameSources: name ? sources.filter(s => name.sourceIds.includes(s.id)) : [],
    withholdFaction: Boolean(factionHoldForFeature(featureId, year)) || (supportedPending?.withholdFaction === true && !factionEvidenceForFeature(featureId, year)),
    note,
    sources,
  };
}

export function mapControllerName(controller: string, year: number) {
  if (controller === "孙吴" && year >= 201 && year < 229) return "孙权";
  if (controller === "孙吴" && year < 201) return "孙氏";
  if (controller === "蜀汉" && year < 221) return "刘备";
  if (controller === "汉赵" && year < 319) return "汉（刘氏）";
  if (controller === "成汉" && year <= 317) return year < 306 ? "李雄（成都王）" : "成（李雄）";
  return controller;
}

export function chinaYearContext(year: number) {
  if (year < 220) return "东汉";
  if (year === 220) return "汉魏禅代";
  if (year < 263) return year < 229 ? "魏、蜀与孙权" : "魏、蜀、吴";
  if (year === 263) return "魏灭蜀";
  if (year === 264) return "魏、吴";
  if (year === 265) return "魏晋禅代";
  if (year < 280) return "晋、吴";
  if (year === 280) return "晋灭吴";
  if (year < 304) return "西晋";
  if (year < 316) return "西晋末年";
  return year === 316 ? "长安陷落" : "司马睿在建康称晋王";
}
