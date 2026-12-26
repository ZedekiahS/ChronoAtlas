// node --no-warnings scripts/check-guandu-sources.mjs [--db=db/chronoatlas.sqlite]
import { hanzhongSources } from "../src/reader/hanzhong.ts";
import { qishanSources } from "../src/reader/qishan.ts";
import { groundSources } from "../src/reader/qishanGround.ts";
import assert from "node:assert/strict";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { guanduSources } from "../src/reader/guanduSources.ts";
import { ownSources as guanduFilmSources } from "../src/reader/guanduFilmSources.ts";
import { chaisangSources } from "../src/reader/chaisangSources.ts";
import { fireSources } from "../src/reader/fireSources.ts";
import { jianglingSources } from "../src/reader/jianglingSources.ts";
import { retreatSources } from "../src/reader/retreatSources.ts";
import { siegeSources } from "../src/reader/siegeSources.ts";
import { yilingSources } from "../src/reader/yilingSources.ts";
import { jingzhouSources } from "../src/reader/jingzhouSources.ts";
import { gaopingSources } from "../src/reader/gaopingSources.ts";
import { shuSources } from "../src/reader/shuSources.ts";

const stacked = [
  ["干宝曰：瞻", "干宝曰：", "干宝评语"],
  ["干宝曰：瞻", "华阳国志曰：", "《华阳国志》"],
  ["孙绰评曰：", "孙盛曰：", "孙盛评语"],
  ["汉晋春秋曰：霍弋", "襄阳记曰：", "《襄阳记》"],
  ["汉晋春秋曰：会阴怀异图", "华阳国志曰：", "《华阳国志》"],
  ["汉晋春秋曰：会阴怀异图", "孙盛晋阳秋曰：", "孙盛《晋阳秋》"],
  ["干宝晋纪云", "干宝晋纪云", "干宝《晋纪》"],
  ["王隐蜀记曰", "王隐蜀记曰", "王隐《蜀记》"],
];
// In this transcription Pei's notes use 【】, may nest, and can start
// in a preceding passage. Keep the outermost heading for the attribution.
function layerBefore(text) {
  let depth = 0, start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "【" && depth++ === 0) start = i + 1;
    if (text[i] === "】" && depth > 0) depth--;
  }
  if (!depth) {
    // The 通鉴 transcription prints Hu Sanxing's notes, which carry the 考异, in 〔〕.
    const note = text.lastIndexOf("〔");
    if (note <= text.lastIndexOf("〕")) return "正文";
    return text.slice(note).includes("考異曰") ? "胡三省注引《考异》" : "胡三省注";
  }
  const heading = text.slice(start);
  // 蜀书 and 卷二十八 place several works in one pair of brackets. Each row: first words, words that open the later work, its layer.
  const later = !/臣松之(案|以为)/.test(heading) && stacked.findLast(([first, opens]) => heading.startsWith(first) && heading.includes(opens));
  if (later) return "裴注引" + later[2];
  // 卷六 places 世语、孙盛评 and 献帝传 in one pair of brackets.
  if (heading.includes("。献帝传曰：")) return "裴注引《献帝传》";
  // 卷八 places 傅子 and 吴书 on Zhang Xiu's revolt in one pair of brackets.
  if (heading.includes("遂反。吴书曰：")) return "裴注引《吴书》";
  // 卷五十四 places 吴书 and 吴录 on the surrender of Jiangling in one pair of brackets.
  if (heading.includes("遂降。吴录曰：")) return "裴注引《吴录》";
  // 卷三十二 places 英雄记 and 魏书 on Liu Biao's last wishes in one pair of brackets.
  if (heading.startsWith("英雄记曰：表病") && heading.includes("魏书曰：") && !heading.includes("臣松之")) return "裴注引《魏书》";
  // 卷六 places 傅子 on Fu Xun and 汉晋春秋 on Wang Wei in one pair of brackets.
  if (heading.startsWith("傅子曰：巽") && heading.includes("汉晋春秋曰：")) return "裴注引《汉晋春秋》";
  // 卷一 places 山阳公载记 and 孙盛异同评 on Red Cliffs in one pair of brackets.
  if (heading.includes("孙盛异同评曰：")) return "裴注引《孙盛异同评》";
  // 卷四十七 places 吴历 and 魏书 on Cao Pi's reply after Yiling in one pair of brackets.
  if (heading.includes("魏书载诏答曰：")) return "裴注引《魏书》";
  // 卷四十七 places 江表传 and 孙盛 on the title of King of Wu in one pair of brackets.
  if (heading.includes("孙盛曰：\"昔伯夷")) return "裴注引孙盛评语";
  // 卷三十七 ends 法正传 with a story whose book Pei does not name.
  if (heading.startsWith("先主与曹公争，势有不便")) return "裴注，未署书名";
  if (heading.startsWith("臣松之云")) return "裴松之案语";
  // Pei often adds his own verdict after a quoted work, inside the same brackets.
  if (/臣松之(案|按|以为|云：以为)/.test(heading)) return "裴松之案语";
  // 江表传载曹公与权书曰 names a document quoted from that same work.
  const book = heading.split("曰", 1)[0].replace(/载(?!记).*$/, "");
  // 卷三十一 misprints 汉晋春秋 here. The passage goes on with 习凿齿's own comment.
  if (book === "汉书春秋") return "裴注引《汉晋春秋》";
  if (book === "习凿齿汉晋春秋") return "裴注引习凿齿《汉晋春秋》";
  if (book === "孔衍汉魏春秋") return "裴注引孔衍《汉魏春秋》";
  if (book === "习凿齿") return "裴注引习凿齿评语";
  if (book === "袁暐献帝春秋") return "裴注引袁暐《献帝春秋》";
  return "裴注引《" + book + "》";
}

