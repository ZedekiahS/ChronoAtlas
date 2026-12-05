import fs from 'node:fs';
import { compileRomeControl } from '../src/reader/romeMapControl.ts';

// Rebuild after editing data/rome-control-193-284.v1.json or data/rome-provinces-200.v1.json.
// `--check` fails when the checked-in table is stale instead of writing it.
const read = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), 'utf8'));
const provinces = read('../data/rome-provinces-200.v1.json').provinces.map((province) => province.id);
const table = compileRomeControl(read('../data/rome-control-193-284.v1.json'), provinces);
const outUrl = new URL('../data/generated/rome-map-control-annual.v1.json', import.meta.url);
const text = JSON.stringify(table) + '\n';
if (process.argv.includes('--check')) {
  let current = null;
  try { current = JSON.parse(fs.readFileSync(outUrl, 'utf8')); } catch {}
  if (JSON.stringify(current) !== JSON.stringify(table)) {
    console.error('data/generated/rome-map-control-annual.v1.json is stale. Run npm run build:rome-map-control.');
    process.exit(1);
  }
  console.log('Compiled Roman map control is up to date.');
} else {
  fs.writeFileSync(outUrl, text);
  const periods = Object.values(table.blocks).reduce((n, block) => n + block.periods.length, 0);
  console.log(`Wrote ${Object.keys(table.blocks).length} provinces, ${periods} periods, ${text.length} bytes.`);
}
