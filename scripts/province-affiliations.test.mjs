import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { controlChanges as mapChanges, factionEvidenceForFeature, factionEvidenceIdForMapBlock, factionHoldForFeature, mapControllerName, provinceForFeature, provinceCatalog, reviewedFactionPalette, reviewedFactionTimeline, reviewedMapFactionTimeline, UNVERIFIED_PROVINCE_COLOR } from '../src/reader/provinces.ts';
import { chinaMapUrl, readChinaMapLocation } from '../src/reader/navigation.ts';
import { chinaYearContext, controlChangeForFeature, localAccounts, sharedAreas, sharedFactionForFeature, sharedFactionLabel, unsupportedTemplateReason } from '../src/reader/provinces.ts';
import factionTimeline from '../data/china-block-control-timeline-190-280.json' with { type: 'json' };
import controlChanges from '../data/china-map-control-changes.v1.json' with { type: 'json' };
import baseMap from '../data/china-admin-blocks-190-280.json' with { type: 'json' };
import warlords190 from '../data/china-control-warlords-190-219.v1.json' with { type: 'json' };
import grayReview from '../data/china-map-evidence-208-209.v1.json' with { type: 'json' };
import transitions from '../data/china-faction-transitions.v1.json' with { type: 'json' };
import reviewed220 from '../data/china-faction-220-229.v1.json' with { type: 'json' };
import reviewed230 from '../data/china-faction-from-230.v1.json' with { type: 'json' };
import jinMap from '../data/china-admin-blocks-280-317.json' with { type: 'json' };
import jinControl from '../data/china-block-control-timeline-280-317.json' with { type: 'json' };
import fragments from '../data/china-commandery-supplemental-blocks.json' with { type: 'json' };

test('Wu administers Xuwen on the peninsula while the expedition to Hainan has its own local account', () => {
  assert.ok(factionHoldForFeature('朱崖郡', 210));
  for (const [start, end] of [[211, 219], [242, 279]]) {
    for (let year = start; year <= end; year++) {
      const evidence = factionEvidenceForFeature('朱崖郡', year);
      assert.equal(evidence?.controller, '孙吴', String(year));
      assert.equal(evidence?.status, 'nominal-control', String(year));
    }
  }
  const xuwenSources = factionEvidenceForFeature('朱崖郡', 274).sources.map(source => source.id);
  assert.ok(xuwenSources.includes('m208-j15') && xuwenSources.includes('ls-song38'));
  const islandAccount = localAccounts.find(row => row.featureId === '朱崖洲' && row.year === 242);
  assert.ok(islandAccount?.phases.some(phase => phase.sourceIds.includes('m208-w47')));
  assert.equal(controlChangeForFeature('朱崖洲', 242), undefined);
  for (let year = 242; year <= 279; year++) {
    assert.equal(factionEvidenceForFeature('朱崖洲', year), undefined);
    assert.ok(factionHoldForFeature('朱崖洲', year)?.sources.length, String(year));
  }
});

test('the founding and fall of a dynasty do not decide every local garrison', () => {
  assert.equal(factionEvidenceForFeature('河南尹', 184).status, 'nominal-control');
  assert.equal(factionEvidenceForFeature('魏郡', 200).controller, '袁绍');
  assert.equal(factionEvidenceForFeature('魏郡', 203).controller, '袁尚');
  assert.equal(controlChangeForFeature('魏郡', 204).place, '邺');
  assert.equal(factionEvidenceForFeature('jin-280-317:河南尹', 291).controller, '西晋');
  assert.equal(controlChangeForFeature('jin-280-317:河南尹', 311).place, '洛阳');
  assert.equal(controlChangeForFeature('jin-280-317:京兆郡', 316).place, '长安');
  assert.ok(controlChangeForFeature('jin-280-317:丹阳郡', 317).phases.some(p => /晋王/.test(p.summary)));
  assert.match(chinaYearContext(317), /称晋王/);
  const islands = reviewedMapFactionTimeline(jinControl.records, jinMap.blocks).filter(r => r.blockId === 'jin-280-317:夷洲');
  assert.deepEqual(islands, []);
});

test('Yunyang is colored by the attested administration before and after the Wei military office', () => {
  const id = '抚夷护军';
  const records = reviewedMapFactionTimeline(factionTimeline.records, baseMap.blocks);
  const at = year => records.find(row => row.blockId === id && row.startYear <= year && year <= row.endYear);
  for (const [start, end, ruler, status] of [
    [184, 189, '东汉', 'nominal-control'],
    [212, 219, '曹操', 'regional-influence'],
    [221, 264, '曹魏', 'nominal-control'],
    [266, 279, '西晋', 'nominal-control'],
  ]) {
    for (let year = start; year <= end; year++) {
      assert.equal(at(year)?.controller, ruler, String(year));
      assert.equal(at(year).status, status);
    }
  }
  for (let year = 190; year <= 211; year++) assert.equal(at(year), undefined);
  assert.match(provinceForFeature(id, 184).displayName, /云阳旧县地/);
  assert.match(provinceForFeature(id, 221).nameNote, /未列具体年份/);
  for (const year of [220, 265]) {
    assert.equal(at(year), undefined);
    const account = controlChangeForFeature(id, year);
    assert.equal(account.phases.length, 2);
    assert.equal(account.handoverPlace, undefined);
  }
  const jinId = 'jin-280-317:' + id;
  assert.equal(factionEvidenceForFeature(jinId, 280)?.controller, '西晋');
  assert.equal(controlChangeForFeature(jinId, 280), undefined);
});

