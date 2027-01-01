import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Lava, PlayerModel, World } from './World';

export type GameSnapshot = { height: number; lava: number; elapsed: number; alive: boolean; stamina: number; power: string; powerTime: number; biome: string };
type Props = { active: boolean; skin: string; onUpdate: (s: GameSnapshot) => void; onEnd: (won: boolean) => void; sensitivity: number };
type Platform = { x: number; y: number; z: number; w: number; d: number };

function platforms(): Platform[] {
  const out: Platform[] = [];
  for (let floor = 0; floor < 28; floor++) {
    const base = floor * 4.1;
    out.push({ x: 0, y: base + .325, z: 0, w: 3.4, d: 3.4 });
    for (let step = 0; step < 3; step++) {
      const a = floor * .53 + step * .86;
      const r = 3.05;
      out.push({ x: Math.cos(a) * r, y: base + (step + 1) * 1.02 + .24, z: Math.sin(a) * r, w: 1.5, d: 1.45 });
    }
    const a = floor * .53 + 2.58;
    out.push({ x: Math.cos(a) * 3.9, y: base + 3.8, z: Math.sin(a) * 3.9, w: 1.7, d: 1.5 });
  }
  return out;
}
const map = platforms();
const powers = ['SPEED SURGE', 'DOUBLE JUMP', 'SHIELD', 'GRAPPLE', 'LAVA WARD', 'MAG-BOOTS', 'ANCHOR'];
const keys: Record<string, boolean> = {};

