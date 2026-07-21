# Scientific visual assets

The scene uses browser-optimized derivatives of public scientific assets. The
files are kept local so the simulation remains fast and deterministic.

## Planet surfaces

- Mercury: NASA/JHU-APL/Carnegie MESSENGER enhanced-color global map
  (PIA17386), supplied as a simple cylindrical mosaic and downsampled to
  2048 × 1024 for the browser:
  <https://science.nasa.gov/photojournal/enhanced-color-mercury-map/>
- Venus, Mars, Jupiter, Saturn, Uranus, and Neptune: NASA/JPL Solar
  System Simulator cylindrical texture maps:
  <https://space.jpl.nasa.gov/tmaps/>
- Earth: NASA/GSFC Scientific Visualization Studio, Blue Marble Next
  Generation (Terra/Aqua MODIS), 2048 × 1024 no-cloud equirectangular map:
  <https://svs.gsfc.nasa.gov/3615/>

JPL notes that the terrestrial maps are assembled from mission/USGS data and
that the giant-planet maps are representative snapshots: their visible cloud
patterns evolve, so they are not permanent surfaces.

## Dwarf planets and main-belt bodies

The five officially recognized dwarf planets (Ceres, Pluto, Haumea, Makemake,
and Eris) and the representative asteroids Vesta, Pallas, and Hygiea use
physical values from NASA object profiles and orbital solutions from JPL's
Small-Body Database. JPL's osculating mean longitude is rewound from the
published solution epoch to J2000 and advanced with the solution's mean motion;
this is a fast educational two-body propagation, not a mission-navigation
N-body ephemeris.

`textures/small-bodies/ceres.jpg`, `pluto.jpg`, and `vesta.jpg` are 2048 × 1024
browser derivatives of the equirectangular diffuse maps in NASA VTAD's official
Ceres, Pluto, and Vesta glTF models. Ceres and Vesta are based on Dawn mission
mapping; Pluto is based on New Horizons mapping. These three bodies therefore
use mapped global imagery rather than generated terrain.

- NASA Ceres 3D model: <https://science.nasa.gov/resource/ceres-3d-model/>
- NASA Pluto global color map: <https://science.nasa.gov/resource/pluto-global-color-map/>
- NASA Pluto 3D model: <https://science.nasa.gov/resource/pluto-3d-model/>
- NASA Vesta 3D model: <https://science.nasa.gov/resource/vesta-3d-model/>

Haumea, Makemake, Eris, Pallas, and Hygiea have not received comparable
spacecraft global imaging. Their renderer therefore avoids invented mapped
craters and uses a seamless, low-contrast surface constrained by measured
albedo, spectral class, and NASA's surface description. Continuous 3D noise is
sampled on a unit sphere, so longitude seams and polar pinwheels cannot form.
Haumea includes its observed darker red region; its placement is illustrative,
not a cartographic longitude claim. The inspector labels each visual as either
a NASA mission mosaic or an observation-constrained illustration.

NASA dwarf planets: <https://science.nasa.gov/dwarf-planets/>

NASA asteroid facts: <https://science.nasa.gov/solar-system/asteroids/facts/>

JPL Small-Body Database API: <https://ssd-api.jpl.nasa.gov/doc/sbdb.html>

The dense main belt is a 1,400-particle representative visualization spanning
roughly 2.08–3.40 AU. Its inclination and eccentricity distributions are
deterministic and its major Kirkwood gaps are retained. It renders in one GPU
draw call; it is not a catalog of every known asteroid. Close-up particles use
deterministic irregular silhouettes, directional rocky shading, and a small
crater cue inside the point shader. Their screen size is visibility-enhanced
and does not claim to show the belt's bodies at physical scale.

## Star positions and colors

`data/gaia-dr3-bright-stars.csv` is a 16,000-row browser subset queried from the
official ESA Gaia Archive TAP service. The renderer preserves catalog sky
angles, uses positive parallax for a logarithmically compressed depth cue, and
maps Gaia BP−RP color index and G magnitude to point color and brightness. Rows
without usable parallax receive deterministic visual depth; their sky direction
is still the catalog value.

At Solar System scale, stellar parallax from an interactive camera move would
be imperceptible. The shader therefore keeps the catalog volume centered on the
camera while allowing it to rotate with the view. This removes the false
"nearby room" effect without replacing individual stars with random points.

```sql
SELECT TOP 16000
  source_id, ra, dec, parallax, phot_g_mean_mag, bp_rp
FROM gaiadr3.gaia_source
WHERE phot_g_mean_mag IS NOT NULL
  AND phot_g_mean_mag < 11.5
ORDER BY phot_g_mean_mag ASC
```

Gaia Archive: <https://gea.esac.esa.int/archive/>

## Milky Way background

`textures/space/nasa-milky-way-2020.jpg` is a browser-optimized 4096 × 2048
derivative of NASA/GSFC Scientific Visualization Studio's 2020 Milky Way-only
celestial map. NASA assembled the associated deep-star map from Hipparcos-2,
Tycho-2, Gaia DR2, the Yale Bright Star Catalog, UCAC3, and XHIP data. The
Milky Way layer supplies unresolved galactic light beneath the live Gaia point
catalog.

The image is sampled as an infinitely distant scene background rather than
placed on world-space sphere geometry. It has zero background blur and cannot
develop camera-translation parallax or expose a spherical wall when zooming.
Its equatorial orientation is rotated into the simulation's J2000 ecliptic
frame.

NASA SVS Deep Star Maps 2020: <https://svs.gsfc.nasa.gov/4851/>

## Display-scale disclosure

