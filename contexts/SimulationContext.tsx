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

export type SimulationRateId = "day" | "half-year" | "year";

type SimulationContextValue = {
  date: Date;
  selectedObjectId: CelestialObjectId | null;
  focusedObjectId: CelestialObjectId | null;
  isPlaying: boolean;
  simulationRate: SimulationRateId;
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
  setSimulationRate: (rate: SimulationRateId) => void;
  setOrbitSpacing: (spacing: number) => void;
  setShowLabels: (show: boolean) => void;
  setShowOrbits: (show: boolean) => void;
  requestFocus: () => void;
  focusObject: (id: CelestialObjectId) => void;
  jumpDays: (days: number) => void;
  resetToNow: () => void;
};

const SimulationContext = createContext<SimulationContextValue | null>(null);

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const MIN_SIMULATION_TIMESTAMP = Date.UTC(1800, 0, 1);
const MAX_SIMULATION_TIMESTAMP = Date.UTC(2050, 11, 31, 23, 59, 59, 999);

function clampSimulationTimestamp(timestamp: number) {
  return Math.min(
    Math.max(timestamp, MIN_SIMULATION_TIMESTAMP),
    MAX_SIMULATION_TIMESTAMP,
  );
}

function addUtcMonthsClamped(date: Date, months: number) {
  const result = new Date(date.getTime());
  const originalDay = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const daysInTargetMonth = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(originalDay, daysInTargetMonth));
  return result;
}

function simulationDateAtElapsed(
  anchorDate: Date,
  elapsedSeconds: number,
  rate: SimulationRateId,
) {
  if (rate === "day") {
    return new Date(anchorDate.getTime() + elapsedSeconds * DAY_IN_MS);
  }

  const monthsPerSecond = rate === "half-year" ? 6 : 12;
  const elapsedMonths = Math.max(0, elapsedSeconds) * monthsPerSecond;
  const wholeMonths = Math.floor(elapsedMonths);
  const monthProgress = elapsedMonths - wholeMonths;
  const lowerDate = addUtcMonthsClamped(anchorDate, wholeMonths);
  const upperDate = addUtcMonthsClamped(anchorDate, wholeMonths + 1);

  return new Date(
    lowerDate.getTime() +
      (upperDate.getTime() - lowerDate.getTime()) * monthProgress,
  );
}

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [date, setDate] = useState(() => new Date());
  const [selectedObjectId, setSelectedObjectId] =
    useState<CelestialObjectId | null>("earth");
  const [focusedObjectId, setFocusedObjectId] =
    useState<CelestialObjectId | null>(null);
  const [isPlaying, setPlayingState] = useState(false);
  const [simulationRate, setSimulationRateState] =
    useState<SimulationRateId>("day");
  const [orbitSpacing, setOrbitSpacing] = useState(0.78);
  const [showLabels, setShowLabels] = useState(true);
  const [showOrbits, setShowOrbits] = useState(true);
  const [focusRevision, setFocusRevision] = useState(0);
  const simulationDate = useRef(date);
  const displaySyncElapsed = useRef(0);
  const playbackAnchorDate = useRef(date);
  const playbackElapsedSeconds = useRef(0);

  const getSimulationDate = useCallback(() => simulationDate.current, []);

  const resetPlaybackAnchor = useCallback(() => {
    playbackAnchorDate.current = new Date(simulationDate.current.getTime());
    playbackElapsedSeconds.current = 0;
    displaySyncElapsed.current = 0;
  }, []);

  const setSimulationDate = useCallback(
    (nextDate: Date) => {
      const timestamp = nextDate.getTime();
      if (Number.isNaN(timestamp)) return;
      simulationDate.current = new Date(clampSimulationTimestamp(timestamp));
      resetPlaybackAnchor();
      setDate(new Date(simulationDate.current.getTime()));
    },
    [resetPlaybackAnchor],
  );

  const advanceSimulation = useCallback(
    (elapsedSeconds: number) => {
      const elapsed = Math.max(0, elapsedSeconds);
      playbackElapsedSeconds.current += elapsed;
      const nextDate = simulationDateAtElapsed(
        playbackAnchorDate.current,
        playbackElapsedSeconds.current,
        simulationRate,
      );
      const nextTimestamp = clampSimulationTimestamp(nextDate.getTime());
      simulationDate.current = new Date(nextTimestamp);
      if (nextTimestamp === MAX_SIMULATION_TIMESTAMP) {
        setPlayingState(false);
      }

      // The 3D scene reads the clock ref every rendered frame. The surrounding
      // interface only needs a few date updates per second.
      displaySyncElapsed.current += elapsed;
      if (displaySyncElapsed.current >= 0.25) {
        displaySyncElapsed.current = 0;
        setDate(new Date(simulationDate.current.getTime()));
      }
    },
    [simulationRate],
  );

  const setIsPlaying = useCallback(
    (playing: boolean) => {
      resetPlaybackAnchor();
      setPlayingState(playing);
    },
    [resetPlaybackAnchor],
  );

  const setSimulationRate = useCallback(
    (rate: SimulationRateId) => {
      resetPlaybackAnchor();
      setSimulationRateState(rate);
    },
    [resetPlaybackAnchor],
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

  const jumpDays = useCallback(
    (days: number) => {
      const nextDate = new Date(
        clampSimulationTimestamp(
          simulationDate.current.getTime() + days * DAY_IN_MS,
        ),
      );
      simulationDate.current = nextDate;
      resetPlaybackAnchor();
      setDate(new Date(nextDate.getTime()));
    },
    [resetPlaybackAnchor],
  );

  const resetToNow = useCallback(() => {
    const now = new Date();
    simulationDate.current = now;
    playbackAnchorDate.current = new Date(now.getTime());
    playbackElapsedSeconds.current = 0;
    displaySyncElapsed.current = 0;
    setDate(new Date(now.getTime()));
    setPlayingState(false);
  }, []);

  const value = useMemo(
    () => ({
      date,
      selectedObjectId,
      focusedObjectId,
      isPlaying,
      simulationRate,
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
      setSimulationRate,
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
      simulationRate,
      orbitSpacing,
      showLabels,
      showOrbits,
      focusRevision,
      getSimulationDate,
      advanceSimulation,
      setSimulationDate,
      setIsPlaying,
      setSimulationRate,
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
