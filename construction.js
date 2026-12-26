import {
  THREE, scene, mat, uniqueMat, mesh, addBox, addCylinder, addColliderFromCenter, colliders
} from './core.js';
import { state, BUILDABLES, BUILD_LIMIT } from './state.js';
import { surfaceAt, WATER_Y } from './terrain.js';

// Vom Spiel gesetzte Prüfungen (Gelände, Gebäude, Himmelinsel).
let placementValidator = null;
let groundResolver = null;

export function setConstructionContext({ validator, groundY } = {}) {
  if (validator) placementValidator = validator;
  if (groundY) groundResolver = groundY;
}

export const placedStructures = [];
const tracers = [];

function buildGroundY(x, z) {
  return groundResolver ? groundResolver(x, z) : surfaceAt(x, z);
}

function woodMat() { return mat(0x6b4426, 0.88); }
function woodDarkMat() { return mat(0x452b18, 0.9); }
function stoneMat() { return mat(0x7d7a72, 0.95); }
function ironMat() { return mat(0x3e4348, 0.55, 0.55); }

function createCampfire(root) {
  const stone = stoneMat();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const rock = mesh(new THREE.DodecahedronGeometry(0.24 + (i % 3) * 0.04, 0), stone, root);
    rock.position.set(Math.cos(a) * 0.78, 0.16, Math.sin(a) * 0.78);
    rock.rotation.set(i * 0.7, i * 1.1, i * 0.4);
  }
  const logMat = woodDarkMat();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const log = addCylinder(root, logMat, 0.11, 0.13, 1.35, Math.cos(a) * 0.24, 0.34, Math.sin(a) * 0.24, 8);
    log.rotation.z = 1.05;
    log.rotation.y = -a;
  }
  const flameMatA = uniqueMat({ color: 0xffb43c, emissive: 0xff7a18, emissiveIntensity: 2.2, roughness: 0.4, transparent: true, opacity: 0.92 });
  const flameMatB = uniqueMat({ color: 0xffe27a, emissive: 0xffc44a, emissiveIntensity: 2.5, roughness: 0.3, transparent: true, opacity: 0.95 });
  const flames = [];
  const f1 = mesh(new THREE.ConeGeometry(0.38, 1.15, 8), flameMatA, root, false, false);
  f1.position.y = 1.05;
  const f2 = mesh(new THREE.ConeGeometry(0.25, 0.82, 7), flameMatB, root, false, false);
  f2.position.set(0.16, 1.2, 0.08);
  const f3 = mesh(new THREE.ConeGeometry(0.22, 0.7, 7), flameMatA, root, false, false);
  f3.position.set(-0.17, 1.12, -0.1);
  flames.push(f1, f2, f3);
  const light = new THREE.PointLight(0xffa44a, 2.4, 13, 1.8);
  light.position.set(0, 1.5, 0);
  root.add(light);
  // Kleiner Scheit-Haufen neben dem Feuer.
  addBox(root, woodMat(), 0.24, 0.2, 1.1, 1.15, 0.1, 0.2).rotation.y = 0.4;
  addBox(root, woodMat(), 0.24, 0.2, 1.1, 1.22, 0.3, 0.24).rotation.y = 0.1;
  return { flames, light };
}

function createBarricade(root) {
  const wood = woodMat();
  const dark = woodDarkMat();
  const iron = ironMat();
  for (const x of [-1.3, -0.45, 0.45, 1.3]) {
    addBox(root, dark, 0.2, 1.75, 0.22, x, 0.87, 0);
    const tip = mesh(new THREE.ConeGeometry(0.17, 0.36, 4), dark, root);
    tip.position.set(x, 1.93, 0);
    tip.rotation.y = Math.PI / 4;
  }
  for (const [y, tilt] of [[0.48, 0.05], [1.02, -0.04], [1.5, 0.03]]) {
    const plank = addBox(root, wood, 2.95, 0.24, 0.12, 0, y, 0.16);
    plank.rotation.z = tilt;
  }
  for (const x of [-1.3, 1.3]) {
    addBox(root, iron, 0.26, 0.1, 0.28, x, 1.62, 0.02);
    addBox(root, iron, 0.26, 0.1, 0.28, x, 0.42, 0.02);
  }
  // Schild mit Warnzeichen.
  const plate = addBox(root, dark, 0.7, 0.42, 0.08, 0, 1.14, 0.25);
  plate.rotation.z = -0.06;
}

