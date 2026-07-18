"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Planet } from "@/types/space";

type SimulationContextValue = {
  date: Date;
  selectedPlanetId: Planet["id"];
  isPlaying: boolean;
  speedDaysPerSecond: number;
  orbitSpacing: number;
  showLabels: boolean;
  showOrbits: boolean;
  focusRevision: number;
  setDate: (date: Date) => void;
  setSelectedPlanetId: (id: Planet["id"]) => void;
  setIsPlaying: (playing: boolean) => void;
  setSpeedDaysPerSecond: (speed: number) => void;
  setOrbitSpacing: (spacing: number) => void;
  setShowLabels: (show: boolean) => void;
  setShowOrbits: (show: boolean) => void;
  requestFocus: () => void;
  jumpDays: (days: number) => void;
  resetToNow: () => void;
};

const SimulationContext = createContext<SimulationContextValue | null>(null);

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [date, setDate] = useState(() => new Date());
  const [selectedPlanetId, setSelectedPlanetId] =
    useState<Planet["id"]>("earth");
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedDaysPerSecond, setSpeedDaysPerSecond] = useState(16);
  const [orbitSpacing, setOrbitSpacing] = useState(0.78);
  const [showLabels, setShowLabels] = useState(true);
  const [showOrbits, setShowOrbits] = useState(true);
  const [focusRevision, setFocusRevision] = useState(0);
  const lastFrame = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      lastFrame.current = null;
      return;
    }

    let animationFrame = 0;
    const tick = (timestamp: number) => {
      const previous = lastFrame.current ?? timestamp;
      const elapsedSeconds = Math.min((timestamp - previous) / 1000, 0.1);
      lastFrame.current = timestamp;
      setDate(
        (current) =>
          new Date(
            current.getTime() +
              elapsedSeconds * speedDaysPerSecond * 24 * 60 * 60 * 1000,
          ),
      );
      animationFrame = requestAnimationFrame(tick);
    };
    animationFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrame);
  }, [isPlaying, speedDaysPerSecond]);

  const requestFocus = useCallback(
    () => setFocusRevision((revision) => revision + 1),
    [],
  );

  const jumpDays = useCallback((days: number) => {
    setDate((current) => new Date(current.getTime() + days * 86400000));
  }, []);

  const resetToNow = useCallback(() => {
    setDate(new Date());
    setIsPlaying(false);
  }, []);

  const value = useMemo(
    () => ({
      date,
      selectedPlanetId,
      isPlaying,
      speedDaysPerSecond,
      orbitSpacing,
      showLabels,
      showOrbits,
      focusRevision,
      setDate,
      setSelectedPlanetId,
      setIsPlaying,
      setSpeedDaysPerSecond,
      setOrbitSpacing,
      setShowLabels,
      setShowOrbits,
      requestFocus,
      jumpDays,
      resetToNow,
    }),
    [
      date,
      selectedPlanetId,
      isPlaying,
      speedDaysPerSecond,
      orbitSpacing,
      showLabels,
      showOrbits,
      focusRevision,
      requestFocus,
      jumpDays,
      resetToNow,
    ],
  );

  return (
    <SimulationContext.Provider value={value}>
      {children}
    </SimulationContext.Provider>
  );
}

export function useSimulation() {
  const context = useContext(SimulationContext);
  if (!context) {
    throw new Error("useSimulation must be used within SimulationProvider");
  }
  return context;
}
