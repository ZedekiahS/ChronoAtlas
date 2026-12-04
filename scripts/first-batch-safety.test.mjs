import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
import { mkdtemp, readFile, writeFile, rm, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chinaMapControlDatasets } from "./lib/china-map-control-inputs.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tempRoot = path.join(root, "tmp");

function run(script, args = []) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--no-warnings", script, ...args], { cwd: root, windowsHide: true });
    let output = "";
    child.stdout.on("data", chunk => { output += chunk; });
    child.stderr.on("data", chunk => { output += chunk; });
    child.on("error", reject);
    child.on("close", code => resolve({ code, output }));
  });
}

async function removeOwned(dir, prefix) {
  assert.equal(path.dirname(dir), tempRoot);
  assert.ok(path.basename(dir).startsWith(prefix));
  await rm(dir, { recursive: true, force: true });
}

async function fixture(t) {
  await mkdir(tempRoot, { recursive: true });
  const dir = await mkdtemp(path.join(tempRoot, "safety-test-"));
  t.after(() => removeOwned(dir, "safety-test-"));
  return dir;
}

test("restore target protection and concurrent failed checks use separate owned databases", async t => {
  const dir = await fixture(t);
  const target = path.join(dir, "keep.sqlite");
  await writeFile(target, "existing user data");
  const existing = await run("scripts/build-history-db.mjs", [`--db=${target}`]);
  assert.notEqual(existing.code, 0);
  assert.match(existing.output, /refusing to replace/);
  assert.equal(await readFile(target, "utf8"), "existing user data");
  const primary = await run("scripts/build-history-db.mjs", ["--check", "--db=db/chronoatlas.sqlite"]);
  assert.notEqual(primary.code, 0);
  assert.match(primary.output, /cannot target the primary/);
  await writeFile(path.join(dir, "core-data.sql"), "INVALID SQL;");
  await writeFile(path.join(dir, "runtime-data.sql"), "SELECT 1;");
  const results = await Promise.all([1, 2].map(() => run("scripts/build-history-db.mjs", ["--check", `--seed-dir=${dir}`])));
  const targets = results.map(result => {
    assert.notEqual(result.code, 0);
    const match = result.output.match(/\[db:build\] target: (.+)/);
    assert.ok(match, result.output);
    const file = match[1].trim();
    t.after(() => removeOwned(path.dirname(file), "history-check-"));
    assert.equal(existsSync(file), true);
    return file;
  });
  assert.notEqual(targets[0], targets[1]);
});

test("independent restore, read-only validation, and malformed-URL API recovery", async t => {
  const dir = await fixture(t);
  const dbPath = path.join(dir, "history.sqlite");
  const restored = await run("scripts/build-history-db.mjs", ["--check", `--db=${dbPath}`]);
  assert.equal(restored.code, 0, restored.output);
  const db = new DatabaseSync(dbPath);
  db.prepare("INSERT INTO corpora (id,name,region,description) VALUES ('safety-sentinel','sentinel','china','test only')").run();
  const before = db.prepare("SELECT COUNT(*) AS n FROM events").get().n;
  db.close();
  const validated = await run("scripts/validate-data.mjs", [`--db=${dbPath}`]);
  // Existing content failures must remain visible, while a check must never rebuild.
  assert.ok(validated.code === 0 || /Every person needs at least one role/.test(validated.output), validated.output);
  const after = new DatabaseSync(dbPath, { readOnly: true });
  assert.equal(after.prepare("SELECT COUNT(*) AS n FROM corpora WHERE id='safety-sentinel'").get().n, 1);
  assert.equal(after.prepare("SELECT COUNT(*) AS n FROM events").get().n, before);
  assert.deepEqual(after.prepare("PRAGMA foreign_key_check").all(), []);
  after.close();
  const missing = path.join(dir, "missing.sqlite");
  const missingResult = await run("scripts/validate-data.mjs", [`--db=${missing}`]);
  assert.notEqual(missingResult.code, 0);
  assert.equal(existsSync(missing), false);

  const server = spawn(process.execPath, ["--no-warnings", "scripts/history-api-server.mjs"], {
    cwd: root, windowsHide: true,
    env: { ...process.env, HISTORY_DB_PATH: dbPath, HISTORY_API_PORT: "0", HISTORY_API_HOST: "127.0.0.1" },
  });
  const exited = once(server, "exit");
  t.after(async () => { if (server.exitCode === null) server.kill(); await exited; });
  const url = await new Promise((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => reject(new Error(`API startup timeout: ${output}`)), 10000);
    const inspect = chunk => {
      output += chunk;
      const match = output.match(/http:\/\/127\.0\.0\.1:\d+/);
      if (match) { clearTimeout(timeout); resolve(match[0]); }
    };
    server.stdout.on("data", inspect);
    server.stderr.on("data", inspect);
    server.once("error", error => { clearTimeout(timeout); reject(error); });
    server.once("exit", code => { clearTimeout(timeout); reject(new Error(`API exited ${code}: ${output}`)); });
  });
  for (const badPath of ["/api/%", "/api/%E0%A4%A"]) {
    assert.equal((await fetch(url + badPath)).status, 400);
    assert.equal((await fetch(url + "/api/health")).status, 200);
  }
  assert.equal((await fetch(url + "/api/not-a-real-route")).status, 404);
  for (const dataset of chinaMapControlDatasets()) {
    await t.test(`fresh public seeds serve the published ${dataset.id} map geometry and sources`, async () => {
      const response = await fetch(`${url}/api/frontend-china-control?year=${dataset.startYear}`);
      assert.equal(response.status, 200);
      const { adminBlocks } = await response.json();
      assert.equal(adminBlocks.datasetId, "china-admin-block-map-" + dataset.id);
      const byId = new Map(adminBlocks.blocks.map(block => [block.id, block]));
      for (const expected of dataset.blocks) {
        const block = byId.get(expected.id);
        assert.ok(block, `Missing published block in fresh seed database: ${expected.id}`);
        assert.equal(block.canonicalBlockId, expected.canonicalBlockId ?? expected.id, expected.id);
        assert.equal(block.name, expected.name, expected.id);
        assert.equal(block.confidence, expected.confidence, expected.id);
        assert.equal(block.approximate, Boolean(expected.approximate), expected.id);
        assert.deepEqual(block.center, expected.center, expected.id);
        assert.deepEqual(block.geometry, expected.geometry, expected.id);
        assert.deepEqual(block.sources, expected.sources, expected.id);
      }
      assert.equal(adminBlocks.blocks.length, dataset.blocks.length);
    });
  }
  assert.equal(server.exitCode, null);
});
