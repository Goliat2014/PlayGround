import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './geo.js';

const _c = new THREE.Color();
function paint(geo, color) {
  const n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  _c.set(color);
  for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}
function G(geoIn, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const geo = geoIn.index ? geoIn.toNonIndexed() : geoIn;
  if (geo !== geoIn) geoIn.dispose();
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  geo.applyMatrix4(m); paint(geo, color); return geo;
}
const merge = list => { const g = mergeGeometries(list, false); list.forEach(x => x.dispose()); return g; };
const cyl = (rt, rb, h, seg = 6) => new THREE.CylinderGeometry(rt, rb, h, seg);
const cone = (r, h, seg = 7) => new THREE.ConeGeometry(r, h, seg);
const blob = (r, detail = 0) => new THREE.IcosahedronGeometry(r, detail);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const sph = (r, w = 7, h = 5) => new THREE.SphereGeometry(r, w, h);

export function shade(hex, f) { return new THREE.Color(hex).multiplyScalar(f).getHex(); }

// ── Trees (origin at trunk base, y up) ──────────────────────────────────────
export function treeGeometry(kind, pal, seed = 1) {
  const leaves = pal.foliage, trunk = pal.trunk, parts = [];
  const r = rng(seed);
  if (kind === 'pine' || kind === 'snowpine') {
    const t = pal.biome === 'arctic' ? 0x5a4b40 : trunk;
    const lv = pal.foliage;
    parts.push(G(cyl(0.22, 0.44, 5.2, 6), t, 0, 2.6, 0));
    parts.push(G(cone(2.1, 3.0, 7), lv[0], 0, 4.5, 0));
    parts.push(G(cone(1.7, 2.7, 7), lv[1] ?? lv[0], 0.1, 5.9, 0.1));
    parts.push(G(cone(1.15, 2.4, 7), lv[2] ?? lv[0], -0.05, 7.3, 0));
    if (kind === 'snowpine') { parts.push(G(cone(1.35, 1.2, 6), 0xf3f7fa, 0, 5.55, 0)); parts.push(G(cone(0.9, 1.0, 6), 0xf3f7fa, 0, 7.15, 0)); parts.push(G(cone(0.55, 0.9, 6), 0xffffff, 0, 8.3, 0)); }
  } else if (kind === 'palm') {
    const t = shade(trunk, 1.15);
    for (let i = 0; i < 5; i++) {
      const bend = i * 0.14;
      parts.push(G(cyl(0.2 - i * 0.015, 0.27 - i * 0.015, 1.45, 6), i % 2 ? t : shade(t, 0.88), bend * bend * 1.2, 0.7 + i * 1.35, 0, 0, 0, -bend * 0.45));
    }
    const topX = 0.14 * 0.45 * 25 * 0.44; // matches bend summation approx 1.4
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const len = 2.9 + (i % 2) * 0.5;
      const frond = G(box(0.7, 0.12, len), leaves[i % leaves.length], topX + Math.sin(a) * len * 0.42, 6.45 - (i % 2) * 0.32, Math.cos(a) * len * 0.42, 0.42, a, 0, 1, 1, 1);
      parts.push(frond);
      parts.push(G(box(0.8, 0.1, 0.9), shade(leaves[(i + 1) % leaves.length], 0.9), topX + Math.sin(a) * len * 0.28, 6.55, Math.cos(a) * len * 0.28, 0.3, a, 0));
    }
    for (let i = 0; i < 3; i++) { const a = i * 2.1; parts.push(G(sph(0.24), 0x6b4a2b, topX + Math.sin(a) * 0.28, 6.15, Math.cos(a) * 0.28)); }
  } else if (kind === 'acacia') {
    parts.push(G(cyl(0.26, 0.5, 3.9, 6), trunk, 0, 1.95, 0, 0, 0, 0.08));
    parts.push(G(cyl(0.16, 0.26, 2.6, 5), trunk, 0.9, 4.3, 0.2, 0.1, 0, -0.62));
    parts.push(G(cyl(0.15, 0.24, 2.4, 5), trunk, -0.8, 4.2, -0.1, 0, 0, 0.65));
    parts.push(G(blob(2.35), leaves[0], 0, 5.5, 0, 0, 0, 0, 1.45, 0.42, 1.2));
    parts.push(G(blob(1.75), leaves[1] ?? leaves[0], 1.5, 5.35, 0.4, 0, 0.5, 0, 1.3, 0.42, 1.05));
    parts.push(G(blob(1.6), leaves[2] ?? leaves[0], -1.45, 5.3, -0.3, 0, 0.8, 0, 1.25, 0.4, 1.0));
  } else if (kind === 'dead') {
    const t = pal.biome === 'volcanic' ? 0x2e2522 : shade(trunk, 0.95);
    parts.push(G(cyl(0.22, 0.52, 4.4, 6), t, 0, 2.2, 0, 0, 0, 0.06));
    parts.push(G(cyl(0.1, 0.2, 2.4, 5), t, 0.85, 3.75, 0.1, 0.25, 0, -0.92));
    parts.push(G(cyl(0.09, 0.18, 2.1, 5), t, -0.75, 3.4, -0.2, 0, 0, 0.95));
    parts.push(G(cyl(0.06, 0.13, 1.6, 5), t, -0.15, 4.5, 0.7, -0.75, 0, 0.25));
    parts.push(G(cyl(0.05, 0.1, 1.2, 5), t, 1.35, 4.75, 0.3, 0.1, 0, -0.5));
  } else if (kind === 'cactus') {
    const c = 0x4f7a3d, c2 = 0x63924a;
    parts.push(G(cyl(0.48, 0.55, 3.6, 8), c, 0, 1.8, 0)); parts.push(G(sph(0.48), c2, 0, 3.6, 0));
    parts.push(G(cyl(0.3, 0.34, 1.5, 7), c2, 0.88, 1.95, 0, 0, 0, 0)); parts.push(G(cyl(0.3, 0.3, 0.9, 7), c2, 0.55, 1.45, 0, 0, 0, Math.PI / 2)); parts.push(G(sph(0.3), c, 0.55, 2.65, 0));
    parts.push(G(cyl(0.27, 0.3, 1.2, 7), c, -0.78, 2.35, 0, 0, 0, 0)); parts.push(G(cyl(0.27, 0.27, 0.82, 7), c, -0.48, 1.8, 0, 0, 0, Math.PI / 2)); parts.push(G(sph(0.27), c2, -0.48, 2.9, 0));
    for (let i = 0; i < 4; i++) parts.push(G(sph(0.11), 0xf3e6a8, 0, 3.95 + (i % 2) * 0.12, 0.24 * (i < 2 ? 1 : -1)));
  } else if (kind === 'mangrove') {
    const t = shade(trunk, 0.95);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; parts.push(G(cyl(0.09, 0.16, 2.1, 5), t, Math.sin(a) * 0.75, 0.75, Math.cos(a) * 0.75, Math.cos(a) * 0.62, 0, -Math.sin(a) * 0.62)); }
    parts.push(G(cyl(0.28, 0.5, 3.6, 6), t, 0, 2.4, 0));
    parts.push(G(blob(2.0), leaves[0], 0, 4.9, 0, 0, 0, 0, 1.35, 0.75, 1.3));
    parts.push(G(blob(1.4), leaves[1] ?? leaves[0], 1.25, 4.4, 0.3, 0, 0, 0, 1.2, 0.7, 1.1));
    parts.push(G(blob(1.35), leaves[2] ?? leaves[0], -1.2, 4.6, -0.5, 0, 0, 0, 1.2, 0.7, 1.1));
  } else if (kind === 'redwood' || kind === 'golden') {
    const lv = kind === 'golden' ? [0xf0c868, 0xffdf8f, 0xdfae4e] : leaves;
    const t = kind === 'golden' ? 0xb08a55 : trunk;
    const H = kind === 'golden' ? 5.6 : 8.5;
    parts.push(G(cyl(0.5, 0.95, H, 7), t, 0, H / 2, 0));
    for (let i = 0; i < 4; i++) { const a = i * 1.6; parts.push(G(cyl(0.2, 0.36, 2.8, 5), t, Math.sin(a) * 1.0, H * 0.7, Math.cos(a) * 1.0, Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55)); }
    for (let i = 0; i < 5; i++) { const a = i * 1.3; parts.push(G(blob(2.3 + (i % 2) * 0.5), lv[i % lv.length], Math.sin(a) * 1.6, H + 0.6 + (i % 3) * 0.7, Math.cos(a) * 1.6, 0, a, 0, 1.2, 0.72, 1.2)); }
    parts.push(G(blob(2.6), lv[0], 0, H + 2.4, 0, 0, 0, 0, 1.15, 0.8, 1.15));
  } else {
    // broadleaf (oak / jungle / temperate ...)
    const t = trunk, H = 4.4;
    parts.push(G(cyl(0.34, 0.62, H, 7), t, 0, H / 2, 0, 0, 0, (r() - 0.5) * 0.08));
    parts.push(G(cyl(0.16, 0.3, 2.2, 5), t, 0.7, 3.8, 0.2, 0.15, 0, -0.72));
    parts.push(G(cyl(0.14, 0.26, 2.0, 5), t, -0.65, 3.7, -0.15, 0, 0, 0.7));
    parts.push(G(blob(2.15), leaves[0], 0, 5.3, 0, 0, r() * 2, 0, 1.15, 0.86, 1.12));
    parts.push(G(blob(1.55), leaves[1] ?? leaves[0], 1.55, 4.95, 0.4, 0, r(), 0, 1.1, 0.85, 1.05));
    parts.push(G(blob(1.5), leaves[2] ?? leaves[0], -1.5, 5.1, -0.35, 0, r(), 0, 1.1, 0.82, 1.05));
    parts.push(G(blob(1.35), leaves[1] ?? leaves[0], 0.3, 6.35, -0.4, 0, r(), 0, 1.1, 0.85, 1.1));
    parts.push(G(blob(1.2), leaves[0], -0.4, 4.9, 1.2, 0, r(), 0, 1.05, 0.8, 1.0));
  }
  return merge(parts);
}

