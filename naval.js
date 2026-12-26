import {
  THREE, scene, mat, uniqueMat, mesh, addBox, addCylinder
} from './core.js';
import { islands, WATER_Y, surfaceAt, waveHeightAt } from './terrain.js';
import { ship } from './ship.js';
import { state } from './state.js';

export const patrols = [];
const shots = [];
let hooks = {};
let playerCannonCd = 0;
let nextId = 0;

function buildPatrolModel(faction) {
  const group = new THREE.Group();
  const hullMat = mat(faction === 'navy' ? 0x3c4a5c : 0x3e2d2a, 0.9);
  const deckMat = mat(0x8a6a46, 0.9);
  const mast = mat(0x4c3422, 0.9);
  addBox(group, hullMat, 3.6, 1.7, 9.4, 0, 0.4, 0);
  addBox(group, mat(0x2b2320, 0.9), 3.82, 0.24, 9.7, 0, 1.26, 0);
  addBox(group, deckMat, 3.35, 0.16, 8.4, 0, 1.4, 0.15);
  addBox(group, hullMat, 2.6, 1.5, 2.4, 0, 0.42, 5.5);
  addBox(group, hullMat, 1.5, 1.25, 1.7, 0, 0.42, 7.2);
  addCylinder(group, mast, 0.15, 0.24, 12.4, 0, 7.0, -0.6, 8);
  addBox(group, mast, 5.4, 0.17, 0.17, 0, 10.0, -0.6);
  const sailMat = uniqueMat({
    color: faction === 'navy' ? 0xe8eef4 : 0x2b2b31,
    roughness: 0.9, side: THREE.DoubleSide,
    emissive: faction === 'navy' ? 0x1d3f66 : 0x44201c, emissiveIntensity: 0.25
  });
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 5.0), sailMat);
  sail.position.set(0, 7.2, -0.45);
  sail.castShadow = true;
  group.add(sail);
  const emblem = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 18),
    uniqueMat({ color: faction === 'navy' ? 0x274c83 : 0xb3302c, roughness: 0.6, side: THREE.DoubleSide })
  );
  emblem.position.set(0, 7.2, -0.38);
  group.add(emblem);
  const flag = addBox(group, mat(faction === 'navy' ? 0x2c5d9a : 0x9c2626, 0.9), 1.8, 0.95, 0.08, 0.95, 13.6, -0.6, false);
  void flag;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const cannon = addCylinder(group, mat(0x2e3134, 0.5, 0.5), 0.16, 0.22, 1.5, side * 1.7, 1.15, -1.6 + i * 2.8, 8);
      cannon.rotation.x = Math.PI / 2;
    }
    addBox(group, mat(0x5c6f83, 0.7), 0.2, 0.5, 8.0, side * 1.78, 1.55, 0);
  }
  const glow = uniqueMat({ color: 0xffe49c, roughness: 0.3, emissive: 0xffb347, emissiveIntensity: 1.5 });
  addBox(group, glow, 0.42, 0.52, 0.16, 0, 2.9, 3.2, false);
  group.scale.setScalar(1.25);
  return group;
}

function refreshStats(p) {
  const rank = Math.min(4, Math.floor((state.bounty || 0) / 320));
  p.tier = rank;
  p.maxHp = 32 + rank * 14;
  p.hp = p.maxHp;
  p.damage = 6 + rank * 2;
  p.bounty = 70 + rank * 35;
  p.gold = 55 + rank * 28;
  p.chaseSpeed = 58 + rank * 9;
}

function spawnAtHome(p) {
  const a = p.orbitAngle;
  p.x = p.homeX + Math.cos(a) * p.orbitR;
  p.z = p.homeZ + Math.sin(a) * p.orbitR * 0.86;
  p.heading = -a + Math.PI / 2;
  p.fireCd = 1.8 + Math.random() * 1.6;
  p.alerted = false;
}

