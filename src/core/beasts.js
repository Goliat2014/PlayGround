import * as THREE from 'three';
import { mat, GEO, part } from './models.js';

function glow(c, k = 1) { return mat(c, { emissive: c, emissiveIntensity: 1.6 * k, roughness: 0.4 }); }
function eye(g, z, y, x, color = 0x18120f) { g.add(part(GEO.sphere, mat(color, { roughness: 0.25 }), 0.085, 0.095, 0.06, x, y, z)); }

function makeQuad(c, kind = 'quad') {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const fur = mat(c.body), belly = mat(c.belly ?? c.body), accent = mat(c.accent ?? c.body);
  const longNeck = kind === 'giraffe' || kind === 'camel' || kind === 'stag';
  const big = kind === 'boar' ? 0.88 : kind === 'lion' ? 0.86 : 1;
  // torso
  body.add(part(GEO.sphere, fur, 0.92, 0.86 * big, 1.55, 0, 1.02, 0));
  body.add(part(GEO.sphere, belly, 0.7, 0.58, 1.15, 0, 0.82, 0.05));
  // chest/shoulder
  body.add(part(GEO.sphere, fur, 0.82, 0.84, 0.82, 0, 1.08, 0.52));
  // neck
  const neckH = longNeck ? 0.95 : 0.42, neckY = longNeck ? 1.62 : 1.36;
  const neck = part(GEO.box, fur, 0.46, neckH, 0.5, 0, neckY, 0.86); neck.rotation.x = longNeck ? 0.24 : 0.5; body.add(neck);
  // head
  const head = new THREE.Group(); head.position.set(0, longNeck ? 2.05 : 1.55, 1.16); body.add(head);
  head.add(part(GEO.sphere, fur, 0.62, 0.58, 0.7, 0, 0, 0));
  head.add(part(GEO.box, belly, 0.36, 0.28, 0.42, 0, -0.1, 0.36));
  head.add(part(GEO.sphere, accent, 0.18, 0.14, 0.14, 0, -0.04, 0.58));
  eye(head, 0.27, 0.08, 0.17); eye(head, 0.27, 0.08, -0.17);
  // ears / horns / mane
  if (kind === 'wolf' || kind === 'hound' || kind === 'lion' || kind === 'panther') {
    for (const s of [-1, 1]) { const ear = part(GEO.cone, kind === 'lion' ? fur : accent, 0.22, 0.32, 0.16, s * 0.23, 0.33, -0.04); ear.rotation.z = s * -0.25; head.add(ear); }
  }
  if (kind === 'lion') {
    body.add(part(GEO.torus, accent, 0.9, 0.9, 0.9, 0, 1.55, 1.05)); // mane ring
    const mane = part(GEO.sphere, accent, 0.92, 0.92, 0.55, 0, 1.55, 1.0); body.add(mane);
  }
  if (kind === 'boar' || kind === 'rat') {
    for (const s of [-1, 1]) { const tusk = part(GEO.cone, mat(0xf2e8d0), 0.11, 0.4, 0.11, s * 0.19, -0.08, 0.55); tusk.rotation.x = 0.9; tusk.rotation.z = s * 0.25; head.add(tusk); }
  }
  if (kind === 'boar' || kind === 'rat') body.add(part(GEO.sphere, accent, 0.3, 0.22, 1.0, 0, 1.5, 0.25));
  if (kind === 'giraffe') { for (const s of [-1, 1]) { const horn = part(GEO.cyl, accent, 0.06, 0.3, 0.06, s * 0.16, 0.4, -0.05); head.add(horn); } }
  if (kind === 'camel' || kind === 'giraffe') body.add(part(GEO.sphere, fur, 0.66, 0.55, 0.72, 0, 1.52, 0.08));
  if (kind === 'zebra') { for (let i = -2; i <= 2; i++) body.add(part(GEO.box, accent, 0.93, 0.1, 0.16, 0, 1.0 + (i % 2) * 0.1, i * 0.22)); }
  if (kind === 'stag') {
    for (const s of [-1, 1]) {
      const beam = part(GEO.cyl, mat(0xe9dfc8), 0.07, 0.85, 0.07, s * 0.24, 0.62, -0.05); beam.rotation.z = s * -0.5; beam.rotation.x = -0.2; head.add(beam);
      const tine = part(GEO.cyl, mat(0xe9dfc8), 0.055, 0.45, 0.055, s * 0.48, 0.85, 0.0); tine.rotation.z = s * 0.5; head.add(tine);
      const tine2 = part(GEO.cyl, mat(0xe9dfc8), 0.05, 0.36, 0.05, s * 0.36, 0.95, 0.05); tine2.rotation.z = s * -0.2; head.add(tine2);
    }
    const mark = part(GEO.octa, glow(0xfff2b8, 0.8), 0.18, 0.28, 0.12, 0, 0.2, 0.3); head.add(mark);
  }
  // legs
  const legs = [];
  const lxs = [-0.32, 0.32, -0.32, 0.32], lzs = [0.5, 0.5, -0.52, -0.52];
  for (let i = 0; i < 4; i++) {
    const leg = new THREE.Group(); leg.position.set(lxs[i], 0.86, lzs[i]);
    leg.add(part(GEO.box, fur, 0.25, 0.72, 0.3, 0, -0.35, 0));
    leg.add(part(GEO.box, accent, 0.27, 0.2, 0.37, 0, -0.76, 0.04));
    body.add(leg); legs.push(leg);
  }
  // tail
  const tail = new THREE.Group(); tail.position.set(0, 1.12, -0.76); body.add(tail);
  if (kind === 'lion') { const t = part(GEO.cyl, accent, 0.09, 0.95, 0.09, 0, -0.35, -0.18); t.rotation.x = 0.55; tail.add(t); tail.add(part(GEO.sphere, accent, 0.28, 0.28, 0.28, 0, -0.75, -0.52)); }
  else if (kind === 'boar' || kind === 'rat') { tail.add(part(GEO.cyl, accent, 0.07, 0.5, 0.07, 0, 0.05, -0.25)); }
  else { const t = part(GEO.sphere, fur, 0.3, 0.3, 0.95, 0, 0.05, -0.42); t.rotation.x = 0.55; tail.add(t); if (kind === 'wolf' || kind === 'hound') tail.add(part(GEO.sphere, accent, 0.32, 0.32, 0.45, 0, 0.2, -0.75)); }
  g.userData.parts = { body, head, legs, tail, kind };
  return g;
}

