"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  Vector3,
  type Group,
} from "three";

const SOLAR_CELLS = Array.from({ length: 12 }, (_, index) => index);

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

function SolarWing({ side }: { side: -1 | 1 }) {
  return (
    <group position={[side * 1.66, 0, 0]}>
      <mesh position={[side * -0.74, 0, 0]}>
        <boxGeometry args={[1.48, 0.07, 0.1]} />
        <meshStandardMaterial color="#8c9ba9" metalness={0.78} roughness={0.3} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[1.85, 1.02, 0.055]} />
        <meshStandardMaterial color="#0a2c56" metalness={0.36} roughness={0.42} />
      </mesh>
      {SOLAR_CELLS.map((cell) => {
        const column = cell % 4;
        const row = Math.floor(cell / 4);
        return (
          <mesh
            key={cell}
            position={[-0.68 + column * 0.455, 0.034, -0.34 + row * 0.34]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[0.4, 0.29]} />
            <meshBasicMaterial
              color={cell % 3 === 0 ? "#2c72ad" : "#194e82"}
              side={DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function SurveyorProbe() {
  const ref = useRef<Group>(null);
  const reducedMotion = useReducedMotion();

  useFrame(({ clock }) => {
    if (!ref.current || reducedMotion) return;
    const time = clock.getElapsedTime();
    ref.current.rotation.y = time * 0.12 - 0.34;
    ref.current.rotation.x = Math.sin(time * 0.34) * 0.055 - 0.12;
    ref.current.position.y = Math.sin(time * 0.58) * 0.08;
  });

  return (
    <group ref={ref} rotation={[-0.12, -0.34, 0.08]}>
      <SolarWing side={-1} />
      <SolarWing side={1} />

      <mesh>
        <cylinderGeometry args={[0.64, 0.72, 1.18, 12]} />
        <meshStandardMaterial color="#9a7550" metalness={0.7} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <dodecahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial color="#d3a45d" metalness={0.62} roughness={0.46} />
      </mesh>
      <mesh position={[0, 0.71, 0]}>
        <cylinderGeometry args={[0.48, 0.58, 0.16, 16]} />
        <meshStandardMaterial color="#d3dbe1" metalness={0.76} roughness={0.25} />
      </mesh>

      <group position={[0, 1.08, 0]} rotation={[0.14, 0, 0.08]}>
        <mesh scale={[1, 0.32, 1]} rotation={[Math.PI, 0, 0]}>
          <sphereGeometry args={[0.72, 36, 14, 0, Math.PI * 2, 0, Math.PI * 0.43]} />
          <meshStandardMaterial
            color="#e5edf1"
            metalness={0.42}
            roughness={0.26}
            side={DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.62, 8]} />
          <meshStandardMaterial color="#b8c7cf" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.58, 0]}>
          <sphereGeometry args={[0.085, 12, 8]} />
          <meshBasicMaterial color="#8eeaff" toneMapped={false} />
        </mesh>
      </group>

      <mesh position={[0, -0.79, 0]}>
        <cylinderGeometry args={[0.31, 0.5, 0.38, 12]} />
        <meshStandardMaterial color="#3b454e" metalness={0.74} roughness={0.34} />
      </mesh>
      <mesh position={[0, -1.03, 0]}>
        <cylinderGeometry args={[0.22, 0.34, 0.18, 12]} />
        <meshBasicMaterial color="#7ce9ff" transparent opacity={0.58} toneMapped={false} />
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

function ProbeScene() {
  return (
    <>
      <color attach="background" args={[new Color("#03070d")]} />
      <fog attach="fog" args={["#03070d", 14, 34]} />
      <ambientLight color="#7fa6bd" intensity={0.7} />
      <directionalLight position={[4, 6, 5]} color="#d9f3ff" intensity={3.4} />
      <pointLight position={[-4, -2, 3]} color="#2479c5" intensity={28} distance={12} />
      <ProbeStars />
      <OrbitalGuides />
      <SurveyorProbe />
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

export function StartupProbeVisual() {
  return (
    <div className="startup-probe-render" aria-hidden="true">
      <Canvas
        dpr={[1, 1.25]}
        camera={{ position: [5.4, 3.1, 7.8], fov: 34, near: 0.05, far: 80 }}
        gl={{
          antialias: true,
          alpha: false,
          stencil: false,
          powerPreference: "high-performance",
        }}
      >
        <ProbeScene />
      </Canvas>
    </div>
  );
}
