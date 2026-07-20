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

const StartupProbeVisual = dynamic(
  () =>
    import("./StartupProbeVisual").then(
      (module) => module.StartupProbeVisual,
    ),
  { ssr: false, loading: () => null },
);

const STARTUP_MINIMUM_MS = 1_150;
const TRANSIT_DURATION_MS = 5_200;
const REDUCED_MOTION_TRANSIT_MS = 900;

type StartupPhase = "loading" | "ready" | "launching" | "exiting";

const PROBE_CALLOUTS = [
  {
    id: "tps",
    code: "TPS / 01",
    title: "Thermal shield",
    detail: "11.43 cm carbon-composite protection",
  },
  {
    id: "array",
    code: "PWR / 02",
    title: "Solar array",
    detail: "Retractable, liquid-cooled power wing",
  },
  {
    id: "fields",
    code: "MAG / 03",
    title: "FIELDS boom",
    detail: "Magnetometers + electric-field antenna",
  },
  {
    id: "bus",
    code: "SCI / 04",
    title: "Science bus",
    detail: "WISPR · SWEAP · IS⊙IS instrument suites",
  },
] as const;

function StartupScreen({
  progress,
  phase,
  probeReady,
  transitDurationMs,
  onBegin,
  onProbeReady,
  onTransitComplete,
}: {
  progress: number;
  phase: StartupPhase;
  probeReady: boolean;
  transitDurationMs: number;
  onBegin: () => void;
  onProbeReady: () => void;
  onTransitComplete: () => void;
}) {
  const roundedProgress = Math.round(progress);
  const ready = phase === "ready";
  const launching = phase === "launching" || phase === "exiting";
  const stage =
    !probeReady
      ? "Decoding NASA spacecraft geometry"
      : progress < 22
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
          <StartupProbeVisual onReady={onProbeReady} />
          <div className="startup-grid-overlay" aria-hidden="true" />
          {!ready && (
            <div className="startup-acquisition-gate" aria-hidden="true">
              <div className="startup-acquisition-heading">
                <span data-text="SYSTEM SCAN">System scan</span>
                <strong>{String(roundedProgress).padStart(3, "0")}%</strong>
              </div>
              <div className="startup-acquisition-reticle">
                <i /><i />
              </div>
              <div className="startup-acquisition-meta">
                <span>[ OL 01–P ]</span>
                <small>{"// VERIFYING SPACECRAFT + ORBITAL ARCHIVES"}</small>
              </div>
              <div className="startup-acquisition-source">
                <small>AUTHENTICATED SCIENCE ASSETS</small>
                <span>[ NASA / JPL / GAIA ]</span>
              </div>
              <div className="startup-acquisition-slices">
                <i /><i /><i /><i /><i />
              </div>
            </div>
          )}
          <div className="startup-signal-corruption" aria-hidden="true">
            <i /><i /><i /><i />
          </div>

          <header className="startup-header">
            <div className="startup-identity">
              <span className="startup-identity-mark">
                <Orbit size={23} strokeWidth={1.35} aria-hidden="true" />
              </span>
              <span>
                <strong>ORBITAL/LAB</strong>
                <small>Mission visualization system</small>
              </span>
            </div>
            <div className="startup-session">
              <span className="startup-live-dot" />
              JPL ephemeris · Gaia DR3
            </div>
          </header>

          <section className="startup-mission-copy">
            <span>MISSION ENVIRONMENT / 01</span>
            <h1 className="startup-glitch-title" aria-label="Solar System Mission Lab">
              <span data-text="SOLAR SYSTEM" aria-hidden="true">Solar System</span>
              <span data-text="MISSION LAB" aria-hidden="true">Mission Lab</span>
            </h1>
            <p>
              Reconstructing a live, date-aware atlas from planetary surface
              archives and orbital solutions.
            </p>
            <div className="startup-verified-chip" aria-hidden="true">
              <b>OL</b>
              <span>[ 12 345 ]<small>{"// verified trajectory"}</small></span>
            </div>
          </section>

          <ul className="startup-probe-callouts" aria-label="Parker Solar Probe subsystems">
            {PROBE_CALLOUTS.map((callout) => (
              <li key={callout.id} className={`probe-callout probe-callout-${callout.id}`}>
                <span className="probe-callout-node" aria-hidden="true" />
                <span className="probe-callout-leader" aria-hidden="true" />
                <span className="probe-callout-card">
                  <small>{callout.code}</small>
                  <strong>{callout.title}</strong>
                  <span>{callout.detail}</span>
                </span>
              </li>
            ))}
          </ul>

          <section className="startup-system-readout" aria-hidden="true">
            <small>Readiness matrix</small>
            <span>Parker spacecraft</span><b>{probeReady ? "Decoded" : "Streaming"}</b>
            <span>Orbital ephemeris</span><b>{progress >= 22 ? "Synchronized" : "Pending"}</b>
            <span>Surface archive</span><b>{progress >= 62 ? "Decoded" : "Pending"}</b>
            <span>Gaia field</span><b>{progress >= 90 ? "Reconstructed" : "Pending"}</b>
            <span>Navigation core</span><b>{ready ? "Ready" : "Calibrating"}</b>
          </section>

          <section className="startup-progress-panel" role="status" aria-live="polite">
            <div className="startup-progress-readout">
              <span>{stage}</span>
              <strong>{String(roundedProgress).padStart(3, "0")}<small>%</small></strong>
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
              <span>Enter Mission Lab</span>
              <small>Launch interactive workspace</small>
            </Button>
          </div>

          <footer className="startup-footer" aria-hidden="true">
            <span>OL–01 · PARKER SOLAR PROBE / NASA VTAD</span>
            <span>WebGL mission visualization · Educational model</span>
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
  const [probeReady, setProbeReady] = useState(false);
  const [startupPhase, setStartupPhase] = useState<StartupPhase>("loading");
  const [loaderVisible, setLoaderVisible] = useState(true);
  const [transitDurationMs, setTransitDurationMs] = useState(TRANSIT_DURATION_MS);

  const handleSceneProgress = useCallback((progress: number) => {
    setLoadProgress((current) => Math.max(current, Math.min(progress, 96)));
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleProbeReady = useCallback(() => {
    setProbeReady(true);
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
    if (!sceneReady || !probeReady) return;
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
  }, [probeReady, sceneReady]);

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
            probeReady={probeReady}
            transitDurationMs={transitDurationMs}
            onBegin={handleBegin}
            onProbeReady={handleProbeReady}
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
