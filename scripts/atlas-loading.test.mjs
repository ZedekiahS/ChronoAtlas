import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { pageResources } from '../src/reader/pageResources.ts';
import { chinaMapTimelinePeriods, timelineRange } from '../src/reader/timelinePeriods.ts';
import { mapPlaybackRange } from '../src/reader/publishedMapControl.ts';

test('the home and topic pages need no detailed catalog or map, even after leaving terrain mode', () => {
  assert.deepEqual(pageResources('home', 'terrain'), {
    needsIndex: false, needsChinaBlocks: false, needsPhysical: false, needsSources: false,
  });
  assert.deepEqual(timelineRange(chinaMapTimelinePeriods), mapPlaybackRange);
});

test('place links can load a map directly, and only the physical and 3D modes read relief data', () => {
  for (const page of ['places', 'place-detail', 'event-detail', 'china']) {
    assert.equal(pageResources(page, 'political').needsChinaBlocks, true);
    assert.equal(pageResources(page, 'political').needsPhysical, false);
  }
  for (const mode of ['terrain', 'three-d']) {
    assert.equal(pageResources('china', mode).needsPhysical, true);
    assert.equal(pageResources('rome', mode).needsPhysical, false);
    assert.equal(pageResources('rome', mode).needsChinaBlocks, false);
  }
  assert.equal(pageResources('china', 'commandery').needsPhysical, false);
  assert.equal(pageResources('people', 'political').needsIndex, true);
  assert.equal(pageResources('events', 'political').needsIndex, true);
  assert.equal(pageResources('evidence', 'political').needsSources, true);
});

test('the production entry and Rome map do not pull in Chinese map evidence through shared imports', async () => {
  const { output } = await build({
    root: fileURLToPath(new URL('../', import.meta.url)), configFile: false,
    plugins: [react()], logLevel: 'error', build: { write: false },
  });
  const chunks = output.filter(file => file.type === 'chunk');
  // Follow static imports too. A shared helper once caused Rome to load all the Chinese sources.
  function modulesFor(entry) {
    assert.ok(entry, 'missing production entry');
    const graph = new Set([entry]);
    for (const chunk of graph) {
      for (const name of chunk.imports) {
        const child = chunks.find(item => item.fileName === name);
        if (child) graph.add(child);
      }
    }
    return [...graph].flatMap(chunk => Object.keys(chunk.modules)).join('\n');
  }
  const home = modulesFor(chunks.find(chunk => chunk.isEntry));
  const rome = modulesFor(chunks.find(chunk => chunk.facadeModuleId?.endsWith('/RomeProvinceMap.tsx')));
  const china = modulesFor(chunks.find(chunk => chunk.facadeModuleId?.endsWith('/chinaMapRuntime.ts')));
  assert.doesNotMatch(home, /map-control-annual|china-control-warlords|three\.module\.js/);
  assert.doesNotMatch(rome, /china-map-control-annual|china-control-warlords/);
  assert.match(rome, /rome-map-control-annual/);
  assert.doesNotMatch(china, /rome-map-control-annual/);
  assert.match(china, /china-map-control-annual/);
});