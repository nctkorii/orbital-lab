"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BackSide,
  Color,
  DataTexture,
  DoubleSide,
  LinearMipmapLinearFilter,
  MathUtils,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  UnsignedByteType,
} from "three";
import type { ShaderMaterial, Texture } from "three";

const atmosphereVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldNormal;
  varying vec3 vViewDirection;
  varying vec3 vLightDirection;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDirection = normalize(-viewPosition.xyz);
    vLightDirection = normalize(-worldPosition.xyz);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const atmosphereFragmentShader = /* glsl */ `
  uniform vec3 glowColor;
  uniform float strength;
  varying vec3 vNormal;
  varying vec3 vWorldNormal;
  varying vec3 vViewDirection;
  varying vec3 vLightDirection;

  void main() {
    float rim = pow(1.0 - max(dot(vNormal, vViewDirection), 0.0), 2.35);
    float sunlight = smoothstep(-0.18, 0.52, dot(vWorldNormal, vLightDirection));
    float alpha = rim * strength * mix(0.16, 1.0, sunlight);
    gl_FragColor = vec4(glowColor * mix(0.48, 1.0, sunlight), alpha);
  }
`;

export function preparePlanetTexture(texture: Texture) {
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function seededUnit(seed: number) {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = MathUtils.clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function smoothNoise3d(
  x: number,
  y: number,
  z: number,
  seed: number,
  cache: Map<string, number>,
) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const z0 = Math.floor(z);
  const tx = smoothstep(0, 1, x - x0);
  const ty = smoothstep(0, 1, y - y0);
  const tz = smoothstep(0, 1, z - z0);

  const sample = (dx: number, dy: number, dz: number) => {
    const ix = x0 + dx;
    const iy = y0 + dy;
    const iz = z0 + dz;
    const key = `${ix}:${iy}:${iz}`;
    const cached = cache.get(key);
    if (cached !== undefined) return cached;
    const value = seededUnit(seed + ix * 157.1 + iy * 311.7 + iz * 911.3);
    cache.set(key, value);
    return value;
  };

  const x00 = MathUtils.lerp(sample(0, 0, 0), sample(1, 0, 0), tx);
  const x10 = MathUtils.lerp(sample(0, 1, 0), sample(1, 1, 0), tx);
  const x01 = MathUtils.lerp(sample(0, 0, 1), sample(1, 0, 1), tx);
  const x11 = MathUtils.lerp(sample(0, 1, 1), sample(1, 1, 1), tx);
  const y0Mix = MathUtils.lerp(x00, x10, ty);
  const y1Mix = MathUtils.lerp(x01, x11, ty);
  return MathUtils.lerp(y0Mix, y1Mix, tz);
}

function fractalNoise3d(
  x: number,
  y: number,
  z: number,
  seed: number,
  caches: Array<Map<string, number>>,
) {
  let amplitude = 0.58;
  let frequency = 1.7;
  let value = 0;
  let weight = 0;

  for (let octave = 0; octave < caches.length; octave += 1) {
    value +=
      smoothNoise3d(
        x * frequency,
        y * frequency,
        z * frequency,
        seed + octave * 103.7,
        caches[octave],
      ) * amplitude;
    weight += amplitude;
    amplitude *= 0.48;
    frequency *= 2.15;
  }

  return value / weight;
}

export function createSmallBodyTexture(
  palette: [string, string, string, string],
  seed: number,
  feature?: "haumea-dark-red-region",
) {
  const width = 512;
  const height = 256;
  const data = new Uint8Array(width * height * 4);
  const colors = palette.map((value) => new Color(value));
  const redRegionColor = new Color("#70443f");
  const sampledColor = new Color();
  const redRegionCenter = { x: -0.64, y: 0.18, z: 0.75 };
  const noiseCaches = [
    new Map<string, number>(),
    new Map<string, number>(),
    new Map<string, number>(),
  ];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      // Sample continuous noise in 3D unit-sphere space. The first and last
      // longitude columns therefore meet exactly, and every longitude
      // converges to one value at each pole. This avoids rectangular patches,
      // UV seams, and the polar pinwheel produced by the previous 2D blocks.
      const u = x / (width - 1);
      const v = y / (height - 1);
      const longitude = u * Math.PI * 2;
      const latitude = (0.5 - v) * Math.PI;
      const cosLatitude = Math.cos(latitude);
      const sphereX = cosLatitude * Math.cos(longitude);
      const sphereY = Math.sin(latitude);
      const sphereZ = cosLatitude * Math.sin(longitude);
      const surfaceNoise = fractalNoise3d(
        sphereX,
        sphereY,
        sphereZ,
        seed,
        noiseCaches,
      );
      const broadVariation =
        Math.sin(
          (sphereX * 1.7 + sphereY * 2.3 - sphereZ * 1.2) * Math.PI +
            seed * 0.013,
        ) * 0.035;
      const normalized = MathUtils.clamp(
        0.19 + surfaceNoise * 0.62 + broadVariation,
        0.08,
        0.92,
      );
      const scaled = normalized * (colors.length - 1);
      const lowerIndex = Math.floor(scaled);
      const mixAmount = scaled - lowerIndex;
      const color = sampledColor
        .copy(colors[lowerIndex])
        .lerp(colors[Math.min(lowerIndex + 1, colors.length - 1)], mixAmount);

      if (feature === "haumea-dark-red-region") {
        const angularDistance = Math.acos(
          MathUtils.clamp(
            sphereX * redRegionCenter.x +
              sphereY * redRegionCenter.y +
              sphereZ * redRegionCenter.z,
            -1,
            1,
          ),
        );
        const spot = 1 - smoothstep(0.22, 0.48, angularDistance);
        color.lerp(redRegionColor, spot * 0.68);
      }

      // THREE.Color stores values in the linear working space. DataTexture is
      // tagged sRGB, so encode the bytes back to sRGB before upload; otherwise
      // the renderer decodes them a second time and the surface becomes dark.
      color.convertLinearToSRGB();
      const index = (y * width + x) * 4;
      data[index] = Math.round(color.r * 255);
      data[index + 1] = Math.round(color.g * 255);
      data[index + 2] = Math.round(color.b * 255);
      data[index + 3] = 255;
    }
  }

  const texture = new DataTexture(
    data,
    width,
    height,
    RGBAFormat,
    UnsignedByteType,
  );
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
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

