import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type { AppStage, SeatRecord } from '../types/arena';
import { getSeatPovPose, getSectionCameraPose } from '../lib/arenaGeometry';
import { EarthOrbitScene } from './EarthOrbitScene';
import { NightCityScene } from './NightCityScene';
import { StadiumBowl } from './StadiumBowl';
import { InstancedAudience } from './InstancedAudience';

export interface ArenaCanvasProps {
  stage: AppStage;
  selectedSectionId: string;
  selectedSeat: SeatRecord | null;
  hoveredSeat: SeatRecord | null;
  seats: SeatRecord[];
  slamDunkActive: boolean;
  sectionZoom?: number;
  onSectionClick: (sectionId: string) => void;
  onSeatHover: (seat: SeatRecord | null) => void;
  onSeatClick: (seat: SeatRecord) => void;
  onOrbitProgress?: (progress: number) => void;
  onStageAdvance?: (nextStage: AppStage) => void;
  onWebGLUnavailable?: (reason?: string) => void;
}

const ORBIT_DURATION = 3.8; // seconds
const CITY_DURATION = 3.2; // seconds

const ARENA_HOME_POS = new THREE.Vector3(34, 27, 30);
const ARENA_HOME_TARGET = new THREE.Vector3(0, 2.0, 0);

interface SceneControllerProps extends ArenaCanvasProps {}

