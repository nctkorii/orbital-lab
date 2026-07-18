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
import type { CelestialObjectId } from "@/types/space";

type SimulationContextValue = {
  date: Date;
  selectedObjectId: CelestialObjectId | null;
  focusedObjectId: CelestialObjectId | null;
  isPlaying: boolean;
  speedDaysPerSecond: number;
  orbitSpacing: number;
  showLabels: boolean;
  showOrbits: boolean;
  focusRevision: number;
  setDate: (date: Date) => void;
  selectObject: (id: CelestialObjectId) => void;
  clearSelection: () => void;
  setIsPlaying: (playing: boolean) => void;
  setSpeedDaysPerSecond: (speed: number) => void;
  setOrbitSpacing: (spacing: number) => void;
  setShowLabels: (show: boolean) => void;
  setShowOrbits: (show: boolean) => void;
  requestFocus: () => void;
  focusObject: (id: CelestialObjectId) => void;
  jumpDays: (days: number) => void;
  resetToNow: () => void;
};

const SimulationContext = createContext<SimulationContextValue | null>(null);

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [date, setDate] = useState(() => new Date());
  const [selectedObjectId, setSelectedObjectId] =
    useState<CelestialObjectId | null>("earth");
  const [focusedObjectId, setFocusedObjectId] =
    useState<CelestialObjectId | null>(null);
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

  const selectObject = useCallback((id: CelestialObjectId) => {
    setSelectedObjectId(id);
    setFocusedObjectId((current) => (current === id ? current : null));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedObjectId(null);
    setFocusedObjectId(null);
  }, []);

  const focusObject = useCallback((id: CelestialObjectId) => {
    setSelectedObjectId(id);
    setFocusedObjectId(id);
    setFocusRevision((revision) => revision + 1);
  }, []);

  const requestFocus = useCallback(() => {
    if (!selectedObjectId) return;
    focusObject(selectedObjectId);
  }, [focusObject, selectedObjectId]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (event.key.toLowerCase() === "f" && !isTyping && selectedObjectId) {
        event.preventDefault();
        focusObject(selectedObjectId);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [focusObject, selectedObjectId]);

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
      selectedObjectId,
      focusedObjectId,
      isPlaying,
      speedDaysPerSecond,
      orbitSpacing,
      showLabels,
      showOrbits,
      focusRevision,
      setDate,
      selectObject,
      clearSelection,
      setIsPlaying,
      setSpeedDaysPerSecond,
      setOrbitSpacing,
      setShowLabels,
      setShowOrbits,
      requestFocus,
      focusObject,
      jumpDays,
      resetToNow,
    }),
    [
      date,
      selectedObjectId,
      focusedObjectId,
      isPlaying,
      speedDaysPerSecond,
      orbitSpacing,
      showLabels,
      showOrbits,
      focusRevision,
      requestFocus,
      selectObject,
      clearSelection,
      focusObject,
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
