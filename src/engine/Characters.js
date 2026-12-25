import * as THREE from 'three';
import { mat, box, cyl, cone, makeTextSprite } from './Props.js';

// Humanoid model in local space. Forward is +Z. Feet on y=0. Approx 2.15 m tall.
export const NPC_LOOKS = {
  bjarne: { style: 'captain', coat: '#1f3b63', trim: '#e2b755', pants: '#d9d1bd', shirt: '#f4efe2', skin: '#e2ad82', beard: '#d7d2c8', hat: 'tricorn', hair: '#9b958b' },
  edda: { style: 'keeper', coat: '#2e5f91', trim: '#e2b755', pants: '#24334d', shirt: '#f1eadb', skin: '#e8b893', hair: '#cfc7bd', hat: 'tricorn', gender: 'f' },
  mara: { style: 'woman', coat: '#8a3340', trim: '#e9d8b4', pants: '#3d2a28', shirt: '#f1e7d1', skin: '#efc09a', hair: '#6f3b22', apron: '#f4ead6', gender: 'f' },
  bruno: { style: 'smith', coat: '#7c5e40', trim: '#d7b269', pants: '#3e342c', shirt: '#c9b18e', skin: '#d39b70', hair: '#3b2b22', apron: '#3f3027' },
  hendrik: { style: 'merchant', coat: '#4e774d', trim: '#e0b955', pants: '#4d3c2e', shirt: '#f6eedc', skin: '#e6b58e', hair: '#7a5637', hat: 'cap', mustache: '#7a5637' },
  ole: { style: 'sailor', coat: '#b5834f', trim: '#5a3b22', pants: '#45566d', shirt: '#e9dfc9', skin: '#dba982', hair: '#c4934f', hat: 'bandana' },
  lukas: { style: 'keeper', coat: '#d9a83e', trim: '#7c5722', pants: '#3f4a54', shirt: '#f5ecd8', skin: '#e7b58e', hair: '#8e6a44', hat: 'souwester' },
  kira: { style: 'duelist', coat: '#8d2a3c', trim: '#f0cf78', pants: '#2b242c', shirt: '#f0e4cf', skin: '#d9a578', hair: '#201a1b', hat: 'tricorn', eyepatch: true, gender: 'f', ponytail: true },
  vex: { style: 'rogue', coat: '#4e3a63', trim: '#b998dd', pants: '#2c2833', shirt: '#d9d0e6', skin: '#d8ab8b', hair: '#2a2130', hood: true, mask: true },
  player: { style: 'captain', coat: '#1c4f66', trim: '#e6bd5d', pants: '#2b2e3d', shirt: '#f6f0e2', skin: '#e5b085', hair: '#4a2c1e', hat: 'tricorn', beard: '#4a2c1e' },
  islander: { style: 'sailor', coat: '#7b674c', trim: '#e0c27b', pants: '#3f4654', shirt: '#e9deca', skin: '#dba982', hair: '#5e422c' },
  pirate: { style: 'pirate', coat: '#7a2f34', trim: '#d8b35a', pants: '#33313b', shirt: '#e9dfcc', skin: '#d9a27d', hair: '#2e2420', hat: 'bandana' },
  marine: { style: 'keeper', coat: '#2c5f9c', trim: '#f4f1e4', pants: '#efeadd', shirt: '#f5f1e6', skin: '#e4b28d', hair: '#6b4d36', hat: 'tricorn' }
};

function addNameTag(group, name, y = 2.85, color = '#fff5dd') {
  const s = makeTextSprite(name, { color });
  s.position.set(0, y, 0);
  group.add(s);
  return s;
}

