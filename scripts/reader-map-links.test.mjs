import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { loadReaderReleases, createReaderReleaseHandler, validateReaderRelease } from './lib/reader-releases.mjs';
import { findMapPlaceMatches, readerLinkForBlock, readingTrailForBlock } from '../src/reader/navigation.ts';
import { factionForReaderId } from '../src/reader/factions.ts';

const releaseDir = new URL('../data/reader-releases/', import.meta.url);

test('a reading trail follows a block across years only within the same release and mapped place', () => {
  const origin = { block: '江夏郡', year: 208, trail: [{ kind: 'person', id: 'shared-id' }] };
  const links = [208, 209, 210, 211].map(year => ({
    featureId: '江夏郡', year, placeId: year === 211 ? 'xiakou' : 'jiangxia', releaseId: year === 210 ? 'other.v1' : 'jiangxia.v1',
  }));
  assert.deepEqual(readingTrailForBlock(null, origin, '江夏郡', 208), origin.trail);
  assert.deepEqual(readingTrailForBlock(links, origin, '江夏郡', 209), origin.trail);
  for (const year of [210, 211, 212]) assert.deepEqual(readingTrailForBlock(links, origin, '江夏郡', year), []);
  assert.deepEqual(readingTrailForBlock(links, origin, '南郡', 208), []);
});

test('the rendered sidebar reads names, navigation, garrisons and citations from the selected place and release', async () => {
  const real = JSON.parse(readFileSync(new URL('red-cliffs-208-209.v2.json', releaseDir), 'utf8'));
  const place = (id, name, parentId = null) => ({
    id, name, parentId, kind: parentId ? 'city' : 'commandery', eventIds: [], personIds: [],
  });
  const control = (id, placeId) => ({
    ...real.controls[0], id, placeId, year: 208, factionId: 'local', summary: id + '驻防', timeLabel: '本年',
    sourceRefs: [{ sourceId: 'local-source', locator: id + '段', excerpt: id + '原文' }],
  });
  const release = validateReaderRelease({
    ...real, id: 'jiangxia.v1', title: '江夏记载', scope: { ...real.scope, description: '夏口驻守的记载' },
    places: [place('jiangxia', '江夏'), place('xiakou', '夏口', 'jiangxia'), place('other', '别郡'), place('remote', '别城', 'other')],
    controls: [control('外郡', 'remote'), control('春季', 'xiakou'), control('冬季', 'xiakou')],
    sources: [{ ...real.sources[0], id: 'local-source', title: '本地史料', locator: '本地卷' }],
    factions: [{ id: 'local', name: '当地守方' }], events: [], people: [], appointments: [],
    map: { ...real.map, coverageNote: '夏口周边待考', timeNote: '分阶段记载', featureLinks: [{ featureId: '江夏郡', placeId: 'jiangxia' }] },
  });
  const server = await createServer({
    configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null },
  });
  try {
    const { default: Panel } = await server.ssrLoadModule('/src/reader/MapReadingPanel.tsx');
    const render = (pack, placeId, trail = []) => renderToStaticMarkup(createElement(Panel, {
      release: pack, placeId, year: 208, trail, onTrailChange() {},
    }));
    const root = render(release, 'jiangxia');
    for (const text of ['江夏', '看夏口', '夏口周边待考', '春季驻防', '冬季驻防']) assert.ok(root.includes(text), text);
    assert.doesNotMatch(root, /江陵|南郡|赤壁|外郡驻防/);
    const town = [{ kind: 'place', id: 'xiakou' }];
    assert.match(render(release, 'jiangxia', town), /回到江夏/);
    const faction = [...town, { kind: 'faction', id: 'local' }];
    const garrisons = render(release, 'jiangxia', faction);
    assert.match(garrisons, /春季驻防/);
    assert.match(garrisons, /冬季驻防/);
    assert.doesNotMatch(garrisons, /外郡驻防|别城|南郡|江陵/);
    const passage = render(release, 'jiangxia', [...faction, { kind: 'source', id: 'local-source', locator: '冬季段' }]);
    assert.match(passage, /冬季原文/);
    assert.doesNotMatch(passage, /春季原文|外郡原文/);
    assert.match(render(release, 'jiangxia', [{kind: 'event', id: 'missing'}]), /返回江夏/);
    const nanjun = render(real, 'nanjun');
    assert.match(nanjun, /看江陵/);
    assert.match(nanjun, /留曹仁、徐晃守江陵/);
    assert.match(nanjun, /周瑜驻军江陵/);
  } finally {
    await server.close();
  }
});

