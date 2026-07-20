"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Center, Line, useGLTF } from "@react-three/drei";
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  Texture,
  Vector3,
  type Group,
} from "three";

const PARKER_MODEL_PATH =
  "/models/parker-solar-probe/parker-solar-probe.glb";

const THRUSTER_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const THRUSTER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  float hash(float value) {
    return fract(sin(value * 137.31) * 43758.5453);
  }

  void main() {
    float along = vUv.y;
    float center = abs(vUv.x - 0.5) * 2.0;
    float envelope = mix(0.12, 0.9, along);
    float edge = 1.0 - smoothstep(envelope * 0.54, envelope, center);
    float longitudinal = smoothstep(0.0, 0.1, along) * (1.0 - smoothstep(0.72, 1.0, along));
    float flutter = 0.82 + 0.18 * sin(along * 31.0 - uTime * 24.0 + hash(floor(along * 16.0)) * 6.28);
    float core = pow(max(0.0, 1.0 - center), 4.0);
    vec3 color = mix(vec3(0.02, 0.48, 1.0), vec3(0.88, 0.98, 1.0), core);
    float alpha = edge * longitudinal * flutter * (0.22 + core * 0.54);
    gl_FragColor = vec4(color, alpha);
  }
`;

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
    float temperatureA;
    float temperatureB;
    float small = starLayer(vUv, vec2(196.0, 111.0), 0.972, temperatureA);
    float bright = starLayer(vUv + vec2(0.137, 0.091), vec2(91.0, 52.0), 0.988, temperatureB);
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

type PointerTarget = {
  x: number;
  y: number;
  active: boolean;
};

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

function ProbeThrusters({ reducedMotion }: { reducedMotion: boolean }) {
  const flame = useRef<Group>(null);
  const outerMaterial = useRef<MeshBasicMaterial>(null);
  const coreMaterial = useRef<MeshBasicMaterial>(null);
  const plumeMaterial = useRef<ShaderMaterial>(null);
  const plumeUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame(({ clock }) => {
    if (!flame.current || reducedMotion) return;
    const time = clock.getElapsedTime();
    const pulse = 0.9 + Math.sin(time * 21) * 0.09 + Math.sin(time * 37) * 0.035;
    flame.current.scale.y = pulse;
    flame.current.scale.x = 0.96 + Math.sin(time * 29) * 0.04;
    if (outerMaterial.current) {
      outerMaterial.current.opacity = 0.16 + Math.sin(time * 17) * 0.035;
    }
    if (coreMaterial.current) {
      coreMaterial.current.opacity = 0.62 + Math.sin(time * 23) * 0.07;
    }
    if (plumeMaterial.current) {
      plumeMaterial.current.uniforms.uTime.value = time;
    }
  });

  return (
    <group
      ref={flame}
      position={[-1.34, -0.5, 0.54]}
      rotation={[0.12, 0.08, 1.34]}
      scale={[1, 1, 1]}
    >
      <mesh position={[-0.03, 0.61, 0.06]} renderOrder={3}>
        <planeGeometry args={[0.55, 1.72, 1, 1]} />
        <shaderMaterial
          ref={plumeMaterial}
          uniforms={plumeUniforms}
          vertexShader={THRUSTER_VERTEX_SHADER}
          fragmentShader={THRUSTER_FRAGMENT_SHADER}
          transparent
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
      <group position={[-0.16, 0, 0]}>
        <mesh position={[0, 0.72, 0]}>
          <coneGeometry args={[0.2, 1.62, 48, 1, true]} />
          <meshBasicMaterial
            ref={outerMaterial}
            color="#12bdf4"
            transparent
            opacity={0.16}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.55, 0]} scale={0.78}>
          <coneGeometry args={[0.16, 1.28, 42, 1, true]} />
          <meshBasicMaterial
            color="#42dcff"
            transparent
            opacity={0.28}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <coneGeometry args={[0.075, 0.96, 36, 1, true]} />
          <meshBasicMaterial
            ref={coreMaterial}
            color="#e7fbff"
            transparent
            opacity={0.62}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
      </group>
      <group position={[0.18, -0.04, -0.16]} scale={0.72}>
        <mesh position={[0, 0.68, 0]}>
          <coneGeometry args={[0.18, 1.42, 42, 1, true]} />
          <meshBasicMaterial
            color="#1599ff"
            transparent
            opacity={0.14}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <coneGeometry args={[0.07, 0.9, 32, 1, true]} />
          <meshBasicMaterial
            color="#f3fdff"
            transparent
            opacity={0.5}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
      </group>
      <pointLight color="#49dcff" intensity={6.4} distance={4.8} decay={2} />
    </group>
  );
}

function ParkerSolarProbe({
  onReady,
  pointer,
}: {
  onReady: () => void;
  pointer: MutableRefObject<PointerTarget>;
}) {
  const ref = useRef<Group>(null);
  const reportedReady = useRef(false);
  const reducedMotion = useReducedMotion();
  const { scene } = useGLTF(PARKER_MODEL_PATH, true, true);
  const maxAnisotropy = useThree((state) =>
    Math.min(8, state.gl.capabilities.getMaxAnisotropy()),
  );
  const model = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    const tuneTexture = (texture: Texture | null | undefined) => {
      if (!texture) return;
      texture.anisotropy = maxAnisotropy;
      texture.needsUpdate = true;
    };

    model.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.castShadow = false;
      object.receiveShadow = false;
      object.frustumCulled = true;

      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      materials.forEach((material) => {
        if (!(material instanceof MeshStandardMaterial)) return;
        tuneTexture(material.map);
        tuneTexture(material.normalMap);
        material.envMapIntensity = 0.7;
      });
    });
  }, [maxAnisotropy, model]);

  useFrame(({ clock }) => {
    if (!reportedReady.current) {
      reportedReady.current = true;
      onReady();
    }
    if (!ref.current || reducedMotion) return;
    const time = clock.getElapsedTime();
    const glitchPhase = time % 7.4;
    const glitch = glitchPhase > 6.88 && glitchPhase < 7.08;
    const pointerX = pointer.current.active ? pointer.current.x : 0;
    const pointerY = pointer.current.active ? pointer.current.y : 0;
    const stutterX = glitch ? Math.sin(time * 148) * 0.055 : 0;
    const stutterY = glitch ? Math.sin(time * 193) * 0.032 : 0;

    ref.current.rotation.x = MathUtils.lerp(
      ref.current.rotation.x,
      pointerY * 0.13,
      0.055,
    );
    ref.current.rotation.y = MathUtils.lerp(
      ref.current.rotation.y,
      -0.28 + pointerX * 0.18 + Math.sin(time * 0.17) * 0.025,
      0.055,
    );
    ref.current.rotation.z = MathUtils.lerp(
      ref.current.rotation.z,
      -0.04 - pointerX * 0.045 + Math.sin(time * 0.23) * 0.01,
      0.055,
    );
    ref.current.position.x = MathUtils.lerp(
      ref.current.position.x,
      2.88 + pointerX * 0.18 + stutterX,
      glitch ? 0.42 : 0.075,
    );
    ref.current.position.y = MathUtils.lerp(
      ref.current.position.y,
      -0.24 - pointerY * 0.12 + Math.sin(time * 0.32) * 0.022 + stutterY,
      glitch ? 0.42 : 0.075,
    );
  });

  return (
    <group ref={ref} position={[2.88, -0.24, 0]} rotation={[0, -0.28, -0.12]}>
      <group rotation={[-0.72, 2.38, -0.2]} scale={0.9}>
        <Center>
          <primitive object={model} />
        </Center>
      </group>
      <ProbeThrusters reducedMotion={reducedMotion} />
    </group>
  );
}

function ProbeLoadingGeometry() {
  const ref = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.getElapsedTime() * 0.34;
  });

  return (
    <group ref={ref}>
      <mesh>
        <icosahedronGeometry args={[0.72, 1]} />
        <meshBasicMaterial
          color="#76dff3"
          transparent
          opacity={0.08}
          wireframe
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.12, 1.14, 80]} />
        <meshBasicMaterial
          color="#76dff3"
          transparent
          opacity={0.24}
          side={DoubleSide}
        />
      </mesh>
    </group>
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

function ProbeScene({
  onReady,
  pointer,
}: {
  onReady: () => void;
  pointer: MutableRefObject<PointerTarget>;
}) {
  return (
    <>
      <color attach="background" args={[new Color("#03070d")]} />
      <hemisphereLight args={["#dff6ff", "#071019", 0.72]} />
      <ambientLight color="#8caebd" intensity={0.48} />
      <directionalLight position={[6, 8, 8]} color="#f4fbff" intensity={1.65} />
      <directionalLight position={[-5, 1, 4]} color="#2c8ed1" intensity={1.3} />
      <pointLight position={[1, -4, 5]} color="#66e2ff" intensity={10} distance={14} />
      <LiveStarBackdrop />
      <group position={[6.8, 3.8, 9.4]}>
        <ProbeStars count={1420} seed={41} size={2.5} opacity={0.78} />
        <ProbeStars count={180} seed={913} size={4.8} opacity={0.94} />
      </group>
      <OrbitalGuides />
      <Suspense fallback={<ProbeLoadingGeometry />}>
        <ParkerSolarProbe onReady={onReady} pointer={pointer} />
      </Suspense>
    </>
  );
}

export function StartupProbeVisual({ onReady }: { onReady: () => void }) {
  const pointer = useRef<PointerTarget>({ x: 0, y: 0, active: false });

  return (
    <div
      className="startup-probe-render"
      aria-hidden="true"
      onPointerMove={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        pointer.current.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
        pointer.current.y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
        pointer.current.active = true;
      }}
      onPointerLeave={() => {
        pointer.current.active = false;
      }}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [6.8, 3.8, 9.4], fov: 32, near: 0.05, far: 80 }}
        gl={{
          antialias: true,
          alpha: false,
          stencil: false,
          powerPreference: "high-performance",
        }}
      >
        <ProbeScene onReady={onReady} pointer={pointer} />
      </Canvas>
    </div>
  );
}

useGLTF.preload(PARKER_MODEL_PATH, true, true);
