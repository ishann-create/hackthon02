import test from "node:test";
import assert from "node:assert/strict";
import { demo } from "../src/demo.js";
import { semantic } from "../server/gemini.js";
test("Gemini SDK retries a transient failure once and rejects invalid model JSON", async () => {
  const saved = globalThis.fetch;
  const old = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test-only";
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    if (calls === 1)
      return Response.json(
        { error: { message: "Unavailable" } },
        { status: 503 },
      );
    return Response.json({
      candidates: [{ content: { role: "model", parts: [{ text: "{}" }] } }],
    });
  };
  try {
    await assert.rejects(semantic(demo()), { name: "ZodError" });
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = saved;
    if (old === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = old;
  }
});
