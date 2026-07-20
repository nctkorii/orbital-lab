"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  GLSL3,
  NoToneMapping,
  ShaderMaterial,
  Vector2,
} from "three";

const vertexShader = /* glsl */ `
  in vec3 position;
  void main() {
    gl_Position = vec4(position, 1.0);
  }
`;

// This is a deliberately lightweight, qualitative optical model. It follows
// the visual anatomy documented by NASA (shadow, photon ring, lensed far-side
// disk, and Doppler-asymmetric color) without claiming to be a GR ray tracer.
const fragmentShader = /* glsl */ `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uProgress;
  out vec4 fragColor;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + 1.0), f.x),
      f.y
    );
  }

  vec3 stars(vec2 uv, float progress) {
    float tunnel = smoothstep(0.24, 0.94, progress);
    float radius = length(uv);
    float angle = atan(uv.y, uv.x);
    vec2 polar = vec2(angle * 36.0, log(radius + 0.08) * 42.0 - uTime * (1.0 + tunnel * 11.0));
    vec2 cell = floor(polar);
    vec2 local = fract(polar) - 0.5;
    float seed = hash21(cell);
    float star = smoothstep(0.055 + tunnel * 0.12, 0.0, abs(local.x));
    star *= smoothstep(0.12 + tunnel * 0.42, 0.0, abs(local.y));
    star *= step(0.91, seed) * smoothstep(0.04, 0.34, radius);
    vec3 tint = mix(vec3(0.32, 0.64, 0.88), vec3(1.0, 0.62, 0.3), hash21(cell + 8.7));
    return tint * star * (0.35 + 1.65 * seed);
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / uResolution.y;
    float progress = smoothstep(0.0, 1.0, uProgress);
    float cameraRoll = sin(progress * 3.14159) * 0.075;
    mat2 roll = mat2(cos(cameraRoll), -sin(cameraRoll), sin(cameraRoll), cos(cameraRoll));
    uv = roll * uv;

    vec3 color = vec3(0.0015, 0.003, 0.006);
    color += stars(uv, progress);

    float approach = mix(0.38, 1.38, pow(progress, 1.35));
    vec2 p = uv / approach;
    p.y += mix(0.03, -0.015, progress);
    float r = length(p);
    float theta = atan(p.y, p.x);

    // Gravitationally lensed disk. The upper and lower arcs represent the
    // far side of the disk bent into view around the central shadow.
    float diskY = p.y / 0.205;
    float diskR = length(vec2(p.x, diskY));
    float inner = smoothstep(0.19, 0.235, diskR);
    float outer = 1.0 - smoothstep(0.66, 0.82, diskR);
    float diskMask = inner * outer;
    float turbulence = noise(vec2(theta * 8.0 - uTime * 0.72, diskR * 34.0));
    turbulence = mix(turbulence, noise(vec2(theta * 17.0 + uTime * 0.33, diskR * 73.0)), 0.35);
    float bands = 0.58 + 0.42 * sin(diskR * 93.0 - theta * 3.0 + turbulence * 5.0);
    float approaching = smoothstep(-0.72, 0.68, p.x / max(diskR, 0.001));
    vec3 coolHot = vec3(0.78, 0.9, 1.0);
    vec3 redHot = vec3(1.0, 0.21, 0.035);
    vec3 diskColor = mix(redHot, coolHot, approaching);
    float beaming = mix(0.33, 1.95, approaching);
    color += diskColor * diskMask * beaming * (0.48 + bands * 0.92);

    float upperArc = exp(-pow((abs(p.y) - (0.17 + p.x * p.x * 0.42)) / 0.018, 2.0));
    upperArc *= smoothstep(0.12, 0.24, r) * (1.0 - smoothstep(0.45, 0.74, r));
    color += mix(redHot, coolHot, smoothstep(-0.45, 0.45, p.x)) * upperArc * 0.82;

    float shadowRadius = 0.175;
    float photonRing = exp(-pow((r - shadowRadius) / 0.0095, 2.0));
    float secondaryRing = exp(-pow((r - shadowRadius * 1.09) / 0.006, 2.0));
    color += vec3(1.0, 0.65, 0.31) * photonRing * 1.9;
    color += vec3(0.62, 0.82, 1.0) * secondaryRing * 0.42;

    float shadow = 1.0 - smoothstep(shadowRadius * 0.86, shadowRadius, r);
    color *= 1.0 - shadow;

    float lensHalo = exp(-pow((r - 0.24) / 0.19, 2.0));
    color += vec3(0.12, 0.16, 0.22) * lensHalo * 0.14;

    float vignette = smoothstep(1.1, 0.28, length(uv));
    color *= 0.52 + 0.48 * vignette;

    float exposure = 1.0 + progress * 0.75;
    color = 1.0 - exp(-color * exposure);
    float whiteout = smoothstep(0.79, 1.0, progress);
    color = mix(color, vec3(1.0), whiteout * whiteout);
    fragColor = vec4(color, 1.0);
  }
`;

function TransitPlane({
  durationMs,
  onComplete,
}: {
  durationMs: number;
  onComplete: () => void;
}) {
  const materialRef = useRef<ShaderMaterial>(null);
  const startedAt = useRef<number | null>(null);
  const completed = useRef(false);
  const { size } = useThree();
  const uniforms = useMemo(
    () => ({
      uResolution: { value: new Vector2(1, 1) },
      uTime: { value: 0 },
      uProgress: { value: 0 },
    }),
    [],
  );

  useEffect(() => {
    uniforms.uResolution.value.set(size.width, size.height);
  }, [size, uniforms]);

  useFrame(({ clock }) => {
    if (!materialRef.current) return;
    if (startedAt.current === null) startedAt.current = clock.elapsedTime;
    const elapsedSeconds = clock.elapsedTime - startedAt.current;
    const progress = Math.min(1, (elapsedSeconds * 1000) / durationMs);
    materialRef.current.uniforms.uTime.value = elapsedSeconds;
    materialRef.current.uniforms.uProgress.value = progress;

    if (progress >= 1 && !completed.current) {
      completed.current = true;
      onComplete();
    }
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        glslVersion={GLSL3}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}

export function BlackHoleTransit({
  durationMs,
  onComplete,
}: {
  durationMs: number;
  onComplete: () => void;
}) {
  return (
    <div className="startup-transit" aria-hidden="true">
      <Canvas
        dpr={[1, 1.2]}
        frameloop="always"
        gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = NoToneMapping;
        }}
      >
        <TransitPlane durationMs={durationMs} onComplete={onComplete} />
      </Canvas>
    </div>
  );
}