function createLazarett(root) {
  const canvasMat = mat(0xd8d0ba, 0.92);
  const roofMat = mat(0x8f3b31, 0.86);
  const wood = woodDarkMat();
  addBox(root, canvasMat, 4.1, 2.1, 3.0, 0, 1.05, 0);
  // Zeltdach als schräges Prisma.
  const roofL = addBox(root, roofMat, 2.5, 0.14, 3.35, -1.06, 2.35, 0);
  roofL.rotation.z = 0.62;
  const roofR = addBox(root, roofMat, 2.5, 0.14, 3.35, 1.06, 2.35, 0);
  roofR.rotation.z = -0.62;
  addCylinder(root, wood, 0.08, 0.08, 3.1, 0, 2.9, 0, 6);
  // Rotkreuz an der Front.
  const red = mat(0xc93a32, 0.7);
  addBox(root, red, 0.62, 0.18, 0.07, 0, 1.42, -1.53);
  addBox(root, red, 0.18, 0.62, 0.07, 0, 1.42, -1.53);
  // Eingang und Krankenliege.
  addBox(root, mat(0x1d2f38, 0.95), 1.05, 1.55, 0.08, 0, 0.78, -1.54);
  addBox(root, mat(0x6a8a6c, 0.85), 1.8, 0.16, 0.72, 1.7, 0.45, 0.4);
  for (const z of [0.12, 0.68]) {
    addBox(root, wood, 0.14, 0.4, 0.14, 1.05, 0.2, z);
    addBox(root, wood, 0.14, 0.4, 0.14, 2.35, 0.2, z);
  }
  // Warmes Laternenlicht.
  const lampMat = uniqueMat({ color: 0xffe6a0, emissive: 0xffb84a, emissiveIntensity: 1.7, roughness: 0.35 });
  const lamp = addCylinder(root, lampMat, 0.11, 0.13, 0.28, -1.65, 2.0, -1.12, 8, false);
  const light = new THREE.PointLight(0xffd27a, 1.1, 8, 1.8);
  light.position.set(-1.65, 2.15, -1.12);
  root.add(light);
  return { lamp, light };
}

function createTurret(root) {
  const stone = stoneMat();
  const wood = woodMat();
  const dark = woodDarkMat();
  const iron = ironMat();
  // Steinsockel & Holzturm
  addCylinder(root, stone, 1.2, 1.42, 0.62, 0, 0.31, 0, 12);
  for (const x of [-0.62, 0.62]) {
    for (const z of [-0.62, 0.62]) {
      addBox(root, dark, 0.22, 2.0, 0.22, x, 1.15, z);
    }
  }
  addBox(root, wood, 1.65, 0.22, 1.65, 0, 2.05, 0);
  addBox(root, wood, 1.9, 0.16, 1.9, 0, 2.34, 0);
  // Brüstung
  for (const [x, z, w, d] of [[0, 0.86, 1.9, 0.14], [0, -0.86, 1.9, 0.14], [0.86, 0, 0.14, 1.9], [-0.86, 0, 0.14, 1.9]]) {
    addBox(root, dark, w, 0.42, d, x, 2.63, z);
  }
  const head = new THREE.Group();
  head.position.set(0, 2.8, 0);
  root.add(head);
  addCylinder(head, iron, 0.34, 0.42, 0.38, 0, 0.12, 0, 10);
  const barrel = addCylinder(head, iron, 0.16, 0.22, 1.7, 0, 0.43, -0.86, 10);
  barrel.rotation.x = Math.PI / 2;
  addCylinder(head, iron, 0.25, 0.25, 0.26, 0, 0.43, -1.66, 10).rotation.x = Math.PI / 2;
  const banner = addBox(root, mat(0xb43a2e, 0.85), 0.9, 0.5, 0.06, 0.92, 1.62, 0.86);
  banner.rotation.y = -0.2;
  return { head, barrel };
}

