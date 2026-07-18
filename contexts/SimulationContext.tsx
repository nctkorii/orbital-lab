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
  getSimulationDate: () => Date;
  advanceSimulation: (elapsedSeconds: number) => void;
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
  const simulationDate = useRef(date);
  const displaySyncElapsed = useRef(0);

  const getSimulationDate = useCallback(() => simulationDate.current, []);

  const setSimulationDate = useCallback((nextDate: Date) => {
    const timestamp = nextDate.getTime();
    if (Number.isNaN(timestamp)) return;
    simulationDate.current = new Date(timestamp);
    displaySyncElapsed.current = 0;
    setDate(new Date(timestamp));
  }, []);

  const advanceSimulation = useCallback(
    (elapsedSeconds: number) => {
      const elapsed = Math.min(elapsedSeconds, 0.1);
      simulationDate.current.setTime(
        simulationDate.current.getTime() +
          elapsed * speedDaysPerSecond * 24 * 60 * 60 * 1000,
      );

      // The 3D scene reads the clock ref every rendered frame. The surrounding
      // interface only needs a few date updates per second.
      displaySyncElapsed.current += elapsed;
      if (displaySyncElapsed.current >= 0.25) {
        displaySyncElapsed.current = 0;
        setDate(new Date(simulationDate.current.getTime()));
      }
    },
    [speedDaysPerSecond],
  );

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
    const nextDate = new Date(simulationDate.current.getTime() + days * 86400000);
    simulationDate.current = nextDate;
    displaySyncElapsed.current = 0;
    setDate(new Date(nextDate.getTime()));
  }, []);

  const resetToNow = useCallback(() => {
    const now = new Date();
    simulationDate.current = now;
    displaySyncElapsed.current = 0;
    setDate(new Date(now.getTime()));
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
      getSimulationDate,
      advanceSimulation,
      setDate: setSimulationDate,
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
      getSimulationDate,
      advanceSimulation,
      setSimulationDate,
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
