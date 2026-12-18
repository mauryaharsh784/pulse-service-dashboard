import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import handler from "./api/usage.js";
import { clean } from "./usage.mjs";
import input from "./service-usage.json" with { type: "json" };

test("Vercel handler returns the full cleaned snapshot and notes", async (t) => {
  const server = createServer(handler);
  t.after(() => server.close());
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const response = await fetch("http://127.0.0.1:" + server.address().port + "/api/usage");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /application\/json/);
  assert.deepEqual(await response.json(), clean(input));
});
