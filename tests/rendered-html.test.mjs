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

test("includes educational profiles and accessible interactive interiors", async () => {
  const [education, sunProfile, panels] = await Promise.all([
    readFile(new URL("../data/planet-education.ts", import.meta.url), "utf8"),
    readFile(new URL("../data/sun.ts", import.meta.url), "utf8"),
    readFile(
      new URL("../components/solar-system/WorkspacePanels.tsx", import.meta.url),
      "utf8",
    ),
  ]);

  for (const planet of [
    "mercury",
    "venus",
    "earth",
    "mars",
    "jupiter",
    "saturn",
    "uranus",
    "neptune",
  ]) {
    assert.match(education, new RegExp(`\\b${planet}: \\{`));
  }

  assert.match(panels, /Composition/);
  assert.match(panels, /Time & climate/);
  assert.match(panels, /Interior layers/);
  assert.match(panels, /onPointerEnter/);
  assert.match(panels, /onFocus/);
  assert.match(panels, /aria-live="polite"/);
  assert.match(panels, /AnimatedNumber/);
  assert.match(panels, /SunInspector/);
  assert.match(sunProfile, /G2 V · yellow dwarf star/);
  assert.match(sunProfile, /90\.965/);
  assert.match(sunProfile, /Convection zone/);
  assert.match(sunProfile, /Radiative zone/);
  assert.match(sunProfile, /Core/);
});

test("tracks focus through camera controls and clears only on an empty click", async () => {
  const [context, scene, lab, styles] = await Promise.all([
    readFile(
      new URL("../contexts/SimulationContext.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/SolarScene.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/SolarSystemLab.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(context, /focusedObjectId/);
  assert.match(context, /clearSelection/);
  assert.match(scene, /trackingDelta/);
  assert.match(scene, /cancelTransitionRef\.current/);
  assert.match(scene, /onStart=\{\(\) => cancelFocusTransition\.current\?\.\(\)\}/);
  assert.doesNotMatch(scene, /onStart=\{releaseFocus\}/);
  assert.match(scene, /event\.button !== 0/);
  assert.match(scene, /pointerTravel <= 4/);
  assert.match(scene, /emptyPointerStart/);
  assert.match(scene, /side=\{BackSide\}/);
  assert.match(scene, /function SelectionReticle/);
  assert.match(scene, /<Billboard follow>/);
  assert.match(scene, /planet\.id === "saturn" \? 2\.68/);
  assert.doesNotMatch(scene, /planet\.displayRadius \* 1\.55/);
  assert.match(lab, /workspace\$\{selectedObjectId \? " has-inspector"/);
  assert.match(styles, /@keyframes meter-fill/);
  assert.match(styles, /@keyframes composition-fill/);
  assert.match(scene, /function SciFiCallout/);
  assert.match(scene, /visible=\{showLabels && selected\}/);
  assert.match(scene, /projectedDiameter/);
  assert.match(scene, /bodyExtent=\{reticleExtent\}/);
  assert.match(styles, /--callout-scale/);
  assert.match(styles, /\.callout-panel\s*\{[\s\S]*?left: 50%/);
  assert.match(styles, /transform: translateX\(-50%\)/);
  assert.match(styles, /\.callout-anchor\s*\{[\s\S]*?left: calc\(50% - 4px\)/);
  assert.match(styles, /\.callout-leader\s*\{[\s\S]*?transform: scaleY\(1\)/);
  assert.doesNotMatch(scene, /callout-joint/);
  assert.match(styles, /@keyframes callout-reveal/);
  assert.match(styles, /@keyframes callout-dismiss/);
});

test("uses scientific assets, visibility-enhanced body radii, and restrained VFX", async () => {
  const [data, sunData, scene, visuals, scales, mechanics, gaia] = await Promise.all([
    readFile(new URL("../data/planets.ts", import.meta.url), "utf8"),
    readFile(new URL("../data/sun.ts", import.meta.url), "utf8"),
    readFile(
      new URL("../components/solar-system/SolarScene.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/CelestialVisuals.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../lib/visual-scales.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/orbital-mechanics.ts", import.meta.url), "utf8"),
    readFile(
      new URL("../public/data/gaia-dr3-bright-stars.csv", import.meta.url),
      "utf8",
    ),
  ]);

  for (const planet of [
    "mercury",
    "venus",
    "earth",
    "mars",
    "jupiter",
    "saturn",
    "uranus",
    "neptune",
  ]) {
    assert.match(data, new RegExp(`/textures/planets/${planet}\\.jpg`));
  }

  assert.doesNotMatch(data, /displayRadius/);
  assert.match(data, /axialTiltDeg/);
  assert.match(data, /radiusKm: 69911/);
  assert.match(data, /radiusKm: 58232/);
  assert.match(sunData, /radiusKm: 700_000/);
  assert.match(scales, /DISPLAY_RADIUS_EXPONENT = 0\.47/);
  assert.match(scales, /EARTH_DISPLAY_RADIUS = 0\.48/);
  assert.match(scales, /Math\.pow\(radiusKm \/ EARTH_REFERENCE_RADIUS_KM/);
  assert.match(scene, /planetRenderRadius\(planet\.radiusKm\)/);
  assert.match(scene, /SUN_DISPLAY_RADIUS/);
  assert.match(scene, /axialRotationAngle\(planet\.rotationPeriodHours, date\)/);
  assert.doesNotMatch(scene, /rotation\.y \+= delta/);
  assert.match(mechanics, /const J2000_UNIX_TIME/);
  assert.match(mechanics, /elapsedHours \/ Math\.abs\(rotationPeriodHours\)/);
  assert.match(scene, /meshStandardMaterial/);
  assert.match(scene, /AtmosphereShell/);
  assert.match(scene, /PlanetaryRings/);
  assert.doesNotMatch(scene, /EffectComposer/);
  assert.doesNotMatch(scene, /<SSAO/);
  assert.doesNotMatch(scene, /<Autofocus/);
  assert.doesNotMatch(scene, /<Bloom/);
  assert.match(scene, /frameloop="demand"/);
  assert.match(scene, /dpr=\{\[1, 1\.5\]\}/);
  assert.match(scene, /antialias: true/);
  assert.doesNotMatch(scene, /AdaptiveDpr/);
  assert.match(visuals, /GaiaStarField/);
  assert.match(visuals, /equatorialToEcliptic/);
  assert.match(visuals, /slice\(1, 2501\)/);
  assert.match(gaia, /^source_id,ra,dec,parallax,phot_g_mean_mag,bp_rp/m);
  assert.ok(gaia.split(/\r?\n/).length >= 6000);
});
