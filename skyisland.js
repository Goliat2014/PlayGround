import {
  THREE, scene, mat, uniqueMat, mesh, addBox, addCylinder, makeLabelSprite
} from './core.js';
import { islands, addTree, addRock } from './terrain.js';
import { addChest } from './landmarks.js';
import { block } from './props.js';

const sturm = islands.find((i) => i.id === 'sturminsel') || islands[6];

export const SKY = {
  x: sturm.x + 320,
  y: 142,
  z: sturm.z - 140,
  radius: 58
};

export const SKY_LIFT_STURM = {
  island: sturm,
  lx: 6.2,
  lz: 16.4,
  get x() { return sturm.x + this.lx; },
  get z() { return sturm.z + this.lz; }
};

export const SKY_LIFT_RETURN = {
  get x() { return SKY.x; },
  get z() { return SKY.z + 17; }
};

export const SKY_ISLAND = {
  id: 'himmelsinsel',
  name: 'Himmelsinsel Wolkenhort',
  kind: 'sky',
  biomeLabel: 'Himmel & Wolken',
  mapColor: '#e8f4ff',
  x: SKY.x,
  y: SKY.y,
  z: SKY.z,
  r: SKY.radius,
  peak: 0,
  plateau: { x: 0, z: 0, rx: SKY.radius - 4, rz: SKY.radius - 4, y: SKY.y, flat: 1.0, outer: 1.25 },
  group: null,
  isSky: true
};

const cloudMat = uniqueMat({ color: 0xf6fbff, roughness: 1, emissive: 0x8bb6cc, emissiveIntensity: 0.28 });
const goldMat = mat(0xe7be56, 0.4, 0.35);
const skyStone = mat(0xd9e6ee, 0.9);

function addCloudPuff(parent, x, y, z, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  const offsets = [[0, 0, 0, 1.8], [-2.2, -0.3, 0.4, 1.25], [2.3, -0.2, -0.3, 1.3], [0.4, 0.9, 0.2, 1.1]];
  for (const [ox, oy, oz, r] of offsets) {
    const puff = mesh(new THREE.IcosahedronGeometry(r * scale, 1), cloudMat, group, false, false);
    puff.position.set(ox * scale, oy * scale, oz * scale);
    puff.scale.y = 0.58;
  }
  return group;
}

function buildSkyLiftPad(parent, x, z, y, label) {
  const pad = new THREE.Group();
  pad.position.set(x, y, z);
  parent.add(pad);
  const glow = uniqueMat({
    color: 0xb9f2ff, roughness: 0.3, emissive: 0x52b7d6, emissiveIntensity: 1.45,
    transparent: true, opacity: 0.85
  });
  addCylinder(pad, skyStone, 3.4, 3.8, 0.42, 0, 0.21, 0, 22);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 8, 28), glow);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.5;
  pad.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const crystal = mesh(new THREE.ConeGeometry(0.34, 1.5, 5), glow, pad, false, false);
    crystal.position.set(Math.cos(a) * 2.25, 0.85, Math.sin(a) * 2.25);
  }
  addCloudPuff(pad, 0, -0.4, 0, 1.2);
  const sprite = makeLabelSprite(label, '#9fe8ff');
  sprite.position.set(0, 4.4, 0);
  sprite.scale.set(5.6, 1.12, 1);
  pad.add(sprite);
  return pad;
}

