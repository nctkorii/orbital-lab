"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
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
import { MainMenuPreloader } from "./MainMenuPreloader";
import { MissionEntryTransition } from "./MissionEntryTransition";

const SolarScene = dynamic(
  () => import("./SolarScene").then((module) => module.SolarScene),
  {
    ssr: false,
    loading: () => null,
  },
);

const StartupProbeVisual = dynamic(
  () =>
    import("./StartupProbeVisual").then(
      (module) => module.StartupProbeVisual,
    ),
  { ssr: false, loading: () => null },
);

const STARTUP_MINIMUM_MS = 1_150;
const TRANSIT_DURATION_MS = 2_650;
const REDUCED_MOTION_TRANSIT_MS = 420;

type StartupPhase = "loading" | "ready" | "launching" | "exiting";

const PROBE_CALLOUTS = [
  {
    id: "tps",
    code: "TPS / 01",
    title: "Heat shield",
    detail: "11.43 cm carbon-composite TPS",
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

const STARTUP_SIGNAL_ROWS = [
  "01001011 1100 / NAV",
  "JPL:2459051.472",
  "ΔV 03.418 KM·S⁻¹",
  "FDS 071 / WISPR",
  "RX 2118.4 MHz",
  "GAIA DR3 / LOCK",
  "CRC 8E7A 0041",
  "PLASMA VECTOR 03",
  "SUN–PROBE 0.061 AU",
  "TPS THERMAL NOMINAL",
  "EPHEMERIS SOLVED",
  "CORRIDOR OL–01",
] as const;

function StartupSignalField({ position }: { position: "top" | "bottom" }) {
  return (
    <div
      className={`startup-signal-field signal-field-${position}`}
      aria-hidden="true"
    >
      {STARTUP_SIGNAL_ROWS.map((label, index) => (
        <span key={`${position}-${label}`} className={`signal-row signal-row-${index + 1}`}>
          <i /><i /><i />
          <b>{label}</b>
        </span>
      ))}
    </div>
  );
}

function StartupHudDetails() {
  return (
    <div className="startup-hud-details" aria-hidden="true">
      <span className="hud-ruler-horizontal" />
      <span className="hud-ruler-vertical" />
      <span className="hud-target-box"><i /></span>
      <span className="hud-cross cross-a" />
      <span className="hud-cross cross-b" />
      <span className="hud-cross cross-c" />
      <span className="hud-dot-matrix" />
      <span className="hud-coordinate coordinate-a">RA 17H 41M 20S</span>
      <span className="hud-coordinate coordinate-b">DEC +04° 13′</span>
      <span className="hud-right-rail" />
      <span className="hud-bottom-rail"><i /><i /><i /></span>
    </div>
  );
}

function useRandomCalloutGlitches(
  listRef: RefObject<HTMLUListElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    const list = listRef.current;
    if (!list || !enabled) return;

    let burstTimer = 0;
    let resetTimer = 0;

    const scheduleBurst = () => {
      const delay = 2_400 + Math.random() * 4_800;
      burstTimer = window.setTimeout(() => {
        if (document.hidden) {
          scheduleBurst();
          return;
        }

        const cards = list.querySelectorAll<HTMLElement>(".probe-callout-card");
        if (cards.length === 0) return;
        const selected = cards[Math.floor(Math.random() * cards.length)];
        selected.classList.add("is-pixel-tearing");
        resetTimer = window.setTimeout(() => {
          selected.classList.remove("is-pixel-tearing");
          scheduleBurst();
        }, 180);
      }, delay);
    };

    scheduleBurst();
    return () => {
      window.clearTimeout(burstTimer);
      window.clearTimeout(resetTimer);
      list
        .querySelectorAll<HTMLElement>(".probe-callout-card")
        .forEach((card) => card.classList.remove("is-pixel-tearing"));
    };
  }, [enabled, listRef]);
}

