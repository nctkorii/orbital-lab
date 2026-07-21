"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  type RefObject,
  type SyntheticEvent,
} from "react";
import { CursorWakeEffect } from "./CursorWakeEffect";

const PARKER_PLATE_PATH = "/images/probe/parker-probe-rig.png";

function StaticMissionBackdrop({ onReady }: { onReady: () => void }) {
  const reportedReady = useRef(false);

  useEffect(() => {
    let firstFrame = 0;
    let secondFrame = 0;
    firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        if (reportedReady.current) return;
        reportedReady.current = true;
        onReady();
      });
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [onReady]);

  return (
    <div className="startup-probe-backdrop" aria-hidden="true">
      <span className="startup-static-stars stars-near" />
      <span className="startup-static-stars stars-far" />
      <span className="startup-static-orbit orbit-near" />
      <span className="startup-static-orbit orbit-far" />
    </div>
  );
}

function ProbePlateImage({
  onLoad,
  onError,
}: {
  onLoad: (event: SyntheticEvent<HTMLImageElement>) => void;
  onError: () => void;
}) {
  return (
    <Image
      className="startup-probe-plate-image startup-probe-plate-image--base"
      src={PARKER_PLATE_PATH}
      alt=""
      fill
      sizes="(max-aspect-ratio: 4/3) 84vw, 68vw"
      priority
      unoptimized
      draggable={false}
      onLoad={onLoad}
      onError={onError}
    />
  );
}

function ParkerProbePlate({ onReady }: { onReady: () => void }) {
  const reportedReady = useRef(false);

  const reportReady = useCallback(() => {
    if (reportedReady.current) return;
    reportedReady.current = true;
    onReady();
  }, [onReady]);

  const handleBaseLoad = useCallback(
    (event: SyntheticEvent<HTMLImageElement>) => {
      const image = event.currentTarget;
      void image.decode().catch(() => undefined).then(reportReady);
    },
    [reportReady],
  );

  return (
    <div className="startup-probe-plate">
      <div className="startup-probe-plate-hover">
        <div className="startup-probe-plate-drift">
          <span className="startup-probe-propulsion" aria-hidden="true">
            <i className="startup-probe-plume-plate" />
            <i className="startup-probe-plume-hotspot" />
          </span>
          <ProbePlateImage
            onLoad={handleBaseLoad}
            onError={reportReady}
          />
        </div>
      </div>
    </div>
  );
}

export function StartupProbeVisual({
  onReady,
  wakeSurfaceRef,
  wakeDisabled,
}: {
  onReady: () => void;
  wakeSurfaceRef: RefObject<HTMLElement | null>;
  wakeDisabled: boolean;
}) {
  const readiness = useRef({ plate: false, backdrop: false, reported: false });

  const reportReadyPart = useCallback(
    (part: "plate" | "backdrop") => {
      readiness.current[part] = true;
      if (
        readiness.current.plate &&
        readiness.current.backdrop &&
        !readiness.current.reported
      ) {
        readiness.current.reported = true;
        onReady();
      }
    },
    [onReady],
  );

  const handleBackdropReady = useCallback(() => {
    reportReadyPart("backdrop");
  }, [reportReadyPart]);

  const handlePlateReady = useCallback(() => {
    reportReadyPart("plate");
  }, [reportReadyPart]);

  return (
    <div className="startup-probe-render" aria-hidden="true">
      <StaticMissionBackdrop onReady={handleBackdropReady} />
      <CursorWakeEffect surfaceRef={wakeSurfaceRef} disabled={wakeDisabled} />
      <ParkerProbePlate onReady={handlePlateReady} />
    </div>
  );
}
