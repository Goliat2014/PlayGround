import {
  THREE, scene, mat, uniqueMat, mesh, addBox, addCylinder
} from './core.js';
import {
  islands, terrainHeightLocal, terrainHeightWorld, plateauDistance
} from './terrain.js';
import { blockedAt } from './core.js';
import { state } from './state.js';

export const FRUITS = {
  gum: {
    id: 'gum', name: 'Gummifrucht', icon: '🍈', color: 0xd98a3b, glow: 0xffb347,
    power: 'elastic', flavor: 'Dein Körper wird zu elastischem Gummi.',
    skill: {
      name: 'Gum-Gum-Rakete', icon: '🥊', cooldown: 5,
      desc: 'Schleudert eine dehnbare Gummi-Faust bis zu 12 m nach vorn. 5 Schaden und starker Rückstoß.'
    }
  },
  flame: {
    id: 'flame', name: 'Flammenfrucht', icon: '🔥', color: 0xe4552d, glow: 0xff7a2a,
    power: 'elemental', flavor: 'Du beherrschst Feuer, das selbst auf dem Meer brennt.',
    skill: {
      name: 'Feuersturm', icon: '🔥', cooldown: 7,
      desc: 'Entfesselt einen Feuerring (10 m). 4 Schaden plus 3 s Brandschaden an allen Gegnern.'
    }
  },
  beast: {
    id: 'beast', name: 'Tierfrucht · Löwe', icon: '🦁', color: 0xb8862f, glow: 0xffd15a,
    power: 'beast', flavor: 'Verwandle dich für kurze Zeit in eine rasende Bestie.',
    skill: {
      name: 'Bestienwandlung', icon: '🦁', cooldown: 14,
      desc: '8 s Löwenform: +25 % Tempo, +3 Schaden, 25 % weniger Schaden, Schockbrüllen.'
    }
  },
  gravity: {
    id: 'gravity', name: 'Schwerkraftfrucht', icon: '🌀', color: 0x5b3f95, glow: 0x9a6dff,
    power: 'gravity', flavor: 'Die Schwerkraft gehorcht deinem Willen.',
    skill: {
      name: 'Schwerkraftkern', icon: '🌀', cooldown: 8,
      desc: 'Zieht alle Gegner im Umkreis von 20 m zu dir und verursacht 3 Schaden.'
    }
  }
};

export const FRUIT_ORDER = ['gum', 'flame', 'beast', 'gravity'];

const PICKUP_SPOTS = [
  { id: 'gum', islandId: 'sonneninsel', lx: 12, lz: 18 },
  { id: 'flame', islandId: 'feuerberg', lx: -14, lz: 20 },
  { id: 'beast', islandId: 'nebeldschungel', lx: -16, lz: 20 },
  { id: 'gravity', islandId: 'himmelsinsel', lx: -10, lz: 24 }
];

const pickups = [];
const effects = [];
const cooldowns = { gum: 0, flame: 0, beast: 0, gravity: 0 };
let beastTimer = 0;
let weak = false;
let heroCtx = null;
let pickupRoot = null;

function findOpenSpot(island, lx, lz) {
  for (let r = 0; r < 10; r++) {
    for (let a = 0; a < 8; a++) {
      const ang = a * Math.PI / 4 + r * 0.4;
      const ox = lx + Math.cos(ang) * r * 1.6;
      const oz = lz + Math.sin(ang) * r * 1.6;
      if (island.isSky) {
        if (!blockedAt(island.x + ox, island.z + oz, 1.2)) return { x: ox, y: island.y, z: oz };
        continue;
      }
      if (terrainHeightLocal(island, ox, oz) < 0.9) continue;
      if (plateauDistance(island, ox, oz) < 1.1) continue;
      if (blockedAt(island.x + ox, island.z + oz, 1.2)) continue;
      return { x: ox, y: terrainHeightLocal(island, ox, oz), z: oz };
    }
  }
  return { x: lx, y: island.isSky ? island.y : Math.max(1, terrainHeightLocal(island, lx, lz)), z: lz };
}

