import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createBowlWordmarkTexture,
  createCourtTexture,
  createGlowSpriteTexture,
  createRibbonTexture,
  createScoreboardTexture,
} from '../lib/ticketTextures';
import {
  APRON_LENGTH,
  APRON_WIDTH,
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
} from '../lib/arenaGeometry';

export interface StadiumBowlProps {
  selectedSectionId: string;
  selectedRow?: string;
  selectedSeatNumber?: number;
  slamDunkActive: boolean;
}

interface PlayerConfig {
  id: string;
  number: string;
  team: 'OLD' | 'NEW';
  x: number;
  z: number;
  yaw: number;
  pose: 'dribble' | 'defend' | 'sprint' | 'watch' | 'dunker';
  skin: string;
  hair: string;
  headband?: boolean;
  height: number;
}

const PLAYERS: PlayerConfig[] = [
  // OLD team (White / Red) — hero #23 is the dunker
  { id: 'old-23', number: '23', team: 'OLD', x: 6.2, z: 0.4, yaw: Math.PI / 2, pose: 'dunker', skin: '#7a4b32', hair: '#161210', headband: true, height: 1.07 },
  { id: 'old-10', number: '10', team: 'OLD', x: -1.8, z: -4.2, yaw: 0.9, pose: 'sprint', skin: '#d8a682', hair: '#2c1e16', height: 0.99 },
  { id: 'old-7',  number: '7',  team: 'OLD', x: 2.8, z: 4.8, yaw: 1.4, pose: 'watch', skin: '#5c3824', hair: '#141110', headband: true, height: 1.03 },
  { id: 'old-33', number: '33', team: 'OLD', x: -6.4, z: 1.9, yaw: 0.5, pose: 'dribble', skin: '#9d6a49', hair: '#1a1412', height: 1.08 },
  { id: 'old-14', number: '14', team: 'OLD', x: 8.6, z: -4.6, yaw: 2.1, pose: 'watch', skin: '#e0b494', hair: '#3d2a1c', height: 0.98 },
  // NEW team (Royal Blue / Gold)
  { id: 'new-3',  number: '3',  team: 'NEW', x: 10.6, z: 0.9, yaw: -Math.PI / 2, pose: 'defend', skin: '#6b422b', hair: '#121010', headband: true, height: 1.06 },
  { id: 'new-11', number: '11', team: 'NEW', x: 7.4, z: 3.1, yaw: -1.8, pose: 'defend', skin: '#c48f6c', hair: '#241914', height: 1.0 },
  { id: 'new-21', number: '21', team: 'NEW', x: 4.5, z: -2.9, yaw: -1.1, pose: 'sprint', skin: '#563321', hair: '#151210', height: 1.04 },
  { id: 'new-8',  number: '8',  team: 'NEW', x: -2.6, z: 2.8, yaw: -0.7, pose: 'defend', skin: '#dba986', hair: '#2f2015', height: 0.98 },
  { id: 'new-34', number: '34', team: 'NEW', x: 9.8, z: -2.4, yaw: -2.4, pose: 'watch', skin: '#8d5b3e', hair: '#16110e', headband: true, height: 1.08 },
];