export function createCharacter(opts = {}) {
  const L = { ...(NPC_LOOKS[opts.look] || NPC_LOOKS.islander), ...opts };
  const g = new THREE.Group();
  const coatMat = mat(L.coat, { roughness: 0.82 });
  const trimMat = mat(L.trim, { metalness: 0.45, roughness: 0.45 });
  const pantsMat = mat(L.pants, { roughness: 0.85 });
  const shirtMat = mat(L.shirt, { roughness: 0.85 });
  const skinMat = mat(L.skin, { roughness: 0.72 });
  const hairMat = mat(L.hair || '#4a3222', { roughness: 0.9 });
  const bootMat = mat('#241c18', { roughness: 0.7 });
  const isFem = L.gender === 'f';

  // torso pivot (for lean/bob)
  const torso = new THREE.Group();
  g.add(torso);

  // legs
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.2, 0.92, 0); legR.position.set(0.2, 0.92, 0);
  for (const leg of [legL, legR]) {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.145, 0.13, 7), pantsMat);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.78, 7), pantsMat); t.position.y = -0.4; t.castShadow = true; leg.add(t);
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.38, 7), bootMat); boot.position.y = -0.78; boot.castShadow = true; leg.add(boot);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.16, 0.42), bootMat); foot.position.set(0, -0.96, 0.08); foot.castShadow = true; leg.add(foot);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.14, 7), coatMat); cuff.position.y = -0.62; leg.add(cuff);
  }
  g.add(legL, legR);

  // skirt / dress for female characters
  if (L.style === 'woman' || isFem) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.52, 0.86, 10, 1, true), new THREE.MeshStandardMaterial({ color: L.coat, roughness: 0.88, side: THREE.DoubleSide }));
    skirt.position.y = 0.66; skirt.castShadow = true; g.add(skirt);
  }

  // torso core
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.39, 0.84, 9), coatMat);
  chest.scale.z = 0.74; chest.position.y = 1.36; chest.castShadow = true; torso.add(chest);
  // shirt / waistcoat front panel
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.6, 0.08), shirtMat);
  shirt.position.set(0, 1.42, 0.27); torso.add(shirt);
  // belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.15, 10), mat('#3a271b', { roughness: 0.7 }));
  belt.scale.z = 0.78; belt.position.y = 1.0; torso.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.17, 0.06), trimMat); buckle.position.set(0, 1.0, 0.32); torso.add(buckle);
  // gold coat buttons
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), trimMat); b.position.set(0.16, 1.3 + i * 0.15, 0.275); torso.add(b);
    const b2 = b.clone(); b2.position.x = -0.16; torso.add(b2);
  }
  // long coat skirts (tail panels)
  if (L.style !== 'woman' && !L.hood) {
    for (const sx of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.72, 0.12), coatMat);
      tail.position.set(sx * 0.21, 0.72, 0.12 + 0.08); tail.rotation.x = 0.16; tail.rotation.z = sx * 0.1; tail.castShadow = true; torso.add(tail);
      const lining = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.04), mat(L.trim, { roughness: 0.8 })); lining.position.set(sx * 0.21, 0.72, 0.18); lining.rotation.x = 0.16; lining.rotation.z = sx * 0.1; torso.add(lining);
    }
  }
  // coat lapel / collar
  for (const sx of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.07), trimMat);
    lapel.position.set(sx * 0.16, 1.56, 0.26); lapel.rotation.z = sx * 0.26; torso.add(lapel);
  }
  // shoulder epaulettes
  if (L.style === 'captain' || L.style === 'keeper' || L.style === 'duelist') {
    for (const sx of [-1, 1]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.3), trimMat); ep.position.set(sx * 0.43, 1.74, 0); torso.add(ep);
      for (let i = 0; i < 4; i++) { const fr = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 4), trimMat); fr.position.set(sx * (0.34 + i * 0.055), 1.7, 0.12); fr.rotation.x = 0.5; torso.add(fr); }
    }
  }
  // apron
  if (L.apron) {
    const ap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.95, 0.07), mat(L.apron, { roughness: 0.9 })); ap.position.set(0, 1.02, 0.29); torso.add(ap);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.06), mat(L.apron, { roughness: 0.9 })); strap.position.set(0.2, 1.57, 0.29); strap.rotation.z = -0.28; torso.add(strap);
    const strap2 = strap.clone(); strap2.position.x = -0.2; strap2.rotation.z = 0.28; torso.add(strap2);
  }
  // arms
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(-0.47, 1.64, 0); armR.position.set(0.47, 1.64, 0);
  for (const [arm, sx] of [[armL, -1], [armR, 1]]) {
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.8, 7), coatMat); upper.position.y = -0.38; upper.castShadow = true; arm.add(upper);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.13, 0.15, 7), trimMat); cuff.position.y = -0.7; arm.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), skinMat); hand.position.y = -0.84; arm.add(hand);
    arm.rotation.z = sx * 0.09;
  }
  torso.add(armL, armR);
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.86, 0.04);
  armR.add(weaponMount);

  // neck + head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.16, 7), skinMat); neck.position.y = 1.82; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 2.05; torso.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.265, 12, 10), skinMat); skull.scale.set(0.95, 1.06, 1.0); skull.castShadow = true; head.add(skull);
  // hair
  if (!L.hat || L.hat === 'bandana' || L.hood) {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.278, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat); hair.position.y = 0.025; hair.scale.set(0.98, 1.02, 1.0); head.add(hair);
  } else {
    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.272, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat); backHair.position.set(0, 0.0, -0.025); head.add(backHair);
  }
  if (L.ponytail) {
    const pt = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 6), hairMat); pt.position.set(0, -0.22, -0.3); pt.rotation.x = 2.55; head.add(pt);
  }
  if (L.style === 'woman') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), hairMat); bun.position.set(0, 0.15, -0.26); head.add(bun);
  }
  // face: eyes, nose
  const eyeMat = mat('#1f1713', { roughness: 0.4 });
  for (const sx of [-1, 1]) {
    if (L.eyepatch && sx === 1) continue;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), eyeMat); eye.position.set(sx * 0.1, 0.03, 0.245); head.add(eye);
  }
  if (L.eyepatch) {
    const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 8), mat('#171414')); patch.rotation.x = Math.PI / 2; patch.position.set(0.1, 0.03, 0.25); head.add(patch);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.268, 0.018, 4, 14, Math.PI), mat('#171414')); strap.position.set(0, 0.04, 0); strap.rotation.set(0.15, 0.15, 0.5); head.add(strap);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 6), skinMat); nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.02, 0.275); head.add(nose);
  if (L.mustache) {
    for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.05), mat(L.mustache)); m.position.set(sx * 0.07, -0.075, 0.25); m.rotation.z = sx * -0.22; head.add(m); }
  }
  if (L.beard) {
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 8), mat(L.beard, { roughness: 0.9 })); beard.position.set(0, -0.24, 0.12); beard.rotation.x = 0.22; beard.scale.z = 0.8; head.add(beard);
  }
  if (L.mask) {
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.1), mat('#2d2638')); mask.position.set(0, -0.06, 0.235); head.add(mask);
  }
  // hats
  if (L.hat === 'tricorn') {
    const hat = new THREE.Group(); hat.position.y = 0.2; head.add(hat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.055, 16), mat('#2b2420', { roughness: 0.8 })); brim.scale.z = 0.86; brim.position.y = 0.02; hat.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.22, 12), mat('#2b2420', { roughness: 0.8 })); crown.position.y = 0.14; crown.castShadow = true; hat.add(crown);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.15, 12), mat('#2b2420')); top.position.y = 0.31; hat.add(top);
    // folded up rims at front and sides
    const foldF = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.07), mat('#332b27')); foldF.position.set(0, 0.09, 0.35); foldF.rotation.x = -0.40; hat.add(foldF);
    const foldB = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.17, 0.07), mat('#332b27')); foldB.position.set(0, 0.1, -0.35); foldB.rotation.x = 0.42; hat.add(foldB);
    for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.42), mat('#332b27')); f.position.set(sx * 0.36, 0.09, 0); f.rotation.z = sx * 0.45; hat.add(f); }
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.32, 0.045, 12), trimMat); trim.position.y = 0.085; hat.add(trim);
    // feather
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.46, 5), mat('#f1e7d2')); feather.position.set(-0.3, 0.25, -0.05); feather.rotation.z = 0.6; hat.add(feather);
  } else if (L.hat === 'souwester') {
    const hat = new THREE.Group(); hat.position.y = 0.17; head.add(hat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.48, 0.09, 14), mat('#d9b24a')); brim.position.y = 0.02; brim.rotation.x = 0.1; hat.add(brim);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#d9b24a')); crown.position.y = 0.06; hat.add(crown);
  } else if (L.hat === 'cap') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.29, 0.16, 10), mat('#3e3329')); cap.position.y = 0.23; head.add(cap);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.035, 0.22), mat('#2c2620')); visor.position.set(0, 0.17, 0.3); visor.rotation.x = 0.15; head.add(visor);
  } else if (L.hat === 'bandana') {
    const band = new THREE.Mesh(new THREE.SphereGeometry(0.283, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(L.trim === '#5a3b22' ? '#a23b34' : '#a23b34', { roughness: 0.85 })); band.position.y = 0.04; head.add(band);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 5), mat('#a23b34')); knot.position.set(0.12, 0.05, -0.28); knot.rotation.x = 2.1; head.add(knot);
  } else if (L.hood) {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.33, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.72), new THREE.MeshStandardMaterial({ color: L.coat, roughness: 0.9, side: THREE.DoubleSide })); hood.position.set(0, 0.02, -0.03); head.add(hood);
  }
  if (L.hood) {
    const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 1.25, 9, 1, true, Math.PI * 0.55, Math.PI * 0.9), new THREE.MeshStandardMaterial({ color: L.coat, roughness: 0.9, side: THREE.DoubleSide })); cape.position.y = 1.25; torso.add(cape);
  }
  // captain's cape for the player
  if (L.style === 'captain' && !opts.noCape) {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.15, 0.07), new THREE.MeshStandardMaterial({ color: '#1a314c', roughness: 0.85 }));
    const capeP = new THREE.Group(); capeP.position.set(0, 1.65, -0.27); torso.add(capeP);
    cape.position.y = -0.56; cape.rotation.x = 0.08; cape.castShadow = true; capeP.add(cape);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.14), mat('#b8343d', { roughness: 0.8 })); collar.position.set(0, 0.02, 0.01); capeP.add(collar);
    g.userData.cape = capeP;
  }

  g.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } });
  const char = {
    group: g, torso, head, legL, legR, armL, armR, weaponMount,
    parts: { torso, head, legL, legR, armL, armR },
    baseY: 0, name: opts.name || '', style: L.style, phase: Math.random() * 6, walkAmt: 0, attackT: 0, nameTag: null
  };
  if (opts.name && opts.nameTag !== false) char.nameTag = addNameTag(g, opts.name, opts.tagY || 2.86, opts.tagColor);
  g.userData.character = char;
  return char;
}

