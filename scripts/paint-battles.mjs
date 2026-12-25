// Paints the battle plans shown over the map in the campaigns.
//   node scripts/paint-battles.mjs [name ...]      names: river siege camps granaries flood
//                                                 jiange yinping fucheng mianzhu chengdu
// Needs Playwright with Chromium, only to repaint. The app loads the finished files.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { kit } from "./paint/kit.mjs";
import * as battles from "./paint/battles.mjs";

const { size, ...plans } = battles;
const wanted = process.argv.slice(2);
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch();
await Promise.all(Object.entries(plans).filter(([name]) => !wanted.length || wanted.includes(name)).map(async ([name, plan], i) => {
  const page = await browser.newPage();
  const files = await page.evaluate(`(${plan})((${kit})(${JSON.stringify({ ...size, S: 2, seed: 200 + name.length, mirror: name === "camps" })}))`);
  const out = `src/assets/battles/${name}`;
  mkdirSync(out, { recursive: true });
  for (const [file, url] of Object.entries(files)) {
    const data = Buffer.from(url.split(",")[1], "base64");
    writeFileSync(`${out}/${file}.webp`, data);
    console.log(name, file, Math.round(data.length / 1024) + " KB");
  }
}));
await browser.close();