const jerseyTexCache = new Map<string, THREE.CanvasTexture>();
function getJerseyTexture(team: 'OLD' | 'NEW', num: string): THREE.CanvasTexture {
  const key = `${team}-${num}`;
  const cached = jerseyTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  const isOld = team === 'OLD';

  // Jersey base + subtle vertical mesh weave gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 160);
  grad.addColorStop(0, isOld ? '#ffffff' : '#125cff');
  grad.addColorStop(1, isOld ? '#e6ecf7' : '#0633b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 160);

  // Side accent stripes
  ctx.fillStyle = isOld ? '#e5252f' : '#ffcf4d';
  ctx.fillRect(0, 0, 10, 160);
  ctx.fillRect(118, 0, 10, 160);

  // Collar trim
  ctx.fillStyle = isOld ? '#0b4bff' : '#ffffff';
  ctx.fillRect(36, 0, 56, 12);

  // Team wordmark
  ctx.fillStyle = isOld ? '#0b4bff' : '#ffcf4d';
  ctx.font = 'bold 20px Impact, Arial Narrow, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(team, 64, 42);

  // Crisp jersey number
  ctx.fillStyle = isOld ? '#e5252f' : '#ffffff';
  ctx.font = '900 72px Impact, Arial Narrow, sans-serif';
  ctx.fillText(num, 64, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  jerseyTexCache.set(key, tex);
  return tex;
}

function createSteppedEllipticalRing(
  rxInner: number,
  rzInner: number,
  rxOuter: number,
  rzOuter: number,
  yInner: number,
  yOuter: number,
  radialSegments = 72
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= radialSegments; i++) {
    const u = i / radialSegments;
    const angle = u * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Inner lower edge
    positions.push(cos * rxInner, yInner, sin * rzInner);
    uvs.push(u, 0);

    // Outer upper edge
    positions.push(cos * rxOuter, yOuter, sin * rzOuter);
    uvs.push(u, 1);

    if (i < radialSegments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createRibbonCylinder(
  rx: number,
  rz: number,
  height: number,
  segments = 96
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const angle = u * Math.PI * 2;
    const x = Math.cos(angle) * rx;
    const z = Math.sin(angle) * rz;

    positions.push(x, -height / 2, z);
    uvs.push(u, 0);
    positions.push(x, height / 2, z);
    uvs.push(u, 1);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      // Face inward toward the court
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function HoopAssembly({
  side,
  rimBendRef,
}: {
  side: 'west' | 'east';
  rimBendRef?: React.RefObject<THREE.Group>;
}) {
  const dir = side === 'east' ? 1 : -1;
  // Hoop rim sits 1.575m inside each baseline (±14m) => ±12.425m
  const rimX = dir * 12.425;
  const baseX = dir * 15.6;

  return (
    <group>
      {/* Heavy padded stanchion base */}
      <mesh position={[baseX, 0.85, 0]}>
        <boxGeometry args={[1.6, 1.7, 1.3]} />
        <meshStandardMaterial color="#0b4bff" roughness={0.5} metalness={0.22} />
      </mesh>
      {/* White accent stripe on stanchion */}
      <mesh position={[baseX - dir * 0.81, 0.85, 0]}>
        <boxGeometry args={[0.04, 1.3, 0.85]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      {/* Vertical steel mast */}
      <mesh position={[baseX, 2.55, 0]}>
        <boxGeometry args={[0.28, 3.2, 0.28]} />
        <meshStandardMaterial color="#182033" roughness={0.35} metalness={0.7} />
      </mesh>
      {/* Cantilevered boom arm extending toward court */}
      <mesh
        position={[(baseX + rimX) * 0.5 + dir * 0.4, 3.52, 0]}
        rotation={[0, 0, dir * -0.18]}
      >
        <boxGeometry args={[2.9, 0.2, 0.22]} />
        <meshStandardMaterial color="#1a243a" roughness={0.35} metalness={0.75} />
      </mesh>

      {/* Glass backboard */}
      <group position={[rimX + dir * 0.38, 3.35, 0]}>
        <mesh>
          <boxGeometry args={[0.06, 1.05, 1.8]} />
          <meshPhysicalMaterial
            color="#d8eeff"
            transparent
            opacity={0.44}
            roughness={0.08}
            metalness={0.12}
          />
        </mesh>
        {/* Shooter's inner square */}
        <mesh position={[-dir * 0.032, -0.12, 0]}>
          <boxGeometry args={[0.01, 0.45, 0.59]} />
          <meshBasicMaterial color="#ff4b3a" wireframe />
        </mesh>
        {/* White perimeter frame */}
        <mesh position={[0, 0.525, 0]}>
          <boxGeometry args={[0.08, 0.05, 1.84]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, -0.525, 0]}>
          <boxGeometry args={[0.08, 0.05, 1.84]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 0, 0.9]}>
          <boxGeometry args={[0.08, 1.08, 0.05]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 0, -0.9]}>
          <boxGeometry args={[0.08, 1.08, 0.05]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        {/* Red shot clock box mounted above backboard */}
        <mesh position={[dir * 0.14, 0.85, 0]}>
          <boxGeometry args={[0.24, 0.48, 0.62]} />
          <meshStandardMaterial color="#101522" roughness={0.4} metalness={0.4} />
        </mesh>
        <mesh position={[-dir * 0.005, 0.85, 0]}>
          <boxGeometry args={[0.04, 0.34, 0.48]} />
          <meshBasicMaterial color="#ff3b30" />
        </mesh>
      </group>

      {/* Orange breakaway rim + white net */}
      <group ref={rimBendRef} position={[rimX, 3.05, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.23, 0.025, 10, 24]} />
          <meshStandardMaterial
            color="#ff5722"
            emissive="#ff3d00"
            emissiveIntensity={0.45}
            roughness={0.32}
            metalness={0.55}
          />
        </mesh>
        {/* Braided white net cone */}
        <mesh position={[0, -0.22, 0]}>
          <cylinderGeometry args={[0.22, 0.13, 0.44, 14, 1, true]} />
          <meshBasicMaterial
            color="#ffffff"
            wireframe
            transparent
            opacity={0.82}
          />
        </mesh>
      </group>
    </group>
  );
}

function StylizedPlayer({
  config,
  dunkRef,
  index,
}: {
  config: PlayerConfig;
  dunkRef?: React.RefObject<THREE.Group>;
  index: number;
}) {
  const isOld = config.team === 'OLD';
  const jerseyColor = isOld ? '#f4f7ff' : '#0b4bff';
  const trimColor = isOld ? '#e5252f' : '#ffcf4d';
  const shoeColor = isOld ? '#e5252f' : '#ffffff';
  const sockColor = isOld ? '#ffffff' : '#0a2e8a';

  const jerseyTex = useMemo(
    () => getJerseyTexture(config.team, config.number),
    [config.team, config.number]
  );

  const rootRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);

  const isDunker = config.pose === 'dunker';
  const refToUse = dunkRef ?? rootRef;

  const baseLeftArm =
    isDunker ? -2.75 : config.pose === 'defend' ? -1.55 : config.pose === 'dribble' ? -0.55 : -0.3;
  const baseRightArm =
    isDunker ? -2.95 : config.pose === 'defend' ? -1.35 : config.pose === 'dribble' ? -1.05 : 0.25;
  const kneeBend =
    config.pose === 'defend' ? 0.34 : config.pose === 'dribble' ? 0.26 : config.pose === 'sprint' ? 0.28 : 0.1;

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + index * 1.17;
    if (bodyRef.current && !isDunker) {
      if (config.pose === 'defend') {
        bodyRef.current.position.x = Math.sin(t * 2.4) * 0.18;
        bodyRef.current.position.y = Math.abs(Math.sin(t * 4.8)) * 0.04;
      } else if (config.pose === 'dribble') {
        bodyRef.current.position.y = -Math.abs(Math.sin(t * 4.6)) * 0.07;
      } else if (config.pose === 'sprint') {
        bodyRef.current.position.y = Math.abs(Math.sin(t * 5.2)) * 0.06;
        bodyRef.current.rotation.x = 0.14;
      } else {
        bodyRef.current.position.y = Math.sin(t * 1.8) * 0.02;
      }
    }
    if (rightArmRef.current && !isDunker) {
      if (config.pose === 'dribble') {
        rightArmRef.current.rotation.x = baseRightArm + Math.sin(t * 9.2) * 0.28;
      } else if (config.pose === 'defend') {
        rightArmRef.current.rotation.x = baseRightArm + Math.sin(t * 3.1) * 0.18;
      } else if (config.pose === 'sprint') {
        rightArmRef.current.rotation.x = Math.sin(t * 5.2) * 0.55;
      }
    }
    if (leftArmRef.current && !isDunker) {
      if (config.pose === 'defend') {
        leftArmRef.current.rotation.x = baseLeftArm - Math.sin(t * 3.1) * 0.16;
      } else if (config.pose === 'sprint') {
        leftArmRef.current.rotation.x = -Math.sin(t * 5.2) * 0.55;
      }
    }
  });

  return (
    <group
      ref={refToUse}
      position={[config.x, 0, config.z]}
      rotation={[0, config.yaw, 0]}
      scale={[config.height, config.height, config.height]}
    >
      {/* Crisp grounded contact shadow disc (zero GPU shadow-map overhead!) */}
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.42, 16]} />
        <meshBasicMaterial color="#02050d" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      <group ref={bodyRef}>
        {/* Left Leg (upper thigh + bent lower shin + sock + pro sneaker) */}
        <group position={[-0.13, 0.82, 0]} rotation={[kneeBend, 0, 0]}>
          <mesh position={[0, -0.19, 0]}>
            <capsuleGeometry args={[0.088, 0.24, 4, 8]} />
            <meshStandardMaterial color={config.skin} roughness={0.62} />
          </mesh>
          <group position={[0, -0.38, 0]} rotation={[-kneeBend * 1.45, 0, 0]}>
            <mesh position={[0, -0.18, 0]}>
              <capsuleGeometry args={[0.068, 0.24, 4, 8]} />
              <meshStandardMaterial color={config.skin} roughness={0.62} />
            </mesh>
            {/* Crew sock */}
            <mesh position={[0, -0.32, 0]}>
              <cylinderGeometry args={[0.065, 0.06, 0.16, 10]} />
              <meshStandardMaterial color={sockColor} roughness={0.7} />
            </mesh>
            {/* Sneaker + sole */}
            <mesh position={[0, -0.4, 0.06]}>
              <boxGeometry args={[0.14, 0.11, 0.29]} />
              <meshStandardMaterial color={shoeColor} roughness={0.38} />
            </mesh>
            <mesh position={[0, -0.455, 0.06]}>
              <boxGeometry args={[0.15, 0.03, 0.31]} />
              <meshBasicMaterial color="#f5f7ff" />
            </mesh>
          </group>
        </group>

        {/* Right Leg */}
        <group position={[0.13, 0.82, 0]} rotation={[-kneeBend * 0.5, 0, 0]}>
          <mesh position={[0, -0.19, 0]}>
            <capsuleGeometry args={[0.088, 0.24, 4, 8]} />
            <meshStandardMaterial color={config.skin} roughness={0.62} />
          </mesh>
          <group position={[0, -0.38, 0]} rotation={[kneeBend * 0.7, 0, 0]}>
            <mesh position={[0, -0.18, 0]}>
              <capsuleGeometry args={[0.068, 0.24, 4, 8]} />
              <meshStandardMaterial color={config.skin} roughness={0.62} />
            </mesh>
            <mesh position={[0, -0.32, 0]}>
              <cylinderGeometry args={[0.065, 0.06, 0.16, 10]} />
              <meshStandardMaterial color={sockColor} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.4, 0.06]}>
              <boxGeometry args={[0.14, 0.11, 0.29]} />
              <meshStandardMaterial color={shoeColor} roughness={0.38} />
            </mesh>
            <mesh position={[0, -0.455, 0.06]}>
              <boxGeometry args={[0.15, 0.03, 0.31]} />
              <meshBasicMaterial color="#f5f7ff" />
            </mesh>
          </group>
        </group>

        {/* Shorts with tapered waist + team accent stripe */}
        <mesh position={[0, 0.88, 0]}>
          <boxGeometry args={[0.44, 0.34, 0.29]} />
          <meshStandardMaterial color={jerseyColor} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.74, 0]}>
          <boxGeometry args={[0.45, 0.055, 0.3]} />
          <meshStandardMaterial color={trimColor} roughness={0.42} />
        </mesh>
        <mesh position={[0, 1.03, 0]}>
          <boxGeometry args={[0.42, 0.045, 0.28]} />
          <meshStandardMaterial color={trimColor} roughness={0.42} />
        </mesh>

        {/* Athletic V-tapered Torso / Jersey with front & back number texture */}
        <mesh position={[0, 1.34, 0]}>
          <boxGeometry args={[0.5, 0.58, 0.28]} />
          <meshStandardMaterial color={jerseyColor} roughness={0.46} />
        </mesh>
        <mesh position={[0, 1.34, 0.146]}>
          <planeGeometry args={[0.46, 0.54]} />
          <meshStandardMaterial map={jerseyTex} roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.34, -0.146]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.46, 0.54]} />
          <meshStandardMaterial map={jerseyTex} roughness={0.45} />
        </mesh>

        {/* Sculpted shoulders */}
        <mesh position={[-0.27, 1.56, 0]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color={config.skin} roughness={0.62} />
        </mesh>
        <mesh position={[0.27, 1.56, 0]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color={config.skin} roughness={0.62} />
        </mesh>

        {/* Neck + Head + Hair + optional Headband */}
        <mesh position={[0, 1.66, 0]}>
          <cylinderGeometry args={[0.068, 0.08, 0.14, 10]} />
          <meshStandardMaterial color={config.skin} roughness={0.6} />
        </mesh>
        <group position={[0, 1.82, 0]}>
          <mesh>
            <sphereGeometry args={[0.155, 14, 14]} />
            <meshStandardMaterial color={config.skin} roughness={0.58} />
          </mesh>
          {/* Hair cap */}
          <mesh position={[0, 0.06, -0.02]}>
            <sphereGeometry args={[0.148, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color={config.hair} roughness={0.85} />
          </mesh>
          {/* Optional team headband */}
          {config.headband && (
            <mesh position={[0, 0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.152, 0.022, 8, 20]} />
              <meshStandardMaterial color={trimColor} roughness={0.55} />
            </mesh>
          )}
        </group>

        {/* Articulated Left Arm */}
        <group ref={leftArmRef} position={[-0.31, 1.55, 0]} rotation={[baseLeftArm, 0, 0.18]}>
          <mesh position={[0, -0.15, 0]}>
            <capsuleGeometry args={[0.06, 0.2, 4, 8]} />
            <meshStandardMaterial color={config.skin} roughness={0.62} />
          </mesh>
          <group position={[0, -0.28, 0]} rotation={[-0.45, 0, 0]}>
            <mesh position={[0, -0.15, 0]}>
              <capsuleGeometry args={[0.05, 0.22, 4, 8]} />
              <meshStandardMaterial color={config.skin} roughness={0.62} />
            </mesh>
            {/* Hand */}
            <mesh position={[0, -0.28, 0]}>
              <sphereGeometry args={[0.052, 8, 8]} />
              <meshStandardMaterial color={config.skin} roughness={0.6} />
            </mesh>
          </group>
        </group>

        {/* Articulated Right Arm */}
        <group ref={rightArmRef} position={[0.31, 1.55, 0]} rotation={[baseRightArm, 0, -0.18]}>
          <mesh position={[0, -0.15, 0]}>
            <capsuleGeometry args={[0.06, 0.2, 4, 8]} />
            <meshStandardMaterial color={config.skin} roughness={0.62} />
          </mesh>
          <group position={[0, -0.28, 0]} rotation={[-0.5, 0, 0]}>
            <mesh position={[0, -0.15, 0]}>
              <capsuleGeometry args={[0.05, 0.22, 4, 8]} />
              <meshStandardMaterial color={config.skin} roughness={0.62} />
            </mesh>
            <mesh position={[0, -0.28, 0]}>
              <sphereGeometry args={[0.052, 8, 8]} />
              <meshStandardMaterial color={config.skin} roughness={0.6} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

export function StadiumBowl({
  selectedSectionId,
  selectedRow = 'H',
  selectedSeatNumber = 5,
  slamDunkActive,
}: StadiumBowlProps) {
  const ribbonTex = useMemo(() => createRibbonTexture(), []);
  const courtTex = useMemo(() => createCourtTexture(), []);
  const parquetWordmark = useMemo(() => createBowlWordmarkTexture('PARQUET'), []);
  const oldAtNewWordmark = useMemo(() => createBowlWordmarkTexture('OLD AT NEW'), []);
  const flashTexture = useMemo(
    () =>
      createGlowSpriteTexture(
        'dunk-flash-v1',
        'rgba(255,255,255,1)',
        'rgba(180,220,255,0.65)',
        'rgba(11,75,255,0)'
      ),
    []
  );

  const scoreboardTex = useMemo(
    () =>
      createScoreboardTexture(
        selectedSectionId,
        selectedRow,
        selectedSeatNumber,
        slamDunkActive
      ),
    [selectedSectionId, selectedRow, selectedSeatNumber, slamDunkActive]
  );

  // Build lower & upper stepped bowl geometries directly from arenaGeometry constants
  const lowerBowlGeo = useMemo(
    () =>
      createSteppedEllipticalRing(
        LOWER_RX_INNER,
        LOWER_RZ_INNER,
        LOWER_RX_OUTER,
        LOWER_RZ_OUTER,
        LOWER_Y_BASE,
        LOWER_Y_TOP,
        96
      ),
    []
  );
  const upperBowlGeo = useMemo(
    () =>
      createSteppedEllipticalRing(
        UPPER_RX_INNER,
        UPPER_RZ_INNER,
        UPPER_RX_OUTER,
        UPPER_RZ_OUTER,
        UPPER_Y_BASE,
        UPPER_Y_TOP,
        96
      ),
    []
  );
  const ribbonGeo = useMemo(
    () =>
      createRibbonCylinder(
        (LOWER_RX_OUTER + UPPER_RX_INNER) * 0.5,
        (LOWER_RZ_OUTER + UPPER_RZ_INNER) * 0.5,
        1.75,
        96
      ),
    []
  );

  // White riser step stripes around the lower bowl for crisp t8epo8.jpg architectural look
  const lowerSteps = useMemo(() => {
    const steps: { rx: number; rz: number; y: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      steps.push({
        rx: LOWER_RX_INNER + t * (LOWER_RX_OUTER - LOWER_RX_INNER),
        rz: LOWER_RZ_INNER + t * (LOWER_RZ_OUTER - LOWER_RZ_INNER),
        y: LOWER_Y_BASE + t * (LOWER_Y_TOP - LOWER_Y_BASE) + 0.08,
      });
    }
    return steps;
  }, []);

  // Radial stair aisle divider coordinates between the 12 sections
  const stairAisles = useMemo(() => {
    return BASE_SECTIONS.map((s) => {
      const boundaryAngle = s.angleRad - s.arcSpanRad * 0.5;
      const midRx = (LOWER_RX_INNER + LOWER_RX_OUTER) * 0.5;
      const midRz = (LOWER_RZ_INNER + LOWER_RZ_OUTER) * 0.5;
      const midY = (LOWER_Y_BASE + LOWER_Y_TOP) * 0.5 + 0.2;
      const len = Math.hypot(
        Math.cos(boundaryAngle) * (LOWER_RX_OUTER - LOWER_RX_INNER),
        Math.sin(boundaryAngle) * (LOWER_RZ_OUTER - LOWER_RZ_INNER),
        LOWER_Y_TOP - LOWER_Y_BASE
      );
      return {
        id: s.id,
        angle: boundaryAngle,
        x: Math.cos(boundaryAngle) * midRx,
        z: Math.sin(boundaryAngle) * midRz,
        y: midY,
        len,
      };
    });
  }, []);

  // Slam dunk animation refs
  const dunkerRef = useRef<THREE.Group>(null);
  const ballRef = useRef<THREE.Mesh>(null);
  const eastRimRef = useRef<THREE.Group>(null);
  const flashSpriteRef = useRef<THREE.Sprite>(null);
  const dunkTimeRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    // Scroll LED ribbon texture smoothly
    ribbonTex.offset.x = (ribbonTex.offset.x + dt * 0.045) % 1;

    if (slamDunkActive) {
      dunkTimeRef.current = (dunkTimeRef.current + dt) % 2.8;
      const p = dunkTimeRef.current / 2.8;

      // Iconic soaring parabolic flight from free-throw line toward east hoop (12.425, 3.05, 0)
      const takeoff = Math.min(1, p / 0.58);
      const easeFlight = Math.sin(takeoff * Math.PI * 0.5);
      const x = THREE.MathUtils.lerp(6.4, 11.75, easeFlight);
      const arcY = Math.sin(Math.min(1, p / 0.72) * Math.PI) * 2.15;
      const z = THREE.MathUtils.lerp(0.4, 0.0, easeFlight);

      if (dunkerRef.current) {
        dunkerRef.current.position.set(x, Math.max(0, arcY), z);
        // Lean aggressively forward during takeoff/slam
        dunkerRef.current.rotation.set(0, Math.PI / 2, -0.28 * Math.sin(takeoff * Math.PI));
      }

      if (ballRef.current) {
        if (p < 0.58) {
          // Ball locked right above #23's dunking hand
          ballRef.current.position.set(x + 0.52, arcY + 1.98, z);
        } else {
          // Ball drops cleanly through the net & bounces slightly
          const dropT = (p - 0.58) / 0.42;
          const by = Math.max(0.14, 3.05 - dropT * dropT * 6.8);
          ballRef.current.position.set(12.425, by, 0);
        }
      }

      // East rim bend & rebound vibration right on impact (p ~ 0.58)
      if (eastRimRef.current) {
        const impact = Math.max(0, 1 - Math.abs(p - 0.61) * 9);
        eastRimRef.current.rotation.z = -impact * 0.24 * Math.sin(p * 55);
      }

      // Camera flash burst right at the slam peak
      if (flashSpriteRef.current) {
        const burst = Math.max(0, 1 - Math.abs(p - 0.59) * 8);
        const mat = flashSpriteRef.current.material as THREE.SpriteMaterial;
        mat.opacity = burst * 0.92;
        const s = 4 + burst * 12;
        flashSpriteRef.current.scale.set(s, s, 1);
      }
    } else {
      dunkTimeRef.current = 0;
      if (dunkerRef.current) {
        dunkerRef.current.position.set(6.2, 0, 0.4);
        dunkerRef.current.rotation.set(0, Math.PI / 2, 0);
      }
      if (ballRef.current) {
        // Live rhythmic dribble near #23
        const bounce = Math.abs(Math.sin(performance.now() * 0.0052));
        ballRef.current.position.set(6.75, 0.16 + bounce * 0.92, 0.72);
      }
      if (eastRimRef.current) {
        eastRimRef.current.rotation.z = 0;
      }
      if (flashSpriteRef.current) {
        (flashSpriteRef.current.material as THREE.SpriteMaterial).opacity = 0;
      }
    }
  });

  // Overhead spotlight positions around the steel truss catwalk
  const spotlights = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      arr.push([Math.cos(a) * 19, 20.5, Math.sin(a) * 12]);
    }
    return arr;
  }, []);

  return (
    <group>
      {/* Brightly lit hardwood basketball court + electric blue apron */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[APRON_LENGTH, APRON_WIDTH]} />
        <meshStandardMaterial
          map={courtTex}
          roughness={0.22}
          metalness={0.12}
        />
      </mesh>

      {/* Glowing perimeter LED strips framing the electric-blue court apron */}
      <mesh position={[0, 0.06, -APRON_WIDTH * 0.5]}>
        <boxGeometry args={[APRON_LENGTH, 0.12, 0.12]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <mesh position={[0, 0.06, APRON_WIDTH * 0.5]}>
        <boxGeometry args={[APRON_LENGTH, 0.12, 0.12]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <mesh position={[-APRON_LENGTH * 0.5, 0.06, 0]}>
        <boxGeometry args={[0.12, 0.12, APRON_WIDTH]} />
        <meshBasicMaterial color="#e5252f" />
      </mesh>
      <mesh position={[APRON_LENGTH * 0.5, 0.06, 0]}>
        <boxGeometry args={[0.12, 0.12, APRON_WIDTH]} />
        <meshBasicMaterial color="#0b4bff" />
      </mesh>

      {/* Extended dark arena concourse deck surrounding the apron so base edge never peeks out */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]}>
        <circleGeometry args={[96, 64]} />
        <meshStandardMaterial color="#04091a" roughness={0.9} />
      </mesh>

      {/* Basketball hoops (OLD west & NEW east) */}
      <HoopAssembly side="west" />
      <HoopAssembly side="east" rimBendRef={eastRimRef} />

      {/* Team benches & scorer's table along near/far sidelines */}
      <group position={[0, 0.38, 10.6]}>
        {/* Scorer's table with crisp electric-blue LED front */}
        <mesh>
          <boxGeometry args={[6.8, 0.76, 1.0]} />
          <meshStandardMaterial color="#07153a" roughness={0.4} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0, -0.52]}>
          <boxGeometry args={[6.5, 0.52, 0.04]} />
          <meshBasicMaterial color="#0b4bff" />
        </mesh>
        {/* OLD bench (left) */}
        <mesh position={[-7.6, -0.1, 0]}>
          <boxGeometry args={[5.2, 0.48, 0.8]} />
          <meshStandardMaterial color="#162242" roughness={0.6} />
        </mesh>
        {/* NEW bench (right) */}
        <mesh position={[7.6, -0.1, 0]}>
          <boxGeometry args={[5.2, 0.48, 0.8]} />
          <meshStandardMaterial color="#0b4bff" roughness={0.5} />
        </mesh>
      </group>

      {/* 10 articulated athletic basketball players with live animations & jersey numbers */}
      {PLAYERS.map((p, idx) => (
        <StylizedPlayer
          key={p.id}
          config={p}
          index={idx}
          dunkRef={p.pose === 'dunker' ? dunkerRef : undefined}
        />
      ))}

      {/* Basketball */}
      <mesh ref={ballRef} position={[6.75, 0.85, 0.72]}>
        <sphereGeometry args={[0.145, 16, 16]} />
        <meshStandardMaterial
          color="#f26b1d"
          emissive="#ff5c00"
          emissiveIntensity={slamDunkActive ? 0.55 : 0.15}
          roughness={0.42}
        />
      </mesh>

      {/* Flash burst sprite at east hoop during slam dunk */}
      <sprite ref={flashSpriteRef} position={[12.2, 3.3, 0]} scale={[1, 1, 1]}>
        <spriteMaterial
          map={flashTexture}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {/* Stepped Oval Lower Bowl (cobalt blue & crisp white risers) */}
      <mesh geometry={lowerBowlGeo} receiveShadow>
        <meshStandardMaterial
          color="#0a2e8a"
          roughness={0.72}
          metalness={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Crisp white riser step accents for lower bowl */}
      {lowerSteps.map((step, i) => (
        <mesh
          key={i}
          position={[0, step.y, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[step.rx, step.rz, 1]}
        >
          <torusGeometry args={[1, 0.004, 6, 84]} />
          <meshBasicMaterial
            color={i === 0 ? '#ffffff' : '#96c2ff'}
            transparent
            opacity={i === 0 ? 0.88 : 0.28}
          />
        </mesh>
      ))}

      {/* Radial illuminated concrete stair aisles between the 12 sections */}
      {stairAisles.map((aisle) => (
        <group
          key={aisle.id}
          position={[aisle.x, aisle.y, aisle.z]}
          rotation={[0, -aisle.angle, 0]}
        >
          <mesh rotation={[0, 0, 0.44]}>
            <boxGeometry args={[aisle.len * 0.72, 0.14, 0.72]} />
            <meshStandardMaterial
              color="#cadbff"
              emissive="#8dbbff"
              emissiveIntensity={0.22}
              roughness={0.65}
            />
          </mesh>
          {/* Thin aisle handrail */}
          <mesh position={[0, 0.65, 0]} rotation={[0, 0, 0.44]}>
            <boxGeometry args={[aisle.len * 0.68, 0.05, 0.05]} />
            <meshBasicMaterial color="#e8f2ff" transparent opacity={0.55} />
          </mesh>
        </group>
      ))}

      {/* Glowing continuous LED ribbon board fascia between lower & upper bowls */}
      <mesh
        geometry={ribbonGeo}
        position={[0, (LOWER_Y_TOP + UPPER_Y_BASE) * 0.5, 0]}
      >
        <meshBasicMaterial map={ribbonTex} side={THREE.DoubleSide} />
      </mesh>

      {/* Stepped Oval Upper Bowl */}
      <mesh geometry={upperBowlGeo}>
        <meshStandardMaterial
          color="#07216b"
          roughness={0.78}
          metalness={0.08}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Bold stadium bowl wordmarks (PARQUET & OLD AT NEW) on the upper bowl fascia */}
      <mesh position={[0, UPPER_Y_BASE + 3.2, -(UPPER_RZ_INNER + 4.8)]}>
        <planeGeometry args={[28, 5.2]} />
        <meshBasicMaterial map={parquetWordmark} side={THREE.DoubleSide} />
      </mesh>
      <mesh
        position={[0, UPPER_Y_BASE + 3.2, UPPER_RZ_INNER + 4.8]}
        rotation={[0, Math.PI, 0]}
      >
        <planeGeometry args={[28, 5.2]} />
        <meshBasicMaterial map={oldAtNewWordmark} side={THREE.DoubleSide} />
      </mesh>

      {/* Dark upper concourse enclosure wall */}
      <mesh
        position={[0, UPPER_Y_TOP + 3.5, 0]}
        scale={[(UPPER_RX_OUTER + 2) / 50, 1, (UPPER_RZ_OUTER + 2) / 50]}
      >
        <cylinderGeometry args={[50, 50, 8, 64, 1, true]} />
        <meshStandardMaterial
          color="#040b21"
          roughness={0.9}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Overhead steel truss catwalk ring */}
      <group position={[0, 21.6, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[20.5, 13.5, 1]}>
          <torusGeometry args={[1, 0.028, 8, 48]} />
          <meshStandardMaterial color="#1f2a44" roughness={0.5} metalness={0.8} />
        </mesh>
        {/* Cross truss beams supporting scoreboard */}
        <mesh>
          <boxGeometry args={[42, 0.45, 0.45]} />
          <meshStandardMaterial color="#1a243d" roughness={0.5} metalness={0.8} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[28, 0.45, 0.45]} />
          <meshStandardMaterial color="#1a243d" roughness={0.5} metalness={0.8} />
        </mesh>
      </group>

      {/* Overhead spotlights & soft volumetric cones aimed at court */}
      {spotlights.map((pos, idx) => (
        <group key={idx} position={pos}>
          <mesh>
            <boxGeometry args={[0.9, 0.45, 0.9]} />
            <meshBasicMaterial color="#eaf3ff" />
          </mesh>
          <mesh position={[0, -9.5, 0]}>
            <coneGeometry args={[7.2, 19, 16, 1, true]} />
            <meshBasicMaterial
              color="#7cb8ff"
              transparent
              opacity={0.045}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}

      {/* Hanging 4-sided center-court jumbotron scoreboard (raised cleanly above lower-bowl sightlines) */}
      <group position={[0, 16.8, 0]}>
        {/* Suspension cables */}
        {[-3.4, 3.4].map((cx) =>
          [-1.8, 1.8].map((cz) => (
            <mesh key={`${cx}-${cz}`} position={[cx, 3.4, cz]}>
              <cylinderGeometry args={[0.04, 0.04, 4.4, 6]} />
              <meshBasicMaterial color="#8fa5c8" />
            </mesh>
          ))
        )}

        {/* Inner scoreboard chassis */}
        <mesh>
          <boxGeometry args={[8.4, 4.2, 5.2]} />
          <meshStandardMaterial color="#05112f" roughness={0.4} metalness={0.6} />
        </mesh>
        {/* Top/bottom glowing electric-blue trim */}
        <mesh position={[0, 2.15, 0]}>
          <boxGeometry args={[8.65, 0.16, 5.45]} />
          <meshBasicMaterial color="#3b82ff" />
        </mesh>
        <mesh position={[0, -2.15, 0]}>
          <boxGeometry args={[8.65, 0.16, 5.45]} />
          <meshBasicMaterial color="#ff3b30" />
        </mesh>

        {/* 4 live LED screen faces */}
        <mesh position={[0, 0, 2.62]}>
          <planeGeometry args={[8.1, 3.9]} />
          <meshBasicMaterial map={scoreboardTex} />
        </mesh>
        <mesh position={[0, 0, -2.62]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[8.1, 3.9]} />
          <meshBasicMaterial map={scoreboardTex} />
        </mesh>
        <mesh position={[4.22, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[4.95, 3.9]} />
          <meshBasicMaterial map={scoreboardTex} />
        </mesh>
        <mesh position={[-4.22, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[4.95, 3.9]} />
          <meshBasicMaterial map={scoreboardTex} />
        </mesh>
      </group>
    </group>
  );
}
