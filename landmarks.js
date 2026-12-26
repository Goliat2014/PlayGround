import {
  THREE, scene, mat, uniqueMat, addBox, addCollider, makeSign, chests
} from './core.js';
import { terrainHeightLocal, addTree } from './terrain.js';
import { block, pushNpc, PROPS } from './props.js';

const goldMat = mat(0xe4b84b, 0.45, 0.35);
const darkWood = mat(0x482a19, 0.9);

export function addChest(island, lx, lz, title = island.name) {
  const chest = new THREE.Group();
  const baseY = terrainHeightLocal(island, lx, lz);
  chest.position.set(island.x + lx, (island.isSky ? island.y : 0) + baseY + 0.02, island.z + lz);
  scene.add(chest);

  const wood = mat(0x6a3d22, 0.88);
  addBox(chest, wood, 2.4, 1.45, 1.65, 0, 0.74, 0);
  addBox(chest, darkWood, 2.54, 0.2, 1.8, 0, 0.12, 0);
  for (const bx of [-0.82, 0, 0.82]) addBox(chest, goldMat, 0.17, 1.48, 1.72, bx, 0.74, 0);
  addBox(chest, goldMat, 0.42, 0.5, 0.16, 0, 0.96, 0.89);
  addBox(chest, darkWood, 0.1, 0.19, 0.06, 0, 0.94, 0.98);

  const lid = new THREE.Group();
  lid.position.set(0, 1.46, -0.82);
  chest.add(lid);
  addBox(lid, wood, 2.4, 0.42, 1.65, 0, 0.19, 0.82);
  addBox(lid, goldMat, 2.46, 0.16, 1.7, 0, 0.4, 0.82);
  for (const bx of [-0.82, 0.82]) addBox(lid, goldMat, 0.17, 0.44, 1.72, bx, 0.2, 0.82);
  addBox(lid, mat(0x8f5d2c, 0.8), 2.0, 0.05, 1.3, 0, 0.43, 0.82);

  chest.userData = { island, open: false, lid, name: title };
  chests.push(chest);
  block(island, lx, lz, 2.8, 2.0, 'chest');
  return chest;
}

export function addRuinArch(island, lx, lz) {
  const baseY = terrainHeightLocal(island, lx, lz);
  const group = new THREE.Group();
  group.position.set(lx, baseY, lz);
  island.group.add(group);
  const stone = mat(island.kind === 'desert' ? 0xb7a47a : 0x7f8a78, 1);
  const moss = mat(0x5c7a4b, 1);
  for (const side of [-1, 1]) {
    addBox(group, stone, 1.05, 4.5, 1.05, side * 2.25, 2.25, 0);
    addBox(group, mat(0x958a74, 1), 1.35, 0.42, 1.35, side * 2.25, 0.21, 0);
    addBox(group, stone, 1.25, 0.32, 1.25, side * 2.25, 4.5, 0);
    addBox(group, moss, 0.45, 0.25, 1.1, side * 2.25 + (side > 0 ? -0.25 : 0.25), 3.7, 0.02);
  }
  addBox(group, stone, 6.0, 0.95, 1.15, 0, 5.05, 0);
  addBox(group, mat(0x98917e, 1), 1.15, 0.5, 1.2, -1.5, 5.7, 0);
  addBox(group, moss, 1.5, 0.22, 1.08, 1.1, 5.56, 0);
  block(island, lx - 2.25, lz, 1.3, 1.3, 'ruin');
  block(island, lx + 2.25, lz, 1.3, 1.3, 'ruin');
}

export function addOasis(island, lx, lz, radius = 3.1) {
  const baseY = terrainHeightLocal(island, lx, lz);
  const group = new THREE.Group();
  group.position.set(lx, baseY, lz);
  island.group.add(group);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.8, radius + 1.05, 0.16, 28), mat(0xcdb684, 1));
  ring.position.y = 0.07;
  ring.rotation.y = 0.2;
  group.add(ring);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.14, 28), PROPS.water);
  pool.position.y = 0.12;
  group.add(pool);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.6;
    addTree(island, lx + Math.cos(a) * (radius + 1.3), lz + Math.sin(a) * (radius + 1.3), 0.86, true);
  }
}

const lampGlowMat = uniqueMat({ color: 0xffe4a0, roughness: 0.35, emissive: 0xffb347, emissiveIntensity: 1.7 });

