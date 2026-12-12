import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { basisChangedBlocks, changedBlocks, compileMapControl, compiledControlAt, mapYearChanges } from '../src/reader/mapControlAnnual.ts';
import { controlChanges, controlChangeForFeature, factionEvidenceForFeature, factionEvidenceIdForMapBlock,
  mapControllerName, reviewedMapFactionTimeline, sharedFactionForFeature, sharedFactionLabel } from '../src/reader/provinces.ts';
import { mapControlAt, mapControlHistory, mapFactionLabel, mapFactionPaint, mapPeriodAt } from '../src/reader/publishedMapControl.ts';
import { chinaMapControlDatasets, compiledMapControlUrl } from './lib/china-map-control-inputs.mjs';

const datasets = chinaMapControlDatasets();
const table = JSON.parse(fs.readFileSync(compiledMapControlUrl, 'utf8'));

test('the map reader preserves annual labels, controllers and original control spans for every visible block', () => {
  let checked = 0;
  for (const { records, blocks, startYear, endYear } of datasets) {
    const reviewed = reviewedMapFactionTimeline(records, blocks);
    for (const block of blocks) {
      const history = reviewed.filter(r => r.blockId === block.id && r.startYear <= endYear && r.endYear >= startYear)
        .map(({ blockId, startYear, endYear, controller, status, confidence }) =>
          ({ blockId, startYear, endYear, controller, status, confidence }))
        .sort((a, b) => a.startYear - b.startYear);
      assert.deepEqual(mapControlHistory(block.id), history, block.id);
      for (let year = startYear; year <= endYear; year++) {
        const id = factionEvidenceIdForMapBlock(block, year);
        const shared = sharedFactionForFeature(id, year);
        const entry = history.find(r => r.startYear <= year && year <= r.endYear);
        const change = controlChangeForFeature(id, year);
        const period = mapPeriodAt(block.id, year);
        const location = year + '/' + block.id;
        const type = shared ? 'shared' : change ? 'changing' : !entry ? 'unresolved'
          : factionEvidenceForFeature(id, year) ? 'evidence' : 'template';
        assert.equal(period.type, type, location);
        assert.equal(period.evidenceFeatureId ?? block.id, id, location);
        assert.deepEqual(mapControlAt(block.id, year), entry ?? null, location);
        let label = change ? '年内局势有变' : '全年归属待核实';
        if (shared) {
          label = shared.controllers.map(name => mapControllerName(name, year)).join('、') + '（' + sharedFactionLabel(shared) + '）';
          assert.deepEqual(period.controlRange, [shared.startYear, shared.endYear], location);
        } else if (entry) {
          label = mapControllerName(entry.controller, year);
          if (type === 'template') label += '（据旧图推定）';
          else if (entry.status === 'regional-influence') label += '势力范围（推定）';
          else if (entry.status === 'nominal-control') label += '（名义管辖）';
        }
        const site = controlChanges.siteHandovers.find(row => row.featureId === block.id && row.year === year);
        const handover = site ?? (id === block.id ? change : undefined);
        if (handover?.handoverPlace) {
          const previous = handover.handoverFrom;
          const from = previous ? '易手前属' + mapControllerName(previous, year) : '易手前势力待考';
          label = handover.handoverPlace + '年内易手（' + from + '）' + (type === 'unresolved' ? ' · 全年归属待核实' : '');
        }
        assert.equal(mapFactionLabel(period, year), label, location);
        checked++;
      }
    }
  }
  // 157 blocks before the seven Samhan, Jeju and Wa blocks were added (2026-12-02); 164 × 134 years now.
  assert.equal(checked, 21976);
});

test('the checked-in annual control table matches the current rules and data', () => {
  // If this fails after a data edit, run: npm run build:map-control
  assert.deepEqual(table, JSON.parse(JSON.stringify(compileMapControl(datasets))));
});

test('every block has exactly one state for every year of its map period', () => {
  for (const dataset of datasets) {
    for (const block of dataset.blocks) {
      const periods = table.blocks[block.id].periods;
      assert.equal(periods[0].startYear, dataset.startYear, block.id);
      assert.equal(periods.at(-1).endYear, dataset.endYear, block.id);
      for (let i = 1; i < periods.length; i++) assert.equal(periods[i].startYear, periods[i - 1].endYear + 1, block.id);
    }
  }
});

test('Pingyuan marks Liu Bei’s administration under Gongsun Zan only between the appointment and departure', () => {
  for (const year of [192, 193]) {
    const period = mapPeriodAt('平原郡', year);
    assert.equal(period.type, 'evidence');
    assert.equal(period.status, 'nominal-control');
    assert.deepEqual(period.controllers, ['公孙瓒']);
    assert.match(factionEvidenceForFeature('平原郡', year).note, /刘备.*平原相/);
    assert.equal(mapPeriodAt('乐陵国', year).type, 'unresolved');
  }
  for (const year of [190, 191, 194, 195]) {
    assert.equal(mapPeriodAt('平原郡', year).type, 'unresolved');
  }
});