function makeBird(c) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const f = mat(c.body), a = mat(c.accent);
  body.add(part(GEO.sphere, f, 0.58, 0.52, 0.86, 0, 0.9, 0));
  const head = part(GEO.sphere, f, 0.36, 0.36, 0.36, 0, 1.22, 0.42); body.add(head);
  body.add(part(GEO.box, mat(0xe8e2d4), 0.3, 0.14, 0.34, 0, 0.62, 0.05));
  const beak = part(GEO.cone, a, 0.15, 0.32, 0.15, 0, 1.18, 0.68); beak.rotation.x = Math.PI / 2; body.add(beak);
  eye(body, 0.56, 1.28, 0.13, 0x111111); eye(body, 0.56, 1.28, -0.13, 0x111111);
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.26, 0.98, 0.05);
    const wing = part(GEO.box, s < 0 ? f : a, 0.1, 0.62, 0.72, s * 0.36, 0.16, -0.06); wing.rotation.z = s * 0.35; w.add(wing);
    body.add(w); wings.push(w);
  }
  const tail = part(GEO.box, a, 0.36, 0.08, 0.55, 0, 0.92, -0.62); tail.rotation.x = -0.25; tail.rotation.z = 0.2; body.add(tail);
  for (const s of [-1, 1]) { const leg = part(GEO.cyl, a, 0.055, 0.3, 0.055, s * 0.14, 0.42, 0.02); body.add(leg); }
  g.userData.parts = { body, wings, tail, kind: 'bird' };
  return g;
}

function makeBat(c) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const f = mat(c.body), a = mat(c.accent);
  body.add(part(GEO.sphere, f, 0.46, 0.52, 0.5, 0, 1.15, 0));
  body.add(part(GEO.sphere, f, 0.38, 0.36, 0.4, 0, 1.46, 0.08));
  for (const s of [-1, 1]) { const ear = part(GEO.cone, f, 0.16, 0.3, 0.12, s * 0.15, 1.65, 0.05); body.add(ear); eye(body, 0.28, 1.48, s * 0.1, 0xffb347); }
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.2, 1.25, 0);
    const m1 = part(GEO.box, f, 0.85, 0.06, 0.62, s * 0.45, 0.06, -0.02); m1.rotation.z = s * 0.35; w.add(m1);
    const m2 = part(GEO.box, a, 0.75, 0.05, 0.45, s * 0.86, -0.16, -0.12); m2.rotation.z = s * 0.05; w.add(m2);
    body.add(w); wings.push(w);
  }
  g.userData.parts = { body, wings, kind: 'bat' };
  return g;
}

