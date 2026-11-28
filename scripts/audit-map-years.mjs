import fs from 'node:fs';
import {
  controlChanges, controlChangeForFeature, factionEvidenceForFeature, factionEvidenceIdForMapBlock,
  factionHoldForFeature, localAccounts, mapControllerName, provinceForFeature, reviewedMapFactionTimeline,
  sharedFactionForFeature, sharedFactionLabel, unsupportedTemplateReason,
} from '../src/reader/provinces.ts';
import { yellowTurbanActivities, yellowTurbanPeriodActivities } from '../src/reader/yellowTurbans.ts';

// The SQL runtime can differ from the checked-in map. --api audits the same two datasets as the reader.
const detail = process.argv.includes('--details');
const live = process.argv.includes('--api');
const json = name => JSON.parse(fs.readFileSync(new URL('../data/' + name + '.json', import.meta.url), 'utf8'));
const types = ['逐地有据', '同期分据', '年内有变', '沿用底图', '待考'];
const sourceLabel = source => source.title + ' ' + source.url;
const sourceLabels = new Map(controlChanges.sources.map(source => [source.id, sourceLabel(source)]));
const csv = row => console.log(row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(','));
csv(detail
  ? ['年份', '地块ID', '地块名', '年度状态', '势力', '依据性质', '依据或待考原因', '出处', '当年另见']
  : ['年份', '地块数', ...types, '与上年显示不同', '沿用底图且置信度低']);

let previous = new Map();
for (const [period, first, last] of [['190-280',184,279], ['280-317',280,317]]) {
  let blocks, timeline;
  if (live) {
    const response = await fetch('http://127.0.0.1:5173/api/frontend-china-control?year=' + period.slice(0, 3));
    if (!response.ok) throw new Error('Map request failed: ' + response.status);
    const data = await response.json();
    blocks = data.adminBlocks.blocks;
    timeline = data.controlTimeline;
  } else {
    blocks = json('china-admin-blocks-' + period).blocks;
    if (first === 184) blocks = blocks.concat(json('china-commandery-supplemental-blocks').blocks);
    timeline = json('china-block-control-timeline-' + period);
  }
  if (!blocks.length || !timeline.records.length) throw new Error('Empty map: ' + period);
  const reviewed = reviewedMapFactionTimeline(timeline.records, blocks);
  for (let year = first; year <= last; year++) {
    const counts = new Map(types.map(type => [type, 0]));
    const current = new Map();
    let changed = 0, low = 0;
    for (const block of blocks) {
      const id = factionEvidenceIdForMapBlock(block, year);
      const match = row => row.startYear <= year && year <= row.endYear;
      const rows = reviewed.filter(row => row.blockId === block.id && match(row));
      const single = rows[0], shared = sharedFactionForFeature(id, year), change = controlChangeForFeature(id, year);
      if (rows.length + Number(!!shared) + Number(!!change) > 1) throw new Error('Conflicting display: ' + year + '/' + block.id);
      const evidence = factionEvidenceForFeature(id, year), hold = factionHoldForFeature(id, year);
      const type = shared ? '同期分据' : change ? '年内有变' : evidence && single ? '逐地有据' : single ? '沿用底图' : '待考';
      counts.set(type, counts.get(type) + 1);
      if (type === '沿用底图' && single.confidence === 'low') low++;
      const controllers = (shared?.controllers ?? (single ? [single.controller] : [])).map(name => mapControllerName(name, year)).join('、');
      const key = block.canonicalBlockId ?? block.id.replace(/^jin-280-317:/, '');
      const signature = [type, controllers, single?.status ?? ''].join('/');
      if (previous.has(key) && signature !== previous.get(key)) changed++;
      current.set(key, signature);
      if (detail) {
        const base = timeline.records.find(row => row.blockId === (block.controlBlockId ?? block.id) && match(row));
        const note = shared?.note ?? change?.phases.map(phase => phase.when + ' ' + phase.summary).join(' / ')
          ?? evidence?.note ?? hold?.note ?? unsupportedTemplateReason(base, year) ?? (single ? '原底图年度记录' : '当地全年归属待核实');
        const sources = shared?.sources.map(sourceLabel) ?? (change && change.phases.flatMap(p => p.sourceIds.map(id => sourceLabels.get(id) ?? id)))
          ?? evidence?.sources.map(sourceLabel) ?? hold?.sources.map(sourceLabel) ?? single?.sources ?? [];
        const basis = type === '沿用底图' ? '旧图推定' : single?.status === 'nominal-control' ? '名义管辖'
          : evidence && single ? '势力范围推定' : shared ? sharedFactionLabel(shared) : type;
        const local = localAccounts.filter(row => row.featureId === id && row.year === year)
          .flatMap(row => row.phases.map(phase => phase.when + ' ' + phase.summary));
        for (const activity of yellowTurbanActivities(year, block.id)) local.push(activity.group.label + ' · ' + activity.place + ' · ' + activity.kind);
        for (const activity of yellowTurbanPeriodActivities(year, block.id)) local.push(activity.group.label + ' · ' + activity.place + '（' + activity.periodLabel + '，确年待考）');
        const name = provinceForFeature(block.id, year).displayName ?? block.name;
        csv([year, block.id, name.replace(/、+$/, ''), type, controllers, basis, note, [...new Set(sources)].join(' / '), local.join(' / ')]);
      }
    }
    if (!detail) csv([year, blocks.length, ...counts.values(), year === 184 ? '' : changed, low]);
    previous = current;
  }
}
