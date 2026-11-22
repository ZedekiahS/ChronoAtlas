import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import { once } from "node:events";
import { protectRequest } from "./http-request-boundary.mjs";

test("sync and async handler errors return 500; later requests still work", async t => {
  const errors = [];
  const server = createServer(protectRequest(async (request, response) => {
    if (request.url === "/error") { await Promise.resolve(); throw new Error("controlled failure"); }
    response.end("ok");
    if (request.url === "/ended") throw new Error("late failure");
  }, error => errors.push(error.message)));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); });
  const url = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(`${url}/error`)).status, 500);
  assert.equal(await (await fetch(`${url}/ended`)).text(), "ok");
  assert.equal(await (await fetch(url)).text(), "ok");
  assert.deepEqual(errors, ["controlled failure", "late failure"]);
});

test("late error after headers destroys only the response without another writeHead", async () => {
  let destroyed = false;
  const response = { headersSent: true, writableEnded: false, destroyed: false,
    writeHead() { assert.fail("must not write headers twice"); }, destroy() { destroyed = true; } };
  protectRequest(() => { throw new Error("failure"); }, () => {})({}, response);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(destroyed, true);
});
