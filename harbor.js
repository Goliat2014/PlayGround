import {
  THREE, mat, uniqueMat, addBox, addCylinder, addColliderFromCenter, canvasTexture
} from './core.js';
import { terrainHeightLocal } from './terrain.js';

const whiteMat = mat(0xeee5d2, 0.92);
const redMat = mat(0xb64a36, 0.9);
const ironMat = mat(0x433f3b, 0.8);
const lanternMat = uniqueMat({ color: 0xffe59a, roughness: 0.3, emissive: 0xffb545, emissiveIntensity: 1.65 });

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

function makeSailTexture() {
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
  const plankA = mat(0x8f6740, 0.9);
  const plankB = mat(0x795637, 0.9);
  const postMat = mat(0x4d3322, 0.92);

  for (let i = 0; i < 8; i++) {
    addBox(group, i % 2 ? plankA : plankB, 3.8, 0.22, 1.45, 0, -0.01, 41.8 + i * 1.55);
  }
  for (const z of [42.1, 45.2, 48.3, 51.4, 54.3]) {
    addBox(group, postMat, 4.35, 0.24, 0.36, 0, -0.24, z);
    for (const side of [-1, 1]) {
      addCylinder(group, postMat, 0.19, 0.22, 2.75, side * 1.66, -0.12, z, 8);
      addCylinder(group, mat(0x2f2620, 0.9), 0.23, 0.23, 0.24, side * 1.66, 1.26, z, 8);
    }
  }
  for (const side of [-1, 1]) {
    addBox(group, mat(0xc4b18a, 0.95), 0.09, 0.09, 14.4, side * 1.66, 0.82, 48.1);
  }

  // Breite Gangway vom Steg auf das Deck der Freedom.
  const gangplank = addBox(group, mat(0x8a6540, 0.9), 4.6, 0.14, 1.5, 4.05, 1.42, 51.6);
  gangplank.rotation.z = 0.5;
  for (const side of [-1, 1]) {
    const rail = addBox(group, postMat, 4.6, 0.11, 0.11, 4.05, 2.34, 51.6 + side * 0.68);
    rail.rotation.z = 0.5;
    for (const end of [-1, 1]) {
      const px = 4.05 + end * 2.02;
      const py = 1.42 + end * 1.1;
      addBox(group, postMat, 0.12, 0.95, 0.12, px, py + 0.46, 51.6 + side * 0.68);
    }
  }

  const ship = new THREE.Group();
  ship.position.set(9.6, 0, 52.6);
  ship.scale.setScalar(1.4);
  group.add(ship);
  const hullMat = mat(0x5b3924, 0.9);
  const hullDark = mat(0x3f2a1c, 0.9);
  const deckMat = mat(0x8a6540, 0.9);
  const mastMat = mat(0x5a3c25, 0.9);

  addBox(ship, hullMat, 5.2, 2.5, 13.2, 0, 0.35, 0);
  addBox(ship, hullDark, 5.46, 0.34, 13.5, 0, 1.5, 0);
  addBox(ship, deckMat, 4.9, 0.22, 11.9, 0, 1.68, 0.2);
  addBox(ship, hullMat, 4.0, 2.3, 3.0, 0, 0.35, 8.0);
  addBox(ship, hullMat, 2.5, 2.0, 2.2, 0, 0.35, 10.2);
  addBox(ship, hullDark, 1.1, 1.55, 1.8, 0, 0.35, 11.7);
  addBox(ship, hullMat, 4.72, 1.55, 2.65, 0, 2.42, -5.7);
  addBox(ship, deckMat, 4.5, 0.16, 2.45, 0, 3.25, -5.7);
  for (const side of [-1, 1]) {
    addBox(ship, hullDark, 5.42, 0.26, 12.9, 0, 1.82, 0.25 * side);
    addBox(ship, mastMat, 0.15, 0.85, 12.4, side * 2.52, 2.35, 0.2);
    addBox(ship, mastMat, 0.15, 0.85, 2.4, side * 2.25, 3.78, -5.7);
  }
  addBox(ship, mastMat, 4.4, 0.15, 0.15, 0, 4.2, -6.95);
  for (const x of [-1.35, 1.35]) addBox(ship, lanternMat, 0.52, 0.66, 0.16, x, 2.72, -7.04, false);

  addCylinder(ship, mastMat, 0.2, 0.32, 18.6, 0, 11.0, -1.2, 10);
  addBox(ship, mastMat, 9.0, 0.22, 0.22, 0, 15.55, -1.2);
  addCylinder(ship, hullDark, 0.95, 0.78, 0.72, 0, 17.35, -1.2, 12);
  addBox(ship, mat(0x9f302c, 0.9), 1.9, 0.58, 0.08, 1.05, 20.05, -1.2);

  const sailTex = makeSailTexture();
  const sailMat = uniqueMat({ map: sailTex, roughness: 0.92, side: THREE.FrontSide });
  const sailN = new THREE.Mesh(new THREE.PlaneGeometry(8.25, 7.25), sailMat);
  sailN.position.set(0, 11.95, -1.55);
  sailN.rotation.y = Math.PI;
  sailN.castShadow = true;
  ship.add(sailN);
  const sailS = new THREE.Mesh(new THREE.PlaneGeometry(8.25, 7.25), sailMat);
  sailS.position.set(0, 11.95, -0.86);
  sailS.castShadow = true;
  ship.add(sailS);

  addCylinder(ship, mastMat, 0.16, 0.24, 13.4, 0, 8.45, 4.35, 8);
  addBox(ship, mastMat, 6.2, 0.18, 0.18, 0, 11.55, 4.35);
  const foreSail = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 4.8), mat(0xeee4cd, 0.92));
  foreSail.position.set(0, 8.95, 4.52);
  foreSail.rotation.y = Math.PI;
  foreSail.castShadow = true;
  ship.add(foreSail);
  const foreSailBack = foreSail.clone();
  foreSailBack.position.z = 4.18;
  foreSailBack.rotation.y = 0;
  ship.add(foreSailBack);

  for (let i = 0; i < 4; i++) {
    addBox(ship, hullDark, 0.72, 0.5, 0.14, -1.35 + i * 0.9, 1.2, 6.85 + i * 0.02);
  }
  addCylinder(ship, mat(0x7a5634, 0.9), 0.55, 0.7, 0.7, -2.05, 2.4, -3.4, 10);
  addCylinder(ship, mat(0x7a5634, 0.9), 0.55, 0.7, 0.7, 2.05, 2.4, -3.4, 10);
}