function makePatrol(island, faction, orbitR, angle, dir, orbitSpeed, name) {
  const group = buildPatrolModel(faction);
  scene.add(group);
  const p = {
    id: ++nextId, islandId: island.id, faction, name,
    group, x: 0, z: 0, heading: 0,
    homeX: island.x, homeZ: island.z, orbitR, orbitAngle: angle, orbitSpeed, dir,
    speed: 0, fireCd: 2, dead: false, respawn: 0, hitFlash: 0, alerted: false,
    tier: 0, hp: 32, maxHp: 32, damage: 6, bounty: 70, gold: 55, chaseSpeed: 58
  };
  refreshStats(p);
  spawnAtHome(p);
  patrols.push(p);
  return p;
}

export function initNaval(opts = {}) {
  hooks = opts;
  patrols.length = 0;
  for (const island of islands) {
    const near = island.id === 'windrufer';
    makePatrol(island, 'navy', island.r + (near ? 115 : 150), Math.PI * 0.35, 1, 15, 'Marine-Patrouille');
    makePatrol(island, island.id === 'piratenstadt' ? 'navy' : 'pirate', island.r + 205, Math.PI * 1.15, -1, 12,
      island.id === 'piratenstadt' ? 'Marine-Kriegsschiff' : 'Piratenjäger');
  }
}

export function nearestPatrol(x, z, maxDist = Infinity) {
  let best = null, bestD = maxDist;
  for (const p of patrols) {
    if (p.dead) continue;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function spawnBall(from, to, kind, target, dmg, speed = 320) {
  const color = kind === 'player' ? 0xffcf6a : 0xff7458;
  const ball = mesh(
    new THREE.SphereGeometry(kind === 'player' ? 0.9 : 0.75, 8, 6),
    new THREE.MeshBasicMaterial({ color, toneMapped: false }),
    scene, false, false
  );
  ball.position.set(from.x, from.y, from.z);
  const dist = Math.hypot(to.x - from.x, to.z - from.z);
  shots.push({
    mesh: ball, kind, target, dmg,
    x: from.x, y: from.y, z: from.z,
    tx: to.x, ty: to.y, tz: to.z,
    t: 0, dur: Math.max(0.16, dist / speed)
  });
}

export function firePlayerCannons(extra = {}) {
  if (playerCannonCd > 0) return { fired: false, cooling: true };
  if (!ship.sailing) return { fired: false };
  const target = nearestPatrol(ship.x, ship.z, 300);
  if (!target) return { fired: false, msg: 'Kein feindliches Schiff in Kanonenreichweite.' };
  playerCannonCd = 1.35;
  const dmg = 14 + (state.shipTier || 0) * 8 + (extra.cannonBonus || 0);
  const fx = Math.sin(ship.heading), fz = Math.cos(ship.heading);
  const rx = Math.cos(ship.heading), rz = -Math.sin(ship.heading);
  const from = {
    x: ship.x + rx * (dmg > 0 ? 3.2 : 0) + fx * 2.5,
    y: 3.6,
    z: ship.z + rz * 3.2 + fz * 2.5
  };
  spawnBall(from, { x: target.x, y: 4.2, z: target.z }, 'player', target, dmg, 300);
  return { fired: true, target, dmg };
}

export function damagePatrol(patrol, dmg, source = 'player') {
  if (!patrol || patrol.dead) return false;
  patrol.hp -= dmg;
  patrol.hitFlash = 0.25;
  if (patrol.hp <= 0) {
    patrol.hp = 0;
    patrol.dead = true;
    patrol.respawn = 55;
    patrol.alerted = false;
    patrol.group.visible = false;
    hooks.onSunk?.(patrol, source);
    return true;
  }
  if (source === 'ship' || source === 'crew') patrol.alerted = true;
  return false;
}

function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.t += dt;
    const k = Math.min(1, s.t / s.dur);
    // Parabolic arc for cannonballs.
    const arc = Math.sin(k * Math.PI) * 6.5;
    s.mesh.position.set(
      s.x + (s.tx - s.x) * k,
      s.y + (s.ty - s.y) * k + arc,
      s.z + (s.tz - s.z) * k
    );
    s.mesh.rotation.y += dt * 6;
    if (k >= 1) {
      scene.remove(s.mesh);
      s.mesh.geometry.dispose();
      s.mesh.material.dispose();
      if (s.kind === 'player') {
        if (s.target && !s.target.dead) damagePatrol(s.target, s.dmg, 'ship');
      } else if (ship.sailing) {
        hooks.onPlayerHit?.(s.dmg, s.target);
      }
      shots.splice(i, 1);
    }
  }
}

