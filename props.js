import {
  THREE, mat, uniqueMat, addBox, addColliderFromCenter
} from './core.js';
import { terrainHeightLocal } from './terrain.js';

export const npcSpecs = [];

export const WALL_PALETTES = [
  { wall: 0xe7d3ad, roof: 0xb34a35, trim: 0x543527, floor: 0x8d6642, table: 0x7c5234, base: 0x8c8277 },
  { wall: 0xddc092, roof: 0x405a6c, trim: 0x493226, floor: 0x84603e, table: 0x744c31, base: 0x877d70 },
  { wall: 0xd9bfa6, roof: 0x89503a, trim: 0x4f3427, floor: 0x916a45, table: 0x7a5133, base: 0x8b8176 },
  { wall: 0xa9c4ba, roof: 0x7b3d32, trim: 0x433127, floor: 0x856544, table: 0x6f4c33, base: 0x7d857f }
];

export const ISLAND_PALETTES = {
  windrufer: { wall: 0xe7d3ad, roof: 0xb34a35, trim: 0x543527, floor: 0x8d6642, table: 0x7c5234, base: 0x8c8277 },
  sonneninsel: { wall: 0xd9b57e, roof: 0x9a5d3b, trim: 0x5a3925, floor: 0xa1774a, table: 0x805838, base: 0xb99a6d },
  nebeldschungel: { wall: 0xb79664, roof: 0x726031, trim: 0x493222, floor: 0x896845, table: 0x755234, base: 0x8c7c60 },
  kristallriff: { wall: 0xa9ada1, roof: 0x3d4c55, trim: 0x40342c, floor: 0x7f6950, table: 0x6c523b, base: 0x7b807c },
  frostkrone: { wall: 0xc8d9e0, roof: 0x37546b, trim: 0x2f3d47, floor: 0x7c8790, table: 0x5d6a74, base: 0xa8bac4 },
  feuerberg: { wall: 0x8e7b6d, roof: 0x5a2c22, trim: 0x33211b, floor: 0x554741, table: 0x4b3a33, base: 0x5e5752 },
  sturminsel: { wall: 0xc2c9b4, roof: 0x3c5250, trim: 0x333f35, floor: 0x7c7f69, table: 0x61674f, base: 0x8b9280 }
};

export const PROPS = {
  windowGlass: uniqueMat({ color: 0xffd17a, roughness: 0.35, emissive: 0xb06b1d, emissiveIntensity: 0.45 }),
  fire: uniqueMat({ color: 0xff8a2a, roughness: 0.5, emissive: 0xff5a12, emissiveIntensity: 2.2 }),
  water: uniqueMat({ color: 0x58c9d6, roughness: 0.16, metalness: 0.1, emissive: 0x0a3f4d, emissiveIntensity: 0.25 }),
  door: mat(0x5a3520, 0.88),
  trim: mat(0x3d2a20, 0.85),
  knob: mat(0xe3b54b, 0.4, 0.35),
  wood: mat(0x7b5233, 0.9),
  darkWood: mat(0x5b3c27, 0.9),
  iron: mat(0x68747b, 0.55, 0.45),
  gold: mat(0xe2b54b, 0.45, 0.3),
  mattress: mat(0xe7dcc2, 0.95),
  pillow: mat(0xf5efe0, 0.95),
  stone: mat(0x777a75, 1)
};

export function block(island, lx, lz, w, d, tag = 'prop') {
  addColliderFromCenter(island.x + lx, island.z + lz, w, d, tag);
}

export function pushNpc(island, lx, lz, spec = {}) {
  const entry = {
    island, lx, lz, x: island.x + lx, z: island.z + lz,
    baseY: (island.isSky ? island.y : 0) + terrainHeightLocal(island, lx, lz), ...spec
  };
  npcSpecs.push(entry);
  return entry;
}