test('simultaneous posts, an uncertain date, and the later surrender have different readings', () => {
  assert.deepEqual(sharedFactionForFeature('长沙郡', 211).controllers.map(id => mapControllerName(id, 211)), ['刘备', '孙权']);
  assert.match(sharedFactionForFeature('衡阳郡', 218).note, /湘南.*湘乡/);
  assert.equal(sharedFactionForFeature('建平郡', 270), undefined);
  for (const year of [271, 272, 279]) {
    const shared = sharedFactionForFeature('建平郡', year);
    assert.deepEqual(shared.controllers, ['西晋', '孙吴']);
    assert.match(shared.note, /巫.*秭归/);
  }
  assert.equal(controlChangeForFeature('jin-280-317:建平郡', 280).place, '巫、秭归一带');
  assert.equal(factionEvidenceForFeature('jin-280-317:建平郡', 281).controller, '西晋');
  assert.equal(sharedFactionForFeature('汝南郡', 255), undefined);
  assert.ok(controlChangeForFeature('汝南郡', 255).phases.some(p => /南顿/.test(p.summary)));
  assert.ok(controlChangeForFeature('jin-280-317:江夏郡', 303).phases.some(p => /武昌/.test(p.summary)));
  const north = jinMap.blocks.find(b => b.id === 'jin-280-317:江夏郡-补片');
  assert.equal(controlChangeForFeature(factionEvidenceIdForMapBlock(north, 303), 303), undefined);
});

test('shared control identifies inference separately from contemporary accounts', () => {
  for (const area of sharedAreas) {
    assert.ok(['attested', 'inferred'].includes(area.basis), area.featureIds.join(','));
  }
  const guanghan = sharedFactionForFeature('jin-280-317:广汉郡', 302);
  assert.equal(sharedFactionLabel(guanghan), '同期分据');
  for (const [id, year] of [['长沙郡', 211], ['衡阳郡', 218], ['建平郡', 279], ['jin-280-317:辽东郡', 313], ['jin-280-317:辽东郡', 317], ['jin-280-317:扶风郡', 316]]) {
    assert.equal(sharedFactionLabel(sharedFactionForFeature(id, year)), '推定分据');
  }
});

test('the old Fufeng outline locates Huai Li in Shiping and dates the evidence for Yumei', () => {
  const id = 'jin-280-317:扶风郡';
  const area = sharedFactionForFeature(id, 316);
  assert.match(area.note, /槐里当时属始平郡/);
  assert.match(area.note, /榆眉.*312 年.*316 年属于推定/);
  assert.ok(area.sources.some(source => source.id === 'ja-z89'));
  const place = provinceForFeature(id, 316);
  assert.equal(place.displayName, '扶风旧界');
  assert.ok(place.nameSources.some(source => source.summary.includes('始平郡')));
  assert.equal(sharedFactionForFeature(id, 317), undefined);
  assert.ok(factionHoldForFeature(id, 317));
});

test('province coloring uses dated administrative evidence, including fragments', () => {
  assert.equal(provinceForFeature('南郡', 208).label, '荆州');
  assert.equal(provinceForFeature('会稽郡', 208).label, '扬州');
  assert.equal(provinceForFeature('江夏郡-补片', 209).provinceId, provinceForFeature('江夏郡', 209).provinceId);
  assert.equal(provinceForFeature('南郡', 189).verified, false);
  assert.equal(provinceForFeature('南郡', 280).verified, false);
});

test('uncertain transition years remain neutral instead of interpolating a state', () => {
  for (const [year, label] of [[225,'交州'],[227,'交州'],[262,'交州'],[263,'交州'],[265,'广州']]) assert.equal(provinceForFeature('南海郡', year).label, label);
  for (const year of [203,226,264]) assert.equal(provinceForFeature('南海郡', year).color, UNVERIFIED_PROVINCE_COLOR);
  assert.match(provinceForFeature('南海郡', 264).note, /七月/);
  assert.equal(provinceForFeature('合浦郡', 226).verified, false);
  assert.equal(provinceForFeature('巴郡', 263).label, '益州');
  for (const year of [264,265,266,267]) assert.equal(provinceForFeature('巴郡', year).verified, false);
  assert.equal(provinceForFeature('巴郡', 268).label, '梁州');
});

test('province merger and map dataset identity are kept distinct', () => {
  assert.equal(provinceForFeature('建宁郡',269).label,'益州');
  assert.equal(provinceForFeature('建宁郡',270).verified,false);
  assert.equal(provinceForFeature('建宁郡',271).verified,false);
  assert.equal(provinceForFeature('建宁郡',272).label,'宁州');
  assert.equal(provinceForFeature('jin-280-317:建宁郡',281).label,'宁州');
  assert.equal(provinceForFeature('jin-280-317:建宁郡',282).verified,false);
  assert.equal(provinceForFeature('jin-280-317:建宁郡',283).verified,false);
  assert.equal(provinceForFeature('jin-280-317:建宁郡',285).label,'益州');
  assert.equal(provinceForFeature('jin-280-317:南郡',281).verified,false);
  assert.equal(provinceForFeature('新都郡',270).label,'扬州');
});

test('Taiyuan and Guiyang follow the dated changes while preserving their feature identities', () => {
  for (const [year, province] of [[208,'并州'], [214,'冀州'], [221,'并州']]) {
    assert.equal(provinceForFeature('太原郡', year).label, province);
  }
  for (const [year, province] of [[289,'荆州'], [300,'江州'], [308,'湘州']]) {
    assert.equal(provinceForFeature('jin-280-317:桂阳郡', year).label, province);
  }
  for (const year of [291,307]) assert.equal(provinceForFeature('jin-280-317:桂阳郡', year).verified,false);
});