function makeCrab(c, scorpion = false) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const b = mat(c.body), bl = mat(c.belly ?? c.body), ac = mat(c.accent);
  if (!scorpion) {
    body.add(part(GEO.sphere, b, 1.05, 0.52, 0.86, 0, 0.72, 0));
    body.add(part(GEO.sphere, bl, 0.8, 0.36, 0.62, 0, 0.58, 0.04));
    const claws = [];
    for (const s of [-1, 1]) {
      const cg = new THREE.Group(); cg.position.set(s * 0.48, 0.8, 0.38);
      cg.add(part(GEO.box, b, 0.26, 0.26, 0.45, s * 0.12, 0.05, 0.2));
      const upper = part(GEO.sphere, ac, 0.42, 0.26, 0.56, s * 0.27, 0.1, 0.62); cg.add(upper);
      const lower = part(GEO.box, ac, 0.3, 0.1, 0.38, s * 0.2, 0.02, 0.91); lower.rotation.y = s * -0.3; cg.add(lower);
      body.add(cg); claws.push(cg);
      for (const z of [-0.28, -0.05, 0.18]) {
        const leg = new THREE.Group(); leg.position.set(s * 0.45, 0.68, z);
        const seg = part(GEO.box, b, 0.68, 0.13, 0.13, s * 0.32, -0.1, 0); seg.rotation.z = s * -0.5; leg.add(seg);
        body.add(leg);
      }
      const stalk = part(GEO.cyl, b, 0.055, 0.3, 0.055, s * 0.2, 1.02, 0.34); body.add(stalk);
      body.add(part(GEO.sphere, mat(0x161210), 0.12, 0.12, 0.12, s * 0.2, 1.2, 0.34));
    }
    g.userData.parts = { body, claws, kind: 'crab' };
  } else {
    body.add(part(GEO.sphere, b, 0.86, 0.5, 1.45, 0, 0.72, 0));
    for (let i = 0; i < 4; i++) body.add(part(GEO.sphere, bl, 0.7 - i * 0.08, 0.38, 0.36, 0, 0.74, -0.35 - i * 0.26));
    const claws = [];
    for (const s of [-1, 1]) {
      const cg = new THREE.Group(); cg.position.set(s * 0.44, 0.72, 0.64);
      cg.add(part(GEO.sphere, ac, 0.42, 0.26, 0.74, s * 0.14, 0.02, 0.3));
      const pinch = part(GEO.cone, b, 0.16, 0.46, 0.16, s * 0.14, 0.04, 0.73); pinch.rotation.x = Math.PI / 2; cg.add(pinch);
      body.add(cg); claws.push(cg);
      for (const z of [0.35, 0.05, -0.25, -0.55]) { const leg = part(GEO.box, b, 0.75, 0.1, 0.1, s * 0.58, 0.56, z); leg.rotation.z = s * -0.35; body.add(leg); }
    }
    const tailSegs = [];
    let prev = new THREE.Group(); prev.position.set(0, 0.86, -0.78); body.add(prev);
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Group(); seg.position.set(0, i === 0 ? 0 : 0.36, i === 0 ? 0 : -0.12);
      seg.rotation.x = i === 0 ? -0.65 : 0.22;
      seg.add(part(GEO.sphere, i % 2 ? bl : b, 0.38 - i * 0.025, 0.42, 0.44));
      prev.add(seg); tailSegs.push(seg); prev = seg;
    }
    const sting = part(GEO.cone, mat(0x2a1b12), 0.16, 0.55, 0.16, 0, 0.22, 0.25); sting.rotation.x = 1.9; prev.add(sting);
    for (const s of [-1, 1]) { eye(body, 0.6, 0.82, s * 0.12, 0x1a130d); }
    g.userData.parts = { body, claws, tailSegs, kind: 'scorpion' };
  }
  return g;
}

