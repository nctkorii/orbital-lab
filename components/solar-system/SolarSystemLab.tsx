"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { BookOpen, CircleHelp, FlaskConical, Github, Menu, Orbit } from "lucide-react";
import { SimulationProvider } from "@/contexts/SimulationContext";
import {
  ObjectBrowser,
  SelectedObjectInspector,
  SceneHud,
  TimelineControls,
} from "./WorkspacePanels";

const SolarScene = dynamic(
  () => import("./SolarScene").then((module) => module.SolarScene),
  {
    ssr: false,
    loading: () => null,
  },
);

const STARTUP_MINIMUM_MS = 1_150;

function StartupScreen({
  progress,
  exiting,
}: {
  progress: number;
  exiting: boolean;
}) {
  const roundedProgress = Math.round(progress);
  const stage =
    progress < 22
      ? "Aligning JPL ephemerides"
      : progress < 62
        ? "Decoding planetary surface maps"
        : progress < 90
          ? "Reconstructing Gaia stellar field"
          : progress < 100
            ? "Compiling orbital workspace"
            : "All systems ready";
  const style = {
    "--startup-progress": `${progress}%`,
  } as CSSProperties;
  const telemetry = [
    ["EPH", "Orbital elements", 18],
    ["SUR", "Surface survey", 52],
    ["GDR", "Gaia DR3 field", 82],
    ["GPU", "Scene pipeline", 99],
  ] as const;

  return (
    <div
      className={`startup-screen${exiting ? " is-exiting" : ""}`}
      style={style}
      role="status"
      aria-live="polite"
      aria-label={`${stage}, ${roundedProgress} percent`}
    >
      <div className="startup-stars" aria-hidden="true" />
      <div className="startup-scan" aria-hidden="true" />

      <header className="startup-header">
        <div className="startup-identity">
          <span className="startup-identity-mark">
            <Orbit size={23} strokeWidth={1.35} aria-hidden="true" />
          </span>
          <span>
            <strong>ORBITAL/LAB</strong>
            <small>Celestial navigation interface</small>
          </span>
        </div>
        <div className="startup-session">
          <span className="startup-live-dot" />
          Session 01 · J2000 ecliptic
        </div>
      </header>

      <div className="startup-coordinate coordinate-north" aria-hidden="true">
        90°00′00″ N
      </div>
      <div className="startup-coordinate coordinate-east" aria-hidden="true">
        180°00′00″ E
      </div>

      <section className="startup-orbit-assembly" aria-hidden="true">
        <span className="startup-orbit orbit-one">
          <i />
        </span>
        <span className="startup-orbit orbit-two">
          <i />
        </span>
        <span className="startup-orbit orbit-three">
          <i />
        </span>
        <span className="startup-axis axis-horizontal" />
        <span className="startup-axis axis-vertical" />
        <span className="startup-core">
          <b>SOL</b>
          <small>00.00 AU</small>
        </span>
        <span className="startup-bearing bearing-a">047.2°</span>
        <span className="startup-bearing bearing-b">ASC NODE</span>
      </section>

      <section className="startup-copy">
        <span className="startup-kicker">Interactive Solar System · NASA/JPL model</span>
        <h1>
          Preparing your
          <span>journey across</span>
          the solar system.
        </h1>
        <p>
          Synchronizing orbital positions, surface surveys, and stellar data
          before navigation begins.
        </p>
      </section>

      <section className="startup-telemetry" aria-hidden="true">
        <div className="startup-telemetry-heading">
          <span>Load sequence</span>
          <span>SYS/04</span>
        </div>
        {telemetry.map(([code, label, threshold]) => {
          const state =
            progress >= threshold
              ? "is-complete"
              : progress >= threshold - 24
                ? "is-active"
                : "";
          return (
            <div className={`startup-telemetry-row ${state}`} key={code}>
              <span>{code}</span>
              <strong>{label}</strong>
              <i />
            </div>
          );
        })}
      </section>

      <section className="startup-progress-panel">
        <div className="startup-progress-readout">
          <span>{stage}</span>
          <strong>{String(roundedProgress).padStart(3, "0")}</strong>
        </div>
        <div
          className="startup-progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={roundedProgress}
        >
          <span />
          <i className="tick-25" />
          <i className="tick-50" />
          <i className="tick-75" />
        </div>
        <div className="startup-progress-scale" aria-hidden="true">
          <span>000</span>
          <span>025</span>
          <span>050</span>
          <span>075</span>
          <span>100</span>
        </div>
      </section>

      <footer className="startup-footer" aria-hidden="true">
        <span>OL · NAVIGATION CORE 2.6</span>
        <span>Scientific visualization · Educational model</span>
      </footer>
    </div>
  );
}

