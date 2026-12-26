import {
  THREE, scene, mat, uniqueMat, mesh, addBox, addCylinder
} from './core.js';
import {
  islands, WATER_Y, waveHeightAt, waveSlopeAt
} from './terrain.js';
import { makeSailTexture, harborOffsetOf } from './harbor.js';

const home = islands[0];
const off = harborOffsetOf(home);

export const SHIP_BERTH = {
  x: home.x + 9.6,
  z: home.z + off + 52.6,
  heading: 0
};

export const SHIP_MAX_SPEED = 168;
export const SHIP_ACCEL = 34;

export const ship = {
  group: null,
  built: false,
  sailing: false,
  x: SHIP_BERTH.x,
  z: SHIP_BERTH.z,
  heading: SHIP_BERTH.heading,
  speed: 0,
  roll: 0,
  turn: 0,
  wake: null,
  wakeMats: [],
  scaffold: null,
  sailMats: [],
  upgradeGroups: []
};

const lanternMat = uniqueMat({ color: 0xffe59a, roughness: 0.3, emissive: 0xffb545, emissiveIntensity: 1.65 });

function buildShipModel() {
  const hullMat = mat(0x5b3924, 0.9);
  const hullDark = mat(0x3f2a1c, 0.9);
  const deckMat = mat(0x8a6540, 0.9);
  const mastMat = mat(0x5a3c25, 0.9);
  const group = new THREE.Group();
  group.scale.setScalar(1.4);

  addBox(group, hullMat, 5.2, 2.5, 13.2, 0, 0.35, 0);
  addBox(group, hullDark, 5.46, 0.34, 13.5, 0, 1.5, 0);
  addBox(group, deckMat, 4.9, 0.22, 11.9, 0, 1.68, 0.2);
  addBox(group, hullMat, 4.0, 2.3, 3.0, 0, 0.35, 8.0);
  addBox(group, hullMat, 2.5, 2.0, 2.2, 0, 0.35, 10.2);
  addBox(group, hullDark, 1.1, 1.55, 1.8, 0, 0.35, 11.7);
  addBox(group, hullMat, 4.72, 1.55, 2.65, 0, 2.42, -5.7);
  addBox(group, deckMat, 4.5, 0.16, 2.45, 0, 3.25, -5.7);
  for (const side of [-1, 1]) {
    addBox(group, hullDark, 5.42, 0.26, 12.9, 0, 1.82, 0.25 * side);
    addBox(group, mastMat, 0.15, 0.85, 12.4, side * 2.52, 2.35, 0.2);
    addBox(group, mastMat, 0.15, 0.85, 2.4, side * 2.25, 3.78, -5.7);
  }
  addBox(group, mastMat, 4.4, 0.15, 0.15, 0, 4.2, -6.95);
  for (const x of [-1.35, 1.35]) addBox(group, lanternMat, 0.52, 0.66, 0.16, x, 2.72, -7.04, false);

  addCylinder(group, mastMat, 0.2, 0.32, 18.6, 0, 11.0, -1.2, 10);
  addBox(group, mastMat, 9.0, 0.22, 0.22, 0, 15.55, -1.2);
  addCylinder(group, hullDark, 0.95, 0.78, 0.72, 0, 17.35, -1.2, 12);
  addBox(group, mat(0x9f302c, 0.9), 1.9, 0.58, 0.08, 1.05, 20.05, -1.2);

  const sailTex = makeSailTexture();
  const sailMat = uniqueMat({ map: sailTex, roughness: 0.92, side: THREE.FrontSide });
  ship.sailMats.push(sailMat);
  const sailN = new THREE.Mesh(new THREE.PlaneGeometry(8.25, 7.25), sailMat);
  sailN.position.set(0, 11.95, -1.55);
  sailN.rotation.y = Math.PI;
  sailN.castShadow = true;
  group.add(sailN);
  const sailS = new THREE.Mesh(new THREE.PlaneGeometry(8.25, 7.25), sailMat);
  sailS.position.set(0, 11.95, -0.86);
  sailS.castShadow = true;
  group.add(sailS);

  addCylinder(group, mastMat, 0.16, 0.24, 13.4, 0, 8.45, 4.35, 8);
  addBox(group, mastMat, 6.2, 0.18, 0.18, 0, 11.55, 4.35);
  const foreSailMat = uniqueMat({ color: 0xeee4cd, roughness: 0.92 });
  ship.sailMats.push(foreSailMat);
  const foreSail = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 4.8), foreSailMat);
  foreSail.position.set(0, 8.95, 4.52);
  foreSail.rotation.y = Math.PI;
  foreSail.castShadow = true;
  group.add(foreSail);
  const foreSailBack = foreSail.clone();
  foreSailBack.position.z = 4.18;
  foreSailBack.rotation.y = 0;
  group.add(foreSailBack);

  for (let i = 0; i < 4; i++) {
    addBox(group, hullDark, 0.72, 0.5, 0.14, -1.35 + i * 0.9, 1.2, 6.85 + i * 0.02);
  }
  addCylinder(group, mat(0x7a5634, 0.9), 0.55, 0.7, 0.7, -2.05, 2.4, -3.4, 10);
  addCylinder(group, mat(0x7a5634, 0.9), 0.55, 0.7, 0.7, 2.05, 2.4, -3.4, 10);

  // Ship upgrades (visible per purchased tier).
  const gold = uniqueMat({ color: 0xe8bf55, roughness: 0.34, metalness: 0.45, emissive: 0x5a3a08, emissiveIntensity: 0.35 });
  const iron = uniqueMat({ color: 0x4c565e, roughness: 0.45, metalness: 0.5 });
  const tier1 = new THREE.Group();
  group.add(tier1);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      addBox(tier1, iron, 0.22, 1.15, 2.3, side * 2.66, 0.95, -3.9 + i * 2.55);
      addBox(tier1, gold, 0.16, 0.16, 2.3, side * 2.7, 1.5, -3.9 + i * 2.55);
    }
  }
  const tier2 = new THREE.Group();
  group.add(tier2);
  addBox(tier2, gold, 8.35, 0.24, 0.2, 0, 15.68, -1.2);
  addBox(tier2, gold, 5.78, 0.2, 0.16, 0, 11.58, 4.35);
  for (const side of [-1, 1]) {
    addBox(tier2, mat(0xb5362f, 0.9), 0.16, 4.6, 2.4, side * 2.7, 6.8, 6.2);
  }
  addBox(tier2, mat(0xb5362f, 0.9), 0.2, 1.55, 3.4, 0, 21.1, -1.2, false);
  const tier3 = new THREE.Group();
  group.add(tier3);
  const crown = addCylinder(tier3, gold, 0.62, 0.82, 0.72, 0, 17.95, -1.2, 12);
  crown.castShadow = true;
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2;
    addBox(tier3, gold, 0.16, 1.1, 0.16, Math.cos(a) * 0.52, 18.75, -1.2 + Math.sin(a) * 0.52);
  }
  const figure = mesh(new THREE.ConeGeometry(0.62, 2.4, 8), gold, tier3);
  figure.position.set(0, 1.9, 12.6);
  figure.rotation.x = Math.PI / 2.2;
  addBox(tier3, gold, 5.6, 0.22, 0.22, 0, 2.05, 11.4);
  ship.upgradeGroups = [tier1, tier2, tier3];
  for (const g of ship.upgradeGroups) g.visible = false;
  return group;
}

