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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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

const BlackHoleTransit = dynamic(
  () => import("./BlackHoleTransit").then((module) => module.BlackHoleTransit),
  { ssr: false, loading: () => null },
);

const STARTUP_MINIMUM_MS = 1_150;
const TRANSIT_DURATION_MS = 5_200;
const REDUCED_MOTION_TRANSIT_MS = 900;

type StartupPhase = "loading" | "ready" | "launching" | "exiting";

function StartupScreen({
  progress,
  phase,
  transitDurationMs,
  onBegin,
  onTransitComplete,
}: {
  progress: number;
  phase: StartupPhase;
  transitDurationMs: number;
  onBegin: () => void;
  onTransitComplete: () => void;
}) {
  const roundedProgress = Math.round(progress);
  const ready = phase === "ready";
  const launching = phase === "launching" || phase === "exiting";
  const stage =
    progress < 22
      ? "Aligning JPL ephemerides"
      : progress < 62
        ? "Decoding planetary surface maps"
        : progress < 90
          ? "Reconstructing Gaia stellar field"
          : progress < 100
            ? "Compiling orbital workspace"
            : "Launch corridor ready";
  const style = {
    "--startup-progress": `${progress}%`,
  } as CSSProperties;
  return (
    <div
      className={`startup-screen is-${phase}`}
      style={style}
      aria-label={launching ? "Spacecraft launch sequence" : undefined}
    >
      {launching && (
        <BlackHoleTransit
          durationMs={transitDurationMs}
          onComplete={onTransitComplete}
        />
      )}

      {!launching && (
        <>
          <div className="startup-stars" aria-hidden="true" />
          <div className="startup-scan" aria-hidden="true" />

          <header className="startup-header">
            <div className="startup-identity">
              <span className="startup-identity-mark">
                <Orbit size={23} strokeWidth={1.35} aria-hidden="true" />
              </span>
              <span>
                <strong>ORBITAL/LAB</strong>
                <small>Deep-space navigation protocol</small>
              </span>
            </div>
            <div className="startup-session">
              <span className="startup-live-dot" />
              DSN link · J2000 ecliptic
            </div>
          </header>

          <div className="startup-coordinate coordinate-north" aria-hidden="true">
            90°00′00″ N
          </div>
          <div className="startup-coordinate coordinate-east" aria-hidden="true">
            180°00′00″ E
          </div>

          <section className="startup-probe-stage" aria-hidden="true">
            <span className="startup-target-ring target-ring-one" />
            <span className="startup-target-ring target-ring-two" />
            <span className="startup-target-ring target-ring-three" />
            <span className="startup-probe-axis probe-axis-horizontal" />
            <span className="startup-probe-axis probe-axis-vertical" />
            <span className="startup-probe-scanline" />
            <div className="startup-probe">
              <span className="probe-panel probe-panel-left"><i /><i /><i /><i /><i /><i /></span>
              <span className="probe-panel probe-panel-right"><i /><i /><i /><i /><i /><i /></span>
              <span className="probe-boom probe-boom-left" />
              <span className="probe-boom probe-boom-right" />
              <span className="probe-body">
                <i className="probe-body-rib rib-one" />
                <i className="probe-body-rib rib-two" />
                <i className="probe-status-light" />
                <b>OL–01</b>
              </span>
              <span className="probe-dish"><i /></span>
              <span className="probe-mast" />
              <span className="probe-thruster" />
            </div>
            <span className="startup-probe-caption">INTERSTELLAR PROBE · OL–01</span>
            <span className="startup-probe-bearing bearing-nw">AZ 047.2°</span>
            <span className="startup-probe-bearing bearing-se">RANGE 00.00 AU</span>
          </section>

          <section className="startup-mission-copy">
            <span>MISSION / 01</span>
            <h1>Beyond the known.</h1>
            <p>Solar system visual laboratory</p>
          </section>

          <section className="startup-system-readout" aria-hidden="true">
            <span>ORBital ephemeris</span><b>{progress >= 22 ? "SYNC" : "WAIT"}</b>
            <span>Surface archives</span><b>{progress >= 62 ? "SYNC" : "WAIT"}</b>
            <span>Gaia DR3 field</span><b>{progress >= 90 ? "SYNC" : "WAIT"}</b>
            <span>Navigation core</span><b>{ready ? "READY" : "LOAD"}</b>
          </section>

          <section className="startup-progress-panel" role="status" aria-live="polite">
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
              aria-label={stage}
            >
              <span />
              <i className="tick-25" />
              <i className="tick-50" />
              <i className="tick-75" />
            </div>
            <div className="startup-progress-scale" aria-hidden="true">
              <span>000</span><span>025</span><span>050</span><span>075</span><span>100</span>
            </div>
          </section>

          <div className={`startup-begin-wrap${ready ? " is-ready" : ""}`}>
            <span className="startup-begin-bracket" aria-hidden="true" />
            <Button
              className="startup-begin"
              variant="accent"
              size="lg"
              type="button"
              onClick={onBegin}
              disabled={!ready}
              aria-label="Begin Orbital Lab launch sequence"
            >
              <span>Begin</span>
              <small>Enter navigation corridor</small>
            </Button>
          </div>

          <footer className="startup-footer" aria-hidden="true">
            <span>OL · NAVIGATION CORE 3.0</span>
            <span>Scientific visualization · Educational model</span>
          </footer>
        </>
      )}

      {launching && (
        <section className="startup-flight-hud" aria-label="Black hole transit in progress">
          <div className="flight-cockpit-frame" aria-hidden="true">
            <span className="cockpit-wing cockpit-wing-left" />
            <span className="cockpit-wing cockpit-wing-right" />
            <span className="cockpit-centerline" />
            <span className="cockpit-reticle"><i /></span>
          </div>
          <div className="flight-readout flight-readout-left">
            <small>FLIGHT VECTOR</small>
            <strong>BH–01 / LOCKED</strong>
            <span>GRAVITATIONAL APPROACH</span>
          </div>
          <div className="flight-readout flight-readout-right">
            <small>RELATIVE VELOCITY</small>
            <strong>0.84 c</strong>
            <span>AUTONAV ENGAGED</span>
          </div>
          <div className="flight-warning">
            <span /> EVENT HORIZON PROXIMITY
          </div>
        </section>
      )}
    </div>
  );
}