test('dated names and later foundations have distinct wording and independently cited evidence', () => {
  const zhuo = provinceForFeature('范阳郡', 208);
  assert.equal(zhuo.displayName, '涿郡');
  assert.equal(zhuo.label, '幽州');
  assert.ok(zhuo.nameSources.length);
  assert.equal(provinceForFeature('范阳郡', 209).displayName, '涿郡');
  assert.equal(provinceForFeature('jin-280-317:新都郡', 281).displayName, '新安郡');
  const later = provinceForFeature('建平郡', 208);
  assert.equal(later.verified, false);
  assert.equal(later.withholdFaction, true);
  assert.ok(later.sources.length);
  assert.equal(provinceForFeature('不存在的地块', 208).withholdFaction, false);
  const conflict = structuredClone(provinceCatalog);
  const original = conflict.names.find(r => r.featureIds.includes('范阳郡') && r.startYear <= 208 && r.endYear >= 208);
  conflict.names.push({ ...original, name: '相冲突的称谓' });
  assert.equal(provinceForFeature('范阳郡', 208, conflict).displayName, undefined);
  assert.equal(provinceForFeature('范阳郡', 208, conflict).label, '幽州');
});

test('missing, conflicting or unreviewed evidence never yields province color', () => {
  assert.equal(provinceForFeature('不存在的地块',208).color, UNVERIFIED_PROVINCE_COLOR);
  for (const mutation of [
    data => { data.records.push(structuredClone(data.records[0])); },
    data => { data.records[0].reviewStatus = 'needs-review'; },
    data => { data.records[0].sourceIds = []; },
    data => { data.records[0].sourceIds = ['missing-source']; },
    data => { data.pending.push({featureIds:['南郡'],startYear:208,endYear:208,sourceIds:[],note:'conflict'}); },
  ]) {
    const data = structuredClone(provinceCatalog); mutation(data);
    assert.equal(provinceForFeature('南郡',208,data).color,UNVERIFIED_PROVINCE_COLOR);
  }
});

test('faction history excludes only the unsupported years for the affected feature', () => {
  const other = {blockId:'无关地块',startYear:207,endYear:210,controller:'某势力'};
  const nanjun = {...other,blockId:'南郡'};
  // 207 now carries sourced 刘表 control (warlord batch), 208–209 stay withheld and 210 is an in-year handover,
  // so nothing of the unsupported 南郡 span survives while the unrelated block is untouched.
  const rows = reviewedFactionTimeline([nanjun,other]);
  assert.deepEqual(rows.filter(r => r.blockId === '无关地块'), [other]);
  assert.deepEqual(rows.filter(r => r.blockId === '南郡').map(r => [r.controller, r.startYear, r.endYear]), [['刘表', 207, 207]]);
  assert.match(mapChanges.records.find(r => r.featureId === '南郡' && r.year === 210).phases.at(-1).summary, /江陵.*交接/);
  const later = {blockId:'建平郡',startYear:208,endYear:209,controller:'蜀汉'};
  assert.deepEqual(reviewedFactionTimeline([later]), []);
  assert.equal(nanjun.endYear, 210);
});

test('each of the seven formerly interrupted regions has dated, sourced control in both years', () => {
  const territories = new Map([
    ['阳平郡','曹操'], ['广平郡','曹操'], ['乐陵国','曹操'], ['平阳郡','曹操'], ['梓潼郡','刘璋'],
    ['东广汉郡','刘璋'], ['鄱阳郡','孙吴'],
  ]);
  // A published identification can be used even when the old timeline lacks a row for that area.
  const regions = reviewedFactionTimeline([], territories.keys());
  for (const [id, controller] of territories) {
    for (const year of [208, 209]) {
      const matching = regions.filter(record => record.blockId === id && record.startYear === year);
      assert.equal(matching.length, 1);
      const [row] = matching;
      assert.equal(row.controller, controller);
      assert.equal(row.status, 'regional-influence');
      assert.equal(row.endYear, year);
      const evidence = factionEvidenceForFeature(id, year);
      assert.equal(evidence.controller, controller);
      assert.ok(evidence.note.trim());
      assert.ok(evidence.sources.length);
      assert.deepEqual(row.sources, evidence.sources.map(source => source.title));
      assert.ok(evidence.sources.every(source => source.summary.trim() && new URL(source.url).protocol === 'https:'));
      assert.equal(provinceForFeature(id, year).withholdFaction, false);
    }
    // Neighbouring years come only from the transition review or the 190–219 warlord batch.
    const later = warlords190.factions.find(r => r.featureIds.includes(id) && r.startYear <= 207 && r.endYear >= 207);
    assert.equal(factionEvidenceForFeature(id, 207)?.controller, later?.controller);
    const continuation = [...transitions.factions, ...warlords190.factions].find(r => r.featureIds.includes(id) && r.startYear <= 210 && r.endYear >= 210);
    assert.equal(factionEvidenceForFeature(id, 210)?.controller, continuation?.controller, id);
  }
  for (const id of ['阳平郡','乐陵国']) {
    assert.equal(provinceForFeature(id, 208).color, UNVERIFIED_PROVINCE_COLOR);
  }
  const westernGorge = reviewedFactionTimeline([], ['建平郡','临贺郡']);
  assert.deepEqual(westernGorge.filter(r => r.startYear <= 209 && r.endYear >= 208), []);
  assert.ok(westernGorge.some(r => r.blockId === '建平郡' && r.startYear === 211 && r.endYear === 218 &&
    r.sources.includes('《三国志·向朗传》')));
});

