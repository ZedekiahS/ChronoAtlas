import { mkdir, mkdtemp, open, readFile, readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";

const pointerName = "current-seed.json";
const bundleName = "seed-bundle.json";

async function readOptional(file) {
  try { return await readFile(file, "utf8"); }
  catch (error) { if (error.code === "ENOENT") return null; throw error; }
}

function localFile(dir, name) {
  if (typeof name !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name)) {
    throw new Error(`Invalid seed filename: ${name}`);
  }
  return path.join(dir, name);
}

async function readLegacyGroup(dir, base) {
  const manifestPath = path.join(dir, `${base}.sql`);
  const manifest = await readFile(manifestPath, "utf8");
  const parts = [...manifest.matchAll(/^-- part: (.+)\r?$/gm)].map(match => match[1].trim());
  const existingParts = (await readdir(dir)).filter(name => name.startsWith(`${base}.part-`) && name.endsWith(".sql"));
  if (new Set(parts).size !== parts.length || existingParts.some(name => !parts.includes(name))) {
    throw new Error(`Seed manifest does not list all parts: ${manifestPath}`);
  }
  if (manifest.includes("-- Split seed manifest") && parts.length === 0) {
    throw new Error(`Empty seed manifest: ${manifestPath}`);
  }
  const files = [manifestPath, ...parts.map(name => localFile(dir, name))];
  for (const file of files) {
    if (!(await stat(file)).isFile()) throw new Error(`Not a seed file: ${file}`);
  }
  return files;
}

// Resolve once per restore so core/runtime always belong to the same generation.
export async function readSeedBundle(seedDir) {
  let dir = path.resolve(seedDir);
  const pointerText = await readOptional(path.join(dir, pointerName));
  if (pointerText !== null) {
    const pointer = JSON.parse(pointerText);
    if (pointer.format !== "chronoatlas-seed-pointer/1" || !/^generations\/generation-[a-zA-Z0-9_-]+$/.test(pointer.generation)) {
      throw new Error("Invalid current seed pointer");
    }
    dir = path.join(dir, pointer.generation);
  }
  const manifestText = await readOptional(path.join(dir, bundleName));
  if (manifestText === null) {
    if (pointerText !== null) throw new Error(`Incomplete seed generation: ${dir}`);
    return { core: await readLegacyGroup(dir, "core-data"), runtime: await readLegacyGroup(dir, "runtime-data"), directory: dir };
  }
  const manifest = JSON.parse(manifestText);
  if (manifest.format !== "chronoatlas-seed-bundle/1") throw new Error("Invalid seed bundle format");
  const seen = new Set();
  const result = { directory: dir };
  for (const group of ["core", "runtime"]) {
    if (!Array.isArray(manifest[group]) || manifest[group].length === 0) throw new Error(`Empty seed group: ${group}`);
    result[group] = [];
    for (const entry of manifest[group]) {
      const file = localFile(dir, entry.file);
      if (seen.has(file)) throw new Error(`Duplicate seed part: ${file}`);
      seen.add(file);
      const info = await stat(file);
      if (!info.isFile() || !Number.isSafeInteger(entry.bytes) || entry.bytes <= 0 || info.size !== entry.bytes) {
        throw new Error(`Incomplete seed part: ${file}`);
      }
      result[group].push(file);
    }
  }
  return result;
}

async function writeSynced(file, text) {
  const handle = await open(file, "wx");
  try { await handle.writeFile(text, "utf8"); await handle.sync(); }
  finally { await handle.close(); }
}

async function writeGroup(dir, base, statements, maxBytes, checkpoint) {
  const parts = [];
  let chunk = [];
  let bytes = 0;
  async function flush() {
    if (!chunk.length) return;
    const file = `${base}.part-${String(parts.length + 1).padStart(3, "0")}.sql`;
    await writeSynced(path.join(dir, file), chunk.join(""));
    parts.push({ file, bytes });
    chunk = []; bytes = 0;
    await checkpoint("part-written");
  }
  for (const statement of statements) {
    const line = `${statement}\n`;
    const size = Buffer.byteLength(line);
    if (bytes && bytes + size > maxBytes) await flush();
    chunk.push(line); bytes += size;
  }
  await flush();
  return parts;
}

// No generation is made current until the caller's independent restore succeeds.
export async function publishSeedBundle({ outputDir, core, runtime, validate,
  maxPartBytes = 45 * 1024 * 1024, checkpoint = async () => {} }) {
  if (typeof validate !== "function") throw new Error("Seed publication requires restore validation");
  outputDir = path.resolve(outputDir);
  await mkdir(outputDir, { recursive: true });
  const lockPath = path.join(outputDir, ".seed-export.lock");
  const lock = await open(lockPath, "wx");
  let pendingPointer;
  try {
    const previous = await readOptional(path.join(outputDir, pointerName));
    const generations = path.join(outputDir, "generations");
    await mkdir(generations, { recursive: true });
    const dir = await mkdtemp(path.join(generations, "generation-"));
    const manifest = { format: "chronoatlas-seed-bundle/1" };
    manifest.core = await writeGroup(dir, "core-data", core, maxPartBytes, checkpoint);
    await checkpoint("core-written");
    manifest.runtime = await writeGroup(dir, "runtime-data", runtime, maxPartBytes, checkpoint);
    // SQL includes literal source text; Git must not rewrite its bytes on another OS.
    await writeSynced(path.join(dir, ".gitattributes"), "*.sql -text\n");
    await writeSynced(path.join(dir, bundleName), JSON.stringify(manifest, null, 2) + "\n");
    await readSeedBundle(dir);
    await checkpoint("before-validation");
    await validate(dir);
    await checkpoint("after-validation");
    const generation = `generations/${path.basename(dir)}`;
    const pointer = { format: "chronoatlas-seed-pointer/1", generation,
      previousGeneration: previous === null ? null : JSON.parse(previous).generation };
    pendingPointer = path.join(outputDir, `.current-${path.basename(dir)}.json`);
    await writeSynced(pendingPointer, JSON.stringify(pointer, null, 2) + "\n");
    await checkpoint("before-activate");
    // A single same-directory rename replaces the pointer; old generations remain intact.
    await rename(pendingPointer, path.join(outputDir, pointerName));
    pendingPointer = null;
    return { directory: dir, generation };
  } finally {
    if (pendingPointer) await rm(pendingPointer, { force: true });
    await lock.close();
    await rm(lockPath, { force: true });
  }
}
