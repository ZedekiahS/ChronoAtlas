import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { focusPeriodForYear, focusRange } from '../src/reader/threeKingdomsPeriod.ts';

test('every focus year has both accounts, including the transitions in 235 and 280', () => {
  for (const region of ['china', 'rome']) {
    for (let year = focusRange.start; year <= focusRange.end; year++) {
      const phase = focusPeriodForYear(region, year);
      assert.ok(phase?.zh.every(Boolean) && phase?.en.every(Boolean), region + year);
    }
    for (const year of [183, 280.5, 293]) assert.equal(focusPeriodForYear(region, year), undefined);
  }
  for (const [year, title] of [[184, '安敦'], [193, '塞维鲁'], [217, '马克里努斯'], [220, '复位'], [234, '王朝末期'], [235, '三世纪危机'], [260, '分裂'], [274, '统一'], [280, '普罗布斯']]) {
    assert.ok(focusPeriodForYear('rome', year).zh[0].includes(title), String(year));
  }
  assert.match(focusPeriodForYear('china', 280).zh[0], /晋灭吴/);
});

test('the focused home pairs the selected year with two maps and keeps the full atlas accessible', async () => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { default: Home } = await server.ssrLoadModule('/src/reader/ThreeKingdomsHome.tsx');
    for (const locale of ['zh','en']) {
      const html = renderToStaticMarkup(createElement(Home, { initialYear: 280, locale, geography: null,
        anchors: { china: {}, rome: {} }, onOpen() {}, onBrowseAll() {} }));
      assert.match(html, /min="184" max="280" value="280"/);
      for (const expected of locale === 'zh' ? ['晋灭吴','普罗布斯','全部时期','进入中国地图','进入罗马地图'] : ['Jin conquers Wu','Probus','All periods','Open map of China','Open map of Rome']) assert.ok(html.includes(expected), expected);
      assert.match(html, /<details[^>]*><summary>[^<]*[\s\S]*293/);
    }
  } finally { await server.close(); }
});
