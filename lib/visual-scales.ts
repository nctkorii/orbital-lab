/**
 * Scientific radii remain untouched in the data layer. The overview uses a
 * monotonic power curve so small worlds stay visible while the correct size
 * order is preserved. Earth is the visual reference point.
 */
export const EARTH_REFERENCE_RADIUS_KM = 6_371;
export const EARTH_DISPLAY_RADIUS = 0.48;
export const DISPLAY_RADIUS_EXPONENT = 0.47;
export const SUN_DISPLAY_RADIUS = 2.4;

export function planetRenderRadius(radiusKm: number) {
  return (
    EARTH_DISPLAY_RADIUS *
    Math.pow(radiusKm / EARTH_REFERENCE_RADIUS_KM, DISPLAY_RADIUS_EXPONENT)
  );
}
