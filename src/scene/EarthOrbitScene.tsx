import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createEarthNightTexture, createGlowSpriteTexture } from '../lib/ticketTextures';
import { seededRandom } from '../lib/arenaGeometry';

export interface EarthOrbitSceneProps {
  visible: boolean;
  /** 0..1 visibility fade factor for smooth transition into the city */
  opacity?: number;
}

const ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ATMOSPHERE_FRAGMENT = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uColorInner;
  uniform vec3 uColorOuter;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float ndotv = clamp(dot(vNormal, vViewDir), 0.0, 1.0);
    float rim = pow(1.0 - ndotv, 3.2);
    float softGlow = pow(1.0 - ndotv, 1.5) * 0.45;
    vec3 col = mix(uColorOuter, uColorInner, rim);
    float alpha = (rim * 1.15 + softGlow) * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

const STAR_COUNT = 1600;
const EARTH_RADIUS = 115;
const EARTH_CENTER: [number, number, number] = [0, -132, -85];

export function EarthOrbitScene({ visible, opacity = 1 }: EarthOrbitSceneProps) {
  const earthRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const starsRef = useRef<THREE.Points>(null);

  const earthTexture = useMemo(() => createEarthNightTexture(), []);
  const flareTexture = useMemo(
    () =>
      createGlowSpriteTexture(
        'sunrise-flare-v1',
        'rgba(255,252,235,1)',
        'rgba(255,198,92,0.55)',
        'rgba(58,150,255,0)'
      ),
    []
  );

  const atmosphereUniforms = useMemo(
    () => ({
      uOpacity: { value: opacity },
      uColorInner: { value: new THREE.Color('#4cd4ff') },
      uColorOuter: { value: new THREE.Color('#0b4bff') },
    }),
    []
  );

  const starGeo = useMemo(() => {
    const rand = seededRandom(2026);
    const positions = new Float32Array(STAR_COUNT * 3);
    const colors = new Float32Array(STAR_COUNT * 3);
    for (let i = 0; i < STAR_COUNT; i++) {
      const r = 240 + rand() * 260;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const tint = rand();
      if (tint < 0.35) {
        // Cool electric blue-white star
        colors[i * 3] = 0.72;
        colors[i * 3 + 1] = 0.86;
        colors[i * 3 + 2] = 1.0;
      } else if (tint < 0.82) {
        // Crisp white star
        colors[i * 3] = 0.96;
        colors[i * 3 + 1] = 0.97;
        colors[i * 3 + 2] = 1.0;
      } else {
        // Subtle warm star
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = 0.9;
        colors[i * 3 + 2] = 0.74;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  useFrame((_, delta) => {
    if (!visible && opacity <= 0.01) return;
    const dt = Math.min(delta, 0.05);
    atmosphereUniforms.uOpacity.value = opacity;
    if (earthRef.current) {
      earthRef.current.rotation.y += dt * 0.014;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += dt * 0.022;
    }
    if (starsRef.current) {
      starsRef.current.rotation.y += dt * 0.002;
    }
  });

  if (!visible && opacity <= 0.01) return null;

  return (
    <group>
      {/* Deep-space starfield */}
      <points ref={starsRef} geometry={starGeo}>
        <pointsMaterial
          size={1.35}
          vertexColors
          transparent
          opacity={0.9 * opacity}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      {/* Earth positioned below so the glowing curved horizon arcs magnificently across the frame */}
      <group position={EARTH_CENTER}>
        <mesh ref={earthRef} rotation={[0.42, -Math.PI * 0.52, -0.14]}>
          <sphereGeometry args={[EARTH_RADIUS, 72, 72]} />
          <meshStandardMaterial
            map={earthTexture}
            emissive="#ffaa48"
            emissiveMap={earthTexture}
            emissiveIntensity={1.55}
            roughness={0.82}
            metalness={0.12}
            transparent
            opacity={opacity}
          />
        </mesh>

        {/* Gently rotating atmospheric cloud sheen */}
        <mesh ref={cloudsRef} rotation={[0.38, -Math.PI * 0.4, 0.1]}>
          <sphereGeometry args={[EARTH_RADIUS + 0.9, 64, 64]} />
          <meshBasicMaterial
            color="#3d9dff"
            transparent
            opacity={0.07 * opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Custom GLSL Fresnel cyan/blue atmospheric rim halo */}
        <mesh>
          <sphereGeometry args={[EARTH_RADIUS + 3.2, 64, 64]} />
          <shaderMaterial
            vertexShader={ATMOSPHERE_VERTEX}
            fragmentShader={ATMOSPHERE_FRAGMENT}
            uniforms={atmosphereUniforms}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.FrontSide}
          />
        </mesh>

        {/* Warm golden sunrise lens flare perched on the curved Earth limb */}
        <sprite position={[44, EARTH_RADIUS - 14, -4]} scale={[76, 48, 1]}>
          <spriteMaterial
            map={flareTexture}
            transparent
            opacity={0.92 * opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>

        {/* Secondary crisp sun core glint right at the limb */}
        <sprite position={[44, EARTH_RADIUS - 14, -3.5]} scale={[22, 22, 1]}>
          <spriteMaterial
            map={flareTexture}
            transparent
            opacity={0.95 * opacity}
            color="#fff7dc"
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>
    </group>
  );
}
