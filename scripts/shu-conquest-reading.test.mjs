import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { factionForReaderId } from '../src/reader/factions.ts';
import { readerLinkForBlock, readingTrailForBlock } from '../src/reader/navigation.ts';
import { loadReaderReleases } from './lib/reader-releases.mjs';

const catalog = loadReaderReleases(fileURLToPath(new URL('../data/reader-releases/', import.meta.url)));
const links = catalog.mapLinks();
const releaseId = 'fall-of-shu-263.v1';

test('the Shu reading appears in 263, and revisiting Yongan opens its new story at the local place', () => {
  const release = catalog.get(releaseId).data;
  for (const { featureId } of release.map.featureLinks) {
    for (const year of [262, 264]) assert.notEqual(readerLinkForBlock(links, featureId, year)?.releaseId, releaseId);
  }
  const origin = readerLinkForBlock(links, '巴东郡', 222);
  assert.equal(origin.releaseId, 'yiling-221-222.v1');
  const oldPlace = catalog.get(origin.releaseId).data.places.find(place => place.id === origin.placeId);
  assert.match(oldPlace.name, /鱼复/);
  const current = readerLinkForBlock(links, '巴东郡', 263);
  assert.equal(current.releaseId, releaseId);
  assert.deepEqual(readingTrailForBlock(links, {
    block: '巴东郡', year: 222, trail: [{ kind: 'event', id: oldPlace.eventIds[0] }],
  }, '巴东郡', 263), []);
});

test('the Shu reader distinguishes captured places from the cities still holding out and uses the map colors', () => {
  const release = catalog.get(releaseId).data;
  const garrisons = new Map();
  for (const phase of release.controls) {
    const mapFaction = factionForReaderId(phase.factionId);
    assert.ok(mapFaction?.color, 'Missing map color for ' + phase.factionId);
    const readerFaction = release.factions.find(row => row.id === phase.factionId);
    assert.equal(mapFaction.id, readerFaction.name);
    const phases = garrisons.get(phase.placeId) ?? [];
    phases.push(mapFaction.id);
    garrisons.set(phase.placeId, phases);
  }
  for (const id of ['yangan', 'chengdu']) assert.deepEqual(garrisons.get(id), ['蜀汉', '曹魏'], id);
  for (const id of ['hancheng', 'lecheng', 'yongan']) assert.deepEqual(garrisons.get(id), ['蜀汉'], id);
  assert.equal(release.places.find(place => place.id === 'jiange').kind, 'site');
  assert.ok(!garrisons.has('jiange'));
  assert.deepEqual(release.map.polygonControls, []);
});

test('each 263 map stop opens its own participants, events and cited passages in the sidebar', async t => {
  const release = catalog.get(releaseId).data;
  const server = await createServer({
    configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null },
  });
  t.after(() => server.close());
  const { default: Panel } = await server.ssrLoadModule('/src/reader/MapReadingPanel.tsx');
  const render = (placeId, ...trail) => renderToStaticMarkup(createElement(Panel, {
    release, year: 263, placeId, trail, onTrailChange() {},
  }));
  const stops = [
    ['汉中郡', 'yang-an-and-two-cities', '钟会'],
    ['梓潼郡', 'hold-jiange', '姜维'],
    ['梓潼郡', 'order-reaches-jiangwei', '姜维'],
    ['阴平郡', 'yinping-to-jiangyou', '邓艾'],
    ['蜀郡', 'chengdu-surrenders', '刘禅'],
    ['巴东郡', 'luoxian-holds-yongan', '罗宪'],
  ];
  for (const [block, eventId, name] of stops) {
    const link = readerLinkForBlock(links, block, 263);
    const root = render(link.placeId);
    const mapPlace = release.places.find(place => place.id === link.placeId);
    const returnLabel = '回到地图 · 263 年 · ' + mapPlace.name;
    assert.ok(root.includes(returnLabel), block + ' should have a named map return');
    const event = release.events.find(row => row.id === eventId);
    const person = release.people.find(row => row.name === name);
    assert.ok(root.includes('年</small>' + event.title + '</span>'), block + ' should link to ' + event.title);
    assert.ok(root.includes('>' + name + '<small>'), block + ' should link to ' + name);
    assert.ok(event.personIds.includes(person.id));
    const milestone = person.milestones.find(row => row.year === 263 && row.eventId === event.id);
    assert.ok(milestone, name + ' should link back to ' + event.title);

    for (const [panel, refs] of [
      [{ kind: 'event', id: event.id }, event.sourceRefs],
      [{ kind: 'person', id: person.id }, milestone.sourceRefs],
    ]) {
      const ref = refs.find(row => row.excerpt);
      assert.ok(ref, name + ' at ' + block + ' needs a readable passage');
      const detail = render(link.placeId, panel);
      assert.ok(detail.includes(returnLabel), panel.kind + ' should return to ' + block);
      assert.ok(detail.includes(ref.locator), ref.locator);
      const source = render(link.placeId, panel, { kind: 'source', id: ref.sourceId, locator: ref.locator });
      assert.ok(source.includes(returnLabel), 'the source should return to ' + block);
      assert.ok(source.includes('<blockquote>' + ref.excerpt + '</blockquote>'), ref.locator);
      assert.match(source, /<a class="reader-original" href="https:\/\//);
    }
  }
});
