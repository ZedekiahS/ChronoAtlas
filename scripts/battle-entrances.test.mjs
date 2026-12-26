import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { loadEventSupplement } from './lib/event-supplement.mjs';
import { topicCampaigns, battleEntrances, battleInYear, battleMapResult, battleOfEvent, battleResultKeys, battleView, entranceOf, playbackDelay } from '../src/reader/battleSignposts.ts';
import { mapYearChanges } from '../src/reader/compiledMapControl.ts';
import { battleActs, jingzhouFromWalk, journeyEntry, journeyQuery, journeyYear, mainRoutes, readJourney } from '../src/reader/liuBeiItinerary.ts';
import { gaopingSources } from '../src/reader/gaopingSources.ts';
import { yearFirst } from '../src/reader/yearEvents.ts';

const supplementFile = new URL('../data/events-supplement.v1.json', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const table = read('../data/generated/china-map-control-annual.v1.json');
const annual = table.blocks;
const project = (lon, lat) => [(lon - 89) / 47 * 100, (55 - lat) / 39 * 80];

test('each map battle has one flag, opens on its first act and ends in the year of its last', () => {
  assert.deepEqual(battleEntrances.map(battle => battle.mode), ['guandu', 'red-cliffs', 'jingzhou', 'yiling', 'gaoping', 'shu-fall']);
  assert.deepEqual(topicCampaigns.map(battle => battle.mode).sort(), Object.keys(battleActs).sort());
  for (const battle of battleEntrances) {
    const { mode, from, year, end } = battle;
    const first = journeyEntry(mode);
    assert.equal(first.index, 0, mode);
    const last = { ...first, index: battleActs[mode] - 1 };
    assert.ok(from <= year && year <= end, mode);
    assert.equal(journeyYear(last), end, mode);
    assert.equal(readJourney(new URLSearchParams(journeyQuery({ ...last, index: last.index + 1 })), { year: end }), null, mode);
    for (let at = from; at <= end; at++) assert.equal(battleInYear(at), battle, `${mode} ${at}`);
    assert.equal(entranceOf(mode), battle);
    assert.ok(battle.question.zh && battle.question.en && battle.closing.zh && battle.closing.en, mode);
    assert.ok(battle.seats.length > 1, mode);
    const [x, y, width, height] = battleView(battle, project).split(' ').map(Number);
    const [siteX, siteY] = project(...battle.site);
    assert.ok(x < siteX && siteX < x + width && y < siteY && siteY < y + height, `${mode}: the field lies outside its view`);
  }
  assert.equal(battleInYear(210), undefined);
});

test('a place counts as won or lost only where the yearly map records a change during the battle', () => {
  for (const { mode, from, end, changes } of topicCampaigns) for (const { blocks, place } of changes) for (const id of blocks) {
    const periods = annual[id]?.periods;
    assert.ok(periods, `${mode}: ${id}`);
    const at = year => periods.find(period => period.startYear <= year && year <= period.endYear);
    const years = Array.from({ length: end - from + 1 }, (_, i) => at(from + i));
    const changed = years.some(period => period.type === 'changing' || period.handoverFrom)
      || at(from - 1).controllers.join() !== at(end).controllers.join();
    assert.ok(changed, `${mode}: ${place.zh} ${id}`);
  }
});

test('a place still hatched for the side that lost it names its new holder, as the next settled year does', () => {
  for (const { mode, end, changes } of topicCampaigns) for (const { blocks, place, holder } of changes) for (const id of blocks) {
    const at = year => annual[id].periods.find(period => period.startYear <= year && year <= period.endYear);
    const { handoverPlace, handoverFrom } = at(end);
    assert.equal(Boolean(holder), Boolean(handoverPlace), `${mode}: ${place.zh} ${id}`);
    if (!holder) continue;
    // In 228 these same three commanderies rallied to Shu and returned to Wei during one campaign.
    if (mode === 'qishan') {
      assert.equal(holder, '曹魏');
      assert.equal(handoverFrom, '曹魏');
      assert.deepEqual(at(227).controllers, [holder]);
      assert.equal(entranceOf(mode).changes.find(c => c.blocks.includes(id)).to.zh, '响应后复归魏');
    } else assert.notEqual(holder, handoverFrom, `${mode}: ${place.zh}`);
    const { controllers } = at(end + 1);
    if (controllers.length) assert.deepEqual(controllers, [holder], `${mode}: ${place.zh}`);
  }
});

const resultFor = battle => battleMapResult(battle, mapYearChanges(table, battle.end));

test('the two closing-map filters separate the fighting around Fancheng from other transfers in 219', () => {
  const result = resultFor(entranceOf('jingzhou'));
  const [battle, other] = battleResultKeys(result, true);
  assert.deepEqual(battle.ids, ['南郡', '宜都郡', '建平郡']);
  assert.deepEqual(new Set(other.ids), new Set(['南阳郡', '新城郡', '上庸郡', '汉中郡']));
  assert.match(battle.note, /易手后/);
  assert.match(other.note, /易手前/);
  for (const id of battle.ids) assert.equal(result.blocks.get(id).holder, '孙吴');
  assert.equal(result.blocks.has('汉中郡'), false);
  assert.equal(battleMapResult(undefined, mapYearChanges(table, 219)), undefined);
});

test('all eight closing maps count each annual transfer once, including campaigns that span years', () => {
  for (const [mode, total, overlap, other] of [
    ['guandu', 1, 1, 1], ['red-cliffs', 7, 1, 0], ['jingzhou', 3, 3, 4], ['hanzhong', 1, 1, 6],
    ['yiling', 2, 1, 1], ['qishan', 3, 3, 0], ['gaoping', 0, 0, 0], ['shu-fall', 22, 0, 1],
  ]) {
    const battle = entranceOf(mode);
    const result = resultFor(battle);
    const annualIds = [...mapYearChanges(table, battle.end)].filter(([, change]) => change.kind === 'handover').map(([id]) => id);
    if (!total) {
      assert.equal(result, undefined);
      assert.deepEqual(annualIds, []);
      continue;
    }
    assert.equal(result.blocks.size, total, mode);
    assert.equal(result.inBattle.size, overlap, mode);
    assert.equal(result.other.size, other, mode);
    assert.deepEqual([...result.inBattle, ...result.other].sort(), annualIds.sort(), mode);
    for (const id of result.other) assert.ok(!result.blocks.has(id), id);
    const keys = battleResultKeys(result, true);
    assert.equal(keys.length, other ? 2 : 1);
    assert.equal(Boolean(keys[0].note), Boolean(overlap));
    const province = battleResultKeys(result, false);
    assert.equal(province.length, 1);
    assert.equal(province[0].note, '');
    assert.deepEqual(province[0].ids, keys[0].ids);
  }
  const redCliffs = resultFor(entranceOf('red-cliffs'));
  assert.deepEqual([...redCliffs.inBattle], ['南郡']);
  assert.equal(redCliffs.blocks.get('长沙郡').holder, undefined);
  assert.deepEqual([...resultFor(entranceOf('shu-fall')).other], ['交趾郡']);
});

test('the playback stays longer in the year of a flag, unless the reader pressed play there', () => {
  for (const { year } of battleEntrances) {
    assert.ok(playbackDelay(year, 184) > playbackDelay(year - 2, 184), String(year));
    assert.equal(playbackDelay(year, year), playbackDelay(year - 2, 184), String(year));
  }
});

test('the coup of 249 reaches every copy of the database once, with excerpts that the battle also cites', () => {
  const supplement = loadEventSupplement(supplementFile);
  const id = 'china-249-gaoping-tombs';
  const other = { id: 'china-263-shu-han-conquered', startYear: 263, endYear: 263 };
  const earlier = { id: 'china-222-yiling', startYear: 222, endYear: 222 };
  const listed = supplement.events([earlier, other], 'zh');
  assert.deepEqual(listed.map(event => event.id), [earlier.id, id, other.id]);
  assert.equal(listed[1].title, '高平陵之变');
  assert.match(supplement.events([], 'en')[0].title, /Gaoping/);
  const own = [{ id, title: '库中已有', startYear: 249, endYear: 249 }];
  assert.equal(supplement.events(own, 'zh'), own);
  assert.deepEqual(supplement.importance({ records: [] }).records, [{ eventId: id, importance: 'major' }]);
  const held = { records: [{ eventId: id, importance: 'minor' }] };
  assert.deepEqual(supplement.importance(held).records, held.records);

  const cited = Object.values(gaopingSources).map(source => source.excerpt);
  const { evidence } = supplement.evidence(id, 'zh');
  assert.ok(evidence.length > 3);
  for (const { quote, url } of evidence) {
    assert.ok(cited.some(excerpt => excerpt === quote), quote);
    assert.match(url, /^https:/);
  }
  assert.equal(supplement.evidence('china-208-red-cliffs', 'zh'), null);
  assert.equal(supplement.graph(id, 'zh').event.title, '高平陵之变');
  assert.equal(battleOfEvent(id).mode, 'gaoping');
});

test('the three walks reach 襄樊 in 219, each in its own seat', () => {
  const found = mainRoutes.flatMap(mode => Array.from({ length: 20 }, (_, index) => ({ mode, index })))
    .map(cursor => [cursor, jingzhouFromWalk(cursor)]).filter(([, battle]) => battle);
  assert.deepEqual(found.map(([{ mode }, { side }]) => [mode, side]), [['core', 'liu'], ['cao-cao', 'cao'], ['sun-quan', 'sun']]);
  for (const [cursor] of found) assert.equal(journeyYear(cursor), 219, cursor.mode);
});

test('the list of a year opens with that year and goes on with the nearest', () => {
  const event = (id, startYear, endYear = startYear) => ({ id, startYear, endYear });
  const { inYear, around } = yearFirst([event('a', 214), event('b', 219, 220), event('c', 221), event('d', 222), event('e', 215, 217), event('f', 228)], 222);
  assert.deepEqual(inYear.map(({ id }) => id), ['d']);
  assert.deepEqual(around.map(({ id }) => id), ['c', 'b', 'e', 'f', 'a']);
  assert.deepEqual(yearFirst([event('b', 219, 220)], 220).around, []);
});

test('flags stand on the rail of China, and a card asks without telling how the battle ends', async () => {
  const vite = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'silent' });
  try {
    const { BattleFlags, BattleCard, BattleLanding } = await vite.ssrLoadModule('/src/reader/BattleEntrances.tsx');
    const noop = () => undefined;
    const rail = range => renderToStaticMarkup(createElement(BattleFlags, { year: 208, locale: 'zh', range, offset: () => 10, onSelect: noop }));
    assert.equal(rail({ start: 184, end: 280 }).match(/<button/g).length, 6);
    const flags = rail({ start: 193, end: 284 });
    assert.equal(flags.match(/aria-current="true"/g)?.length, 1);
    assert.doesNotMatch(flags, /<button[^>]*style="left:/);
    for (const battle of battleEntrances) {
      assert.ok(flags.includes('<span>' + battle.year + '</span><strong>' + battle.name.zh + '</strong>'));
    }
    assert.doesNotMatch(rail({ start: 280, end: 317 }), /<button/);
    for (const battle of battleEntrances) {
      const card = renderToStaticMarkup(createElement(BattleCard, { battle, year: battle.year, locale: 'zh', onEnter: noop, onLocate: noop }));
      assert.ok(card.includes(battle.question.zh) && card.includes('进入推演'), battle.mode);
      assert.ok(!card.includes(battle.closing.zh), battle.mode);
      const landing = renderToStaticMarkup(createElement(BattleLanding, { battle, locale: 'zh', onNext: noop, onReview: noop, onPlace: noop }));
      assert.ok(landing.includes(battle.closing.zh) && landing.includes(`${battle.end + 1}`), battle.mode);
      assert.equal(landing.includes('描金边'), battle.changes.length > 0, battle.mode);
    }
    const { default: Bar } = await vite.ssrLoadModule('/src/reader/BattleBar.tsx');
    const bar = extra => renderToStaticMarkup(createElement(Bar, {
      bar: { current: null }, cursor: { mode: 'gaoping', index: 3, side: 'yi' }, titles: ['一', '二', '三', '四'], playing: false, waiting: false,
      ready: true, inspecting: false, onPlay: noop, onGo: noop, onResume: noop, onExit: noop, ...extra }));
    assert.match(bar({}), /退出推演/);
    assert.match(bar({ onFinish: noop }), /回到年份地图/);
    assert.match(bar({ onFinish: noop, onReturn: noop }), /返回行迹/);
  } finally { await vite.close(); }
});
