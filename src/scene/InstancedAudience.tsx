import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { AppStage, SeatRecord } from '../types/arena';
import {
  ARENA_ROWS,
  BASE_SECTIONS,
  LOWER_RX_INNER,
  LOWER_RX_OUTER,
  LOWER_RZ_INNER,
  LOWER_RZ_OUTER,
  LOWER_Y_BASE,
  LOWER_Y_TOP,
  UPPER_RX_INNER,
  UPPER_RX_OUTER,
  UPPER_RZ_INNER,
  UPPER_RZ_OUTER,
  UPPER_Y_BASE,
  UPPER_Y_TOP,
  getSeatWorldPosition,
  getSectionById,
  seededRandom,
} from '../lib/arenaGeometry';

export interface InstancedAudienceProps {
  stage: AppStage;
  selectedSectionId: string;
  selectedSeat: SeatRecord | null;
  hoveredSeat: SeatRecord | null;
  seats: SeatRecord[];
  slamDunkActive: boolean;
  onSectionClick: (sectionId: string) => void;
  onSeatHover: (seat: SeatRecord | null) => void;
  onSeatClick: (seat: SeatRecord) => void;
}

const FAN_COLORS = [
  '#0f2454', // navy
  '#0b4bff', // royal blue
  '#1f6bff', // electric blue
  '#e63946', // jersey red
  '#f2f5ff', // crisp white
  '#e5dec9', // warm cream
  '#232b3d', // charcoal
  '#d4a843', // vintage gold
  '#1c3879', // cobalt
  '#355c9e', // steel blue
];

const SKIN_COLORS = ['#f0c6a6', '#d8a27c', '#b47c55', '#8a5738', '#613c26', '#e3b28e'];

interface CrowdPerson {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  shirtColor: string;
  skinColor: string;
  sectionId: string | null;
  bouncePhase: number;
}

