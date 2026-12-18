import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { loadReaderReleases, validateReaderRelease, createReaderReleaseHandler } from "./lib/reader-releases.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const directory = path.join(root, "data/reader-releases");
const releaseId = "red-cliffs-208-209.v1";
const basePath = `/api/reader/releases/${releaseId}`;
const original = JSON.parse(readFileSync(path.join(directory, `${releaseId}.json`), "utf8"));
const clone = () => structuredClone(original);
function fixture(t) {
  mkdirSync(path.join(root, "tmp"), { recursive: true });
  const dir = mkdtempSync(path.join(root, "tmp/reader-release-test-"));
  t.after(() => {
    assert.equal(path.dirname(dir), path.join(root, "tmp"));
    assert.ok(path.basename(dir).startsWith("reader-release-test-"));
    rmSync(dir, { recursive: true, force: true });
  });
  const manifest = JSON.parse(readFileSync(path.join(directory, "index.json"), "utf8"));
  for (const entry of manifest.releases.filter(r => r.status === "active")) {
    writeFileSync(path.join(dir, entry.file), readFileSync(path.join(directory, entry.file)));
  }
  writeFileSync(path.join(dir, "index.json"), JSON.stringify(manifest));
  return dir;
}

test("published observations cannot become annual or whole-commandery control", () => {
  assert.doesNotThrow(() => validateReaderRelease(clone()));
  for (const mutate of [
    (r) => { r.controls[0].yearEndEstablished = true; },
    (r) => { r.controls[0].fullYearEstablished = true; },
    (r) => { r.controls[0].placeId = "nanjun"; },
    (r) => { r.map.polygonControls.push({ featureId: "南郡", controller: "蜀汉" }); },
    (r) => { r.map.geometry = { type: "FeatureCollection", features: [] }; },
  ]) {
    const data = clone(); mutate(data);
    assert.throws(() => validateReaderRelease(data), /Reader release:/);
  }
});

test("publication rejects missing citations and references to unlisted people or events", () => {
  for (const mutate of [
    (r) => { r.events[0].sourceRefs = []; },
    (r) => { r.events[0].sourceRefs[0].sourceId = "internal-unpublished-source"; },
    (r) => { r.events[0].personIds.push("unreviewed-person"); },
    (r) => { r.events[0].nextId = "unreviewed-event"; },
    (r) => { r.people[0].milestones[0].eventId = "unreviewed-event"; },
    (r) => { r.people[0].milestones[0].sourceRefs = []; },
    (r) => { r.appointments[0].sourceRefs = []; },
    (r) => { r.sources[0].display = "full-text"; },
    (r) => { r.sources[0].url = "javascript:alert(1)"; },
  ]) {
    const data = clone(); mutate(data);
    assert.throws(() => validateReaderRelease(data));
  }
});

test("dated feature links reject overlapping or out-of-scope years and keep battle sites distinct from garrisons", () => {
  const withYears = years => {
    const data = clone();
    data.map.featureLinks[0].years = years;
    return data;
  };
  for (const years of [[], [210], ['208'], [208, 208], null]) {
    assert.throws(() => validateReaderRelease(withYears(years)), /feature year/);
  }
  const split = withYears([208]);
  split.map.featureLinks.push({ ...split.map.featureLinks[0], placeId: 'jiangling', years: [209] });
  assert.doesNotThrow(() => validateReaderRelease(split));
  split.map.featureLinks[1].years = [208, 209];
  assert.throws(() => validateReaderRelease(split), /duplicate feature year/);
  const withSite = clone();
  withSite.places.find(place => place.id === 'jiangling').kind = 'site';
  assert.throws(() => validateReaderRelease(withSite), /not city evidence/);
});

test("a release map filters places and admissions by the requested year", () => {
  const id = 'guandu-200-204.v1';
  const route = '/api/reader/releases/' + id + '/map';
  const handle = createReaderReleaseHandler(loadReaderReleases(directory));
  function request(query) {
    let status, body;
    const response = { setHeader() {}, writeHead(code) { status = code; }, end(json) { body = JSON.parse(json); } };
    handle({ method: 'GET' }, response, new URL(route + '?' + query, 'http://localhost'), route);
    return { status, body };
  }
  assert.deepEqual(request('year=200').body.featureLinks.map(link => link.featureId), ['河南尹']);
  assert.deepEqual(request('year=203').body.featureLinks.map(link => link.featureId), ['魏郡', '平原郡']);
  assert.equal(request('year=200&featureId=魏郡').status, 404);
  assert.equal(request('year=204&featureId=魏郡').body.selectedPlaceId, 'wei');
});