export function addLampPost(island, lx, lz, height = 4.5, lift = 0) {
  const baseY = terrainHeightLocal(island, lx, lz) + lift;
  const group = new THREE.Group();
  group.position.set(lx, baseY, lz);
  island.group.add(group);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.28, 10), PROPS.trim);
  base.position.y = 0.14;
  group.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, height, 8), PROPS.trim);
  pole.position.y = height / 2;
  group.add(pole);
  base.castShadow = pole.castShadow = true;
  addBox(group, PROPS.trim, 0.62, 0.2, 0.62, 0, height + 0.04, 0);
  addBox(group, lampGlowMat, 0.46, 0.62, 0.46, 0, height + 0.45, 0, false);
  for (const [ox, oz] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) {
    addBox(group, PROPS.trim, 0.06, 0.68, 0.06, ox, height + 0.45, oz);
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.36, 4), PROPS.trim);
  cap.position.y = height + 0.95;
  cap.rotation.y = Math.PI / 4;
  group.add(cap);
  block(island, lx, lz, 0.55, 0.55, 'lamp');
}

export function addMarketStall(island, lx, lz, ry, color, goods, signText, vendor) {
  const baseY = terrainHeightLocal(island, lx, lz);
  const group = new THREE.Group();
  group.position.set(lx, baseY, lz);
  group.rotation.y = ry;
  island.group.add(group);

  addBox(group, mat(0x6b4529, 0.9), 4.4, 1.32, 0.95, 0, 0.66, 0.45);
  addBox(group, mat(0xa0774c, 0.85), 4.65, 0.16, 1.18, 0, 1.4, 0.45);
  addBox(group, mat(0x4c3020, 0.9), 4.2, 0.75, 0.07, 0, 0.66, 0.94);
  for (const px of [-2.1, 2.1]) {
    for (const pz of [-1.15, 1.15]) {
      addBox(group, PROPS.darkWood, 0.18, 3.85, 0.18, px, 1.925, pz);
    }
  }
  const canopyColors = [color, 0xf1e2c1, color, 0xf1e2c1];
  for (let i = 0; i < 4; i++) {
    addBox(group, mat(canopyColors[i], 0.95), 1.22, 0.16, 3.1, -1.83 + i * 1.22, 3.92, 0, true);
  }
  addBox(group, PROPS.darkWood, 4.7, 0.16, 0.16, 0, 3.8, 1.42);
  addBox(group, PROPS.darkWood, 4.7, 0.16, 0.16, 0, 3.8, -1.42);

  for (const cx of [-1.35, 1.25]) {
    addBox(group, mat(0x8b6238, 0.9), 1.25, 0.42, 0.72, cx, 1.69, 0.45);
  }
  if (goods === 'fish') {
    for (let i = 0; i < 5; i++) {
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 7), mat([0x8ca9b6, 0x9ab5bd, 0x7899a8][i % 3], 0.35, 0.25));
      fish.scale.set(1.8, 0.5, 0.72);
      fish.position.set(-1.75 + (i % 3) * 0.42, 1.98, 0.38 + Math.floor(i / 3) * 0.25);
      fish.rotation.y = 0.25;
      group.add(fish);
    }
  } else {
    for (let i = 0; i < 9; i++) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.2, 9, 7), mat([0xd89a32, 0xb84536, 0x7da03a, 0xe0b33f][i % 4], 0.8));
      fruit.position.set(-1.7 + (i % 3) * 0.35, 1.98 + Math.floor(i / 3) * 0.06, 0.32 + Math.floor(i / 3) * 0.25);
      group.add(fruit);
    }
  }
  addBox(group, mat(0x573824, 0.9), 0.5, 0.86, 0.5, 1.95, 0.43, -0.55);
  addBox(group, mat(0xb98d55, 0.9), 0.54, 0.1, 0.54, 1.95, 0.9, -0.55);

  const sign = makeSign(signText, '', { width: 2.8, height: 0.66, bg: '#382015', accent: '#f0cd76' });
  sign.position.set(0, 3.05, 1.48);
  group.add(sign);
  addBox(group, PROPS.darkWood, 2.95, 0.78, 0.1, 0, 3.05, 1.43);

  block(island, lx, lz, Math.abs(Math.cos(ry)) * 4.8 + Math.abs(Math.sin(ry)) * 2.7, Math.abs(Math.sin(ry)) * 4.8 + Math.abs(Math.cos(ry)) * 2.7, 'stall');
  if (vendor) {
    const ox = 0, oz = -0.72;
    const vx = lx + ox * Math.cos(ry) + oz * Math.sin(ry);
    const vz = lz - ox * Math.sin(ry) + oz * Math.cos(ry);
    pushNpc(island, vx, vz, {
      kind: 'villager', role: vendor.role, label: `${vendor.name} · ${vendor.role}`,
      rotY: ry, tunic: vendor.tunic, bandana: vendor.bandana, scale: 0.77, sword: false, wander: null
    });
  }
}