function SceneController({
  stage,
  selectedSectionId,
  selectedSeat,
  hoveredSeat,
  seats,
  slamDunkActive,
  sectionZoom = 1,
  onSectionClick,
  onSeatHover,
  onSeatClick,
  onOrbitProgress,
  onStageAdvance,
}: SceneControllerProps) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  // Refs for smooth stage transitions without React re-render storms
  const stageTimeRef = useRef(0);
  const advancedStageRef = useRef<AppStage | null>(null);
  const lastProgressSentRef = useRef(-1);
  const lastEarthOpRef = useRef(1);
  const lastCityOpRef = useRef(0);
  const lastRoofOpenRef = useRef(0);

  const [cityRoofOpen, setCityRoofOpen] = useState(0);
  const [earthOpacity, setEarthOpacity] = useState(stage === 'orbit' ? 1 : 0);
  const [cityOpacity, setCityOpacity] = useState(stage === 'city' ? 1 : 0);

  // Reset stage clock whenever `stage` changes
  useEffect(() => {
    stageTimeRef.current = 0;
    advancedStageRef.current = null;
    lastProgressSentRef.current = -1;

    if (stage === 'orbit') {
      lastEarthOpRef.current = 1;
      lastCityOpRef.current = 0;
      lastRoofOpenRef.current = 0;
      setEarthOpacity(1);
      setCityOpacity(0);
      setCityRoofOpen(0);
    } else if (stage === 'city') {
      lastEarthOpRef.current = 0.15;
      lastCityOpRef.current = 1;
      lastRoofOpenRef.current = 0;
      setEarthOpacity(0.15);
      setCityOpacity(1);
      setCityRoofOpen(0);
    } else {
      lastEarthOpRef.current = 0;
      lastCityOpRef.current = 0;
      lastRoofOpenRef.current = 1;
      setEarthOpacity(0);
      setCityOpacity(0);
      setCityRoofOpen(1);
    }
  }, [stage]);

  // First-person look-around state for `seat` stage (pointer drag yaw/pitch + wheel FOV lean)
  const lookYawRef = useRef(0);
  const lookPitchRef = useRef(0);
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(0);
  const targetFovRef = useRef(56);
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });

  // Reset look-around offsets when changing seats
  useEffect(() => {
    targetYawRef.current = 0;
    targetPitchRef.current = 0;
    lookYawRef.current = 0;
    lookPitchRef.current = 0;
    targetFovRef.current = stage === 'seat' ? 56 : 48;
  }, [stage, selectedSeat?.id, selectedSectionId]);

  useEffect(() => {
    if (stage !== 'seat') return;
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      isDraggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      targetYawRef.current = THREE.MathUtils.clamp(
        targetYawRef.current - dx * 0.0042,
        -0.95,
        0.95
      );
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current - dy * 0.0032,
        -0.42,
        0.48
      );
    };
    const onPointerUp = () => {
      isDraggingRef.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetFovRef.current = THREE.MathUtils.clamp(
        targetFovRef.current + e.deltaY * 0.032,
        34,
        60
      );
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [stage, gl]);

  // Temp vectors to avoid per-frame allocations
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTarget = useMemo(() => new THREE.Vector3(), []);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);
  const tmpEuler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);

  // Precompute camera target for `section` stage
  const sectionPose = useMemo(
    () => getSectionCameraPose(selectedSectionId),
    [selectedSectionId]
  );

  // Precompute camera pose for `seat` stage
  const seatPose = useMemo(
    () =>
      getSeatPovPose(
        selectedSectionId,
        selectedSeat?.rowIndex ?? 7,
        selectedSeat?.seatNumber ?? 5
      ),
    [selectedSectionId, selectedSeat?.rowIndex, selectedSeat?.seatNumber]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const persp = camera as THREE.PerspectiveCamera;
    stageTimeRef.current += dt;

    if (stage === 'orbit') {
      const p = Math.min(1, stageTimeRef.current / ORBIT_DURATION);
      const ease = p * p * (3 - 2 * p);

      // Dramatic high orbital curve descending toward the glowing golden city cluster
      tmpPos.set(
        THREE.MathUtils.lerp(-42, 0, ease),
        THREE.MathUtils.lerp(42, 18, ease),
        THREE.MathUtils.lerp(132, 34, ease)
      );
      tmpTarget.set(
        THREE.MathUtils.lerp(8, 0, ease),
        THREE.MathUtils.lerp(-22, -48, ease),
        THREE.MathUtils.lerp(-85, -85, ease)
      );
      camera.position.copy(tmpPos);
      camera.lookAt(tmpTarget);
      if (persp.isPerspectiveCamera) {
        persp.fov = THREE.MathUtils.lerp(44, 52, ease);
        persp.updateProjectionMatrix();
      }

      if (Math.abs(p - lastProgressSentRef.current) > 0.04 || p === 1) {
        lastProgressSentRef.current = p;
        onOrbitProgress?.(p * 0.52);
      }

      if (p > 0.72) {
        const nextEarthOp = 1 - ((p - 0.72) / 0.28) * 0.85;
        if (Math.abs(nextEarthOp - lastEarthOpRef.current) > 0.08 || p === 1) {
          lastEarthOpRef.current = nextEarthOp;
          setEarthOpacity(nextEarthOp);
        }
      }

      if (p >= 1 && advancedStageRef.current !== 'city') {
        advancedStageRef.current = 'city';
        onStageAdvance?.('city');
      }
      return;
    }

    if (stage === 'city') {
      const p = Math.min(1, stageTimeRef.current / CITY_DURATION);
      const ease = 1 - Math.pow(1 - p, 2.4);

      // Top-down aerial plunge toward the iconic blue-and-white PARQUET stadium roof
      tmpPos.set(
        THREE.MathUtils.lerp(18, 0.5, ease),
        THREE.MathUtils.lerp(178, 36, ease),
        THREE.MathUtils.lerp(95, 22, ease)
      );
      tmpTarget.set(0, THREE.MathUtils.lerp(12, 4, ease), 0);
      camera.position.copy(tmpPos);
      camera.lookAt(tmpTarget);
      if (persp.isPerspectiveCamera) {
        persp.fov = THREE.MathUtils.lerp(46, 54, ease);
        persp.updateProjectionMatrix();
      }

      // Roof splits open smoothly during the final 45% of the dive (throttled state updates)
      const openProgress = THREE.MathUtils.clamp((p - 0.52) / 0.44, 0, 1);
      if (Math.abs(openProgress - lastRoofOpenRef.current) > 0.06 || p === 1) {
        lastRoofOpenRef.current = openProgress;
        setCityRoofOpen(openProgress);
      }
      const nextCityOp = 1 - openProgress * 0.7;
      if (Math.abs(nextCityOp - lastCityOpRef.current) > 0.08 || p === 1) {
        lastCityOpRef.current = nextCityOp;
        setCityOpacity(nextCityOp);
      }

      if (Math.abs(p - lastProgressSentRef.current) > 0.04 || p === 1) {
        lastProgressSentRef.current = p;
        onOrbitProgress?.(0.52 + p * 0.48);
      }

      if (p >= 1 && advancedStageRef.current !== 'arena') {
        advancedStageRef.current = 'arena';
        onStageAdvance?.('arena');
      }
      return;
    }

    if (stage === 'arena') {
      // Smooth initial settle into heroic oval bowl reveal, then let OrbitControls own user drag
      if (stageTimeRef.current < 1.1 && controlsRef.current) {
        const lerpAmt = 1 - Math.exp(-4.5 * dt);
        camera.position.lerp(ARENA_HOME_POS, lerpAmt);
        controlsRef.current.target.lerp(ARENA_HOME_TARGET, lerpAmt);
        controlsRef.current.update();
      }
      if (persp.isPerspectiveCamera && Math.abs(persp.fov - 46) > 0.1) {
        persp.fov = THREE.MathUtils.lerp(persp.fov, 46, 1 - Math.exp(-5 * dt));
        persp.updateProjectionMatrix();
      }
      return;
    }

    if (stage === 'section') {
      tmpTarget.set(...sectionPose.target);
      tmpPos.set(...sectionPose.pos);
      // Scale distance from section target by sectionZoom (>1 zooms out while staying cleanly BELOW the scoreboard)
      tmpDir.copy(tmpPos).sub(tmpTarget).multiplyScalar(sectionZoom);
      tmpPos.copy(tmpTarget).add(tmpDir);
      tmpPos.y = Math.min(tmpPos.y, 11.4);
      const lerpAmt = 1 - Math.exp(-4.8 * dt);
      camera.position.lerp(tmpPos, lerpAmt);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(tmpTarget, lerpAmt);
        controlsRef.current.update();
      } else {
        camera.lookAt(tmpTarget);
      }
      if (persp.isPerspectiveCamera) {
        const targetFov = THREE.MathUtils.clamp(48 + (sectionZoom - 1) * 20, 42, 68);
        persp.fov = THREE.MathUtils.lerp(persp.fov, targetFov, lerpAmt);
        persp.updateProjectionMatrix();
      }
      return;
    }

    if (stage === 'seat') {
      tmpPos.set(...seatPose.pos);
      tmpTarget.set(...seatPose.target);

      const lerpAmt = 1 - Math.exp(-6.5 * dt);
      camera.position.lerp(tmpPos, lerpAmt);

      // Smooth pointer drag look-around around the base seat sightline
      lookYawRef.current = THREE.MathUtils.lerp(lookYawRef.current, targetYawRef.current, lerpAmt);
      lookPitchRef.current = THREE.MathUtils.lerp(
        lookPitchRef.current,
        targetPitchRef.current,
        lerpAmt
      );

      tmpDir.copy(tmpTarget).sub(camera.position).normalize();
      const baseYaw = Math.atan2(tmpDir.x, tmpDir.z);
      const basePitch = Math.asin(THREE.MathUtils.clamp(tmpDir.y, -0.95, 0.95));

      tmpEuler.set(basePitch + lookPitchRef.current, baseYaw + lookYawRef.current, 0, 'YXZ');
      tmpDir.set(0, 0, 1).applyEuler(tmpEuler);
      camera.lookAt(
        camera.position.x + tmpDir.x * 20,
        camera.position.y + tmpDir.y * 20,
        camera.position.z + tmpDir.z * 20
      );

      if (persp.isPerspectiveCamera) {
        persp.fov = THREE.MathUtils.lerp(persp.fov, targetFovRef.current, lerpAmt);
        persp.updateProjectionMatrix();
      }
      return;
    }

    if (stage === 'checkout') {
      // Slow cinematic low-angle orbit over the glowing blue basketball court behind checkout ticket
      const angle = state.clock.elapsedTime * 0.14 + 0.7;
      tmpPos.set(Math.cos(angle) * 24, 9.5 + Math.sin(angle * 0.8) * 1.4, Math.sin(angle) * 18);
      camera.position.lerp(tmpPos, 1 - Math.exp(-2.8 * dt));
      camera.lookAt(0, 2.2, 0);
      if (persp.isPerspectiveCamera) {
        persp.fov = THREE.MathUtils.lerp(persp.fov, 44, 1 - Math.exp(-4 * dt));
        persp.updateProjectionMatrix();
      }
    }
  });

  const showEarth = stage === 'orbit' || earthOpacity > 0.02;
  const showCity = stage === 'city' || cityOpacity > 0.02;
  const showArena =
    stage === 'arena' ||
    stage === 'section' ||
    stage === 'seat' ||
    stage === 'checkout' ||
    (stage === 'city' && cityRoofOpen > 0.05);

  const bgColor =
    stage === 'orbit'
      ? '#01030b'
      : stage === 'city'
        ? '#03081a'
        : '#040a1f';

  return (
    <>
      <color attach="background" args={[bgColor]} />
      {stage === 'city' && <fog attach="fog" args={['#03081a', 140, 320]} />}
      {(stage === 'arena' || stage === 'section' || stage === 'seat' || stage === 'checkout') && (
        <fog attach="fog" args={['#050e2b', 62, 130]} />
      )}

      {/* Arena & global lighting */}
      <ambientLight intensity={stage === 'orbit' ? 0.35 : 0.72} color="#dce8ff" />
      <hemisphereLight args={['#a9c8ff', '#1b2747', stage === 'orbit' ? 0.25 : 0.85]} />
      <directionalLight
        position={[18, 38, 22]}
        intensity={stage === 'orbit' ? 0.8 : 1.75}
        color="#fff6e8"
      />
      <pointLight position={[0, 14, 0]} intensity={1.8} distance={56} color="#ffffff" />
      <pointLight position={[12, 8, 0]} intensity={1.2} distance={32} color="#66a6ff" />
      <pointLight position={[-12, 8, 0]} intensity={1.1} distance={32} color="#ff7f70" />

      {/* 1. Earth Orbit Scene (mounted only while visible to keep mobile VRAM low) */}
      {showEarth && <EarthOrbitScene visible opacity={earthOpacity} />}

      {/* 2. Night City + Splitting PARQUET Roof (mounted only while visible) */}
      {showCity && (
        <NightCityScene visible roofOpen={cityRoofOpen} cityOpacity={cityOpacity} />
      )}

      {/* 3. Interior Stadium Bowl + Court + Players + Audience */}
      {showArena && (
        <>
          <StadiumBowl
            selectedSectionId={selectedSectionId}
            selectedRow={selectedSeat?.row ?? 'H'}
            selectedSeatNumber={selectedSeat?.seatNumber ?? 5}
            slamDunkActive={slamDunkActive}
          />
          <InstancedAudience
            stage={stage}
            selectedSectionId={selectedSectionId}
            selectedSeat={selectedSeat}
            hoveredSeat={hoveredSeat}
            seats={seats}
            slamDunkActive={slamDunkActive}
            onSectionClick={onSectionClick}
            onSeatHover={onSeatHover}
            onSeatClick={onSeatClick}
          />
        </>
      )}

      {/* Interactive OrbitControls in `arena` stage — pan locked so arena stays centered & base never shows */}
      <OrbitControls
        ref={controlsRef}
        enabled={stage === 'arena'}
        enablePan={false}
        enableDamping
        dampingFactor={0.05}
        rotateSpeed={0.62}
        zoomSpeed={0.72}
        minDistance={16}
        maxDistance={48}
        minPolarAngle={0.34}
        maxPolarAngle={Math.PI * 0.36}
        target={[ARENA_HOME_TARGET.x, ARENA_HOME_TARGET.y, ARENA_HOME_TARGET.z]}
      />
    </>
  );
}

