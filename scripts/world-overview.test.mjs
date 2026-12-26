import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import data from "../data/overview-periods-to-1644.json" with { type: "json" };
import china from "../data/generated/china-map-control-annual.v1.json" with { type: "json" };
import rome from "../data/generated/rome-map-control-annual.v1.json" with { type: "json" };
import { getOverviewTimelineEra, overviewMapAvailable, tickToYear, yearToTick } from "../src/reader/worldTimeline.ts";

const hasMap = (id, year) => overviewMapAvailable(id, year, china.years, rome.years);

test("overview follows dated regional eras independently of the annual map coverage", () => {
  const timeline = id => data.regionTimelines.find(t => t.id === id);
  assert.equal(getOverviewTimelineEra(timeline("china"), 208).title, "汉末三国");
  assert.equal(getOverviewTimelineEra(timeline("china"), 280).title, "西晋统一与崩溃");
  assert.equal(getOverviewTimelineEra(timeline("china"), 687).title, "唐帝国");
  assert.match(getOverviewTimelineEra(timeline("central-asia"), 687).title, /突厥/);
  assert.match(getOverviewTimelineEra(timeline("rome"), 687).title, /希拉克略/);
  assert.equal(getOverviewTimelineEra(timeline("rome"), -900), null);
  for (const [region, first, last] of [["china", 184, 317], ["rome", 193, 284]]) {
    for (const year of [first, 208, last]) assert.ok(hasMap(region, year));
    for (const year of [first - 1, last + 1, 687]) assert.ok(!hasMap(region, year));
  }
  assert.ok(!hasMap("central-asia", 208));
});

test("the world ruler places 1 CE directly after 1 BCE and round-trips every historical year", () => {
  assert.equal(tickToYear(yearToTick(-1) + 1), 1);
  assert.equal(tickToYear(yearToTick(1) - 1), -1);
  for (let year = data.range[0]; year <= data.range[1]; year++) {
    if (year !== 0) assert.equal(tickToYear(yearToTick(year)), year);
  }
});

test("overview offers the featured topic, the period chooser and only the selected region's available map", async () => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, ws: false, watch: null } });
  try {
    const { default: Home } = await server.ssrLoadModule("/src/reader/WorldOverview.tsx");
    const render = (year, timelineId, status = "ready") => renderToStaticMarkup(createElement(Home, {
      year, timelineId, status, locale: "zh", periods: data.periods, timelines: data.regionTimelines, anchors: data.globalAnchors,
      period: data.periods.findLast(p => p.startYear <= year && p.endYear >= year),
      min: data.range[0], max: data.range[1], position: () => null, hasMap,
      outlines: { viewBox: "0 0 100 50", land: "M0 0H100V50H0Z",
        paths: { china: "M70 10H90V30H70Z", rome: "M10 10H30V30H10Z", "central-asia": "M40 10H60V30H40Z" } },
    }));
    const home = render(208, "china");
    assert.match(home, /8 场战役推演 · 3 条人物行迹/);
    assert.doesNotMatch(render(208, "rome"), /战役推演/);
    assert.doesNotMatch(render(687, "china"), /战役推演/);
    assert.match(home, /世界总览/);
    assert.match(home, /进入中国地图/);
    assert.match(home, /进入专题/);
    assert.match(home, /选择时期/);
    assert.match(home, /<path [^>]*data-region="china"[^>]*role="button"[^>]*aria-label="进入 208 年中国地图"[^>]*tabindex="0"/i);
    assert.match(home, /<path [^>]*data-region="rome"[^>]*aria-label="进入 208 年罗马地图"/);
    assert.match(home, /<path [^>]*data-region="central-asia"[^>]*aria-label="查看 208 年中亚/);
    assert.doesNotMatch(render(-900, "china"), /data-region="rome"/);
    assert.doesNotMatch(render(208, "china", "loading"), /data-region=/);
    for (const timeline of data.regionTimelines) {
      for (const era of timeline.eras) assert.ok(home.includes(era.title), era.title);
    }
    assert.match(render(208, "rome"), /进入罗马地图/);
    assert.doesNotMatch(render(208, "central-asia"), /进入(中国|罗马)地图/);
    const tang = render(687, "china");
    assert.match(tang, /687 年的世界/);
    assert.match(tang, /aria-label="查看 687 年中国 · 唐帝国"/);
    assert.doesNotMatch(tang, /aria-label="进入 687 年/);
    assert.doesNotMatch(tang, /进入(中国|罗马)地图/);
    assert.match(render(208, "china", "loading"), /正在读取世界时间轴/);
    assert.match(render(208, "china", "error"), /时间轴暂不可用/);
  } finally { await server.close(); }
});