// Build a held weapon/tool mesh oriented along +Y, grip near origin.
export function buildWeaponMesh(itemId) {
  const g = new THREE.Group();
  const steel = mat('#d5dde4', { metalness: 0.82, roughness: 0.22 });
  const darkSteel = mat('#6f7880', { metalness: 0.75, roughness: 0.35 });
  const gold = mat('#e1b34c', { metalness: 0.75, roughness: 0.3 });
  const wood = mat('#6b4424', { roughness: 0.8 });
  const leather = mat('#4a2f20', { roughness: 0.9 });
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = true; g.add(mesh); return mesh; };
  switch (itemId) {
    case 'saebel': {
      add(new THREE.CylinderGeometry(0.035, 0.04, 0.26, 6), leather, 0, 0, 0);
      add(new THREE.SphereGeometry(0.055, 6, 5), gold, 0, -0.15, 0);
      add(new THREE.BoxGeometry(0.34, 0.055, 0.08), gold, 0, 0.14, 0);
      const blade = add(new THREE.BoxGeometry(0.075, 1.02, 0.035), steel, 0.02, 0.67, 0, 0, 0, -0.06); blade.scale.x = 0.95;
      add(new THREE.ConeGeometry(0.05, 0.22, 4), steel, -0.035, 1.26, 0, 0, 0, 0.4);
      break;
    }
    case 'eisenschwert': {
      add(new THREE.CylinderGeometry(0.035, 0.04, 0.28, 6), leather, 0, 0, 0);
      add(new THREE.SphereGeometry(0.06, 6, 5), gold, 0, -0.16, 0);
      add(new THREE.BoxGeometry(0.42, 0.065, 0.09), darkSteel, 0, 0.16, 0);
      add(new THREE.BoxGeometry(0.105, 1.15, 0.045), steel, 0, 0.74, 0);
      add(new THREE.ConeGeometry(0.075, 0.22, 4), steel, 0, 1.42, 0);
      break;
    }
    case 'krummsaebel': {
      add(new THREE.CylinderGeometry(0.035, 0.045, 0.28, 6), leather, 0, 0, 0);
      add(new THREE.BoxGeometry(0.3, 0.06, 0.1), gold, 0, 0.15, 0);
      const b1 = add(new THREE.BoxGeometry(0.085, 0.72, 0.035), steel, 0.02, 0.55, 0.0, 0, 0, -0.12);
      const b2 = add(new THREE.BoxGeometry(0.08, 0.6, 0.032), steel, 0.17, 1.12, 0, 0, 0, -0.55);
      add(new THREE.ConeGeometry(0.05, 0.25, 4), steel, 0.37, 1.34, 0, 0, 0, -1.0);
      break;
    }
    case 'flammenklinge': {
      add(new THREE.CylinderGeometry(0.038, 0.045, 0.3, 6), mat('#3a1d16'), 0, 0, 0);
      add(new THREE.BoxGeometry(0.46, 0.075, 0.1), mat('#e28c32', { metalness: 0.7, roughness: 0.3, emissive: '#ff5b1c', emissiveIntensity: 0.6 }), 0, 0.16, 0);
      const bladeMat = new THREE.MeshStandardMaterial({ color: '#ff9b3d', emissive: '#ff4b12', emissiveIntensity: 1.15, metalness: 0.55, roughness: 0.28 });
      add(new THREE.BoxGeometry(0.12, 1.15, 0.05), bladeMat, 0, 0.75, 0);
      add(new THREE.ConeGeometry(0.09, 0.3, 4), bladeMat, 0, 1.48, 0);
      for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry(0.05, 0.24, 4), bladeMat, i % 2 ? 0.1 : -0.1, 0.55 + i * 0.28, 0, 0, 0, i % 2 ? -0.7 : 0.7);
      break;
    }
    case 'titanenschwert': {
      add(new THREE.CylinderGeometry(0.045, 0.05, 0.36, 6), mat('#3a2f45'), 0, 0, 0);
      add(new THREE.BoxGeometry(0.62, 0.1, 0.13), gold, 0, 0.2, 0);
      const bm = new THREE.MeshStandardMaterial({ color: '#d9e6f4', emissive: '#5fb7ff', emissiveIntensity: 0.55, metalness: 0.8, roughness: 0.2 });
      add(new THREE.BoxGeometry(0.17, 1.45, 0.06), bm, 0, 0.95, 0);
      add(new THREE.ConeGeometry(0.13, 0.34, 4), bm, 0, 1.85, 0);
      add(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: '#8fe5ff', emissive: '#37a8ff', emissiveIntensity: 1.2 }), 0, 0.32, 0.06);
      break;
    }
    case 'donnerbuechse': {
      add(new THREE.BoxGeometry(0.11, 0.32, 0.14), wood, 0, -0.08, -0.03, 0.2, 0, 0);
      add(new THREE.CylinderGeometry(0.055, 0.07, 1.0, 8), darkSteel, 0, 0.5, 0.05);
      add(new THREE.CylinderGeometry(0.085, 0.085, 0.1, 8), gold, 0, 0.98, 0.05);
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 6), darkSteel, 0.14, 0.02, 0.02, 0, 0, -0.5);
      break;
    }
    case 'axt':
    case 'stahl_axt': {
      add(new THREE.CylinderGeometry(0.04, 0.05, 1.15, 7), wood, 0, 0.32, 0);
      const head = itemId === 'stahl_axt' ? steel : darkSteel;
      add(new THREE.BoxGeometry(0.46, 0.32, 0.08), head, 0.2, 0.86, 0);
      add(new THREE.ConeGeometry(0.11, 0.3, 4), head, 0.4, 0.86, 0, 0, 0, -Math.PI / 2);
      add(new THREE.BoxGeometry(0.16, 0.22, 0.1), head, -0.12, 0.86, 0);
      break;
    }
    case 'spitzhacke':
    case 'meister_spitzhacke': {
      add(new THREE.CylinderGeometry(0.04, 0.05, 1.2, 7), wood, 0, 0.35, 0);
      const head = itemId === 'meister_spitzhacke' ? steel : darkSteel;
      add(new THREE.BoxGeometry(0.86, 0.13, 0.13), head, 0, 0.95, 0);
      add(new THREE.ConeGeometry(0.085, 0.32, 4), head, 0.52, 0.95, 0, 0, 0, -Math.PI / 2);
      add(new THREE.ConeGeometry(0.085, 0.32, 4), head, -0.52, 0.95, 0, 0, 0, Math.PI / 2);
      break;
    }
    case 'angel':
    case 'meister_angel': {
      add(new THREE.CylinderGeometry(0.028, 0.04, 2.3, 6), wood, 0, 0.75, 0);
      add(new THREE.CylinderGeometry(0.045, 0.05, 0.24, 6), leather, 0, -0.25, 0);
      add(new THREE.TorusGeometry(0.1, 0.025, 5, 10), darkSteel, 0.1, 0.12, 0.05);
      // line + hook
      add(new THREE.CylinderGeometry(0.008, 0.008, 1.5, 4), mat('#e8e0c8'), 0.2, 1.55, 0.02, 0, 0, -0.05);
      add(new THREE.TorusGeometry(0.07, 0.015, 4, 8, Math.PI * 1.3), steel, 0.24, 0.82, 0.02);
      break;
    }
    default: {
      add(new THREE.CylinderGeometry(0.03, 0.035, 0.5, 6), wood, 0, 0.2, 0);
      add(new THREE.BoxGeometry(0.14, 0.42, 0.05), darkSteel, 0, 0.62, 0);
    }
  }
  return g;
}