class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode; onError?: (reason?: string) => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onError?: (reason?: string) => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('[OLD AT NEW] 3D scene error:', error);
    this.props.onError?.(`3D renderer error: ${error?.message || 'Unknown error'}`);
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function ArenaCanvas(props: ArenaCanvasProps) {
  const { onWebGLUnavailable } = props;
  const lostTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (lostTimerRef.current !== null) {
        window.clearTimeout(lostTimerRef.current);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 h-full w-full bg-[#01030b]">
      <CanvasErrorBoundary onError={(reason) => onWebGLUnavailable?.(reason)}>
        <Canvas
          shadows={false}
          dpr={[1, 1.5]}
          camera={{ position: [-42, 42, 132], fov: 44, near: 0.25, far: 900 }}
          gl={{
            antialias: false,
            powerPreference: 'default',
            alpha: false,
            preserveDrawingBuffer: false,
            failIfMajorPerformanceCaveat: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            const handleLost = (e: Event) => {
              e.preventDefault();
              console.warn('[OLD AT NEW] WebGL context lost — waiting for restore');
              if (lostTimerRef.current !== null) window.clearTimeout(lostTimerRef.current);
              lostTimerRef.current = window.setTimeout(() => {
                onWebGLUnavailable?.('WebGL context was lost by the browser.');
              }, 1600);
            };
            const handleRestored = () => {
              console.info('[OLD AT NEW] WebGL context restored');
              if (lostTimerRef.current !== null) {
                window.clearTimeout(lostTimerRef.current);
                lostTimerRef.current = null;
              }
            };
            gl.domElement.addEventListener('webglcontextlost', handleLost, false);
            gl.domElement.addEventListener('webglcontextrestored', handleRestored, false);
          }}
        >
          <SceneController {...props} />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