function makeTurtle(c) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  body.add(part(GEO.sphere, mat(c.body), 1.25, 0.64, 1.55, 0, 0.68, 0));
  body.add(part(GEO.sphere, mat(c.belly ?? c.body), 1.05, 0.36, 1.32, 0, 0.46, 0.02));
  body.add(part(GEO.sphere, mat(c.accent), 0.38, 0.34, 0.42, 0, 0.78, 0.95));
  for (const s of [-1, 1]) {
    eye(body, 1.14, 0.86, s * 0.12);
    const flip = part(GEO.sphere, mat(c.belly ?? c.body), 0.72, 0.16, 0.46, s * 0.72, 0.52, 0.52); flip.rotation.y = s * 0.55; body.add(flip);
    const back = part(GEO.sphere, mat(c.belly ?? c.body), 0.52, 0.14, 0.38, s * 0.6, 0.5, -0.62); back.rotation.y = s * -0.5; body.add(back);
  }
  g.userData.parts = { body, kind: 'turtle' };
  return g;
}

function makeSpirit(c) {
  const g = new THREE.Group(); const body = new THREE.Group(); body.position.y = 0.55; g.add(body);
  const b = mat(c.body, { roughness: 0.6, flatShading: false }), ac = glow(c.accent ?? c.body, 1.2);
  body.add(part(GEO.cyl, b, 1.2, 1.7, 1.0, 0, 0.85, 0)); // robe (tapered via cone instead)
  const robe = part(GEO.cone, b, 1.15, 2.0, 0.95, 0, 0.95, 0); body.add(robe);
  body.add(part(GEO.sphere, b, 0.82, 0.82, 0.78, 0, 2.05, 0));
  const hood = part(GEO.cone, b, 1.05, 1.1, 1.0, 0, 2.45, -0.05); body.add(hood);
  body.add(part(GEO.box, mat(0x0d1016), 0.56, 0.46, 0.18, 0, 2.06, 0.35));
  for (const s of [-1, 1]) body.add(part(GEO.sphere, glow(c.glow ?? c.accent ?? 0x9fe8ff, 2.2), 0.16, 0.1, 0.08, s * 0.16, 2.1, 0.45));
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.5, 1.85, 0.05);
    const a = part(GEO.box, b, 0.24, 0.92, 0.28, s * 0.12, -0.36, 0.22); a.rotation.x = -0.45; arm.add(a);
    arm.add(part(GEO.sphere, glow(c.glow ?? c.accent ?? 0x9fe8ff, 1.6), 0.26, 0.26, 0.26, s * 0.14, -0.8, 0.52));
    body.add(arm); arms.push(arm);
  }
  // tattered hem
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const hem = part(GEO.cone, b, 0.32, 0.65, 0.32, Math.sin(a) * 0.44, 0.12, Math.cos(a) * 0.4); hem.rotation.x = Math.PI; body.add(hem); }
  g.userData.parts = { body, arms, kind: 'spirit' };
  return g;
}

function makeGolem(c) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const b = mat(c.body, { roughness: 0.9 }), ac = mat(c.accent ?? c.body), gl = glow(c.glow ?? 0xff8a3d, 1.8);
  body.add(part(GEO.dodeca, b, 1.65, 1.5, 1.15, 0, 1.95, 0));
  body.add(part(GEO.box, ac, 1.2, 0.18, 1.0, 0, 1.55, 0.1));
  for (let i = 0; i < 3; i++) body.add(part(GEO.box, gl, 0.14, 0.5 + (i % 2) * 0.25, 0.08, -0.38 + i * 0.38, 2.18 + (i % 2) * 0.15, 0.56));
  const head = new THREE.Group(); head.position.set(0, 2.95, 0.08); body.add(head);
  head.add(part(GEO.dodeca, b, 0.82, 0.72, 0.8, 0, 0, 0));
  for (const s of [-1, 1]) { head.add(part(GEO.box, gl, 0.2, 0.1, 0.08, s * 0.2, 0.04, 0.38)); }
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 1.02, 2.38, 0.02);
    arm.add(part(GEO.dodeca, b, 0.85, 0.9, 0.85, 0, 0.1, 0));
    arm.add(part(GEO.box, b, 0.55, 1.35, 0.6, s * 0.06, -0.82, 0.08));
    arm.add(part(GEO.dodeca, ac, 0.78, 0.75, 0.72, s * 0.1, -1.6, 0.12));
    arm.add(part(GEO.box, gl, 0.26, 0.1, 0.1, s * 0.1, -1.41, 0.45));
    body.add(arm); arms.push(arm);
  }
  const legs = [];
  for (const s of [-1, 1]) { const leg = new THREE.Group(); leg.position.set(s * 0.48, 1.25, 0); leg.add(part(GEO.box, b, 0.62, 1.2, 0.7, 0, -0.58, 0)); leg.add(part(GEO.box, ac, 0.78, 0.34, 0.95, 0, -1.14, 0.1)); body.add(leg); legs.push(leg); }
  g.userData.parts = { body, arms, legs, head, kind: 'golem' };
  return g;
}

