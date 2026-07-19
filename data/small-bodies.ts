import type {
  OrbitalElements,
  RepresentativeAsteroidId,
  SmallBody,
} from "@/types/space";

const J2000_JULIAN_DAY = 2451545;
const DAYS_PER_CENTURY = 36525;

type SbdbElements = {
  epochJulianDay: number;
  semiMajorAxisAU: number;
  eccentricity: number;
  inclinationDeg: number;
  ascendingNodeDeg: number;
  argumentPerihelionDeg: number;
  meanAnomalyDeg: number;
  meanMotionDegPerDay: number;
};

function normalizeDegrees(value: number) {
  return ((value % 360) + 360) % 360;
}

/**
 * JPL SBDB publishes osculating elements at a stated solution epoch. The
 * existing scene model expects a J2000 base plus a rate per Julian century,
 * so mean longitude is rewound to J2000 and then advanced with SBDB's mean
 * motion. Shape and orientation remain the SBDB solution values. This is a
 * lightweight two-body propagation, not an N-body ephemeris.
 */
function fromSbdb(elements: SbdbElements): OrbitalElements {
  const centuriesFromJ2000 =
    (elements.epochJulianDay - J2000_JULIAN_DAY) / DAYS_PER_CENTURY;
  const longitudePerihelion = normalizeDegrees(
    elements.ascendingNodeDeg + elements.argumentPerihelionDeg,
  );
  const meanLongitudeAtEpoch = normalizeDegrees(
    elements.meanAnomalyDeg + longitudePerihelion,
  );
  const meanLongitudeRate = elements.meanMotionDegPerDay * DAYS_PER_CENTURY;

  return {
    semiMajorAxis: { base: elements.semiMajorAxisAU, rate: 0 },
    eccentricity: { base: elements.eccentricity, rate: 0 },
    inclination: { base: elements.inclinationDeg, rate: 0 },
    meanLongitude: {
      base: normalizeDegrees(
        meanLongitudeAtEpoch - meanLongitudeRate * centuriesFromJ2000,
      ),
      rate: meanLongitudeRate,
    },
    longitudePerihelion: { base: longitudePerihelion, rate: 0 },
    longitudeAscendingNode: {
      base: elements.ascendingNodeDeg,
      rate: 0,
    },
  };
}

const JPL_SBDB = "https://ssd-api.jpl.nasa.gov/sbdb.api";

