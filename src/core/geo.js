import * as THREE from 'three';
import { BIOMES } from '../data/islands.js';
import { planIsland } from './layout.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function hash2(ix, iz, seed) {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise2(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed), c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sz);
}
export function fbm(x, z, seed, oct = 4) {
  let v = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) { v += noise2(x * f, z * f, seed + i * 131) * amp; norm += amp; amp *= 0.5; f *= 2.03; }
  return v / norm;
}

// ── OBB helpers ──────────────────────────────────────────────────────────────
export function obbLocal(px, pz, o) {
  const dx = px - o.x, dz = pz - o.z, c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}
export function pointInOBB(px, pz, o, pad = 0) { const l = obbLocal(px, pz, o); return Math.abs(l.x) <= o.hw + pad && Math.abs(l.z) <= o.hd + pad; }
export function localToWorld(ox, oz, rot, lx, lz) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return { x: ox + lx * c + lz * s, z: oz - lx * s + lz * c };
}
// Resolve a circle at (px,pz) out of an OBB. Returns {x,z,hit}
export function resolveCircleOBB(px, pz, r, o) {
  const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
  const dx = px - o.x, dz = pz - o.z;
  let lx = dx * c - dz * s, lz = dx * s + dz * c;
  const cx = clamp(lx, -o.hw, o.hw), cz = clamp(lz, -o.hd, o.hd);
  let nx = lx - cx, nz = lz - cz; const d2 = nx * nx + nz * nz;
  if (d2 > r * r) return null;
  let outX, outZ;
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2); const push = r - d; outX = lx + (nx / d) * push; outZ = lz + (nz / d) * push;
  } else {
    // centre inside the box: push out along the closest face
    const pxd = o.hw - Math.abs(lx), pzd = o.hd - Math.abs(lz);
    if (pxd < pzd) { lx = Math.sign(lx || 1) * (o.hw + r); outX = lx; outZ = lz; }
    else { lz = Math.sign(lz || 1) * (o.hd + r); outX = lx; outZ = lz; }
  }
  // local → world (inverse of the transform above)
  return { x: o.x + outX * c + outZ * s, z: o.z - outX * s + outZ * c };
}

