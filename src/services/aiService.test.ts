/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from "node:assert/strict";
import test from "node:test";

test("processCommand defaults to the Queen local endpoint and parses the completion", async () => {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(
      JSON.stringify({ choices: [{ message: { content: "queen-ack" } }] }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  try {
    const { processCommand } = await import("./aiService.ts");
    const result = await processCommand("ping");

    assert.equal(result, "queen-ack");
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "http://100.106.48.80:8082/v1/chat/completions");
    const headers = calls[0].init.headers as Record<string, string>;
    assert.equal(headers["Content-Type"], "application/json");
    assert.equal(headers.Authorization, undefined);
    const body = JSON.parse(String(calls[0].init.body));
    assert.equal(body.model, "local");
    assert.equal(body.stream, false);
    assert.equal(body.messages[0].role, "system");
    assert.match(body.messages[0].content, /Queen/);
    assert.deepEqual(body.messages[1], { role: "user", content: "ping" });
  } finally {
    globalThis.fetch = original;
  }
});

test("a local resident call sends the bearer token only when a key is set", async () => {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(
      JSON.stringify({ choices: [{ message: { content: "chimera-ack" } }] }),
      { status: 200 },
    );
  };

  try {
    const { processCommand } = await import("./aiService.ts");
    const result = await processCommand("ping", {
      provider: "local",
      baseUrl: "http://100.106.48.80:8083",
      apiKey: "mesh-key",
      model: "chimera",
      residentName: "Chimera",
    });

    assert.equal(result, "chimera-ack");
    assert.equal(calls[0].url, "http://100.106.48.80:8083/v1/chat/completions");
    const headers = calls[0].init.headers as Record<string, string>;
    assert.equal(headers.Authorization, "Bearer mesh-key");
    const body = JSON.parse(String(calls[0].init.body));
    assert.equal(body.model, "chimera");
    assert.match(body.messages[0].content, /Chimera/);
  } finally {
    globalThis.fetch = original;
  }
});
