// Writes the Chinese titles in data/rome-event-titles-zh.v1.json into the zh rows of event_i18n and
// historical_event_i18n in db/seeds, which still carried the English title. Edits only those rows,
// so the seed files keep their order and the diff stays one line per title.
// Usage: node scripts/apply-rome-event-titles-zh.mjs [--check]
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDir = path.join(rootDir, "db", "seeds");
const { titles } = JSON.parse(await readFile(path.join(rootDir, "data", "rome-event-titles-zh.v1.json"), "utf8"));
const check = process.argv.includes("--check");
const sql = value => "'" + value.replaceAll("'", "''") + "'";
const rowPattern = /^(INSERT (?:OR REPLACE )?INTO "(?:event_i18n|historical_event_i18n)" \([^)]*\) VALUES \()('(?:[^']|'')*'), 'zh', ('(?:[^']|'')*')/;

const seen = new Map(Object.keys(titles).map(id => [id, 0]));
let changed = 0;
for (const name of (await readdir(seedDir)).filter(file => /\.part-\d+\.sql$/.test(file)).sort()) {
  const file = path.join(seedDir, name);
  const lines = (await readFile(file, "utf8")).split("\n");
  let fileChanged = false;
  for (let i = 0; i < lines.length; i++) {
    const match = rowPattern.exec(lines[i]);
    if (!match) continue;
    const id = match[2].slice(1, -1).replaceAll("''", "'");
    if (!(id in titles)) continue;
    seen.set(id, seen.get(id) + 1);
    const title = sql(titles[id]);
    if (match[3] === title) continue;
    lines[i] = match[1] + match[2] + ", 'zh', " + title + lines[i].slice(match[0].length);
    fileChanged = true;
    changed++;
  }
  if (fileChanged && !check) await writeFile(file, lines.join("\n"));
}
const missing = [...seen].filter(([, count]) => count === 0).map(([id]) => id);
if (missing.length) throw new Error("No zh seed row for: " + missing.join(", "));
if (check && changed) {
  console.error(`${changed} zh title rows differ from data/rome-event-titles-zh.v1.json`);
  process.exit(1);
}
console.log(check ? `All ${seen.size} Rome zh titles are in the seeds.` : `Updated ${changed} zh title rows for ${seen.size} Rome events.`);