function buildFruitModel(fruit) {
  const group = new THREE.Group();
  const bodyMat = uniqueMat({
    color: fruit.color, roughness: 0.32, metalness: 0.08,
    emissive: fruit.glow, emissiveIntensity: 0.55
  });
  const body = mesh(new THREE.SphereGeometry(0.62, 18, 14), bodyMat, group);
  body.scale.set(1, 0.92, 1);
  const stem = addCylinder(group, mat(0x4c6b35, 0.9), 0.07, 0.1, 0.48, 0, 0.62, 0, 7);
  stem.rotation.z = 0.28;
  const leaf = mesh(new THREE.ConeGeometry(0.2, 0.52, 5), mat(0x6fa447, 0.85), group);
  leaf.position.set(0.2, 0.82, 0);
  leaf.rotation.z = -0.9;

  const swirlMat = uniqueMat({
    color: 0xfff1c4, roughness: 0.35, emissive: fruit.glow, emissiveIntensity: 0.9
  });
  for (let i = 0; i < 2; i++) {
    const swirl = mesh(new THREE.TorusGeometry(0.63, 0.055, 6, 22, Math.PI * 1.35), swirlMat, group, false, false);
    swirl.rotation.set(i === 0 ? Math.PI / 2 : 0.6, i * 1.4, i * 0.8);
  }
  const haloMat = uniqueMat({
    color: fruit.glow, roughness: 0.3, emissive: fruit.glow, emissiveIntensity: 1.5,
    transparent: true, opacity: 0.7, depthWrite: false
  });
  const halo = mesh(new THREE.TorusGeometry(1.12, 0.075, 8, 32), haloMat, group, false, false);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = -0.45;
  const pillar = mesh(new THREE.ConeGeometry(0.9, 7.5, 16, 1, true), uniqueMat({
    color: fruit.glow, roughness: 0.4, emissive: fruit.glow, emissiveIntensity: 0.85,
    transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false
  }), group, false, false);
  pillar.position.y = 2.2;
  pillar.rotation.x = Math.PI;
  group.userData = { body, halo, pillar };
  return group;
}

export function initDevilFruits(ctx = {}) {
  heroCtx = ctx;
  pickupRoot = new THREE.Group();
  scene.add(pickupRoot);
  for (const spot of PICKUP_SPOTS) {
    const island = spot.islandId === 'himmelsinsel'
      ? (ctx.skyIsland || null)
      : islands.find((i) => i.id === spot.islandId);
    if (!island) continue;
    const open = findOpenSpot(island, spot.lx, spot.lz);
    const fruit = FRUITS[spot.id];
    const model = buildFruitModel(fruit);
    const wx = island.x + open.x;
    const wz = island.z + open.z;
    const baseY = (island.isSky ? island.y : terrainHeightWorld(island, wx, wz)) + 1.55;
    model.position.set(wx, baseY, wz);
    pickupRoot.add(model);
    pickups.push({ id: spot.id, model, baseY, phase: pickups.length * 1.7, collected: false });
  }
}

export function collectFruit(id) {
  const fruit = FRUITS[id];
  if (!fruit) return null;
  const previous = state.devilFruit;
  state.devilFruit = id;
  state.fruitsFound[id] = true;
  cooldowns[id] = 0;
  for (const c of Object.keys(cooldowns)) {
    if (c !== id) cooldowns[c] = Math.max(cooldowns[c], 0);
  }
  return { fruit, previous, firstFruit: !state.hasFruit };
}

export function hasFruit(id) {
  return Boolean(id && FRUITS[id]);
}

export function currentFruit() {
  return state.devilFruit ? FRUITS[state.devilFruit] : null;
}

export function ownedFruits() {
  return FRUIT_ORDER.filter((id) => state.fruitsFound?.[id]);
}

export function cycleFruit() {
  const owned = ownedFruits();
  if (owned.length < 2) return null;
  const idx = owned.indexOf(state.devilFruit);
  const next = owned[(idx + 1) % owned.length];
  state.devilFruit = next;
  return FRUITS[next];
}

export function setSeawater(flag) {
  weak = Boolean(flag);
}

export function isFruitWeak() {
  return weak;
}

export function beastActive() {
  return beastTimer > 0;
}

export function getFruitHud() {
  const fruit = currentFruit();
  if (!fruit) return { fruit: null, ready: false, cooldown: 0, cdMax: 1, weak: false, beastTime: 0 };
  const cdMax = Math.max(fruit.skill.cooldown, state.fightingStyle === 'brawler' && fruit.id === 'beast' ? 10 : fruit.skill.cooldown);
  const cd = cooldowns[fruit.id] || 0;
  return {
    fruit, ready: cd <= 0 && !weak, cooldown: cd, cdMax,
    weak, beastTime: beastTimer
  };
}

export function getFruitModifiers() {
  if (!state.devilFruit) return { speedMul: 1, damageBonus: 0, defenseMul: 1, scaleMul: 1 };
  const beast = beastTimer > 0;
  return {
    speedMul: weak ? 0.55 : (beast ? 1.25 : 1),
    damageBonus: beast ? 3 : 0,
    defenseMul: beast ? 0.75 : 1,
    scaleMul: beast ? 1.16 : 1,
    weak
  };
}

