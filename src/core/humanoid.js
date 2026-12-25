import * as THREE from 'three';
import { mat, GEO, part } from './models.js';

function addHat(group, c, y = 1.98) {
  const hat = c.hat || 'none';
  const hc = c.hatColor ?? 0x2a2524;
  if (hat === 'none') return;
  if (hat === 'tricorn' || hat === 'plumed') {
    const brim = part(GEO.cyl, mat(hc, { roughness: 0.75 }), 0.86, 0.07, 0.72, 0, y + 0.02, 0); brim.rotation.z = 0; group.add(brim);
    const crown = part(GEO.cone, mat(hc, { roughness: 0.75 }), 0.72, 0.36, 0.62, 0, y + 0.21, -0.02); group.add(crown);
    const band = part(GEO.cyl, mat(0xe2b34a, { metalness: 0.5, roughness: 0.4 }), 0.57, 0.06, 0.53, 0, y + 0.08, -0.02); group.add(band);
    if (hat === 'plumed') {
      const feat = part(GEO.cone, mat(0xf4efe2), 0.16, 0.62, 0.3, 0.28, y + 0.4, -0.12); feat.rotation.z = -0.55; group.add(feat);
    }
  } else if (hat === 'bandana') {
    const cap = part(GEO.sphere, mat(hc), 0.64, 0.44, 0.64, 0, y - 0.02, 0); group.add(cap);
    const knot = part(GEO.box, mat(hc), 0.16, 0.14, 0.16, 0, y + 0.0, -0.3); group.add(knot);
    const tail = part(GEO.cone, mat(hc), 0.2, 0.5, 0.12, 0.06, y - 0.2, -0.42); tail.rotation.x = 0.6; group.add(tail);
  } else if (hat === 'headscarf') {
    const cap = part(GEO.sphere, mat(hc), 0.68, 0.58, 0.68, 0, y - 0.03, 0); group.add(cap);
    const tail = part(GEO.box, mat(hc), 0.24, 0.62, 0.14, 0.28, y - 0.36, -0.18); tail.rotation.z = -0.2; group.add(tail);
  } else if (hat === 'straw') {
    const brim = part(GEO.cyl, mat(hc), 1.0, 0.06, 1.0, 0, y - 0.03, 0); group.add(brim);
    const crown = part(GEO.cyl, mat(hc), 0.6, 0.26, 0.6, 0, y + 0.1, 0); group.add(crown);
    const band = part(GEO.cyl, mat(0x8f3d32), 0.62, 0.08, 0.62, 0, y + 0.02, 0); group.add(band);
  } else if (hat === 'hat') {
    const brim = part(GEO.cyl, mat(hc), 0.86, 0.06, 0.86, 0, y - 0.02, 0); group.add(brim);
    const crown = part(GEO.cyl, mat(hc), 0.58, 0.32, 0.58, 0, y + 0.14, 0); group.add(crown);
  } else if (hat === 'hood') {
    const hood = part(GEO.sphere, mat(hc), 0.72, 0.7, 0.72, 0, y - 0.08, -0.04); group.add(hood);
    const hoodBack = part(GEO.cone, mat(hc), 0.5, 0.8, 0.4, 0, y - 0.25, -0.28); hoodBack.rotation.x = -0.3; group.add(hoodBack);
  }
}