export function addWindow(shell, x, y, z, w, h, axis = 'z', trimColor = 0x3d2a20) {
  const trim = trimColor === 0x3d2a20 ? PROPS.trim : mat(trimColor, 0.85);
  if (axis === 'z') {
    addBox(shell, trim, w + 0.3, h + 0.3, 0.12, x, y, z);
    addBox(shell, PROPS.windowGlass, w, h, 0.17, x, y, z);
    addBox(shell, trim, 0.08, h + 0.1, 0.21, x, y, z);
    addBox(shell, trim, w + 0.1, 0.08, 0.21, x, y, z);
    addBox(shell, trim, w + 0.56, 0.12, 0.34, x, y - h / 2 - 0.16, z);
  } else {
    addBox(shell, trim, 0.12, h + 0.3, w + 0.3, x, y, z);
    addBox(shell, PROPS.windowGlass, 0.17, h, w, x, y, z);
    addBox(shell, trim, 0.21, h + 0.1, 0.08, x, y, z);
    addBox(shell, trim, 0.21, 0.08, w + 0.1, x, y, z);
    addBox(shell, trim, 0.34, 0.12, w + 0.56, x, y - h / 2 - 0.16, z);
  }
}

export function addGableRoof(shell, { x, z, baseY, w, d, wallH, roofH, palette }) {
  const halfW = w / 2 + 0.62;
  const halfD = d / 2 + 0.68;
  const L = halfD * 2;

  const roofVerts = [
    -halfW, 0, -halfD, -halfW, 0, halfD, 0, roofH, halfD,
    -halfW, 0, -halfD, 0, roofH, halfD, 0, roofH, -halfD,
    halfW, 0, halfD, halfW, 0, -halfD, 0, roofH, -halfD,
    halfW, 0, halfD, 0, roofH, -halfD, 0, roofH, halfD
  ];
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(roofVerts, 3));
  rg.computeVertexNormals();
  const roof = new THREE.Mesh(rg, uniqueMat({ color: palette.roof, roughness: 0.9, side: THREE.DoubleSide }));
  roof.position.set(x, baseY + wallH, z);
  roof.castShadow = true;
  roof.receiveShadow = true;
  shell.add(roof);

  const gableVerts = [
    -w / 2, 0, d / 2, w / 2, 0, d / 2, 0, roofH, d / 2,
    -w / 2, 0, -d / 2, 0, roofH, -d / 2, w / 2, 0, -d / 2
  ];
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(gableVerts, 3));
  gg.computeVertexNormals();
  const gable = new THREE.Mesh(gg, uniqueMat({ color: palette.wall, roughness: 0.93, side: THREE.DoubleSide }));
  gable.position.set(x, baseY + wallH, z);
  gable.castShadow = true;
  gable.receiveShadow = true;
  shell.add(gable);

  addBox(shell, mat(palette.trim, 0.85), 0.4, 0.28, d + 1.6, x, baseY + wallH + roofH + 0.06, z);
  addBox(shell, mat(palette.trim, 0.85), 0.24, 0.24, d + 1.48, x - halfW, baseY + wallH - 0.01, z);
  addBox(shell, mat(palette.trim, 0.85), 0.24, 0.24, d + 1.48, x + halfW, baseY + wallH - 0.01, z);

  if (L < 0) return;
}

export function addTable(interior, island, { x, z, fy, w = 2.3, d = 1.45, color = 0x7b5233, solid = true, tag = 'table' }) {
  const h = 0.95;
  const topMat = mat(color, 0.9);
  addBox(interior, topMat, w, 0.16, d, x, fy + h + 0.08, z);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(interior, PROPS.darkWood, 0.16, h, 0.16, x + sx * (w / 2 - 0.16), fy + h / 2, z + sz * (d / 2 - 0.16));
    }
  }
  if (solid) block(island, x, z, w, d, tag);
}

export function addStool(interior, x, z, fy) {
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.14, 12), PROPS.darkWood);
  seat.position.set(x, fy + 0.76, z);
  interior.add(seat);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.68, 8), PROPS.darkWood);
  pole.position.set(x, fy + 0.34, z);
  interior.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 12), PROPS.darkWood);
  base.position.set(x, fy + 0.04, z);
  interior.add(base);
  seat.castShadow = pole.castShadow = base.castShadow = true;
}

export function addRug(interior, x, z, fy, w, d, color = 0x8f3b32) {
  addBox(interior, mat(0x4a2e20, 0.95), w + 0.22, 0.035, d + 0.22, x, fy + 0.018, z, false);
  addBox(interior, mat(color, 0.95), w, 0.045, d, x, fy + 0.04, z, false);
  addBox(interior, mat(0xe0bb6a, 0.95), w - 0.34, 0.05, 0.1, x, fy + 0.048, z - d / 2 + 0.28, false);
  addBox(interior, mat(0xe0bb6a, 0.95), w - 0.34, 0.05, 0.1, x, fy + 0.048, z + d / 2 - 0.28, false);
}