function addEffect(object, ttl, update) {
  scene.add(object);
  const fx = { object, ttl, maxTtl: ttl, update };
  effects.push(fx);
  return fx;
}

function ringEffect(px, pz, py, radius, color, ttl, yScale = 1) {
  const material = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
    depthWrite: false, toneMapped: false
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.35, radius, 40), material);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(px, py + 0.15, pz);
  ring.scale.y = yScale;
  return addEffect(ring, ttl, (fx, t) => {
    const p = 1 - t / fx.maxTtl;
    ring.scale.setScalar(0.45 + p * 0.75);
    ring.scale.z = 1;
    material.opacity = Math.max(0, p * 0.9);
  });
}

export function activateFruitSkill() {
  const fruit = currentFruit();
  if (!fruit) return { ok: false, msg: '' };
  if (weak) {
    return { ok: false, msg: '🌊 Seewasser-Schwäche! Deine Teufelsfrucht-Kraft ist gelähmt.' };
  }
  if ((cooldowns[fruit.id] || 0) > 0) {
    return { ok: false, msg: `⏳ ${fruit.skill.name} lädt noch ${Math.ceil(cooldowns[fruit.id])} s.` };
  }
  if (!heroCtx) return { ok: false, msg: '' };
  const player = heroCtx.getPlayer();
  const enemies = heroCtx.getEnemies();
  const fx = -Math.sin(player.rotY), fz = -Math.cos(player.rotY);
  cooldowns[fruit.id] = fruit.skill.cooldown;

  if (fruit.id === 'gum') {
    const reach = 12;
    let hits = 0;
    for (const e of enemies) {
      if (e.dead) continue;
      const dx = e.x - player.x, dz = e.z - player.z;
      const d = Math.hypot(dx, dz);
      if (d > reach) continue;
      const dot = d < 0.001 ? 1 : (dx * fx + dz * fz) / d;
      if (dot < 0.08 && d > 2.4) continue;
      heroCtx.damageEnemy(e, 5 + (beastTimer > 0 ? 3 : 0), 4.2, 'gum');
      hits++;
    }
    const armMat = uniqueMat({ color: 0xe7a556, roughness: 0.55, emissive: 0xff8a2a, emissiveIntensity: 0.35 });
    const arm = mesh(new THREE.CylinderGeometry(0.42, 0.6, reach, 10), armMat, scene, false, false);
    arm.rotation.x = Math.PI / 2;
    arm.rotation.y = player.rotY;
    arm.position.set(player.x + fx * reach * 0.5, player.y + 2.3, player.z + fz * reach * 0.5);
    const dir = Math.atan2(fx, fz);
    arm.rotation.y = dir;
    arm.rotation.x = Math.PI / 2;
    addEffect(arm, 0.32, (fxx, t) => {
      const p = 1 - t / fxx.maxTtl;
      arm.scale.set(1 - p * 0.55, 0.75 + Math.sin(p * Math.PI) * 0.6, 1 - p * 0.55);
      arm.position.set(
        player.x + fx * reach * (0.35 + p * 0.35),
        player.y + 2.3,
        player.z + fz * reach * (0.35 + p * 0.35)
      );
      armMat.opacity = 1;
    });
    return { ok: true, msg: `🥊 ${fruit.skill.name}! ${hits ? `${hits} Treffer!` : 'Daneben – aber elastisch!'}` };
  }

  if (fruit.id === 'flame') {
    const radius = 10;
    let hits = 0;
    for (const e of enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - player.x, e.z - player.z);
      if (d > radius) continue;
      heroCtx.damageEnemy(e, 4, 1.4, 'flame');
      addBurn(e, 3, 1);
      hits++;
    }
    ringEffect(player.x, player.z, player.y, radius, 0xff6a1e, 0.72);
    const burst = new THREE.Group();
    burst.position.set(player.x, player.y + 0.2, player.z);
    const fireMat = uniqueMat({ color: 0xff8a2a, roughness: 0.5, emissive: 0xff5410, emissiveIntensity: 2.2 });
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2;
      const flame = mesh(new THREE.ConeGeometry(0.62, 3.8, 7), fireMat, burst, false, false);
      flame.position.set(Math.cos(a) * 3.8, 1.7, Math.sin(a) * 3.8);
    }
    addEffect(burst, 0.8, (fxx, t) => {
      const p = 1 - t / fxx.maxTtl;
      burst.scale.setScalar(0.55 + p * 1.4);
      burst.rotation.y += 0.04;
      fireMat.opacity = Math.max(0, p);
    });
    return { ok: true, msg: `🔥 ${fruit.skill.name}! ${hits ? `${hits} Gegner in Flammen!` : 'Die Flammen toben!'}` };
  }

  if (fruit.id === 'beast') {
    beastTimer = 8;
    for (const e of enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - player.x, e.z - player.z);
      if (d < 6.5) heroCtx.damageEnemy(e, 1 + (d < 3 ? 1 : 0), 2.5, 'roar');
    }
    ringEffect(player.x, player.z, player.y, 7, 0xffcf4a, 0.65);
    return { ok: true, msg: '🦁 Bestienwandlung! 8 Sekunden Löwenkraft.' };
  }

  // gravity
  {
    const radius = 20;
    let hits = 0;
    for (const e of enemies) {
      if (e.dead) continue;
      const dx = player.x - e.x, dz = player.z - e.z;
      const d = Math.hypot(dx, dz);
      if (d > radius) continue;
      heroCtx.pullEnemy(e, player.x, player.z, Math.max(0, d - 3.2));
      heroCtx.damageEnemy(e, 3 + (beastTimer > 0 ? 3 : 0), 0, 'gravity');
      hits++;
    }
    ringEffect(player.x, player.z, player.y, radius, 0x8f63ff, 0.85);
    const core = mesh(new THREE.SphereGeometry(1.6, 18, 14), uniqueMat({
      color: 0x2a144d, roughness: 0.2, emissive: 0x7c4dff, emissiveIntensity: 1.4,
      transparent: true, opacity: 0.85
    }), scene, false, false);
    core.position.set(player.x, player.y + 2.6, player.z);
    addEffect(core, 0.78, (fxx, t) => {
      const p = 1 - t / fxx.maxTtl;
      core.scale.setScalar(0.4 + Math.sin(p * Math.PI) * 2.4);
      core.rotation.y += 0.1;
      core.material.opacity = Math.max(0, 1 - p) * 0.85;
    });
    return { ok: true, msg: `🌀 ${fruit.skill.name}! ${hits ? `${hits} Gegner herangezogen!` : 'Die Schwerkraft bebt!'}` };
  }
}

