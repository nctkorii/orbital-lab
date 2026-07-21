"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type SyntheticEvent,
} from "react";
import {
  AdditiveBlending,
  Color,
  ShaderMaterial,
  Vector3,
  type Mesh,
} from "three";
import { getVisualPerformanceBudget } from "@/lib/visual-performance";

const PARKER_PLATE_PATH = "/images/probe/parker-probe-rig.png";

const STAR_VERTEX_SHADER = /* glsl */ `
  uniform float uSize;
  attribute vec3 color;
  varying vec3 vColor;

  void main() {
    vColor = color;
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(uSize * (16.0 / max(8.0, -viewPosition.z)), 1.0, 5.5);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;

  void main() {
    vec2 point = gl_PointCoord - 0.5;
    float distanceToCenter = length(point);
    float disc = 1.0 - smoothstep(0.18, 0.5, distanceToCenter);
    float flare = max(
      0.0,
      (1.0 - smoothstep(0.0, 0.5, abs(point.x))) *
      (1.0 - smoothstep(0.0, 0.075, abs(point.y)))
    );
    float alpha = max(disc, flare * 0.26) * uOpacity;
    if (alpha < 0.02) discard;
    vec3 starColor = mix(vColor, vec3(1.0), 0.58);
    gl_FragColor = vec4(starColor, alpha);
  }
`;

const STAR_BACKDROP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STAR_BACKDROP_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  float hash21(vec2 value) {
    value = fract(value * vec2(123.34, 456.21));
    value += dot(value, value + 45.32);
    return fract(value.x * value.y);
  }

  vec2 hash22(vec2 value) {
    float first = hash21(value);
    return vec2(first, hash21(value + first + 19.17));
  }

  float starLayer(vec2 uv, vec2 grid, float threshold, out float temperature) {
    vec2 scaled = uv * grid;
    vec2 cell = floor(scaled);
    vec2 local = fract(scaled);
    float randomValue = hash21(cell);
    vec2 location = 0.18 + hash22(cell + 7.3) * 0.64;
    float radius = mix(0.012, 0.048, pow(randomValue, 7.0));
    float star = 1.0 - smoothstep(radius, radius * 2.25, length(local - location));
    float twinkle = 0.84 + 0.16 * sin(uTime * (0.45 + hash21(cell + 2.0)) + randomValue * 31.0);
    temperature = hash21(cell + 43.1);
    return star * step(threshold, randomValue) * twinkle;
  }

  void main() {
    vec2 travelUv = vUv + vec2(uTime * 0.0016, -uTime * 0.00035);
    float temperatureA;
    float temperatureB;
    float small = starLayer(travelUv, vec2(196.0, 111.0), 0.972, temperatureA);
    float bright = starLayer(travelUv + vec2(0.137, 0.091), vec2(91.0, 52.0), 0.988, temperatureB);
    vec3 cool = vec3(0.48, 0.78, 1.0);
    vec3 warm = vec3(1.0, 0.76, 0.48);
    vec3 colorA = mix(cool, vec3(1.0), temperatureA);
    vec3 colorB = mix(vec3(0.72, 0.88, 1.0), warm, temperatureB);
    vec3 color = colorA * small * 0.58 + colorB * bright * 1.12;
    float alpha = clamp(small * 0.44 + bright * 0.86, 0.0, 1.0);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
  }
