import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Orbital Lab workspace", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Orbital Lab — Interactive Solar System<\/title>/i);
  assert.match(html, /ORBITAL/);
  assert.match(html, /Solar system workspace/);
  assert.match(html, /NASA\/JPL model/);
  assert.match(html, /Simulation date/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/i);
});

test("keeps NASA/JPL data and orbital math separated from the scene", async () => {
  const [data, mechanics, scene, lab] = await Promise.all([
    readFile(new URL("../data/planets.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/orbital-mechanics.ts", import.meta.url), "utf8"),
    readFile(
      new URL("../components/solar-system/SolarScene.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/SolarSystemLab.tsx", import.meta.url),
      "utf8",
    ),
  ]);

  assert.match(data, /JPL approximate Keplerian elements/);
  assert.match(mechanics, /solveEccentricAnomaly/);
  assert.match(mechanics, /heliocentricPosition/);
  assert.match(scene, /<Canvas/);
  assert.match(scene, /<OrbitControls/);
  assert.match(lab, /dynamic\(/);
  assert.match(lab, /ssr:\s*false/);
});
