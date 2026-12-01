import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { focusPeriodForYear, focusRange, focusYears } from '../src/reader/threeKingdomsPeriod.ts';

test('the comparison covers 193 through 284, including imperial succession after the fall of Wu', () => {
  assert.deepEqual(focusRange, { start: 193, end: 284 });
  assert.equal(focusYears[0], 193);
  assert.equal(focusYears.at(-1), 284);
  assert.ok(focusYears.every(year => year >= 193 && year <= 284));
  for (const region of ['china', 'rome']) {
    for (let year = focusRange.start; year <= focusRange.end; year++) {
      const phase = focusPeriodForYear(region, year);
      assert.ok(phase?.zh.every(Boolean) && phase?.en.every(Boolean), region + year);
    }
    for (const year of [184, 192, 280.5, 285, 293]) assert.equal(focusPeriodForYear(region, year), undefined);
  }
  for (const [year, title] of [[193, '塞维鲁'], [217, '马克里努斯'], [220, '复位'], [234, '王朝末期'], [235, '三世纪危机'], [260, '分裂'], [274, '统一'], [280, '普罗布斯'], [281, '普罗布斯'], [282, '卡鲁斯即位'], [283, '两子'], [284, '戴克里先']]) {
    assert.ok(focusPeriodForYear('rome', year).zh[0].includes(title), String(year));
  }
  assert.match(focusPeriodForYear('china', 280).zh[0], /晋灭吴/);
  for (const year of [281, 282, 283, 284]) assert.match(focusPeriodForYear('china', year).zh[0], /西晋统一/);
});

test('the focused home pairs the selected year with two maps and keeps the full atlas accessible', async () => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { default: Home } = await server.ssrLoadModule('/src/reader/ThreeKingdomsHome.tsx');
    for (const locale of ['zh','en']) {
      const renderYear = initialYear => renderToStaticMarkup(createElement(Home, { initialYear, locale, geography: null,
        anchors: { china: {}, rome: {} }, onOpen() {}, onBrowseAll() {} }));
      const html = renderYear(280);
      assert.match(html, /min="193" max="284" value="280"/);
      assert.match(html, /193–284/);
      assert.doesNotMatch(html, /184–280/);
      assert.match(renderYear(184), /min="193" max="284" value="193"/);
      assert.match(renderYear(284), locale === 'zh' ? /戴克里先即位/ : /Diocletian&#x27;s accession/);
      for (const expected of locale === 'zh' ? ['晋灭吴','普罗布斯','全部时期','进入中国地图','进入罗马地图'] : ['Jin conquers Wu','Probus','All periods','Open map of China','Open map of Rome']) assert.ok(html.includes(expected), expected);
      assert.match(html, /<details[^>]*><summary>[^<]*[\s\S]*293/);
    }
  } finally { await server.close(); }
});