test('annual counts match the published 184–317 audit', () => {
  const count = year => {
    const counts = { evidence: 0, shared: 0, changing: 0, template: 0, unresolved: 0 };
    for (const id of Object.keys(table.blocks)) {
      const state = compiledControlAt(table, id, year);
      if (state) counts[state.type]++;
    }
    return counts;
  };
  // The seven Samhan, Jeju and Wa blocks carry no control records, so each year has 7 more 待考 blocks.
  assert.deepEqual(count(184), { evidence: 126, shared: 0, changing: 5, template: 0, unresolved: 33 });
  // Chenliu now follows its documented prefect rather than the old Cao Cao template.
  assert.deepEqual(count(190), { evidence: 65, shared: 0, changing: 2, template: 40, unresolved: 57 });
  // 208 rose from 12 to 91 evidence blocks with the 190–219 warlord batches (data/china-control-warlords-190-219.v1.json).
  assert.deepEqual(count(208), { evidence: 91, shared: 0, changing: 10, template: 5, unresolved: 58 });
  assert.deepEqual(count(220), { evidence: 15, shared: 0, changing: 64, template: 38, unresolved: 47 });
  assert.deepEqual(count(250), { evidence: 69, shared: 0, changing: 0, template: 79, unresolved: 16 });
});

test('every confirmed handover has an explicitly sourced account for the mapped place', () => {
  const sources = new Set(controlChanges.sources.map(source => source.id));
  for (let year = table.years[0]; year <= table.years[1]; year++) {
    const changes = mapYearChanges(table, year);
    for (const [id, change] of changes) {
      if (change.kind !== 'handover') continue;
      const account = controlChangeForFeature(id, year);
      const site = controlChanges.siteHandovers.find(row => row.featureId === id && row.year === year);
      assert.equal(change.now.handoverPlace, site?.handoverPlace ?? account?.handoverPlace);
      const refs = site?.citations.map(c => c.sourceId) ?? account.phases.flatMap(p => p.sourceIds);
      assert.ok(refs.length && refs.every(ref => sources.has(ref)), year + ' ' + id);
    }
  }
  assert.deepEqual(changedBlocks(table, 250), []);
  assert.ok(changedBlocks(table, 220).includes('张掖郡'));
  assert.equal(mapYearChanges(table, 280).get('jin-280-317:南郡').now.handoverPlace, '江陵');
});

test('solid faction colours and handover hatching follow the evidence at the named site', () => {
  const paint = (id, year) => mapFactionPaint(mapPeriodAt(id, year));
  assert.equal(mapPeriodAt('颍川郡', 208).confidence, 'medium');
  assert.deepEqual(paint('颍川郡', 208), { kind: 'single', controllers: ['曹操'] });
  for (const [id, year, from] of [
    ['下邳郡', 199, '曹操'], ['下邳郡', 200, '蜀汉'], ['庐江郡', 214, '曹操'],
    ['南郡', 209, '曹操'], ['jin-280-317:南郡', 280, '孙吴'],
  ]) {
    assert.deepEqual(paint(id, year), { kind: 'handover', controllers: [from] });
    assert.equal(mapControlAt(id, year), null);
  }
  assert.match(mapFactionLabel(mapPeriodAt('下邳郡', 200), 200), /下邳城.*易手前属刘备/);
  assert.deepEqual(paint('宜都郡', 208), { kind: 'handover', controllers: [] });
  assert.equal(paint('江夏郡-补片', 226).kind, 'changing');
  assert.equal(paint('梓潼郡', 213).kind, 'changing');
  assert.equal(paint('南郡', 208).kind, 'unverified');
  assert.equal(paint('庐江郡-补片', 214).kind, 'unverified');
  assert.equal(paint('长沙郡', 214).kind, 'shared');
});

test('a defended city stays readable without a handover; a documented surrender highlights only its place', () => {
  for (const [year, id] of [[226, '江夏郡-补片'], [213, '梓潼郡']]) {
    assert.equal(compiledControlAt(table, id, year).type, 'changing');
    assert.ok(!changedBlocks(table, year).includes(id));
  }
  assert.equal(mapYearChanges(table, 219).get('南郡').now.handoverPlace, '江陵、公安');
  const jiangling = mapYearChanges(table, 209).get('南郡');
  assert.equal(jiangling.kind, 'handover');
  assert.equal(jiangling.now.type, 'unresolved');
  assert.equal(jiangling.now.handoverPlace, '江陵城');
  assert.equal(mapYearChanges(table, 184).get('南阳郡').now.handoverPlace, '宛城');
});

