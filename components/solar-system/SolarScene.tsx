"use client";

import {
  useCallback,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Billboard,
  Html,
  Line,
  OrbitControls,
  useProgress,
  useTexture,
} from "@react-three/drei";
import {
  ACESFilmicToneMapping,
  BackSide,
  EquirectangularReflectionMapping,
  Euler,
  MathUtils,
  SRGBColorSpace,
  Vector3,
} from "three";
import type { Group, Mesh, MeshStandardMaterial, Texture } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  AtmosphereShell,
  AsteroidBeltField,
  GaiaStarField,
  PlanetaryRings,
  createSmallBodyTexture,
  preparePlanetTexture,
} from "@/components/solar-system/CelestialVisuals";
import { planets } from "@/data/planets";
import {
  dwarfPlanets,
  representativeAsteroids,
  smallBodies,
} from "@/data/small-bodies";
import {
  primeMeridianAngle,
  heliocentricPosition,
  orbitPath,
  renderPosition,
  visualPoleTiltDeg,
} from "@/lib/orbital-mechanics";
import {
  planetRenderRadius,
  planetPolarScale,
  smallBodyRenderRadius,
  SUN_DISPLAY_RADIUS,
} from "@/lib/visual-scales";
import { useSimulation } from "@/contexts/SimulationContext";
import { getVisualPerformanceBudget } from "@/lib/visual-performance";
import type { Planet, SmallBody, Vector3Tuple } from "@/types/space";

const atmosphereByPlanet: Partial<
  Record<Planet["id"], { color: string; strength: number; scale: number }>
> = {
  venus: { color: "#e8ad61", strength: 0.46, scale: 1.062 },
  earth: { color: "#65c7ff", strength: 0.7, scale: 1.052 },
  mars: { color: "#d67b50", strength: 0.15, scale: 1.028 },
  jupiter: { color: "#d8b18d", strength: 0.16, scale: 1.022 },
  saturn: { color: "#d8c79f", strength: 0.14, scale: 1.02 },
  uranus: { color: "#8de7ee", strength: 0.24, scale: 1.032 },
  neptune: { color: "#5e8fff", strength: 0.3, scale: 1.038 },
};

const SUN_RENDER_RADIUS = SUN_DISPLAY_RADIUS;
const SCENE_TEXTURE_PATHS = [
  ...planets.map((planet) => planet.texturePath),
  ...smallBodies.flatMap((body) => (body.texturePath ? [body.texturePath] : [])),
  "/textures/space/nasa-milky-way-2020.jpg",
];

// Start all remote image work as soon as the scene bundle arrives. This avoids
// a Suspense waterfall where each celestial surface begins loading only after
// a previous texture has completed.
SCENE_TEXTURE_PATHS.forEach((path) => useTexture.preload(path));