function makeTree(c) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const b = mat(c.body), ac = mat(c.accent ?? 0x3f7c3a), gl = glow(c.glow ?? 0xd9f27a, 1.8);
  body.add(part(GEO.cyl, b, 0.95, 2.7, 0.9, 0, 1.35, 0));
  body.add(part(GEO.cyl, b, 0.62, 1.3, 0.6, 0.1, 2.95, 0));
  body.add(part(GEO.sphere, ac, 1.5, 1.35, 1.45, 0.05, 3.65, 0));
  body.add(part(GEO.sphere, ac, 0.95, 0.85, 0.9, 0.65, 4.15, 0.15));
  body.add(part(GEO.sphere, ac, 0.85, 0.75, 0.85, -0.6, 4.0, -0.1));
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.5, 2.25, 0);
    arm.add(part(GEO.cyl, b, 0.28, 1.7, 0.28, s * 0.68, 0.32, 0.18)); arm.children[0].rotation.z = s * -1.1; arm.children[0].rotation.x = -0.2;
    arm.add(part(GEO.sphere, ac, 0.56, 0.5, 0.56, s * 1.35, 0.72, 0.45));
    body.add(arm); arms.push(arm);
  }
  for (const s of [-1, 1]) body.add(part(GEO.box, gl, 0.15, 0.12, 0.08, s * 0.17, 2.52, 0.43));
  for (let i = 0; i < 3; i++) body.add(part(GEO.cone, b, 0.28, 0.6, 0.28, (i - 1) * 0.34, 0.28, 0.05));
  g.userData.parts = { body, arms, kind: 'tree' };
  return g;
}

function makeKraken(c) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const b = mat(c.body, { roughness: 0.55 }), ac = mat(c.accent ?? c.body), gl = glow(c.glow ?? 0x7bf5e6, 2.0);
  const mantle = part(GEO.sphere, b, 2.5, 2.7, 2.7, 0, 2.7, -0.3); body.add(mantle);
  const fin = part(GEO.cone, ac, 1.5, 2.0, 1.1, 0, 4.35, -0.7); fin.rotation.x = -0.3; body.add(fin);
  const head = part(GEO.sphere, ac, 1.85, 1.15, 1.4, 0, 1.85, 1.05); body.add(head);
  for (const s of [-1, 1]) {
    body.add(part(GEO.sphere, gl, 0.42, 0.3, 0.2, s * 0.5, 2.1, 1.68));
    body.add(part(GEO.sphere, mat(0x0a0a12), 0.16, 0.3, 0.12, s * 0.5, 2.1, 1.8));
  }
  for (let i = 0; i < 3; i++) body.add(part(GEO.box, gl, 0.75 - i * 0.16, 0.13, 0.14, 0, 2.72 + i * 0.02, 1.64));
  const tentacles = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.4;
    const root = new THREE.Group(); root.position.set(Math.sin(ang) * 1.25, 1.5, Math.cos(ang) * 1.15); root.rotation.y = ang;
    let prev = root;
    for (let k = 0; k < 4; k++) {
      const seg = new THREE.Group(); seg.position.set(0, k === 0 ? 0 : 0, k === 0 ? 0 : 1.25);
      seg.rotation.x = k === 0 ? 1.05 : -0.38;
      const mesh = part(GEO.cyl, k % 2 ? ac : b, 0.62 - k * 0.12, 1.35, 0.62 - k * 0.12, 0, 0, 0.62); mesh.rotation.x = Math.PI / 2; seg.add(mesh);
      if (k === 3) { seg.add(part(GEO.sphere, gl, 0.34, 0.2, 0.34, 0, -0.12, 0.46)); }
      prev.add(seg); prev = seg; root.userData.segs = root.userData.segs || []; root.userData.segs.push(seg);
    }
    body.add(root); tentacles.push(root);
  }
  g.userData.parts = { body, tentacles, kind: 'kraken' };
  return g;
}

