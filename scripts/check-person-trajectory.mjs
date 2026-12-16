// Checks every passage quoted in a person trajectory against the project's own source library.
//
//   node --no-warnings scripts/check-person-trajectory.mjs [--db=db/chronoatlas.sqlite] [file ...]
//   node --no-warnings scripts/check-person-trajectory.mjs --find=sanguozhi-guoxue123-031 先主遂领徐州
//
// The second form looks a phrase up in one source and prints what a new quotation needs:
// the passage id, the layer, the opening of the note it sits in, and the 资治通鉴 year.
//
// The library lives in the built database (npm run db:build), so this check is not part of `node --test`.
// For each quotation it confirms that
//   1. the passage it names exists and belongs to the source it cites;
//   2. the excerpt is copied verbatim from that passage;
//   3. the layer is right: in 三国志 text inside 【】 is 裴注, in 资治通鉴 text inside 〔〕 is 胡注
//      (考异 when the note opens with 考異曰), and anything else is 正文;
//   4. a 裴注 quotation names the work Pei cites, and that name stands in the note before the excerpt;
//   5. a 资治通鉴 quotation carries the year of the heading it falls under.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dbPath = path.resolve(root, args.find(arg => arg.startsWith('--db='))?.slice(5) ?? 'db/chronoatlas.sqlite');
const directory = path.join(root, 'data/person-trajectories');
const finding = args.some(arg => arg.startsWith('--find='));
const files = finding ? [] : args.filter(arg => !arg.startsWith('--')).map(file => path.resolve(file));
if (!finding && !files.length) files.push(...fs.readdirSync(directory).filter(name => name.endsWith('.json')).map(name => path.join(directory, name)));

if (!fs.existsSync(dbPath)) {
  console.error(`${path.relative(root, dbPath)} is missing. Build it first with npm run db:build.`);
  process.exit(2);
}
const db = new DatabaseSync(dbPath, { readOnly: true });
const sourceRow = db.prepare('select title, url from sources where id = ?');
const passageRows = db.prepare('select id, text from source_passages where source_id = ? order by sequence');

const NOTE_MARKS = { 三国志: ['【', '】'], 资治通鉴: ['〔', '〕'] };
// Year headings of 资治通鉴 such as 建安十三年（戊子、二○八）; later headings in a 卷 drop the era name.
const YEAR_HEADING = /(?:[元初中興建黃章太][^\n（〔。」，、]{0,4}[元一二三四五六七八九十]{1,3}年|[元一二三四五六七八九十]{1,3}年)[（(]\s*[^）)]{0,8}?([○O〇0一二三四五六七八九]{3})\s*[）)]/g;
const DIGITS = '○一二三四五六七八九';

/** A whole source as one string, with the offset at which each stored passage begins. */
function loadSource(libraryId) {
  const offsets = new Map();
  let full = '';
  for (const { id, text } of passageRows.all(libraryId)) { offsets.set(id, { start: full.length, text }); full += text; }
  return { full, offsets, years: null };
}

/** The outermost note around a position, as [start, end), or null when the position is main text. */
function enclosingNote(full, index, [open, close]) {
  let depth = 0, start = -1;
  for (let i = 0; i < index; i += 1) {
    if (full[i] === open) { if (depth === 0) start = i; depth += 1; }
    else if (full[i] === close) depth = Math.max(0, depth - 1);
  }
  if (depth === 0) return null;
  let end = index;
  while (end < full.length && depth > 0) { if (full[end] === open) depth += 1; else if (full[end] === close) depth -= 1; end += 1; }
  return [start, end];
}

function headingYear(source, index) {
  source.years ??= [...source.full.matchAll(YEAR_HEADING)].map(match => ({
    at: match.index, year: Number([...match[1]].map(digit => Math.max(0, DIGITS.indexOf(digit))).join('')),
  }));
  return source.years.filter(heading => heading.at < index).at(-1)?.year;
}

/** What is wrong with a quotation if it is read at this place in the source; an empty list means it holds. */
function faults(quotation, title, source, index) {
  const found = [];
  const marks = NOTE_MARKS[title];
  if (!marks) return quotation.layer === undefined ? found : ['this source has no marked commentary, so it takes no layer'];
  const note = enclosingNote(source.full, index, marks);
  const head = note ? source.full.slice(note[0], index + 4) : '';
  const layer = !note ? '正文' : title === '三国志' ? '裴注' : head.includes('考異曰') ? '考异' : '胡注';
  if (quotation.layer !== layer) found.push(`layer is ${layer}, not ${quotation.layer}`);
  if (note && index + quotation.excerpt.length > note[1]) found.push('excerpt runs past the end of the note');
  if (layer === '裴注') {
    // Pei's own remarks open with 臣松之案 or simply 案; everything else must name the work he quotes.
    const names = quotation.citedWork?.startsWith('裴松之案语') ? ['臣松之', '案'] : [quotation.citedWork];
    if (!names.some(name => name && head.includes(name))) found.push(`the note does not name ${quotation.citedWork} before the excerpt`);
  } else if (quotation.citedWork) found.push('citedWork is only for 裴注');
  if (title === '资治通鉴') {
    const year = headingYear(source, index);
    if (!quotation.locator.endsWith(`（${year}）`)) found.push(`falls under the year ${year}, locator says ${quotation.locator}`);
  }
  return found;
}

