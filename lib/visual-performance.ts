export type VisualPerformanceBudget = {
  constrained: boolean;
  sceneDpr: number;
  startupDpr: number;
  startupFps: number;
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
  sceneDpr: 1.5,
  startupDpr: 1.4,
  startupFps: 12,
  gaiaStarCount: 16_000,
  asteroidCount: 1_400,
};

const CONSTRAINED_BUDGET: VisualPerformanceBudget = {
  constrained: true,
  sceneDpr: 1.25,
  startupDpr: 1.2,
  startupFps: 8,
  gaiaStarCount: 9_600,
  asteroidCount: 960,
};

export function getVisualPerformanceBudget(): VisualPerformanceBudget {
  if (typeof navigator === "undefined" || typeof window === "undefined") {
    return FULL_BUDGET;
  }

  const device = navigator as BudgetNavigator;
  const constrained =
    (device.hardwareConcurrency ?? 8) <= 4 ||
    (device.deviceMemory ?? 8) <= 4 ||
    device.connection?.saveData === true ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return constrained ? CONSTRAINED_BUDGET : FULL_BUDGET;
}
