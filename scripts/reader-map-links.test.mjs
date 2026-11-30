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
import { readerLinkForBlock, readingTrailForBlock } from '../src/reader/navigation.ts';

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

test('map links send 南郡 208–209 to the latest active release', () => {
  const links = loadReaderReleases(releaseDir.pathname.replace(/^\/([A-Za-z]:)/, '$1')).mapLinks();
  assert.deepEqual(links.map(link => [link.featureId, link.year, link.releaseId, link.placeId]),
    [['南郡', 208, 'red-cliffs-208-209.v2', 'nanjun'], ['南郡', 209, 'red-cliffs-208-209.v2', 'nanjun']]);
  assert.equal(readerLinkForBlock(links, '南郡', 208)?.releaseId, 'red-cliffs-208-209.v2');
  assert.equal(readerLinkForBlock(links, '南郡', 210), null);
  assert.equal(readerLinkForBlock(links, '江夏郡', 208), null);
  assert.equal(readerLinkForBlock(null, '南郡', 208), null);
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