export function bushGeometry(pal, berryColor = 0xd6425c, seed = 1) {
  const r = rng(seed), lv = pal.foliage, parts = [];
  parts.push(G(blob(0.95), lv[0], 0, 0.7, 0, 0, r(), 0, 1.2, 0.85, 1.15));
  parts.push(G(blob(0.7), lv[1] ?? lv[0], 0.65, 0.6, 0.25, 0, r(), 0, 1.05, 0.8, 1.0));
  parts.push(G(blob(0.64), lv[2] ?? lv[0], -0.6, 0.55, -0.15, 0, r(), 0, 1.0, 0.8, 1.0));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = 0.55 + (i % 3) * 0.22; parts.push(G(sph(0.11, 6, 4), berryColor, Math.sin(a) * rr, 0.85 + (i % 3) * 0.16, Math.cos(a) * rr)); }
  return merge(parts);
}

export function herbGeometry(pal) {
  const lv = pal.foliage, parts = [];
  parts.push(G(blob(0.62), lv[1] ?? lv[0], 0, 0.5, 0, 0, 0, 0, 1.2, 0.85, 1.2));
  parts.push(G(blob(0.48), 0x8bbd5a, 0.4, 0.38, 0.3, 0, 0.5, 0, 1.1, 0.8, 1.1));
  for (let i = 0; i < 5; i++) { const a = i * 1.3; parts.push(G(cyl(0.02, 0.025, 0.9, 4), 0x6f9c46, Math.sin(a) * 0.28, 0.8, Math.cos(a) * 0.28)); parts.push(G(sph(0.14, 6, 4), i % 2 ? 0xf5de7a : 0xfff6d6, Math.sin(a) * 0.28, 1.28, Math.cos(a) * 0.28)); }
  return merge(parts);
}

