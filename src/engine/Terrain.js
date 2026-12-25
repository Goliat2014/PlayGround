import * as THREE from 'three';
import { BIOMES } from '../data.js';
import { fbm, ridged, valueNoise, clamp, lerp, smoothstep, hash2 } from './noise.js';

const _c = new THREE.Color();
function mixHex(a, b, t) { return _c.set(a).lerp(new THREE.Color(b), clamp(t, 0, 1)).clone(); }

export class IslandTerrain {
  constructor(def) {
    this.def = def;
    this.r = def.r;
    this.ext = def.r * 1.16;
    this.N = 120;
    this.cell = (this.ext * 2) / this.N;
    this.heights = new Float32Array((this.N + 1) * (this.N + 1));
    this.flatten = [];
    this._generateHeights();
  }

  addFlatten(lx, lz, radius, targetH, inner = 0.72) {
    this.flatten.push({ x: lx, z: lz, r: radius, target: targetH, inner });
    this._generateHeights();
  }

  _rawHeight(lx, lz) {
    const d0 = this.def;
    const r = this.r, seed = d0.seed;
    const u = lx / r, v = lz / r;
    const d = Math.hypot(u, v);
    const ang = Math.atan2(v, u);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const n1 = valueNoise(ca * 1.45 + seed * 0.37 + 11, sa * 1.45 - seed * 0.21 + 7, seed);
    const n2 = valueNoise(ca * 3.4 - seed * 0.2, sa * 3.4 + seed * 0.5, seed + 17);
    const edge = 0.86 + (n1 - 0.5) * 0.22 + (n2 - 0.5) * 0.07;
    const t = edge - d;
    if (t <= 0) {
      // underwater shelf, gently at first then falling away
      const o = -t;
      return -0.25 - smoothstep(0, 0.16, o) * 2.6 - smoothstep(0.1, 0.32, o) * 3.4;
    }
    const p = clamp(t / (edge * 0.92), 0, 1);
    const peak = d0.peak;
    const biome = d0.biome;
    const rough = biome === 'volcanic' ? 1.25 : biome === 'titan' ? 1.35 : biome === 'frozen' || biome === 'crystal' ? 1.15 : biome === 'desert' ? 0.8 : biome === 'savanna' ? 0.85 : 1.0;
    // beach shelf -> rolling hills -> central massif
    let h = 2.7 * smoothstep(0, 0.13, p);
    h += Math.pow(p, 1.25) * peak * 0.34;
    // hill fbm, faded at shore
    const hill = fbm(u * 4.1 + seed * 0.13, v * 4.1 - seed * 0.07, seed, 4) - 0.47;
    h += hill * peak * 0.42 * rough * smoothstep(0.03, 0.3, p);
    const ridge = ridged(u * 2.3 + seed * 0.11, v * 2.3 + 5.3, seed + 31, 3);
    h += ridge * peak * 0.16 * rough * smoothstep(0.12, 0.5, p);
    // central massif
    const massif = Math.exp(-Math.pow(d / 0.4, 2));
    h += massif * peak * 0.34 * (biome === 'volcanic' ? 1.35 : biome === 'titan' ? 1.25 : biome === 'mist' ? 1.1 : 0.95);
    if (biome === 'titan') {
      // secondary peaks around the throne
      const p2 = Math.exp(-Math.pow(Math.hypot(u * 1.5 - 0.35, v * 1.5 + 0.25) / 0.34, 2));
      const p3 = Math.exp(-Math.pow(Math.hypot(u * 1.5 + 0.4, v * 1.5 - 0.3) / 0.3, 2));
      h += (p2 + p3) * peak * 0.24;
    }
    if (biome === 'volcanic') {
      // crater rim and bowl
      const cone = Math.exp(-Math.pow(d / 0.42, 2));
      const rim = Math.exp(-Math.pow((d - 0.16) / 0.075, 2));
      const bowl = Math.exp(-Math.pow(d / 0.095, 2));
      h += cone * peak * 0.28 + rim * peak * 0.26 - bowl * peak * 0.36;
    }
    if (biome === 'desert') {
      h += Math.sin(u * 13 + v * 5 + seed) * 0.35 * smoothstep(0.2, 0.6, p);
    }
    return h;
  }

  heightAtLocal(lx, lz) {
    const gx = (lx + this.ext) / this.cell;
    const gz = (lz + this.ext) / this.cell;
    if (gx < 0 || gz < 0 || gx > this.N || gz > this.N) return -7;
    const x0 = Math.floor(gx), z0 = Math.floor(gz);
    const x1 = Math.min(this.N, x0 + 1), z1 = Math.min(this.N, z0 + 1);
    const fx = gx - x0, fz = gz - z0;
    const W = this.N + 1;
    const h00 = this.heights[z0 * W + x0], h10 = this.heights[z0 * W + x1];
    const h01 = this.heights[z1 * W + x0], h11 = this.heights[z1 * W + x1];
    return lerp(lerp(h00, h10, fx), lerp(h01, h11, fx), fz);
  }

  heightAtWorld(wx, wz) {
    return this.heightAtLocal(wx - this.def.x, wz - this.def.z);
  }

  normalAtWorld(wx, wz) {
    const e = 1.4;
    const hL = this.heightAtWorld(wx - e, wz), hR = this.heightAtWorld(wx + e, wz);
    const hD = this.heightAtWorld(wx, wz - e), hU = this.heightAtWorld(wx, wz + e);
    return new THREE.Vector3(hL - hR, 2 * e, hD - hU).normalize();
  }

  slopeAtLocal(lx, lz) {
    const e = 1.4;
    const hL = this.heightAtLocal(lx - e, lz), hR = this.heightAtLocal(lx + e, lz);
    const hD = this.heightAtLocal(lx, lz - e), hU = this.heightAtLocal(lx, lz + e);
    return Math.hypot(hR - hL, hU - hD) / (2 * e);
  }