function StartupScreen({
  progress,
  phase,
  probeReady,
  interactionLocked,
  transitDurationMs,
  onBegin,
  onProbeReady,
  onTransitComplete,
}: {
  progress: number;
  phase: StartupPhase;
  probeReady: boolean;
  interactionLocked: boolean;
  transitDurationMs: number;
  onBegin: () => void;
  onProbeReady: () => void;
  onTransitComplete: () => void;
}) {
  const wakeSurfaceRef = useRef<HTMLDivElement>(null);
  const calloutListRef = useRef<HTMLUListElement>(null);
  const roundedProgress = Math.round(progress);
  const ready = phase === "ready";
  const launching = phase === "launching" || phase === "exiting";
  useRandomCalloutGlitches(calloutListRef, !interactionLocked && !launching);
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
      className={`startup-screen is-${phase}${interactionLocked ? " is-preloading" : ""}`}
      ref={wakeSurfaceRef}
      style={style}
      aria-label={launching ? "Spacecraft launch sequence" : undefined}
      aria-hidden={interactionLocked ? true : undefined}
    >
      {launching && (
        <MissionEntryTransition
          durationMs={transitDurationMs}
          onComplete={onTransitComplete}
        />
      )}

      {!launching && (
        <div className="startup-live-scene">
          <StartupProbeVisual
            onReady={onProbeReady}
            wakeSurfaceRef={wakeSurfaceRef}
            wakeDisabled={interactionLocked}
          />
          <div className="startup-grid-overlay" aria-hidden="true" />
          <div className="startup-cover-frame" aria-hidden="true">
            <span className="startup-cover-corner corner-tl" data-wake-reactive="hud" />
            <span className="startup-cover-corner corner-tr" data-wake-reactive="hud" />
            <span className="startup-cover-corner corner-bl" data-wake-reactive="hud" />
            <span className="startup-cover-corner corner-br" data-wake-reactive="hud" />
            <span className="startup-cover-orbit orbit-a" />
            <span className="startup-cover-orbit orbit-b" />
            <span className="startup-cover-ticks ticks-left" />
            <span className="startup-cover-ticks ticks-bottom" />
            <StartupHudDetails />
            <StartupSignalField position="top" />
            <StartupSignalField position="bottom" />
          </div>
          <div className="startup-signal-corruption" aria-hidden="true">
            <i /><i /><i /><i />
          </div>

          <section className="startup-mission-copy">
            <h1 className="startup-glitch-title" aria-label="Orbital Lab" data-wake-reactive="text">
              <span className="startup-title-orbital" data-text="ORBITAL" aria-hidden="true">Orbital</span>
              <span className="startup-title-lab" data-text="/LAB" aria-hidden="true">/Lab</span>
            </h1>
            <p className="startup-cover-subtitle" data-wake-reactive="text">
              Mission Lab
            </p>
            <button
              className={`startup-ready-plate${ready ? " is-ready" : ""}`}
              data-wake-reactive="control"
              type="button"
              onClick={onBegin}
              disabled={!ready || interactionLocked}
              aria-label={
                ready
                  ? "Ready. Enter Orbital Lab"
                  : `${stage}. ${roundedProgress} percent complete`
              }
            >
              <span>Ready</span>
              <small>{ready ? "Enter mission lab" : `${String(roundedProgress).padStart(3, "0")} / SYNCHRONIZING`}</small>
              <i />
            </button>
          </section>

          <ul
            ref={calloutListRef}
            className="startup-probe-callouts"
            aria-label="Parker Solar Probe subsystems"
          >
            {PROBE_CALLOUTS.map((callout) => (
              <li key={callout.id} className={`probe-callout probe-callout-${callout.id}`}>
                <span className="probe-callout-node" aria-hidden="true" />
                <span className="probe-callout-leader" aria-hidden="true" />
                <span className="probe-callout-card" data-wake-reactive="hud">
                  <i className="probe-callout-vector" aria-hidden="true" />
                  <i className="probe-callout-pixel-tear tear-cyan" aria-hidden="true" />
                  <i className="probe-callout-pixel-tear tear-magenta" aria-hidden="true" />
                  <small>{callout.code}</small>
                  <strong>{callout.title}</strong>
                  <span className="probe-callout-detail">{callout.detail}</span>
                </span>
              </li>
            ))}
          </ul>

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

          <footer className="startup-footer" aria-hidden="true">
            <span>OL–01 · PARKER SOLAR PROBE / NASA VTAD</span>
            <span>WebGL mission visualization · Educational model</span>
          </footer>
        </div>
      )}

    </div>
  );
}

function SolarSystemWorkspace() {
  const startupBeganAt = useRef<number | null>(null);
  const [loadProgress, setLoadProgress] = useState(4);
  const [sceneReady, setSceneReady] = useState(false);
  const [probeReady, setProbeReady] = useState(false);
  const [menuFontsReady, setMenuFontsReady] = useState(false);
  const [menuPreloaderVisible, setMenuPreloaderVisible] = useState(true);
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
    let cancelled = false;
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    void fontsReady.then(() => {
      if (!cancelled) setMenuFontsReady(true);
    });
    return () => {
      cancelled = true;
    };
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

  const handleMenuPreloaderComplete = useCallback(() => {
    setMenuPreloaderVisible(false);
  }, []);

  useEffect(() => {
    if (startupPhase !== "ready" || menuPreloaderVisible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      handleBegin();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleBegin, menuPreloaderVisible, startupPhase]);

  return (
    <main className="space-lab" aria-busy={loaderVisible}>
        <a className="skip-link" href="#workspace">
          Skip to solar system workspace
        </a>
        {menuPreloaderVisible && (
          <MainMenuPreloader
            ready={probeReady && menuFontsReady}
            onComplete={handleMenuPreloaderComplete}
          />
        )}
        {loaderVisible && (
          <StartupScreen
            progress={loadProgress}
            phase={startupPhase}
            probeReady={probeReady}
            interactionLocked={menuPreloaderVisible}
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
