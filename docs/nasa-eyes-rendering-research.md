# NASA Eyes rendering research

Research date: 2026-07-20

This note separates verified public documentation from implementation details
inferred by inspecting the current public NASA Eyes web application. It is a
design reference for Orbital Lab, not a claim that Orbital Lab reproduces
NASA's internal tooling or navigation pipeline.

## Verified public information

- NASA describes Eyes as browser-based 3D visualizations driven by real NASA
  data and imagery. The Solar System experience includes planets, moons,
  asteroids, comets, and spacecraft missions.
  <https://science.nasa.gov/eyes/>
- NASA says the team converts complex mission CAD into lightweight models
  optimized for the web. This supports using deliberately reduced glTF assets
  rather than placing engineering CAD directly in an interactive scene.
  <https://science.nasa.gov/eyes/>
- JPL documents a browser visualization stack developed with C++, JavaScript,
  and WebGL, using high-resolution planetary imagery, rendered geometry, and
  artist renderings where direct observation is unavailable.
  <https://www-robotics.jpl.nasa.gov/what-we-do/research-tasks/browser-based-exoplanet-visualization-for-education-public-outreach-and-engineering/>
- JPL publishes separate equatorial and polar radii for planets. Those values
  establish that worlds should be rendered as oblate spheroids rather than
  interchangeable perfect spheres.
  <https://ssd.jpl.nasa.gov/planets/phys_par.html>
- NASA's Mars MOLA products are an example of mission-derived topography that
  can support terrain displacement or normal mapping at close range.
  <https://svs.gsfc.nasa.gov/1090/>

## Current public-bundle observations

Inspection of the public Eyes on the Solar System application on 2026-07-20
shows named Three.js/WebGL modules for spheroid and texture level-of-detail,
KTX2/Basis texture loading, Draco-compressed glTF loading, atmosphere
components, and multiple cube-face texture tiers. Public configuration also
separates static assets, dynamic assets, and a SPICE-backed data service.

These are implementation inferences from readable public application bundles,
not an official NASA architecture specification:

- application: <https://eyes.nasa.gov/apps/solar-system/>
- static assets: <https://eyes.nasa.gov/assets/static>
- dynamic assets: <https://eyes.nasa.gov/assets/dynamic>

## Techniques adopted in Orbital Lab

1. **Scientifically shaped worlds.** Planet meshes now use JPL equatorial
   radii and a volume-preserving polar scale derived from the mean radius. The
   overview still uses a disclosed visibility scale, but each body's flattening
   is independent from that display-radius curve.
2. **Focus-dependent detail.** Selected planets and small bodies use denser
   geometry while overview bodies stay lighter. This concentrates vertices
   where the user can actually see them.
3. **Sun-aware atmosphere.** Atmosphere rims respond to surface normal, view
   direction, and the Sun direction rather than forming a uniform neon shell.
4. **Closer inspection framing.** Focus distance was reduced so mapped surface
   detail occupies more of the viewport without increasing the global render
   cost.
5. **A real-time 3D startup artifact.** The loading experience uses a small
   modeled survey probe, a single-draw star field, and three guide curves. It
   is not a pre-rendered bitmap and honors reduced-motion preferences.
6. **Mission-first interface.** The 3D scene is the workspace. Catalog,
   timeline, layer control, and tabbed object telemetry float above it as
   instruments rather than subdividing it into a conventional dashboard.

## Deliberately deferred work

- KTX2/Basis conversion and a Draco/glTF mission-model pipeline require a
  versioned asset build and device-capability fallbacks. They should be added
  only with measurable memory and startup-time gains.
- Full SPICE ingestion would materially change the data pipeline. The current
  educational orbital model remains clearly separated from navigation-grade
  ephemerides.
- Global terrain displacement is not applied to every world. It would invent
  precision for bodies without mapped elevation and would add silhouette and
  tessellation cost in the overview.
- Blur-heavy bloom, SSAO, and depth-of-field remain excluded. They conflict
  with Orbital Lab's sharp vector-like HUD and established 60-fps target.