function SciFiCallout({
  text,
  accent,
  visible,
}: {
  text: string;
  accent: string;
  visible: boolean;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const [phase, setPhase] = useState<"hidden" | "visible" | "exiting">(
    visible ? "visible" : "hidden",
  );

  useEffect(() => {
    const phaseTimer = window.setTimeout(() => {
      setPhase((current) => {
        if (visible) return "visible";
        return current === "hidden" ? "hidden" : "exiting";
      });
    }, 0);
    const hideTimer = visible
      ? null
      : window.setTimeout(() => setPhase("hidden"), 180);

    return () => {
      window.clearTimeout(phaseTimer);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
    };
  }, [visible]);

  useEffect(() => {
    if (phase !== "hidden") invalidate();
  }, [invalidate, phase]);

  if (phase === "hidden") return null;

  const calloutStyle = {
    "--callout-accent": accent,
  } as CSSProperties;

  return (
    <group>
      <Html
        center
        position={[0, 0, 0]}
        zIndexRange={[8, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div className="celestial-callout-frame" style={calloutStyle}>
          <div
            className={`celestial-callout ${phase === "exiting" ? "is-exiting" : "is-visible"}`}
          >
            <span className="callout-anchor" />
            <span className="callout-leader" />
            <span className="callout-panel">
              <small>Orbital lock</small>
              <strong>{text}</strong>
            </span>
          </div>
        </div>
      </Html>
    </group>
  );
}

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
  const invalidate = useThree((state) => state.invalidate);
  const {
    date,
    orbitSpacing,
    selectedObjectId,
    selectObject,
    focusObject,
    showLabels,
    showOrbits,
    getSimulationDate,
    highlightedObjectId,
    highlightedGroup,
    isPlaying,
  } = useSimulation();
  const groupRef = useRef<Group>(null);
  const surfaceRef = useRef<Mesh>(null);
  const materialRef = useRef<MeshStandardMaterial>(null);
  const highlightStartedAt = useRef(0);
  const [hovered, setHovered] = useState(false);
  const selected = selectedObjectId === planet.id;
  const highlighted =
    highlightedObjectId === planet.id || highlightedGroup === "planets";
  const radius = planetRenderRadius(planet.radiusKm);
  const polarScale = planetPolarScale(
    planet.radiusKm,
    planet.equatorialRadiusKm,
  );
  const sourceTexture = useTexture(planet.texturePath);
  const texture = useMemo(
    () => preparePlanetTexture(sourceTexture),
    [sourceTexture],
  );
  const atmosphere = atmosphereByPlanet[planet.id];

  useEffect(() => {
    if (!highlighted) return;
    highlightStartedAt.current = performance.now();
    invalidate();
  }, [highlighted, invalidate]);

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
    () => primeMeridianAngle(planet.rotation, date),
    [date, planet.rotation],
  );

  useFrame(() => {
    const currentDate = getSimulationDate();
    if (isPlaying && groupRef.current) {
      const nextPosition = renderPosition(
        heliocentricPosition(planet.elements, currentDate),
        orbitSpacing,
      );
      groupRef.current.position.set(...nextPosition);
    }
    if (isPlaying && surfaceRef.current) {
      surfaceRef.current.rotation.y = primeMeridianAngle(
        planet.rotation,
        currentDate,
      );
    }
    if (materialRef.current) {
      const pulse = highlighted
        ? 0.5 -
          0.5 *
            Math.cos(
              ((performance.now() - highlightStartedAt.current) / 1050) *
                Math.PI *
                2,
            )
        : 0;
      materialRef.current.emissiveIntensity = highlighted
        ? 0.08 + pulse * 0.34
        : selected
          ? 0.1
          : hovered
            ? 0.12
            : 0.065;
      if (highlighted) invalidate();
    }
  });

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
        ref={groupRef}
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
        <group
          rotation={[
            0,
            0,
            MathUtils.degToRad(visualPoleTiltDeg(planet.axialTiltDeg)),
          ]}
        >
          <group scale={[1, polarScale, 1]}>
            <mesh ref={surfaceRef} rotation={[0, rotationAngle, 0]}>
              <sphereGeometry
                args={selected ? [radius, 64, 48] : [radius, 36, 24]}
              />
              <meshStandardMaterial
                ref={materialRef}
                map={texture}
                color="#ffffff"
                emissiveMap={texture}
                emissive={highlighted ? planet.accentColor : "#b8c7cf"}
                emissiveIntensity={highlighted ? 0.08 : selected ? 0.1 : hovered ? 0.12 : 0.065}
                roughness={planet.category === "terrestrial" ? 0.76 : 0.88}
                metalness={0}
              />
            </mesh>
            {atmosphere && (
              <AtmosphereShell radius={radius} {...atmosphere} />
            )}
          </group>
          {(planet.id === "saturn" || planet.id === "uranus") && (
            <PlanetaryRings radius={radius} kind={planet.id} />
          )}
        </group>
        <mesh>
          <sphereGeometry args={[Math.max(radius * 1.08, 0.2), 12, 8]} />
          <meshBasicMaterial
            transparent
            opacity={0}
            depthWrite={false}
            colorWrite={false}
          />
        </mesh>
        <SciFiCallout
          text={planet.name}
          accent={planet.accentColor}
          visible={showLabels && selected}
        />
      </group>
    </>
  );
}

function SmallBodyMesh({ body }: { body: SmallBody }) {
  return body.texturePath ? (
    <MappedSmallBodyMesh body={body} texturePath={body.texturePath} />
  ) : (
    <GeneratedSmallBodyMesh body={body} />
  );
}

function MappedSmallBodyMesh({
  body,
  texturePath,
}: {
  body: SmallBody;
  texturePath: string;
}) {
  const sourceTexture = useTexture(texturePath);
  const texture = useMemo(
    () => preparePlanetTexture(sourceTexture),
    [sourceTexture],
  );
  return <SmallBodyMeshContent body={body} texture={texture} />;
}

