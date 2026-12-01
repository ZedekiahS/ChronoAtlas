import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { loadReaderReleases } from './lib/reader-releases.mjs';
import { focusedReadingView, publishedReadingRoutes, revealMapPoint, stepKey } from '../src/reader/readingRoutes.ts';

const catalog = loadReaderReleases(fileURLToPath(new URL('../data/reader-releases/', import.meta.url)));
const links = catalog.mapLinks();

test('map reading routes resolve each historical stop to its published place and year', () => {
  const routes = publishedReadingRoutes(links);
  assert.deepEqual(routes.map(route => route.steps.map(stepKey)), [
    ['199/下邳郡', '200/下邳郡', '200/河南尹', '201/汝南郡', '202/魏郡', '203/魏郡', '203/平原郡', '204/魏郡'],
    ['208/南郡', '209/南郡', '219/襄阳郡', '219/南郡', '221/建平郡', '222/宜都郡', '222/建平郡', '222/巴东郡'],
    ['263/汉中郡', '263/梓潼郡', '263/阴平郡', '263/蜀郡', '263/巴东郡'],
  ]);
  for (const { steps } of routes) for (const step of steps) {
    const { data: pack } = catalog.get(step.releaseId);
    const place = pack.places.find(place => place.id === step.placeId);
    assert.ok(pack.events.some(event => place.eventIds.includes(event.id) && event.startYear <= step.year && step.year <= event.endYear), stepKey(step));
  }
  assert.deepEqual(publishedReadingRoutes(null), []);
  const only = publishedReadingRoutes([{ featureId: '魏郡', year: 203, placeId: 'other-place', releaseId: 'replacement.v1' }]);
  assert.deepEqual(only.map(route => route.steps.map(step => [stepKey(step), step.placeId, step.releaseId])), [[['203/魏郡', 'other-place', 'replacement.v1']]]);
});

test('selecting a stop centers the destination and preserves a closer zoom', () => {
  assert.equal(focusedReadingView('0 0 100 80', [68, 50]), '46 32.4 44 35.2');
  assert.equal(focusedReadingView('10 10 20 16', [68, 50]), '58 42 20 16');
});

test('returning to the selected block preserves the viewport or pans to reveal it at the same zoom', () => {
  assert.equal(revealMapPoint('30 20 20 16', [42, 28]), '30 20 20 16');
  assert.equal(revealMapPoint('30 20 20 16', [68, 50]), '58 42 20 16');
});

test('route selector and sidebar offer the next published stop across releases and within a year', async () => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { ReadingRoutePicker, ReadingRouteNeighbors } = await server.ssrLoadModule('/src/reader/MapReadingRoutes.tsx');
    const props = { routes: publishedReadingRoutes(links), selected: '219/襄阳郡', onSelect() {} };
    const picker = renderToStaticMarkup(createElement(ReadingRoutePicker, props));
    assert.match(picker, /北方 · 从下邳到邺城/);
    assert.match(picker, /长江 · 从赤壁到夷陵/);
    assert.match(picker, /蜀汉灭亡 · 从汉中到永安/);
    assert.match(picker, /value="219\/襄阳郡" selected=""/);
    const around = selected => renderToStaticMarkup(createElement(ReadingRouteNeighbors, { ...props, selected }));
    assert.match(around('200/下邳郡'), /下一站 · 200 年 · 河南尹/);
    assert.match(around('219/襄阳郡'), /下一站 · 219 年 · 南郡/);
    assert.match(around('219/南郡'), /下一站 · 221 年 · 建平郡/);
    assert.doesNotMatch(around('222/巴东郡'), /下一站/);
    assert.match(around('263/梓潼郡'), /下一站 · 263 年 · 阴平郡/);
    assert.match(around('222/巴东郡'), /同一地块 · 263 年 · 巴东郡/);
    assert.match(around('263/巴东郡'), /同一地块 · 222 年 · 巴东郡/);
    assert.doesNotMatch(around('263/梓潼郡'), /同一地块/);
    assert.equal(around('219/魏郡'), '');
  } finally { await server.close(); }
});

test('place buttons follow annual events, garrisons and appointments for the current map block', async () => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { default: Panel } = await server.ssrLoadModule('/src/reader/MapReadingPanel.tsx');
    const { data: pack } = catalog.get(links.find(link => link.year === 208 && link.featureId === '南郡').releaseId);
    const render = (release, year, placeId) => renderToStaticMarkup(createElement(Panel, { release, year, placeId, trail: [], onTrailChange() {} }));
    assert.match(render(pack, 208, 'nanjun'), /看当阳长坂/);
    assert.doesNotMatch(render(pack, 209, 'nanjun'), /看当阳长坂/);
    assert.match(render(pack, 209, 'nanjun'), /看江陵/);
    const appointmentOnly = {
      ...pack, events: [], controls: [],
      appointments: pack.appointments.map(item => ({ ...item, placeId: 'jiangling' })),
    };
    assert.match(render(appointmentOnly, 209, 'nanjun'), /看江陵/);
    assert.doesNotMatch(render(appointmentOnly, 208, 'nanjun'), /看江陵/);
    assert.match(render(appointmentOnly, 209, 'jiangling'), /这一年的任官记载/);
  } finally { await server.close(); }
});
