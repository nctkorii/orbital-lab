"use client";

import { useEffect, useRef } from "react";

const STARTUP_COVER_PATH = "/og-cyber.png";

type StartupProbeVisualProps = {
  onReady: () => void;
  onBegin: () => void;
  progress: number;
  ready: boolean;
  stage: string;
};

export function StartupProbeVisual({
  onReady,
  onBegin,
  progress,
  ready,
  stage,
}: StartupProbeVisualProps) {
  const reportedReady = useRef(false);

  useEffect(() => {
    let active = true;
    const artwork = new window.Image();
    artwork.decoding = "async";

    const reportReady = () => {
      if (!active || reportedReady.current) return;
      reportedReady.current = true;
      onReady();
    };

    artwork.addEventListener("load", reportReady, { once: true });
    artwork.addEventListener("error", reportReady, { once: true });
    artwork.src = STARTUP_COVER_PATH;

    if (artwork.complete) {
      artwork.decode().then(reportReady, reportReady);
    }

    return () => {
      active = false;
      artwork.removeEventListener("load", reportReady);
      artwork.removeEventListener("error", reportReady);
    };
  }, [onReady]);

  const roundedProgress = Math.round(progress);

  return (
    <div className="startup-cover-art">
      <div className="startup-cover-art-stage">
        <span className="startup-cover-art-layer startup-cover-art-base" />
        <span className="startup-cover-art-layer startup-probe-glitch-layer probe-glitch-cyan" />
        <span className="startup-cover-art-layer startup-probe-glitch-layer probe-glitch-magenta" />
        <span className="startup-cover-art-layer startup-screen-glitch-slice slice-a" />
        <span className="startup-cover-art-layer startup-screen-glitch-slice slice-b" />
        <span className="startup-cover-art-layer startup-screen-glitch-slice slice-c" />

        <div className={`startup-ready-wrap${ready ? " is-ready" : ""}`}>
          <button
            className="startup-ready-trigger"
            type="button"
            onClick={onBegin}
            disabled={!ready}
            aria-label={ready ? "Enter Orbital Lab" : `${stage}, ${roundedProgress}%`}
          >
            <span>Ready</span>
            {!ready && <small>{String(roundedProgress).padStart(3, "0")}</small>}
          </button>
          <i className="startup-ready-accent" />
        </div>
      </div>
    </div>
  );
}