function buildMesh(id, x, y, z, rotY) {
  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.rotation.y = rotY;
  let extra = {};
  if (id === 'campfire') extra = createCampfire(root);
  else if (id === 'barricade') createBarricade(root);
  else if (id === 'lazarett') extra = createLazarett(root);
  else if (id === 'turret') extra = createTurret(root);
  scene.add(root);
  return { root, ...extra };
}

export function canPlaceAt(x, z, radius = 1.25) {
  if (placementValidator && !placementValidator(x, z)) {
    return { ok: false, msg: '🚧 Hier ist kein Platz – such dir freie, feste Erde.' };
  }
  if (!placementValidator && surfaceAt(x, z) <= WATER_Y + 0.25) {
    return { ok: false, msg: '🌊 Im Wasser lässt sich nicht bauen.' };
  }
  for (const s of placedStructures) {
    if (Math.hypot(s.x - x, s.z - z) < 2.6) {
      return { ok: false, msg: '📦 Hier steht bereits ein Bauwerk – geh ein Stück weiter.' };
    }
  }
  void radius;
  return { ok: true };
}

export function buildStructure(id, player, opts = {}) {
  const spec = BUILDABLES.find((b) => b.id === id);
  if (!spec) return { ok: false, msg: 'Unbekanntes Bauwerk.' };
  if (placedStructures.length >= BUILD_LIMIT) {
    return { ok: false, msg: `🏗️ Bau-Limit erreicht (${BUILD_LIMIT} Bauwerke).` };
  }
  if (state.gold < spec.gold || state.wood < spec.wood || state.iron < spec.iron) {
    return {
      ok: false,
      msg: `❌ Zu wenig Baumaterial für ${spec.name} (${spec.gold} 🪙 · ${spec.wood} 🪵 · ${spec.iron} ⛏️).`
    };
  }
  const rotY = opts.rotY ?? player.rotY ?? 0;
  const dist = opts.distance ?? 3.2;
  const x = opts.x ?? player.x - Math.sin(rotY) * dist;
  const z = opts.z ?? player.z - Math.cos(rotY) * dist;
  const placement = canPlaceAt(x, z);
  if (!placement.ok) return placement;

  state.gold -= spec.gold;
  state.wood -= spec.wood;
  state.iron -= spec.iron;

  const y = buildGroundY(x, z);
  const built = buildMesh(id, x, y, z, rotY);
  const structure = {
    id, spec, x, z, y, rotY,
    root: built.root,
    flames: built.flames || null,
    light: built.light || null,
    head: built.head || null,
    barrel: built.barrel || null,
    headRotY: rotY,
    turretCd: 0.6,
    healAccum: 0,
    builtAt: performance.now()
  };
  if (id === 'barricade') {
    const alongX = Math.abs(Math.cos(rotY)) >= Math.abs(Math.sin(rotY));
    const w = alongX ? (spec.colliderW ?? 2.9) : (spec.colliderD ?? 0.85);
    const d = alongX ? (spec.colliderD ?? 0.85) : (spec.colliderW ?? 2.9);
    addColliderFromCenter(x, z, w, d, 'build-barricade');
    structure.collider = colliders[colliders.length - 1];
  }
  placedStructures.push(structure);
  state.placedBuilds = placedStructures.length;
  return { ok: true, structure, spec };
}

function addTracer(from, to, color = 0xffd27a) {
  const geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(from.x, from.y, from.z),
    new THREE.Vector3(to.x, to.y, to.z)
  ]);
  const lineMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95, toneMapped: false });
  const line = new THREE.Line(geo, lineMat);
  line.frustumCulled = false;
  scene.add(line);
  tracers.push({ line, life: 0.16 });
}

function shortestAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function updateConstruction(dt, elapsed, ctx = {}) {
  const player = ctx.player;
  const enemies = ctx.enemies || [];
  const sailing = Boolean(ctx.sailing);
  let healed = 0;

  // Tracer verblassen lassen.
  for (let i = tracers.length - 1; i >= 0; i--) {
    const tr = tracers[i];
    tr.life -= dt;
    tr.line.material.opacity = Math.max(0, tr.life / 0.16);
    if (tr.life <= 0) {
      scene.remove(tr.line);
      tr.line.geometry.dispose();
      tr.line.material.dispose();
      tracers.splice(i, 1);
    }
  }

  for (const s of placedStructures) {
    if (s.id === 'campfire' || s.id === 'lazarett') {
      if (s.id === 'campfire' && s.flames) {
        for (let i = 0; i < s.flames.length; i++) {
          const f = s.flames[i];
          const rx = 1 + Math.sin(elapsed * (7.5 + i * 1.4) + i * 2.1) * 0.16;
          const ry = 1 + Math.sin(elapsed * (9.2 + i * 1.1) + i) * 0.22;
          f.scale.set(rx, ry, rx);
        }
        if (s.light) s.light.intensity = 2.2 + Math.sin(elapsed * 11.3) * 0.45 + Math.sin(elapsed * 5.7) * 0.25;
      }
      if (s.id === 'lazarett' && s.light) {
        s.light.intensity = 1.05 + Math.sin(elapsed * 3.1) * 0.22;
      }
      if (player && !sailing) {
        const dx = player.x - s.x;
        const dz = player.z - s.z;
        const within = Math.hypot(dx, dz) <= (s.spec.radius ?? 5.5);
        const vertical = Math.abs(player.y - s.y) < 7;
        const deprived = Boolean(state.survival?.active
          && ((state.survival.hunger ?? 100) <= 0 || (state.survival.thirst ?? 100) <= 0));
        if (within && vertical && !deprived && state.hp > 0 && state.hp < state.maxHp) {
          const amount = (s.spec.heal ?? 0) * dt;
          healed += amount;
          s.healAccum += amount;
          if (ctx.healPlayer) ctx.healPlayer(amount, s);
          else state.hp = Math.min(state.maxHp, state.hp + amount);
        }
      }
    } else if (s.id === 'turret' && s.head) {
      s.turretCd = Math.max(0, s.turretCd - dt);
      let target = null;
      let bestD = s.spec.range ?? 20;
      if (!sailing && player) {
        for (const e of enemies) {
          if (e.dead) continue;
          if (e.survival === false) continue;
          const d = Math.hypot(e.x - s.x, e.z - s.z);
          const dy = Math.abs((e.baseY ?? e.root.position.y) - s.y);
          if (d < bestD && dy < 9) { bestD = d; target = e; }
        }
      }
      if (target) {
        const want = Math.atan2(-(target.x - s.x), -(target.z - s.z));
        s.headRotY += shortestAngle(want - s.headRotY) * Math.min(1, dt * 7);
      }
      s.head.rotation.y = s.headRotY;
      if (target && s.turretCd <= 0) {
        s.turretCd = s.spec.cooldown ?? 1.1;
        const from = { x: s.x, y: s.y + 3.25, z: s.z };
        const to = { x: target.x, y: (target.baseY ?? target.root.position.y) + 2.4, z: target.z };
        addTracer(from, to, 0xffd27a);
        if (ctx.damageEnemy) ctx.damageEnemy(target, s.spec.damage ?? 8, 0.35, 'turret');
        else {
          target.hp -= s.spec.damage ?? 8;
          target.hitFlash = 0.22;
          if (target.hp <= 0) target.dead = true;
        }
        if (s.spec.range) {
          // kurzes Mündungsfeuer
          if (s.light) s.light.intensity = 3;
        }
      } else if (s.light) {
        s.light.intensity += (0 - s.light.intensity) * Math.min(1, dt * 9);
      }
    }
  }
  return { healed };
}

export function removeStructure(structure) {
  const idx = placedStructures.indexOf(structure);
  if (idx < 0) return false;
  placedStructures.splice(idx, 1);
  structure.root.removeFromParent();
  structure.root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
  });
  if (structure.collider) {
    const ci = colliders.indexOf(structure.collider);
    if (ci >= 0) colliders.splice(ci, 1);
  }
  state.placedBuilds = placedStructures.length;
  return true;
}

export function clearStructures() {
  while (placedStructures.length) removeStructure(placedStructures[placedStructures.length - 1]);
  state.placedBuilds = 0;
}

export function structureCounts() {
  const counts = {};
  for (const s of placedStructures) counts[s.id] = (counts[s.id] || 0) + 1;
  return counts;
}
