import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("..", import.meta.url);
const { titles } = JSON.parse(readFileSync(new URL("data/rome-event-titles-zh.v1.json", root), "utf8"));
const events = JSON.parse(readFileSync(new URL("data/events-180-280.sample.json", root), "utf8"));

test("every Rome event has a Chinese title", () => {
  const rome = events.filter(event => event.region === "rome");
  assert.ok(rome.length >= 72);
  for (const event of rome) assert.match(titles[event.id] ?? "", /[一-鿿]/, event.id);
});

test("the zh seed rows carry those titles", () => {
  execFileSync(process.execPath, ["--no-warnings", "scripts/apply-rome-event-titles-zh.mjs", "--check"], { cwd: root });
});