test('within-year handovers preserve adjacent records and require a real place and dated sources for every phase', () => {
  const earlyBlocks = [...baseMap.blocks, ...fragments.blocks];
  const mapIds = new Set(earlyBlocks.map(block => block.id));
  const jinIds = new Set(jinMap.blocks.map(block => block.id));
  const sourceById = new Map(controlChanges.sources.map(source => [source.id, source]));
  assert.equal(sourceById.size, controlChanges.sources.length);
  const afterReview = reviewedMapFactionTimeline(factionTimeline.records, earlyBlocks);
  const afterJinReview = reviewedMapFactionTimeline(jinControl.records, jinMap.blocks);
  const recordsFor = (records, id, year) => records.filter(row => row.blockId === id && row.startYear <= year && year <= row.endYear);
  const handovers208 = controlChanges.records.filter(row => row.year === 208);
  for (const id of ['襄阳郡','宜都郡','新都郡','长沙郡','桂阳郡','零陵郡','武陵郡']) {
    assert.equal(handovers208.filter(row => row.featureId === id).length, 1, id);
  }
  for (const entry of controlChanges.records) {
    const {featureId, year} = entry;
    assert.ok((year < 280 ? mapIds : jinIds).has(featureId), featureId);
    assert.ok(Number.isInteger(year) && year >= 184 && year <= 317);
    assert.ok(entry.place.trim() && entry.phases.length, featureId);
    for (const phase of entry.phases) {
      assert.ok(phase.when.trim() && phase.summary.trim() && phase.sourceIds.length, featureId);
      for (const id of phase.sourceIds) {
        const source = sourceById.get(id);
        assert.ok(source?.title.trim() && new URL(source.url).protocol === 'https:', id);
      }
    }
    assert.deepEqual(recordsFor(year < 280 ? afterReview : afterJinReview, featureId, year), []);
    assert.equal(factionEvidenceForFeature(featureId, year), undefined);
  }
  for (const {featureId: id} of handovers208) {
    for (const year of [207,209]) {
      const [original] = recordsFor(factionTimeline.records, id, year);
      assert.ok(original, id);
      const expected = provinceForFeature(id, year).withholdFaction ? [] : [original.controller];
      assert.deepEqual(recordsFor(afterReview, id, year).map(row => row.controller), expected, `${id} ${year}`);
    }
  }
  for (const id of ['宜都郡','建平郡','南郡','安丰郡','上庸郡']) {
    assert.deepEqual(recordsFor(afterReview, id, 209), [], id);
  }
});

test('each published inference resolves on the actual map and each dispute stays neutral on its own layer', () => {
  const blocks = new Set(baseMap.blocks.map(block => block.id));
  const palette = new Set(factionTimeline.controllers.map(item => item.id));
  const review = reviewedFactionTimeline(factionTimeline.records, blocks);
  const active = (id, year) => review.filter(r => r.blockId === id && r.startYear <= year && year <= r.endYear);
  for (const source of grayReview.sources) {
    assert.ok(source.title.trim() && source.summary.trim());
    assert.equal(new URL(source.url).protocol, 'https:');
  }
  for (const row of grayReview.factions) for (const id of row.featureIds) {
    assert.ok(blocks.has(id) && palette.has(row.controller), id);
    for (let y = row.startYear; y <= row.endYear; y++) {
      const result = factionEvidenceForFeature(id, y);
      assert.equal(result?.controller, row.controller, id);
      assert.equal(result.status, row.status ?? 'regional-influence');
      assert.equal(result.sources.length, row.citations.length);
      assert.ok(result.sources.every(source => source.summary.trim()));
      assert.deepEqual(active(id, y).map(r => r.controller), [row.controller]);
    }
  }
  for (const row of grayReview.territorialAffiliations) for (const id of row.featureIds) {
    assert.ok(blocks.has(id));
    for (let y = row.startYear; y <= row.endYear; y++) {
      const result = provinceForFeature(id, y);
      assert.equal(result.provinceId, row.provinceId, id);
      assert.ok(result.inferred && !result.verified && row.sourceIds.every(s => result.sources.some(t => t.id === s)));
    }
  }
  for (const row of grayReview.provinceHolds) for (const id of row.featureIds) {
    for (let y = row.startYear; y <= row.endYear; y++) {
      const result = provinceForFeature(id, y);
      assert.equal(result.color, UNVERIFIED_PROVINCE_COLOR, id);
      assert.equal(result.note, row.note);
      assert.ok(row.sourceIds.length && row.sourceIds.every(s => result.sources.some(t => t.id === s)));
    }
  }
  for (const row of grayReview.factionHolds) for (const id of row.featureIds) {
    for (let y = row.startYear; y <= row.endYear; y++) {
      assert.deepEqual(active(id, y), [], id);
      const hold = factionHoldForFeature(id, y);
      assert.ok(hold.sources.length && hold.sources.length === row.sourceIds.length);
      assert.equal(hold.note, row.note);
    }
  }
  assert.equal(factionEvidenceForFeature('朱崖郡', 209).status, 'nominal-control');
  assert.equal(provinceForFeature('阳平郡', 209).color, UNVERIFIED_PROVINCE_COLOR);
  assert.equal(provinceForFeature('广平郡', 209).provinceId, 'ji');
  assert.equal(provinceForFeature('建宁郡', 209).provinceId, 'yi');
  assert.deepEqual(active('建宁郡', 209), []);
  assert.deepEqual(active('衡阳郡', 208), []);
  assert.equal(factionEvidenceForFeature('衡阳郡', 209).controller, '蜀汉');
});