`;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

function ProbeStars({
  count,
  seed: initialSeed,
  size,
  opacity,
}: {
  count: number;
  seed: number;
  size: number;
  opacity: number;
}) {
  const { positions, colors } = useMemo(() => {
    const points = new Float32Array(count * 3);
    const starColors = new Float32Array(count * 3);
    const palette = ["#d8f4ff", "#8edcff", "#ffffff", "#ffc996"];
    let seed = initialSeed;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let index = 0; index < count; index += 1) {
      const radius = 13 + random() * 29;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      points[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      points[index * 3 + 1] = radius * Math.cos(phi);
      points[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      const color = new Color(palette[Math.floor(random() * palette.length)]);
      const brightness = 0.58 + random() * 0.42;
      starColors[index * 3] = color.r * brightness;
      starColors[index * 3 + 1] = color.g * brightness;
      starColors[index * 3 + 2] = color.b * brightness;
    }
    return { positions: points, colors: starColors };
  }, [count, initialSeed]);
  const uniforms = useMemo(
    () => ({ uSize: { value: size }, uOpacity: { value: opacity } }),
    [opacity, size],
  );

  return (
    <points raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={STAR_VERTEX_SHADER}
        fragmentShader={STAR_FRAGMENT_SHADER}
        transparent
        toneMapped={false}
        blending={AdditiveBlending}
        depthTest={false}
        depthWrite={false}
      />
    </points>
  );
}

function LiveStarBackdrop() {
  const plane = useRef<Mesh>(null);
  const material = useRef<ShaderMaterial>(null);
  const direction = useMemo(() => new Vector3(), []);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const camera = useThree((state) => state.camera);
  const reducedMotion = useReducedMotion();

  useFrame(({ clock }) => {
    if (!plane.current) return;
    camera.getWorldDirection(direction);
    plane.current.position.copy(camera.position).addScaledVector(direction, 46);
    plane.current.quaternion.copy(camera.quaternion);
    if (material.current && !reducedMotion) {
      material.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  return (
    <mesh ref={plane} renderOrder={-10} raycast={() => null}>
      <planeGeometry args={[72, 41, 1, 1]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={STAR_BACKDROP_VERTEX_SHADER}
        fragmentShader={STAR_BACKDROP_FRAGMENT_SHADER}
        transparent
        toneMapped={false}
        blending={AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

function OrbitalGuides() {
  const rings = useMemo(
    () =>
      [
        { radius: 3.2, tilt: 0.2, color: "#5ca8d8", opacity: 0.38 },
        { radius: 4.25, tilt: -0.55, color: "#7ce9ff", opacity: 0.2 },
        { radius: 5.3, tilt: 0.76, color: "#3c6586", opacity: 0.16 },
      ].map((ring) => ({
        ...ring,
        points: Array.from({ length: 129 }, (_, index) => {
          const angle = (index / 128) * Math.PI * 2;
          const point = new Vector3(
            Math.cos(angle) * ring.radius,
            0,
            Math.sin(angle) * ring.radius,
          );
          point.applyAxisAngle(new Vector3(1, 0, 0), ring.tilt);
          return point;
        }),
      })),
    [],
  );

  return (
    <group rotation={[0.08, -0.22, 0]}>
      {rings.map((ring) => (
        <Line
          key={ring.radius}
          points={ring.points}
          color={ring.color}
          lineWidth={0.65}
          transparent
          opacity={ring.opacity}
          depthWrite={false}
          raycast={() => null}
        />
      ))}
    </group>
  );
}

function BackdropFrameReady({ onReady }: { onReady: () => void }) {
  const renderedFrames = useRef(0);
  const reportedReady = useRef(false);

  useFrame(() => {
    if (reportedReady.current) return;
    renderedFrames.current += 1;
    if (renderedFrames.current < 2) return;
    reportedReady.current = true;
    onReady();
  });

  return null;
}

function StartupFrameBudget({ framesPerSecond }: { framesPerSecond: number }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    let timeout: number | null = null;
    let stopped = false;
    const intervalMs = 1000 / framesPerSecond;

    const schedule = () => {
      if (stopped || document.hidden || timeout !== null) return;
      timeout = window.setTimeout(() => {
        timeout = null;
        invalidate();
        schedule();
      }, intervalMs);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (timeout !== null) window.clearTimeout(timeout);
        timeout = null;
        return;
      }
      invalidate();
      schedule();
    };

    invalidate();
    schedule();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (timeout !== null) window.clearTimeout(timeout);
    };
  }, [framesPerSecond, invalidate]);

  return null;
}

function ProbeBackdrop({
  onReady,
  constrained,
}: {
  onReady: () => void;
  constrained: boolean;
}) {
  return (
    <>
      <color attach="background" args={[new Color("#03070d")]} />
      <LiveStarBackdrop />
      <group position={[6.8, 3.8, 9.4]}>
        <ProbeStars count={constrained ? 860 : 1420} seed={41} size={2.5} opacity={0.78} />
        <ProbeStars count={constrained ? 112 : 180} seed={913} size={4.8} opacity={0.94} />
      </group>
      <OrbitalGuides />
      <BackdropFrameReady onReady={onReady} />
    </>
  );
}

function ProbePlateImage({
  className = "",
  onLoad,
  onError,
  priority = false,
}: {
  className?: string;
  onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void;
  onError?: () => void;
  priority?: boolean;
}) {
  return (
    <Image
      className={`startup-probe-plate-image ${className}`}
      src={PARKER_PLATE_PATH}
      alt=""
      fill
      sizes="(max-aspect-ratio: 4/3) 84vw, 68vw"
      priority={priority}
      unoptimized
      draggable={false}
      onLoad={onLoad}
      onError={onError}
    />
  );
}

function ParkerProbePlate({
  onReady,
}: {
  onReady: () => void;
}) {
  const reportedReady = useRef(false);

  const reportReady = useCallback(() => {
    if (reportedReady.current) return;
    reportedReady.current = true;
    onReady();
  }, [onReady]);

  const handleBaseLoad = useCallback(
    (event: SyntheticEvent<HTMLImageElement>) => {
      const image = event.currentTarget;
      void image
        .decode()
        .catch(() => undefined)
        .then(reportReady);
    },
    [reportReady],
  );

  return (
    <div className="startup-probe-plate">
      <div className="startup-probe-plate-hover" data-wake-reactive="artwork">
        <div className="startup-probe-plate-drift">
          <span className="startup-probe-propulsion" aria-hidden="true">
            <i className="startup-probe-plume-core" />
            <i className="startup-probe-plume-sheath" />
            <i className="startup-probe-plume-shock shock-a" />
            <i className="startup-probe-plume-shock shock-b" />
            <b className="startup-probe-exhaust-particles">
              {Array.from({ length: 7 }, (_, index) => (
                <i key={index} style={{ "--particle-index": index } as React.CSSProperties} />
              ))}
            </b>
          </span>
          <ProbePlateImage
            className="startup-probe-plate-image--base"
            onLoad={handleBaseLoad}
            onError={reportReady}
            priority
          />

          <span className="startup-probe-relight" />

          <span className="startup-probe-attitude-jet startup-probe-attitude-jet--port" />
          <span className="startup-probe-attitude-jet startup-probe-attitude-jet--starboard" />
        </div>
      </div>
    </div>
  );
}

export function StartupProbeVisual({ onReady }: { onReady: () => void }) {
  const readiness = useRef({ plate: false, backdrop: false, reported: false });
  const performanceBudget = useMemo(() => getVisualPerformanceBudget(), []);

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

  const handlePlateReady = useCallback(() => {
    reportReadyPart("plate");
  }, [reportReadyPart]);

  const handleBackdropReady = useCallback(() => {
    reportReadyPart("backdrop");
  }, [reportReadyPart]);

  return (
    <div
      className="startup-probe-render"
      aria-hidden="true"
    >
      <Canvas
        frameloop="demand"
        dpr={[1, performanceBudget.startupDpr]}
        camera={{ position: [6.8, 3.8, 9.4], fov: 32, near: 0.05, far: 80 }}
        gl={{
          antialias: true,
          alpha: false,
          stencil: false,
          powerPreference: "high-performance",
        }}
      >
        <StartupFrameBudget framesPerSecond={performanceBudget.startupFps} />
        <ProbeBackdrop
          onReady={handleBackdropReady}
          constrained={performanceBudget.constrained}
        />
      </Canvas>
      <ParkerProbePlate onReady={handlePlateReady} />
    </div>
  );
}