Scientific radii remain in the data model and the inspector. The 3D overview
uses a documented monotonic power curve for planet radii so Mercury and the
other terrestrial worlds remain visible while the correct smallest-to-largest
order is preserved. Earth is rendered at 0.66 scene units and the curve uses a
0.42 exponent, intentionally enlarging small worlds more than the gas giants.
Minor bodies use a separate monotonic curve with a 0.34-unit selection floor.
The Sun uses a separate reduced overview radius, and orbital distance uses a
power compression. The 3D overview is therefore an educational visibility
scale, not a true diameter-and-distance scale.

Planet radii: <https://science.nasa.gov/resource/solar-system-sizes/>

Sun radius: <https://science.nasa.gov/sun/facts/>

### Planet shape

Each major planet now also stores its JPL equatorial radius. The renderer
derives a volume-preserving polar radius from the listed mean radius using
`r_polar = r_mean³ / r_equatorial²`, then applies the resulting polar-to-
equatorial ratio to the visual sphere. This preserves the existing disclosed
visibility-enhanced overview size while representing the body's flattening
independently. It is an educational spheroid model rather than a geoid or
terrain mesh.

JPL planetary physical parameters:
<https://ssd.jpl.nasa.gov/planets/phys_par.html>

## NASA Eyes comparison methodology

The 2026-07-20 interface and rendering pass used NASA Eyes as a technical
benchmark, not as source code or a visual template. NASA's public description
confirms browser-based 3D, real mission data and imagery, and lightweight web
models derived from more complex mission assets. Inspection of the current
public Eyes application bundle additionally reveals Three.js/WebGL components
for spheroid and texture level-of-detail, KTX2/Basis textures,
Draco-compressed glTF, atmosphere rendering, and multiple surface-detail tiers.
Those bundle details are implementation inferences rather than an official
NASA architecture specification.

- NASA Eyes overview: <https://science.nasa.gov/eyes/>
- NASA Eyes Solar System application: <https://eyes.nasa.gov/apps/solar-system/>
- JPL browser visualization research: <https://www-robotics.jpl.nasa.gov/what-we-do/research-tasks/browser-based-exoplanet-visualization-for-education-public-outreach-and-engineering/>

Orbital Lab adopts the scalable principles—spheroid shape, focus-dependent
detail, sun-aware atmospheres, lightweight WebGL assets, and a mission-first
full-canvas interface—while deferring a compressed-model/texture build pipeline
and navigation-grade SPICE ingestion until they can be introduced with explicit
performance budgets.

## Planet rotation

Planet surface orientation uses the IAU 2015 prime-meridian models from JPL
NAIF's `pck00011.tpc`. The scene evaluates each planet's absolute prime
meridian angle from the simulation date relative to J2000; it does not add a
screen-frame-dependent spin. Mercury, Mars, and Neptune include the periodic
prime-meridian terms supplied by the kernel. Signed angular rates preserve the
retrograde rotation of Venus and Uranus.

The text PCK uses TDB while the browser clock uses UTC. Their small time-scale
offset is immaterial to this educational day/night visualization, but the scene
is not intended as a substitute for SPICE in spacecraft navigation or
sub-degree cartographic targeting.

JPL NAIF generic PCK: <https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc>

PCK orientation model documentation: <https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/pck.html>

## Black-hole transit visualization

The startup flight uses a short-lived, single-pass WebGL shader rather than a
pre-rendered movie or a numerical general-relativistic simulation. Its visual
anatomy follows NASA's public black-hole explanations: a central shadow bounded
by a photon ring, a hot accretion disk whose far side appears above and below
the shadow through gravitational lensing, and an approaching side that appears
brighter and bluer through relativistic Doppler beaming. Procedural disk bands
and the flight path are illustrative; they do not represent a named observed
black hole or navigation-grade ray tracing.

The renderer is capped at 1.2 device pixel ratio, uses one full-screen draw
call, exists only during the launch transition, and is removed before the Solar
System workspace becomes interactive.

NASA black-hole anatomy: <https://science.nasa.gov/universe/black-holes/anatomy/>

NASA Goddard accretion-disk visualization: <https://svs.gsfc.nasa.gov/13326/>

NASA simplified optical-model visualization: <https://svs.gsfc.nasa.gov/14619/>

NASA black-hole plunge visualization: <https://science.nasa.gov/universe/black-holes/supermassive-black-holes/new-nasa-black-hole-visualization-takes-viewers-beyond-the-brink/>

## Parker Solar Probe startup plate

The startup sequence uses `images/probe/parker-probe-rig.png`, a transparent
921 × 928 illustrative spacecraft plate derived from the user-approved cover
composition and cross-checked against NASA's public Parker model. It is a
high-detail visualization, not a mission photograph or engineering drawing.
The interface animates independently clipped shield, bus, array, and boom
regions to create restrained pointer parallax without loading the lower-detail
web GLB at runtime. The live WebGL layer behind it remains responsible only for
the star and orbital-guide field.

The short side-nozzle pulses are an illustrative attitude-control cue. Parker's
attitude control uses canted hydrazine thrusters; the startup does not claim to
replay a real maneuver or show a continuously burning launch engine. The probe
plate and startup renderer are both removed before the main Solar System
workspace becomes interactive.

- NASA Parker Solar Probe 3D model: <https://science.nasa.gov/resource/parker-solar-probe-3d-model/>
- NASA ACS plume analysis: <https://ntrs.nasa.gov/citations/20180007512>
- NASA 3D Resources: <https://science.nasa.gov/3d-resources/>
- NASA Images and Media Usage Guidelines: <https://www.nasa.gov/nasa-brand-center/images-and-media/>