test('map search opens the published place and block for the map year, including historical names', () => {
  const links = loadReaderReleases(releaseDir.pathname.replace(/^\/([A-Za-z]:)/, '$1')).mapLinks();
  const blocks = ['梓潼郡', '蜀郡', '巴东郡', '汉中郡', '南海郡'].map(name => ({ block: { id: name, name }, displayName: name }));
  for (const [query, year, feature, label, place, release] of [
    ['剑阁', 263, '梓潼郡', '剑阁 · 梓潼郡', 'jiange', 'fall-of-shu-263.v1'],
    ['成都', 263, '蜀郡', '成都 · 蜀郡', 'chengdu', 'fall-of-shu-263.v1'],
    ['永安', 263, '巴东郡', '永安（鱼复） · 巴东郡', 'yongan', 'fall-of-shu-263.v1'],
    ['鱼复', 222, '巴东郡', '鱼复（永安） · 巴东郡', 'yufu', 'yiling-221-222.v1'],
    ['永安', 222, '巴东郡', '鱼复（永安） · 巴东郡', 'yufu', 'yiling-221-222.v1'],
    ['汉中', 263, '汉中郡', '汉中郡', 'hanzhong', 'fall-of-shu-263.v1'],
    ['梓潼', 263, '梓潼郡', '梓潼郡', 'jiange', 'fall-of-shu-263.v1'],
  ]) {
    assert.deepEqual(findMapPlaceMatches(query, year, blocks, links).map(match => [
      match.blockId, match.label, match.link.placeId, match.link.releaseId,
    ]), [[feature, label, place, release]]);
  }
  for (const query of ['剑阁', '成都', '永安']) assert.deepEqual(findMapPlaceMatches(query, 264, blocks, links), []);
  const [ordinary] = findMapPlaceMatches('南海', 263, blocks, links);
  assert.equal(ordinary.blockId, '南海郡');
  assert.equal(ordinary.link, undefined);
});

test('map links open each reading only on its published block and years', () => {
  const links = loadReaderReleases(releaseDir.pathname.replace(/^\/([A-Za-z]:)/, '$1')).mapLinks();
  assert.deepEqual(links.map(link => [link.featureId, link.year, link.releaseId, link.placeId]),
    [['南郡', 208, 'red-cliffs-208-209.v3', 'nanjun'], ['南郡', 209, 'red-cliffs-208-209.v3', 'nanjun'],
     ['下邳郡', 199, 'xiapi-199-200.v1', 'xiapi-commandery'], ['下邳郡', 200, 'xiapi-199-200.v1', 'xiapi-commandery'],
     ['庐江郡', 214, 'wancheng-214.v1', 'lujiang-commandery'],
     ['河南尹', 200, 'guandu-200-204.v1', 'henan'], ['汝南郡', 201, 'guandu-200-204.v1', 'runan'],
     ...[202, 203, 204].map(year => ['魏郡', year, 'guandu-200-204.v1', 'wei']),
     ['平原郡', 203, 'guandu-200-204.v1', 'pingyuan'],
     ['襄阳郡', 219, 'fancheng-jiangling-219.v1', 'xiangyang-commandery'], ['南郡', 219, 'fancheng-jiangling-219.v1', 'nanjun'],
     ...[221, 222].map(year => ['建平郡', year, 'yiling-221-222.v1', 'zigui']),
     ['宜都郡', 222, 'yiling-221-222.v1', 'yidu'], ['巴东郡', 222, 'yiling-221-222.v1', 'yufu'],
     ...[['汉中郡', 'hanzhong'], ['梓潼郡', 'jiange'], ['阴平郡', 'yinping'], ['蜀郡', 'chengdu'], ['巴东郡', 'yongan']]
       .map(([featureId, placeId]) => [featureId, 263, 'fall-of-shu-263.v1', placeId])]);
  for (const year of [198, 201]) assert.equal(readerLinkForBlock(links, '下邳郡', year), null);
  for (const year of [213, 215]) assert.equal(readerLinkForBlock(links, '庐江郡', year), null);
  assert.equal(readerLinkForBlock(links, '庐江郡-补片', 214), null);
  assert.equal(readerLinkForBlock(links, '南郡', 208)?.releaseId, 'red-cliffs-208-209.v3');
  assert.equal(readerLinkForBlock(links, '南郡', 210), null);
  assert.equal(readerLinkForBlock(links, '江夏郡', 208), null);
  assert.equal(readerLinkForBlock(null, '南郡', 208), null);
});

