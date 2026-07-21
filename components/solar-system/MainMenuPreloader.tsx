"use client";

import { useEffect, useRef, type CSSProperties } from "react";

const PRELOADER_MINIMUM_MS = 1_350;
const PRELOADER_FINISH_MS = 420;
const PRELOADER_HOLD_MS = 130;
const PRELOADER_EXIT_MS = 680;

const PRELOADER_CHIPS = Array.from({ length: 12 }, (_, index) => index);

function stageForProgress(progress: number) {
  if (progress < 24) return "Booting mission kernel";
  if (progress < 48) return "Indexing interface layers";
  if (progress < 76) return "Decoding Parker probe plate";
  if (progress < 96) return "Calibrating spatial depth field";
  return "Mission interface online";
}

export function MainMenuPreloader({
  ready,
  onComplete,
}: {
  ready: boolean;
  onComplete: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLSpanElement>(null);
  const startedAtRef = useRef<number | null>(null);
  const readyAtRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const removalTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!ready || readyAtRef.current !== null) return;
    readyAtRef.current = performance.now();
  }, [ready]);

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const minimumMs = reducedMotion ? 260 : PRELOADER_MINIMUM_MS;
    const finishMs = reducedMotion ? 90 : PRELOADER_FINISH_MS;
    const holdMs = reducedMotion ? 20 : PRELOADER_HOLD_MS;
    const exitMs = reducedMotion ? 80 : PRELOADER_EXIT_MS;
    let frame = 0;

    const update = (now: number) => {
      if (startedAtRef.current === null) startedAtRef.current = now;
      const elapsed = now - startedAtRef.current;
      const baseline = Math.min(86, 86 * (1 - Math.exp(-elapsed / 520)));
      const finalStart = Math.max(
        startedAtRef.current + minimumMs,
        readyAtRef.current ?? Number.POSITIVE_INFINITY,
      );
      const finishing = Number.isFinite(finalStart) && now >= finalStart;
      const finalProgress = finishing
        ? Math.min(1, (now - finalStart) / finishMs)
        : 0;
      const easedFinal = 1 - (1 - finalProgress) ** 3;
      const progress = finishing ? 86 + easedFinal * 14 : baseline;
      const rounded = Math.min(100, Math.round(progress));
      const root = rootRef.current;

      root?.style.setProperty("--preloader-progress", `${progress}%`);
      if (countRef.current) {
        countRef.current.textContent = String(rounded).padStart(3, "0");
      }
      if (stageRef.current) {
        stageRef.current.textContent = stageForProgress(rounded);
      }

      if (finalProgress >= 1 && !completedRef.current) {
        completedRef.current = true;
        root?.classList.add("is-complete");
        exitTimerRef.current = window.setTimeout(() => {
          root?.classList.add("is-exiting");
          removalTimerRef.current = window.setTimeout(onComplete, exitMs);
        }, holdMs);
        return;
      }

      frame = window.requestAnimationFrame(update);
    };

    frame = window.requestAnimationFrame(update);
    return () => {
      window.cancelAnimationFrame(frame);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      if (removalTimerRef.current !== null) {
        window.clearTimeout(removalTimerRef.current);
      }
    };
  }, [onComplete]);

  return (
    <div
      className="menu-preloader"
      ref={rootRef}
      role="status"
      aria-label="Loading the Orbital Lab mission interface"
      style={{ "--preloader-progress": "0%" } as CSSProperties}
    >
      <div className="menu-preloader-starfield" aria-hidden="true" />
      <div className="menu-preloader-frame" aria-hidden="true">
        <i className="preloader-corner preloader-corner-tl" />
        <i className="preloader-corner preloader-corner-tr" />
        <i className="preloader-corner preloader-corner-bl" />
        <i className="preloader-corner preloader-corner-br" />
        <span className="preloader-ruler preloader-ruler-top" />
        <span className="preloader-ruler preloader-ruler-right" />
      </div>

      <header className="menu-preloader-header" aria-hidden="true">
        <strong>Orbital/Lab</strong>
        <span>Mission interface boot</span>
        <small>OL–SYS / 01</small>
      </header>

      <div className="menu-preloader-assembly" aria-hidden="true">
        <span className="preloader-orbit preloader-orbit-a" />
        <span className="preloader-orbit preloader-orbit-b" />
        <span className="preloader-orbit preloader-orbit-c" />
        <div className="preloader-board">
          <span className="preloader-board-trace trace-a" />
          <span className="preloader-board-trace trace-b" />
          <span className="preloader-board-trace trace-c" />
          {PRELOADER_CHIPS.map((chip) => (
            <i key={chip} className={`preloader-chip preloader-chip-${chip + 1}`} />
          ))}
          <span className="preloader-core">
            <b>OL</b>
            <i />
          </span>
        </div>
        <span className="preloader-scan-plane" />
      </div>

      <section className="menu-preloader-readout">
        <span ref={stageRef}>Booting mission kernel</span>
        <div>
          <strong ref={countRef}>000</strong>
          <small>%</small>
        </div>
      </section>

      <aside className="menu-preloader-telemetry" aria-hidden="true">
        <span><b>SYS</b> NAV CORE</span>
        <span><b>IMG</b> PROBE PLATE</span>
        <span><b>HUD</b> DEPTH PLANES</span>
        <span><b>GPU</b> STAR FIELD</span>
      </aside>

      <div className="menu-preloader-progress" aria-hidden="true">
        <span />
        <i className="preloader-progress-node node-25" />
        <i className="preloader-progress-node node-50" />
        <i className="preloader-progress-node node-75" />
      </div>
      <footer className="menu-preloader-footer" aria-hidden="true">
        <span>JPL EPHEMERIS · GAIA DR3</span>
        <span>SECURE VISUALIZATION CHANNEL</span>
      </footer>
      <div className="menu-preloader-signal" aria-hidden="true">
        <i /><i /><i />
      </div>
    </div>
  );
}