// The notes on Cao Shuang chain up to seven works inside one pair of brackets,
// so for 高平陵 the attribution is the last work named before the excerpt.
const chained = /(?:^|[。！？\s"】])(世语|魏略|魏末传|魏氏春秋|汉晋春秋|干宝晋纪|干宝晋书|皇甫谧列女传|殷基通语|孙盛魏世谱)曰：/g;
function lastWorkBefore(text) {
  const layer = layerBefore(text);
  if (!layer.startsWith("裴")) return layer;
  let depth = 0, start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "【" && depth++ === 0) start = i + 1;
    if (text[i] === "】" && depth > 0) depth--;
  }
  const heading = text.slice(start);
  const works = [...heading.matchAll(chained)];
  if (/臣松之(案|以为)/.test(heading.slice(works.at(-1)?.index))) return "裴松之案语";
  return works.length ? "裴注引《" + works.at(-1)[1] + "》" : "裴注，未题书名";
}

const dbPath = process.argv.find(arg => arg.startsWith("--db="))?.slice(5) ?? "db/chronoatlas.sqlite";
const db = new DatabaseSync(path.resolve(import.meta.dirname, "..", dbPath), { readOnly: true });
try {
  const passages = db.prepare("SELECT id, text FROM source_passages WHERE source_id = ? ORDER BY sequence");
  const volumes = new Map();
  for (const [battle, sources] of [["Guandu", guanduSources], ["Guandu councils", guanduFilmSources], ["Chaisang", chaisangSources], ["Jiangling", jianglingSources], ["Red Cliffs", fireSources],
    ["Dangyang and Changban", retreatSources], ["Siege of Jiangling", siegeSources],
    ["Yiling", yilingSources], ["Fan and Jing Province", jingzhouSources],
    ["Gaoping Tombs", gaopingSources], ["Conquest of Shu", shuSources], ["Hanzhong", hanzhongSources],
    ["Qishan", qishanSources], ["Qishan terrain", groundSources]]) {
    const used = new Set();
    for (const [key, { passageId, excerpt, layer, url }] of Object.entries(sources)) {
      const sourceId = passageId.split(":")[2];
      used.add(sourceId);
      // The transcriptions number 三国志 from 000 and 晋书 from 001, and place 通鉴 juan 65 in file 066.
      // 后汉书 splits some juan in two, so juan 74上 is file 080.
      const offset = sourceId.startsWith("sanguozhi") ? 1 : sourceId.startsWith("houhanshu") ? -6 : sourceId.startsWith("jinshu") ? 0 : -1;
      assert.equal(Number(url.match(/卷(\d+)[上下]?$/)?.[1]), Number(sourceId.slice(-3)) + offset, key + ": link and passage disagree");
      if (!volumes.has(sourceId)) volumes.set(sourceId, passages.all(sourceId));
      const rows = volumes.get(sourceId);
      const index = rows.findIndex(row => row.id === passageId);
      assert.ok(index >= 0, key + ": missing passage in " + sourceId);
      const at = rows[index].text.indexOf(excerpt);
      assert.ok(at >= 0 && excerpt.trim(), key + ": missing excerpt in " + passageId);
      assert.doesNotMatch(excerpt, /[【】]/, key + ": crosses a note boundary");
      const before = rows.slice(0, index).map(row => row.text).join("") + rows[index].text.slice(0, at);
      assert.equal((sources === gaopingSources ? lastWorkBefore : layerBefore)(before), layer, key + ": check attribution");
    }
    console.log(`${battle}: verified ${Object.keys(sources).length} excerpts and attributions in ${used.size} volumes.`);
  }
} finally {
  db.close();
}