// ── Geometry helpers ─────────────────────────────────────────────────────────
// Solid triangular prism (gable roof): width along X, ridge along Z, height H.
export function prismGeometry(w, h, d) {
  const hw = w / 2, hd = d / 2;
  const A = [-hw, 0, hd], B = [hw, 0, hd], C = [0, h, hd];
  const D = [-hw, 0, -hd], E = [hw, 0, -hd], F = [0, h, -hd];
  const pos = [];
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  tri(A, B, C); tri(E, D, F);          // gable ends
  tri(A, C, F); tri(A, F, D);          // left slope
  tri(B, E, F); tri(B, F, C);          // right slope
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// ── Island terrain ───────────────────────────────────────────────────────────
export function buildTerrain(meta, plan = null) {
  const R = meta.r, seed = meta.seed, a = (meta.harborDeg * Math.PI) / 180;
  const dir = { x: Math.sin(a), z: Math.cos(a) };
  const rawAt = (lx, lz) => {
    const d = Math.hypot(lx, lz);
    const ang = Math.atan2(lx, lz);
    const edge = 1 + 0.12 * Math.sin(ang * 3 + seed * 0.71) + 0.07 * Math.sin(ang * 5 + seed * 1.37) + (fbm(lx * 0.012, lz * 0.012, seed + 9, 2) - 0.5) * 0.16;
    const rr = d / (R * Math.max(0.78, edge));
    if (rr >= 1.055) return -3.0 - (rr - 1.055) * 38;
    const n1 = fbm(lx * 0.0062 + 11.3, lz * 0.0062 - 4.7, seed, 4);
    const ridge = Math.pow(1 - Math.min(rr, 1), 1.12);
    let h = ridge * meta.maxH * (0.34 + 0.56 * n1);
    h += ridge * (fbm(lx * 0.028, lz * 0.028, seed + 5, 3) - 0.5) * meta.maxH * 0.13;
    const drop = smoothstep(0.93, 1.045, rr);
    h = lerp(h, -2.2 - Math.max(0, rr - 1.0) * 40, drop);
    return h;
  };
  if (!plan) plan = planIsland(meta);
  const pc = plan.pc;
  const mainY = plan.mainY;
  const zones = plan.zones.map(z => ({ ...z }));
  const padR = plan.padR;
  zones.push({ type: 'camp', x: plan.camp.x, z: plan.camp.z, r: 5.5, y: plan.camp.y });
  const island = { meta, R, rawAt, plan, zones };
  const la = plan.light.angle, lx0 = plan.light.x, lz0 = plan.light.z;
  // keep rawAt for dock / shoreline resolution
  island.dir = dir;
  island.harborRad = a;
  island.padC = pc; island.padR = padR; island.mainY = mainY;

  const N = meta.r > 330 ? 144 : meta.r > 240 ? 120 : meta.r > 180 ? 100 : 84;
  const half = R * 1.18, step = (half * 2) / N, size = N + 1;
  const heights = new Float32Array(size * size);
  for (let j = 0; j < size; j++) {
    const z = -half + j * step;
    for (let i = 0; i < size; i++) {
      const x = -half + i * step;
      let h = rawAt(x, z);
      for (const zn of zones) {
        const d = Math.hypot(x - zn.x, z - zn.z);
        const outer = zn.r * (zn.type === 'poi' ? 1.75 : zn.type === 'main' ? 1.34 : 1.55);
        if (d < outer) h = lerp(zn.y, h, smoothstep(zn.r, outer, d));
      }
      heights[j * size + i] = h;
    }
  }
  const sampleHeight = (lx0, lz0) => {
    const fx = (lx0 + half) / step, fz = (lz0 + half) / step;
    if (fx < 0 || fz < 0 || fx > N || fz > N) return -4;
    const ix = Math.min(N - 1, Math.floor(fx)), iz = Math.min(N - 1, Math.floor(fz));
    const tx = fx - ix, tz = fz - iz, k = iz * size + ix;
    const h00 = heights[k], h10 = heights[k + 1], h01 = heights[k + size], h11 = heights[k + size + 1];
    return lerp(lerp(h00, h10, tx), lerp(h01, h11, tx), tz);
  };
  const slopeAt = (lx0, lz0) => {
    const e = step * 0.8;
    const dx = (sampleHeight(lx0 + e, lz0) - sampleHeight(lx0 - e, lz0)) / (2 * e);
    const dz = (sampleHeight(lx0, lz0 + e) - sampleHeight(lx0, lz0 - e)) / (2 * e);
    return Math.hypot(dx, dz);
  };
  const insideZone = (lx0, lz0, pad = 0) => zones.some(zn => Math.hypot(lx0 - zn.x, lz0 - zn.z) < zn.r + pad);
  Object.assign(island, { N, half, step, size, heights, zones, padR, mainY, sampleHeight, slopeAt, insideZone });
  island.mesh = buildTerrainMesh(island);
  return island;
}

function buildTerrainMesh(isl) {
  const { meta, N, half, step, size, heights, sampleHeight, slopeAt } = isl;
  const pal = BIOMES[meta.biome];
  const pos = new Float32Array(size * size * 3), col = new Float32Array(size * size * 3);
  const cSand = new THREE.Color(pal.sand), cWet = new THREE.Color(pal.wetSand), cGrass = new THREE.Color(pal.grass), cGrass2 = new THREE.Color(pal.grass2), cCliff = new THREE.Color(pal.cliff), cHigh = new THREE.Color(pal.high);
  const tmp = new THREE.Color(), c = new THREE.Color();
  const snowLine = meta.biome === 'arctic' ? 0.42 : meta.biome === 'celestial' ? 0.72 : meta.biome === 'rocky' || meta.biome === 'mist' ? 0.74 : 0.82;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const idx = j * size + i, x = -half + i * step, z = -half + j * step, h = heights[idx];
    pos[idx * 3] = x; pos[idx * 3 + 1] = h; pos[idx * 3 + 2] = z;
    const n = fbm(x * 0.035, z * 0.035, meta.seed + 21, 2);
    const n2 = fbm(x * 0.012, z * 0.012, meta.seed + 43, 2);
    const slope = slopeAt(x, z);
    const hh = h + (n - 0.5) * 0.5;
    const sandLine = 1.75 + (n2 - 0.5) * 0.9;
    if (h < 0.12) c.copy(cWet).multiplyScalar(0.82 + n * 0.12);
    else if (hh < sandLine) { c.copy(cSand).lerp(cWet, clamp((hh - 0.1) / 1.4, 0, 1) * 0.35); }
    else {
      c.copy(cGrass).lerp(cGrass2, n);
      const t = h / meta.maxH + (n2 - 0.5) * 0.12;
      if (t > snowLine) c.lerp(cHigh, smoothstep(snowLine, snowLine + 0.16, t));
      if (hh < sandLine + 0.7) c.lerp(cSand, 1 - (hh - sandLine) / 0.7);
    }
    if (h > 0.4 && slope > 0.78) c.lerp(cCliff, clamp((slope - 0.78) / 0.6, 0, 0.9));
    c.multiplyScalar(0.92 + n2 * 0.16);
    col[idx * 3] = c.r; col[idx * 3 + 1] = c.g; col[idx * 3 + 2] = c.b;
  }
  const indices = new Uint32Array(N * N * 6); let k = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * size + i, b = a + 1, cc = a + size, d = cc + 1;
    indices[k++] = a; indices[k++] = cc; indices[k++] = b; indices[k++] = b; indices[k++] = cc; indices[k++] = d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(meta.x, 0, meta.z); mesh.receiveShadow = true; mesh.castShadow = false;
  mesh.name = `terrain_${meta.id}`;
  return mesh;
}
