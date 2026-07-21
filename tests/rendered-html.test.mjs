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
  assert.match(html, /Orbital/);
  assert.match(html, /Real-time celestial systems/);
  assert.match(html, /NASA\/JPL model/);
  assert.match(html, /Simulation date/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/i);
});

test("uses a static cyber-mission Lab skin and a branded rate selector", async () => {
  const [panels, lab, labStyles, layout] = await Promise.all([
    readFile(
      new URL("../components/solar-system/WorkspacePanels.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/SolarSystemLab.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../app/lab-cyber-ui.css", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(layout, /import "\.\/lab-cyber-ui\.css"/);
  assert.match(labStyles, /--lab-magenta: #ff167f/);
  assert.match(labStyles, /\.side-panel\s*\{[\s\S]*?clip-path: polygon/);
  assert.match(labStyles, /\.inspector\s*\{[\s\S]*?animation: none/);
  assert.match(labStyles, /\.rate-selector-menu\s*\{/);
  assert.match(lab, /className="brand-wordmark"/);
  assert.match(lab, /<strong>ORBITAL<\/strong><b>\/LAB<\/b>/);
  assert.match(panels, /className="inspector-empty-state"/);
  assert.match(labStyles, /\.timeline-panel::after\s*\{[\s\S]*?content: none/);
  assert.doesNotMatch(labStyles, /AWAITING TARGET \/ SELECT AN OBJECT/);
  assert.match(panels, /function SimulationRateControl/);
  assert.match(panels, /aria-haspopup="listbox"/);
  assert.match(panels, /role="listbox"/);
  assert.match(panels, /event\.key === "ArrowDown"/);
  assert.match(panels, /closeAndRestoreFocus/);
  assert.doesNotMatch(panels, /<select[\s>]/);
});

test("gates startup on the complete scene and begins with no selected object", async () => {
  const [lab, entry, probe, menuPreloader, cursorWake, performanceBudget, scene, visuals, context, styles, layout] = await Promise.all([
    readFile(
      new URL("../components/solar-system/SolarSystemLab.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/MissionEntryTransition.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/StartupProbeVisual.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/MainMenuPreloader.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/CursorWakeEffect.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../lib/visual-performance.ts", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/SolarScene.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/CelestialVisuals.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../contexts/SimulationContext.tsx", import.meta.url),
      "utf8",
    ),
    Promise.all([
      readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
      readFile(new URL("../app/observatory.css", import.meta.url), "utf8"),
    ]).then((parts) => parts.join("\n")),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(context, /useState<CelestialObjectId \| null>\(null\)/);
  assert.match(lab, /function StartupScreen/);
  assert.match(lab, /role="progressbar"/);
  assert.match(lab, /Launch corridor ready/);
  assert.match(lab, /startup-ready-plate/);
  assert.match(lab, />\s*Ready\s*</);
  assert.match(lab, /setStartupPhase\("ready"\)/);
  assert.match(lab, /setStartupPhase\("launching"\)/);
  assert.match(lab, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(lab, /remainingMinimum \+ 820/);
  assert.match(lab, /onProgress=\{handleSceneProgress\}/);
  assert.match(lab, /onReady=\{handleSceneReady\}/);
  assert.match(lab, /if \(!sceneReady \|\| !probeReady\) return/);
  assert.match(lab, /onProbeReady=\{handleProbeReady\}/);
  assert.match(lab, /PARKER SOLAR PROBE \/ NASA VTAD/);
  assert.match(lab, /PROBE_CALLOUTS/);
  assert.match(lab, /startup-signal-corruption/);
  assert.match(lab, /startup-glitch-title/);
  assert.match(lab, /startup-cover-frame/);
  assert.match(lab, /StartupSignalField/);
  assert.match(lab, /StartupHudDetails/);
  assert.match(lab, /startup-live-scene/);
  assert.match(lab, /wakeSurfaceRef=\{wakeSurfaceRef\}/);
  assert.match(lab, /data-wake-reactive="text"/);
  assert.doesNotMatch(lab, /parallaxPointerRef/);
  assert.doesNotMatch(lab, /--startup-scene-transform/);
  assert.doesNotMatch(lab, /--probe-hover-transform/);
  assert.match(lab, />\s*Mission Lab\s*</);
  assert.match(lab, /MissionEntryTransition/);
  assert.match(lab, /menuPreloaderVisible/);
  assert.match(lab, /ready=\{probeReady && menuFontsReady\}/);
  assert.match(lab, /is-preloading/);
  assert.doesNotMatch(lab, /startup-begin/);
  assert.doesNotMatch(lab, /og-cyber\.png/);
  assert.match(probe, /parker-probe-rig\.png/);
  assert.match(probe, /function ParkerProbePlate/);
  assert.match(probe, /function ProbePlateImage/);
  assert.doesNotMatch(probe, /onPointerMove/);
  assert.doesNotMatch(probe, /og-cyber\.png/);
  assert.doesNotMatch(probe, /parker-solar-probe\.glb/);
  assert.doesNotMatch(probe, /function ProbeThrusters/);
  assert.doesNotMatch(probe, /startup-probe-attitude-jet/);
  assert.doesNotMatch(probe, /startup-probe-propulsion/);
  assert.doesNotMatch(probe, /startup-probe-plume-plate/);
  assert.doesNotMatch(probe, /startup-probe-plume-hotspot/);
  assert.doesNotMatch(probe, /startup-probe-relight/);
  assert.match(probe, /CursorWakeEffect/);
  assert.doesNotMatch(probe, /data-wake-reactive="artwork"/);
  assert.doesNotMatch(probe, /startup-probe-depth/);
  assert.doesNotMatch(probe, /startup-probe-signal-noise/);
  assert.match(probe, /image\s*\.decode\(\)/);
  assert.match(probe, /function StaticMissionBackdrop/);
  assert.match(probe, /startup-probe-backdrop/);
  assert.doesNotMatch(probe, /startup-probe-plate-image--glitch/);
  assert.match(probe, /reportedReady\.current = true/);
  assert.doesNotMatch(probe, /@react-three\/fiber/);
  assert.doesNotMatch(probe, /<Canvas/);
  assert.doesNotMatch(probe, /useFrame|useThree|invalidate/);
  assert.match(menuPreloader, /PRELOADER_MINIMUM_MS = 1_650/);
  assert.match(menuPreloader, /readyAtRef/);
  assert.match(menuPreloader, /--preloader-progress/);
  assert.match(menuPreloader, /requestAnimationFrame\(update\)/);
  assert.match(menuPreloader, /menu-preloader-corridor/);
  assert.match(menuPreloader, /menu-preloader-identity/);
  assert.match(menuPreloader, /Real-time celestial simulation · orbital systems workspace/);
  assert.doesNotMatch(menuPreloader, /preloader-board/);
  assert.match(menuPreloader, /is-exiting/);
  assert.match(scene, /SCENE_TEXTURE_PATHS/);
  assert.match(scene, /useTexture\.preload\(path\)/);
  assert.match(scene, /function TextureAssetsReady/);
  assert.match(scene, /function SceneRenderReady/);
  assert.match(scene, /renderedFrames\.current < 3/);
  assert.match(scene, /maxStars=\{gaiaStarCount\}/);
  assert.match(visuals, /export function GaiaStarField/);
  assert.match(visuals, /onReady\?\.\(\)/);
  assert.match(styles, /\.startup-screen\s*\{/);
  assert.match(styles, /--startup-progress/);
  assert.match(styles, /@keyframes startup-scan/);
  assert.match(styles, /\.startup-probe-render\s*\{/);
  assert.match(styles, /\.startup-screen\.is-preloading \.startup-live-scene\s*\{[^}]*visibility: hidden;/s);
  assert.match(styles, /\.startup-probe-backdrop\s*\{/);
  assert.match(styles, /\.startup-live-scene\s*\{/);
  assert.match(styles, /\.startup-cursor-wake\s*\{/);
  assert.doesNotMatch(styles, /--startup-far-transform/);
  assert.doesNotMatch(styles, /--startup-near-transform/);
  assert.match(styles, /\.menu-preloader\s*\{/);
  assert.match(styles, /@keyframes menu-preloader-frame-tunnel/);
  assert.match(styles, /@keyframes menu-preloader-wordmark-glitch/);
  assert.match(styles, /\.startup-probe-plate\s*\{/);
  assert.match(styles, /@keyframes startup-probe-plate-drift/);
  assert.doesNotMatch(styles, /@keyframes startup-probe-attitude-pulse/);
  assert.doesNotMatch(styles, /startup-probe-(?:propulsion|plume)/);
  assert.doesNotMatch(styles, /vacuum-exhaust\.png/);
  assert.match(styles, /\.startup-probe-render\s*\{[^}]*cursor: default;/s);
  assert.doesNotMatch(styles, /\.startup-probe-plate-hover\.is-wake-active/);
  assert.match(styles, /@keyframes startup-probe-callout-drift/);
  assert.doesNotMatch(styles, /\.startup-parallax-scene/);
  assert.match(styles, /\.probe-callout-card\s*\{/);
  assert.match(lab, /useRandomCalloutGlitches/);
  assert.match(lab, /is-pixel-tearing/);
  assert.match(lab, /probe-callout-pixel-tear/);
  assert.match(styles, /@keyframes probe-callout-chroma-burst/);
  assert.match(styles, /@keyframes probe-callout-tear-cyan/);
  assert.match(styles, /@keyframes probe-callout-tear-magenta/);
  assert.match(styles, /\.startup-signal-field\s*\{/);
  assert.match(styles, /\.startup-hud-details\s*\{/);
  assert.match(styles, /@keyframes startup-telemetry-jitter/);
  assert.match(styles, /@keyframes startup-ready-glitch/);
  assert.match(styles, /@keyframes startup-title-glitch-a/);
  assert.match(styles, /@keyframes startup-cover-glitch/);
  assert.match(styles, /@keyframes startup-callout-line/);
  assert.doesNotMatch(styles, /@keyframes startup-corner-energy/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(styles, /\.mission-entry-transition\s*\{/);
  assert.match(layout, /Space_Grotesk/);
  assert.match(layout, /Oxanium/);
  assert.match(layout, /rel="preload"/);
  assert.match(layout, /parker-probe-rig\.png/);
  assert.match(layout, /fetchPriority="high"/);
  assert.match(layout, /className=\{`\$\{spaceGrotesk\.variable\} \$\{oxanium\.variable\}`\}/);
  assert.match(entry, /ENTRY_LANES/);
  assert.match(entry, /mission-entry-aperture/);
  assert.match(entry, /mission-entry-copy/);
  assert.match(entry, /setTimeout\(onComplete, durationMs\)/);
  assert.match(cursorWake, /WAKE_LIFETIME_MS = 380/);
  assert.match(cursorWake, /MAX_WAKE_POINTS = 14/);
  assert.match(cursorWake, /MIN_PAINT_INTERVAL_MS = 30/);
  assert.match(cursorWake, /pointermove/);
  assert.match(cursorWake, /requestAnimationFrame\(draw\)/);
  assert.match(cursorWake, /targets\.forEach\(resetTarget\)/);
  assert.doesNotMatch(cursorWake, /useState/);
  assert.match(performanceBudget, /hardwareConcurrency/);
  assert.match(performanceBudget, /deviceMemory/);
  assert.match(performanceBudget, /antialias: false/);
  assert.match(performanceBudget, /gaiaStarCount: 4_800/);
  assert.match(performanceBudget, /sceneFps: 20/);
  assert.match(scene, /SimulationFrameDriver maxFps=\{sceneFps\}/);
  assert.match(scene, /powerPreference: "low-power"/);
  assert.match(scene, /if \(!document\.hidden\) invalidate\(\)/);
  assert.doesNotMatch(lab, /Initializing orbital renderer/);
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
  const [context, scene, lab, panels, styles] = await Promise.all([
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
    readFile(
      new URL("../components/solar-system/WorkspacePanels.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(context, /focusedObjectId/);
  assert.match(context, /clearSelection/);
  assert.match(scene, /trackingDelta/);
  assert.match(
    scene,
    /if \(focusedOrbitingBody\) \{[\s\S]*?isPlaying[\s\S]*?: renderedPosition/,
  );
  assert.doesNotMatch(
    scene,
    /if \(focusedOrbitingBody && isPlaying\)[\s\S]*?else \{\s*targetPosition\.current\.set\(0, 0, 0\)/,
  );
  assert.match(panels, /onClick=\{\(\) => focusObject\(objectId\)\}/);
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
  assert.match(lab, /className="workspace has-inspector"/);
  assert.match(styles, /\.inspector-empty/);
  assert.match(styles, /@keyframes meter-fill/);
  assert.match(styles, /@keyframes composition-fill/);
  assert.match(scene, /function SciFiCallout/);
  assert.match(scene, /visible=\{showLabels && selected\}/);
  assert.doesNotMatch(scene, /projectedDiameter|bodyExtent=|scaleRef/);
  assert.doesNotMatch(styles, /--callout-scale/);
  assert.match(styles, /\.celestial-callout-frame\s*\{[\s\S]*?width: 168px;[\s\S]*?height: 84px;/);
  assert.match(styles, /\.callout-panel\s*\{[\s\S]*?left: 50%/);
  assert.match(styles, /\.callout-panel\s*\{[\s\S]*?width: 132px;/);
  assert.match(styles, /\.callout-panel strong\s*\{[\s\S]*?font-size: 13px;/);
  assert.match(styles, /transform: translateX\(-50%\)/);
  assert.match(styles, /\.callout-anchor\s*\{[\s\S]*?left: calc\(50% - 4px\)/);
  assert.match(styles, /\.callout-leader\s*\{[\s\S]*?height: 30px;[\s\S]*?transform: scaleY\(1\)/);
  assert.doesNotMatch(scene, /callout-joint/);
  assert.match(styles, /@keyframes callout-reveal/);
  assert.match(styles, /@keyframes callout-dismiss/);
});

test("uses scientific assets, visibility-enhanced body radii, and restrained VFX", async () => {
  const [data, sunData, scene, visuals, scales, mechanics, gaia, milkyWay] = await Promise.all([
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
    readFile(
      new URL("../public/textures/space/nasa-milky-way-2020.jpg", import.meta.url),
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
  assert.match(scales, /DISPLAY_RADIUS_EXPONENT = 0\.42/);
  assert.match(scales, /EARTH_DISPLAY_RADIUS = 0\.66/);
  assert.match(scales, /Math\.pow\(radiusKm \/ EARTH_REFERENCE_RADIUS_KM/);
  assert.match(scene, /planetRenderRadius\(planet\.radiusKm\)/);
  assert.match(scene, /SUN_DISPLAY_RADIUS/);
  assert.match(scene, /primeMeridianAngle\(planet\.rotation, date\)/);
  assert.doesNotMatch(scene, /rotation\.y \+= delta/);
  assert.match(mechanics, /const J2000_UNIX_TIME/);
  assert.match(mechanics, /rotation\.rateDegPerDay \* elapsedDays/);
  assert.match(mechanics, /rotation\.phaseTerms/);
  assert.match(scene, /visualPoleTiltDeg\(planet\.axialTiltDeg\)/);
  assert.match(scene, /meshStandardMaterial/);
  assert.match(scene, /AtmosphereShell/);
  assert.match(scene, /PlanetaryRings/);
  assert.doesNotMatch(scene, /EffectComposer/);
  assert.doesNotMatch(scene, /<SSAO/);
  assert.doesNotMatch(scene, /<Autofocus/);
  assert.doesNotMatch(scene, /<Bloom/);
  assert.match(scene, /frameloop="demand"/);
  assert.match(scene, /performanceBudget\.sceneDpr/);
  assert.match(scene, /antialias: performanceBudget\.antialias/);
  assert.doesNotMatch(scene, /AdaptiveDpr/);
  assert.doesNotMatch(scene, /function SunRays/);
  assert.doesNotMatch(scene, /sunRaysFragmentShader/);
  assert.doesNotMatch(scene, /AdditiveBlending/);
  assert.match(visuals, /GaiaStarField/);
  assert.match(visuals, /equatorialToEcliptic/);
  assert.match(visuals, /slice\(1, maxStars \+ 1\)/);
  assert.match(visuals, /cameraPosition \+ position/);
  assert.match(scene, /nasa-milky-way-2020\.jpg/);
  assert.match(scene, /EquirectangularReflectionMapping/);
  assert.doesNotMatch(scene, /gridHelper/);
  assert.match(gaia, /^source_id,ra,dec,parallax,phot_g_mean_mag,bp_rp/m);
  assert.ok(gaia.split(/\r?\n/).length >= 16000);
  assert.ok(milkyWay.byteLength > 1_000_000);
});

test("keeps every planet rotation tied to the authoritative simulation clock", async () => {
  const [data, mechanics, scene, context, panels] = await Promise.all([
    readFile(new URL("../data/planets.ts", import.meta.url), "utf8"),
    readFile(new URL("../lib/orbital-mechanics.ts", import.meta.url), "utf8"),
    readFile(
      new URL("../components/solar-system/SolarScene.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../contexts/SimulationContext.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/WorkspacePanels.tsx", import.meta.url),
      "utf8",
    ),
  ]);

  const expectedRates = {
    mercury: 6.1385108,
    venus: -1.4813688,
    earth: 360.9856235,
    mars: 350.891982443297,
    jupiter: 870.536,
    saturn: 810.7939024,
    uranus: -501.1600928,
    neptune: 541.1397757,
  };

  for (const [id, expectedRate] of Object.entries(expectedRates)) {
    const start = data.indexOf(`id: "${id}"`);
    assert.notEqual(start, -1, `${id} must exist in the planet data`);
    const nextPlanet = data.indexOf("\n  {", start + 1);
    const planetBlock = data.slice(start, nextPlanet === -1 ? data.length : nextPlanet);
    const rate = Number(planetBlock.match(/rateDegPerDay: ([+-]?[\d.]+)/)?.[1]);
    assert.equal(rate, expectedRate, `${id} must use its pck00011 angular rate`);
  }

  assert.match(data, /primeMeridianAtJ2000Deg/);
  assert.match(data, /amplitudeDeg: 0\.584542/);
  assert.match(data, /amplitudeDeg: -0\.48/);
  assert.match(mechanics, /\(\(angleDeg % 360\) \+ 360\) % 360/);
  assert.match(scene, /previousFrameTimeMs/);
  assert.match(scene, /performance\.now\(\)/);
  assert.match(scene, /advanceSimulation\(elapsedSeconds\)/);
  assert.match(scene, /\}, -100\);/);
  assert.match(context, /useState<SimulationRateId>\("day"\)/);
  assert.match(context, /const elapsed = Math\.max\(0, elapsedSeconds\)/);
  assert.doesNotMatch(context, /Math\.min\(elapsedSeconds/);
  assert.match(context, /function addUtcMonthsClamped/);
  assert.match(
    context,
    /rate === "month" \? 1 : rate === "half-year" \? 6 : 12/,
  );
  assert.match(context, /simulationDateAtElapsed/);
  assert.match(context, /MAX_SIMULATION_TIMESTAMP = Date\.UTC\(2050/);
  assert.match(context, /setPlayingState\(false\)/);
  assert.match(panels, /24 hours \/ sec/);
  assert.match(panels, /1 hour \/ sec/);
  assert.match(panels, /6 hours \/ sec/);
  assert.match(panels, /7 days \/ sec/);
  assert.match(panels, /1 calendar month \/ sec/);
  assert.match(panels, /6 months \/ sec/);
  assert.match(panels, /1 calendar year \/ sec/);
  assert.match(context, /event\.code === "Space"/);
});

test("adds source-backed dwarf planets, major asteroids, and an optimized belt", async () => {
  const [smallBodies, scene, visuals, panels, ceresTexture, plutoTexture, vestaTexture] = await Promise.all([
    readFile(new URL("../data/small-bodies.ts", import.meta.url), "utf8"),
    readFile(
      new URL("../components/solar-system/SolarScene.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/CelestialVisuals.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/WorkspacePanels.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../public/textures/small-bodies/ceres.jpg", import.meta.url)),
    readFile(new URL("../public/textures/small-bodies/pluto.jpg", import.meta.url)),
    readFile(new URL("../public/textures/small-bodies/vesta.jpg", import.meta.url)),
  ]);

  for (const id of ["ceres", "pluto", "haumea", "makemake", "eris"]) {
    assert.match(smallBodies, new RegExp(`id: "${id}"`));
  }
  for (const id of ["vesta", "pallas", "hygiea"]) {
    assert.match(smallBodies, new RegExp(`id: "${id}"`));
  }
  assert.match(smallBodies, /function fromSbdb/);
  assert.match(smallBodies, /meanMotionDegPerDay/);
  assert.match(smallBodies, /ssd-api\.jpl\.nasa\.gov\/sbdb\.api/);
  assert.match(smallBodies, /\/textures\/small-bodies\/ceres\.jpg/);
  assert.match(smallBodies, /\/textures\/small-bodies\/pluto\.jpg/);
  assert.match(smallBodies, /\/textures\/small-bodies\/vesta\.jpg/);
  assert.match(smallBodies, /surfaceVisualBasis/);
  assert.ok(ceresTexture.byteLength > 100_000);
  assert.ok(plutoTexture.byteLength > 100_000);
  assert.ok(vestaTexture.byteLength > 100_000);
  assert.match(scene, /dwarfPlanets\.map/);
  assert.match(scene, /representativeAsteroids\.map/);
  assert.match(scene, /MappedSmallBodyMesh/);
  assert.match(scene, /GeneratedSmallBodyMesh/);
  assert.match(scene, /AsteroidBeltField/);
  assert.match(visuals, /function fractalNoise3d/);
  assert.match(visuals, /const sphereX = cosLatitude \* Math\.cos\(longitude\)/);
  assert.doesNotMatch(visuals, /Math\.floor\(x \/ 11\)/);
  assert.match(visuals, /haumea-dark-red-region/);
  assert.match(visuals, /buildAsteroidBelt\(count = 1400\)/);
  assert.match(visuals, /Math\.abs\(a - 2\.5\)/);
  assert.match(visuals, /<points frustumCulled=\{false\}/);
  assert.match(panels, /SceneLayerMenu/);
  assert.match(panels, /setSceneGroupVisible/);
  assert.match(panels, /highlightGroup/);
  assert.match(panels, /Surface visual/);
  assert.match(panels, /NASA surface visual/);
});

test("keeps belt playback live through orbit-spacing changes and uses a one-page inspector", async () => {
  const [visuals, panels, styles, mercuryTexture, planetData] = await Promise.all([
    readFile(
      new URL("../components/solar-system/CelestialVisuals.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/WorkspacePanels.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../public/textures/planets/mercury.jpg", import.meta.url)),
    readFile(new URL("../data/planets.ts", import.meta.url), "utf8"),
  ]);

  assert.match(
    visuals,
    /materialRef\.current\.uniforms\.uOrbitSpacing\.value = orbitSpacing/,
  );
  assert.doesNotMatch(
    visuals,
    /\[getSimulationDate, highlighted, orbitSpacing\]/,
  );
  assert.match(panels, /className="inspector-overview-grid"/);
  assert.match(panels, /className="inspector-data-grid"/);
  assert.match(styles, /\.inspector\s*\{[\s\S]*?overflow-y: hidden;/);
  assert.match(styles, /\.inspector-overview-grid,/);
  assert.match(styles, /grid-template-columns: 276px minmax\(420px, 1fr\) 420px/);
  assert.ok(mercuryTexture.byteLength > 500_000);
  assert.match(planetData, /NASA MESSENGER PIA17386/);
});

test("keeps small bodies visible and scopes the locating pulse to the browser", async () => {
  const [context, panels, scene, visuals, scales] = await Promise.all([
    readFile(
      new URL("../contexts/SimulationContext.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/WorkspacePanels.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/SolarScene.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../components/solar-system/CelestialVisuals.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../lib/visual-scales.ts", import.meta.url), "utf8"),
  ]);

  const sceneSelectStart = context.indexOf("const selectObject = useCallback");
  const browserSelectStart = context.indexOf(
    "const selectObjectFromBrowser = useCallback",
  );
  const browserSelectEnd = context.indexOf(
    "const clearSelection = useCallback",
    browserSelectStart,
  );
  assert.doesNotMatch(
    context.slice(sceneSelectStart, browserSelectStart),
    /flashObject/,
  );
  assert.match(
    context.slice(browserSelectStart, browserSelectEnd),
    /flashObject\(id\)/,
  );
  assert.match(panels, /onClick=\{\(\) => selectObjectFromBrowser\(/);
  assert.match(scene, /emissiveMap=\{texture\}/);
  assert.match(scene, /ambientLight color="#9db4c2" intensity=\{0\.22\}/);
  assert.match(scene, /performance\.now\(\) - highlightStartedAt\.current/);
  assert.match(visuals, /convertLinearToSRGB\(\)/);
  assert.match(visuals, /float proximityScale = clamp\(74\.0 \/ distanceToCamera/);
  assert.match(visuals, /1\.5,[\s\S]*?10\.5/);
  assert.match(visuals, /float silhouette =/);
  assert.match(visuals, /float surfaceDepth = sqrt/);
  assert.match(visuals, /float craterDistance = length/);
  assert.match(scales, /Math\.max\([\s\S]*?0\.34/);
  assert.match(scales, /0\.62 \* Math\.pow/);
});