export function setShipTier(tier = 0) {
  const t = Math.max(0, Math.min(3, tier | 0));
  for (let i = 0; i < ship.upgradeGroups.length; i++) {
    ship.upgradeGroups[i].visible = i < t;
  }
  for (const m of ship.sailMats) {
    if (!m) continue;
    m.color.setHex(t >= 2 ? 0xfff0c4 : 0xffffff);
    if (t >= 3) {
      m.emissive?.setHex(0x6b4a12);
      if (m.emissiveIntensity != null) m.emissiveIntensity = 0.28;
    } else if (m.emissive) {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
    }
    m.needsUpdate = true;
  }
}

function buildScaffold() {
  const group = new THREE.Group();
  group.position.set(SHIP_BERTH.x, -0.32, SHIP_BERTH.z);
  const frame = mat(0x7b5233, 0.92);
  const dark = mat(0x4a3120, 0.92);
  // Half-built rib cage resting in the dock when the ship has not been built yet.
  for (let i = -3; i <= 3; i++) {
    const z = i * 2.2;
    const w = 4.2 - Math.abs(i) * 0.42;
    addBox(group, frame, 0.26, 3.2, 0.26, -w / 2, 1.6, z);
    addBox(group, frame, 0.26, 3.2, 0.26, w / 2, 1.6, z);
    addBox(group, dark, w + 0.4, 0.22, 0.22, 0, 3.25, z);
  }
  addBox(group, frame, 4.8, 0.3, 15.2, 0, 0.35, 0);
  addBox(group, dark, 5.2, 0.18, 0.3, 0, 0.62, 7.4);
  addCylinder(group, frame, 0.18, 0.24, 7.2, 4.2, 3.6, -2.4, 8);
  addBox(group, frame, 6.2, 0.2, 0.2, 2.2, 6.9, -2.4);
  addBox(group, dark, 2.8, 0.18, 0.18, 4.6, 5.9, -2.4);
  scene.add(group);
  return group;
}

