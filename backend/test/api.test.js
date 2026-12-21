// API-level tests that do not need a database: routing, validation, CORS and the 503 guard.
const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("../server");

let server;
let base;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      base = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});
test.after(() => server.close());

test("health endpoint reports database down honestly (503)", async () => {
  const res = await fetch(`${base}/api/health`);
  const body = await res.json();
  assert.equal(res.status, 503);
  assert.equal(body.api, "running");
  assert.equal(body.database.connected, false);
});

test("data routes return 503 (not a hang) while DB is down", async () => {
  for (const path of ["/api/stores", "/api/products", "/api/prices?limit=100", "/api/stats", "/api/shopping-lists"]) {
    const res = await fetch(base + path);
    assert.equal(res.status, 503, path);
    const body = await res.json();
    assert.equal(body.success, false);
  }
});

test("unknown route gives JSON 404", async () => {
  const res = await fetch(`${base}/api/nope`);
  assert.equal(res.status, 404);
});

test("CORS allows the configured origin only", async () => {
  const ok = await fetch(`${base}/`, { headers: { Origin: "http://localhost:5173" } });
  assert.equal(ok.headers.get("access-control-allow-origin"), "http://localhost:5173");
  const no = await fetch(`${base}/`, { headers: { Origin: "http://evil.example" } });
  assert.equal(no.headers.get("access-control-allow-origin"), null);
});
