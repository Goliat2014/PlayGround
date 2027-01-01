import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const biomes = [
  { name: 'INDUSTRIAL', top: '#27363a', side: '#182327', accent: '#e87a47', glow: '#ff793b' },
  { name: 'SKYLINE', top: '#34404a', side: '#202a32', accent: '#55b9b1', glow: '#27c7bd' },
  { name: 'OVERGROWN', top: '#34483e', side: '#1e3028', accent: '#98bd79', glow: '#80db78' },
  { name: 'FROSTLINE', top: '#43545d', side: '#273940', accent: '#c4e7ed', glow: '#91d9ff' },
  { name: 'THE CALDERA', top: '#50332f', side: '#2d2225', accent: '#ff914d', glow: '#ff4c26' },
  { name: 'NEON DISTRICT', top: '#30334c', side: '#1d2138', accent: '#ab91f8', glow: '#9772ff' },
  { name: 'THE WILDS', top: '#56483c', side: '#302b28', accent: '#d8b576', glow: '#edb75c' },
  { name: 'CLOUD NINE', top: '#52586a', side: '#343b4f', accent: '#e6c6ff', glow: '#c4a4ff' },
  { name: 'GOLDEN HOUR', top: '#6b5144', side: '#392f31', accent: '#ffd995', glow: '#ffc462' },
];

function seeded(n: number) { const x = Math.sin(n * 127.1 + 8.3) * 43758.5453; return x - Math.floor(x); }

export function biomeFor(y: number) { return biomes[Math.max(0, Math.min(biomes.length - 1, Math.floor(y / 16)))]; }

function Building({ position, scale, color, windows = false }: { position: [number, number, number]; scale: [number, number, number]; color: string; windows?: boolean }) {
  return <group position={position}>
    <mesh castShadow receiveShadow position={[0, scale[1] / 2, 0]}><boxGeometry args={scale} /><meshStandardMaterial color={color} roughness={0.78} /></mesh>
    {windows && Array.from({ length: Math.max(2, Math.floor(scale[1] / 1.15)) }, (_, row) => [-1, 0, 1].map((col) => <mesh key={`${row}-${col}`} position={[col * scale[0] * .26, .55 + row * 1.05, scale[2] / 2 + .012]}><planeGeometry args={[.25, .35]} /><meshStandardMaterial color={row % 3 === 0 ? '#f5ae69' : '#81a9a8'} emissive={row % 3 === 0 ? '#e8793f' : '#386664'} emissiveIntensity={.5} /></mesh>))}
  </group>;
}

function Platform({ position, size, color, accent, index }: { position: [number, number, number]; size: [number, number, number]; color: string; accent: string; index: number }) {
  const moving = index % 7 === 4;
  const rotating = index % 11 === 8;
  const collapse = index % 9 === 6;
  const ref = useMemo(() => ({ current: null as THREE.Group | null }), []);
  useFrame(({ clock }) => {
    if (ref.current && moving) ref.current.position.x = position[0] + Math.sin(clock.elapsedTime * .7 + index) * 1.2;
    if (ref.current && rotating) ref.current.rotation.y = Math.sin(clock.elapsedTime * .52 + index) * .32;
  });
  return <group ref={ref} position={position}>
    <mesh castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={.73} metalness={.12} /></mesh>
    <mesh position={[0, size[1] / 2 + .025, 0]}><boxGeometry args={[size[0] * .92, .045, size[2] * .92]} /><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={.34} roughness={.4} /></mesh>
    {collapse && <mesh position={[0, .1, 0]}><boxGeometry args={[size[0] * .6, .07, .08]} /><meshStandardMaterial color="#f0a255" emissive="#d96d36" emissiveIntensity={.7} /></mesh>}
    {moving && <mesh position={[0, -size[1] / 2 - .16, 0]}><boxGeometry args={[.14, .22, .14]} /><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={.65} /></mesh>}
  </group>;
}

