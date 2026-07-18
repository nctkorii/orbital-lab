/**
 * Screen-space scaling remains separate from scientific data, but every body
 * uses the same kilometres-to-scene-units conversion. Only distance is
 * compressed, never relative diameter.
 */
export const KILOMETERS_PER_SCENE_UNIT = 140_000;

export function bodyRenderRadius(radiusKm: number) {
  return radiusKm / KILOMETERS_PER_SCENE_UNIT;
}
