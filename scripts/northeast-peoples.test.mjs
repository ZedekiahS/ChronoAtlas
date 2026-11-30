import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { isNortheastBlock, northeastPeoples, northeastSources } from '../src/reader/northeastPeoples.ts';
import { chinaMapUrl, readChinaMapLocation } from '../src/reader/navigation.ts';
import { changesForMapYear, mapPeriodAt } from '../src/reader/publishedMapControl.ts';

const earlyBlock = '扶余、高句丽、挹娄、';
const lateBlock = `jin-280-317:${earlyBlock}`;

test('bookmarks retain the chosen people only for this region and period', () => {
  for (const [block, year] of [[earlyBlock, 184], [earlyBlock, 242], [lateBlock, 280]]) {
    for (const people of ['buyeo', 'goguryeo', 'yilou']) {
      const url = new URLSearchParams({ page: 'china', year: String(year), block, people });
      const state = readChinaMapLocation(url.toString());
      assert.equal(state.peopleId, people);
      assert.deepEqual(readChinaMapLocation(chinaMapUrl(state)), state);
    }
  }
  for (const [block, year, people] of [[earlyBlock, 220, 'other'], ['辽东郡', 242, 'goguryeo'], [lateBlock, 281, 'buyeo']]) {
    const url = new URLSearchParams({ page: 'china', year: String(year), block, people });
    const state = readChinaMapLocation(url.toString());
    assert.equal(state.peopleId, undefined);
    assert.equal(new URLSearchParams(chinaMapUrl({ ...state, peopleId: people })).has('people'), false);
  }
});

test('the combined region is readable through 280 without assigning a controller or marking an annual handover', () => {
  for (let year = 184; year <= 280; year++) {
    const id = year < 280 ? earlyBlock : lateBlock;
    assert.ok(isNortheastBlock(id, year), String(year));
    const period = mapPeriodAt(id, year);
    assert.equal(period.type, 'unresolved');
    assert.deepEqual(period.controllers, []);
    assert.equal(period.handoverPlace, undefined);
    assert.notEqual(changesForMapYear(year).get(id)?.kind, 'handover');
  }
  for (const [id, year] of [[earlyBlock, 183], [lateBlock, 281], ['辽东郡', 245], [null, 245]]) {
    assert.equal(isNortheastBlock(id, year), false);
  }
});

test('the three peoples have separate identities and dated entries cite original passages', () => {
  assert.deepEqual(Object.fromEntries(northeastPeoples.map(p => [p.id, p.name])), {
    buyeo: '扶余', goguryeo: '高句丽', yilou: '挹娄',
  });
  assert.equal(new Set(northeastPeoples.map(p => p.color)).size, 3);
  const sources = new Map(northeastSources.map(source => [source.id, source]));
  function checkPassages(refs) {
    assert.ok(refs.length > 0);
    for (const { sourceId, locator, excerpt } of refs) {
      const source = sources.get(sourceId);
      assert.ok(source?.title && locator && excerpt, sourceId);
      assert.equal(new URL(source.url).protocol, 'https:');
    }
  }
  for (const people of northeastPeoples) {
    assert.match(people.color, /^#[0-9a-f]{6}$/i);
    checkPassages(people.sourceRefs);
    for (const event of people.events) {
      assert.ok(Number.isInteger(event.year) && event.year >= 184 && event.year <= 280);
      checkPassages(event.sourceRefs);
    }
  }
  const goguryeo = northeastPeoples.find(people => people.id === 'goguryeo');
  assert.ok(goguryeo.events.some(event => event.year === 238 && /公孙渊/.test(event.title)));
  assert.ok(goguryeo.events.some(event => event.year === 242 && /西安平/.test(event.title)));
  const yilou = northeastPeoples.find(people => people.id === 'yilou');
  const embassy = yilou.events.find(event => event.year === 262 && /遣使/.test(event.title + event.summary));
  assert.ok(embassy && /肃慎/.test(embassy.title + embassy.summary));
  assert.ok(new Set(embassy.sourceRefs.map(ref => ref.sourceId)).size >= 2);
});

test('the map and sidebar offer three separate readings and follow the selected year', async t => {
  const server = await createServer({
    configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null },
  });
  t.after(() => server.close());
  const { default: Panel } = await server.ssrLoadModule('/src/reader/NortheastPeoplesPanel.tsx');
  const { default: MapLabels } = await server.ssrLoadModule('/src/reader/NortheastMapLabels.tsx');
  const labels = year => renderToStaticMarkup(createElement('svg', null, createElement(MapLabels, {
    center: [80, 8], scale: 1, year, selectedId: 'goguryeo', onSelect() {},
  })));
  const mapButtons = labels(242).match(/<g\b[^>]*role="button"[^>]*>[\s\S]*?<\/g>/g) ?? [];
  const render = (year, selectedId = null) => renderToStaticMarkup(createElement(Panel, { year, selectedId, onSelect() {} }));
  const overview = render(242);
  const buttons = overview.match(/<button\b[^>]*>[\s\S]*?<\/button>/g) ?? [];
  for (const people of northeastPeoples) {
    const marker = mapButtons.find(entry => entry.includes(`aria-label="阅读${people.name}`));
    assert.ok(marker?.includes(people.color), people.name);
    assert.ok(marker.includes(`aria-pressed="${people.id === 'goguryeo'}"`));
    const button = buttons.find(button => button.includes(`data-people-id="${people.id}"`));
    assert.ok(button?.includes(people.name) && button.includes(people.color), people.name);
    const detail = render(242, people.id);
    assert.match(detail, /返回合绘区/);
    assert.ok(detail.includes(people.summary) && detail.includes(people.geography), people.name);
    for (const other of northeastPeoples.filter(entry => entry.id !== people.id)) {
      assert.ok(!detail.includes(other.summary), other.name);
    }
    const passage = people.sourceRefs[0];
    const source = northeastSources.find(entry => entry.id === passage.sourceId);
    assert.ok(detail.includes(passage.excerpt) && detail.includes(passage.locator));
    assert.ok(detail.includes(source.url.replaceAll('&', '&amp;')));
  }
  const event = northeastPeoples.find(people => people.id === 'goguryeo').events.find(entry => entry.year === 242);
  assert.ok(labels(242).includes(event.title) && !labels(243).includes(event.title));
  assert.ok(overview.includes(event.title));
  assert.ok(!render(243).includes(event.title));
  const current = year => render(year, 'goguryeo').match(new RegExp(`aria-label="${year} 年纪事"[^>]*>([\\s\\S]*?)</section>`))[1];
  assert.ok(current(242).includes(event.summary));
  assert.ok(!current(243).includes(event.summary));
  assert.equal(render(281, 'goguryeo'), '');
});