  _generateHeights() {
    const W = this.N + 1;
    for (let j = 0; j <= this.N; j++) {
      const lz = -this.ext + j * this.cell;
      for (let i = 0; i <= this.N; i++) {
        const lx = -this.ext + i * this.cell;
        let h = this._rawHeight(lx, lz);
        for (const f of this.flatten) {
          const d = Math.hypot(lx - f.x, lz - f.z);
          const w = 1 - smoothstep(f.r * f.inner, f.r, d);
          if (w > 0) h = lerp(h, f.target, w);
        }
        this.heights[j * W + i] = h;
      }
    }
  }

  _colorAt(h, slope, lx, lz) {
    const d = this.def, b = BIOMES[d.biome];
    const n = valueNoise(lx * 0.09 + d.seed, lz * 0.09 - d.seed, d.seed + 5);
    const n2 = valueNoise(lx * 0.031 + 3, lz * 0.031 + 9, d.seed + 8);
    const sand = new THREE.Color(b.sand), mid = new THREE.Color(b.mid), top = new THREE.Color(b.top);
    const rock = new THREE.Color(b.rock), snow = new THREE.Color(b.snow);
    const c = new THREE.Color();
    // wet dark sand at the waterline, dry lighter sand above
    if (h < 0.25) c.copy(sand).multiplyScalar(0.62);
    else if (h < 0.8) c.copy(sand).multiplyScalar(lerp(0.68, 0.95, (h - 0.25) / 0.55));
    else c.copy(sand);
    // sand -> grass
    const sandLine = d.biome === 'desert' ? 2.6 : d.biome === 'frozen' ? 1.9 : 2.25 + (n - 0.5) * 0.9;
    const grassMix = smoothstep(sandLine, sandLine + 2.3, h + n * 0.8);
    const grassCol = mid.clone().lerp(top, smoothstep(5, d.peak * 0.75, h + n2 * 7));
    c.lerp(grassCol, grassMix);
    // scattered meadow variation
    c.multiplyScalar(0.92 + n2 * 0.16 + (n - 0.5) * 0.08);
    // steep slopes turn to rock
    const rockMix = smoothstep(0.62, 1.1, slope + (n - 0.5) * 0.25);
    c.lerp(rock.clone().multiplyScalar(0.86 + n * 0.28), rockMix);
    // rocky summits, snow caps for cold biomes
    const snowBiomes = ['frozen', 'crystal', 'mist', 'titan', 'temperate', 'storm', 'rocky'];
    const snowStart = d.peak * (d.biome === 'titan' ? 0.68 : d.biome === 'frozen' ? 0.48 : d.biome === 'crystal' ? 0.6 : 0.8);
    if (snowBiomes.includes(d.biome)) {
      const snowMix = smoothstep(snowStart, snowStart + 4.5, h + (n - 0.5) * 3.5) * (1 - smoothstep(1.25, 1.7, slope) * 0.5);
      c.lerp(snow, snowMix);
    } else if (h > d.peak * 0.74) {
      // warm biomes: dusty rocky summits
      const high = smoothstep(d.peak * 0.74, d.peak * 0.96, h + (n - 0.5) * 2);
      c.lerp(rock.clone().lerp(top, 0.25), high * 0.75);
    }
    if (d.biome === 'volcanic' && h > d.peak * 0.42) {
      c.lerp(new THREE.Color('#2a2428'), smoothstep(d.peak * 0.42, d.peak * 0.64, h) * 0.7);
    }
    return c;
  }

  buildMesh(shadow = true) {
    const S = this.r > 115 ? 108 : this.r > 82 ? 96 : 82;
    const size = this.ext * 2;
    const geo = new THREE.PlaneGeometry(size, size, S, S);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), lz = pos.getZ(i);
      const h = this.heightAtLocal(lx, lz);
      pos.setY(i, h);
      const slope = this.slopeAtLocal(lx, lz);
      const c = this._colorAt(h, slope, lx, lz);
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0.02, flatShading: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(this.def.x, 0, this.def.z);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.name = `terrain_${this.def.id}`;
    return mesh;
  }

  // Find a point on land, in local coordinates.
  findLandPoint(rng, opts = {}) {
    const { minH = 3.0, maxH = 999, minD = 0.0, maxD = 0.78, tries = 90 } = opts;
    for (let i = 0; i < tries; i++) {
      const a = rng() * Math.PI * 2;
      const d = minD + Math.sqrt(rng()) * (maxD - minD);
      const lx = Math.cos(a) * d * this.r, lz = Math.sin(a) * d * this.r;
      const h = this.heightAtLocal(lx, lz);
      if (h < minH || h > maxH) continue;
      if (this.slopeAtLocal(lx, lz) > 0.72) continue;
      return { x: lx, z: lz, h, a, d };
    }
    return null;
  }

  // Walk from the plateau toward the sea along a direction, returning the first shoreline crossing.
  findShorePoint(dirX, dirZ, startDist = 0) {
    const len = Math.hypot(dirX, dirZ) || 1;
    const dx = dirX / len, dz = dirZ / len;
    let last = null;
    for (let dist = startDist; dist < this.r * 1.05; dist += 1.0) {
      const lx = dx * dist, lz = dz * dist;
      const h = this.heightAtLocal(lx, lz);
      if (h < 0.55) {
        return { lx, lz, dist, dx, dz, land: last };
      }
      if (h < 1.5 && h >= 0.55) last = { lx, lz, dist, h };
    }
    return { lx: dx * this.r * 0.85, lz: dz * this.r * 0.85, dist: this.r * 0.85, dx, dz, land: last };
  }
}
