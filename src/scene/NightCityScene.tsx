import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createArenaRoofTexture,
  createCityFacadeTexture,
  createCityGroundTexture,
} from '../lib/ticketTextures';
import {
  UPPER_RX_OUTER,
  UPPER_RZ_OUTER,
  UPPER_Y_TOP,
  seededRandom,
} from '../lib/arenaGeometry';

export interface NightCitySceneProps {
  /** Whether the city skyline & exterior stadium shell are rendered */
  visible: boolean;
  /** 0 = roof closed atop stadium, 1 = roof fully split/faded open into arena */
  roofOpen?: number;
  /** 0..1 opacity for seamless crossfade into interior arena */
  cityOpacity?: number;
}

const BUILDING_COUNT = 260;

interface BuildingData {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  yaw: number;
  color: string;
  hasBeacon: boolean;
}

export function NightCityScene({
  visible,
  roofOpen = 0,
  cityOpacity = 1,
}: NightCitySceneProps) {
  const buildingsRef = useRef<THREE.InstancedMesh>(null);
  const beaconsRef = useRef<THREE.InstancedMesh>(null);

  const roofTexture = useMemo(() => createArenaRoofTexture(), []);
  const facadeTexture = useMemo(() => createCityFacadeTexture(), []);
  const groundTexture = useMemo(() => createCityGroundTexture(), []);

  const buildings = useMemo<BuildingData[]>(() => {
    const rand = seededRandom(5512);
    const list: BuildingData[] = [];
    const palette = ['#8fb3ff', '#b5ccff', '#c9d7f5', '#ffd7a1', '#99b8ff'];

    for (let i = 0; i < BUILDING_COUNT; i++) {
      // Distribute in rings around the stadium plaza so downtown frames the oval cleanly
      const angle = rand() * Math.PI * 2;
      const ring = rand();
      const baseDist = ring < 0.35 ? 68 + rand() * 34 : 102 + rand() * 115;
      const x = Math.cos(angle) * baseDist * 1.12;
      const z = Math.sin(angle) * baseDist * 0.96;

      // Avoid clipping directly into the stadium outer shell
      const normEllip = Math.hypot(x / (UPPER_RX_OUTER + 14), z / (UPPER_RZ_OUTER + 14));
      if (normEllip < 1.0) continue;

      const w = 6 + rand() * 11;
      const d = 6 + rand() * 11;
      const h = ring < 0.35 ? 16 + rand() * 44 : 10 + rand() * 30;
      list.push({
        x,
        z,
        w,
        d,
        h,
        yaw: Math.floor(rand() * 4) * (Math.PI / 2) + (rand() - 0.5) * 0.14,
        color: palette[Math.floor(rand() * palette.length)],
        hasBeacon: h > 36 && rand() < 0.7,
      });
    }
    return list;
  }, []);

  const beaconList = useMemo(() => buildings.filter((b) => b.hasBeacon), [buildings]);

  useEffect(() => {
    if (!buildingsRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    buildings.forEach((b, i) => {
      dummy.position.set(b.x, b.h * 0.5 - 0.5, b.z);
      dummy.rotation.set(0, b.yaw, 0);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.updateMatrix();
      buildingsRef.current!.setMatrixAt(i, dummy.matrix);
      color.set(b.color);
      buildingsRef.current!.setColorAt(i, color);
    });
    buildingsRef.current.instanceMatrix.needsUpdate = true;
    if (buildingsRef.current.instanceColor) {
      buildingsRef.current.instanceColor.needsUpdate = true;
    }
  }, [buildings]);

  useEffect(() => {
    if (!beaconsRef.current) return;
    const dummy = new THREE.Object3D();
    beaconList.forEach((b, i) => {
      dummy.position.set(b.x, b.h + 0.4, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      beaconsRef.current!.setMatrixAt(i, dummy.matrix);
    });
    beaconsRef.current.instanceMatrix.needsUpdate = true;
  }, [beaconList]);

  // Subtle beacon pulsing
  const beaconMatRef = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (!visible) return;
    if (beaconMatRef.current) {
      const pulse = 0.65 + Math.sin(clock.elapsedTime * 3.2) * 0.35;
      beaconMatRef.current.opacity = pulse * cityOpacity;
    }
  });

  if (!visible && cityOpacity <= 0.01) return null;

  const exteriorScaleX = (UPPER_RX_OUTER + 5.5) / 50;
  const exteriorScaleZ = (UPPER_RZ_OUTER + 5.5) / 50;
  const roofAlpha = Math.max(0, 1 - roofOpen * 1.15) * cityOpacity;
  const roofSlide = roofOpen * 38;

  // Ribbed vertical exterior facade columns around the oval stadium
  const ribs = useMemo(() => {
    const arr: { x: number; z: number; angle: number }[] = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      arr.push({
        x: Math.cos(a) * (UPPER_RX_OUTER + 4.8),
        z: Math.sin(a) * (UPPER_RZ_OUTER + 4.8),
        angle: -a,
      });
    }
    return arr;
  }, []);

  return (
    <group>
      {/* Glowing radial arterial road & plaza ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]}>
        <planeGeometry args={[460, 460]} />
        <meshBasicMaterial
          map={groundTexture}
          transparent
          opacity={cityOpacity}
          depthWrite={false}
        />
      </mesh>

      {/* Instanced downtown skyscrapers with dark glass window facades */}
      <instancedMesh
        ref={buildingsRef}
        args={[undefined, undefined, buildings.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={facadeTexture}
          emissiveMap={facadeTexture}
          emissive="#ffcf88"
          emissiveIntensity={1.1}
          roughness={0.45}
          metalness={0.5}
          transparent
          opacity={cityOpacity}
        />
      </instancedMesh>

      {/* Skyscraper roof red beacon lights */}
      {beaconList.length > 0 && (
        <instancedMesh
          ref={beaconsRef}
          args={[undefined, undefined, beaconList.length]}
          frustumCulled={false}
        >
          <sphereGeometry args={[0.55, 8, 8]} />
          <meshBasicMaterial
            ref={beaconMatRef}
            color="#ff3b30"
            transparent
            opacity={0.9 * cityOpacity}
          />
        </instancedMesh>
      )}

      {/* Concentric glowing white & electric-blue stadium plaza promenade rings */}
      <group position={[0, -0.15, 0]} scale={[exteriorScaleX, 1, exteriorScaleZ]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[52, 54.4, 72]} />
          <meshBasicMaterial
            color="#ffffff"
            transparent
            opacity={0.72 * cityOpacity}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
          <ringGeometry args={[56.5, 58.2, 72]} />
          <meshBasicMaterial
            color="#0b4bff"
            transparent
            opacity={0.75 * cityOpacity}
          />
        </mesh>
      </group>

      {/* Oval stadium exterior ribbed facade shell */}
      <group scale={[exteriorScaleX, 1, exteriorScaleZ]}>
        <mesh position={[0, UPPER_Y_TOP * 0.5 + 0.5, 0]}>
          <cylinderGeometry args={[50, 47.5, UPPER_Y_TOP + 2, 64, 1, true]} />
          <meshStandardMaterial
            color="#081434"
            roughness={0.4}
            metalness={0.65}
            side={THREE.DoubleSide}
            transparent
            opacity={0.92 * cityOpacity}
          />
        </mesh>

        {/* Electric-blue illuminated exterior accent bands */}
        <mesh position={[0, UPPER_Y_TOP + 1.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[50.1, 0.42, 12, 72]} />
          <meshBasicMaterial color="#1f75ff" transparent opacity={0.95 * cityOpacity} />
        </mesh>
        <mesh position={[0, UPPER_Y_TOP * 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[48.9, 0.3, 10, 72]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.6 * cityOpacity} />
        </mesh>
      </group>

      {/* Vertical structural facade ribs */}
      {ribs.map((rib, idx) => (
        <mesh
          key={idx}
          position={[rib.x, UPPER_Y_TOP * 0.5 + 0.5, rib.z]}
          rotation={[0, rib.angle, 0]}
        >
          <boxGeometry args={[0.9, UPPER_Y_TOP + 2.2, 1.3]} />
          <meshStandardMaterial
            color="#10255a"
            emissive="#0b4bff"
            emissiveIntensity={idx % 2 === 0 ? 0.45 : 0.12}
            roughness={0.45}
            metalness={0.6}
            transparent
            opacity={cityOpacity}
          />
        </mesh>
      ))}

      {/* Iconic blue-and-white diagonal-striped PARQUET stadium roof (splits open as camera dives inside) */}
      {roofAlpha > 0.02 && (
        <group position={[0, UPPER_Y_TOP + 2.8, 0]}>
          {/* Left half of roof */}
          <group position={[-roofSlide, roofOpen * 8, 0]}>
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[exteriorScaleX, exteriorScaleZ, 1]}
            >
              <circleGeometry args={[50.6, 64, Math.PI / 2, Math.PI]} />
              <meshBasicMaterial
                map={roofTexture}
                transparent
                opacity={roofAlpha}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>

          {/* Right half of roof */}
          <group position={[roofSlide, roofOpen * 8, 0]}>
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[exteriorScaleX, exteriorScaleZ, 1]}
            >
              <circleGeometry args={[50.6, 64, -Math.PI / 2, Math.PI]} />
              <meshBasicMaterial
                map={roofTexture}
                transparent
                opacity={roofAlpha}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}
