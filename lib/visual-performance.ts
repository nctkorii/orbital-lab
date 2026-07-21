export type VisualPerformanceBudget = {
  constrained: boolean;
  sceneDpr: number;
  startupDpr: number;
  sceneFps: number;
  gaiaStarCount: number;
  asteroidCount: number;
};

type BudgetNavigator = Navigator & {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
  };
};

const FULL_BUDGET: VisualPerformanceBudget = {
  constrained: false,
  sceneDpr: 1.25,
  startupDpr: 1.1,
  sceneFps: 30,
  gaiaStarCount: 12_000,
  asteroidCount: 1_100,
};

const CONSTRAINED_BUDGET: VisualPerformanceBudget = {
  constrained: true,
  sceneDpr: 1,
  startupDpr: 1,
  sceneFps: 24,
  gaiaStarCount: 7_200,
  asteroidCount: 720,
};

export function getVisualPerformanceBudget(): VisualPerformanceBudget {
  if (typeof navigator === "undefined" || typeof window === "undefined") {
    return FULL_BUDGET;
  }

  const device = navigator as BudgetNavigator;
  const backingPixels =
    window.innerWidth *
    window.innerHeight *
    Math.min(window.devicePixelRatio || 1, 2) ** 2;
  const constrained =
    (device.hardwareConcurrency ?? 8) <= 6 ||
    (device.deviceMemory ?? 8) <= 6 ||
    backingPixels >= 5_500_000 ||
    device.connection?.saveData === true ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return constrained ? CONSTRAINED_BUDGET : FULL_BUDGET;
}