export const dwarfPlanets: SmallBody[] = [
  {
    id: "ceres",
    name: "Ceres",
    kind: "dwarf-planet",
    classification: "Dwarf planet · main belt",
    summary:
      "The largest object in the main asteroid belt and the only dwarf planet in the inner solar system; NASA’s Dawn mission found a water-rich world with bright salt deposits.",
    color: "#777b76",
    accentColor: "#b6c8ca",
    texturePath: "/textures/small-bodies/ceres.jpg",
    texturePalette: ["#1d2222", "#4b504d", "#85877d", "#d7d3bd"],
    textureSeed: 101,
    surfaceVisualBasis: "NASA Dawn global surface mosaic",
    textureSourceUrl: "https://science.nasa.gov/resource/ceres-3d-model/",
    radiusKm: 469.7,
    meanDistanceAU: 2.766,
    orbitalPeriodDays: 1679.853,
    rotation: { primeMeridianAtJ2000Deg: 170.65, rateDegPerDay: 951.134 },
    axialTiltDeg: 4,
    knownMoons: 0,
    albedo: 0.09,
    densityGcm3: 2.162,
    surface: "Dark, cratered crust with bright sodium-carbonate deposits",
    composition: "Rock, hydrated minerals, salts, and abundant water ice",
    elements: fromSbdb({
      epochJulianDay: 2461200.5,
      semiMajorAxisAU: 2.765552595034094,
      eccentricity: 0.07969229514816586,
      inclinationDeg: 10.58802780183462,
      ascendingNodeDeg: 80.24862682043221,
      argumentPerihelionDeg: 73.29421453021587,
      meanAnomalyDeg: 274.4193463761342,
      meanMotionDegPerDay: 0.21430445064843,
    }),
    sourceUrl: "https://science.nasa.gov/dwarf-planets/ceres/facts/",
    orbitSourceUrl: `${JPL_SBDB}?sstr=1&phys-par=1&full-prec=1`,
  },
  {
    id: "pluto",
    name: "Pluto",
    kind: "dwarf-planet",
    classification: "Dwarf planet · Kuiper Belt",
    summary:
      "A complex icy world with nitrogen glaciers, mountains of water ice, a thin atmosphere, and a large companion moon, Charon.",
    color: "#a98268",
    accentColor: "#e5b990",
    texturePath: "/textures/small-bodies/pluto.jpg",
    texturePalette: ["#32251f", "#745443", "#b88b6e", "#e4d3bc"],
    textureSeed: 134340,
    surfaceVisualBasis: "NASA New Horizons global color mosaic",
    textureSourceUrl: "https://science.nasa.gov/resource/pluto-global-color-map/",
    radiusKm: 1188.3,
    meanDistanceAU: 39.589,
    orbitalPeriodDays: 90981.716,
    rotation: { primeMeridianAtJ2000Deg: 302.695, rateDegPerDay: -56.3625225 },
    axialTiltDeg: 122.53,
    knownMoons: 5,
    albedo: 0.52,
    densityGcm3: 1.854,
    surface: "Nitrogen, methane, and carbon-monoxide ices over water-ice crust",
    composition: "Rock and water ice with volatile surface frosts",
    elements: fromSbdb({
      epochJulianDay: 2457588.5,
      semiMajorAxisAU: 39.58862938517124,
      eccentricity: 0.2518378778576892,
      inclinationDeg: 17.14771140999114,
      ascendingNodeDeg: 110.2923840543057,
      argumentPerihelionDeg: 113.7090015158565,
      meanAnomalyDeg: 38.68366347318184,
      meanMotionDegPerDay: 0.003956838955553025,
    }),
    sourceUrl: "https://science.nasa.gov/dwarf-planets/pluto/facts/",
    orbitSourceUrl: `${JPL_SBDB}?sstr=134340&phys-par=1&full-prec=1`,
  },
  {
    id: "haumea",
    name: "Haumea",
    kind: "dwarf-planet",
    classification: "Dwarf planet · Kuiper Belt",
    summary:
      "Haumea’s exceptionally fast four-hour rotation stretches it into an ellipsoid. It has two moons and a narrow ring.",
    color: "#b8bbc1",
    accentColor: "#dfe7ef",
    texturePalette: ["#979da1", "#b7bcc0", "#d7d9d8", "#efefeb"],
    textureSeed: 136108,
    textureFeature: "haumea-dark-red-region",
    surfaceVisualBasis: "Observation-constrained water-ice illustration",
    radiusKm: 780,
    meanDistanceAU: 43.06,
    orbitalPeriodDays: 103208.117,
    rotation: { primeMeridianAtJ2000Deg: 0, rateDegPerDay: 2206.0 },
    axialTiltDeg: 126,
    knownMoons: 2,
    albedo: 0.7,
    densityGcm3: 1.885,
    surface: "Bright crystalline water ice with a darker red region",
    composition: "Rocky interior coated by a thin water-ice surface",
    shapeScale: [1.42, 0.78, 0.68],
    elements: fromSbdb({
      epochJulianDay: 2461200.5,
      semiMajorAxisAU: 43.06029023650952,
      eccentricity: 0.1944430148898797,
      inclinationDeg: 28.20847393040364,
      ascendingNodeDeg: 121.7860561329425,
      argumentPerihelionDeg: 240.6905472508661,
      meanAnomalyDeg: 223.2104118812299,
      meanMotionDegPerDay: 0.003488097731816818,
    }),
    sourceUrl: "https://science.nasa.gov/dwarf-planets/haumea/",
    orbitSourceUrl: `${JPL_SBDB}?sstr=136108&phys-par=1&full-prec=1`,
  },
  {
    id: "makemake",
    name: "Makemake",
    kind: "dwarf-planet",
    classification: "Dwarf planet · Kuiper Belt",
    summary:
      "A bright, cold Kuiper Belt world whose reddish surface contains frozen methane and ethane; one small moon is known.",
    color: "#a76b4e",
    accentColor: "#df9f76",
    texturePalette: ["#70483b", "#8d5c49", "#ac765c", "#c69a7c"],
    textureSeed: 136472,
    surfaceVisualBasis: "Observation-constrained methane-frost illustration",
    radiusKm: 715,
    meanDistanceAU: 45.571,
    orbitalPeriodDays: 112364.807,
    rotation: { primeMeridianAtJ2000Deg: 0, rateDegPerDay: 378.505 },
    axialTiltDeg: 0,
    knownMoons: 1,
    albedo: 0.77,
    densityGcm3: 1.7,
    surface: "Reddish methane and ethane frost over an icy surface",
    composition: "Rock and water ice with methane, ethane, and nitrogen frosts",
    elements: fromSbdb({
      epochJulianDay: 2461200.5,
      semiMajorAxisAU: 45.57093317300052,
      eccentricity: 0.1588889953992523,
      inclinationDeg: 29.02785603743067,
      ascendingNodeDeg: 79.2948338209406,
      argumentPerihelionDeg: 297.0922733397207,
      meanAnomalyDeg: 169.9379962048232,
      meanMotionDegPerDay: 0.003203850120050116,
    }),
    sourceUrl: "https://science.nasa.gov/dwarf-planets/makemake/facts/",
    orbitSourceUrl: `${JPL_SBDB}?sstr=136472&phys-par=1&full-prec=1`,
  },
  {
    id: "eris",
    name: "Eris",
    kind: "dwarf-planet",
    classification: "Dwarf planet · scattered disc",
    summary:
      "One of the most massive known dwarf planets, Eris follows a distant, steeply tilted orbit and has one known moon, Dysnomia.",
    color: "#c8c5ba",
    accentColor: "#f0eee5",
    texturePalette: ["#bbb9b3", "#d0cec7", "#e2e0da", "#f0efe9"],
    textureSeed: 136199,
    surfaceVisualBasis: "Observation-constrained methane-frost illustration",
    radiusKm: 1163,
    meanDistanceAU: 67.934,
    orbitalPeriodDays: 204516.663,
    rotation: { primeMeridianAtJ2000Deg: 0, rateDegPerDay: 333.59 },
    axialTiltDeg: 78,
    knownMoons: 1,
    albedo: 0.96,
    densityGcm3: 2.43,
    surface: "Highly reflective methane frost over an icy-rocky body",
    composition: "Rock and water ice with a methane-frost surface",
    elements: fromSbdb({
      epochJulianDay: 2461200.5,
      semiMajorAxisAU: 67.93394687853566,
      eccentricity: 0.4382385347971672,
      inclinationDeg: 43.9258279471791,
      ascendingNodeDeg: 36.00477044417249,
      argumentPerihelionDeg: 150.7949235840312,
      meanAnomalyDeg: 211.774434275007,
      meanMotionDegPerDay: 0.001760247770619088,
    }),
    sourceUrl: "https://science.nasa.gov/dwarf-planets/eris/facts/",
    orbitSourceUrl: `${JPL_SBDB}?sstr=136199&phys-par=1&full-prec=1`,
  },
];

