"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Billboard,
  Html,
  Line,
  OrbitControls,
  useTexture,
} from "@react-three/drei";
import {
  ACESFilmicToneMapping,
  BackSide,
  Color,
  MathUtils,
  Vector3,
} from "three";
import type { ShaderMaterial } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  AtmosphereShell,
  GaiaStarField,
  PlanetaryRings,
  preparePlanetTexture,
} from "@/components/solar-system/CelestialVisuals";
import { planets } from "@/data/planets";
import { sun } from "@/data/sun";
import {
  axialRotationAngle,
  heliocentricPosition,
  orbitPath,
  renderPosition,
} from "@/lib/orbital-mechanics";
import { bodyRenderRadius } from "@/lib/visual-scales";
import { useSimulation } from "@/contexts/SimulationContext";
import type { Planet, Vector3Tuple } from "@/types/space";

const atmosphereByPlanet: Partial<
  Record<Planet["id"], { color: string; strength: number; scale: number }>
> = {
  venus: { color: "#dca864", strength: 0.4, scale: 1.075 },
  earth: { color: "#56bfff", strength: 0.66, scale: 1.06 },
};

const SUN_RENDER_RADIUS = bodyRenderRadius(sun.radiusKm);

function SelectionReticle({ extent }: { extent: number }) {
  const arm = extent * 0.34;
  const corners: Vector3Tuple[][] = [
    [
      [-extent + arm, extent, 0],
      [-extent, extent, 0],
      [-extent, extent - arm, 0],
    ],
    [
      [extent - arm, extent, 0],
      [extent, extent, 0],
      [extent, extent - arm, 0],
    ],
    [
      [-extent + arm, -extent, 0],
      [-extent, -extent, 0],
      [-extent, -extent + arm, 0],
    ],
    [
      [extent - arm, -extent, 0],
      [extent, -extent, 0],
      [extent, -extent + arm, 0],
    ],
  ];

  return (
    <Billboard follow>
      <group renderOrder={12}>
        {corners.map((points, index) => (
          <Line
            key={index}
            points={points}
            color="#68dddb"
            lineWidth={1.45}
            transparent
            opacity={0.9}
            depthTest={false}
            raycast={() => null}
          />
        ))}
      </group>
    </Billboard>
  );
}