export function addBarrel(interior, island, x, z, fy, scale = 1, solid = true) {
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.54 * scale, 0.64 * scale, 1.65 * scale, 14), PROPS.wood);
  body.position.set(x, fy + 0.825 * scale, z);
  interior.add(body);
  body.castShadow = body.receiveShadow = true;
  for (const bandY of [0.38, 1.25]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.61 * scale, 0.61 * scale, 0.12 * scale, 14), PROPS.iron);
    band.position.set(x, fy + bandY * scale, z);
    interior.add(band);
  }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * scale, 0.5 * scale, 0.05, 14), PROPS.darkWood);
  top.position.set(x, fy + 1.665 * scale, z);
  interior.add(top);
  if (solid) block(island, x, z, 1.3 * scale, 1.3 * scale, 'barrel');
}

export function addCrate(interior, island, x, z, fy, scale = 1, rot = 0, solid = true) {
  const group = new THREE.Group();
  group.position.set(x, fy, z);
  group.rotation.y = rot;
  interior.add(group);
  addBox(group, PROPS.wood, 1.35 * scale, 1.35 * scale, 1.35 * scale, 0, 0.675 * scale, 0);
  for (const side of [-1, 1]) {
    addBox(group, PROPS.darkWood, 0.14 * scale, 1.42 * scale, 1.42 * scale, side * 0.5 * scale, 0.675 * scale, 0);
    addBox(group, PROPS.darkWood, 1.42 * scale, 0.14 * scale, 1.42 * scale, 0, 0.675 * scale + side * 0.5 * scale, 0);
  }
  if (solid) block(island, x, z, 1.5 * scale, 1.5 * scale, 'crate');
}

export function addBottle(interior, x, y, z, color = 0x3e7f6b, scale = 1) {
  const glass = mat(color, 0.28, 0.08);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * scale, 0.15 * scale, 0.5 * scale, 8), glass);
  body.position.set(x, y + 0.25 * scale, z);
  interior.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * scale, 0.07 * scale, 0.22 * scale, 6), glass);
  neck.position.set(x, y + 0.58 * scale, z);
  interior.add(neck);
}

export function addMug(interior, x, y, z) {
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.3, 8), mat(0xc8b38a, 0.8));
  mug.position.set(x, y + 0.15, z);
  interior.add(mug);
  const foam = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), mat(0xfff4da, 0.9));
  foam.position.set(x, y + 0.31, z);
  foam.scale.y = 0.55;
  interior.add(foam);
}

export function addBed(interior, island, x, z, fy, blanket = 0x2f6577) {
  addBox(interior, mat(0x5a3b26, 0.9), 2.15, 0.55, 3.9, x, fy + 0.28, z);
  addBox(interior, PROPS.mattress, 1.95, 0.34, 3.62, x, fy + 0.72, z);
  addBox(interior, PROPS.pillow, 1.35, 0.22, 0.82, x, fy + 0.99, z - 1.2);
  addBox(interior, mat(blanket, 0.95), 1.98, 0.15, 2.15, x, fy + 0.95, z + 0.58);
  block(island, x, z, 2.3, 4.05, 'bed');
}

export function addCounter(interior, island, { x, z, fy, w = 7.5, d = 1.12, color = 0x6b432b, tag = 'counter' }) {
  addBox(interior, mat(color, 0.9), w, 1.35, d, x, fy + 0.675, z);
  addBox(interior, mat(0xa57b4e, 0.82), w + 0.32, 0.18, d + 0.28, x, fy + 1.44, z);
  const panelCount = Math.max(2, Math.round(w / 1.7));
  for (let i = 0; i < panelCount; i++) {
    const px = x - w / 2 + (i + 0.5) * (w / panelCount);
    addBox(interior, mat(0x4e3020, 0.9), w / panelCount - 0.22, 0.86, 0.08, px, fy + 0.66, z);
  }
  block(island, x, z, w + 0.3, d + 0.25, tag);
}

export function makeServiceStation(b, kind, localX, localZ, radius = 3.2) {
  const station = { kind, island: b.island, x: b.island.x + localX, z: b.island.z + localZ, y: b.fy, radius, building: b };
  b.station = station;
  return station;
}