export function World() {
  const platforms = useMemo(() => {
    const result: Array<{ p: [number, number, number]; s: [number, number, number]; bi: number; i: number }> = [];
    for (let floor = 0; floor < 28; floor++) {
      const base = floor * 4.1;
      const bi = Math.min(8, Math.floor(base / 16));
      result.push({ p: [0, base, 0], s: [6.8, .65, 6.8], bi, i: floor * 10 });
      // A stepping route spirals around the tower; adjacent gaps are deliberately within a normal jump.
      for (let step = 0; step < 3; step++) {
        const angle = floor * .53 + step * .86;
        const radius = 3.05 + seeded(floor * 10 + step) * .18;
        const y = base + (step + 1) * 1.02;
        result.push({ p: [Math.cos(angle) * radius, y, Math.sin(angle) * radius], s: [2.8 + seeded(floor + step) * .45, .48, 2.7], bi, i: floor * 10 + step + 1 });
      }
      const angle = floor * .53 + 6.05;
      result.push({ p: [Math.cos(angle) * 3.9, base + 3.55, Math.sin(angle) * 3.9], s: [3.2, .5, 2.8], bi, i: floor * 10 + 5 });
      // Decor props mark the edge and make every floor read as a distinct rooftop.
      if (floor % 2 === 0) {
        const a = floor * 1.39;
        result.push({ p: [Math.cos(a) * 7.2, base + .05, Math.sin(a) * 7.2], s: [2.25, .18, 2.25], bi, i: floor * 10 + 8 });
      }
    }
    return result;
  }, []);
  const buildings = useMemo(() => Array.from({ length: 68 }, (_, i) => {
    const a = i * 2.399;
    const radius = 13 + seeded(i) * 19;
    const h = 4 + seeded(i + 10) * 13;
    return { position: [Math.cos(a) * radius, Math.floor(seeded(i + 60) * 4) * 4.1 - 2, Math.sin(a) * radius] as [number, number, number], scale: [2.4 + seeded(i + 20) * 3, h, 2.3 + seeded(i + 30) * 3] as [number, number, number], color: ['#202b30', '#263238', '#303b3e', '#24333b'][i % 4] };
  }), []);
  return <group>
    <color attach="background" args={['#111b20']} />
    <fog attach="fog" args={['#111b20', 28, 95]} />
    <ambientLight intensity={.68} />
    <hemisphereLight args={['#bbd6df', '#201715', .85]} />
    <directionalLight position={[8, 24, 9]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={35} shadow-camera-bottom={-24} />
    <pointLight position={[-8, 4, 1]} color="#ff612d" intensity={85} distance={36} />
    {platforms.map((o) => <Platform key={o.i} position={o.p} size={o.s} color={biomes[o.bi].top} accent={biomes[o.bi].accent} index={o.i} />)}
    {buildings.map((b, i) => <Building key={i} position={b.position} scale={b.scale} color={b.color} windows={i % 3 === 0} />)}
    <mesh position={[0, -1.5, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[80, 64]} /><meshStandardMaterial color="#321b19" roughness={1} /></mesh>
  </group>;
}

export function Lava({ height }: { height: number }) {
  const ref = useMemo(() => ({ current: null as THREE.Mesh | null }), []);
  useFrame(({ clock }) => { if (ref.current) { ref.current.position.y = height + Math.sin(clock.elapsedTime * 1.3) * .08; (ref.current.material as THREE.MeshStandardMaterial).emissiveIntensity = .8 + Math.sin(clock.elapsedTime * 2.2) * .18; } });
  return <group>
    <mesh ref={ref} position={[0, height, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[78, 96]} /><meshStandardMaterial color="#ff5725" emissive="#fc401b" emissiveIntensity={1} roughness={.23} metalness={.15} transparent opacity={.92} /></mesh>
    <pointLight position={[0, height + 1.4, 0]} color="#ff4f22" intensity={90} distance={75} />
  </group>;
}

export function PlayerModel({ color = '#d9e3df' }: { color?: string }) {
  return <group>
    <mesh castShadow position={[0, .78, 0]}><capsuleGeometry args={[.31, .75, 4, 8]} /><meshStandardMaterial color={color} roughness={.55} /></mesh>
    <mesh castShadow position={[0, 1.54, 0]}><sphereGeometry args={[.25, 16, 12]} /><meshStandardMaterial color="#dbb899" roughness={.72} /></mesh>
    <mesh castShadow position={[0, 1.69, -.01]}><sphereGeometry args={[.26, 16, 8, 0, Math.PI * 2, 0, Math.PI * .55]} /><meshStandardMaterial color="#253039" roughness={.45} /></mesh>
    <mesh position={[0, 1.1, .285]}><boxGeometry args={[.3, .11, .035]} /><meshStandardMaterial color="#ffb36b" emissive="#b54f2e" emissiveIntensity={.35} /></mesh>
    <mesh castShadow position={[-.19, .23, .02]}><boxGeometry args={[.21, .46, .23]} /><meshStandardMaterial color="#313d42" /></mesh>
    <mesh castShadow position={[.19, .23, .02]}><boxGeometry args={[.21, .46, .23]} /><meshStandardMaterial color="#313d42" /></mesh>
  </group>;
}