function SolarSystemWorkspace() {
  const startupBeganAt = useRef<number | null>(null);
  const [loadProgress, setLoadProgress] = useState(4);
  const [sceneReady, setSceneReady] = useState(false);
  const [startupPhase, setStartupPhase] = useState<StartupPhase>("loading");
  const [loaderVisible, setLoaderVisible] = useState(true);
  const [transitDurationMs, setTransitDurationMs] = useState(TRANSIT_DURATION_MS);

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
    const completeTimer = window.setTimeout(() => {
      setLoadProgress(100);
      setStartupPhase("ready");
    }, remainingMinimum);
    return () => {
      window.clearTimeout(completeTimer);
    };
  }, [sceneReady]);

  const handleBegin = useCallback(() => {
    setTransitDurationMs(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? REDUCED_MOTION_TRANSIT_MS
        : TRANSIT_DURATION_MS,
    );
    setStartupPhase("launching");
  }, []);

  const handleTransitComplete = useCallback(() => {
    setStartupPhase("exiting");
    window.setTimeout(() => setLoaderVisible(false), 620);
  }, []);

  useEffect(() => {
    if (startupPhase !== "ready") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      handleBegin();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleBegin, startupPhase]);

  return (
    <main className="space-lab" aria-busy={loaderVisible}>
        <a className="skip-link" href="#workspace">
          Skip to solar system workspace
        </a>
        {loaderVisible && (
          <StartupScreen
            progress={loadProgress}
            phase={startupPhase}
            transitDurationMs={transitDurationMs}
            onBegin={handleBegin}
            onTransitComplete={handleTransitComplete}
          />
        )}
        <header className="app-header">
          <a className="brand" href="#workspace" aria-label="Orbital Lab home">
            <span className="brand-mark">
              <Orbit size={20} aria-hidden="true" />
            </span>
            <span className="brand-copy">
              Orbital <span>Lab</span>
              <small>Interactive solar atlas</small>
            </span>
          </a>

          <nav className="primary-nav" aria-label="Primary navigation">
            <Button asChild variant="ghost" size="sm" className="is-active">
              <a href="#workspace">
                <Orbit size={15} aria-hidden="true" />
                Explore
              </a>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <a href="#modules">
                <FlaskConical size={15} aria-hidden="true" />
                Simulate
              </a>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <a href="#learn">
                <BookOpen size={15} aria-hidden="true" />
                Learn
              </a>
            </Button>
          </nav>

          <div className="header-actions">
            <Badge variant="success" className="data-status">
              <span />
              NASA/JPL model
            </Badge>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="ghost" size="icon-sm" className="header-icon">
                  <a
                    href="https://ssd.jpl.nasa.gov/planets/approx_pos.html"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Read the JPL orbital model source"
                  >
                    <CircleHelp size={17} />
                  </a>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Orbital model source</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="ghost" size="icon-sm" className="header-icon desktop-only">
                  <a
                    href="https://github.com/nctkorii/orbital-lab"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open the Orbital Lab project repository"
                  >
                    <Github size={17} />
                  </a>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Project repository</TooltipContent>
            </Tooltip>
            <Button className="header-icon mobile-menu" variant="ghost" size="icon-sm" type="button" aria-label="Open menu">
              <Menu size={18} />
            </Button>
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
    <TooltipProvider>
      <SimulationProvider>
        <SolarSystemWorkspace />
      </SimulationProvider>
    </TooltipProvider>
  );
}