function GeneratedSmallBodyMesh({ body }: { body: SmallBody }) {
  const texture = useMemo(
    () =>
      createSmallBodyTexture(
        body.texturePalette,
        body.textureSeed,
        body.textureFeature,
      ),
    [body.textureFeature, body.texturePalette, body.textureSeed],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  return <SmallBodyMeshContent body={body} texture={texture} />;
}

function SmallBodyMeshContent({
  body,
  texture,
}: {
  body: SmallBody;
  texture: Texture;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const {
    date,
    orbitSpacing,
    selectedObjectId,
    selectObject,
    focusObject,
    showLabels,
    showOrbits,
    getSimulationDate,
    highlightedObjectId,
    highlightedGroup,
    isPlaying,
  } = useSimulation();
  const groupRef = useRef<Group>(null);
  const surfaceRef = useRef<Mesh>(null);
  const materialRef = useRef<MeshStandardMaterial>(null);
  const highlightStartedAt = useRef(0);
  const [hovered, setHovered] = useState(false);
  const selected = selectedObjectId === body.id;
  const groupName = body.kind === "dwarf-planet"
    ? "dwarf-planets"
    : "representative-asteroids";
  const highlighted =
    highlightedObjectId === body.id || highlightedGroup === groupName;
  const radius = smallBodyRenderRadius(body.radiusKm);
  useEffect(() => {
    if (!highlighted) return;
    highlightStartedAt.current = performance.now();
    invalidate();
  }, [highlighted, invalidate]);

  const position = useMemo(
    () => renderPosition(heliocentricPosition(body.elements, date), orbitSpacing),
    [body.elements, date, orbitSpacing],
  );
  const path = useMemo(
    () =>
      orbitPath(body.elements, date, body.kind === "dwarf-planet" ? 128 : 96).map(
        (point) => renderPosition(point, orbitSpacing),
      ),
    [body.elements, body.kind, date, orbitSpacing],
  );
  const rotationAngle = useMemo(
    () => primeMeridianAngle(body.rotation, date),
    [body.rotation, date],
  );

  useFrame(() => {
    const currentDate = getSimulationDate();
    if (isPlaying && groupRef.current) {
      groupRef.current.position.set(
        ...renderPosition(
          heliocentricPosition(body.elements, currentDate),
          orbitSpacing,
        ),
      );
    }
    if (isPlaying && surfaceRef.current) {
      surfaceRef.current.rotation.y = primeMeridianAngle(
        body.rotation,
        currentDate,
      );
    }
    if (materialRef.current) {
      const pulse = highlighted
        ? 0.5 -
          0.5 *
            Math.cos(
              ((performance.now() - highlightStartedAt.current) / 1050) *
                Math.PI *
                2,
            )
        : 0;
      materialRef.current.emissiveIntensity = highlighted
        ? 0.12 + pulse * 0.42
        : selected
          ? 0.15
          : hovered
            ? 0.18
            : 0.11;
      if (highlighted) invalidate();
    }
  });

  const reticleExtent = Math.max(0.48, radius * 1.7);

  return (
    <>
      {showOrbits && (
        <Line
          points={path}
          color={selected || highlighted ? body.accentColor : "#647986"}
          lineWidth={selected || highlighted ? 1.1 : 0.48}
          transparent
          opacity={selected || highlighted ? 0.82 : 0.34}
          raycast={() => null}
        />
      )}
      <group
        ref={groupRef}
        position={position}
        onClick={(event) => {
          event.stopPropagation();
          selectObject(body.id);
        }}
        onDoubleClick={(event) => {
          event.stopPropagation();
          focusObject(body.id);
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
        <group
          rotation={[
            0,
            0,
            MathUtils.degToRad(visualPoleTiltDeg(body.axialTiltDeg)),
          ]}
        >
          <mesh
            ref={surfaceRef}
            rotation={[0, rotationAngle, 0]}
            scale={body.shapeScale ?? [1, 1, 1]}
          >
            {body.kind === "asteroid" ? (
              <icosahedronGeometry args={[radius, selected ? 4 : 3]} />
            ) : (
              <sphereGeometry
                args={selected ? [radius, 48, 36] : [radius, 32, 24]}
              />
            )}
            <meshStandardMaterial
              ref={materialRef}
              map={texture}
              color="#ffffff"
              emissiveMap={texture}
              emissive={highlighted ? body.accentColor : "#c4d1d6"}
              emissiveIntensity={highlighted ? 0.12 : selected ? 0.15 : hovered ? 0.18 : 0.11}
              roughness={0.94}
              metalness={0}
            />
          </mesh>
          {body.id === "haumea" && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
              <ringGeometry args={[radius * 1.75, radius * 1.84, 72]} />
              <meshBasicMaterial
                color="#b9c6ce"
                transparent
                opacity={0.42}
                side={2}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
        <mesh>
          <sphereGeometry args={[Math.max(radius * 1.32, 0.34), 10, 8]} />
          <meshBasicMaterial
            transparent
            opacity={0}
            depthWrite={false}
            colorWrite={false}
          />
        </mesh>
        <SciFiCallout
          text={body.name}
          accent={body.accentColor}
          visible={showLabels && selected}
        />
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
    vec3 flow = normalize(vPosition) * 7.2;
    float granulation = noise(flow);
    float limb = pow(max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0), 0.22);
    vec3 amber = vec3(1.0, 0.28, 0.015);
    vec3 gold = vec3(1.0, 0.62, 0.10);
    vec3 color = mix(amber, gold, smoothstep(0.28, 0.78, granulation));
    color *= 0.76 + limb * 0.24;
    gl_FragColor = vec4(color, 1.0);
  }
`;

function SunSurface() {
  return (
    <mesh>
      <sphereGeometry args={[SUN_RENDER_RADIUS, 48, 32]} />
      <shaderMaterial
        vertexShader={sunVertexShader}
        fragmentShader={sunFragmentShader}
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
      <pointLight color="#fff0c0" intensity={1300} distance={260} decay={1.7} />
      {selected && <SelectionReticle extent={SUN_RENDER_RADIUS * 1.28} />}
      <SunSurface />
      <SciFiCallout
        text="Sun"
        accent="#ffb64d"
        visible={showLabels && selected}
      />
    </group>
  );
}

function CameraRig({
  controls,
  cancelTransitionRef,
}: {
  controls: React.RefObject<OrbitControlsImpl | null>;
  cancelTransitionRef: React.MutableRefObject<(() => void) | null>;
}) {
  const { camera, invalidate } = useThree();
  const {
    date,
    orbitSpacing,
    focusedObjectId,
    focusRevision,
    getSimulationDate,
    isPlaying,
  } = useSimulation();
  const targetPosition = useRef(new Vector3());
  const cameraDestination = useRef(new Vector3());
  const controlsDestination = useRef(new Vector3());
  const focusOffset = useRef(new Vector3());
  const radialDirection = useRef(new Vector3());
  const tangentDirection = useRef(new Vector3());
  const worldUp = useRef(new Vector3(0, 1, 0));
  const previousTarget = useRef(new Vector3());
  const trackingDelta = useRef(new Vector3());
  const isTransitioning = useRef(false);

  useEffect(() => {
    cancelTransitionRef.current = () => {
      isTransitioning.current = false;
      previousTarget.current.copy(targetPosition.current);
    };
    return () => {
      cancelTransitionRef.current = null;
    };
  }, [cancelTransitionRef]);

  const focusedPlanet = planets.find((planet) => planet.id === focusedObjectId);
  const focusedSmallBody = smallBodies.find((body) => body.id === focusedObjectId);
  const focusedOrbitingBody = focusedPlanet ?? focusedSmallBody;
  const renderedPosition = useMemo<Vector3Tuple>(
    () =>
      focusedOrbitingBody
        ? renderPosition(
            heliocentricPosition(focusedOrbitingBody.elements, date),
            orbitSpacing,
          )
        : [0, 0, 0],
    [date, focusedOrbitingBody, orbitSpacing],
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
      ? planetRenderRadius(focusedPlanet.radiusKm)
      : focusedSmallBody
        ? smallBodyRenderRadius(focusedSmallBody.radiusKm)
        : SUN_RENDER_RADIUS;
    const distance = Math.max(0.35, visualRadius * 4.5);
    if (focusedOrbitingBody) {
      radialDirection.current.copy(targetPosition.current).setY(0);
      if (radialDirection.current.lengthSq() < 0.0001) {
        radialDirection.current.set(1, 0, 0);
      } else {
        radialDirection.current.normalize();
      }
      tangentDirection.current
        .crossVectors(worldUp.current, radialDirection.current)
        .normalize();
      focusOffset.current
        .copy(tangentDirection.current)
        .multiplyScalar(distance * 0.82)
        .addScaledVector(radialDirection.current, -distance * 0.62)
        .addScaledVector(worldUp.current, distance * 0.38);
    } else {
      focusOffset.current.set(distance, distance * 0.42, distance);
    }
    cameraDestination.current.copy(targetPosition.current).add(focusOffset.current);
    isTransitioning.current = true;
  }, [focusRevision, focusedObjectId, focusedOrbitingBody, focusedPlanet, focusedSmallBody]);

  useFrame(() => {
    if (!focusedObjectId || !controls.current) return;

    if (focusedOrbitingBody) {
      targetPosition.current.set(
        ...(isPlaying
          ? renderPosition(
              heliocentricPosition(
                focusedOrbitingBody.elements,
                getSimulationDate(),
              ),
              orbitSpacing,
            )
          : renderedPosition),
      );
    } else {
      targetPosition.current.set(0, 0, 0);
    }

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
    if (isTransitioning.current) invalidate();
  });

  return null;
}

function SimulationFrameDriver({ maxFps }: { maxFps: number }) {
  const { isPlaying, advanceSimulation } = useSimulation();
  const invalidate = useThree((state) => state.invalidate);
  const previousFrameTimeMs = useRef<number | null>(null);
  const nextFrameTimer = useRef<number | null>(null);

  useEffect(() => {
    if (nextFrameTimer.current !== null) {
      window.clearTimeout(nextFrameTimer.current);
      nextFrameTimer.current = null;
    }
    previousFrameTimeMs.current = isPlaying ? performance.now() : null;
    if (isPlaying) invalidate();
    const handleVisibilityChange = () => {
      if (isPlaying && !document.hidden) invalidate();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (nextFrameTimer.current !== null) {
        window.clearTimeout(nextFrameTimer.current);
        nextFrameTimer.current = null;
      }
    };
  }, [invalidate, isPlaying]);

  useFrame(() => {
    if (!isPlaying) return;
    const currentFrameTimeMs = performance.now();
    const previousTimeMs = previousFrameTimeMs.current ?? currentFrameTimeMs;
    previousFrameTimeMs.current = currentFrameTimeMs;
    const elapsedSeconds = Math.max(
      0,
      (currentFrameTimeMs - previousTimeMs) / 1000,
    );
    advanceSimulation(elapsedSeconds);
    if (nextFrameTimer.current === null) {
      nextFrameTimer.current = window.setTimeout(() => {
        nextFrameTimer.current = null;
        if (!document.hidden) invalidate();
      }, 1000 / maxFps);
    }
  }, -100);

  return null;
}

function DeepSpaceBackdrop() {
  const texture = useTexture("/textures/space/nasa-milky-way-2020.jpg");

  const configuredTexture = useMemo(() => {
    const background = texture.clone();
    background.colorSpace = SRGBColorSpace;
    background.mapping = EquirectangularReflectionMapping;
    background.anisotropy = 1;
    background.needsUpdate = true;
    return background;
  }, [texture]);
  const backgroundRotation = useMemo(
    // NASA's celestial map is centered on 0h right ascension. Rotate its
    // equatorial frame into the scene's J2000 ecliptic frame so its Galactic
    // plane agrees with the transformed Gaia catalog directions.
    () => new Euler(MathUtils.degToRad(23.43928), 0, 0),
    [],
  );

  useEffect(() => () => configuredTexture.dispose(), [configuredTexture]);

  return (
    <>
      <primitive attach="background" object={configuredTexture} />
      <primitive attach="backgroundRotation" object={backgroundRotation} />
    </>
  );
}

function SceneLoadProgress({
  onProgress,
}: {
  onProgress?: (progress: number) => void;
}) {
  const { active, loaded, progress, total } = useProgress();

  useEffect(() => {
    if (!onProgress || total === 0) return;
    const textureProgress = active || loaded < total ? progress : 100;
    onProgress(18 + textureProgress * 0.68);
  }, [active, loaded, onProgress, progress, total]);

  return null;
}

function TextureAssetsReady({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

function SceneRenderReady({
  assetsReady,
  catalogReady,
  onProgress,
  onReady,
}: {
  assetsReady: boolean;
  catalogReady: boolean;
  onProgress?: (progress: number) => void;
  onReady?: () => void;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const renderedFrames = useRef(0);
  const reportedReady = useRef(false);

  useEffect(() => {
    if (!assetsReady || !catalogReady || reportedReady.current) return;
    renderedFrames.current = 0;
    onProgress?.(96);
    invalidate();
  }, [assetsReady, catalogReady, invalidate, onProgress]);

  useFrame(() => {
    if (!assetsReady || !catalogReady || reportedReady.current) return;
    renderedFrames.current += 1;
    if (renderedFrames.current < 3) {
      invalidate();
      return;
    }
    reportedReady.current = true;
    window.setTimeout(() => onReady?.(), 0);
  });

  return null;
}

function SceneContents({
  onProgress,
  onReady,
  gaiaStarCount,
  asteroidCount,
  sceneFps,
}: {
  onProgress?: (progress: number) => void;
  onReady?: () => void;
  gaiaStarCount: number;
  asteroidCount: number;
  sceneFps: number;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const cancelFocusTransition = useRef<(() => void) | null>(null);
  const emptyPointerStart = useRef<{
    pointerId: number;
    x: number;
    y: number;
  } | null>(null);
  const [textureAssetsReady, setTextureAssetsReady] = useState(false);
  const [catalogReady, setCatalogReady] = useState(false);
  const {
    clearSelection,
    sceneVisibility,
    highlightedGroup,
    getSimulationDate,
    orbitSpacing,
    isPlaying,
  } = useSimulation();
  const handleTextureAssetsReady = useCallback(() => {
    setTextureAssetsReady(true);
    onProgress?.(88);
  }, [onProgress]);
  const handleCatalogReady = useCallback(() => {
    setCatalogReady(true);
    onProgress?.(92);
  }, [onProgress]);

  return (
    <>
      <SceneLoadProgress onProgress={onProgress} />
      <color attach="background" args={["#010409"]} />
      <fog attach="fog" args={["#010409", 145, 330]} />
      <ambientLight color="#9db4c2" intensity={0.22} />
      <Suspense fallback={null}>
        <DeepSpaceBackdrop />
        {sceneVisibility.planets &&
          planets.map((planet) => (
            <PlanetMesh key={planet.id} planet={planet} />
          ))}
        {sceneVisibility["dwarf-planets"] &&
          dwarfPlanets.map((body) => (
            <SmallBodyMesh key={body.id} body={body} />
          ))}
        {sceneVisibility["representative-asteroids"] &&
          representativeAsteroids.map((body) => (
            <SmallBodyMesh key={body.id} body={body} />
          ))}
        <TextureAssetsReady onReady={handleTextureAssetsReady} />
      </Suspense>
      <GaiaStarField
        onReady={handleCatalogReady}
        maxStars={gaiaStarCount}
      />
      <Sun />
      {sceneVisibility["asteroid-belt"] && (
        <AsteroidBeltField
          getSimulationDate={getSimulationDate}
          orbitSpacing={orbitSpacing}
          highlighted={highlightedGroup === "asteroid-belt"}
          count={asteroidCount}
          isPlaying={isPlaying}
        />
      )}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        onStart={() => cancelFocusTransition.current?.()}
        enableDamping
        dampingFactor={0.065}
        minDistance={0.18}
        maxDistance={175}
        maxPolarAngle={MathUtils.degToRad(86)}
      />
      <CameraRig
        controls={controlsRef}
        cancelTransitionRef={cancelFocusTransition}
      />
      <SimulationFrameDriver maxFps={sceneFps} />
      <SceneRenderReady
        assetsReady={textureAssetsReady}
        catalogReady={catalogReady}
        onProgress={onProgress}
        onReady={onReady}
      />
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
        <sphereGeometry args={[340, 16, 12]} />
        <meshBasicMaterial transparent opacity={0} side={BackSide} depthWrite={false} />
      </mesh>
    </>
  );
}

export function SolarScene({
  onProgress,
  onReady,
}: {
  onProgress?: (progress: number) => void;
  onReady?: () => void;
}) {
  const performanceBudget = useMemo(() => getVisualPerformanceBudget(), []);

  return (
    <Canvas
      frameloop="demand"
      // Retina stays capped at 1.5x, while constrained devices use the same
      // antialiased scene at 1.25x to reduce fragment work substantially.
      dpr={[1, performanceBudget.sceneDpr]}
      camera={{ position: [0, 60, 82], fov: 48, near: 0.015, far: 2800 }}
      gl={{
        antialias: performanceBudget.antialias,
        alpha: false,
        stencil: false,
        powerPreference: "low-power",
        toneMapping: ACESFilmicToneMapping,
      }}
    >
      <SceneContents
        onProgress={onProgress}
        onReady={onReady}
        gaiaStarCount={performanceBudget.gaiaStarCount}
        asteroidCount={performanceBudget.asteroidCount}
        sceneFps={performanceBudget.sceneFps}
      />
    </Canvas>
  );
}
