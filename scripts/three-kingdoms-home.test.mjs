import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { focusPeriodForYear, focusRange, focusYears } from '../src/reader/threeKingdomsPeriod.ts';
import { loadReaderReleases } from './lib/reader-releases.mjs';
import { battleEntrances } from '../src/reader/battleSignposts.ts';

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
        outlines: { viewBox: '0 0 100 50', land: 'M0 0H100V50H0Z', paths: { china: 'M70 10H90V30H70Z', rome: 'M10 10H30V30H10Z' } },
        anchors: { china: {}, rome: {} }, readingLinks: null, onOpenReading() {}, onOpen() {}, onBrowseAll() {} }));
      const html = renderYear(280);
      assert.match(html, /min="193" max="284" value="280"/);
      assert.match(html, /193–284/);
      assert.match(html, /<path [^>]*data-region="china"[^>]*aria-label="[^"]*280/);
      assert.match(html, /<path [^>]*data-region="rome"[^>]*aria-label="[^"]*280/);
      assert.doesNotMatch(html, /184–280/);
      assert.match(renderYear(184), /min="193" max="284" value="193"/);
      assert.match(renderYear(284), locale === 'zh' ? /戴克里先即位/ : /Diocletian&#x27;s accession/);
      for (const expected of locale === 'zh' ? ['晋灭吴','普罗布斯','全部时期','进入中国地图','进入罗马地图'] : ['Jin conquers Wu','Probus','All periods','Open map of China','Open map of Rome']) assert.ok(html.includes(expected), expected);
      assert.match(html, /<details[^>]*><summary>[^<]*[\s\S]*293/);
    }
  } finally { await server.close(); }
});

test('the topic separates eight campaigns from three walks, sharing 219 between Hanzhong and Fan', async () => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { default: Home } = await server.ssrLoadModule('/src/reader/ThreeKingdomsHome.tsx');
    const render = initialYear => renderToStaticMarkup(createElement(Home, { initialYear, locale: 'zh', readingLinks: null,
      geography: null, anchors: { china: {}, rome: {} } }));
    const away = render(214);
    assert.match(away, /看 214 年地图/);
    assert.doesNotMatch(away, /当年战役|进入推演|上次推演/);
    const battles = away.split('aria-labelledby="battle-list-title"')[1].split('</section>')[0];
    const walks = away.split('aria-labelledby="walk-list-title"')[1].split('</section>')[0];
    assert.equal(battles.match(/<button/g).length, 8);
    assert.match(render(228), /aria-current="true" aria-label="诸葛亮第一次北伐 · 推演"/);
    assert.ok(battles.includes('汉中之战'));
    for (const year of [215, 216, 217, 218]) assert.match(render(year), /aria-current="true" aria-label="汉中之战 · 推演"/);
    assert.match(render(219), /同年 · 汉中之战/);
    assert.equal(walks.match(/<button/g).length, 3);
    for (const name of ['刘备', '孙权', '曹操']) assert.ok(walks.includes(name + '行迹'));
    for (const battle of battleEntrances) {
      assert.ok(battles.includes(battle.title.zh));
      for (let year = battle.from; year <= battle.end; year++) {
        const page = render(year);
        const focus = page.split('<section class="period-focus-entry china">')[1].split('</section>')[0];
        assert.ok(focus.includes(year === battle.year ? '当年战役' : '相关战役'));
        assert.ok(focus.includes('进入推演') && focus.includes(battle.question.zh), String(year));
        assert.ok(!focus.includes(battle.closing.zh));
        assert.equal(page.match(/aria-current="true"/g)?.length, 1);
        assert.ok(page.includes('aria-current="true" aria-label="' + battle.title.zh + '"'));
      }
    }
  } finally { await server.close(); }
});

test('the China year card offers only its published opening stop for Wancheng and the fall of Shu', async () => {
  const links = loadReaderReleases(fileURLToPath(new URL('../data/reader-releases/', import.meta.url))).mapLinks();
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { default: Home } = await server.ssrLoadModule('/src/reader/ThreeKingdomsHome.tsx');
    const render = (initialYear, locale, readingLinks) => renderToStaticMarkup(createElement(Home, { initialYear, locale, readingLinks,
      geography: null, anchors: { china: {}, rome: {} }, onOpenReading() {}, onOpen() {}, onBrowseAll() {} }));
    for (const [year, block, zh, en] of [[214, '庐江郡', '读皖城', 'Read the capture of Wancheng'], [263, '汉中郡', '读魏灭蜀', 'Read the fall of Shu']]) {
      const otherStops = links.filter(link => link.year !== year || link.featureId !== block);
      for (const [locale, label] of [['zh', zh], ['en', en]]) {
        const page = render(year, locale, links);
        const china = page.split('<section class="period-focus-entry china">')[1].split('</section>')[0];
        assert.ok(china.includes(label));
        assert.equal(page.split(label).length, 2);
        assert.ok(!render(year, locale, otherStops).includes(label));
        for (const adjacent of [year - 1, year + 1]) assert.ok(!render(adjacent, locale, links).includes(label));
      }
    }
    assert.ok(!render(263, 'zh', null).includes('读魏灭蜀'));
  } finally { await server.close(); }
});

test('home story covers follow published map stops and the comparison slider keeps its endpoints', async () => {
  const links = loadReaderReleases(fileURLToPath(new URL('../data/reader-releases/', import.meta.url))).mapLinks();
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { default: Home } = await server.ssrLoadModule('/src/reader/ThreeKingdomsHome.tsx');
    const render = (initialYear, readingLinks) => renderToStaticMarkup(createElement(Home, {
      initialYear, locale: 'zh', geography: null, anchors: { china: {}, rome: {} }, readingLinks,
      onOpenReading() {}, onOpen() {}, onBrowseAll() {}, onYearChange() {},
    }));
    const start = render(193, links);
    assert.match(start, /aria-label="上一年" disabled=""/);
    assert.match(render(284, links), /aria-label="下一年" disabled=""/);
    assert.equal(start.match(/class="atlas-cover /g)?.length, 4);
    for (const [year, block, story] of [[200, '河南尹', '官渡之战'], [208, '南郡', '赤壁之战'], [222, '宜都郡', '夷陵之战'], [263, '汉中郡', '魏灭蜀']]) {
      assert.ok(start.includes('<strong>' + story + '</strong>'));
      assert.ok(render(year, links).includes('读' + story));
      const remaining = links.filter(link => link.year !== year || link.featureId !== block);
      assert.ok(!render(year, remaining).includes('<strong>' + story + '</strong>'));
    }
    assert.ok(!render(208, null).includes('class="atlas-cover '));
  } finally { await server.close(); }
});
