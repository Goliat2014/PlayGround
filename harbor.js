import {
  THREE, mat, uniqueMat, addBox, addCylinder, addColliderFromCenter, canvasTexture
} from './core.js';
import { terrainHeightLocal } from './terrain.js';

const whiteMat = mat(0xeee5d2, 0.92);
const redMat = mat(0xb64a36, 0.9);
const ironMat = mat(0x433f3b, 0.8);
const lanternMat = uniqueMat({ color: 0xffe59a, roughness: 0.3, emissive: 0xffb545, emissiveIntensity: 1.65 });

// The harbour pier sits on the southern shoreline. Every island can define an
// extra shore offset so growing an island does not drown its pier.
export function harborOffsetOf(island) {
  return island.harborOffset ?? 0;
}

export function addLighthouse(island, lx, lz) {
  const baseY = terrainHeightLocal(island, lx, lz);
  const group = new THREE.Group();
  group.position.set(lx, baseY, lz);
  island.group.add(group);

  const seg = (rTop, rBottom, h, y, material, radial = 22) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, radial), material);
    m.position.y = y;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  addCylinder(group, mat(0x8d8780, 1), 2.85, 3.15, 0.55, 0, 0.18, 0, 22);
  seg(2.22, 2.45, 4.0, 2.45, whiteMat);
  seg(2.09, 2.23, 1.42, 5.16, redMat);
  seg(1.84, 2.1, 2.85, 7.29, whiteMat);
  seg(1.64, 1.85, 1.38, 9.4, redMat);
  seg(1.42, 1.65, 1.42, 10.8, whiteMat);
  seg(2.2, 2.08, 0.34, 11.68, ironMat, 24);

  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2;
    const px = Math.cos(a) * 2.08, pz = Math.sin(a) * 2.08;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.95, 6), ironMat);
    post.position.set(px, 12.18, pz);
    group.add(post);
  }
  const rail = new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.055, 6, 30), ironMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 12.64;
  group.add(rail);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.85, 16), lanternMat);
  lantern.position.y = 12.75;
  group.add(lantern);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.95, 6), ironMat);
    post.position.set(Math.cos(a) * 1.22, 12.75, Math.sin(a) * 1.22);
    group.add(post);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.86, 2.0, 16), mat(0x7f332b, 0.85));
  roof.position.y = 14.68;
  roof.castShadow = true;
  group.add(roof);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), mat(0xd6ad4f, 0.42, 0.4));
  finial.position.y = 15.76;
  group.add(finial);

  addBox(group, mat(0x4a2f20, 0.9), 1.85, 3.5, 0.3, 0, 1.92, 2.3);
  addBox(group, mat(0x4a2f20, 0.9), 2.3, 0.3, 0.38, 0, 3.76, 2.28);
  for (const y of [5.2, 8.8]) {
    addBox(group, lanternMat, 0.62, 0.95, 0.2, 0, y, 2.16 - (y > 7 ? 0.0 : 0.08), false);
  }
  addBox(group, mat(0x4a2f20, 0.9), 0.86, 1.2, 0.14, 0, 5.2, 2.08);

  addColliderFromCenter(island.x + lx, island.z + lz, 5.4, 5.4, 'lighthouse');
}

