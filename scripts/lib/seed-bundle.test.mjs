import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import { mkdtemp, readFile, writeFile, rm, mkdir, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { publishSeedBundle, readSeedBundle } from "./seed-bundle.mjs";

async function fixture(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "chrono-seed-test-"));
  t.after(async () => {
    assert.equal(path.dirname(dir), os.tmpdir());
    assert.ok(path.basename(dir).startsWith("chrono-seed-test-"));
    await rm(dir, { recursive: true });
  });
  return dir;
}

function statements(value) {
  return { core: ["CREATE TABLE facts (id TEXT PRIMARY KEY);", `INSERT INTO facts VALUES ('${value}');`],
    runtime: ["CREATE TABLE links (fact_id TEXT REFERENCES facts(id));", `INSERT INTO links VALUES ('${value}');`] };
}

async function restore(seedDir) {
  const bundle = await readSeedBundle(seedDir);
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("PRAGMA foreign_keys=ON");
    for (const file of [...bundle.core, ...bundle.runtime]) db.exec(await readFile(file, "utf8"));
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
    return db.prepare("SELECT fact_id FROM links").get().fact_id;
  } finally { db.close(); }
}

test("failed exports at each boundary preserve the complete active generation", async t => {
  const outputDir = await fixture(t);
  const first = await publishSeedBundle({ outputDir, ...statements("old"), validate: restore, maxPartBytes: 60 });
  const pointer = await readFile(path.join(outputDir, "current-seed.json"), "utf8");
  for (const failure of ["part-written", "core-written", "before-validation", "after-validation", "before-activate"]) {
    await assert.rejects(publishSeedBundle({ outputDir, ...statements("new"), validate: restore, maxPartBytes: 60,
      checkpoint(stage) { if (stage === failure) throw new Error(`injected ${stage}`); },
    }), /injected/);
    assert.equal(await readFile(path.join(outputDir, "current-seed.json"), "utf8"), pointer);
    assert.equal(await restore(outputDir), "old");
  }
  await assert.rejects(publishSeedBundle({ outputDir, ...statements("bad"), validate() { throw new Error("restore failed"); } }), /restore failed/);
  assert.equal(await restore(outputDir), "old");
  await publishSeedBundle({ outputDir, ...statements("new"), validate: restore });
  assert.equal(await restore(outputDir), "new");
  assert.equal(await restore(first.directory), "old");
  assert.equal(JSON.parse(await readFile(path.join(outputDir, "current-seed.json"))).previousGeneration, first.generation);
  assert.equal((await readdir(outputDir)).includes(".seed-export.lock"), false);
});

test("legacy manifests require every listed part and reject unlisted parts", async t => {
  const dir = await fixture(t);
  await writeFile(path.join(dir, "core-data.sql"), "-- Split seed manifest for core-data.\n-- part: core-data.part-001.sql\n");
  await writeFile(path.join(dir, "runtime-data.sql"), "SELECT 1;\n");
  await assert.rejects(readSeedBundle(dir), /ENOENT/);
  await writeFile(path.join(dir, "core-data.part-001.sql"), "SELECT 1;\n");
  assert.equal((await readSeedBundle(dir)).core.length, 2);
  await writeFile(path.join(dir, "core-data.part-002.sql"), "SELECT 2;\n");
  await assert.rejects(readSeedBundle(dir), /does not list all parts/);
});

test("truncated or missing generation parts are rejected; stray files are ignored", async t => {
  const outputDir = await fixture(t);
  const result = await publishSeedBundle({ outputDir, ...statements("ok"), validate: restore });
  assert.equal(await readFile(path.join(result.directory, ".gitattributes"), "utf8"), "*.sql -text\n");
  const bundle = await readSeedBundle(outputDir);
  await writeFile(path.join(result.directory, "core-data.part-999.sql"), "INVALID SQL");
  assert.equal(await restore(outputDir), "ok");
  await writeFile(bundle.core[0], "SELECT 1;");
  await assert.rejects(readSeedBundle(outputDir), /Incomplete seed part/);
  await rm(bundle.core[0]);
  await assert.rejects(readSeedBundle(outputDir), /ENOENT/);
});

test("unfinished first export never replaces legacy seeds and simultaneous writer is rejected", async t => {
  const outputDir = await fixture(t);
  await writeFile(path.join(outputDir, "core-data.sql"), statements("legacy").core.join("\n"));
  await writeFile(path.join(outputDir, "runtime-data.sql"), statements("legacy").runtime.join("\n"));
  await assert.rejects(publishSeedBundle({ outputDir, ...statements("bad"), validate: restore,
    checkpoint(stage) { if (stage === "core-written") throw new Error("injected"); },
  }), /injected/);
  assert.equal(await restore(outputDir), "legacy");
  await writeFile(path.join(outputDir, ".seed-export.lock"), "another writer");
  await assert.rejects(publishSeedBundle({ outputDir, ...statements("new"), validate: restore }), /EEXIST/);
  assert.equal(await restore(outputDir), "legacy");
});

test("a broken active pointer does not silently fall back to older data", async t => {
  const dir = await fixture(t);
  await mkdir(path.join(dir, "generations", "generation-incomplete"), { recursive: true });
  await writeFile(path.join(dir, "current-seed.json"), JSON.stringify({ format: "chronoatlas-seed-pointer/1", generation: "generations/generation-incomplete" }));
  await assert.rejects(readSeedBundle(dir), /Incomplete seed generation/);
});