export function rockGeometry(seed = 1, oreColor = null, big = false) {
  const r = rng(seed), parts = [], base = big ? 1.5 : 0.95;
  const grey = 0x8a877f, grey2 = 0x6f6d67;
  parts.push(G(new THREE.DodecahedronGeometry(base, 0), grey, 0, base * 0.55, 0, r(), r() * 3, 0, 1.15, 0.8, 1.0));
  parts.push(G(new THREE.DodecahedronGeometry(base * 0.62, 0), grey2, base * 0.72, base * 0.34, 0.3, r(), r() * 3, 0, 1.05, 0.85, 1.0));
  parts.push(G(new THREE.DodecahedronGeometry(base * 0.5, 0), shade(grey, 1.12), -base * 0.62, base * 0.28, -0.25, r(), r() * 3, 0, 1.0, 0.8, 1.05));
  if (oreColor != null) {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.1 + r(), rr = base * (0.35 + r() * 0.5);
      parts.push(G(new THREE.OctahedronGeometry(base * (0.2 + r() * 0.14), 0), oreColor, Math.sin(a) * rr, base * (0.6 + r() * 0.45), Math.cos(a) * rr, r() * 0.6, r() * 3, r() * 0.5, 1, 1.7, 1));
    }
  }
  return merge(parts);
}