test("the Red Cliffs revision connects Changban and Chaisang with the battle and preserves the attested Jiangling phases", () => {
  const catalog = loadReaderReleases(directory);
  const old = catalog.get('red-cliffs-208-209.v2').data;
  const revised = catalog.get('red-cliffs-208-209.v3').data;
  const events = revised.events.filter(e => e.regionId === 'china');
  assert.deepEqual(events.map(e => e.placeIds[0]), ['changban', 'chaisang', 'chibi', 'jiangling']);
  assert.deepEqual(events[1].placeIds, ['chaisang']);
  assert.ok(revised.places.find(p => p.id === 'nanjun').eventIds.includes(events[1].id));
  for (const [i, event] of events.entries()) {
    assert.equal(event.previousId, events[i - 1]?.id ?? null);
    assert.equal(event.nextId, events[i + 1]?.id ?? null);
  }
  for (const [id, personId, sourceId] of [[0, 'lu-su', 'sgz54-lusu'], [1, 'zhuge-liang', 'sgz35'], [1, 'sun-quan', 'sgz47'], [2, 'huang-gai', 'sgz54']]) {
    assert.ok(events[id].personIds.includes(personId));
    assert.ok(events[id].sourceRefs.some(ref => ref.sourceId === sourceId));
    assert.ok(revised.people.find(p => p.id === personId).milestones.some(m => m.eventId === events[id].id));
  }
  assert.deepEqual(revised.controls, old.controls);
  assert.deepEqual(revised.appointments, old.appointments);
  assert.deepEqual(revised.map.polygonControls, []);
  assert.deepEqual(revised.events.filter(e => e.regionId === 'rome'), old.events.filter(e => e.regionId === 'rome'));
});

test("Red Cliffs v3 identifies Zhuge Liang's and Zhou Yu's arguments with the correct source passages", () => {
  const release = loadReaderReleases(directory).get("red-cliffs-208-209.v3").data;
  const council = release.events.find(event => event.id === "china-208-sun-liu-alliance-formed");
  assert.match(council.summary, /诸葛亮[^。]*远来疲惫[^。]*不习水战/);
  assert.match(council.summary, /周瑜[^。]*鞍马[^。]*水土/);
  const quotes = source => council.sourceRefs.filter(ref => ref.sourceId === source).map(ref => ref.excerpt);
  assert.ok(quotes("sgz35").includes("曹操之眾，遠來疲弊"));
  assert.ok(quotes("sgz35").includes("且北方之人，不習水戰"));
  assert.ok(quotes("sgz54").includes("與吳越爭衡，本非中國所長"));
  assert.ok(quotes("sgz54").includes("不習水土，必生疾病"));
});

test("a fixed version is immutable in memory and changed bytes fail on reload", t => {
  const dir = fixture(t);
  const catalog = loadReaderReleases(dir);
  const stored = catalog.get(releaseId);
  assert.throws(() => { stored.data.events[0].summary = "changed"; }, TypeError);
  writeFileSync(path.join(dir, `${releaseId}.json`), JSON.stringify({ ...original, title: "changed" }));
  assert.equal(catalog.get(releaseId).data.title, original.title);
  assert.throws(() => loadReaderReleases(dir), /content changed/);
});

test("withdrawn versions and path traversal are never loaded", t => {
  const dir = fixture(t);
  const manifest = JSON.parse(readFileSync(path.join(dir, "index.json"), "utf8"));
  const entry = manifest.releases.find(r => r.id === releaseId);
  const otherVersions = loadReaderReleases(dir).list().filter(r => r.id !== releaseId);
  entry.status = "withdrawn";
  writeFileSync(path.join(dir, "index.json"), JSON.stringify(manifest));
  assert.deepEqual(loadReaderReleases(dir).list(), otherVersions);
  assert.equal(loadReaderReleases(dir).get(releaseId), undefined);
  entry.status = "active";
  entry.file = "../other.json";
  writeFileSync(path.join(dir, "index.json"), JSON.stringify(manifest));
  assert.throws(() => loadReaderReleases(dir), /invalid release file/);
});

test("Jiangling links both sides and keeps Xu Huang's evidence in the post-Red Cliffs garrison", () => {
  const catalog = loadReaderReleases(directory);
  const release = catalog.get("red-cliffs-208-209.v2").data;
  assert.equal(catalog.get(releaseId).sha256, "169381bee977fc2fc8ac19c2f107434707d3e0966de25a7f9501f5cf98d8a5c3");
  const event = release.events.find(e => e.id === "reading-jiangling-208-209");
  for (const item of [event, ...release.places]) {
    assert.deepEqual(item.personIds, ["cao-ren", "xu-huang", "zhou-yu"]);
  }
  for (const [id, years] of [["cao-ren", [208, 209]], ["xu-huang", [208]], ["zhou-yu", [209]]]) {
    const milestones = release.people.find(p => p.id === id).milestones.filter(m => m.eventId === event.id);
    assert.deepEqual(milestones.map(m => m.year), years);
    for (const m of milestones) {
      const phase = release.controls.find(c => c.year === m.year && c.placeId === "jiangling");
      for (const ref of m.sourceRefs) {
        assert.ok(ref.excerpt && phase.sourceRefs.some(r => r.sourceId === ref.sourceId && r.locator === ref.locator && r.excerpt === ref.excerpt));
      }
    }
  }
  assert.deepEqual(release.map.polygonControls, []);
});

