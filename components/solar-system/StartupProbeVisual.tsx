"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Center, Line, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  Texture,
  Vector3,
  type Group,
} from "three";

const PARKER_MODEL_PATH =
  "/models/parker-solar-probe/parker-solar-probe.glb";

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

function ProbeStars() {
  const positions = useMemo(() => {
    const points = new Float32Array(520 * 3);
    let seed = 41;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let index = 0; index < 520; index += 1) {
      const radius = 14 + random() * 22;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      points[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      points[index * 3 + 1] = radius * Math.cos(phi);
      points[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    return points;
  }, []);

  return (
    <points raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#b9dcff"
        size={0.032}
        sizeAttenuation
        transparent
        opacity={0.72}
        depthWrite={false}
      />
    </points>
  );
}

function ParkerSolarProbe({ onReady }: { onReady: () => void }) {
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
    ref.current.rotation.y = -0.28 + Math.sin(time * 0.17) * 0.045;
    ref.current.rotation.z = Math.sin(time * 0.23) * 0.012 - 0.04;
    ref.current.position.y = 0.24 + Math.sin(time * 0.32) * 0.028;
  });

  return (
    <group ref={ref} position={[0.35, 0.24, 0]} rotation={[0, -0.28, -0.04]}>
      <group rotation={[-0.72, 2.38, -0.12]} scale={0.78}>
        <Center>
          <primitive object={model} />
        </Center>
      </group>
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

function ProbeScene({ onReady }: { onReady: () => void }) {
  return (
    <>
      <color attach="background" args={[new Color("#03070d")]} />
      <fog attach="fog" args={["#03070d", 14, 34]} />
      <hemisphereLight args={["#dff6ff", "#071019", 0.72]} />
      <ambientLight color="#8caebd" intensity={0.48} />
      <directionalLight position={[6, 8, 8]} color="#f4fbff" intensity={1.65} />
      <directionalLight position={[-5, 1, 4]} color="#2c8ed1" intensity={1.3} />
      <pointLight position={[1, -4, 5]} color="#66e2ff" intensity={10} distance={14} />
      <ProbeStars />
      <OrbitalGuides />
      <Suspense fallback={<ProbeLoadingGeometry />}>
        <ParkerSolarProbe onReady={onReady} />
      </Suspense>
      <mesh position={[0, -1.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.38, 1.45, 64]} />
        <meshBasicMaterial
          color="#69dcff"
          transparent
          opacity={0.07}
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
    </>
  );
}

export function StartupProbeVisual({ onReady }: { onReady: () => void }) {
  return (
    <div className="startup-probe-render" aria-hidden="true">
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
        <ProbeScene onReady={onReady} />
      </Canvas>
    </div>
  );
}

useGLTF.preload(PARKER_MODEL_PATH, true, true);