// Stylised, segmented pirate with animatable limbs. Forward is +Z.
export function makeHumanoid(def = {}) {
  const c = def.colors || {};
  const skin = c.skin ?? 0xc7926c, coat = c.coat ?? 0x36546b, shirt = c.shirt ?? 0xe8dfcf, pants = c.pants ?? 0x2e2a2d;
  const group = new THREE.Group();
  const rig = new THREE.Group(); group.add(rig);
  const hipY = 0.9;

  // Legs (pivot at hips)
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * 0.2, hipY, 0);
    const thigh = part(GEO.box, mat(pants), 0.27, 0.86, 0.3, 0, -0.43, 0); leg.add(thigh);
    const boot = part(GEO.box, mat(0x2a211c), 0.29, 0.22, 0.4, 0, -0.82, 0.05); leg.add(boot);
    const cuff = part(GEO.box, mat(shadeHex(pants, 0.75)), 0.3, 0.08, 0.32, 0, -0.66, 0); leg.add(cuff);
    rig.add(leg); legs.push(leg);
  }

  // Torso
  const torso = new THREE.Group(); torso.position.set(0, 1.26, 0); rig.add(torso);
  torso.add(part(GEO.box, mat(coat, { roughness: 0.86 }), 0.76, 0.78, 0.42, 0, 0.04, 0));
  torso.add(part(GEO.box, mat(shirt), 0.32, 0.62, 0.43, 0, 0.09, 0.012));
  // coat lapels & belt
  for (const s of [-1, 1]) torso.add(part(GEO.box, mat(shadeHex(coat, 0.72)), 0.14, 0.56, 0.45, s * 0.2, 0.12, 0.01));
  torso.add(part(GEO.box, mat(0x2a1e19), 0.78, 0.12, 0.46, 0, -0.28, 0));
  torso.add(part(GEO.box, mat(0xe0b64e, { metalness: 0.55, roughness: 0.4 }), 0.16, 0.16, 0.06, 0, -0.28, 0.24));
  if (c.epaulettes || def.boss) {
    for (const s of [-1, 1]) {
      torso.add(part(GEO.box, mat(0xe0b64e, { metalness: 0.6, roughness: 0.35 }), 0.34, 0.1, 0.42, s * 0.4, 0.43, 0));
      const fringe = part(GEO.cyl, mat(0xe0b64e, { metalness: 0.6, roughness: 0.35 }), 0.14, 0.36, 0.36, s * 0.46, 0.36, 0);
      torso.add(fringe);
    }
  }
  // coat tails
  const tails = part(GEO.box, mat(shadeHex(coat, 0.8)), 0.66, 0.52, 0.14, 0, -0.54, -0.17); tails.rotation.x = -0.12; torso.add(tails);
  if (c.apron) torso.add(part(GEO.box, mat(0xd4c5a6), 0.62, 0.6, 0.05, 0, -0.12, 0.23));
  if (c.skull) {
    const skull = part(GEO.sphere, mat(0xe8e3d5), 0.34, 0.36, 0.3, 0, 0.27, 0.24); torso.add(skull);
  }

  // Arms (pivot at shoulders); right arm is index 1
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(side * 0.48, 1.55, 0);
    arm.add(part(GEO.box, mat(coat, { roughness: 0.86 }), 0.24, 0.68, 0.28, 0, -0.3, 0));
    arm.add(part(GEO.box, mat(c.shirt ?? 0xe8dfcf), 0.2, 0.12, 0.26, 0, -0.62, 0));
    arm.add(part(GEO.sphere, mat(skin), 0.24, 0.24, 0.24, 0, -0.72, 0));
    rig.add(arm); arms.push(arm);
  }

  // Head
  const head = new THREE.Group(); head.position.set(0, 1.88, 0); rig.add(head);
  head.add(part(GEO.sphere, mat(skin), 0.48, 0.52, 0.46, 0, 0, 0));
  for (const s of [-1, 1]) {
    head.add(part(GEO.box, mat(0x1a1513), 0.075, 0.085, 0.06, s * 0.095, 0.035, 0.217));
    const brow = part(GEO.box, mat(c.hair ?? 0x3a2a20), 0.13, 0.035, 0.05, s * 0.095, 0.105, 0.22); brow.rotation.z = s * -0.12; head.add(brow);
  }
  head.add(part(GEO.box, mat(shadeHex(skin, 0.86)), 0.085, 0.14, 0.12, 0, -0.03, 0.23));
  if (c.beard) {
    const beard = part(GEO.cone, mat(c.beard), 0.42, 0.46, 0.34, 0, -0.26, 0.13); beard.rotation.x = 0.12; head.add(beard);
    head.add(part(GEO.box, mat(c.beard), 0.36, 0.12, 0.15, 0, -0.09, 0.21));
  } else if (c.hair) {
    const hair = part(GEO.sphere, mat(c.hair), 0.52, 0.46, 0.5, 0, 0.09, -0.04); head.add(hair);
  }
  addHat(rig, c, 2.08);

  // Sword held in right hand (extends along arm local -Y)
  let sword = null;
  if (def.weapon) {
    sword = new THREE.Group(); sword.position.set(0, -0.74, 0.03);
    const bladeMat = def.weapon === 'rusty' ? mat(0x8d7a68, { metalness: 0.55, roughness: 0.55 }) : def.weapon === 'flame' ? mat(0xffa23d, { emissive: 0xff5a1e, emissiveIntensity: 1.4, metalness: 0.3 }) : def.weapon === 'gold' ? mat(0xf0c558, { metalness: 0.75, roughness: 0.3 }) : mat(0xcdd7de, { metalness: 0.75, roughness: 0.3 });
    const blade = part(GEO.box, bladeMat, 0.11, 1.1, 0.045, 0, -0.62, 0); sword.add(blade);
    const tip = part(GEO.cone, bladeMat, 0.11, 0.24, 0.045, 0, -1.28, 0); tip.rotation.x = Math.PI; sword.add(tip);
    sword.add(part(GEO.box, mat(0xb68a3e, { metalness: 0.6, roughness: 0.4 }), 0.36, 0.07, 0.12, 0, -0.04, 0));
    sword.add(part(GEO.cyl, mat(0x3f2a1e), 0.09, 0.3, 0.09, 0, 0.12, 0));
    arms[1].add(sword);
  }
  // Optional shield / offhand item
  if (def.offhand === 'lantern') {
    const lan = new THREE.Group(); lan.position.set(0, -0.78, 0.1);
    lan.add(part(GEO.box, mat(0xffd27a, { emissive: 0xffa63d, emissiveIntensity: 2.2 }), 0.18, 0.24, 0.18, 0, 0, 0));
    lan.add(part(GEO.box, mat(0x2f2a26), 0.22, 0.05, 0.22, 0, 0.14, 0));
    arms[0].add(lan);
  }
  group.userData.parts = { rig, torso, head, armL: arms[0], armR: arms[1], legL: legs[0], legR: legs[1], sword };
  group.userData.baseY = 0;
  return group;
}

