import {
  THREE, mat, uniqueMat, addBox, makeSign, buildings, addCollider
} from './core.js';
import { terrainHeightLocal } from './terrain.js';
import { WALL_PALETTES, PROPS, addWindow, addGableRoof } from './props.js';
import { finishBuildingInterior } from './interiors.js';

export function addBuilding(island, opts) {
  const {
    x, z, w = 10, d = 9.6, frontDir = 1, type = 'home'
  } = opts;
  const name = opts.name || 'Haus';
  const signText = opts.signText ?? name;
  const signSub = opts.signSub ?? '';
  const wallH = opts.wallH ?? 6.8;
  const roofH = opts.roofH ?? 3.9;
  const doorW = opts.doorW ?? 2.7;
  const doorH = opts.doorH ?? 4.7;
  const t = 0.5;
  const styleIndex = opts.style ?? 0;
  const palette = opts.palette || WALL_PALETTES[styleIndex % WALL_PALETTES.length];
  const baseY = terrainHeightLocal(island, x, z);
  const fy = baseY + 0.2;
  const wx = island.x + x;
  const wz = island.z + z;

  const shell = new THREE.Group();
  const interior = new THREE.Group();
  shell.name = `${name}-shell`;
  interior.name = `${name}-interior`;
  island.group.add(shell, interior);

  const wallMat = uniqueMat({ color: palette.wall, roughness: 0.93, side: THREE.DoubleSide });
  const trimMat = mat(palette.trim, 0.86);
  const baseMat = mat(palette.base ?? 0x8c8277, 1);
  const floorMat = mat(palette.floor, 0.92);

  addBox(interior, floorMat, w - 0.9, 0.2, d - 0.9, x, baseY + 0.1, z, false);

  const leftX = x - w / 2 + t / 2;
  const rightX = x + w / 2 - t / 2;
  const backZ = z - frontDir * (d / 2 - t / 2);
  const frontWallZ = z + frontDir * (d / 2 - t / 2);
  const frontFaceZ = z + frontDir * d / 2;

  addBox(shell, wallMat, t, wallH, d, leftX, baseY + wallH / 2, z);
  addBox(shell, wallMat, t, wallH, d, rightX, baseY + wallH / 2, z);
  addBox(shell, wallMat, w - t * 2, wallH, t, x, baseY + wallH / 2, backZ);

  const segLen = (w - doorW) / 2;
  for (const side of [-1, 1]) {
    const cx = x + side * (doorW / 2 + segLen / 2);
    addBox(shell, wallMat, segLen, wallH, t, cx, baseY + wallH / 2, frontWallZ);
  }
  addBox(shell, wallMat, doorW, wallH - doorH, t, x, baseY + doorH + (wallH - doorH) / 2, frontWallZ);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(shell, trimMat, 0.36, wallH + 0.06, 0.36, x + sx * (w / 2 - 0.07), baseY + wallH / 2, z + sz * (d / 2 - 0.07));
    }
  }
  addBox(shell, baseMat, w + 0.18, 0.42, d + 0.18, x, baseY - 0.02, z);

  addGableRoof(shell, { x, z, baseY, w, d, wallH, roofH, palette });

  const windowY = baseY + 3.25;
  const windowW = 1.28;
  const windowH = 1.42;
  const frontWindowOffset = doorW / 2 + segLen / 2;
  const frontWindowZ = frontFaceZ + frontDir * 0.04;
  for (const side of [-1, 1]) {
    addWindow(shell, x + side * frontWindowOffset, windowY, frontWindowZ, windowW, windowH, 'z', palette.trim);
  }
  addWindow(shell, x, windowY, z - frontDir * (d / 2 + 0.04), windowW, windowH, 'z', palette.trim);
  for (const side of [-1, 1]) {
    addWindow(shell, x + side * (w / 2 + 0.04), windowY, z + frontDir * (d * 0.12), windowW, windowH, 'x', palette.trim);
  }

  for (const side of [-1, 1]) {
    addBox(shell, trimMat, 0.22, doorH + 0.34, t + 0.2, x + side * (doorW / 2 + 0.08), baseY + (doorH + 0.34) / 2 - 0.02, frontWallZ + frontDir * 0.03);
  }
  addBox(shell, trimMat, doorW + 0.48, 0.3, t + 0.22, x, baseY + doorH + 0.17, frontWallZ + frontDir * 0.03);

  const leafW = doorW - 0.24;
  const leafH = doorH - 0.18;
  const leafGeo = new THREE.BoxGeometry(leafW, leafH, 0.17);
  leafGeo.translate(leafW / 2, 0, 0);
  const leaf = new THREE.Mesh(leafGeo, PROPS.door);
  leaf.position.set(x - doorW / 2 + 0.09, baseY + leafH / 2 + 0.04, frontWallZ + frontDir * (t / 2 + 0.08));
  leaf.rotation.y = frontDir === 1 ? -1.62 : 1.62;
  leaf.castShadow = true;
  leaf.receiveShadow = true;
  shell.add(leaf);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), PROPS.knob);
  knob.position.set(leafW - 0.2, 0, 0.13);
  leaf.add(knob);
  for (const barY of [-0.35, 0.35]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.12, 0.13, 0.05), PROPS.iron);
    strap.position.set(leafW / 2, barY * leafH, 0.11);
    leaf.add(strap);
  }

  const signW = opts.signWidth ?? Math.min(4.9, w - 4.2);
  const signH = signW / 4.267;
  const signY = baseY + wallH + roofH * 0.27;
  addBox(shell, trimMat, signW + 0.18, signH + 0.14, 0.12, x, signY, z + frontDir * (d / 2 + 0.25));
  const sign = makeSign(signText, signSub, {
    width: signW, height: signH, bg: '#382015', accent: opts.signAccent || '#edc660'
  });
  sign.position.set(x, signY, z + frontDir * (d / 2 + 0.33));
  sign.rotation.y = frontDir === 1 ? 0 : Math.PI;
  shell.add(sign);

  if (opts.chimney) {
    const cy = baseY + wallH + roofH * 0.86 + 1.35;
    addBox(shell, baseMat, 1.05, 3.2, 1.05, x + w * 0.23, cy, z - frontDir * d * 0.18);
    addBox(shell, trimMat, 1.28, 0.24, 1.28, x + w * 0.23, cy + 1.62, z - frontDir * d * 0.18);
  }

  const b = {
    id: `building-${buildings.length}`, island, x, z, wx, wz, w, d, frontDir, baseY, fy,
    type, name, signText, signSub, wallH, roofH, doorW, doorH, shell, interior,
    inside: false, stationInfo: null, keeperInfo: null, homeOptions: opts.homeOptions || {},
    insidePoint: { x: wx, z: wz + frontDir * (d / 2 - 2.35) },
    outsidePoint: { x: wx, z: wz + frontDir * (d / 2 + 1.55) },
    doorway: { x: wx, z: wz + frontDir * (d / 2 + 0.55) }
  };
  buildings.push(b);

  addCollider(wx - w / 2, wx - w / 2 + t, wz - d / 2, wz + d / 2, 'wall');
  addCollider(wx + w / 2 - t, wx + w / 2, wz - d / 2, wz + d / 2, 'wall');
  if (frontDir === 1) {
    addCollider(wx - w / 2, wx + w / 2, wz - d / 2, wz - d / 2 + t, 'wall');
    addCollider(wx - w / 2, wx - doorW / 2, wz + d / 2 - t, wz + d / 2, 'wall');
    addCollider(wx + doorW / 2, wx + w / 2, wz + d / 2 - t, wz + d / 2, 'wall');
  } else {
    addCollider(wx - w / 2, wx + w / 2, wz + d / 2 - t, wz + d / 2, 'wall');
    addCollider(wx - w / 2, wx - doorW / 2, wz - d / 2, wz - d / 2 + t, 'wall');
    addCollider(wx + doorW / 2, wx + w / 2, wz - d / 2, wz - d / 2 + t, 'wall');
  }

  finishBuildingInterior(b, palette);
  return b;
}

export function buildingContains(b, wx, wz) {
  return Math.abs(wx - b.wx) < b.w / 2 - 0.2 && Math.abs(wz - b.wz) < b.d / 2 - 0.2;
}
