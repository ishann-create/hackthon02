import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { demo } from "../src/demo.js";
import { createApp } from "../server/app.js";
test("HTTP validation, local fallback and rate limit", async () => {
  const server = createApp(true, async () => {
    throw Error("unavailable");
  }).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const addr = server.address();
    if (!addr || typeof addr === "string") throw Error("No port");
    const url = "http://127.0.0.1:" + addr.port + "/api/";
    const post = (value: unknown) =>
      fetch(url + "audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value),
      });
    assert.equal((await (await fetch(url + "health")).json()).ai, true);
    assert.equal((await post({})).status, 400);
    assert.equal((await post({ data: "a".repeat(270000) })).status, 413);
    const r = await (await post({ problem: demo() })).json();
    assert(r.error.includes("Gemini"));
    assert.equal(r.quality, 64);
    assert.equal(r.ai, undefined);
    assert.equal(
      (await (await post({ problem: demo(), ai: false })).json()).error,
      undefined,
    );
    for (let i = 4; i < 20; i++) await post({});
    assert.equal((await post({})).status, 429);
  } finally {
    server.close();
  }
});
