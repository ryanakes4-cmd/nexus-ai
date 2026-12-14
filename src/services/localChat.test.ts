/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from "node:assert/strict";
import test from "node:test";
import { buildLocalChatRequest, chatCompletionsUrl } from "./localChat.ts";

const SYSTEM = "You are Nexus.";

test("chat completions URL is built from the resident base", () => {
  assert.equal(
    chatCompletionsUrl("http://100.106.48.80:8082"),
    "http://100.106.48.80:8082/v1/chat/completions",
  );
  assert.equal(
    chatCompletionsUrl("http://100.106.48.80:8083/"),
    "http://100.106.48.80:8083/v1/chat/completions",
  );
});

test("local request is an OpenAI chat completion without a bearer by default", () => {
  const request = buildLocalChatRequest({
    prompt: "status",
    baseUrl: "http://100.106.48.80:8082",
    systemPrompt: SYSTEM,
  });

  assert.equal(request.method, "POST");
  assert.equal(request.url, "http://100.106.48.80:8082/v1/chat/completions");
  assert.equal("Authorization" in request.headers, false);
  assert.deepEqual(request.headers, { "Content-Type": "application/json" });
  assert.deepEqual(request.body, {
    model: "local",
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: "status" },
    ],
    stream: false,
  });
});

test("bearer token and model passthrough are optional", () => {
  const request = buildLocalChatRequest({
    prompt: "status",
    baseUrl: "http://100.106.48.80:8083",
    apiKey: "  mesh-key  ",
    model: " chimera ",
    systemPrompt: SYSTEM,
  });

  assert.equal(request.headers.Authorization, "Bearer mesh-key");
  assert.equal(request.body.model, "chimera");
});

test("blank credentials do not send Authorization", () => {
  const request = buildLocalChatRequest({
    prompt: "status",
    baseUrl: "http://100.106.48.80:8082",
    apiKey: "   ",
    model: " ",
    systemPrompt: SYSTEM,
  });

  assert.equal(request.headers.Authorization, undefined);
  assert.equal(request.body.model, "local");
});