test('a base-map transition remains an inference, with a separate confidence notice', () => {
  // 齐国 is sourced to 袁谭 through 204; the 205 switch to 曹操 still comes from the base map.
  const qi = mapYearChanges(table, 205).get('齐国');
  assert.equal(qi.kind, 'template');
  assert.deepEqual([qi.before.controllers, qi.now.controllers], [['袁谭'], ['曹操']]);
  assert.equal(qi.confidenceChanged, true);
  assert.ok(!changedBlocks(table, 205).includes('齐国'));
});

test('a change of sources or confidence is visible even with the same controller and status', () => {
  const shangyong = mapYearChanges(table, 188).get('上庸郡');
  assert.equal(shangyong.kind, 'basis');
  assert.equal(shangyong.sourcesChanged, true);
  assert.equal(shangyong.confidenceChanged, false);
  assert.equal(table.sourceSets[shangyong.before.sourceSet].length, 1);
  assert.equal(table.sourceSets[shangyong.now.sourceSet].length, 3);
  assert.ok(basisChangedBlocks(table, 208).includes('朱崖郡'));
  const changsha = mapYearChanges(table, 220).get('长沙郡');
  assert.equal(changsha.kind, 'basis');
  assert.equal(changsha.sourcesChanged, false);
  assert.equal(changsha.confidenceChanged, true);
  assert.deepEqual([changsha.before.confidence, changsha.now.confidence], ['medium', 'high']);
});

test('the table keeps the record confidence used by the detail page', () => {
  const datasetsById = new Map(datasets.map(d => [d.id, d]));
  for (const [id, block] of Object.entries(table.blocks)) {
    for (const period of block.periods) {
      if (!period.controllers.length || period.type === 'shared') continue;
      assert.match(period.confidence, /^(high|medium|low)$/, id + ' ' + period.startYear);
    }
  }
  assert.ok(datasetsById.size === 2);
});

test('the capture of Pengcheng in 198 highlights the city without assigning the entire commandery', () => {
  const change = mapYearChanges(table, 198).get('彭城国');
  assert.equal(change.kind, 'handover');
  assert.equal(change.now.handoverPlace, '彭城');
  assert.equal(change.now.type, 'changing');
  assert.deepEqual(change.now.controllers, []);
  const capture = controlChangeForFeature('彭城国', 198).phases.at(-1);
  assert.equal(capture.when, '冬十月');
  assert.match(capture.summary, /俘获国相侯谐/);
  assert.ok(capture.sourceIds.includes('wl-sgz-wudi'));
});

test('playback marks the two transfers of Xiapi city without filling the surrounding commandery', () => {
  for (const [year, outcome, source] of [[199, /留关羽守下邳城/, 'wl-sgz-xianzhu3'], [200, /关羽投降/, 'wl-sgz-wudi']]) {
    const change = mapYearChanges(table, year).get('下邳郡');
    assert.equal(change.kind, 'handover');
    assert.equal(change.now.handoverPlace, '下邳城');
    assert.equal(change.now.type, 'changing');
    assert.deepEqual(change.now.controllers, []);
    const phase = controlChangeForFeature('下邳郡', year).phases.at(-1);
    assert.match(phase.summary, outcome);
    assert.ok(phase.sourceIds.includes(source));
    assert.ok(changedBlocks(table, year).includes('下邳郡'));
  }
});

test('fall of Shu playback highlights the captured pass and the capital surrender at their own sites', () => {
  const changes = mapYearChanges(table, 263);
  for (const [id, place] of [
    ['汉中郡', '阳安关口'], ['蜀郡', '成都'], ['梓潼郡', null], ['阴平郡', null], ['巴东郡', null],
  ]) {
    assert.deepEqual(mapPeriodAt(id, 262).controllers, ['蜀汉'], id);
    const change = changes.get(id);
    assert.equal(change.now.type, 'changing', id);
    assert.deepEqual(change.now.controllers, [], id);
    assert.equal(change.kind, place ? 'handover' : 'basis', id);
    assert.equal(change.now.handoverPlace ?? null, place, id);
  }
});

test('the capture of Wan in 214 is local to the southern block; both whole areas remain unassigned afterward', () => {
  const south = '庐江郡', north = '庐江郡-补片';
  const change = mapYearChanges(table, 214).get(south);
  assert.equal(change.kind, 'handover');
  assert.equal(change.now.handoverPlace, '皖城');
  assert.equal(change.now.type, 'changing');
  const phases = controlChangeForFeature(south, 214).phases;
  assert.match(phases[0].summary, /朱光屯守皖城/);
  assert.match(phases.at(-1).summary, /攻克皖城/);
  for (let year = 214; year <= 219; year++) {
    for (const id of year === 214 ? [north] : [south, north]) {
      const period = mapPeriodAt(id, year);
      assert.equal(period.type, 'unresolved');
      assert.deepEqual(period.controllers, []);
      assert.ok(table.sourceSets[period.sourceSet].includes('wl-sgz-lumeng'));
      assert.ok(!changedBlocks(table, year).includes(id));
    }
  }
});