export function buildSkyIsland() {
  const group = new THREE.Group();
  group.position.set(SKY.x, SKY.y, SKY.z);
  scene.add(group);
  SKY_ISLAND.group = group;

  // Schwebende Felsmasse mit Wolkenring.
  const rockMat = uniqueMat({ color: 0x8e9aa4, roughness: 1 });
  const rockDark = uniqueMat({ color: 0x6a7680, roughness: 1 });
  const underside = mesh(new THREE.ConeGeometry(SKY.radius - 3, 44, 34, 3), rockMat, group, false, true);
  underside.rotation.x = Math.PI;
  underside.position.y = -23;
  const under2 = mesh(new THREE.ConeGeometry(SKY.radius * 0.56, 34, 22, 2), rockDark, group, false, true);
  under2.rotation.x = Math.PI;
  under2.position.y = -36;
  const top = mesh(new THREE.CylinderGeometry(SKY.radius, SKY.radius - 2.2, 2.6, 48), mat(0x76b369, 0.96), group, false, true);
  top.position.y = -1.3;
  const rim = mesh(new THREE.TorusGeometry(SKY.radius - 0.4, 1.15, 8, 54), mat(0xbfe4f4, 0.85), group, false, false);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -1.0;
  const lake = mesh(new THREE.CylinderGeometry(11.5, 12, 0.18, 28), uniqueMat({ color: 0x7fd9ec, roughness: 0.16, metalness: 0.12, emissive: 0x226b7f, emissiveIntensity: 0.35 }), group, false, true);
  lake.position.set(-22, 0.08, 4);

  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + 0.3;
    addCloudPuff(group, Math.cos(a) * (SKY.radius + 4), -4 - (i % 3) * 3.5, Math.sin(a) * (SKY.radius + 4), 1.5 + (i % 3) * 0.5);
  }

  // Goldener Himmelstempel und Torbogen des Wolkenkaisers.
  const temple = new THREE.Group();
  temple.position.set(0, 0, -22);
  group.add(temple);
  addBox(temple, skyStone, 22, 1.2, 14, 0, 0.6, 0);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      addCylinder(temple, goldMat, 0.58, 0.72, 7.4, sx * (3.2 + i * 3.4), 4.3, 4.8, 12);
      addBox(temple, goldMat, 1.9, 0.32, 1.9, sx * (3.2 + i * 3.4), 8.1, 4.8);
    }
  }
  addBox(temple, skyStone, 22, 1.4, 14, 0, 9.2, 0);
  const roof = mesh(new THREE.ConeGeometry(15.4, 5.2, 4), uniqueMat({ color: 0xe2b24a, roughness: 0.42, metalness: 0.35 }), temple);
  roof.position.set(0, 12.5, 0);
  roof.rotation.y = Math.PI / 4;
  addBox(temple, goldMat, 7.6, 4.4, 0.6, 0, 5.6, -4.4);
  addBox(temple, uniqueMat({ color: 0xfff0b0, roughness: 0.3, emissive: 0xe0a33d, emissiveIntensity: 1.6 }), 3.4, 3.0, 0.34, 0, 5.5, -4.75, false);
  block(SKY_ISLAND, 0, -22, 13.2, 8.4, 'sky-temple');

  // Wolkenbäume, Kristalle und Ruinen.
  addTree(SKY_ISLAND, -34, -12, 1.15, false);
  addTree(SKY_ISLAND, -30, 20, 1.05, true);
  addTree(SKY_ISLAND, 30, -16, 1.0, false);
  addTree(SKY_ISLAND, 34, 14, 1.08, false);
  addTree(SKY_ISLAND, -18, -30, 0.95, false);
  addRock(SKY_ISLAND, 25, 26, 1.1);
  addRock(SKY_ISLAND, -28, -24, 1.2);
  const crystalMat = uniqueMat({
    color: 0xb5f2ff, roughness: 0.18, metalness: 0.25,
    emissive: 0x4fb7d6, emissiveIntensity: 1.0, transparent: true, opacity: 0.9
  });
  for (const [cx, cz, s] of [[-12, 22, 1.2], [18, 22, 0.9], [-36, 1, 1.0]]) {
    const shard = mesh(new THREE.ConeGeometry(1.1 * s, 5.4 * s, 5), crystalMat, group);
    shard.position.set(cx, 2.6 * s, cz);
    shard.rotation.z = 0.12 * Math.sign(cx);
  }

  // Aufzugspad, Schatz und Boss-Arena liegen auf der schwebenden Insel.
  buildSkyLiftPad(group, 0, 17, 0, 'Himmelsaufzug');
  addChest(SKY_ISLAND, 15, 8, 'Himmelschatz von Wolkenhort');

  // Aufzugspad im Hochland der Sturminsel.
  const island = sturm;
  const liftRoot = new THREE.Group();
  liftRoot.position.set(island.x, 0, island.z);
  scene.add(liftRoot);
  buildSkyLiftPad(liftRoot, SKY_LIFT_STURM.lx, SKY_LIFT_STURM.lz, sturm.plateau.y + 0.05, 'Himmelsaufzug');
  block(island, SKY_LIFT_STURM.lx, SKY_LIFT_STURM.lz, 5.6, 5.6, 'sky-lift');
}

/** Returns the walkable sky platform height, or null when outside the floating island. */
export function skyPlatformHeight(x, z) {
  const dx = x - SKY.x;
  const dz = z - SKY.z;
  if (Math.hypot(dx, dz) <= SKY.radius - 2) return SKY.y;
  return null;
}

export function isOnSkyPlatform(x, z) {
  return skyPlatformHeight(x, z) != null;
}

export function isSkyPoint(x, z, y = 0) {
  return y > 60 && isOnSkyPlatform(x, z);
}