function PlanetMesh({ planet }: { planet: Planet }) {
  const {
    date,
    orbitSpacing,
    selectedObjectId,
    selectObject,
    focusObject,
    showLabels,
    showOrbits,
  } = useSimulation();
  const [hovered, setHovered] = useState(false);
  const selected = selectedObjectId === planet.id;
  const radius = bodyRenderRadius(planet.radiusKm);
  const sourceTexture = useTexture(planet.texturePath);
  const texture = useMemo(
    () => preparePlanetTexture(sourceTexture),
    [sourceTexture],
  );
  const atmosphere = atmosphereByPlanet[planet.id];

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

  const rotationAngle = useMemo(
    () => axialRotationAngle(planet.rotationPeriodHours, date),
    [date, planet.rotationPeriodHours],
  );

  const reticleExtent = Math.max(
    0.42,
    radius * (planet.id === "saturn" ? 2.68 : planet.id === "uranus" ? 2.22 : 1.42),
  );

  return (
    <>
      {showOrbits && (
        <Line
          points={path}
          color={selected ? planet.accentColor : "#8298a7"}
          lineWidth={selected ? 1.2 : 0.62}
          transparent
          opacity={selected ? 0.86 : 0.54}
          raycast={() => null}
        />
      )}
      <group
        position={position}
        onClick={(event) => {
          event.stopPropagation();
          selectObject(planet.id);
        }}
        onDoubleClick={(event) => {
          event.stopPropagation();
          focusObject(planet.id);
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
        {selected && <SelectionReticle extent={reticleExtent} />}
        <group rotation={[0, 0, MathUtils.degToRad(planet.axialTiltDeg)]}>
          <mesh rotation={[0, rotationAngle, 0]}>
            <sphereGeometry args={[radius, 48, 48]} />
            <meshStandardMaterial
              map={texture}
              color="#ffffff"
              emissive={selected || hovered ? new Color(planet.accentColor) : "#000000"}
              emissiveIntensity={selected ? 0.032 : hovered ? 0.018 : 0}
              roughness={planet.category === "terrestrial" ? 0.76 : 0.88}
              metalness={0}
            />
          </mesh>
          {atmosphere && (
            <AtmosphereShell radius={radius} {...atmosphere} />
          )}
          {(planet.id === "saturn" || planet.id === "uranus") && (
            <PlanetaryRings radius={radius} kind={planet.id} />
          )}
        </group>
        <mesh>
          <sphereGeometry args={[Math.max(radius * 1.08, 0.2), 20, 20]} />
          <meshBasicMaterial
            transparent
            opacity={0}
            depthWrite={false}
            colorWrite={false}
          />
        </mesh>
        {showLabels && (
          <Html
            center
            position={[0, Math.max(radius + 0.54, 0.74), 0]}
            distanceFactor={36}
            style={{ pointerEvents: "none" }}
          >
            <div className={`scene-label${selected ? " is-selected" : ""}`}>
              <span
                className="scene-label-dot"
                style={{ background: planet.accentColor }}
              />
              {planet.name}
            </div>
          </Html>
        )}
      </group>
    </>
  );
}

const sunVertexShader = /* glsl */ `
  varying vec3 vPosition;
  varying vec3 vNormal;

  void main() {
    vPosition = position;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const sunFragmentShader = /* glsl */ `
  uniform float time;
  varying vec3 vPosition;
  varying vec3 vNormal;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 flow = normalize(vPosition) * 7.2 + vec3(time * 0.032, -time * 0.018, time * 0.023);
    float granulation = noise(flow) * 0.72 + noise(flow * 2.6) * 0.28;
    float limb = pow(max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0), 0.22);
    vec3 amber = vec3(1.0, 0.28, 0.015);
    vec3 gold = vec3(1.0, 0.62, 0.10);
    vec3 color = mix(amber, gold, smoothstep(0.28, 0.78, granulation));
    color *= 0.76 + limb * 0.24;
    gl_FragColor = vec4(color, 1.0);
  }
