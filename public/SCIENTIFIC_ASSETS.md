# Scientific visual assets

The scene uses browser-optimized derivatives of public scientific assets. The
files are kept local so the simulation remains fast and deterministic.

## Planet surfaces

- Mercury, Venus, Mars, Jupiter, Saturn, Uranus, and Neptune: NASA/JPL Solar
  System Simulator cylindrical texture maps:
  <https://space.jpl.nasa.gov/tmaps/>
- Earth: NASA/GSFC Scientific Visualization Studio, Blue Marble Next
  Generation (Terra/Aqua MODIS), 2048 × 1024 no-cloud equirectangular map:
  <https://svs.gsfc.nasa.gov/3615/>

JPL notes that the terrestrial maps are assembled from mission/USGS data and
that the giant-planet maps are representative snapshots: their visible cloud
patterns evolve, so they are not permanent surfaces.

## Star positions and colors

`data/gaia-dr3-bright-stars.csv` is a 6,000-row browser subset queried from the
official ESA Gaia Archive TAP service. The renderer uses the 4,000 brightest
rows and preserves catalog sky angles,
uses positive parallax for a logarithmically compressed depth cue, and maps
Gaia BP−RP color index and G magnitude to point color and brightness.

```sql
SELECT TOP 6000
  source_id, ra, dec, parallax, phot_g_mean_mag, bp_rp
FROM gaiadr3.gaia_source
WHERE phot_g_mean_mag IS NOT NULL
  AND phot_g_mean_mag < 9
ORDER BY phot_g_mean_mag ASC
```

Gaia Archive: <https://gea.esac.esa.int/archive/>

## Display-scale disclosure

Every planet and the Sun uses the same kilometres-to-scene-units radius scale.
Orbital distances alone use a documented power compression because a single
true scale for both diameter and distance would make the planets effectively
invisible in an interactive whole-system view.

Planet radii: <https://science.nasa.gov/resource/solar-system-sizes/>

Sun radius: <https://science.nasa.gov/sun/facts/>