export function driftwoodGeometry(seed = 1) {
  const r = rng(seed), parts = [];
  const c1 = 0xb7a88c, c2 = 0x93846b;
  parts.push(G(cyl(0.16, 0.23, 2.7, 6), c1, 0, 0.24, 0, Math.PI / 2, 0.22, 0));
  parts.push(G(cyl(0.11, 0.16, 1.9, 6), c2, 0.42, 0.4, 0.35, Math.PI / 2, -0.45, 0));
  parts.push(G(cyl(0.07, 0.12, 1.1, 5), c1, -0.35, 0.48, -0.5, Math.PI / 2, 0.9, 0));
  for (let i = 0; i < 3; i++) parts.push(G(cyl(0.04, 0.07, 0.7, 4), c2, -0.6 + i * 0.6, 0.28 + (i % 2) * 0.15, 0.1, 0.3, 0, i * 1.2));
  return merge(parts);
}

export function clamGeometry() {
  const parts = [];
  parts.push(G(new THREE.SphereGeometry(0.62, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xc9a9c4, 0, 0.1, 0, 0, 0, 0.12, 1, 0.5, 0.85));
  parts.push(G(new THREE.SphereGeometry(0.58, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xe6d3e6, 0, 0.16, 0.2, Math.PI * 0.35, 0, 0, 1, 0.45, 0.85));
  parts.push(G(new THREE.SphereGeometry(0.2, 8, 6), 0xf8f4ec, 0, 0.28, 0.28));
  return merge(parts);
}

export function crystalGeometry(color = 0x8fe6ff, seed = 1) {
  const r = rng(seed), parts = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.2, rr = i === 0 ? 0 : 0.32; const h = i === 0 ? 1.9 : 1.0 + (i % 3) * 0.4; parts.push(G(new THREE.ConeGeometry(0.26, h, 5), color, Math.sin(a) * rr, h * 0.42, Math.cos(a) * rr, (r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6)); }
  parts.push(G(new THREE.DodecahedronGeometry(0.5, 0), 0x767a80, 0, 0.18, 0, 0, r(), 0, 1.2, 0.55, 1.1));
  return merge(parts);
}

export function grassGeometry(colorA, colorB, flowerColor = null) {
  const parts = [];
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; parts.push(G(cone(0.09, 0.62 + (i % 2) * 0.2, 3), i % 2 ? colorA : colorB, Math.sin(a) * 0.16, 0.3, Math.cos(a) * 0.16, Math.sin(a) * 0.35, 0, Math.cos(a) * 0.3)); }
  if (flowerColor != null) { parts.push(G(cyl(0.025, 0.03, 0.55, 4), 0x5e8a3c, 0.1, 0.28, 0.05)); parts.push(G(sph(0.16, 6, 4), flowerColor, 0.1, 0.62, 0.05, 0, 0, 0, 1, 0.7, 1)); parts.push(G(sph(0.16, 6, 4), flowerColor, 0.1, 0.62, 0.05, 0, 0, 0, 0.7, 0.7, 1)); }
  return merge(parts);
}

export const TREE_COLLIDER_R = { broadleaf: 0.7, pine: 0.55, palm: 0.55, acacia: 0.65, dead: 0.55, cactus: 0.6, mangrove: 0.75, redwood: 1.1, golden: 0.8, snowpine: 0.55 };

export function treeTypeFor(meta, r) {
  const b = meta.biome;
  if (b === 'jungle' || b === 'tropical') return r() < 0.55 ? 'palm' : 'broadleaf';
  if (b === 'atoll') return r() < 0.72 ? 'palm' : 'broadleaf';
  if (b === 'arctic') return r() < 0.82 ? 'snowpine' : 'dead';
  if (b === 'volcanic') return r() < 0.5 ? 'dead' : 'pine';
  if (b === 'desert') return r() < 0.6 ? 'cactus' : 'palm';
  if (b === 'swamp') return r() < 0.72 ? 'mangrove' : 'dead';
  if (b === 'savanna') return r() < 0.8 ? 'acacia' : 'broadleaf';
  if (b === 'forest') return r() < 0.45 ? 'redwood' : (r() < 0.5 ? 'pine' : 'broadleaf');
  if (b === 'mist') return r() < 0.6 ? 'pine' : 'snowpine';
  if (b === 'rocky') return r() < 0.35 ? 'pine' : (r() < 0.65 ? 'broadleaf' : 'dead');
  if (b === 'enchanted') return r() < 0.45 ? 'pine' : 'broadleaf';
  if (b === 'celestial') return r() < 0.72 ? 'golden' : 'pine';
  return r() < 0.28 ? 'pine' : 'broadleaf';
}