function Actor({ active, skin, sensitivity, report, end }: { active: boolean; skin: string; sensitivity: number; report: (s: GameSnapshot) => void; end: (won: boolean) => void }) {
  const group = useRef<THREE.Group>(null);
  const player = useRef({ x: 0, y: 1.2, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI, grounded: false, coyote: 0, double: false, elapsed: 0, lava: -7.5, stamina: 100, power: '', powerTime: 0, shield: 0, cooldown: 0, alive: true, lastReport: 0, bob: 0, picked: new Set<number>() });
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const touch = useRef({ x: 0, y: 0, jump: false, sprint: false });
  const dragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const yawRef = useRef(Math.PI);
  const pitchRef = useRef(.32);
  const platformList = useMemo(() => map, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => { keys[e.code] = true; if (e.code.startsWith('Digit')) activate(Number(e.code.slice(5)) - 1); };
    const up = (e: KeyboardEvent) => { keys[e.code] = false; };
    const start = () => { dragging.current = true; };
    const move = (e: PointerEvent) => {
      if (dragging.current && active) { yawRef.current -= e.movementX * sensitivity * .003; pitchRef.current = THREE.MathUtils.clamp(pitchRef.current + e.movementY * sensitivity * .002, -.1, .95); }
    };
    const stop = () => { dragging.current = false; };
    const wheel = (e: WheelEvent) => { camera.position.y += e.deltaY * .006; };
    const touchEvent = (e: Event) => { const d = (e as CustomEvent).detail; if (!d) return; touch.current = { ...touch.current, ...d }; };
    const activate = (idx: number) => {
      const p = player.current;
      if (!active || !p.alive || idx < 0 || idx > 6) return;
      const t = [8, 10, 7, 0, 9, 8, 0][idx];
      if (p.cooldown > 0) return;
      p.power = powers[idx]; p.powerTime = t; p.cooldown = idx === 3 || idx === 6 ? 6 : 12;
      if (idx === 2) p.shield = 7;
      if (idx === 4) p.shield = 9;
      if (idx === 6) { p.vy = 10.5; p.y += .16; p.alive = true; }
    };
    const powerEvt = (e: Event) => activate(Number((e as CustomEvent).detail) - 1);
    const element = gl.domElement;
    element.addEventListener('pointerdown', start); window.addEventListener('pointermove', move); window.addEventListener('pointerup', stop); element.addEventListener('wheel', wheel, { passive: true });
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('rise-input', touchEvent); window.addEventListener('rise-power', powerEvt);
    return () => { element.removeEventListener('pointerdown', start); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', stop); element.removeEventListener('wheel', wheel); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('rise-input', touchEvent); window.removeEventListener('rise-power', powerEvt); };
  }, [active, camera, gl, sensitivity]);

  useFrame((_, dt) => {
    const p = player.current;
    if (!active || !p.alive || !group.current) return;
    dt = Math.min(dt, .045);
    p.elapsed += dt;
    p.lava += dt * (.21 + Math.min(.13, p.elapsed / 2400));
    p.cooldown = Math.max(0, p.cooldown - dt);
    p.powerTime = Math.max(0, p.powerTime - dt);
    p.shield = Math.max(0, p.shield - dt);
    const forward = Number(keys.KeyW || keys.ArrowUp) - Number(keys.KeyS || keys.ArrowDown) - touch.current.y;
    const side = Number(keys.KeyD || keys.ArrowRight) - Number(keys.KeyA || keys.ArrowLeft) + touch.current.x;
    const moving = Math.abs(forward) + Math.abs(side) > .05;
    const sprinting = (keys.ShiftLeft || keys.ShiftRight || touch.current.sprint) && p.stamina > 1 && moving;
    const sprintFactor = sprinting ? 1.6 : 1;
    const powerFactor = p.power === powers[0] && p.powerTime > 0 ? 1.55 : 1;
    p.stamina = THREE.MathUtils.clamp(p.stamina + (sprinting ? -dt * 25 : dt * 13), 0, 100);
    const len = Math.hypot(forward, side) || 1;
    const f = forward / len, s = side / len;
    const speed = 5.2 * sprintFactor * powerFactor;
    const dx = (Math.sin(yawRef.current) * f + Math.cos(yawRef.current) * s) * speed;
    const dz = (Math.cos(yawRef.current) * f - Math.sin(yawRef.current) * s) * speed;
    p.vx = THREE.MathUtils.damp(p.vx, dx, p.grounded ? 13 : 4.5, dt);
    p.vz = THREE.MathUtils.damp(p.vz, dz, p.grounded ? 13 : 4.5, dt);
    const jump = keys.Space || keys.KeyE || touch.current.jump;
    if (jump && p.grounded) { p.vy = 8.6; p.grounded = false; p.double = true; }
    else if (jump && p.double && p.power === powers[1] && p.powerTime > 0) { p.vy = 8.2; p.double = false; }
    p.vy -= 21 * dt;
    const oldY = p.y;
    p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt;
    p.grounded = false;
    for (const platform of platformList) {
      if (p.vy <= 0 && oldY >= platform.y + .08 && p.y <= platform.y + .08 && Math.abs(p.x - platform.x) < platform.w / 2 + .24 && Math.abs(p.z - platform.z) < platform.d / 2 + .24) {
        p.y = platform.y + .08; p.vy = 0; p.grounded = true; p.double = true;
      }
    }
    // Collectible beacons are positioned at safe landings and grant one of seven active abilities.
    for (let i = 1; i < 10; i++) {
      const a = (i - 1) * .53 + .86;
      const x = Math.cos(a) * 3.05, z = Math.sin(a) * 3.05, y = Math.floor((i - 1) / 3) * 4.1 + ((i - 1) % 3 + 1) * 1.02 + .24;
      if (!p.picked.has(i) && Math.hypot(p.x - x, p.z - z) < 1.1 && Math.abs(p.y - y) < 1.4) { p.picked.add(i); p.power = powers[(i - 1) % powers.length]; p.powerTime = 14; p.cooldown = 0; }
    }
    if (p.y < p.lava + .5 && p.shield <= 0) { p.alive = false; end(false); }
    if (p.y > 105) { p.alive = false; end(true); }
    const target = new THREE.Vector3(p.x, p.y + 1.2, p.z);
    const cameraDist = 7.7;
    const desired = new THREE.Vector3(p.x - Math.sin(yawRef.current) * cameraDist * Math.cos(pitchRef.current), p.y + 3.4 + pitchRef.current * 2.5, p.z - Math.cos(yawRef.current) * cameraDist * Math.cos(pitchRef.current));
    camera.position.lerp(desired, 1 - Math.exp(-5 * dt)); camera.lookAt(target);
    group.current.position.set(p.x, p.y, p.z); group.current.rotation.y = Math.atan2(p.vx, p.vz);
    p.bob += dt * (moving ? sprinting ? 15 : 10 : 2);
    group.current.position.y += p.grounded && moving ? Math.abs(Math.sin(p.bob)) * .055 : 0;
    if (p.elapsed - p.lastReport > .12) {
      p.lastReport = p.elapsed;
      report({ height: Math.max(0, Math.floor(p.y / 4.1)), lava: p.lava, elapsed: p.elapsed, alive: p.alive, stamina: p.stamina, power: p.powerTime > 0 ? p.power : '', powerTime: p.powerTime, biome: ['INDUSTRIAL', 'SKYLINE', 'OVERGROWN', 'FROSTLINE', 'THE CALDERA', 'NEON DISTRICT', 'THE WILDS', 'CLOUD NINE', 'GOLDEN HOUR'][Math.min(8, Math.floor(p.y / 16))] });
    }
  });
  return <group ref={group} position={[0, 1.2, 0]}><PlayerModel color={skin} /></group>;
}

export default function Game({ active, skin, onUpdate, onEnd, sensitivity }: Props) {
  const [lava, setLava] = useState(-7.5); // mutable visual value mirrored from actor
  const latest = useRef<GameSnapshot>();
  const update = (s: GameSnapshot) => { latest.current = s; setLava(s.lava); onUpdate(s); };
  useEffect(() => { if (!active) { latest.current = undefined; setLava(-7.5); } }, [active]);
  return <Canvas shadows dpr={[1, 1.65]} camera={{ position: [0, 5, 9], fov: 48 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Suspense fallback={null}><World /><Lava height={lava} /><Actor active={active} skin={skin} sensitivity={sensitivity} report={update} end={onEnd} /></Suspense>
  </Canvas>;
}