export function makeSailTexture() {
  return canvasTexture(512, 512, (ctx, W, H) => {
    ctx.fillStyle = '#f0e7d1';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(115, 90, 58, .24)';
    ctx.lineWidth = 3;
    for (let x = 64; x < W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    ctx.fillStyle = '#a7372f';
    ctx.fillRect(0, 0, W, 24);
    ctx.fillRect(0, H - 24, W, 24);
    ctx.fillRect(0, 0, 24, H);
    ctx.fillRect(W - 24, 0, 24, H);

    ctx.strokeStyle = '#fffaf0';
    ctx.lineCap = 'round';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(146, 386);
    ctx.lineTo(366, 170);
    ctx.moveTo(366, 386);
    ctx.lineTo(146, 170);
    ctx.stroke();

    ctx.fillStyle = '#dfb148';
    ctx.beginPath();
    ctx.ellipse(256, 186, 132, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(256, 182, 70, 56, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a6352f';
    ctx.fillRect(187, 170, 138, 16);

    ctx.fillStyle = '#fffdf5';
    ctx.beginPath();
    ctx.ellipse(256, 268, 88, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(213, 305, 86, 58);
    ctx.fillStyle = '#1c1b1a';
    ctx.beginPath();
    ctx.ellipse(226, 264, 19, 23, 0, 0, Math.PI * 2);
    ctx.ellipse(286, 264, 19, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(256, 284);
    ctx.lineTo(244, 305);
    ctx.lineTo(268, 305);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#1c1b1a';
    for (const x of [229, 247, 265, 283]) {
      ctx.beginPath();
      ctx.moveTo(x, 334);
      ctx.lineTo(x, 361);
      ctx.stroke();
    }
  });
}

export function addHarbor(island) {
  const group = island.group;
  const off = harborOffsetOf(island);
  const plankA = mat(0x8f6740, 0.9);
  const plankB = mat(0x795637, 0.9);
  const postMat = mat(0x4d3322, 0.92);

  for (let i = 0; i < 9; i++) {
    addBox(group, i % 2 ? plankA : plankB, 3.8, 0.22, 1.45, 0, -0.01, off + 41.8 + i * 1.55);
  }
  for (const z of [42.1, 45.2, 48.3, 51.4, 54.3]) {
    addBox(group, postMat, 4.35, 0.24, 0.36, 0, -0.24, off + z);
    for (const side of [-1, 1]) {
      addCylinder(group, postMat, 0.19, 0.22, 2.75, side * 1.66, -0.12, off + z, 8);
      addCylinder(group, mat(0x2f2620, 0.9), 0.23, 0.23, 0.24, side * 1.66, 1.26, off + z, 8);
    }
  }
  for (const side of [-1, 1]) {
    addBox(group, mat(0xc4b18a, 0.95), 0.09, 0.09, 14.4, side * 1.66, 0.82, off + 48.1);
  }

  // Breite Gangway vom Steg auf das Deck der Freedom.
  const gangplank = addBox(group, mat(0x8a6540, 0.9), 4.6, 0.14, 1.5, 4.05, 1.42, off + 51.6);
  gangplank.rotation.z = 0.5;
  for (const side of [-1, 1]) {
    const rail = addBox(group, postMat, 4.6, 0.11, 0.11, 4.05, 2.34, off + 51.6 + side * 0.68);
    rail.rotation.z = 0.5;
    for (const end of [-1, 1]) {
      const px = 4.05 + end * 2.02;
      const py = 1.42 + end * 1.1;
      addBox(group, postMat, 0.12, 0.95, 0.12, px, py + 0.46, off + 51.6 + side * 0.68);
    }
  }

  // Zollhäuschen am Anfang des Stegs.
  const hutX = -4.2, hutZ = off + 42.6;
  const hutBaseY = terrainHeightLocal(island, hutX, hutZ);
  const hut = new THREE.Group();
  hut.position.set(hutX, Math.max(hutBaseY, 0.1), hutZ);
  group.add(hut);
  addBox(hut, mat(0xe2d0a8, 0.9), 3.2, 2.6, 2.8, 0, 1.3, 0);
  addBox(hut, mat(0x8e3a2c, 0.9), 3.7, 0.32, 3.3, 0, 2.8, 0);
  addBox(hut, mat(0x4a3020, 0.9), 0.95, 1.75, 0.1, 0.5, 0.9, -1.42);
  addBox(hut, uniqueMat({ color: 0xffd98a, roughness: 0.35, emissive: 0xb06b1d, emissiveIntensity: 0.55 }), 0.85, 0.7, 0.1, -0.85, 1.55, -1.42, false);
  addColliderFromCenter(island.x + hutX, island.z + hutZ, 3.4, 3.0, 'harbor-hut');

  // Ladekran am Kai.
  const crane = new THREE.Group();
  crane.position.set(-3.7, 0.05, off + 47.2);
  group.add(crane);
  const iron = mat(0x4a4642, 0.7, 0.35);
  const craneWood = mat(0x6b4529, 0.9);
  addCylinder(crane, craneWood, 0.26, 0.34, 4.6, 0, 2.3, 0, 8);
  const boom = addBox(crane, craneWood, 0.22, 0.22, 5.6, 1.55, 4.2, 0);
  boom.rotation.x = -0.38;
  boom.rotation.y = 0.42;
  addCylinder(crane, iron, 0.05, 0.05, 2.2, 2.25, 3.0, 1.35, 6);
  addBox(crane, iron, 0.8, 0.7, 0.8, 2.25, 1.9, 1.35);
}
