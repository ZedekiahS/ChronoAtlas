import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { factionById, factionDisplayName, factionForReaderId, factionPredecessors, factionProvincialAppointments, factions, factionsForPersonPolity, factionSuccessions, factionSuccessors } from '../src/reader/factions.ts';
import { controlChanges, mapControllerName, reviewedFactionPalette } from '../src/reader/provinces.ts';
import redCliffs from '../data/reader-releases/red-cliffs-208-209.v2.json' with { type: 'json' };

const dataDir = new URL('../data/', import.meta.url);
const controlFiles = fs.readdirSync(dataDir).filter(name => /^china-(control|faction|map|block)-.*\.json$/.test(name) && name !== 'china-factions.v1.json');

function controllersIn(value, found = new Set()) {
  if (Array.isArray(value)) value.forEach(item => controllersIn(item, found));
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if ((key === 'controller' || key === 'handoverFrom') && typeof item === 'string') found.add(item);
      else if (key === 'handoverFromByFeature') Object.values(item).forEach(name => found.add(name));
      else if (key === 'controllers' && Array.isArray(item) && typeof item[0] === 'string') item.forEach(name => found.add(name));
      else controllersIn(item, found);
    }
  }
  return found;
}

test('every controller named by map control data is a faction with a color', () => {
  const missing = [];
  for (const name of controlFiles) {
    for (const controller of controllersIn(JSON.parse(fs.readFileSync(new URL(name, dataDir), 'utf8')))) {
      if (!factionById(controller)?.color) missing.push(name + ': ' + controller);
    }
  }
  assert.deepEqual(missing, []);
});

test('faction ids and slugs are unique, slugs are ASCII, and dated names do not overlap', () => {
  assert.equal(new Set(factions.map(f => f.id)).size, factions.length);
  assert.equal(new Set(factions.map(f => f.slug)).size, factions.length);
  for (const faction of factions) {
    assert.match(faction.slug, /^[a-z0-9-]+$/, faction.id);
    const names = [...(faction.names ?? [])].sort((a, b) => a.startYear - b.startYear);
    for (let i = 1; i < names.length; i++) assert.ok(names[i - 1].endYear < names[i].startYear, faction.id);
  }
});

test('successions connect known factions', () => {
  for (const row of factionSuccessions) {
    assert.ok(factionById(row.from), row.from);
    assert.ok(factionById(row.to), row.to);
    assert.ok(row.note.length > 0);
  }
  assert.deepEqual(factionSuccessors('曹操').map(row => [row.to, row.year]), [['曹魏', 220]]);
});

test('Yuan Shao appointed two provincial governors in his lifetime and was succeeded by Yuan Shang', () => {
  const appointments = factionProvincialAppointments.filter(row => row.from === '袁绍');
  assert.deepEqual(appointments.map(row => [row.to, row.province]).sort(), [['袁熙', '幽州'], ['袁谭', '青州']]);
  for (const row of appointments) {
    assert.match(row.timeLabel, /袁绍在世时/);
    assert.equal(factionPredecessors(row.to).some(link => link.from === '袁绍'), false);
  }
  const successors = factionSuccessors('袁绍');
  assert.deepEqual(successors.map(row => [row.to, row.relation, row.year]), [['袁尚', 'succession', 202]]);
  for (const row of [...appointments, ...successors]) {
    assert.ok(factionById(row.to));
    assert.ok(row.citations?.length);
    for (const citation of row.citations) {
      assert.ok(controlChanges.sources.some(source => source.id === citation.sourceId && source.url), citation.sourceId);
      assert.ok(citation.locator.trim());
    }
  }
});

test('display names follow the year without hard-coded rules', () => {
  assert.equal(factionDisplayName('孙吴', 195), '孙氏');
  assert.equal(factionDisplayName('孙吴', 201), '孙权');
  assert.equal(factionDisplayName('孙吴', 229), '孙吴');
  assert.equal(factionDisplayName('蜀汉', 220), '刘备');
  assert.equal(factionDisplayName('蜀汉', 221), '蜀汉');
  assert.equal(factionDisplayName('成汉', 305), '李雄（成都王）');
  assert.equal(factionDisplayName('成汉', 306), '成（李雄）');
  assert.equal(mapControllerName('曹操', 208), '曹操');
});

test('the shared palette uses faction colors for both map periods', () => {
  const palette = reviewedFactionPalette([]);
  for (const faction of factions) if (faction.color) assert.equal(palette.get(faction.id), faction.color);
});

test('the Jiangling garrisons resolve to the same factions and colors as the map', () => {
  const palette = reviewedFactionPalette([]);
  const mapIds = { 'cao-cao-force': '曹操', 'sun-quan-force': '孙吴' };
  for (const { factionId } of redCliffs.controls) {
    const faction = factionForReaderId(factionId);
    assert.equal(faction?.id, mapIds[factionId]);
    assert.ok(faction?.color);
    assert.equal(faction.color, palette.get(mapIds[factionId]));
  }
});

test('person polity text maps to factions in career order and reports unknown parts', () => {
  assert.deepEqual(factionsForPersonPolity('荆州刘表集团 / 曹操集团 / 曹魏').factions.map(f => f.id), ['刘表', '曹操', '曹魏']);
  assert.deepEqual(factionsForPersonPolity('刘备集团 / 蜀汉').factions.map(f => f.id), ['蜀汉']);
  assert.deepEqual(factionsForPersonPolity('汝南地方势力 / 曹操集团').unmatched, ['汝南地方势力']);
  assert.deepEqual(factionsForPersonPolity(null), { factions: [], unmatched: [] });
});

test('the late Eastern Han period label does not establish a personal affiliation', () => {
  assert.deepEqual(factionsForPersonPolity('东汉末 / 曹魏相关'), { factions: [], unmatched: ['东汉末', '曹魏相关'] });
  const mixed = factionsForPersonPolity('东汉末 / 曹魏');
  assert.deepEqual(mixed.factions.map(f => f.id), ['曹魏']);
  assert.deepEqual(mixed.unmatched, ['东汉末']);
  assert.deepEqual(factionsForPersonPolity('东汉朝廷').factions.map(f => f.id), ['东汉']);
});
