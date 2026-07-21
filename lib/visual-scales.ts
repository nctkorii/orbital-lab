/**
 * Scientific radii remain untouched in the data layer. The overview uses a
 * monotonic power curve so small worlds stay visible while the correct size
 * order is preserved. Earth is the visual reference point.
 */
export const EARTH_REFERENCE_RADIUS_KM = 6_371;
export const EARTH_DISPLAY_RADIUS = 0.66;
export const DISPLAY_RADIUS_EXPONENT = 0.42;
export const SUN_DISPLAY_RADIUS = 2.4;

export function planetRenderRadius(radiusKm: number) {
  return (
    EARTH_DISPLAY_RADIUS *
    Math.pow(radiusKm / EARTH_REFERENCE_RADIUS_KM, DISPLAY_RADIUS_EXPONENT)
  );
}

/**
 * Recover the polar radius from the JPL equatorial and volume-equivalent mean
 * radii, then return the real spheroid Y/X ratio. For an oblate spheroid,
 * meanRadius³ = equatorialRadius² × polarRadius.
 */
export function planetPolarScale(
  meanRadiusKm: number,
  equatorialRadiusKm: number,
) {
  const polarRadiusKm =
    Math.pow(meanRadiusKm, 3) / Math.pow(equatorialRadiusKm, 2);
  return polarRadiusKm / equatorialRadiusKm;
}

/** Small bodies use a stronger floor so they remain visible and selectable. */
export function smallBodyRenderRadius(radiusKm: number) {
  return Math.max(
    0.34,
    0.62 * Math.pow(radiusKm / 1_188.3, 0.32),
  );
}