export function updateNaval(dt, elapsed, ctx = {}) {
  playerCannonCd = Math.max(0, playerCannonCd - dt);
  updateShots(dt);

  for (const p of patrols) {
    if (p.dead) {
      p.respawn -= dt;
      if (p.respawn <= 0) {
        refreshStats(p);
        spawnAtHome(p);
        p.dead = false;
        p.group.visible = true;
      }
      continue;
    }
    p.fireCd = Math.max(0, p.fireCd - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    const dxS = ship.x - p.x, dzS = ship.z - p.z;
    const distShip = Math.hypot(dxS, dzS);
    const chasing = Boolean(ctx.sailing && distShip < 640);
    if (chasing && !p.alerted) {
      p.alerted = true;
      hooks.onAlert?.(p);
    } else if (!chasing && distShip > 900) {
      p.alerted = false;
    }

    if (chasing) {
      const desired = Math.atan2(dxS, dzS);
      let diff = desired - p.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.heading += diff * Math.min(1, dt * 1.4);
      const moveDist = p.chaseSpeed * dt;
      const nx = p.x + Math.sin(p.heading) * moveDist;
      const nz = p.z + Math.cos(p.heading) * moveDist;
      if (surfaceAt(nx, nz) < WATER_Y - 1.2) {
        p.x = nx; p.z = nz;
      } else {
        p.heading += dt * 0.8;
      }
      if (distShip < 285 && p.fireCd <= 0) {
        p.fireCd = 3.1 + (p.id % 3) * 0.3;
        const lead = Math.min(1.4, distShip / 260);
        const tx = ship.x + Math.sin(ship.heading) * ship.speed * lead * 0.35;
        const tz = ship.z + Math.cos(ship.heading) * ship.speed * lead * 0.35;
        spawnBall({ x: p.x, y: 4.0, z: p.z }, { x: tx, y: 3.2, z: tz }, 'enemy', p, p.damage, 240);
      }
    } else {
      p.orbitAngle += p.dir * (p.orbitSpeed / Math.max(40, p.orbitR)) * dt;
      const tx = p.homeX + Math.cos(p.orbitAngle) * p.orbitR;
      const tz = p.homeZ + Math.sin(p.orbitAngle) * p.orbitR * 0.86;
      const dx = tx - p.x, dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.5) {
        const desired = Math.atan2(dx, dz);
        let diff = desired - p.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.heading += diff * Math.min(1, dt * 0.8);
        const step = Math.min(d, p.orbitSpeed * dt * 1.6);
        p.x += dx / d * step;
        p.z += dz / d * step;
      }
    }

    const wave = waveHeightAt(p.x, p.z, elapsed);
    p.group.position.set(p.x, WATER_Y + 0.45 + wave * 0.7, p.z);
    p.group.rotation.set(Math.sin(elapsed * 1.2 + p.id) * 0.05, p.heading, Math.sin(elapsed * 0.9 + p.id * 1.7) * 0.07);
    const flash = p.hitFlash > 0 ? 1 + p.hitFlash * 0.9 : 1;
    p.group.scale.setScalar(1.25 * flash);
  }
}

export function resetPlayerCannonCooldown() {
  playerCannonCd = 0;
}
