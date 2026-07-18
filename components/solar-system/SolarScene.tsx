"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, OrbitControls, Stars } from "@react-three/drei";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  MathUtils,
  Vector3,
} from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { planets } from "@/data/planets";
import {
  heliocentricPosition,
  orbitPath,
  renderPosition,
} from "@/lib/orbital-mechanics";
import { useSimulation } from "@/contexts/SimulationContext";
import type { Planet, Vector3Tuple } from "@/types/space";

function PlanetMesh({ planet }: { planet: Planet }) {
  const {
    date,
    orbitSpacing,
    selectedPlanetId,
    setSelectedPlanetId,
    showLabels,
    showOrbits,
  } = useSimulation();
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const selected = selectedPlanetId === planet.id;

  const position = useMemo(
    () => renderPosition(heliocentricPosition(planet.elements, date), orbitSpacing),
    [date, orbitSpacing, planet.elements],
  );
  const path = useMemo(
    () =>
      orbitPath(planet.elements, date).map((point) =>
        renderPosition(point, orbitSpacing),
      ),
    [date, orbitSpacing, planet.elements],
  );

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y +=
        delta * (planet.rotationPeriodHours < 0 ? -0.11 : 0.11);
      const scale = selected ? 1.12 : hovered ? 1.06 : 1;
      meshRef.current.scale.lerp(new Vector3(scale, scale, scale), 0.12);
    }
  });

  return (
    <>
      {showOrbits && (
        <Line
          points={path}
          color={selected ? planet.accentColor : "#53606d"}
          lineWidth={selected ? 1.25 : 0.55}
          transparent
          opacity={selected ? 0.72 : 0.34}
        />
      )}
      <group position={position}>
        {selected && (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry
              args={[planet.displayRadius * 1.55, planet.displayRadius * 1.72, 64]}
            />
            <meshBasicMaterial
              color={planet.accentColor}
              transparent
              opacity={0.78}
              side={DoubleSide}
            />
          </mesh>
        )}
        <mesh
          ref={meshRef}
          onClick={(event) => {
            event.stopPropagation();
            setSelectedPlanetId(planet.id);
          }}
          onPointerEnter={(event) => {
            event.stopPropagation();
            setHovered(true);
            document.body.style.cursor = "pointer";
          }}
          onPointerLeave={() => {
            setHovered(false);
            document.body.style.cursor = "default";
          }}
        >
          <sphereGeometry args={[planet.displayRadius, 40, 40]} />
          <meshStandardMaterial
            color={planet.color}
            emissive={new Color(planet.color).multiplyScalar(0.09)}
            emissiveIntensity={selected ? 1.5 : 0.7}
            roughness={planet.category === "terrestrial" ? 0.82 : 0.66}
            metalness={0.02}
          />
        </mesh>
        {planet.id === "earth" && (
          <mesh>
            <sphereGeometry args={[planet.displayRadius * 1.035, 32, 32]} />
            <meshBasicMaterial
              color="#72d4ff"
              transparent
              opacity={0.12}
              blending={AdditiveBlending}
            />
          </mesh>
        )}
        {planet.id === "saturn" && (
          <mesh rotation={[-Math.PI / 2.18, 0, 0]}>
            <ringGeometry
              args={[planet.displayRadius * 1.32, planet.displayRadius * 2.05, 96]}
            />
            <meshStandardMaterial
              color="#bba677"
              transparent
              opacity={0.62}
              side={DoubleSide}
              roughness={0.8}
            />
          </mesh>
        )}
        {showLabels && (
          <Html
            center
            position={[0, planet.displayRadius + 0.58, 0]}
            distanceFactor={36}
            style={{ pointerEvents: "none" }}
          >
            <div className={`scene-label${selected ? " is-selected" : ""}`}>
              <span className="scene-label-dot" style={{ background: planet.accentColor }} />
              {planet.name}
            </div>
          </Html>
        )}
      </group>
    </>
  );
}

function Sun() {
  const sunRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (sunRef.current) {
      sunRef.current.rotation.y += delta * 0.025;
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.4) * 0.012;
      sunRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group>
      <pointLight color="#fff2c4" intensity={620} distance={145} decay={1.55} />
      <mesh ref={sunRef}>
        <sphereGeometry args={[2.15, 56, 56]} />
        <meshBasicMaterial color="#ffb522" />
      </mesh>
      <mesh>
        <sphereGeometry args={[2.62, 40, 40]} />
        <meshBasicMaterial
          color="#ff8f1f"
          transparent
          opacity={0.13}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <Html center position={[0, 3.3, 0]} distanceFactor={38}>
        <div className="scene-label sun-label">
          <span className="scene-label-dot" />
          SOL
        </div>
      </Html>
    </group>
  );
}

function CameraRig({ controls }: { controls: React.RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree();
  const { date, orbitSpacing, selectedPlanetId, focusRevision } = useSimulation();
  const targetPosition = useRef(new Vector3());
  const cameraDestination = useRef(new Vector3());
  const controlsDestination = useRef(new Vector3());
  const isTransitioning = useRef(false);

  const selected = planets.find((planet) => planet.id === selectedPlanetId)!;
  const renderedPosition = renderPosition(
    heliocentricPosition(selected.elements, date),
    orbitSpacing,
  );
  targetPosition.current.set(...renderedPosition);

  useEffect(() => {
    if (focusRevision === 0) return;
    controlsDestination.current.copy(targetPosition.current);
    const distance = 5.5 + selected.displayRadius * 4.8;
    cameraDestination.current.copy(targetPosition.current).add(
      new Vector3(distance, distance * 0.58, distance),
    );
    isTransitioning.current = true;
  }, [camera, focusRevision, selected.displayRadius]);

  useFrame(() => {
    if (!isTransitioning.current || !controls.current) return;
    camera.position.lerp(cameraDestination.current, 0.075);
    controls.current.target.lerp(controlsDestination.current, 0.085);
    controls.current.update();
    if (
      camera.position.distanceTo(cameraDestination.current) < 0.08 &&
      controls.current.target.distanceTo(controlsDestination.current) < 0.05
    ) {
      isTransitioning.current = false;
    }
  });

  return null;
}

function SceneContents() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { setSelectedPlanetId } = useSimulation();

  return (
    <>
      <color attach="background" args={["#03070c"]} />
      <fog attach="fog" args={["#03070c", 78, 145]} />
      <ambientLight intensity={0.055} />
      <Stars
        radius={120}
        depth={58}
        count={3900}
        factor={2.2}
        saturation={0.25}
        fade
        speed={0.08}
      />
      <gridHelper
        args={[140, 28, "#14212d", "#0b1219"]}
        position={[0, -0.14, 0]}
      />
      <Sun />
      {planets.map((planet) => (
        <PlanetMesh key={planet.id} planet={planet} />
      ))}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.065}
        minDistance={3.7}
        maxDistance={125}
        maxPolarAngle={MathUtils.degToRad(86)}
      />
      <CameraRig controls={controlsRef} />
      <mesh
        visible={false}
        onClick={() => setSelectedPlanetId("earth")}
      >
        <sphereGeometry args={[0.01]} />
      </mesh>
    </>
  );
}

export function SolarScene() {
  return (
    <Canvas
      dpr={[1, 1.65]}
      camera={{ position: [0, 43, 57], fov: 48, near: 0.1, far: 240 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <SceneContents />
    </Canvas>
  );
}