function parseGaiaCatalog(csv: string, maxStars: number): StarBuffers {
  // One GPU draw call is sufficient for this browser-sized Gaia subset. The
  // catalog's angular positions supply the visible sky structure while depth
  // variation prevents the individual points from forming a geometric shell.
  const rows = csv.trim().split(/\r?\n/).slice(1, maxStars + 1);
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

export function GaiaStarField({
  onReady,
  maxStars = 16_000,
}: {
  onReady?: () => void;
  maxStars?: number;
}) {
  const [buffers, setBuffers] = useState<StarBuffers | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/data/gaia-dr3-bright-stars.csv")
      .then((response) => {
        if (!response.ok) throw new Error(`Gaia catalog request failed: ${response.status}`);
        return response.text();
      })
      .then((csv) => {
        if (active) {
          setBuffers(parseGaiaCatalog(csv, maxStars));
          onReady?.();
        }
      })
      .catch(() => {
        // The simulation remains usable if a static asset host omits the catalog.
        if (active) onReady?.();
      });

    return () => {
      active = false;
    };
  }, [maxStars, onReady]);

  return buffers ? <SurveyPoints buffers={buffers} /> : null;
}

const beltVertexShader = /* glsl */ `
  attribute vec4 aOrbitA;
  attribute vec4 aOrbitB;
  uniform float uDaysSinceJ2000;
  uniform float uOrbitSpacing;
  uniform float uHighlight;
  varying float vShade;
  varying float vHighlight;

  void main() {
    float a = aOrbitA.x;
    float e = aOrbitA.y;
    float inclination = aOrbitA.z;
    float node = aOrbitA.w;
    float argumentPerihelion = aOrbitB.x;
    float meanAnomaly = aOrbitB.y + 0.01720209895 * uDaysSinceJ2000 / pow(a, 1.5);
    float eccentricAnomaly = meanAnomaly + e * sin(meanAnomaly) * (1.0 + e * cos(meanAnomaly));
    float xPrime = a * (cos(eccentricAnomaly) - e);
    float yPrime = a * sqrt(1.0 - e * e) * sin(eccentricAnomaly);
    float cosW = cos(argumentPerihelion);
    float sinW = sin(argumentPerihelion);
    float cosO = cos(node);
    float sinO = sin(node);
    float cosI = cos(inclination);
    float sinI = sin(inclination);
    float x = (cosW * cosO - sinW * sinO * cosI) * xPrime + (-sinW * cosO - cosW * sinO * cosI) * yPrime;
    float y = (cosW * sinO + sinW * cosO * cosI) * xPrime + (-sinW * sinO + cosW * cosO * cosI) * yPrime;
    float z = sinW * sinI * xPrime + cosW * sinI * yPrime;
    vec3 positionAU = vec3(x, z, -y);
    float distanceAU = length(positionAU);
    float renderedDistance = 5.0 + pow(distanceAU / 30.1, 0.58) * 68.0 * uOrbitSpacing;
    vec3 renderedPosition = positionAU * (renderedDistance / distanceAU);
    vec4 viewPosition = modelViewMatrix * vec4(renderedPosition, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    float distanceToCamera = max(length(viewPosition.xyz), 1.0);
    float proximityScale = clamp(74.0 / distanceToCamera, 0.92, 4.8);
    gl_PointSize = clamp(
      aOrbitB.z * proximityScale * (1.0 + uHighlight * 0.7),
      1.5,
      10.5
    );
    vShade = aOrbitB.w;
    vHighlight = uHighlight;
  }
`;