export const representativeAsteroids: SmallBody[] = [
  {
    id: "vesta",
    name: "Vesta",
    kind: "asteroid",
    classification: "V-type asteroid · inner main belt",
    summary:
      "The second-largest body in the main belt and the brightest asteroid seen from Earth. Dawn revealed a differentiated, battered protoplanet.",
    color: "#8c8173",
    accentColor: "#c9b69d",
    texturePath: "/textures/small-bodies/vesta.jpg",
    texturePalette: ["#2f2b27", "#5d554c", "#8d8274", "#b9ab98"],
    textureSeed: 4,
    surfaceVisualBasis: "NASA Dawn global surface mosaic",
    textureSourceUrl: "https://science.nasa.gov/resource/vesta-3d-model/",
    radiusKm: 261.385,
    meanDistanceAU: 2.361,
    orbitalPeriodDays: 1325.389,
    rotation: { primeMeridianAtJ2000Deg: 292, rateDegPerDay: 1617.333 },
    axialTiltDeg: 27.5,
    knownMoons: 0,
    albedo: 0.4228,
    densityGcm3: 3.46,
    surface: "Basaltic, cratered terrain dominated by the Rheasilvia basin",
    composition: "Differentiated silicate crust, mantle, and iron-rich core",
    shapeScale: [1.08, 1.03, 0.86],
    elements: fromSbdb({
      epochJulianDay: 2461200.5,
      semiMajorAxisAU: 2.361365965127599,
      eccentricity: 0.09020374382834395,
      inclinationDeg: 7.143925545058711,
      ascendingNodeDeg: 103.701293265032,
      argumentPerihelionDeg: 151.4686478221564,
      meanAnomalyDeg: 81.19015607686903,
      meanMotionDegPerDay: 0.2716183613599909,
    }),
    sourceUrl: "https://science.nasa.gov/solar-system/asteroids/4-vesta/",
    orbitSourceUrl: `${JPL_SBDB}?sstr=4&phys-par=1&full-prec=1`,
  },
  {
    id: "pallas",
    name: "Pallas",
    kind: "asteroid",
    classification: "B-type asteroid · middle main belt",
    summary:
      "A large, dark asteroid on a notably inclined orbit, making its path stand out from the flatter concentration of the main belt.",
    color: "#6f7678",
    accentColor: "#a9bcc0",
    texturePalette: ["#3e4648", "#50595b", "#626c6d", "#778180"],
    textureSeed: 2,
    surfaceVisualBasis: "Observation-constrained B-type illustration",
    radiusKm: 256.5,
    meanDistanceAU: 2.77,
    orbitalPeriodDays: 1683.505,
    rotation: { primeMeridianAtJ2000Deg: 0, rateDegPerDay: 1105.82 },
    axialTiltDeg: 84,
    knownMoons: 0,
    albedo: 0.155,
    densityGcm3: 2.89,
    surface: "Dark, heavily cratered carbonaceous terrain",
    composition: "Hydrated silicates and primitive carbon-rich material",
    shapeScale: [1.08, 1.01, 0.88],
    elements: fromSbdb({
      epochJulianDay: 2461200.5,
      semiMajorAxisAU: 2.769559010737709,
      eccentricity: 0.2307000995648547,
      inclinationDeg: 34.93279321851542,
      ascendingNodeDeg: 172.8866193357694,
      argumentPerihelionDeg: 310.9699161652136,
      meanAnomalyDeg: 254.2496521742734,
      meanMotionDegPerDay: 0.2138396029251949,
    }),
    sourceUrl: "https://science.nasa.gov/solar-system/asteroids/facts/",
    orbitSourceUrl: `${JPL_SBDB}?sstr=2&phys-par=1&full-prec=1`,
  },
  {
    id: "hygiea",
    name: "Hygiea",
    kind: "asteroid",
    classification: "C-type asteroid · outer main belt",
    summary:
      "A nearly spherical, very dark carbonaceous body in the outer main belt and the largest member of the Hygiea family.",
    color: "#504f4b",
    accentColor: "#96938a",
    texturePalette: ["#20211f", "#2b2c29", "#373833", "#46453f"],
    textureSeed: 10,
    surfaceVisualBasis: "Observation-constrained C-type illustration",
    radiusKm: 203.56,
    meanDistanceAU: 3.151,
    orbitalPeriodDays: 2042.987,
    rotation: { primeMeridianAtJ2000Deg: 0, rateDegPerDay: 624.82 },
    axialTiltDeg: 60,
    knownMoons: 0,
    albedo: 0.0717,
    densityGcm3: 1.94,
    surface: "Extremely dark, nearly spherical carbon-rich terrain",
    composition: "Primitive carbonaceous rock and hydrated minerals",
    shapeScale: [1.03, 1, 0.98],
    elements: fromSbdb({
      epochJulianDay: 2461200.5,
      semiMajorAxisAU: 3.150974033963701,
      eccentricity: 0.1067092741240963,
      inclinationDeg: 3.829529946447122,
      ascendingNodeDeg: 283.1198927508594,
      argumentPerihelionDeg: 312.4242387344704,
      meanAnomalyDeg: 252.0344242359649,
      meanMotionDegPerDay: 0.1762125505792448,
    }),
    sourceUrl: "https://science.nasa.gov/solar-system/asteroids/facts/",
    orbitSourceUrl: `${JPL_SBDB}?sstr=10&phys-par=1&full-prec=1`,
  },
];

export const smallBodies = [...dwarfPlanets, ...representativeAsteroids];

export const smallBodyById = Object.fromEntries(
  smallBodies.map((body) => [body.id, body]),
) as Record<SmallBody["id"], SmallBody>;

export const representativeAsteroidById = Object.fromEntries(
  representativeAsteroids.map((body) => [body.id, body]),
) as Record<RepresentativeAsteroidId, SmallBody>;
