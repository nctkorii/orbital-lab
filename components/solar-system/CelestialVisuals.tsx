"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AdditiveBlending,
  BackSide,
  Color,
  DoubleSide,
  MathUtils,
  SRGBColorSpace,
} from "three";
import type { Texture } from "three";

const atmosphereVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDirection;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDirection = normalize(-viewPosition.xyz);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const atmosphereFragmentShader = /* glsl */ `
  uniform vec3 glowColor;
  uniform float strength;
  varying vec3 vNormal;
  varying vec3 vViewDirection;

  void main() {
    float rim = pow(1.0 - max(dot(vNormal, vViewDirection), 0.0), 2.35);
    gl_FragColor = vec4(glowColor, rim * strength);
  }
`;

export function preparePlanetTexture(texture: Texture) {
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}

export function AtmosphereShell({
  radius,
  color,
  strength = 0.48,
  scale = 1.055,
}: {
  radius: number;
  color: string;
  strength?: number;
  scale?: number;
}) {
  const uniforms = useMemo(
    () => ({
      glowColor: { value: new Color(color) },
      strength: { value: strength },
    }),
    [color, strength],
  );

  return (
    <mesh scale={scale} renderOrder={4} raycast={() => null}>
      <sphereGeometry args={[radius, 32, 24]} />
      <shaderMaterial
        vertexShader={atmosphereVertexShader}
        fragmentShader={atmosphereFragmentShader}
        uniforms={uniforms}
        transparent
        blending={AdditiveBlending}
        depthWrite={false}
        side={BackSide}
        toneMapped={false}
      />
    </mesh>
  );
}

const ringVertexShader = /* glsl */ `
  varying float vRadius;

  void main() {
    vRadius = length(position.xy);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ringFragmentShader = /* glsl */ `
  uniform float innerRadius;
  uniform float outerRadius;
  uniform float opacity;
  uniform vec3 iceColor;
  uniform float bandSeed;
  varying float vRadius;

  float band(float center, float width) {
    return 1.0 - smoothstep(width, width * 1.65, abs(vRadius - center));
  }

  void main() {
    float r = clamp((vRadius - innerRadius) / (outerRadius - innerRadius), 0.0, 1.0);
    float microBands = sin(r * 690.0 + bandSeed) * 0.08 + sin(r * 171.0) * 0.055;
    float density = 0.23 + microBands;

    if (bandSeed < 1.0) {
      // Saturn: translucent C ring, bright B ring, Cassini Division and A ring.
      density += smoothstep(0.10, 0.22, r) * (1.0 - smoothstep(0.52, 0.60, r)) * 0.56;
      density += smoothstep(0.66, 0.70, r) * (1.0 - smoothstep(0.91, 0.97, r)) * 0.39;
      density *= 1.0 - band(mix(innerRadius, outerRadius, 0.625), (outerRadius - innerRadius) * 0.028) * 0.94;
      density *= 1.0 - band(mix(innerRadius, outerRadius, 0.855), (outerRadius - innerRadius) * 0.006) * 0.70;
      density += band(mix(innerRadius, outerRadius, 0.992), (outerRadius - innerRadius) * 0.004) * 0.12;
    } else {
      // Uranus: narrow, charcoal rings with a brighter epsilon ring.
      density = band(mix(innerRadius, outerRadius, 0.18), (outerRadius - innerRadius) * 0.016) * 0.22;
      density += band(mix(innerRadius, outerRadius, 0.42), (outerRadius - innerRadius) * 0.012) * 0.18;
      density += band(mix(innerRadius, outerRadius, 0.86), (outerRadius - innerRadius) * 0.025) * 0.48;
    }

    float edgeFade = smoothstep(0.0, 0.015, r) * (1.0 - smoothstep(0.985, 1.0, r));
    float alpha = clamp(density * opacity * edgeFade, 0.0, 0.82);
    if (alpha < 0.012) discard;

    vec3 color = iceColor * (0.78 + density * 0.34);
    gl_FragColor = vec4(color, alpha);
  }
`;

export function PlanetaryRings({
  radius,
  kind,
}: {
  radius: number;
  kind: "saturn" | "uranus";
}) {
  const saturn = kind === "saturn";
  const innerRadius = radius * (saturn ? 1.24 : 1.64);
  const outerRadius = radius * (saturn ? 2.42 : 2.0);
  const uniforms = useMemo(
    () => ({
      innerRadius: { value: innerRadius },
      outerRadius: { value: outerRadius },
      opacity: { value: saturn ? 0.92 : 0.72 },
      iceColor: { value: new Color(saturn ? "#d6c59e" : "#6e777b") },
      bandSeed: { value: saturn ? 0 : 3.1 },
    }),
    [innerRadius, outerRadius, saturn],
  );

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3} raycast={() => null}>
      <ringGeometry args={[innerRadius, outerRadius, 128, 1]} />
      <shaderMaterial
        vertexShader={ringVertexShader}
        fragmentShader={ringFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={DoubleSide}
      />
    </mesh>
  );
}

const pointVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aOpacity;
  varying vec3 vColor;
  varying float vOpacity;

  void main() {
    vColor = color;
    vOpacity = aOpacity;

    // Catalog stars are effectively at infinity at Solar System scale. Centering
    // this deep point volume on the camera preserves their Gaia sky directions
    // without creating the parallax of a nearby spherical room.
    vec4 viewPosition = viewMatrix * vec4(cameraPosition + position, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = aSize;
  }
`;

const pointFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vOpacity;

  void main() {
    float radius = length(gl_PointCoord - vec2(0.5)) * 2.0;
    float halo = 1.0 - smoothstep(0.18, 1.0, radius);
    float core = 1.0 - smoothstep(0.0, 0.24, radius);
    float alpha = (core * 0.78 + halo * 0.42) * vOpacity;
    if (alpha < 0.012) discard;
    gl_FragColor = vec4(vColor * (0.86 + core * 0.58), alpha);
  }
`;

type StarBuffers = {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  opacities: Float32Array;
};

function equatorialToEcliptic(raDeg: number, decDeg: number) {
  const ra = MathUtils.degToRad(raDeg);
  const dec = MathUtils.degToRad(decDeg);
  const obliquity = MathUtils.degToRad(23.43928);
  const x = Math.cos(dec) * Math.cos(ra);
  const y = Math.cos(dec) * Math.sin(ra);
  const z = Math.sin(dec);

  return [
    x,
    y * Math.cos(obliquity) + z * Math.sin(obliquity),
    -y * Math.sin(obliquity) + z * Math.cos(obliquity),
  ] as const;
}

function stellarColor(bpRp: number) {
  const blue = new Color("#9fbfff");
  const white = new Color("#f3f7ff");
  const warm = new Color("#ffd6a1");
  const orange = new Color("#ffad72");

  if (!Number.isFinite(bpRp)) return white;
  if (bpRp < 0.45) return blue.lerp(white, MathUtils.clamp((bpRp + 0.25) / 0.7, 0, 1));
  if (bpRp < 1.35) return white.lerp(warm, (bpRp - 0.45) / 0.9);
  return warm.lerp(orange, MathUtils.clamp((bpRp - 1.35) / 1.4, 0, 1));
}

function deterministicUnitValue(sourceId: string) {
  let hash = 2166136261;
  for (let index = 0; index < sourceId.length; index += 1) {
    hash ^= sourceId.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

function parseGaiaCatalog(csv: string): StarBuffers {
  // One GPU draw call is sufficient for this browser-sized Gaia subset. The
  // catalog's angular positions supply the visible sky structure while depth
  // variation prevents the individual points from forming a geometric shell.
  const rows = csv.trim().split(/\r?\n/).slice(1, 16001);
  const positions = new Float32Array(rows.length * 3);
  const colors = new Float32Array(rows.length * 3);
  const sizes = new Float32Array(rows.length);
  const opacities = new Float32Array(rows.length);

  rows.forEach((row, index) => {
    const [sourceId, rawRa, rawDec, rawParallax, rawMagnitude, rawBpRp] = row.split(",");
    const [x, y, z] = equatorialToEcliptic(Number(rawRa), Number(rawDec));
    const parallax = rawParallax ? Number(rawParallax) : Number.NaN;
    const parsec = parallax > 0 ? 1000 / parallax : Number.NaN;
    const normalizedDepth = Number.isFinite(parsec)
      ? MathUtils.clamp(Math.log10(parsec + 1) / 4, 0.05, 1)
      : 0.72;
    const radius =
      900 + normalizedDepth * 1120 + deterministicUnitValue(sourceId) * 420;
    const base = index * 3;
    positions[base] = x * radius;
    positions[base + 1] = z * radius;
    positions[base + 2] = -y * radius;

    const color = stellarColor(rawBpRp ? Number(rawBpRp) : Number.NaN);
    colors[base] = color.r;
    colors[base + 1] = color.g;
    colors[base + 2] = color.b;
    const magnitude = Number(rawMagnitude);
    sizes[index] = MathUtils.clamp(6.2 - magnitude * 0.43, 1.25, 5.4);
    opacities[index] = MathUtils.clamp(1.12 - (magnitude - 1.5) * 0.068, 0.42, 1);
  });

  return { positions, colors, sizes, opacities };
}

function SurveyPoints({ buffers }: { buffers: StarBuffers }) {
  return (
    <points frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[buffers.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[buffers.colors, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[buffers.sizes, 1]} />
        <bufferAttribute attach="attributes-aOpacity" args={[buffers.opacities, 1]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={pointVertexShader}
        fragmentShader={pointFragmentShader}
        vertexColors
        transparent
        blending={AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}

export function GaiaStarField() {
  const [buffers, setBuffers] = useState<StarBuffers | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/data/gaia-dr3-bright-stars.csv")
      .then((response) => {
        if (!response.ok) throw new Error(`Gaia catalog request failed: ${response.status}`);
        return response.text();
      })
      .then((csv) => {
        if (active) setBuffers(parseGaiaCatalog(csv));
      })
      .catch(() => {
        // The simulation remains usable if a static asset host omits the catalog.
      });

    return () => {
      active = false;
    };
  }, []);

  return buffers ? <SurveyPoints buffers={buffers} /> : null;
}