function quotations(node, trail = '', found = []) {
  if (Array.isArray(node)) node.forEach((item, index) => quotations(item, `${trail}[${index}]`, found));
  else if (node && typeof node === 'object') {
    if (typeof node.sourceId === 'string' && 'excerpt' in node) found.push([node.id ?? trail, node]);
    else for (const [key, value] of Object.entries(node)) quotations(value, node.id && !trail.includes(node.id) ? `${node.id} ${key}` : `${trail}.${key}`, found);
  }
  return found;
}

const findIn = args.find(arg => arg.startsWith('--find='))?.slice(7);
if (findIn) {
  const title = findIn.startsWith('sanguozhi-') ? '三国志' : findIn.startsWith('zizhi-tongjian-') ? '资治通鉴' : '';
  const source = loadSource(findIn);
  if (!source.full) { console.error(`${findIn} has no passages in the library.`); process.exit(2); }
  for (const phrase of args.filter(arg => !arg.startsWith('--'))) {
    let hits = 0;
    for (const [id, passage] of source.offsets) {
      for (let at = passage.text.indexOf(phrase); at >= 0; at = passage.text.indexOf(phrase, at + 1)) {
        const index = passage.start + at;
        const note = NOTE_MARKS[title] && enclosingNote(source.full, index, NOTE_MARKS[title]);
        const layer = !NOTE_MARKS[title] ? '' : !note ? '正文' : title === '三国志' ? '裴注' : source.full.slice(note[0], index).includes('考異曰') ? '考异' : '胡注';
        const opening = note ? `, note opens ${source.full.slice(note[0], note[0] + 14)}…` : '';
        const year = title === '资治通鉴' ? `, year ${headingYear(source, index)}` : '';
        console.log(`${phrase}: ${id}${layer && `, ${layer}`}${opening}${year}`);
        hits += 1;
      }
    }
    if (!hits) console.log(`${phrase}: not found inside a single passage of ${findIn}`);
  }
  db.close();
  process.exit(0);
}

// Cao Cao and Sun Quan reuse the bibliography of the first walk. Resolve only
// the shared volumes actually quoted, even when checking just one file.
const shared = JSON.parse(fs.readFileSync(path.join(directory, 'liu-bei.v1.json'), 'utf8')).sources;
let failed = false;
for (const file of files) {
  const trajectory = JSON.parse(fs.readFileSync(file, 'utf8'));
  const problems = [];
  const sources = new Map();
  const all = quotations({ stops: trajectory.stops, offstage: trajectory.offstage, otherSeats: trajectory.otherSeats });
  const cited = new Set(all.map(([, quotation]) => quotation.sourceId));
  const inherited = ['cao-cao', 'sun-quan'].includes(trajectory.personId) ? shared.filter(source => cited.has(source.id)) : [];
  for (const source of [...inherited, ...trajectory.sources]) {
    if (sources.has(source.id)) problems.push(`source ${source.id}: duplicate volume`);
    const row = sourceRow.get(source.libraryId);
    if (!row) problems.push(`source ${source.id}: ${source.libraryId} is not in the library`);
    else if (!row.title.startsWith(source.title + '·')) problems.push(`source ${source.id}: library title is ${row.title}`);
    else if (row.url !== source.libraryUrl) problems.push(`source ${source.id}: library URL is ${row.url}`);
    sources.set(source.id, { ...source, library: loadSource(source.libraryId) });
  }
  const layers = {};
  for (const [where, quotation] of all) {
    if (!quotation.excerpt?.trim()) { problems.push(`${where}: empty quotation`); continue; }
    const source = sources.get(quotation.sourceId);
    const say = message => problems.push(`${where}: “${quotation.excerpt.slice(0, 24)}” ${message}`);
    if (!source) { say(`cites unknown source ${quotation.sourceId}`); continue; }
    const passage = source.library.offsets.get(quotation.passageId);
    if (!passage) { say(`names passage ${quotation.passageId}, which ${source.libraryId} does not hold`); continue; }
    const places = [];
    for (let at = passage.text.indexOf(quotation.excerpt); at >= 0; at = passage.text.indexOf(quotation.excerpt, at + 1)) places.push(passage.start + at);
    if (!places.length) { say('is not in the passage it names'); continue; }
    const readings = places.map(index => faults(quotation, source.title, source.library, index));
    if (!readings.some(reading => reading.length === 0)) say(readings[0].join('; '));
    layers[quotation.layer ?? '无注本'] = (layers[quotation.layer ?? '无注本'] ?? 0) + 1;
  }
  const summary = Object.entries(layers).map(([layer, count]) => `${layer} ${count}`).join(', ');
  console.log(`${path.relative(root, file)}: ${all.length} quotations in ${sources.size} sources (${summary}).`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  if (problems.length) failed = true;
  else console.log('  Every excerpt is in the passage it names, with the right layer, cited work and year.');
}
db.close();
process.exit(failed ? 1 : 0);