test('an opening event belongs to the mapped place and year in its active release', () => {
  const catalog = loadReaderReleases(releaseDir.pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  const links = catalog.mapLinks();
  for (const link of links) {
    const { data } = catalog.get(link.releaseId);
    const place = data.places.find(item => item.id === link.placeId);
    const event = data.events.find(item => place.eventIds.includes(item.id) && item.startYear <= link.year && link.year <= item.endYear);
    assert.equal(link.openingEventId, event?.id);
  }
  assert.equal(readerLinkForBlock(links, '汉中郡', 263).openingEventId, 'yang-an-and-two-cities');
  assert.equal(readerLinkForBlock(links, '庐江郡', 214).openingEventId, 'sun-quan-marches-on-wan');
});

test('Wancheng dates the capture, links its participants to passages, and limits control to the city', async t => {
  const catalog = loadReaderReleases(releaseDir.pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  const release = catalog.get('wancheng-214.v1').data;
  const city = release.places.find(p => p.id === 'wancheng');
  assert.equal(city.kind, 'city');
  assert.equal(city.parentId, 'lujiang-commandery');
  assert.deepEqual(release.map.polygonControls, []);
  assert.deepEqual(release.controls.map(phase => phase.factionId), ['cao-cao-force', 'sun-quan-force']);
  assert.ok(release.appointments.some(a => a.personId === 'lu-meng' && a.title === '庐江太守' && a.placeId === city.parentId));
  for (const phase of release.controls) {
    assert.equal(phase.placeId, city.id);
    assert.equal(phase.year, 214);
    assert.equal(phase.fullYearEstablished, false);
    assert.equal(phase.yearEndEstablished, false);
  }

  const server = await createServer({
    configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null },
  });
  t.after(() => server.close());
  const { default: Panel } = await server.ssrLoadModule('/src/reader/MapReadingPanel.tsx');
  const render = (...trail) => renderToStaticMarkup(createElement(Panel, {
    release, year: 214, placeId: city.parentId, trail, onTrailChange() {},
  }));

  const root = render();
  assert.match(root, /看皖城/);
  assert.ok(root.includes(release.map.coverageNote));
  assert.match(release.map.coverageNote, /整郡|全郡|各县/);
  assert.match(root, /北部|六县/);
  assert.match(render({ kind: 'place', id: city.id }), /回到庐江/);

  const events = release.events.filter(e => city.eventIds.includes(e.id) && e.startYear === 214 && e.endYear === 214);
  assert.ok(events.length > 0);
  const accounts = events.map(e => render({ kind: 'event', id: e.id })).join('');
  for (const term of ['五月', '闰月', '吴主传', '吕蒙传', '甘宁传']) assert.ok(accounts.includes(term), term);
  for (const name of ['孙权', '朱光', '吕蒙', '甘宁']) {
    const person = release.people.find(p => p.name === name);
    assert.ok(person && events.some(e => e.personIds.includes(person.id)), name);
    assert.ok(root.includes('>' + name + '<small>'), name);
    const milestone = person.milestones.find(m => m.year === 214 && events.some(e => e.id === m.eventId));
    const ref = milestone?.sourceRefs.find(r => r.excerpt);
    assert.ok(ref, name + ' needs a passage for the 214 event');
    const trail = { kind: 'person', id: person.id };
    assert.ok(render(trail).includes(ref.locator), name);
    const source = render(trail, { kind: 'source', id: ref.sourceId, locator: ref.locator });
    assert.ok(source.includes('<blockquote>' + ref.excerpt + '</blockquote>'), name);
    assert.match(source, /oldid=\d+/);
  }
});

test('Xiapi shows the current handover, people and passage while keeping Xiaopei outside the commandery', async () => {
  const catalog = loadReaderReleases(releaseDir.pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  const release = catalog.get('xiapi-199-200.v1').data;
  const [first, second] = release.events;
  assert.equal(first.nextId, second.id);
  assert.equal(second.previousId, first.id);
  assert.equal(release.places.find(p => p.id === 'xiaopei').parentId, null);
  assert.deepEqual(release.map.polygonControls, []);
  assert.deepEqual(release.controls.map(c => [c.year, c.placeId, factionForReaderId(c.factionId)?.id, c.fullYearEstablished]),
    [[199, 'xiapi-city', '蜀汉', false], [200, 'xiapi-city', '曹操', false]]);
  const server = await createServer({
    configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null },
  });
  try {
    const { default: Panel } = await server.ssrLoadModule('/src/reader/MapReadingPanel.tsx');
    const render = (year, trail = []) => renderToStaticMarkup(createElement(Panel, {
      release, placeId: 'xiapi-commandery', year, trail, onTrailChange() {},
    }));
    for (const [year, event, other, person, absent, excerpt] of [
      [199, first, second, '车胄', '曹操', '留關羽守下邳，而身還小沛。'],
      [200, second, first, '曹操', '车胄', '備將關羽屯下邳，復進攻之，羽降。'],
    ]) {
      const root = render(year);
      const phase = release.controls.find(c => c.year === year);
      assert.ok(root.indexOf(phase.summary) >= 0 && root.indexOf(phase.summary) < root.indexOf('其他年份的驻守记载'));
      assert.ok(root.includes(event.title) && !root.includes(other.title));
      assert.ok(root.includes('>' + person + '<small>') && !root.includes('>' + absent + '<small>'));
      const source = phase.sourceRefs[0];
      const detail = render(year, [{ kind: 'event', id: event.id }, { kind: 'source', id: source.sourceId, locator: source.locator }]);
      assert.ok(detail.includes('<blockquote>' + excerpt + '</blockquote>'));
      assert.ok(detail.includes('oldid='));
    }
    assert.ok(render(199, [{ kind: 'event', id: first.id }]).includes('小沛'));
    assert.doesNotMatch(render(199), /看小沛/);
    assert.match(render(200, [{ kind: 'event', id: second.id }]), /《关羽传》记曹操擒羽而归/);
  } finally {
    await server.close();
  }
});

test('a new release for another block needs no code change, only an index entry', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'reader-links-'));
  try {
    const base = JSON.parse(readFileSync(new URL('red-cliffs-208-209.v2.json', releaseDir), 'utf8'));
    const other = structuredClone(base);
    other.id = 'jiangxia-208-209.v1';
    other.title = '江夏测试';
    other.map.featureLinks = [{ featureId: '江夏郡', placeId: 'nanjun' }];
    const entries = [];
    for (const release of [base, other]) {
      const bytes = JSON.stringify(release);
      writeFileSync(path.join(dir, release.id + '.json'), bytes);
      entries.push({ id: release.id, file: release.id + '.json', sha256: createHash('sha256').update(bytes).digest('hex'), status: 'active' });
    }
    writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ format: 'chronoatlas-reader-release-index/1', releases: entries }));
    const catalog = loadReaderReleases(dir);
    assert.equal(readerLinkForBlock(catalog.mapLinks(), '江夏郡', 208)?.releaseId, 'jiangxia-208-209.v1');
    assert.equal(readerLinkForBlock(catalog.mapLinks(), '江夏郡', 210), null);
    assert.equal(readerLinkForBlock(catalog.mapLinks(), '南郡', 209)?.releaseId, 'red-cliffs-208-209.v2');

    let body;
    const response = { setHeader() {}, writeHead() {}, end(text) { body = JSON.parse(text); } };
    assert.equal(createReaderReleaseHandler(catalog)({ method: 'GET' }, response, new URL('http://x/api/reader/map-links'), '/api/reader/map-links'), true);
    assert.equal(body.links.length, 4);
  } finally {
    try { rmSync(dir, { recursive: true, force: true }); } catch {}
  }
});