const beltFragmentShader = /* glsl */ `
  varying float vShade;
  varying float vHighlight;

  void main() {
    vec2 point = gl_PointCoord * 2.0 - 1.0;
    float angle = atan(point.y, point.x);
    float silhouette =
      0.78 +
      sin(angle * 3.0 + vShade * 19.7) * 0.105 +
      sin(angle * 5.0 - vShade * 31.3) * 0.065 +
      cos(angle * 7.0 + vShade * 11.9) * 0.035;
    float radius = length(point);
    if (radius > silhouette) discard;

    float normalizedRadius = clamp(radius / silhouette, 0.0, 1.0);
    float surfaceDepth = sqrt(max(1.0 - normalizedRadius * normalizedRadius, 0.0));
    vec3 normal = normalize(vec3(point / max(silhouette, 0.1), surfaceDepth));
    vec3 lightDirection = normalize(vec3(-0.48, 0.56, 1.0));
    float surfaceLight = 0.32 + max(dot(normal, lightDirection), 0.0) * 0.68;

    vec2 craterCenter = vec2(
      sin(vShade * 91.7),
      cos(vShade * 57.1)
    ) * 0.28;
    float craterDistance = length(point - craterCenter);
    float crater = 1.0 - smoothstep(0.08, 0.22, craterDistance);
    float craterRim = smoothstep(0.18, 0.23, craterDistance) *
      (1.0 - smoothstep(0.23, 0.30, craterDistance));
    surfaceLight = clamp(surfaceLight - crater * 0.18 + craterRim * 0.1, 0.2, 1.0);

    float edge = 1.0 - smoothstep(max(silhouette - 0.09, 0.0), silhouette, radius);
    float alpha = edge * (0.82 + vHighlight * 0.16);
    vec3 rock = mix(vec3(0.46, 0.43, 0.38), vec3(0.82, 0.76, 0.66), vShade);
    vec3 shadedRock = rock * surfaceLight;
    vec3 color = mix(shadedRock, vec3(0.40, 0.94, 0.92), vHighlight * 0.58);
    gl_FragColor = vec4(color, alpha);
  }
`;