function buildWake() {
  const group = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(2.2, 26, 1, 4);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, 13);
  for (const side of [-1, 1]) {
    const material = new THREE.MeshBasicMaterial({
      color: 0xf2fbff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: true
    });
    const streak = new THREE.Mesh(geometry, material);
    streak.position.x = side * 2.1;
    streak.rotation.y = side * -0.13;
    streak.renderOrder = 2;
    group.add(streak);
    ship.wakeMats.push(material);
  }
  scene.add(group);
  return group;
}

export function initShip() {
  ship.group = buildShipModel();
  ship.group.visible = false;
  ship.group.rotation.order = 'YXZ';
  scene.add(ship.group);
  ship.scaffold = buildScaffold();
  ship.wake = buildWake();
  ship.x = SHIP_BERTH.x;
  ship.z = SHIP_BERTH.z;
  ship.heading = SHIP_BERTH.heading;
  ship.speed = 0;
  updateShipVisual(0, 0, { waveAmp: 0.65 });
}

/** Reveals the finished ship at the shipyard berth and hides the scaffolding. */
export function revealShip() {
  if (ship.built) return;
  ship.built = true;
  ship.x = SHIP_BERTH.x;
  ship.z = SHIP_BERTH.z;
  ship.heading = SHIP_BERTH.heading;
  ship.speed = 0;
  ship.group.visible = true;
  if (ship.scaffold) ship.scaffold.visible = false;
}

export function shipForward() {
  return { x: Math.sin(ship.heading), z: Math.cos(ship.heading) };
}

/** Places the ship at the berth again (used after a respawn). */
export function resetShipToBerth() {
  ship.sailing = false;
  ship.x = SHIP_BERTH.x;
  ship.z = SHIP_BERTH.z;
  ship.heading = SHIP_BERTH.heading;
  ship.speed = 0;
  ship.roll = 0;
  ship.turn = 0;
}

/**
 * Updates the ship's bob, roll and wake. `dt` may be zero for an instant snap.
 * @param {number} dt
 * @param {number} elapsed
 * @param {{waveAmp?:number, wind?:number}} env
 */
export function updateShipVisual(dt, elapsed, env = {}) {
  if (!ship.group) return;
  if (!ship.built) {
    ship.group.visible = false;
    if (ship.wake) ship.wake.visible = false;
    return;
  }
  const waveAmp = env.waveAmp ?? 0.65;
  const wave = waveHeightAt(ship.x, ship.z, elapsed) * Math.min(1.35, waveAmp / 0.65);
  const slope = waveSlopeAt(ship.x, ship.z, elapsed);
  const sailing = ship.sailing;
  const y = (sailing ? WATER_Y + 0.5 : -0.05) + wave * (sailing ? 1.05 : 0.32);

  const targetRoll = (sailing ? slope.x * 2.0 : slope.x * 0.7) - ship.turn * 0.16;
  const pitch = (sailing ? -slope.z * 2.1 : -slope.z * 0.6) - (sailing ? ship.speed * 0.00042 : 0);
  if (dt > 0) ship.roll += (targetRoll - ship.roll) * Math.min(1, dt * 3.5);
  else ship.roll = targetRoll;

  ship.group.position.set(ship.x, y, ship.z);
  ship.group.rotation.set(pitch, ship.heading, ship.roll);

  if (ship.wake) {
    const active = sailing && Math.abs(ship.speed) > 12;
    ship.wake.visible = active;
    if (active) {
      const fx = Math.sin(ship.heading), fz = Math.cos(ship.heading);
      ship.wake.position.set(ship.x - fx * 9.5, WATER_Y + 0.05 + wave * 0.5, ship.z - fz * 9.5);
      ship.wake.rotation.y = ship.heading + Math.PI;
      const strength = Math.min(1, Math.abs(ship.speed) / SHIP_MAX_SPEED);
      const length = 0.55 + strength * 0.75;
      ship.wake.scale.set(0.65 + strength * 0.5, 1, length);
      for (const material of ship.wakeMats) {
        material.opacity = 0.1 + strength * 0.36;
      }
    }
  }
}