export function makeCreature(modelKind, colors = {}, opts = {}) {
  let g;
  switch (modelKind) {
    case 'bird': g = makeBird(colors); break;
    case 'bat': g = makeBat(colors); break;
    case 'crab': g = makeCrab(colors, false); break;
    case 'scorpion': g = makeCrab(colors, true); break;
    case 'turtle': g = makeTurtle(colors); break;
    case 'spirit': g = makeSpirit(colors); break;
    case 'golem': g = makeGolem(colors); break;
    case 'tree': g = makeTree(colors); break;
    case 'kraken': g = makeKraken(colors); break;
    default: g = makeQuad(colors, modelKind);
  }
  return g;
}

export function animateCreature(group, dt, moveSpeed = 0, t = 0, attacking = 0) {
  const p = group.userData.parts; if (!p) return;
  const moving = Math.min(1, moveSpeed / 2.5);
  if (p.legs) {
    const k = t * (4 + moveSpeed * 2.1);
    p.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(k + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.62 * moving; });
    p.body.position.y = Math.abs(Math.sin(k)) * 0.045 * moving + Math.sin(t * 1.7) * 0.015;
    if (p.tail) p.tail.rotation.y = Math.sin(t * 2.3) * 0.28;
    if (p.head) p.head.rotation.x = Math.sin(t * 1.3) * 0.04 - attacking * 0.3;
  }
  if (p.kind === 'bird' || p.kind === 'bat') {
    const flap = Math.sin(t * (group.userData.parts.kind === 'bird' && !group.userData.flying ? 3 : 11)) * 0.6;
    p.wings.forEach((w, i) => { w.rotation.z = (i === 0 ? -1 : 1) * (0.25 + flap * 0.55); });
    if (p.body) p.body.position.y = Math.sin(t * 2.2) * 0.06;
  }
  if (p.claws) {
    p.claws.forEach((c, i) => { c.rotation.x = Math.sin(t * 4 + i * 2) * 0.18 * moving - attacking * 0.6; c.rotation.z = Math.sin(t * 1.8 + i) * 0.1; });
    if (p.tailSegs) p.tailSegs.forEach((s, i) => { s.rotation.z = Math.sin(t * 2 + i * 0.5) * 0.12; if (i === 0) s.rotation.x = -0.65 + attacking * 0.6; });
    if (p.body) p.body.position.y = Math.sin(t * 3) * 0.03;
  }
  if (p.arms && p.kind !== 'kraken') {
    const raise = Math.sin(t * 1.6) * 0.08 + attacking * 1.6;
    p.arms.forEach((a, i) => { a.rotation.x = -raise - (i === 0 ? 0.2 : 0.35); a.rotation.z = (i === 0 ? -1 : 1) * (0.08 + Math.sin(t * 1.2 + i) * 0.04); });
    if (p.head) p.head.position.y = 2.95 + Math.sin(t * 1.5) * 0.04;
  }
  if (p.kind === 'spirit') {
    p.body.position.y = 0.55 + Math.sin(t * 1.8) * 0.14;
    p.arms.forEach((a, i) => { a.rotation.x = Math.sin(t * 1.5 + i * 2) * 0.15 - attacking * 1.7; a.rotation.z = (i === 0 ? 1 : -1) * (0.08 + Math.sin(t * 1.2) * 0.05); });
  }
  if (p.kind === 'kraken') {
    p.body.position.y = Math.sin(t * 1.1) * 0.16 + attacking * 0.3;
    p.body.rotation.z = Math.sin(t * 0.7) * 0.04;
    p.tentacles.forEach((root, i) => {
      const segs = root.userData.segs;
      segs.forEach((s, k) => {
        const base = k === 0 ? 1.05 : -0.38;
        s.rotation.x = base + Math.sin(t * 1.8 + i * 0.9 + k * 0.8) * 0.22 + (k === 3 ? Math.sin(t * 2.2 + i) * 0.2 : 0) + attacking * (k === 0 ? 0.35 : -0.12);
        s.rotation.y = Math.sin(t * 1.1 + i + k * 0.4) * 0.16;
      });
    });
  }
}
