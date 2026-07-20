export type PlanetCategory = "terrestrial" | "gas-giant" | "ice-giant";

export type OrbitalValue = {
  base: number;
  rate: number;
};

export type OrbitalElements = {
  semiMajorAxis: OrbitalValue;
  eccentricity: OrbitalValue;
  inclination: OrbitalValue;
  meanLongitude: OrbitalValue;
  longitudePerihelion: OrbitalValue;
  longitudeAscendingNode: OrbitalValue;
};

export type RotationPhaseTerm = {
  amplitudeDeg: number;
  phaseAtJ2000Deg: number;
  rateDegPerCentury: number;
};

export type PlanetRotationModel = {
  primeMeridianAtJ2000Deg: number;
  rateDegPerDay: number;
  phaseTerms?: RotationPhaseTerm[];
};

export type Planet = {
  id:
    | "mercury"
    | "venus"
    | "earth"
    | "mars"
    | "jupiter"
    | "saturn"
    | "uranus"
    | "neptune";
  name: string;
  category: PlanetCategory;
  color: string;
  accentColor: string;
  texturePath: string;
  axialTiltDeg: number;
  equatorialRadiusKm: number;
  radiusKm: number;
  massKg: number;
  surfaceGravity: number;
  escapeVelocity: number;
  orbitalPeriodDays: number;
  rotation: PlanetRotationModel;
  meanDistanceAU: number;
  knownMoons: number;
  meanTemperatureC: number;
  atmosphere: string;
  habitabilityIndex: number;
  habitabilitySummary: string;
  elements: OrbitalElements;
};

export type DwarfPlanetId =
  | "ceres"
  | "pluto"
  | "haumea"
  | "makemake"
  | "eris";

export type RepresentativeAsteroidId = "vesta" | "pallas" | "hygiea";

export type SmallBody = {
  id: DwarfPlanetId | RepresentativeAsteroidId;
  name: string;
  kind: "dwarf-planet" | "asteroid";
  classification: string;
  summary: string;
  color: string;
  accentColor: string;
  texturePath?: string;
  texturePalette: [string, string, string, string];
  textureSeed: number;
  textureFeature?: "haumea-dark-red-region";
  surfaceVisualBasis: string;
  textureSourceUrl?: string;
  radiusKm: number;
  meanDistanceAU: number;
  orbitalPeriodDays: number;
  rotation: PlanetRotationModel;
  axialTiltDeg: number;
  knownMoons: number;
  albedo: number | null;
  densityGcm3: number | null;
  surface: string;
  composition: string;
  shapeScale?: Vector3Tuple;
  elements: OrbitalElements;
  sourceUrl: string;
  orbitSourceUrl: string;
};

export type OrbitingBody = Planet | SmallBody;

export type SceneObjectGroup =
  | "planets"
  | "dwarf-planets"
  | "asteroid-belt"
  | "representative-asteroids";

export type SceneVisibility = Record<SceneObjectGroup, boolean>;

export type CelestialObjectId = Planet["id"] | SmallBody["id"] | "sun";

export type Vector3Tuple = [number, number, number];
