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

export type CelestialObjectId = Planet["id"] | "sun";

export type Vector3Tuple = [number, number, number];