test("all scoped reading paths stay on one version and unknown objects fail closed", async t => {
  const handler = createReaderReleaseHandler(loadReaderReleases(directory));
  const server = createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (!handler(request, response, url, decodeURIComponent(url.pathname))) {
      response.writeHead(418); response.end("unexpected legacy fallback");
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = (suffix) => fetch(base + basePath + suffix);
  const revision = createHash("sha256").update(readFileSync(path.join(directory, `${releaseId}.json`))).digest("hex");
  for (const suffix of ["", "/events", "/people/zhou-yu", "/sources/sgz09", "/places/nanjun?year=208",
    "/places/jiangling?year=209", "/map?year=209&featureId=%E5%8D%97%E9%83%A1", "/factions/sun-quan-force?year=209",
    "/search?q=周瑜", "/citations?q=江陵"]) {
    const response = await get(suffix);
    assert.equal(response.status, 200, suffix);
    const body = await response.json();
    assert.equal(body.releaseId, releaseId);
    assert.equal(body.revision, revision);
    assert.equal(response.headers.get("x-content-revision"), revision);
  }
  const year208 = await (await get("/places/jiangling?year=208")).json();
  const year209 = await (await get("/places/jiangling?year=209")).json();
  assert.deepEqual(year208.controls.map(c => c.factionId), ["cao-cao-force"]);
  assert.deepEqual(year209.controls.map(c => c.factionId), ["sun-quan-force"]);
  assert.deepEqual(year208.map.polygonControls, []);
  assert.equal(year209.map.geometry, null);
  const comparison = await (await get("/events?year=208&region=rome")).json();
  assert.deepEqual(comparison.events.map(e => e.id), ["rome-208-severus-british-campaign"]);
  const earlierDetail = await (await get("/events/china-208-red-cliffs?year=209")).json();
  assert.equal(earlierDetail.item.startYear, 208);
  assert.equal((await get("/map?region=rome")).status, 404);
  const refs = await (await get("/citations?q=江陵&year=209")).json();
  assert.ok(refs.results.length > 0);
  assert.ok(refs.results.every(r => r.sourceRefs.length && r.sourceRefs.every(ref => original.sources.some(s => s.id === ref.sourceId))));
  assert.deepEqual((await (await get("/search?q=汉灵帝")).json()).results, []);
  for (const suffix of ["/events/unreviewed-event", "/people/cao-cao", "/sources/hidden-source", "/places/unknown",
    "/factions/蜀汉", "/map?featureId=丹阳郡", "/ai/evidence-answer", "/events/../anything"]) {
    assert.equal((await get(suffix)).status, 404, suffix);
  }
  for (const suffix of ["/map?year=210", "/events?year=", "/events?year=208.5", "/events?region=india"]) {
    assert.equal((await get(suffix)).status, 400, suffix);
  }
  assert.equal((await fetch(base + "/api/reader/releases/not-a-version/events")).status, 404);
  assert.equal((await fetch(base + basePath, { method: "PATCH" })).status, 405);
});

test("actual API serves the release without a database and rejects legacy version fallbacks", async t => {
  const dir = fixture(t);
  const absentDb = path.join(dir, "must-not-create.sqlite");
  const child = spawn(process.execPath, ["--no-warnings", "scripts/history-api-server.mjs"], {
    cwd: root, windowsHide: true, env: { ...process.env, HISTORY_DB_PATH: absentDb, HISTORY_API_PORT: "0", HISTORY_API_HOST: "127.0.0.1" },
  });
  const exited = once(child, "exit");
  // Always reap our process, including on assertion or startup failure.
  t.after(async () => { if (child.exitCode === null) child.kill(); await exited; });
  const base = await new Promise((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => reject(new Error(output || "API startup timeout")), 10000);
    const read = chunk => {
      output += chunk;
      const match = output.match(/http:\/\/127\.0\.0\.1:\d+/);
      if (match) { clearTimeout(timeout); resolve(match[0]); }
    };
    child.stdout.on("data", read); child.stderr.on("data", read);
    child.once("error", error => { clearTimeout(timeout); reject(error); });
    child.once("exit", code => { clearTimeout(timeout); reject(new Error(`API exited ${code}: ${output}`)); });
  });
  assert.equal((await fetch(base + basePath + "/events")).status, 200);
  assert.equal((await fetch(base + "/api/%")).status, 400);
  assert.equal((await fetch(base + basePath + "/people/zhou-yu")).status, 200);
  for (const url of ["/api/frontend-events?release=" + releaseId, "/api/ai/retrieve?releaseId=" + releaseId]) {
    assert.equal((await fetch(base + url)).status, 400);
  }
  for (const route of ["/api/ai/retrieve", "/api/ai/evidence-answer"]) {
    const response = await fetch(base + route, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ question: "江陵由谁驻守", context: { releaseId } }) });
    assert.equal(response.status, 400);
  }
  assert.equal(existsSync(absentDb), false);
});