export function shadeHex(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return c.getHex(); }

// Drive walking / idle / attack animations on a humanoid group.
export function animateHumanoid(group, dt, speed = 0, attackT = 0, t = 0) {
  const p = group.userData.parts; if (!p) return;
  const sway = Math.min(1, speed / 5.5);
  const step = t * (5.2 + speed * 1.15);
  const s = Math.sin(step) * 0.72 * sway, c = Math.cos(step) * 0.5 * sway;
  p.legL.rotation.x = s; p.legR.rotation.x = -s;
  p.armL.rotation.x = -s * 0.75 + Math.sin(t * 1.4) * 0.04;
  p.armR.rotation.x = s * 0.75 - 0.12;
  p.rig.position.y = Math.abs(Math.sin(step)) * 0.055 * sway + Math.sin(t * 1.7) * 0.012;
  p.torso.rotation.z = c * 0.035;
  p.torso.rotation.y = Math.sin(step) * 0.06 * sway;
  if (attackT > 0) {
    // attackT counts down from 0.45 → 0; fast windup, heavy downswing
    const phase = 1 - Math.max(0, Math.min(1, attackT / 0.45));
    const swing = phase < 0.28 ? -2.35 * (phase / 0.28) : -2.35 + 3.0 * ((phase - 0.28) / 0.72);
    p.armR.rotation.x = swing;
    p.armR.rotation.z = -0.35 * Math.sin(phase * Math.PI);
    p.torso.rotation.y = -0.35 * Math.sin(phase * Math.PI);
  } else { p.armR.rotation.z = 0; }
}
