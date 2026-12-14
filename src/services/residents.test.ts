/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from "node:assert/strict";
import test from "node:test";
import { RESIDENT_DEFAULTS, resolveResidents } from "./residents.ts";

test("default residents point at the tailnet hermes endpoints", () => {
  const residents = resolveResidents();
  const byId = Object.fromEntries(residents.map((resident) => [resident.id, resident]));

  assert.equal(byId.queen.baseUrl, RESIDENT_DEFAULTS.queen);
  assert.equal(byId.jamie.baseUrl, RESIDENT_DEFAULTS.jamie);
  assert.equal(byId.chimera.baseUrl, RESIDENT_DEFAULTS.chimera);
  assert.equal(byId.queen.baseUrl, "http://100.106.48.80:8082");
  assert.equal(byId.jamie.baseUrl, "http://100.106.48.80:8082");
  assert.equal(byId.chimera.baseUrl, "http://100.106.48.80:8083");
  assert.equal(byId.queen.model, "local");
  assert.equal(byId.queen.avatar.src, "/avatars/queen.glb");
  assert.equal(byId.jamie.avatar.src, "/avatars/jamie.glb");
  assert.equal(byId.chimera.avatar.format, "glb");
  assert.equal(byId.chimera.avatar.src, "/avatars/chimera.glb");
});

test("Jamie follows a Queen URL override unless given a URL of its own", () => {
  const moved = resolveResidents({ VITE_QUEEN_URL: "http://10.0.0.8:8082/" });
  const queen = moved.find((resident) => resident.id === "queen");
  const jamie = moved.find((resident) => resident.id === "jamie");
  const chimera = moved.find((resident) => resident.id === "chimera");

  assert.equal(queen?.baseUrl, "http://10.0.0.8:8082");
  assert.equal(jamie?.baseUrl, "http://10.0.0.8:8082");
  assert.equal(chimera?.baseUrl, RESIDENT_DEFAULTS.chimera);

  const split = resolveResidents({
    VITE_QUEEN_URL: "http://10.0.0.8:8082",
    VITE_JAMIE_URL: "http://10.0.0.9:8082/",
    VITE_CHIMERA_URL: "http://10.0.0.10:8083",
    VITE_LOCAL_MODEL: "mesh",
    VITE_CHIMERA_MODEL: "chimera-custom",
  });
  assert.equal(split.find((resident) => resident.id === "jamie")?.baseUrl, "http://10.0.0.9:8082");
  assert.equal(split.find((resident) => resident.id === "queen")?.model, "mesh");
  assert.equal(split.find((resident) => resident.id === "chimera")?.model, "chimera-custom");
});