function SolarSystemWorkspace() {
  const startupBeganAt = useRef<number | null>(null);
  const [loadProgress, setLoadProgress] = useState(4);
  const [sceneReady, setSceneReady] = useState(false);
  const [loaderExiting, setLoaderExiting] = useState(false);
  const [loaderVisible, setLoaderVisible] = useState(true);

  const handleSceneProgress = useCallback((progress: number) => {
    setLoadProgress((current) => Math.max(current, Math.min(progress, 96)));
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  useEffect(() => {
    startupBeganAt.current = performance.now();
  }, []);

  useEffect(() => {
    if (sceneReady) return;
    const interval = window.setInterval(() => {
      setLoadProgress((current) => Math.min(current + 0.7, 16));
    }, 120);
    return () => window.clearInterval(interval);
  }, [sceneReady]);

  useEffect(() => {
    if (!sceneReady) return;
    const startedAt = startupBeganAt.current ?? performance.now();
    const remainingMinimum = Math.max(
      0,
      STARTUP_MINIMUM_MS - (performance.now() - startedAt),
    );
    const completeTimer = window.setTimeout(
      () => setLoadProgress(100),
      remainingMinimum,
    );
    const exitTimer = window.setTimeout(
      () => setLoaderExiting(true),
      remainingMinimum + 280,
    );
    const hideTimer = window.setTimeout(
      () => setLoaderVisible(false),
      remainingMinimum + 820,
    );
    return () => {
      window.clearTimeout(completeTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [sceneReady]);

  return (
    <main className="space-lab" aria-busy={loaderVisible}>
        {loaderVisible && (
          <StartupScreen progress={loadProgress} exiting={loaderExiting} />
        )}
        <header className="app-header">
          <a className="brand" href="#workspace" aria-label="Orbital Lab home">
            <span className="brand-mark">
              <Orbit size={20} aria-hidden="true" />
            </span>
            <span>
              ORBITAL<span>/LAB</span>
              <small>Solar system workspace</small>
            </span>
          </a>

          <nav className="primary-nav" aria-label="Primary navigation">
            <a className="is-active" href="#workspace">
              <Orbit size={15} aria-hidden="true" />
              Explore
            </a>
            <a href="#modules">
              <FlaskConical size={15} aria-hidden="true" />
              Simulate
            </a>
            <a href="#learn">
              <BookOpen size={15} aria-hidden="true" />
              Learn
            </a>
          </nav>

          <div className="header-actions">
            <span className="data-status">
              <span />
              NASA/JPL model
            </span>
            <a
              className="header-icon"
              href="https://ssd.jpl.nasa.gov/planets/approx_pos.html"
              target="_blank"
              rel="noreferrer"
              aria-label="Read the JPL orbital model source"
            >
              <CircleHelp size={17} />
            </a>
            <a
              className="header-icon desktop-only"
              href="https://github.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Project repository placeholder"
            >
              <Github size={17} />
            </a>
            <button className="header-icon mobile-menu" type="button" aria-label="Open menu">
              <Menu size={18} />
            </button>
          </div>
        </header>

        <div className="workspace has-inspector" id="workspace">
          <ObjectBrowser />
          <section className="scene-workspace" aria-label="Interactive 3D solar system">
            <div className="scene-canvas">
              <SolarScene
                onProgress={handleSceneProgress}
                onReady={handleSceneReady}
              />
              <SceneHud />
            </div>
            <TimelineControls />
          </section>
          <SelectedObjectInspector />
        </div>
    </main>
  );
}

export function SolarSystemLab() {
  return (
    <SimulationProvider>
      <SolarSystemWorkspace />
    </SimulationProvider>
  );
}
