"use client";

import { useEffect, type CSSProperties } from "react";

const ENTRY_LANES = Array.from({ length: 18 }, (_, index) => index);

export function MissionEntryTransition({
  durationMs,
  onComplete,
}: {
  durationMs: number;
  onComplete: () => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(onComplete, durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, onComplete]);

  return (
    <div
      className="mission-entry-transition"
      style={{ "--entry-duration": `${durationMs}ms` } as CSSProperties}
      aria-hidden="true"
    >
      <div className="mission-entry-grid" />
      <div className="mission-entry-lanes">
        {ENTRY_LANES.map((lane) => (
          <i key={lane} style={{ "--lane-index": lane } as CSSProperties} />
        ))}
      </div>
      <div className="mission-entry-aperture">
        <i /><i /><i />
        <span />
      </div>
      <div className="mission-entry-copy">
        <small>OL–01 / SECURE HANDOFF</small>
        <strong data-text="ORBITAL/LAB">Orbital<span>/Lab</span></strong>
        <p>Transferring control to simulation core</p>
      </div>
      <div className="mission-entry-status">
        <span><b>NAV</b> Ephemeris locked</span>
        <span><b>SIM</b> Workspace online</span>
        <span><b>UI</b> Operator control granted</span>
      </div>
      <div className="mission-entry-signal"><i /><i /><i /><i /></div>
      <div className="mission-entry-curtain curtain-top" />
      <div className="mission-entry-curtain curtain-bottom" />
    </div>
  );
}
