import type {
  OrbitalElements,
  PlanetRotationModel,
  Vector3Tuple,
} from "@/types/space";

const J2000_JULIAN_DATE = 2451545;
const DAYS_PER_CENTURY = 36525;
const DEG_TO_RAD = Math.PI / 180;
const J2000_UNIX_TIME = Date.UTC(2000, 0, 1, 12);

function julianDate(date: Date) {
  return date.getTime() / 86400000 + 2440587.5;
}

function valueAtCentury(value: { base: number; rate: number }, centuries: number) {
  return value.base + value.rate * centuries;
}

function normalizeRadians(angle: number) {
  const normalized = ((angle + Math.PI) % (Math.PI * 2)) - Math.PI;
  return normalized < -Math.PI ? normalized + Math.PI * 2 : normalized;
}

function solveEccentricAnomaly(meanAnomaly: number, eccentricity: number) {
  let eccentricAnomaly = meanAnomaly + eccentricity * Math.sin(meanAnomaly);

  for (let iteration = 0; iteration < 12; iteration += 1) {
    const delta =
      (meanAnomaly -
        (eccentricAnomaly - eccentricity * Math.sin(eccentricAnomaly))) /
      (1 - eccentricity * Math.cos(eccentricAnomaly));
    eccentricAnomaly += delta;
    if (Math.abs(delta) < 1e-10) break;
  }

  return eccentricAnomaly;
}

function orientedPosition(
  semiMajorAxis: number,
  eccentricity: number,
  eccentricAnomaly: number,
  inclination: number,
  longitudePerihelion: number,
  longitudeAscendingNode: number,
): Vector3Tuple {
  const argumentPerihelion = longitudePerihelion - longitudeAscendingNode;
  const xPrime = semiMajorAxis * (Math.cos(eccentricAnomaly) - eccentricity);
  const yPrime =
    semiMajorAxis *
    Math.sqrt(1 - eccentricity * eccentricity) *
    Math.sin(eccentricAnomaly);

  const cosW = Math.cos(argumentPerihelion);
  const sinW = Math.sin(argumentPerihelion);
  const cosO = Math.cos(longitudeAscendingNode);
  const sinO = Math.sin(longitudeAscendingNode);
  const cosI = Math.cos(inclination);
  const sinI = Math.sin(inclination);

  const x =
    (cosW * cosO - sinW * sinO * cosI) * xPrime +
    (-sinW * cosO - cosW * sinO * cosI) * yPrime;
  const y =
    (cosW * sinO + sinW * cosO * cosI) * xPrime +
    (-sinW * sinO + cosW * cosO * cosI) * yPrime;
  const z = sinW * sinI * xPrime + cosW * sinI * yPrime;

  // Three.js uses Y as its visual up-axis; JPL ecliptic Z becomes scene Y.
  return [x, z, -y];
}

export function getElementsAtDate(elements: OrbitalElements, date: Date) {
  const centuries = (julianDate(date) - J2000_JULIAN_DATE) / DAYS_PER_CENTURY;
  return {
    semiMajorAxis: valueAtCentury(elements.semiMajorAxis, centuries),
    eccentricity: valueAtCentury(elements.eccentricity, centuries),
    inclination: valueAtCentury(elements.inclination, centuries) * DEG_TO_RAD,
    meanLongitude: valueAtCentury(elements.meanLongitude, centuries) * DEG_TO_RAD,
    longitudePerihelion:
      valueAtCentury(elements.longitudePerihelion, centuries) * DEG_TO_RAD,
    longitudeAscendingNode:
      valueAtCentury(elements.longitudeAscendingNode, centuries) * DEG_TO_RAD,
  };
}

export function heliocentricPosition(
  elements: OrbitalElements,
  date: Date,
): Vector3Tuple {
  const current = getElementsAtDate(elements, date);
  const meanAnomaly = normalizeRadians(
    current.meanLongitude - current.longitudePerihelion,
  );
  const eccentricAnomaly = solveEccentricAnomaly(
    meanAnomaly,
    current.eccentricity,
  );

  return orientedPosition(
    current.semiMajorAxis,
    current.eccentricity,
    eccentricAnomaly,
    current.inclination,
    current.longitudePerihelion,
    current.longitudeAscendingNode,
  );
}

export function orbitPath(
  elements: OrbitalElements,
  date: Date,
  samples = 96,
): Vector3Tuple[] {
  const current = getElementsAtDate(elements, date);
  return Array.from({ length: samples + 1 }, (_, index) =>
    orientedPosition(
      current.semiMajorAxis,
      current.eccentricity,
      (index / samples) * Math.PI * 2,
      current.inclination,
      current.longitudePerihelion,
      current.longitudeAscendingNode,
    ),
  );
}

export function distanceAU(position: Vector3Tuple) {
  return Math.hypot(position[0], position[1], position[2]);
}

export function primeMeridianAngle(
  rotation: PlanetRotationModel,
  date: Date,
) {
  // NAIF text PCKs use ephemeris days/centuries past J2000. JavaScript dates
  // are UTC; the UTC–TDB offset is far below one percent of even Jupiter's
  // rotation, while keeping the browser clock deterministic and lightweight.
  const elapsedDays = (date.getTime() - J2000_UNIX_TIME) / 86_400_000;
  const elapsedCenturies = elapsedDays / DAYS_PER_CENTURY;
  const periodicCorrectionDeg = (rotation.phaseTerms ?? []).reduce(
    (correction, term) =>
      correction +
      term.amplitudeDeg *
        Math.sin(
          (term.phaseAtJ2000Deg +
            term.rateDegPerCentury * elapsedCenturies) *
            DEG_TO_RAD,
        ),
    0,
  );
  const angleDeg =
    rotation.primeMeridianAtJ2000Deg +
    rotation.rateDegPerDay * elapsedDays +
    periodicCorrectionDeg;
  const normalizedDeg = ((angleDeg % 360) + 360) % 360;
  return normalizedDeg * DEG_TO_RAD;
}

export function siderealRotationPeriodHours(rotation: PlanetRotationModel) {
  return (360 / rotation.rateDegPerDay) * 24;
}

export function visualPoleTiltDeg(axialTiltDeg: number) {
  // NASA's >90° obliquities already describe retrograde angular momentum.
  // pck00011 also carries that direction in the sign of W, so rendering the
  // same equatorial plane with its nearer pole prevents a double inversion.
  return axialTiltDeg > 90 ? 180 - axialTiltDeg : axialTiltDeg;
}

export function renderPosition(
  position: Vector3Tuple,
  spacing: number,
): Vector3Tuple {
  const distance = distanceAU(position);
  if (!distance) return [0, 0, 0];

  // A power curve keeps the inner worlds legible without crowding the
  // visibility-scaled planets. Angles remain true; distances do not.
  const normalized = Math.pow(distance / 30.1, 0.58);
  const renderedDistance = 5 + normalized * 68 * spacing;
  const multiplier = renderedDistance / distance;
  return [
    position[0] * multiplier,
    position[1] * multiplier,
    position[2] * multiplier,
  ];
}

export function formatDistanceAU(value: number) {
  return `${value.toFixed(value < 10 ? 3 : 2)} AU`;
}

export function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}