function createSectionHitGeometry(
  angleRad: number,
  arcSpanRad: number,
  rxInner: number,
  rzInner: number,
  rxOuter: number,
  rzOuter: number,
  yInner: number,
  yOuter: number
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const segments = 8;
  const positions: number[] = [];
  const indices: number[] = [];
  const usableArc = arcSpanRad * 0.88;
  const startA = angleRad - usableArc * 0.5;

  for (let i = 0; i <= segments; i++) {
    const a = startA + (i / segments) * usableArc;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    positions.push(cos * rxInner, yInner, sin * rzInner);
    positions.push(cos * rxOuter, yOuter, sin * rzOuter);
    if (i < segments) {
      const k = i * 2;
      indices.push(k, k + 2, k + 1);
      indices.push(k + 1, k + 2, k + 3);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function InstancedAudience({
  stage,
  selectedSectionId,
  selectedSeat,
  hoveredSeat,
  seats,
  slamDunkActive,
  onSectionClick,
  onSeatHover,
  onSeatClick,
}: InstancedAudienceProps) {
  const { gl } = useThree();
  const [hoveredSectionId, setHoveredSectionId] = useState<string | null>(null);

  // Build full deterministic crowd for lower & upper bowls
  const { lowerCrowd, upperCrowd, cameraFlashes } = useMemo(() => {
    const rand = seededRandom(8842);
    const lower: CrowdPerson[] = [];
    const upper: CrowdPerson[] = [];

    // Lower bowl crowd tied to real section IDs so we can clear the focused section cleanly
    for (const sec of BASE_SECTIONS) {
      for (let r = 0; r < ARENA_ROWS.length; r++) {
        const tRow = r / Math.max(1, ARENA_ROWS.length - 1);
        const rx = LOWER_RX_INNER + 0.9 + tRow * (LOWER_RX_OUTER - LOWER_RX_INNER - 2.8);
        const rz = LOWER_RZ_INNER + 0.9 + tRow * (LOWER_RZ_OUTER - LOWER_RZ_INNER - 2.8);
        const y = LOWER_Y_BASE + tRow * (LOWER_Y_TOP - LOWER_Y_BASE) - 0.14;

        for (let s = 1; s <= 16; s++) {
          // Leave ~14% natural empty seats for realism
          if (rand() < 0.14) continue;
          const usableArc = sec.arcSpanRad * 0.78;
          const tSeat = (s - 1) / 15 - 0.5;
          const angle = sec.angleRad + tSeat * usableArc + (rand() - 0.5) * 0.012;
          const x = Math.cos(angle) * (rx + (rand() - 0.5) * 0.16);
          const z = Math.sin(angle) * (rz + (rand() - 0.5) * 0.16);
          lower.push({
            x,
            y,
            z,
            yaw: -angle + Math.PI / 2 + (rand() - 0.5) * 0.25,
            scale: 0.86 + rand() * 0.2,
            shirtColor: FAN_COLORS[Math.floor(rand() * FAN_COLORS.length)],
            skinColor: SKIN_COLORS[Math.floor(rand() * SKIN_COLORS.length)],
            sectionId: sec.id,
            bouncePhase: rand() * Math.PI * 2,
          });
        }
      }
    }

    // Upper bowl crowd (strictly clamped inside upper bowl so zero fans poke past the rim)
    for (let r = 0; r < 7; r++) {
      const tRow = r / 6;
      const rx = UPPER_RX_INNER + 1.4 + tRow * (UPPER_RX_OUTER - UPPER_RX_INNER - 4.0);
      const rz = UPPER_RZ_INNER + 1.4 + tRow * (UPPER_RZ_OUTER - UPPER_RZ_INNER - 4.0);
      const y = UPPER_Y_BASE + tRow * (UPPER_Y_TOP - UPPER_Y_BASE) - 0.22;
      const count = 128;
      for (let i = 0; i < count; i++) {
        if (rand() < 0.14) continue;
        const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.02;
        upper.push({
          x: Math.cos(a) * rx,
          y,
          z: Math.sin(a) * rz,
          yaw: -a + Math.PI / 2 + (rand() - 0.5) * 0.28,
          scale: 0.82 + rand() * 0.2,
          shirtColor: FAN_COLORS[Math.floor(rand() * FAN_COLORS.length)],
          skinColor: SKIN_COLORS[Math.floor(rand() * SKIN_COLORS.length)],
          sectionId: null,
          bouncePhase: rand() * Math.PI * 2,
        });
      }
    }

    // Camera flash sparks across the bowls during slam dunk
    const flashes = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) {
      const isUpper = rand() < 0.45;
      const a = rand() * Math.PI * 2;
      const t = rand();
      const rx = isUpper
        ? UPPER_RX_INNER + t * (UPPER_RX_OUTER - UPPER_RX_INNER)
        : LOWER_RX_INNER + t * (LOWER_RX_OUTER - LOWER_RX_INNER);
      const rz = isUpper
        ? UPPER_RZ_INNER + t * (UPPER_RZ_OUTER - UPPER_RZ_INNER)
        : LOWER_RZ_INNER + t * (LOWER_RZ_OUTER - LOWER_RZ_INNER);
      const y = isUpper
        ? UPPER_Y_BASE + t * (UPPER_Y_TOP - UPPER_Y_BASE) + 1.1
        : LOWER_Y_BASE + t * (LOWER_Y_TOP - LOWER_Y_BASE) + 1.0;
      flashes[i * 3] = Math.cos(a) * rx;
      flashes[i * 3 + 1] = y;
      flashes[i * 3 + 2] = Math.sin(a) * rz;
    }

    return { lowerCrowd: lower, upperCrowd: upper, cameraFlashes: flashes };
  }, []);

  // Filter out the focused section's crowd during `section` stage so interactive seats shine cleanly
  const visibleCrowd = useMemo(() => {
    const filteredLower =
      stage === 'section'
        ? lowerCrowd.filter((p) => p.sectionId !== selectedSectionId)
        : lowerCrowd;
    return [...filteredLower, ...upperCrowd];
  }, [lowerCrowd, upperCrowd, stage, selectedSectionId]);

  const torsoMeshRef = useRef<THREE.InstancedMesh>(null);
  const headMeshRef = useRef<THREE.InstancedMesh>(null);
  const flashPointsRef = useRef<THREE.Points>(null);

  const flashGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(cameraFlashes, 3));
    return g;
  }, [cameraFlashes]);

  useEffect(() => {
    if (!torsoMeshRef.current || !headMeshRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < visibleCrowd.length; i++) {
      const p = visibleCrowd[i];
      // Torso
      dummy.position.set(p.x, p.y + 0.56 * p.scale, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(0.46 * p.scale, 0.62 * p.scale, 0.28 * p.scale);
      dummy.updateMatrix();
      torsoMeshRef.current.setMatrixAt(i, dummy.matrix);
      color.set(p.shirtColor);
      torsoMeshRef.current.setColorAt(i, color);

      // Head
      dummy.position.set(p.x, p.y + 1.02 * p.scale, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(0.19 * p.scale, 0.22 * p.scale, 0.19 * p.scale);
      dummy.updateMatrix();
      headMeshRef.current.setMatrixAt(i, dummy.matrix);
      color.set(p.skinColor);
      headMeshRef.current.setColorAt(i, color);
    }

    torsoMeshRef.current.instanceMatrix.needsUpdate = true;
    headMeshRef.current.instanceMatrix.needsUpdate = true;
    if (torsoMeshRef.current.instanceColor) torsoMeshRef.current.instanceColor.needsUpdate = true;
    if (headMeshRef.current.instanceColor) headMeshRef.current.instanceColor.needsUpdate = true;
  }, [visibleCrowd]);

  // Cursor pointer management when hovering seats or sections
  useEffect(() => {
    const isHovering = (stage === 'arena' && hoveredSectionId) || (stage === 'section' && hoveredSeat);
    gl.domElement.style.cursor = isHovering ? 'pointer' : 'auto';
    return () => {
      gl.domElement.style.cursor = 'auto';
    };
  }, [stage, hoveredSectionId, hoveredSeat, gl]);

  // Precompute section hit-zone geometries for `arena` stage
  const sectionHitZones = useMemo(
    () =>
      BASE_SECTIONS.map((s) => ({
        id: s.id,
        geometry: createSectionHitGeometry(
          s.angleRad,
          s.arcSpanRad,
          LOWER_RX_INNER - 0.1,
          LOWER_RZ_INNER - 0.1,
          LOWER_RX_OUTER + 0.1,
          LOWER_RZ_OUTER + 0.1,
          LOWER_Y_BASE + 0.35,
          LOWER_Y_TOP + 0.35
        ),
      })),
    []
  );

  // Seats belonging to the focused section (for `section` stage interactive picking)
  const sectionSeats = useMemo(
    () => seats.filter((s) => s.sectionId === selectedSectionId),
    [seats, selectedSectionId]
  );

  // Foreground cheering silhouettes in the row immediately in front of the user in `seat` POV
  const foregroundFans = useMemo(() => {
    if (stage !== 'seat' || !selectedSeat) return [];
    const frontRowIdx = Math.max(0, selectedSeat.rowIndex - 1);
    if (selectedSeat.rowIndex === 0) return [];
    const rand = seededRandom(selectedSeat.seatNumber * 31 + selectedSeat.rowIndex * 97);
    const items: {
      key: string;
      x: number;
      y: number;
      z: number;
      yaw: number;
      shirt: string;
      skin: string;
      cheers: boolean;
    }[] = [];

    for (let deltaSeat = -2; deltaSeat <= 2; deltaSeat++) {
      const sNum = selectedSeat.seatNumber + deltaSeat;
      if (sNum < 1 || sNum > 16) continue;
      // Leave small natural sightline gap directly ahead occasionally
      if (deltaSeat === 0 && rand() < 0.35) continue;
      const pos = getSeatWorldPosition(selectedSectionId, frontRowIdx, sNum);
      items.push({
        key: `${selectedSectionId}-${frontRowIdx}-${sNum}`,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        yaw: -pos.angle + Math.PI / 2,
        shirt: FAN_COLORS[Math.floor(rand() * FAN_COLORS.length)],
        skin: SKIN_COLORS[Math.floor(rand() * SKIN_COLORS.length)],
        cheers: Math.abs(deltaSeat) >= 1 && rand() < 0.72,
      });
    }
    return items;
  }, [stage, selectedSeat, selectedSectionId]);

  const cheeringArmsRef = useRef<THREE.Group>(null);
  const crowdAnimDummy = useMemo(() => new THREE.Object3D(), []);
  const crowdTickRef = useRef(0);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;

    // Twinkle camera flashes across opposite bowl during slam dunk
    if (flashPointsRef.current) {
      const mat = flashPointsRef.current.material as THREE.PointsMaterial;
      if (slamDunkActive) {
        const pulse = Math.abs(Math.sin(t * 11.5)) * 0.78 + 0.14;
        mat.opacity = pulse;
      } else {
        mat.opacity = 0;
      }
    }

    // Living subtle stadium wave & breathing bob on foreground fans (always alive, boosted on slam dunk)
    if (cheeringArmsRef.current) {
      if (slamDunkActive) {
        cheeringArmsRef.current.position.y = Math.abs(Math.sin(t * 7.2)) * 0.16;
      } else {
        cheeringArmsRef.current.position.y = Math.sin(t * 1.9) * 0.025;
      }
    }

    // Living stadium bowl crowd ripple (throttled ~18fps so mobile stays silky-smooth)
    crowdTickRef.current += delta;
    if (
      crowdTickRef.current > 0.055 &&
      torsoMeshRef.current &&
      headMeshRef.current &&
      visibleCrowd.length > 0 &&
      (stage === 'arena' || stage === 'section' || stage === 'seat')
    ) {
      crowdTickRef.current = 0;
      const amp = slamDunkActive ? 0.09 : 0.022;
      const freq = slamDunkActive ? 5.8 : 1.6;
      for (let i = 0; i < visibleCrowd.length; i += 2) {
        const p = visibleCrowd[i];
        const wave = Math.sin(t * freq + p.bouncePhase) * amp;

        crowdAnimDummy.position.set(p.x, p.y + 0.56 * p.scale + wave, p.z);
        crowdAnimDummy.rotation.set(0, p.yaw, 0);
        crowdAnimDummy.scale.set(0.46 * p.scale, 0.62 * p.scale, 0.28 * p.scale);
        crowdAnimDummy.updateMatrix();
        torsoMeshRef.current.setMatrixAt(i, crowdAnimDummy.matrix);

        crowdAnimDummy.position.set(p.x, p.y + 1.02 * p.scale + wave, p.z);
        crowdAnimDummy.rotation.set(0, p.yaw, 0);
        crowdAnimDummy.scale.set(0.19 * p.scale, 0.22 * p.scale, 0.19 * p.scale);
        crowdAnimDummy.updateMatrix();
        headMeshRef.current.setMatrixAt(i, crowdAnimDummy.matrix);
      }
      torsoMeshRef.current.instanceMatrix.needsUpdate = true;
      headMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const activeSection = getSectionById(selectedSectionId);

  return (
    <group>
      {/* Optimized InstancedMesh audience throughout lower & upper bowls */}
      <instancedMesh
        key={`torso-${visibleCrowd.length}`}
        ref={torsoMeshRef}
        args={[undefined, undefined, visibleCrowd.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.8} metalness={0.05} />
      </instancedMesh>
      <instancedMesh
        key={`head-${visibleCrowd.length}`}
        ref={headMeshRef}
        args={[undefined, undefined, visibleCrowd.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.5, 8, 8]} />
        <meshStandardMaterial roughness={0.72} />
      </instancedMesh>

      {/* Camera flash sparks twinkling across the bowl during slam dunk */}
      <points ref={flashPointsRef} geometry={flashGeo}>
        <pointsMaterial
          color="#eaf4ff"
          size={1.05}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* Clickable section hit-zones ONLY during `arena` stage */}
      {stage === 'arena' &&
        sectionHitZones.map((zone) => {
          const isHovered = hoveredSectionId === zone.id;
          const isSelected = selectedSectionId === zone.id;
          return (
            <mesh
              key={zone.id}
              geometry={zone.geometry}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredSectionId(zone.id);
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                setHoveredSectionId((prev) => (prev === zone.id ? null : prev));
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSectionClick(zone.id);
              }}
            >
              <meshBasicMaterial
                color={isHovered ? '#52b8ff' : '#0b4bff'}
                transparent
                opacity={isHovered ? 0.34 : isSelected ? 0.14 : 0.01}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          );
        })}

      {/* Individual selectable 3D seats ONLY inside focused section when `stage === 'section'` */}
      {stage === 'section' && (
        <group name={`selectable-seats-${activeSection.id}`}>
          {sectionSeats.map((seat) => {
            const pos = getSeatWorldPosition(seat.sectionId, seat.rowIndex, seat.seatNumber);
            const isReserved = seat.status === 'reserved';
            const isHovered = hoveredSeat?.id === seat.id;
            const isSelected = selectedSeat?.id === seat.id;
            const isVipRow = seat.rowIndex <= 2; // Rows A-C court-front VIP tier
            const isMidRow = seat.rowIndex >= 3 && seat.rowIndex <= 6; // Rows D-G prime mid

            const tierColor = isVipRow ? '#38bdf8' : isMidRow ? '#1d6bff' : '#0b4bff';
            const glowColor = isVipRow ? '#38bdf8' : isMidRow ? '#3b82ff' : '#2563eb';
            const seatColor = isReserved ? '#2a3345' : tierColor;

            const emissive = isReserved ? '#000000' : glowColor;
            const emissivePower = isReserved
              ? 0
              : isSelected
                ? 1.65
                : isHovered
                  ? 1.25
                  : isVipRow
                    ? 0.28
                    : 0.18;

            const liftY = isHovered ? 0.18 : isSelected ? 0.22 : 0;

            return (
              <group
                key={seat.id}
                position={[pos.x, pos.y + 0.34 + liftY, pos.z]}
                rotation={[0, -pos.angle + Math.PI / 2, 0]}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  if (!isReserved) onSeatHover(seat);
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  if (hoveredSeat?.id === seat.id) onSeatHover(null);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isReserved) onSeatClick(seat);
                }}
              >
                {/* Seat cushion pan — illuminated in its own tier color when active */}
                <mesh position={[0, 0, 0.08]}>
                  <boxGeometry args={[0.5, 0.11, 0.44]} />
                  <meshStandardMaterial
                    color={seatColor}
                    emissive={emissive}
                    emissiveIntensity={emissivePower}
                    roughness={isSelected || isHovered ? 0.22 : 0.36}
                    metalness={0.22}
                  />
                </mesh>
                {/* Curved padded seat backrest — illuminated in its own tier color */}
                <mesh position={[0, 0.28, -0.14]} rotation={[-0.12, 0, 0]}>
                  <boxGeometry args={[0.5, 0.54, 0.1]} />
                  <meshStandardMaterial
                    color={seatColor}
                    emissive={emissive}
                    emissiveIntensity={emissivePower}
                    roughness={isSelected || isHovered ? 0.22 : 0.34}
                    metalness={0.22}
                  />
                </mesh>
                {/* Left & Right armrests */}
                <mesh position={[-0.27, 0.16, 0.05]}>
                  <boxGeometry args={[0.045, 0.06, 0.36]} />
                  <meshStandardMaterial
                    color={isSelected || isHovered ? glowColor : '#0b1224'}
                    emissive={isSelected || isHovered ? glowColor : '#000000'}
                    emissiveIntensity={isSelected || isHovered ? 0.9 : 0}
                    roughness={0.45}
                    metalness={0.4}
                  />
                </mesh>
                <mesh position={[0.27, 0.16, 0.05]}>
                  <boxGeometry args={[0.045, 0.06, 0.36]} />
                  <meshStandardMaterial
                    color={isSelected || isHovered ? glowColor : '#0b1224'}
                    emissive={isSelected || isHovered ? glowColor : '#000000'}
                    emissiveIntensity={isSelected || isHovered ? 0.9 : 0}
                    roughness={0.45}
                    metalness={0.4}
                  />
                </mesh>
                {/* Sleek same-color glowing ring halo underneath seat + subtle rim strip on headrest */}
                {(isSelected || isHovered) && (
                  <>
                    <mesh position={[0, -0.09, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
                      <ringGeometry args={[0.31, 0.44, 24]} />
                      <meshBasicMaterial
                        color={glowColor}
                        transparent
                        opacity={isSelected ? 0.92 : 0.72}
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                    <mesh position={[0, 0.56, -0.175]} rotation={[-0.12, 0, 0]}>
                      <boxGeometry args={[0.52, 0.045, 0.115]} />
                      <meshBasicMaterial color={glowColor} />
                    </mesh>
                  </>
                )}
              </group>
            );
          })}
        </group>
      )}

      {/* Foreground cheering silhouettes in `seat` POV (row immediately in front of camera) */}
      {stage === 'seat' && foregroundFans.length > 0 && (
        <group ref={cheeringArmsRef}>
          {foregroundFans.map((fan, fi) => {
            const wearsCap = fi % 3 === 0;
            const holdsPhone = slamDunkActive && fan.cheers && fi % 2 === 1;
            const hairColor = fi % 4 === 0 ? '#111013' : fi % 4 === 1 ? '#2c1e16' : fi % 4 === 2 ? '#0b256e' : '#3a2a1e';
            const capColor = fi % 2 === 0 ? '#0b4bff' : '#e5252f';

            return (
              <group key={fan.key} position={[fan.x, fan.y, fan.z]} rotation={[0, fan.yaw, 0]}>
                {/* Sculpted torso / hoodie / jersey */}
                <mesh position={[0, 0.52, 0]}>
                  <boxGeometry args={[0.52, 0.68, 0.28]} />
                  <meshStandardMaterial color={fan.shirt} roughness={0.82} />
                </mesh>
                {/* Rounded shoulders */}
                <mesh position={[-0.26, 0.8, 0]}>
                  <sphereGeometry args={[0.11, 10, 10]} />
                  <meshStandardMaterial color={fan.shirt} roughness={0.82} />
                </mesh>
                <mesh position={[0.26, 0.8, 0]}>
                  <sphereGeometry args={[0.11, 10, 10]} />
                  <meshStandardMaterial color={fan.shirt} roughness={0.82} />
                </mesh>
                {/* Neck */}
                <mesh position={[0, 0.9, 0]}>
                  <cylinderGeometry args={[0.068, 0.082, 0.14, 10]} />
                  <meshStandardMaterial color={fan.skin} roughness={0.75} />
                </mesh>
                {/* Head + Hair or Baseball Cap */}
                <group position={[0, 1.07, 0]}>
                  <mesh>
                    <sphereGeometry args={[0.155, 12, 12]} />
                    <meshStandardMaterial color={fan.skin} roughness={0.72} />
                  </mesh>
                  {wearsCap ? (
                    <group>
                      <mesh position={[0, 0.055, 0]}>
                        <sphereGeometry args={[0.16, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
                        <meshStandardMaterial color={capColor} roughness={0.7} />
                      </mesh>
                      {/* Cap brim facing toward court */}
                      <mesh position={[0, 0.04, 0.15]} rotation={[0.14, 0, 0]}>
                        <boxGeometry args={[0.22, 0.02, 0.15]} />
                        <meshStandardMaterial color={capColor} roughness={0.7} />
                      </mesh>
                    </group>
                  ) : (
                    <mesh position={[0, 0.05, -0.02]}>
                      <sphereGeometry args={[0.156, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
                      <meshStandardMaterial color={hairColor} roughness={0.9} />
                    </mesh>
                  )}
                </group>

                {/* Raised cheering articulated arms + phone flashlights during SLAM DUNK */}
                {slamDunkActive && fan.cheers && (
                  <>
                    <group position={[-0.31, 0.84, 0]} rotation={[0.15, 0, 0.28]}>
                      <mesh position={[0, 0.22, 0]}>
                        <capsuleGeometry args={[0.056, 0.34, 4, 8]} />
                        <meshStandardMaterial color={fan.shirt} roughness={0.82} />
                      </mesh>
                      <mesh position={[0, 0.46, 0]}>
                        <capsuleGeometry args={[0.048, 0.22, 4, 8]} />
                        <meshStandardMaterial color={fan.skin} roughness={0.75} />
                      </mesh>
                      <mesh position={[0, 0.62, 0]}>
                        <sphereGeometry args={[0.055, 8, 8]} />
                        <meshStandardMaterial color={fan.skin} roughness={0.72} />
                      </mesh>
                    </group>
                    <group position={[0.31, 0.84, 0]} rotation={[0.12, 0, -0.26]}>
                      <mesh position={[0, 0.22, 0]}>
                        <capsuleGeometry args={[0.056, 0.34, 4, 8]} />
                        <meshStandardMaterial color={fan.shirt} roughness={0.82} />
                      </mesh>
                      <mesh position={[0, 0.46, 0]}>
                        <capsuleGeometry args={[0.048, 0.22, 4, 8]} />
                        <meshStandardMaterial color={fan.skin} roughness={0.75} />
                      </mesh>
                      <mesh position={[0, 0.62, 0]}>
                        <sphereGeometry args={[0.055, 8, 8]} />
                        <meshStandardMaterial color={fan.skin} roughness={0.72} />
                      </mesh>
                      {holdsPhone && (
                        <group position={[0, 0.72, 0.04]}>
                          <mesh>
                            <boxGeometry args={[0.09, 0.15, 0.018]} />
                            <meshBasicMaterial color="#e0f2fe" />
                          </mesh>
                        </group>
                      )}
                    </group>
                  </>
                )}
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
}
