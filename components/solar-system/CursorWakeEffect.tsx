"use client";

import { useEffect, useRef, type RefObject } from "react";

type WakePoint = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bornAt: number;
};

type ReactiveTarget = {
  element: HTMLElement;
  rect: DOMRect;
  active: boolean;
};

const WAKE_LIFETIME_MS = 380;
const TARGET_LIFETIME_MS = 190;
const MAX_WAKE_POINTS = 14;
const TARGET_RADIUS_PX = 84;
const MIN_PAINT_INTERVAL_MS = 30;

function distanceToRect(x: number, y: number, rect: DOMRect) {
  const dx = Math.max(rect.left - x, 0, x - rect.right);
  const dy = Math.max(rect.top - y, 0, y - rect.bottom);
  return Math.hypot(dx, dy);
}

function resetTarget(target: ReactiveTarget) {
  if (!target.active) return;
  target.active = false;
  target.element.style.removeProperty("--wake-offset-x");
  target.element.style.removeProperty("--wake-offset-y");
  target.element.style.removeProperty("--wake-chroma");
  target.element.style.removeProperty("--wake-energy");
  target.element.classList.remove("is-wake-active");
}

export function CursorWakeEffect({
  surfaceRef,
  disabled = false,
}: {
  surfaceRef: RefObject<HTMLElement | null>;
  disabled?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const surface = surfaceRef.current;
    const canvas = canvasRef.current;
    if (!surface || !canvas || disabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const context = canvas.getContext("2d", {
      alpha: true,
      desynchronized: true,
    });
    if (!context) return;

    const points: WakePoint[] = [];
    let targets: ReactiveTarget[] = [];
    let frame: number | null = null;
    let previousX = 0;
    let previousY = 0;
    let previousAt = 0;
    let hasPrevious = false;
    let lastTargetRefresh = 0;
    let lastPaintAt = 0;
    let pixelRatio = 1;
    let surfaceBounds = surface.getBoundingClientRect();

    const resize = () => {
      surfaceBounds = surface.getBoundingClientRect();
      pixelRatio = 1;
      canvas.width = Math.max(1, Math.round(surfaceBounds.width));
      canvas.height = Math.max(1, Math.round(surfaceBounds.height));
      canvas.style.width = `${surfaceBounds.width}px`;
      canvas.style.height = `${surfaceBounds.height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      lastTargetRefresh = 0;
    };

    const refreshTargets = (now: number) => {
      if (now - lastTargetRefresh < 900 && targets.length > 0) return;
      targets.forEach(resetTarget);
      targets = Array.from(
        surface.querySelectorAll<HTMLElement>("[data-wake-reactive]"),
      ).map((element) => ({
        element,
        rect: element.getBoundingClientRect(),
        active: false,
      }));
      lastTargetRefresh = now;
    };

    const updateTargets = (now: number) => {
      for (const target of targets) {
        let strongest = 0;
        let strongestPoint: WakePoint | null = null;

        for (let index = points.length - 1; index >= 0; index -= 1) {
          const point = points[index];
          const age = now - point.bornAt;
          if (age > TARGET_LIFETIME_MS) continue;
          const distance = distanceToRect(point.x, point.y, target.rect);
          if (distance >= TARGET_RADIUS_PX) continue;
          const energy =
            (1 - distance / TARGET_RADIUS_PX) *
            (1 - age / TARGET_LIFETIME_MS);
          if (energy > strongest) {
            strongest = energy;
            strongestPoint = point;
          }
        }

        if (!strongestPoint || strongest < 0.025) {
          resetTarget(target);
          continue;
        }

        const speed = Math.max(Math.hypot(strongestPoint.vx, strongestPoint.vy), 0.001);
        const normalX = -strongestPoint.vy / speed;
        const normalY = strongestPoint.vx / speed;
        target.active = true;
        target.element.classList.add("is-wake-active");
        target.element.style.setProperty(
          "--wake-offset-x",
          `${(normalX * strongest * 2.1).toFixed(2)}px`,
        );
        target.element.style.setProperty(
          "--wake-offset-y",
          `${(normalY * strongest * 1.45).toFixed(2)}px`,
        );
        target.element.style.setProperty(
          "--wake-chroma",
          `${(strongest * 2.6).toFixed(2)}px`,
        );
        target.element.style.setProperty(
          "--wake-energy",
          strongest.toFixed(3),
        );
      }
    };

    const draw = (now: number) => {
      frame = null;
      if (now - lastPaintAt < MIN_PAINT_INTERVAL_MS && points.length > 0) {
        frame = window.requestAnimationFrame(draw);
        return;
      }
      lastPaintAt = now;
      const width = canvas.width / pixelRatio;
      const height = canvas.height / pixelRatio;
      context.clearRect(0, 0, width, height);

      while (points.length > 0 && now - points[0].bornAt > WAKE_LIFETIME_MS) {
        points.shift();
      }

      context.save();
      context.globalCompositeOperation = "lighter";
      for (let index = 0; index < points.length; index += 1) {
        const point = points[index];
        const age = now - point.bornAt;
        const life = Math.max(0, 1 - age / WAKE_LIFETIME_MS);
        const speed = Math.max(Math.hypot(point.vx, point.vy), 0.001);
        const angle = Math.atan2(point.vy, point.vx);
        const radius = 9 + (1 - life) * 34 + Math.min(speed * 0.18, 14);
        const alpha = life * life * 0.22;

        context.lineWidth = 0.65 + life * 0.8;
        context.strokeStyle = `rgba(76, 228, 255, ${alpha})`;
        context.beginPath();
        context.ellipse(
          point.x - point.vx * 0.018,
          point.y - point.vy * 0.018,
          radius,
          radius * 0.32,
          angle,
          Math.PI * 0.12,
          Math.PI * 1.88,
        );
        context.stroke();

        context.strokeStyle = `rgba(255, 24, 132, ${alpha * 0.5})`;
        context.beginPath();
        context.ellipse(
          point.x + (-point.vy / speed) * 2.4,
          point.y + (point.vx / speed) * 2.4,
          radius * 0.94,
          radius * 0.27,
          angle,
          Math.PI * 0.18,
          Math.PI * 1.82,
        );
        context.stroke();
      }
      context.restore();

      refreshTargets(now);
      updateTargets(now);

      if (points.length > 0) {
        frame = window.requestAnimationFrame(draw);
      } else {
        targets.forEach(resetTarget);
      }
    };

    const wake = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(draw);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const now = performance.now();
      const x = event.clientX - surfaceBounds.left;
      const y = event.clientY - surfaceBounds.top;
      const elapsed = Math.max(now - previousAt, 8);
      const vx = hasPrevious ? ((x - previousX) / elapsed) * 16 : 0;
      const vy = hasPrevious ? ((y - previousY) / elapsed) * 16 : 0;
      const travel = hasPrevious ? Math.hypot(x - previousX, y - previousY) : 0;

      if (!hasPrevious || travel >= 3) {
        points.push({ x, y, vx, vy, bornAt: now });
        if (points.length > MAX_WAKE_POINTS) points.shift();
        previousX = x;
        previousY = y;
        previousAt = now;
        hasPrevious = true;
        wake();
      }
    };

    const handlePointerLeave = () => {
      hasPrevious = false;
      wake();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(surface);
    resize();
    surface.addEventListener("pointermove", handlePointerMove, { passive: true });
    surface.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    return () => {
      surface.removeEventListener("pointermove", handlePointerMove);
      surface.removeEventListener("pointerleave", handlePointerLeave);
      resizeObserver.disconnect();
      if (frame !== null) window.cancelAnimationFrame(frame);
      context.clearRect(0, 0, canvas.width, canvas.height);
      targets.forEach(resetTarget);
    };
  }, [disabled, surfaceRef]);

  return <canvas className="startup-cursor-wake" ref={canvasRef} aria-hidden="true" />;
}