test('catalog references real map features and cited sources, with no overlapping approvals', () => {
  const blocks = ['190-280','280-317'].flatMap(period => JSON.parse(fs.readFileSync(new URL(`../data/china-admin-blocks-${period}.json`,import.meta.url),'utf8')).blocks);
  blocks.push(...JSON.parse(fs.readFileSync(new URL('../data/china-commandery-supplemental-blocks.json',import.meta.url),'utf8')).blocks);
  const ids = new Set(blocks.map(block=>block.id));
  const sources = new Set(provinceCatalog.sources.map(source=>source.id));
  assert.equal(sources.size, provinceCatalog.sources.length, 'duplicate source id');
  const provinces = new Set(provinceCatalog.provinces.map(p => p.id));
  assert.equal(provinces.size, provinceCatalog.provinces.length, 'duplicate province id');
  for (const group of [provinceCatalog.pending, provinceCatalog.names]) {
    for (const entry of group) {
      assert.ok(entry.featureIds.every(id => ids.has(id)), entry.note);
      assert.ok(entry.sourceIds.every(id => sources.has(id)), entry.note);
      if (group === provinceCatalog.names || entry.laterName || entry.withholdFaction) {
        assert.ok(entry.sourceIds.length, entry.note);
      }
      for (const other of group) if (other !== entry && other.startYear <= entry.endYear && entry.startYear <= other.endYear) {
        assert.ok(!entry.featureIds.some(id => other.featureIds.includes(id)), entry.note);
      }
    }
  }
  for (const record of provinceCatalog.records) {
    assert.ok(provinces.has(record.provinceId), record.id);
    assert.ok(record.startYear <= record.endYear);
    assert.ok(record.sourceIds.length && record.sourceIds.every(id=>sources.has(id)));
    assert.ok(record.featureIds.every(id=>ids.has(id)), record.id);
    for (const other of provinceCatalog.records) if (other !== record && other.startYear <= record.endYear && record.startYear <= other.endYear) {
      assert.ok(!record.featureIds.some(id=>other.featureIds.includes(id)), `${record.id} overlaps ${other.id}`);
    }
  }
});

test('209 continuity uses the same administrative unit, with relocated Beidi left uncertain', () => {
  for (const id of ['魏郡', '汝南郡', '永昌郡', '上谷郡']) {
    const before = provinceForFeature(id, 208);
    const after = provinceForFeature(id, 209);
    assert.ok(before.verified && after.verified, id);
    assert.equal(after.provinceId, before.provinceId, id);
    assert.ok(after.sources.length, id);
  }
  for (const year of [208, 209]) assert.equal(provinceForFeature('北地郡', year).color, UNVERIFIED_PROVINCE_COLOR);
});

test('only independently located earlier counties receive inferred province colors', () => {
  const places = [
    ['平阳郡','司隶校尉部'], ['东广汉郡','益州'], ['梓潼郡','益州'],
    ['临川郡','扬州'], ['临海郡','扬州'], ['鄱阳郡','扬州'],
  ];
  for (const [id, label] of places) {
    for (const year of [208, 209]) {
      const place = provinceForFeature(id, year);
      assert.equal(place.label, label, id);
      assert.equal(place.inferred, true, id);
      assert.equal(place.verified, false, id);
      assert.notEqual(place.color, UNVERIFIED_PROVINCE_COLOR);
      assert.match(place.mapLabel, /据旧县推定/);
      assert.ok(place.sources.some(source => source.url.includes('tgaz.fudan.edu.cn')), id);
      assert.ok(place.laterNameOnly, id);
    }
    assert.equal(provinceForFeature(id, 210).inferred, false);
  }
  for (const mutate of [
    row => { row.sourceIds = ['missing-source']; },
    (row, catalog) => { catalog.territorialAffiliations.push(structuredClone(row)); },
    (row, catalog) => { catalog.pending.push({ ...row, sourceIds: [], note: '待核' }); },
  ]) {
    const catalog = structuredClone(provinceCatalog);
    const row = catalog.territorialAffiliations.find(r => r.featureIds.includes('梓潼郡'));
    mutate(row, catalog);
    assert.equal(provinceForFeature('梓潼郡', 208, catalog).color, UNVERIFIED_PROVINCE_COLOR);
  }
});

test('color mode toggles and refresh retain year, position, selection and reading path', () => {
  const state={year:208,block:'南郡',view:'-10.5 -8.4 121 96.8',faction:'曹操',province:'jing',trail:[{kind:'person',id:'zhou-yu'}],colorMode:'faction'};
  for (const mode of ['province','faction']) {
    const restored=readChinaMapLocation(chinaMapUrl({...state,colorMode:mode}));
    assert.deepEqual(restored,{...state,colorMode:mode});
  }
  assert.equal(readChinaMapLocation('?page=china&year=208').colorMode,'faction');
  assert.equal(readChinaMapLocation('?page=china&year=208&colorBy=unknown').colorMode,'faction');
});