export function setCharacterWeapon(char, itemId, opts = {}) {
  // remove old (keep other children like instruments)
  for (const c of [...char.weaponMount.children]) char.weaponMount.remove(c);
  if (!itemId) return;
  const w = buildWeaponMesh(itemId);
  w.scale.setScalar(opts.scale || 0.95);
  char.weaponMount.add(w);
  // orientation: idle carry, slightly forward
  char.weaponMount.rotation.set(opts.tool ? -0.35 : -0.72, opts.tool ? 0.1 : 0.28, opts.tool ? -0.1 : -0.2);
}

// Procedural humanoid animation; called every frame by the world.
export function animateCharacter(char, dt, speed = 0) {
  const p = char.parts;
  char.phase += dt * (2.2 + speed * 1.75);
  const moving = Math.min(1, speed / 4.5);
  const s = Math.sin(char.phase), c = Math.cos(char.phase);
  const idle = Math.sin(performance.now() * 0.0018 + (char.baseY || 0)) * 0.02;
  p.legL.rotation.x = s * 0.72 * moving;
  p.legR.rotation.x = -s * 0.72 * moving;
  p.armL.rotation.x = -s * 0.62 * moving + (1 - moving) * 0.04;
  p.armL.rotation.z = -0.09 - Math.abs(s) * 0.05 * moving;
  if (char.attackT > 0) {
    char.attackT = Math.max(0, char.attackT - dt * 4.4);
    const t = 1 - char.attackT; // 0..1 progress (attackT starts at 1)
    const swing = Math.sin(Math.min(1, t * 1.18) * Math.PI);
    p.armR.rotation.x = -0.55 - swing * 1.95;
    p.armR.rotation.z = 0.14 + swing * 0.35;
    p.torso.rotation.y = -swing * 0.46;
    p.torso.rotation.x = swing * 0.09;
  } else {
    p.armR.rotation.x = s * 0.45 * moving - 0.12;
    p.armR.rotation.z = 0.09 + Math.abs(s) * 0.04 * moving;
    p.torso.rotation.y += (0 - p.torso.rotation.y) * Math.min(1, dt * 10);
    p.torso.rotation.x = (moving * 0.06) + idle * 0.3;
  }
  p.torso.position.y = Math.abs(c) * 0.055 * moving + idle;
  p.head.rotation.x = moving * 0.04 + idle * 0.6;
  if (char.group.userData.cape) char.group.userData.cape.rotation.x = 0.06 + moving * 0.2 + Math.sin(char.phase * 0.9) * 0.06 * moving;
}

export function playAttack(char) { char.attackT = 1; }

// Generic NPC with tag and palette based on npc descriptor.
export function createNpcModel(npc) {
  const baseLook = npc.look || (npc.role === 'hafenmeister' ? 'keeper' : npc.role === 'haendler' ? 'merchant' : npc.role === 'wirt' ? 'woman' : npc.role === 'schmied' ? 'smith' : npc.role === 'seefahrer' ? 'sailor' : npc.role === 'pirat' ? 'pirate' : 'islander');
  const style = npc.style || NPC_LOOKS[baseLook];
  const char = createCharacter({ ...style, ...(npc.override || {}), name: npc.name, look: undefined, tagColor: npc.tagColor || '#fff2d4', tagY: npc.tagY || 2.95 });
  if (npc.weapon) setCharacterWeapon(char, npc.weapon, { scale: 0.9 });
  return char;
}

export { addNameTag };