`;

function SunSurface() {
  const materialRef = useRef<ShaderMaterial>(null);

  useFrame(({ clock }) => {
    if (materialRef.current) {
      materialRef.current.uniforms.time.value = clock.elapsedTime;
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[SUN_RENDER_RADIUS, 72, 72]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={sunVertexShader}
        fragmentShader={sunFragmentShader}
        uniforms={{ time: { value: 0 } }}
      />
    </mesh>
  );
}

function Sun() {
  const { selectedObjectId, selectObject, focusObject, showLabels } = useSimulation();
  const selected = selectedObjectId === "sun";

  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        selectObject("sun");
      }}
      onDoubleClick={(event) => {
        event.stopPropagation();
        focusObject("sun");
      }}
      onPointerEnter={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerLeave={() => {
        document.body.style.cursor = "default";
      }}
    >
      <pointLight color="#fff0c0" intensity={920} distance={190} decay={2} />
      {selected && <SelectionReticle extent={SUN_RENDER_RADIUS * 1.28} />}
      <SunSurface />
      {showLabels && (
        <Html
          center
          position={[0, SUN_RENDER_RADIUS + 1.08, 0]}
          distanceFactor={38}
          style={{ pointerEvents: "none" }}
        >
          <div className={`scene-label sun-label${selected ? " is-selected" : ""}`}>
            <span className="scene-label-dot" />
            SUN
          </div>
        </Html>
      )}
    </group>
  );
}

function CameraRig({ controls }: { controls: React.RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree();
  const { date, orbitSpacing, focusedObjectId, focusRevision } = useSimulation();
  const targetPosition = useRef(new Vector3());
  const cameraDestination = useRef(new Vector3());
  const controlsDestination = useRef(new Vector3());
  const focusOffset = useRef(new Vector3());
  const previousTarget = useRef(new Vector3());
  const trackingDelta = useRef(new Vector3());
  const isTransitioning = useRef(false);

  const focusedPlanet = planets.find((planet) => planet.id === focusedObjectId);
  const renderedPosition = useMemo<Vector3Tuple>(
    () =>
      focusedPlanet
        ? renderPosition(
            heliocentricPosition(focusedPlanet.elements, date),
            orbitSpacing,
          )
        : [0, 0, 0],
    [date, focusedPlanet, orbitSpacing],
  );

  useEffect(() => {
    targetPosition.current.set(...renderedPosition);
  }, [renderedPosition]);

  useEffect(() => {
    if (focusRevision === 0 || !focusedObjectId) {
      isTransitioning.current = false;
      return;
    }
    controlsDestination.current.copy(targetPosition.current);
    previousTarget.current.copy(targetPosition.current);
    const visualRadius = focusedPlanet
      ? bodyRenderRadius(focusedPlanet.radiusKm)
      : SUN_RENDER_RADIUS;
    const distance = Math.max(0.35, visualRadius * 5.5);
    focusOffset.current.set(distance, distance * 0.58, distance);
    cameraDestination.current.copy(targetPosition.current).add(focusOffset.current);
    isTransitioning.current = true;
  }, [focusRevision, focusedObjectId, focusedPlanet]);

  useFrame(() => {
    if (!focusedObjectId || !controls.current) return;

    if (isTransitioning.current) {
      controlsDestination.current.copy(targetPosition.current);
      cameraDestination.current.copy(targetPosition.current).add(focusOffset.current);
      camera.position.lerp(cameraDestination.current, 0.075);
      controls.current.target.lerp(controlsDestination.current, 0.085);
      previousTarget.current.copy(targetPosition.current);
    } else {
      trackingDelta.current.subVectors(targetPosition.current, previousTarget.current);
      camera.position.add(trackingDelta.current);
      controls.current.target.copy(targetPosition.current);
      previousTarget.current.copy(targetPosition.current);
    }

    controls.current.update();
    if (
      isTransitioning.current &&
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
  const emptyPointerStart = useRef<{
    pointerId: number;
    x: number;
    y: number;
  } | null>(null);
  const { clearSelection } = useSimulation();

  return (
    <>
      <color attach="background" args={["#010409"]} />
      <fog attach="fog" args={["#010409", 92, 265]} />
      <ambientLight intensity={0.018} />
      <GaiaStarField />
      <gridHelper
        args={[180, 36, "#294655", "#152a37"]}
        position={[0, -0.14, 0]}
        raycast={() => null}
      />
      <Sun />
      <Suspense fallback={null}>
        {planets.map((planet) => (
          <PlanetMesh key={planet.id} planet={planet} />
        ))}
      </Suspense>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.065}
        minDistance={0.18}
        maxDistance={175}
        maxPolarAngle={MathUtils.degToRad(86)}
      />
      <CameraRig controls={controlsRef} />
      <mesh
        onPointerDown={(event) => {
          const isBackgroundHit = event.intersections[0]?.object === event.object;
          if (event.button !== 0 || !isBackgroundHit) return;
          emptyPointerStart.current = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
          };
        }}
        onPointerUp={(event) => {
          const start = emptyPointerStart.current;
          emptyPointerStart.current = null;
          const isBackgroundHit = event.intersections[0]?.object === event.object;
          if (
            event.button !== 0 ||
            !start ||
            start.pointerId !== event.pointerId ||
            !isBackgroundHit
          ) {
            return;
          }

          const pointerTravel = Math.hypot(
            event.clientX - start.x,
            event.clientY - start.y,
          );
          if (pointerTravel <= 4) {
            event.stopPropagation();
            clearSelection();
          }
        }}
        onPointerCancel={() => {
          emptyPointerStart.current = null;
        }}
      >
        <sphereGeometry args={[290, 32, 32]} />
        <meshBasicMaterial transparent opacity={0} side={BackSide} depthWrite={false} />
      </mesh>
    </>
  );
}

export function SolarScene() {
  return (
    <Canvas
      // Fixed native-density rendering keeps Retina output sharp without the
      // camera-motion reallocations caused by adaptive DPR.
      dpr={[1, 2]}
      camera={{ position: [0, 60, 82], fov: 48, near: 0.015, far: 420 }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: ACESFilmicToneMapping,
      }}
    >
      <SceneContents />
    </Canvas>
  );
}