test('post–Red Cliffs campaigns distinguish a captured city, a divided frontier and a durable transfer', () => {
  const blocks = [...baseMap.blocks, ...fragments.blocks];
  const rows = reviewedMapFactionTimeline(factionTimeline.records, blocks);
  const read = (id, year) => {
    const key = factionEvidenceIdForMapBlock(blocks.find(b => b.id === id), year);
    const row = rows.find(r => r.blockId === id && r.startYear <= year && year <= r.endYear);
    return {
      ruler: row ? mapControllerName(row.controller, year) : undefined,
      phases: mapChanges.records.find(r => r.featureId === key && r.year === year)?.phases,
      hold: factionHoldForFeature(key, year),
    };
  };
  const chronology = (id, year) => {
    const {ruler, phases} = read(id, year);
    assert.equal(ruler, undefined, `${year} ${id}`);
    assert.ok(phases?.length >= 2, `${year} ${id}`);
    return phases.map(p => p.when + p.summary).join(' ');
  };
  assert.match(chronology('汉中郡', 215), /七月.*南郑.*十一月/);
  assert.equal(read('汉中郡', 216).ruler, '曹操');
  assert.match(chronology('汉中郡', 219), /定军山.*三月.*五月/);
  assert.ok(read('武都郡', 219).hold && read('阴平郡', 219).hold);
  assert.match(chronology('上庸郡', 219), /申耽/);
  assert.equal(provinceForFeature('魏兴郡', 219).displayName, '西城郡');
  assert.equal(provinceForFeature('新城郡', 219).displayName, '房陵郡');
  assert.match(chronology('蜀郡', 214), /成都/);
  assert.equal(read('永昌郡', 215).ruler, '刘备');
  assert.equal(read('武陵郡', 218).ruler, '刘备');
  assert.match(chronology('宜都郡', 219), /陆逊/);
  assert.equal(read('江夏郡', 214).ruler, undefined);
  for (let year = 215; year <= 219; year++) {
    assert.equal(read('江夏郡', year).ruler, '孙权');
    assert.match(factionEvidenceForFeature('江夏郡', year).note, /沙羡/);
    const north = read('江夏郡-补片', year);
    assert.equal(north.ruler, undefined);
    assert.match(north.hold.note, /安陆.*石阳/);
  }
  assert.equal(read('江夏郡', 220).ruler, '孙权');
});