function addBurn(enemy, duration, dps) {
  const orb = mesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial({
    color: 0xff7a2a, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false
  }), scene, false, false);
  let tick = 0;
  addEffect(orb, duration, (fx, t, dt, elapsed) => {
    fx.acc = (fx.acc || 0) + dt;
    orb.position.set(enemy.x, enemy.root.position.y + 3.2 + Math.sin(elapsed * 9) * 0.2, enemy.z);
    if (fx.acc >= 0.45) {
      fx.acc = 0;
      if (!enemy.dead && heroCtx) heroCtx.damageEnemy(enemy, 1, 0, 'burn');
      else fx.ttl = 0;
    }
    orb.material.opacity = Math.max(0, Math.min(0.85, t * 1.3));
    tick++;
  });
}

export function updateDevilFruits(dt, elapsed, focus, sailing) {
  if (updateDevilFruits.ctx) { /* no-op, keeps hot path simple */ }
  for (const id of Object.keys(cooldowns)) {
    if (cooldowns[id] > 0) cooldowns[id] = Math.max(0, cooldowns[id] - dt);
  }
  if (beastTimer > 0) beastTimer = Math.max(0, beastTimer - dt);

  for (const p of pickups) {
    if (p.collected) continue;
    p.model.position.y = p.baseY + Math.sin(elapsed * 1.9 + p.phase) * 0.28;
    p.model.rotation.y += dt * 1.25;
    p.model.userData.halo.rotation.z += dt * 0.9;
    p.model.userData.halo.scale.setScalar(1 + Math.sin(elapsed * 2.4 + p.phase) * 0.08);
    if (!sailing && focus) {
      const d = Math.hypot(focus.x - p.model.position.x, focus.z - p.model.position.z);
      const dy = Math.abs((focus.y ?? p.model.position.y) - p.model.position.y);
      if (d < 3.2 && dy < 5.5) {
        p.collected = true;
        pickupRoot.remove(p.model);
        heroCtx?.onCollect?.(p.id);
      }
    }
  }

  for (let i = effects.length - 1; i >= 0; i--) {
    const fx = effects[i];
    fx.ttl -= dt;
    if (fx.ttl <= 0) {
      scene.remove(fx.object);
      if (fx.object.geometry) fx.object.geometry.dispose?.();
      effects.splice(i, 1);
      continue;
    }
    fx.update?.(fx, fx.ttl, dt, elapsed);
  }
}

export function getFruitPickups() {
  return pickups.map((p) => ({ id: p.id, collected: p.collected, x: p.model.position.x, y: p.model.position.y, z: p.model.position.z }));
}

export function resetFruitCooldowns() {
  for (const id of Object.keys(cooldowns)) cooldowns[id] = 0;
  beastTimer = 0;
  weak = false;
}
