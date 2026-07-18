"use client";

import {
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
  useTexture,
} from "@react-three/drei";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  EquirectangularReflectionMapping,
  Euler,
  MathUtils,
  SRGBColorSpace,
  Vector3,
} from "three";
import type { Group, Mesh, ShaderMaterial } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  AtmosphereShell,
  GaiaStarField,
  PlanetaryRings,
  preparePlanetTexture,
} from "@/components/solar-system/CelestialVisuals";
import { planets } from "@/data/planets";
import {
  primeMeridianAngle,
  heliocentricPosition,
  orbitPath,
  renderPosition,
  visualPoleTiltDeg,
} from "@/lib/orbital-mechanics";
import { planetRenderRadius, SUN_DISPLAY_RADIUS } from "@/lib/visual-scales";
import { useSimulation } from "@/contexts/SimulationContext";
import type { Planet, Vector3Tuple } from "@/types/space";

const atmosphereByPlanet: Partial<
  Record<Planet["id"], { color: string; strength: number; scale: number }>
> = {
  venus: { color: "#dca864", strength: 0.4, scale: 1.075 },
  earth: { color: "#56bfff", strength: 0.66, scale: 1.06 },
};

const SUN_RENDER_RADIUS = SUN_DISPLAY_RADIUS;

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
  const {
    date,
    orbitSpacing,
    selectedObjectId,
    selectObject,
    focusObject,
    showLabels,
    showOrbits,
    getSimulationDate,
  } = useSimulation();
  const groupRef = useRef<Group>(null);
  const surfaceRef = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const selected = selectedObjectId === planet.id;
  const radius = planetRenderRadius(planet.radiusKm);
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
    () => primeMeridianAngle(planet.rotation, date),
    [date, planet.rotation],
  );

  useFrame(() => {
    const currentDate = getSimulationDate();
    if (groupRef.current) {
      const nextPosition = renderPosition(
        heliocentricPosition(planet.elements, currentDate),
        orbitSpacing,
      );
      groupRef.current.position.set(...nextPosition);
    }
    if (surfaceRef.current) {
      surfaceRef.current.rotation.y = primeMeridianAngle(
        planet.rotation,
        currentDate,
      );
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
          <mesh ref={surfaceRef} rotation={[0, rotationAngle, 0]}>
            <sphereGeometry args={[radius, 40, 32]} />
            <meshStandardMaterial
              map={texture}
              color="#ffffff"
              emissive={selected || hovered ? planet.accentColor : "#000000"}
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
  uniform float farBlend;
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
    float granulation =
      noise(flow) * 0.54 +
      noise(flow * 2.13 + vec3(3.2, 7.1, 1.4)) * 0.3 +
      noise(flow * 4.27 + vec3(5.7, 2.9, 8.3)) * 0.16;
    float limb = pow(max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0), 0.22);
    float cellLight = smoothstep(0.34, 0.72, granulation);
    float brightCells = smoothstep(0.58, 0.82, granulation);
    vec3 amber = vec3(0.98, 0.24, 0.012);
    vec3 gold = vec3(1.0, 0.64, 0.12);
    vec3 hot = vec3(1.0, 0.94, 0.72);
    vec3 color = mix(amber, gold, cellLight);
    color = mix(color, hot, brightCells * 0.72);
    color *= 0.66 + limb * 0.34;
    color = mix(color, vec3(1.58, 1.48, 1.31), farBlend * 0.9);
    gl_FragColor = vec4(color, 1.0);
  }
`;

const sunRaysVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const sunRaysFragmentShader = /* glsl */ `
  uniform float farBlend;
  varying vec2 vUv;

  const float TAU = 6.28318530718;

  float hash11(float value) {
    return fract(sin(value * 127.1) * 43758.5453123);
  }

  float rayLayer(
    float angle,
    float radius,
    float count,
    float seed,
    float minimumReach,
    float maximumReach
  ) {
    float sector = (angle / TAU + 0.5) * count;
    float cell = floor(sector);
    float offset = abs(fract(sector) - 0.5) * 2.0;
    float width = mix(0.055, 0.42, hash11(cell + seed));
    float sharpness = mix(2.4, 9.5, hash11(cell + seed * 2.17));
    float beam = pow(max(1.0 - offset / width, 0.0), sharpness);
    float reach = mix(
      minimumReach,
      maximumReach,
      pow(hash11(cell + seed * 4.31), 0.72)
    );
    float radialFade = 1.0 - smoothstep(reach * 0.54, reach, radius);
    return beam * radialFade;
  }

  void main() {
    vec2 point = (vUv - 0.5) * 2.0;
    float radius = length(point);
    if (radius > 1.08) discard;

    float angle = atan(point.y, point.x);
    float broadRays = rayLayer(angle, radius, 27.0, 11.3, 0.32, 1.04);
    float mediumRays = rayLayer(angle, radius, 61.0, 37.9, 0.22, 0.86);
    float needleRays = rayLayer(angle, radius, 127.0, 73.1, 0.12, 0.7);
    float angularVariation =
      0.72 +
      0.18 * sin(angle * 7.0 + 0.8) +
      0.1 * sin(angle * 19.0 - 1.7);
    float rays =
      (broadRays * 1.2 + mediumRays * 0.78 + needleRays * 0.42) *
      angularVariation;

    float diffuseCorona = exp(-radius * 4.35);
    float horizontalGlare =
      exp(-abs(point.y) * 185.0) *
      pow(max(1.0 - abs(point.x), 0.0), 0.42);
    float verticalGlare =
      exp(-abs(point.x) * 210.0) *
      pow(max(1.0 - abs(point.y), 0.0), 0.68);
    float hotCore = exp(-radius * 18.0);
    float outerFade = 1.0 - smoothstep(0.88, 1.04, radius);

    float alpha =
      rays * mix(0.46, 1.48, farBlend) +
      diffuseCorona * mix(0.72, 1.05, farBlend) +
      horizontalGlare * mix(0.24, 1.6, farBlend) +
      verticalGlare * mix(0.08, 0.38, farBlend) +
      hotCore * mix(0.34, 1.5, farBlend);
    alpha *= outerFade;
    if (alpha < 0.006) discard;

    vec3 warm = vec3(1.0, 0.47, 0.13);
    vec3 pearl = vec3(1.0, 0.91, 0.75);
    vec3 distantWhite = vec3(0.84, 0.91, 1.0);
    vec3 color = mix(warm, pearl, exp(-radius * 4.2));
    color = mix(color, distantWhite, farBlend * smoothstep(0.06, 0.78, radius));
    gl_FragColor = vec4(color * mix(1.55, 2.45, farBlend), alpha);
  }
`;

const sunCoronaFragmentShader = /* glsl */ `
  uniform float farBlend;
  varying vec2 vUv;

  void main() {
    vec2 point = (vUv - 0.5) * 2.0;
    float radius = length(point);
    if (radius > 1.0) discard;

    float angle = atan(point.y, point.x);
    float turbulence =
      0.72 +
      0.16 * sin(angle * 9.0 + sin(angle * 3.0) * 1.8) +
      0.12 * sin(angle * 23.0 - 0.7);
    float plumeReach =
      0.48 +
      0.18 * sin(angle * 5.0 + 1.1) +
      0.1 * sin(angle * 13.0);
    float plume = 1.0 - smoothstep(plumeReach * 0.42, plumeReach, radius);
    float innerHalo = exp(-radius * 5.7);
    float middleHalo = exp(-radius * 2.7) * 0.32;
    float alpha =
      (innerHalo * 1.34 + middleHalo + plume * turbulence * 0.48) *
      mix(1.22, 0.72, farBlend) *
      (1.0 - smoothstep(0.82, 1.0, radius));
    if (alpha < 0.008) discard;

    vec3 copper = vec3(1.0, 0.34, 0.08);
    vec3 cream = vec3(1.0, 0.84, 0.61);
    vec3 color = mix(copper, cream, exp(-radius * 4.6));
    gl_FragColor = vec4(color * 1.65, alpha);
  }
`;

function SunRays() {
  const raysRef = useRef<Mesh>(null);
  const coronaRef = useRef<Mesh>(null);
  const raysMaterialRef = useRef<ShaderMaterial>(null);
  const coronaMaterialRef = useRef<ShaderMaterial>(null);

  useFrame(({ camera }) => {
    const distance = camera.position.length();
    const farBlend = MathUtils.smoothstep(distance, 24, 96);
    const rayExtent = MathUtils.clamp(distance * 0.68, 24, 118);
    const coronaExtent = MathUtils.clamp(9.5 + distance * 0.11, 10.5, 24);
    raysRef.current?.scale.set(rayExtent, rayExtent, 1);
    coronaRef.current?.scale.set(coronaExtent, coronaExtent, 1);
    if (raysMaterialRef.current)
      raysMaterialRef.current.uniforms.farBlend.value = farBlend;
    if (coronaMaterialRef.current)
      coronaMaterialRef.current.uniforms.farBlend.value = farBlend;
  });

  return (
    <Billboard follow>
      <mesh ref={raysRef} renderOrder={5} raycast={() => null}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          ref={raysMaterialRef}
          vertexShader={sunRaysVertexShader}
          fragmentShader={sunRaysFragmentShader}
          uniforms={{ farBlend: { value: 0.75 } }}
          transparent
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={coronaRef} renderOrder={6} raycast={() => null}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          ref={coronaMaterialRef}
          vertexShader={sunRaysVertexShader}
          fragmentShader={sunCoronaFragmentShader}
          uniforms={{ farBlend: { value: 0.75 } }}
          transparent
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </Billboard>
  );
}

function SunSurface() {
  const materialRef = useRef<ShaderMaterial>(null);

  useFrame(({ camera }) => {
    if (materialRef.current) {
      materialRef.current.uniforms.farBlend.value = MathUtils.smoothstep(
        camera.position.length(),
        24,
        96,
      );
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[SUN_RENDER_RADIUS, 48, 32]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={sunVertexShader}
        fragmentShader={sunFragmentShader}
        uniforms={{ farBlend: { value: 0.75 } }}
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
      <SunRays />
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
  } = useSimulation();
  const targetPosition = useRef(new Vector3());
  const cameraDestination = useRef(new Vector3());
  const controlsDestination = useRef(new Vector3());
  const focusOffset = useRef(new Vector3());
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
      ? planetRenderRadius(focusedPlanet.radiusKm)
      : SUN_RENDER_RADIUS;
    const distance = Math.max(0.35, visualRadius * 5.5);
    focusOffset.current.set(distance, distance * 0.58, distance);
    cameraDestination.current.copy(targetPosition.current).add(focusOffset.current);
    isTransitioning.current = true;
  }, [focusRevision, focusedObjectId, focusedPlanet]);

  useFrame(() => {
    if (!focusedObjectId || !controls.current) return;

    if (focusedPlanet) {
      targetPosition.current.set(
        ...renderPosition(
          heliocentricPosition(focusedPlanet.elements, getSimulationDate()),
          orbitSpacing,
        ),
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

function SimulationFrameDriver() {
  const { isPlaying, advanceSimulation } = useSimulation();
  const invalidate = useThree((state) => state.invalidate);
  const previousFrameTimeMs = useRef<number | null>(null);

  useEffect(() => {
    previousFrameTimeMs.current = isPlaying ? performance.now() : null;
    if (isPlaying) invalidate();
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
    invalidate();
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

function SceneContents() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const cancelFocusTransition = useRef<(() => void) | null>(null);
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
      <Suspense fallback={null}>
        <DeepSpaceBackdrop />
      </Suspense>
      <GaiaStarField />
      <Sun />
      <Suspense fallback={null}>
        {planets.map((planet) => (
          <PlanetMesh key={planet.id} planet={planet} />
        ))}
      </Suspense>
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
      <SimulationFrameDriver />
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
        <sphereGeometry args={[290, 16, 12]} />
        <meshBasicMaterial transparent opacity={0} side={BackSide} depthWrite={false} />
      </mesh>
    </>
  );
}

export function SolarScene() {
  return (
    <Canvas
      frameloop="demand"
      // A fixed 1.5x ceiling stays crisp on Retina while rendering 44% fewer
      // fragments than a 2x backing buffer.
      dpr={[1, 1.5]}
      camera={{ position: [0, 60, 82], fov: 48, near: 0.015, far: 2800 }}
      gl={{
        antialias: true,
        alpha: false,
        stencil: false,
        powerPreference: "high-performance",
        toneMapping: ACESFilmicToneMapping,
      }}
    >
      <SceneContents />
    </Canvas>
  );
}