function buildAsteroidBelt(count = 1400) {
  const orbitA = new Float32Array(count * 4);
  const orbitB = new Float32Array(count * 4);
  let accepted = 0;
  let attempt = 0;

  while (accepted < count) {
    const a = 2.08 + seededUnit(4100 + attempt * 11.31) * 1.32;
    const inKirkwoodGap =
      Math.abs(a - 2.5) < 0.018 ||
      Math.abs(a - 2.82) < 0.014 ||
      Math.abs(a - 2.96) < 0.012;
    attempt += 1;
    if (inKirkwoodGap) continue;

    const base = accepted * 4;
    orbitA[base] = a;
    orbitA[base + 1] = seededUnit(5500 + attempt * 17.13) * 0.22;
    orbitA[base + 2] = MathUtils.degToRad(
      Math.pow(seededUnit(6200 + attempt * 19.71), 2.2) * 28,
    );
    orbitA[base + 3] = seededUnit(7100 + attempt * 23.41) * Math.PI * 2;
    orbitB[base] = seededUnit(8100 + attempt * 29.17) * Math.PI * 2;
    orbitB[base + 1] = seededUnit(9100 + attempt * 31.73) * Math.PI * 2;
    orbitB[base + 2] = 1.3 + seededUnit(10100 + attempt * 37.7) * 1.65;
    orbitB[base + 3] = seededUnit(11100 + attempt * 41.9);
    accepted += 1;
  }

  return { orbitA, orbitB };
}

export function AsteroidBeltField({
  getSimulationDate,
  orbitSpacing,
  highlighted,
  count = 1_400,
  isPlaying,
}: {
  getSimulationDate: () => Date;
  orbitSpacing: number;
  highlighted: boolean;
  count?: number;
  isPlaying: boolean;
}) {
  const materialRef = useRef<ShaderMaterial>(null);
  const highlightStartedAt = useRef(0);
  const invalidate = useThree((state) => state.invalidate);
  const buffers = useMemo(() => buildAsteroidBelt(count), [count]);
  const [uniforms] = useState(() => ({
      uDaysSinceJ2000: {
        value:
          (getSimulationDate().getTime() - Date.UTC(2000, 0, 1, 12)) /
          86_400_000,
      },
      uOrbitSpacing: { value: orbitSpacing },
      uHighlight: { value: 0 },
    }));

  useEffect(() => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.uOrbitSpacing.value = orbitSpacing;
    invalidate();
  }, [invalidate, orbitSpacing]);

  useEffect(() => {
    if (!highlighted) return;
    highlightStartedAt.current = performance.now();
    invalidate();
  }, [highlighted, invalidate]);

  useFrame(() => {
    if (!materialRef.current) return;
    if (isPlaying) {
      materialRef.current.uniforms.uDaysSinceJ2000.value =
        (getSimulationDate().getTime() - Date.UTC(2000, 0, 1, 12)) / 86_400_000;
    }
    if (highlighted) {
      const pulse =
        0.5 -
        0.5 *
          Math.cos(
            ((performance.now() - highlightStartedAt.current) / 1050) *
              Math.PI *
              2,
          );
      materialRef.current.uniforms.uHighlight.value = 0.2 + pulse * 0.8;
      invalidate();
    } else {
      materialRef.current.uniforms.uHighlight.value = 0;
    }
  });

  return (
    <points frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[new Float32Array(count * 3), 3]} />
        <bufferAttribute attach="attributes-aOrbitA" args={[buffers.orbitA, 4]} />
        <bufferAttribute attach="attributes-aOrbitB" args={[buffers.orbitB, 4]} />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={beltVertexShader}
        fragmentShader={beltFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}
