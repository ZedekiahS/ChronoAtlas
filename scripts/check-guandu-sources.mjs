// node --no-warnings scripts/check-guandu-sources.mjs [--db=db/chronoatlas.sqlite]
import assert from "node:assert/strict";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { guanduSources } from "../src/reader/guanduSources.ts";

// In this transcription Pei's notes use 【】, may nest, and can start
// in a preceding passage. Keep the outermost heading for the attribution.
function layerBefore(text) {
  let depth = 0, start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "【" && depth++ === 0) start = i + 1;
    if (text[i] === "】" && depth > 0) depth--;
  }
  if (!depth) return "正文";
  const heading = text.slice(start);
  if (heading.startsWith("臣松之案") || heading.startsWith("臣松之以为")) return "裴松之案语";
  // 卷六 places 世语、孙盛评 and 献帝传 in one pair of brackets.
  if (heading.includes("。献帝传曰：")) return "裴注引《献帝传》";
  const book = heading.split("曰", 1)[0];
  if (book === "习凿齿汉晋春秋") return "裴注引习凿齿《汉晋春秋》";
  return "裴注引《" + book + "》";
}

const dbPath = process.argv.find(arg => arg.startsWith("--db="))?.slice(5) ?? "db/chronoatlas.sqlite";
const db = new DatabaseSync(path.resolve(import.meta.dirname, "..", dbPath), { readOnly: true });
try {
  const passages = db.prepare("SELECT id, text FROM source_passages WHERE source_id = ? ORDER BY sequence");
  const volumes = new Map();
  for (const [key, { passageId, excerpt, layer, url }] of Object.entries(guanduSources)) {
    const juan = Number(url.match(/卷(\d+)$/)?.[1]);
    const sourceId = "sanguozhi-guoxue123-" + String(juan - 1).padStart(3, "0");
    if (!volumes.has(sourceId)) volumes.set(sourceId, passages.all(sourceId));
    const rows = volumes.get(sourceId);
    const index = rows.findIndex(row => row.id === passageId);
    assert.ok(index >= 0, key + ": missing passage in volume " + juan);
    const at = rows[index].text.indexOf(excerpt);
    assert.ok(at >= 0 && excerpt.trim(), key + ": missing excerpt in " + passageId);
    assert.doesNotMatch(excerpt, /[【】]/, key + ": crosses a note boundary");
    const before = rows.slice(0, index).map(row => row.text).join("") + rows[index].text.slice(0, at);
    assert.equal(layerBefore(before), layer, key + ": check attribution");
  }
  console.log(`Guandu: verified ${Object.keys(guanduSources).length} excerpts and attributions in ${volumes.size} volumes.`);
} finally {
  db.close();
}
