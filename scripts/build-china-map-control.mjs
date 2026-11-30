import fs from 'node:fs';
import { compileMapControl } from '../src/reader/mapControlAnnual.ts';
import { chinaMapControlDatasets, compiledMapControlUrl } from './lib/china-map-control-inputs.mjs';

// Rebuild after editing any data/china-control-*, china-faction-*, china-map-* or base timeline file.
// `--check` fails when the checked-in table is stale instead of writing it.
const table = compileMapControl(chinaMapControlDatasets());
const text = JSON.stringify(table) + '\n';
if (process.argv.includes('--check')) {
  // Compare content, not bytes: a Windows checkout may rewrite line endings.
  let current = null;
  try { current = JSON.parse(fs.readFileSync(compiledMapControlUrl, 'utf8')); } catch {}
  if (JSON.stringify(current) !== JSON.stringify(table)) {
    console.error('data/generated/china-map-control-annual.v1.json is stale. Run npm run build:map-control.');
    process.exit(1);
  }
  console.log('Compiled map control is up to date.');
} else {
  fs.writeFileSync(compiledMapControlUrl, text);
  const periods = Object.values(table.blocks).reduce((n, block) => n + block.periods.length, 0);
  console.log(`Wrote ${Object.keys(table.blocks).length} blocks, ${periods} periods, ${text.length} bytes.`);
}