test('the annual faction layer has one or zero controllers per polygon throughout both map periods', () => {
  const years = new Map();
  for (const [blocks, timeline, start, end] of [
    [[...baseMap.blocks, ...fragments.blocks], factionTimeline, 184, 279],
    [jinMap.blocks, jinControl, 280, 317],
  ]) {
    const featureIds = new Set(blocks.map(b => b.id));
    const palette = reviewedFactionPalette(timeline.controllers);
    const rows = reviewedMapFactionTimeline(timeline.records, blocks);
    for (let year = start; year <= end; year++) {
      const annual = new Map();
      for (const r of rows.filter(r => r.startYear <= year && year <= r.endYear)) {
        assert.ok(featureIds.has(r.blockId), r.blockId);
        assert.match(palette.get(r.controller) ?? '', /^#[0-9a-f]{6}$/i, `${year} ${r.controller}`);
        assert.ok(!annual.has(r.blockId), `${year} ${r.blockId} has overlapping controllers`);
        annual.set(r.blockId, r);
      }
        for (const block of blocks) {
          const id = factionEvidenceIdForMapBlock(block, year);
          const change = controlChangeForFeature(id, year);
          const shared = sharedFactionForFeature(id, year);
          assert.ok(Number(annual.has(block.id)) + Number(!!change) + Number(!!shared) <= 1, year + '/' + block.id);
          if (!shared) continue;
          assert.equal(new Set(shared.controllers).size, 2);
          assert.notEqual(palette.get(shared.controllers[0]), palette.get(shared.controllers[1]));
          for (const controller of shared.controllers) assert.ok(palette.has(controller), controller);
          assert.equal(shared.sources.length, shared.sourceIds.length);
          assert.ok(shared.sources.length && shared.note);
        }
      for (const b of blocks.filter(b => b.controlBlockId && b.controlBlockId !== b.id)) {
        assert.ok(featureIds.has(b.controlBlockId), b.id);
        if (factionEvidenceIdForMapBlock(b, year) === b.controlBlockId) {
          const parent = annual.get(b.controlBlockId);
          const fragment = annual.get(b.id);
          assert.equal(fragment?.controller, parent?.controller, b.id);
          assert.equal(fragment?.status, parent?.status, b.id);
          assert.deepEqual(fragment?.sources, parent?.sources, b.id);
        }
      }
      years.set(year, annual);
    }
  }
  const sourceIds = new Set(mapChanges.sources.map(s => s.id));
  assert.equal(sourceIds.size, mapChanges.sources.length);
  const dataDir = new URL('../data/', import.meta.url);
  const reviews = fs.readdirSync(dataDir).filter(name => /^china-control-(audit|core|late)-.+\.v1\.json$/.test(name))
    .map(name => JSON.parse(fs.readFileSync(new URL(name, dataDir), 'utf8')));
  const catalogs = [transitions, reviewed220, reviewed230, ...reviews];
  for (const r of catalogs.flatMap(c => c.factions)) for (const id of r.featureIds) {
    for (let y = r.startYear; y <= r.endYear; y++) {
      assert.equal(years.get(y).get(id)?.controller, r.controller, `${y} ${id}`);
      const evidence = factionEvidenceForFeature(id, y);
      assert.ok(evidence?.sources.length && evidence.sources.length === r.citations.length, id);
      assert.ok(evidence.sources.every(s => s.summary.trim() && new URL(s.url).protocol === 'https:'), id);
    }
  }
  const mapIds = new Set([...baseMap.blocks, ...jinMap.blocks, ...fragments.blocks].map(b => b.id));
  const byYear = new Set();
  for (const r of mapChanges.records) {
    const key = r.year + '/' + r.featureId;
    assert.ok(!byYear.has(key) && mapIds.has(r.featureId), key);
    byYear.add(key);
    assert.ok(r.phases.length && r.phases.every(p => p.when && p.summary && p.sourceIds.length && p.sourceIds.every(id => sourceIds.has(id))), key);
    assert.ok(!years.get(r.year).has(r.featureId), key);
  }
  for (const account of localAccounts) {
    const key = account.year + '/' + account.featureId;
    assert.ok(!byYear.has(key) && mapIds.has(account.featureId), key);
    byYear.add(key);
    assert.ok(account.phases.every(p => p.when && p.summary && p.sourceIds.length && p.sourceIds.every(id => sourceIds.has(id))), key);
    assert.ok(factionEvidenceForFeature(account.featureId, account.year) || factionHoldForFeature(account.featureId, account.year), key);
  }
  for (const r of catalogs.flatMap(c => c.factionHolds)) for (const id of r.featureIds) {
    assert.ok(mapIds.has(id) && r.sourceIds.length && r.sourceIds.every(s => sourceIds.has(s)), id);
    for (let y = r.startYear; y <= r.endYear; y++) {
      assert.equal(factionHoldForFeature(id, y)?.note, r.note);
      assert.ok(!years.get(y).has(id), id);
    }
  }
  const label = (id, year) => {
    const r = years.get(year).get(id);
    return r ? mapControllerName(r.controller, year) : null;
  };
  assert.deepEqual([207,208,209,214,215,216].map(y => label('长沙郡', y)), ['刘表',null,null,null,null,'孙权']);
  assert.match(factionHoldForFeature('长沙郡', 209).note, /奉邑/);
  assert.match(factionHoldForFeature('长沙郡', 214).note, /临湘.*刘阳/);
  assert.deepEqual([214,215,216,218,219,220].map(y => label('零陵郡', y)), ['刘备',null,'刘备','刘备',null,'孙权']);
  assert.deepEqual([217,218,219].map(y => label('东广汉郡', y)), ['刘备',null,'刘备']);
  const frontier = factionTimeline.records.find(r => r.blockId === '鲜卑' && r.startYear <= 279 && r.endYear >= 279);
  assert.match(unsupportedTemplateReason(frontier, 279), /族群.*守方/);
  assert.equal(label('鲜卑',279),null);
  assert.equal(label('jin-280-317:鲜卑',280),null);
  assert.equal(label('jin-280-317:鲜卑',317),null);
});

test('late Jin changes, simultaneous garrisons, and unresolved raids reach their original map features', () => {
  const jin = name => 'jin-280-317:' + name;
  const controller = (name, year) => factionEvidenceForFeature(jin(name), year)?.controller;
  assert.match(controlChangeForFeature(jin('辽东郡'), 311).place, /西安平/);
  assert.deepEqual(sharedFactionForFeature(jin('辽东郡'), 316).controllers, ['西晋', '高句丽']);
  assert.deepEqual(sharedFactionForFeature(jin('辽东郡'), 317).controllers, ['东晋', '高句丽']);
  assert.equal(controller('乐浪郡', 314), '高句丽');
  assert.equal(controller('带方郡', 314), undefined);
  assert.ok(controlChangeForFeature(jin('带方郡'), 314));
  assert.equal(controller('带方郡', 315), '高句丽');
  assert.ok(localAccounts.find(r => r.featureId === jin('玄菟郡') && r.year === 315));
  assert.ok(factionHoldForFeature(jin('玄菟郡'), 317));
  assert.ok(controlChangeForFeature(jin('淮南郡'), 311));
  assert.equal(controller('淮南郡', 312), '西晋');
  assert.ok(localAccounts.find(r => r.featureId === jin('淮南郡') && r.year === 312));
  assert.equal(provinceForFeature(jin('扬州-吴'), 317).displayName, '历阳沿江一带');
  assert.equal(controller('武都郡', 317), '仇池杨氏');
  assert.equal(controller('东莱郡', 317), '鞠彭部');
  assert.ok(localAccounts.some(r => r.featureId === jin('东莱郡') && r.year === 317));
  assert.match(controlChangeForFeature(jin('建平郡'), 280).phases.at(-1).summary, /吾彦.*归降/);
  assert.ok(factionHoldForFeature(jin('阴平郡'), 317));
  assert.deepEqual(sharedFactionForFeature(jin('扶风郡'), 316).controllers, ['姚弋仲部', '秦州晋室']);
  assert.ok(factionHoldForFeature(jin('扶风郡'), 317));
});

test('late Han local control distinguishes provincial offices, annual campaigns, and the surrender of troops', () => {
  const records = reviewedMapFactionTimeline(factionTimeline.records, baseMap.blocks);
  const annual = (id, year) => records.find(row => row.blockId === id && row.startYear <= year && year <= row.endYear);
  const change = (id, year) => mapChanges.records.find(row => row.featureId === id && row.year === year);
  const sources = new Set(mapChanges.sources.map(s => s.id));
  const palette = reviewedFactionPalette(factionTimeline.controllers);
  assert.notEqual(palette.get('刘岱'), palette.get('孔融'));
  for (const id of ['任城郡', '东平国', '济北国']) {
    assert.equal(annual(id, 190)?.status, 'nominal-control');
    assert.equal(annual(id, 191)?.controller, '刘岱');
    assert.equal(annual(id, 192), undefined);
    assert.equal(annual(id, 193)?.controller, '曹操');
  }
  for (const year of [191, 192, 193, 194, 195]) {
    assert.equal(annual('北海国', year)?.controller, '孔融');
  }
  assert.equal(annual('北海国', 197)?.controller, '袁绍');
  assert.equal(annual('北海国', 200)?.controller, '曹操');
  assert.equal(annual('颍川郡', 197)?.controller, '曹操');
  assert.equal(annual('汝南郡', 199)?.controller, '曹操');
  assert.equal(annual('汝南郡', 202)?.controller, '曹操');
  for (const [id, year] of [['北海国', 190], ['北海国', 198], ['汝南郡', 196], ['汝南郡', 197], ['汝南郡', 201]]) {
    assert.equal(annual(id, year), undefined);
    assert.ok(factionHoldForFeature(id, year)?.sources.length, `${id} ${year}`);
  }
  for (const [id, year] of [['任城郡', 192], ['东平国', 192], ['济北国', 192], ['北海国', 196], ['北海国', 199], ['颍川郡', 196], ['汝南郡', 200]]) {
    assert.equal(annual(id, year), undefined);
    const phases = change(id, year)?.phases ?? [];
    assert.ok(phases.length >= 2, `${id} ${year}`);
    assert.ok(phases.every(phase => phase.sourceIds.length && phase.sourceIds.every(key => sources.has(key))));
  }
});

test('the eight interruptions in 230 reconnect to the later records on the original map', () => {
  const rows = reviewedMapFactionTimeline(factionTimeline.records, [...baseMap.blocks, ...fragments.blocks]);
  const ruler = (id, year) => rows.find(r => r.blockId === id && r.startYear <= year && year <= r.endYear)?.controller;
  const joins = [
    ['湘东郡', '孙吴', 257], ['衡阳郡', '孙吴', 257], ['建平郡', '孙吴', 260],
    ['建安郡', '孙吴', 260], ['临川郡', '孙吴', 257], ['临海郡', '孙吴', 257],
    ['朱崖郡', '孙吴', 242], ['平阳郡', '曹魏', 247],
  ];
  for (const [id, controller, joined] of joins) {
    for (let year = 229; year <= joined + 1; year++) assert.equal(ruler(id, year), controller, id + year);
  }
  assert.equal(provinceForFeature('建平郡', 259).laterNameOnly, true);
  assert.equal(provinceForFeature('建平郡', 260).laterNameOnly, false);
  for (const id of ['夷洲', '朱崖洲', '昌黎郡', '江夏郡-补片']) {
    assert.equal(ruler(id, 230), undefined);
    assert.ok(factionHoldForFeature(id, 230)?.note, id);
  }
  for (const id of ['辽东郡', '玄菟郡', '乐浪郡', '带方郡']) {
    assert.deepEqual([237, 238, 239].map(y => ruler(id, y)), ['公孙氏', undefined, '曹魏']);
    assert.ok(mapChanges.records.some(r => r.featureId === id && r.year === 238));
  }
  assert.equal(ruler('辽西郡', 238), '曹魏');
  assert.equal(ruler('昌黎郡', 238), undefined);
  assert.ok(reviewed230.localAccounts.some(r => r.featureId === '建平郡' && r.year === 250));
});

test('the Nan campaign and the two northern commanderies resolve at their own dates', () => {
  const features = [...baseMap.blocks, ...fragments.blocks];
  const rows = reviewedMapFactionTimeline(factionTimeline.records, features);
  const at = (id, y) => rows.find(r => r.blockId === id && r.startYear <= y && r.endYear >= y);
  const change = (id, y) => mapChanges.records.find(r => r.featureId === id && r.year === y);
  for (let y = 220; y <= 225; y++) {
    assert.equal(at('永昌郡', y)?.controller, '蜀汉');
    assert.ok(factionEvidenceForFeature('永昌郡', y)?.sources.length);
    assert.equal(change('永昌郡', y), undefined);
  }
  assert.match(factionEvidenceForFeature('永昌郡', 225).note, /吕凯.*云南/);
  for (const id of ['武都郡', '阴平郡']) {
    for (let y = 221; y < 229; y++) assert.equal(at(id, y)?.controller, '曹魏');
    assert.equal(at(id, 229), undefined);
    assert.match(change(id, 229).phases.map(p => p.summary).join(' '), /陈式.*郭淮.*蜀军取得/);
    assert.equal(at(id, 230)?.controller, '蜀汉');
  }
  assert.equal(at('阴平郡', 228).status, 'nominal-control');
  assert.equal(at('武都郡', 228).status, 'regional-influence');
  assert.equal(at('江夏郡', 226).controller, '孙吴');
  assert.equal(at('江夏郡-补片', 226), undefined);
  assert.match(change('江夏郡-补片', 226).phases[0].summary, /文聘/);
  assert.equal(at('建平郡', 220).controller, '孙吴');
  assert.ok(change('建平郡', 221) && change('建平郡', 222));
  assert.equal(at('建平郡', 223).controller, '孙吴');
  assert.equal(at('蕲春郡', 222)?.controller, '曹魏');
  assert.equal(at('蕲春郡', 223), undefined);
  assert.equal(change('蕲春郡', 223).handoverPlace, '蕲春郡治');
  assert.match(change('蕲春郡', 223).phases[1].summary, /贺齐.*晋宗/);
  for (let year = 224; year <= 279; year++) {
    const evidence = factionEvidenceForFeature('蕲春郡', year);
    assert.equal(at('蕲春郡', year)?.controller, '孙吴', String(year));
    assert.equal(evidence.status, 'nominal-control');
    assert.match(evidence.note, /西北边界待考/);
    assert.ok(evidence.sources.some(source => source.id === 'm208-s37'));
    assert.equal(change('蕲春郡', year), undefined);
  }
  const surrender = change('jin-280-317:蕲春郡', 280);
  assert.equal(surrender.handoverPlace, '蕲春、邾二县');
  assert.match(surrender.phases[1].summary, /孟泰.*降晋.*撤蕲春郡/);
});
