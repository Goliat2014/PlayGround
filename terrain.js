import {
  THREE, scene, mat, mesh, uniqueMat, addBox, clouds, colliders, chests
} from './core.js';

export const WATER_Y = -0.55;
export const WORLD_SIZE = 60000;          // 60 km × 60 km open world
export const WORLD_HALF = WORLD_SIZE / 2; // ±30 km

const smooth = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

export const islands = [
  {
    id: 'windrufer', x: 0, z: -42, r: 95, peak: 12, name: 'Windrufer-Bucht', kind: 'nature',
    biomeLabel: 'Natur & Hafen', mapColor: '#73b56b',
    plateau: { x: 0, z: 0, rx: 37, rz: 31, y: 4.5, flat: 1.08, outer: 1.36 },
    riverWidth: 2.8, riverScale: 1.76, riverKind: 'water',
    riverPoints: [[20, -36], [26, -29], [31, -18], [34, -4], [33, 10], [29, 22], [23, 33], [18, 40]]
  },
  {
    id: 'sonneninsel', x: -19000, z: -15500, r: 210, peak: 21, name: 'Sonneninsel', kind: 'desert',
    biomeLabel: 'Wüste & Dünen', mapColor: '#e0b563',
    plateau: { x: 0, z: 0, rx: 22, rz: 18, y: 7.8, flat: 1.02, outer: 1.36 }
  },
  {
    id: 'nebeldschungel', x: 20500, z: -17500, r: 240, peak: 29, name: 'Nebeldschungel', kind: 'jungle',
    biomeLabel: 'Dschungel & Urwald', mapColor: '#2f8c55',
    plateau: { x: 0, z: 0, rx: 24, rz: 19, y: 8.5, flat: 1.02, outer: 1.36 },
    riverWidth: 2.4, riverScale: 3.15, riverKind: 'water',
    riverPoints: [[-22, -49], [-28, -38], [-34, -24], [-36, -6], [-33, 12], [-29, 28], [-22, 42], [-16, 51]]
  },
  {
    id: 'kristallriff', x: 24000, z: 15000, r: 190, peak: 25, name: 'Kristallriff', kind: 'cliff',
    biomeLabel: 'Kristall & Klippen', mapColor: '#6fc7c9',
    plateau: { x: 0, z: 0, rx: 20, rz: 16, y: 7.6, flat: 1.02, outer: 1.36 }
  },
  {
    id: 'frostkrone', x: -22500, z: 16000, r: 230, peak: 32, name: 'Frostkrone', kind: 'ice',
    biomeLabel: 'Eis & Schnee', mapColor: '#c7e8f5',
    plateau: { x: 0, z: 0, rx: 24, rz: 19, y: 7.2, flat: 1.02, outer: 1.36 }
  },
  {
    id: 'feuerberg', x: 4500, z: 24500, r: 250, peak: 34, name: 'Feuerberg', kind: 'volcano',
    biomeLabel: 'Vulkan & Lava', mapColor: '#d85b38',
    plateau: { x: 0, z: 0, rx: 24, rz: 19, y: 7.2, flat: 1.02, outer: 1.36 },
    volcano: { x: 82, z: -86, radius: 108, height: 56 },
    riverWidth: 6.2, riverScale: 1, riverKind: 'lava',
    riverPoints: [[96, -38], [88, 4], [102, 42], [92, 86], [74, 124], [62, 158], [48, 184]]
  },
  {
    id: 'sturminsel', x: -6500, z: -23500, r: 300, peak: 38, name: 'Sturminsel', kind: 'storm',
    biomeLabel: 'Sturm & Hochland', mapColor: '#507c69',
    plateau: { x: 0, z: 0, rx: 25, rz: 20, y: 8.5, flat: 1.02, outer: 1.36 },
    riverWidth: 3.0, riverScale: 3.8, riverKind: 'water',
    riverPoints: [[-22, -49], [-28, -38], [-34, -24], [-36, -6], [-33, 12], [-29, 28], [-22, 42], [-16, 51]]
  },
  {
    id: 'piratenstadt', x: 11000, z: -5000, r: 230, peak: 24, name: 'Rabenbucht', kind: 'pirate',
    biomeLabel: 'Piratenstadt & Schwarzmarkt', mapColor: '#8f5a4a',
    plateau: { x: 0, z: 0, rx: 32, rz: 26, y: 7.6, flat: 1.02, outer: 1.36 }
  }
];

// Local harbour berth for Windrufer: the pier starts 33.6 m further south after the island grew.
islands[0].harborOffset = (islands[0].r - 54) * 0.82;

/// Directional terrain noise for mountains, dunes and snow ridges.
function rawTerrainHeight(island, lx, lz) {
  const dx = lx / island.r;
  const dz = lz / (island.r * 0.82);
  const d = Math.hypot(dx, dz);
  if (d >= 1) return -2.2;
  let h = island.peak * Math.pow(Math.max(0, 1 - d), 0.62);

  if (island.kind === 'ice') {
    const ridge = Math.sin(lx * 0.032 + lz * 0.017) + Math.sin(lx * 0.014 - lz * 0.036 + 1.7) + Math.sin(lz * 0.065) * 0.45;
    h += ridge * 2.9 * smooth(d, 0.28, 0.68);
  } else if (island.kind === 'volcano') {
    const v = island.volcano;
    if (v) {
      const vr = Math.hypot(lx - v.x, lz - v.z) / v.radius;
      if (vr < 1) {
        let cone = v.height * Math.pow(1 - vr, 1.22);
        const crater = Math.max(0, 1 - vr / 0.2);
        cone -= crater * crater * 10.5;
        h = Math.max(h, cone);
      }
      const rimDist = Math.abs(vr - 0.2);
      if (rimDist < 0.045) h += (1 - rimDist / 0.045) * 4.2;
    }
    h += Math.sin(lx * 0.05 + lz * 0.04) * Math.sin(lz * 0.03) * 1.4 * smooth(d, 0.3, 0.7);
  } else if (island.kind === 'desert') {
    h += Math.sin(lx * 0.055 + lz * 0.022) * Math.sin(lz * 0.041 + 0.6) * 2.6 * smooth(d, 0.25, 0.7);
  } else if (island.kind === 'storm') {
    const ridge = Math.sin(lx * 0.022 + lz * 0.013 + 0.4) + Math.sin(lx * 0.011 - lz * 0.027 + 2.1);
    h += ridge * 2.8 * smooth(d, 0.3, 0.7);
  } else if (island.kind === 'jungle' || island.kind === 'cliff') {
    h += Math.sin(lx * 0.03 + lz * 0.021) * Math.cos(lz * 0.027 + 0.5) * 1.8 * smooth(d, 0.3, 0.72);
  } else {
    h += Math.sin(lx * 0.044 + lz * 0.019) * Math.cos(lz * 0.037 + 0.4) * 1.6 * smooth(d, 0.3, 0.72);
  }

  const p = island.plateau;
  const ds = Math.hypot((lx - p.x) / p.rx, (lz - p.z) / p.rz);
  const plateauBlend = 1 - smooth(ds, p.flat, p.outer);
  h = lerp(h, p.y, plateauBlend);
  const shore = smooth(d, 0.84, 1.0);
  h -= shore * 1.7;
  return h;
}

export function terrainHeightLocal(island, lx, lz) {
  if (island.isSky) return Math.hypot(lx, lz) <= island.r - 2 ? 0 : -2.4;
  return rawTerrainHeight(island, lx, lz);
}

export function terrainHeightWorld(island, wx, wz) {
  if (island.isSky) return island.y + terrainHeightLocal(island, wx - island.x, wz - island.z);
  return rawTerrainHeight(island, wx - island.x, wz - island.z);
}

export function localToWorld(island, lx, lz) {
  return { x: island.x + lx, z: island.z + lz };
}

export function surfaceAt(wx, wz) {
  let y = -2.2;
  for (const island of islands) y = Math.max(y, terrainHeightWorld(island, wx, wz));
  return y;
}

export function findIslandAt(wx, wz) {
  let best = null, bestH = WATER_Y - 0.2;
  for (const island of islands) {
    const h = terrainHeightWorld(island, wx, wz);
    if (h > bestH) { bestH = h; best = island; }
  }
  return best;
}

export function nearestIsland(wx, wz) {
  let best = null, bestD = Infinity;
  for (const island of islands) {
    const dx = wx - island.x, dz = wz - island.z;
    // Use the approximate coastline, not just the centre, for a useful arrival hint.
    const d = Math.max(0, Math.hypot(dx, dz) - island.r);
    if (d < bestD) { bestD = d; best = island; }
  }
  return { island: best, distance: bestD };
}

export function plateauDistance(island, lx, lz) {
  const p = island.plateau;
  return Math.hypot((lx - p.x) / p.rx, (lz - p.z) / p.rz);
}

export function riverDistance(island, lx, lz) {
  if (!island.riverSamples) return Infinity;
  let best = Infinity;
  const pts = island.riverSamples;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
    const vx = bx - ax, vz = bz - az;
    const len2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((lx - ax) * vx + (lz - az) * vz) / len2));
    const d = Math.hypot(lx - (ax + vx * t), lz - (az + vz * t));
    if (d < best) best = d;
  }
  return best;
}

// ------------------------------------------------------------------ ocean waves
let waveAmp = 0.65;

export function waveHeightAt(x, z, t) {
  return (
    Math.sin(x * 0.035 + t * 0.9) * 0.45 +
    Math.sin(z * 0.047 - t * 0.75 + 1.2) * 0.34 +
    Math.sin((x + z) * 0.021 + t * 0.5 + 2.0) * 0.55 +
    Math.sin((x * 0.6 - z) * 0.085 - t * 1.4) * 0.18
  ) * waveAmp * 0.62;
}

export function waveSlopeAt(x, z, t) {
  const e = 1.5;
  return {
    x: (waveHeightAt(x + e, z, t) - waveHeightAt(x - e, z, t)) / (2 * e),
    z: (waveHeightAt(x, z + e, t) - waveHeightAt(x, z - e, t)) / (2 * e)
  };
}

const WATER_VERT = /* glsl */`
  uniform float uTime;
  uniform float uAmp;
  uniform float uDisplace;
  varying vec3 vWorld;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float h = 0.0;
    h += sin(wp.x * 0.035 + uTime * 0.9) * 0.45;
    h += sin(wp.z * 0.047 - uTime * 0.75 + 1.2) * 0.34;
    h += sin((wp.x + wp.z) * 0.021 + uTime * 0.5 + 2.0) * 0.55;
    h += sin((wp.x * 0.6 - wp.z) * 0.085 - uTime * 1.4) * 0.18;
    wp.y += h * uAmp * 0.62 * uDisplace;
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAG = /* glsl */`
  uniform float uTime;
  uniform float uAmp;
  uniform float uRough;
  uniform float uFlash;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyColor;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uFoam;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  varying vec3 vWorld;

  void main() {
    float x = vWorld.x;
    float z = vWorld.z;
    float t = uTime;

    // Analogue derivatives of the vertex waves give the large swell its shine.
    float h = 0.0;
    float dx = 0.0;
    float dz = 0.0;
    float a = 0.45, kx = 0.035, kz = 0.0, ph = t * 0.9;
    h += sin(x * kx + z * kz + ph) * a;
    dx += cos(x * kx + z * kz + ph) * a * kx;
    kx = 0.0; kz = 0.047; a = 0.34; ph = -t * 0.75 + 1.2;
    h += sin(x * kx + z * kz + ph) * a;
    dz += cos(x * kx + z * kz + ph) * a * kz;
    kx = 0.021; kz = 0.021; a = 0.55; ph = t * 0.5 + 2.0;
    h += sin(x * kx + z * kz + ph) * a;
    dx += cos(x * kx + z * kz + ph) * a * kx;
    dz += cos(x * kx + z * kz + ph) * a * kz;
    kx = 0.051; kz = -0.085; a = 0.18; ph = -t * 1.4;
    h += sin(x * kx + z * kz + ph) * a;
    dx += cos(x * kx + z * kz + ph) * a * kx;
    dz += cos(x * kx + z * kz + ph) * a * kz;

    // Endless moving ripples in the fragment shader add life between vertices.
    float r1 = sin(x * 0.62 + z * 0.21 + t * 2.2);
    float r2 = sin(z * 0.83 - x * 0.27 - t * 1.8 + 1.4);
    float r3 = sin((x + z) * 1.15 + t * 3.1);
    dx += (r1 * 0.62 + r2 * -0.27 + r3 * 1.15) * 0.045;
    dz += (r1 * 0.21 + r2 * 0.83 + r3 * 1.15) * 0.045;

    float dist = length(cameraPosition - vWorld);
    float rippleFade = 1.0 - smoothstep(120.0, 1000.0, dist);
    vec3 n = normalize(vec3(-dx * uAmp * 3.4 * rippleFade, 1.0, -dz * uAmp * 3.4 * rippleFade));
    vec3 viewDir = normalize(cameraPosition - vWorld);

    float fres = pow(1.0 - max(dot(viewDir, n), 0.0), 3.2);
    float bands = 0.5 + 0.5 * sin((x * 0.018 + z * 0.026) + h * 1.5 + t * 0.25);
    vec3 base = mix(uDeep, uShallow, clamp(bands * 0.7 + h * 0.22 + 0.1, 0.0, 1.0));
    vec3 col = mix(base, uSkyColor, clamp(fres * 0.88, 0.0, 0.82));

    vec3 hv = normalize(uSunDir + viewDir);
    float spec = pow(max(dot(n, hv), 0.0), 160.0) * (0.75 + 0.5 * uAmp);
    col += uSunColor * spec;

    // Whitecaps on steep wave crests; storms stir up more foam.
    float crest = h / max(uAmp, 0.01);
    float foam = smoothstep(0.82 - uRough * 0.22, 1.38 - uRough * 0.24, crest);
    foam += smoothstep(0.55, 0.95, r1 * 0.5 + r2 * 0.5 + crest * 0.35) * (0.07 + uRough * 0.25);
    foam = clamp(foam, 0.0, 1.0);
    col = mix(col, uFoam, foam * 0.72);

    col += vec3(0.75, 0.86, 1.0) * uFlash * 0.35;
    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function makeWaterMaterial(displace) {
  return new THREE.ShaderMaterial({
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    fog: false,
    uniforms: {
      uTime: { value: 0 }, uAmp: { value: 0.65 }, uDisplace: { value: displace },
      uRough: { value: 0.1 }, uFlash: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.4, 0.7, 0.4).normalize() },
      uSunColor: { value: new THREE.Color(0xfff0c9) },
      uSkyColor: { value: new THREE.Color(0xa9d9ea) },
      uDeep: { value: new THREE.Color(0x084a68) },
      uShallow: { value: new THREE.Color(0x1a9ab0) },
      uFoam: { value: new THREE.Color(0xf2fdff) },
      uFogColor: { value: new THREE.Color(0x9fcbd2) },
      uFogDensity: { value: 0.00014 }
    }
  });
}

function makeWaterGeometry(size, segments) {
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

const nearWaterMat = makeWaterMaterial(1);
const farWaterMat = makeWaterMaterial(0);

export const water = new THREE.Mesh(makeWaterGeometry(2800, 112), nearWaterMat);
water.position.y = WATER_Y;
water.frustumCulled = false;
water.receiveShadow = false;
scene.add(water);

const farWater = new THREE.Mesh(makeWaterGeometry(WORLD_SIZE + 16000, 1), farWaterMat);
farWater.position.y = WATER_Y - 0.06;
farWater.frustumCulled = false;
scene.add(farWater);

const waterMats = [nearWaterMat, farWaterMat];

export function updateWater(env, elapsed, focus) {
  waveAmp = env.waveAmp;
  water.position.set(focus.x, WATER_Y, focus.z);
  for (const material of waterMats) {
    const u = material.uniforms;
    u.uTime.value = elapsed;
    u.uAmp.value = env.waveAmp;
    u.uRough.value = env.roughness;
    u.uFlash.value = env.flash;
    u.uSunDir.value.copy(env.sunDir);
    u.uSunColor.value.copy(env.sunColor);
    u.uSkyColor.value.copy(env.horizonColor);
    u.uDeep.value.copy(env.deepWater);
    u.uShallow.value.copy(env.shallowWater);
    u.uFogColor.value.copy(env.fogColor);
    u.uFogDensity.value = env.fogDensity;
  }
}

// ---------------------------------------------------------------------- foliage
const foliagePalettes = {
  nature: [mat(0x2d6b3f, 1), mat(0x3d7f49, 1), mat(0x57924f, 1)],
  desert: [mat(0x588241, 1), mat(0x6c9147, 1), mat(0x7c9c51, 1)],
  jungle: [mat(0x235c38, 1), mat(0x2e7342, 1), mat(0x43874d, 1)],
  cliff: [mat(0x3f6b57, 1), mat(0x4e7d63, 1), mat(0x639274, 1)],
  ice: [mat(0x2c5a62, 1), mat(0x3b7077, 1), mat(0xdfeff6, 1)],
  volcano: [mat(0x33292a, 1), mat(0x4c332f, 1), mat(0x6a3d30, 1)],
  storm: [mat(0x29473b, 1), mat(0x355c49, 1), mat(0x48735b, 1)]
};
for (const palette of Object.values(foliagePalettes)) {
  for (const material of palette) {
    material.flatShading = true;
    material.needsUpdate = true;
  }
}
const trunkMat = mat(0x6a472c, 0.95);
const darkTrunkMat = mat(0x3e2c23, 0.96);
const palmTrunkMat = mat(0x805a36, 0.95);
const birchTrunkMat = mat(0xd9d6c5, 0.92);
const glaciertrunkMat = mat(0x565c64, 0.9);
const snowMat = mat(0xeaf5fb, 0.86);

function terrainRibbon(island, points, width, material, offset, steps, parent, cast = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const verts = [], indices = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const len = Math.hypot(tangent.x, tangent.z) || 1;
    const nx = -tangent.z / len;
    const nz = tangent.x / len;
    for (const side of [-1, 1]) {
      const x = p.x + nx * width * 0.5 * side;
      const z = p.z + nz * width * 0.5 * side;
      verts.push(x, terrainHeightLocal(island, x, z) + offset, z);
    }
    if (i < steps) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return { curve, mesh: mesh(g, material, parent, cast, false) };
}

export const riverMaterials = [];

export function addRiver(island, points, width) {
  const group = island.group;
  island.riverSamples = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoints(42).map(p => [p.x, p.z]);
  const lava = island.riverKind === 'lava';
  const bankMat = uniqueMat({ color: lava ? 0x2c2523 : 0xbfae86, roughness: 1, side: THREE.DoubleSide });
  const riverMat = uniqueMat(lava
    ? { color: 0xff6a1c, roughness: 0.35, metalness: 0.05, side: THREE.DoubleSide, emissive: 0xff3600, emissiveIntensity: 2.3 }
    : {
        color: island.kind === 'ice' ? 0x8ad4e8 : 0x46b9c7, roughness: 0.18, metalness: 0.12, side: THREE.DoubleSide,
        transparent: true, opacity: 0.93, emissive: island.kind === 'ice' ? 0x235f7a : 0x0c4250, emissiveIntensity: 0.22
      });
  riverMaterials.push({ material: riverMat, lava, phase: riverMaterials.length * 1.7 });
  terrainRibbon(island, points, width * 1.85, bankMat, lava ? 0.05 : 0.08, 78, group);
  terrainRibbon(island, points, width, riverMat, lava ? 0.16 : 0.2, 78, group);
}

export function addDirtPath(island, points, width = 3, color = 0xbaa57b) {
  const pathMat = uniqueMat({ color, roughness: 1, side: THREE.DoubleSide });
  terrainRibbon(island, points, width, pathMat, 0.1, 32, island.group);
}

function hash2(x, z) {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/// Adds a detailed, hand-built tree near settlements. `palm === true` keeps old callers working.
export function addTree(island, lx, lz, scale = 1, palm = false, forcedType = null) {
  const base = terrainHeightLocal(island, lx, lz);
  if (base < 0.35 && !island.isSky) return;
  const group = island.group;
  const palette = foliagePalettes[island.kind] || foliagePalettes.nature;
  const roll = hash2(lx, lz);
  let type = forcedType;
  if (!type) {
    if (palm) type = 'palm';
    else if (island.kind === 'ice') type = 'frost';
    else if (island.kind === 'volcano') type = 'dead';
    else if (island.kind === 'desert') type = roll < 0.55 ? 'palm' : 'acacia';
    else if (island.kind === 'cliff') type = roll < 0.4 ? 'crystal' : roll < 0.75 ? 'pine' : 'birch';
    else if (island.kind === 'jungle') type = roll < 0.34 ? 'giant' : roll < 0.62 ? 'palm' : 'broadleaf';
    else if (island.kind === 'storm') type = roll < 0.5 ? 'pine' : roll < 0.82 ? 'broadleaf' : 'dead';
    else type = roll < 0.42 ? 'broadleaf' : roll < 0.7 ? 'birch' : 'pine';
  }
  const wx = island.x + lx, wz = island.z + lz;
  const c = 0.62 * scale;

  if (type === 'palm') {
    const trunkH = 7.2 * scale;
    const trunk = mesh(new THREE.CylinderGeometry(0.3 * scale, 0.56 * scale, trunkH, 8), palmTrunkMat, group);
    trunk.position.set(lx, base + trunkH / 2, lz);
    trunk.rotation.z = 0.075;
    const crown = new THREE.Group();
    crown.position.set(lx - 0.25 * scale, base + trunkH + 0.05, lz);
    group.add(crown);
    for (let i = 0; i < 8; i++) {
      const geo = new THREE.ConeGeometry(0.92 * scale, 5.4 * scale, 4);
      geo.translate(0, 2.7 * scale, 0);
      const leaf = mesh(geo, palette[i % palette.length], crown);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = i * Math.PI / 4 + 0.2;
      leaf.rotation.x = 1.05 + (i % 3) * 0.14;
    }
    for (let i = 0; i < 3; i++) {
      const nut = mesh(new THREE.SphereGeometry(0.32 * scale, 8, 6), mat(0x5c3b24, 0.9), crown);
      nut.position.set(Math.cos(i * 2.1) * 0.5 * scale, -0.25 * scale, Math.sin(i * 2.1) * 0.5 * scale);
    }
  } else if (type === 'pine' || type === 'frost') {
    const trunkH = 5.8 * scale;
    const trunk = mesh(new THREE.CylinderGeometry(0.3 * scale, 0.56 * scale, trunkH, 7), type === 'frost' ? darkTrunkMat : trunkMat, group);
    trunk.position.set(lx, base + trunkH / 2, lz);
    const layers = 5;
    for (let i = 0; i < layers; i++) {
      const f = i / (layers - 1);
      const radius = lerp(3.1, 1.15, f) * scale;
      const geo = new THREE.ConeGeometry(radius, 4.0 * scale, 7);
      const material = type === 'frost'
        ? (i >= 2 ? snowMat : palette[0])
        : palette[(i + Math.floor(roll * 3)) % palette.length];
      const cone = mesh(geo, material, group);
      cone.position.set(lx, base + trunkH * 0.62 + i * 2.05 * scale, lz);
      cone.rotation.y = i * 0.55 + roll * 2;
    }
  } else if (type === 'birch') {
    const trunkH = 7.2 * scale;
    const trunk = mesh(new THREE.CylinderGeometry(0.24 * scale, 0.4 * scale, trunkH, 7), birchTrunkMat, group);
    trunk.position.set(lx, base + trunkH / 2, lz);
    for (let i = 0; i < 3; i++) {
      const mark = mesh(new THREE.BoxGeometry(0.12 * scale, 0.22 * scale, 0.52 * scale), darkTrunkMat, group);
      mark.position.set(lx + 0.14 * scale, base + 1.6 * scale + i * 1.55 * scale, lz);
    }
    const blobs = [
      [0, trunkH + 1.2 * scale, 0, 2.6 * scale],
      [-1.1 * scale, trunkH + 0.1 * scale, 0.5 * scale, 1.9 * scale],
      [1.2 * scale, trunkH + 0.4 * scale, -0.35 * scale, 1.85 * scale],
      [0.15 * scale, trunkH + 2.6 * scale, 0.2 * scale, 1.75 * scale]
    ];
    blobs.forEach(([ox, oy, oz, radius], i) => {
      const blob = mesh(new THREE.IcosahedronGeometry(radius, 0), palette[(i + 1) % palette.length], group);
      blob.position.set(lx + ox, base + oy, lz + oz);
      blob.rotation.set(i * 0.7, i * 1.1, i * 0.3);
      blob.scale.y = 0.9;
    });
  } else if (type === 'giant') {
    const trunkH = 13.2 * scale;
    const trunk = mesh(new THREE.CylinderGeometry(0.86 * scale, 1.42 * scale, trunkH, 9), trunkMat, group);
    trunk.position.set(lx, base + trunkH / 2, lz);
    for (let i = 0; i < 2; i++) {
      const rootGeo = new THREE.ConeGeometry(0.5 * scale, 2.5 * scale, 5);
      const root = mesh(rootGeo, trunkMat, group);
      root.position.set(lx + (i ? 1 : -1) * 1.2 * scale, base + 0.35 * scale, lz + 0.25 * scale);
      root.rotation.z = (i ? -1 : 1) * 1.05;
    }
    const blobs = [
      [0, trunkH + 2.3 * scale, 0, 5.6 * scale],
      [-3.6 * scale, trunkH + 0.4 * scale, 0.8 * scale, 3.7 * scale],
      [3.4 * scale, trunkH + 0.8 * scale, -0.9 * scale, 3.9 * scale],
      [0.3 * scale, trunkH + 5.0 * scale, 0.4 * scale, 3.5 * scale],
      [-1.0 * scale, trunkH - 0.6 * scale, -2.6 * scale, 3.0 * scale]
    ];
    blobs.forEach(([ox, oy, oz, radius], i) => {
      const blob = mesh(new THREE.IcosahedronGeometry(radius, 0), palette[i % palette.length], group);
      blob.position.set(lx + ox, base + oy, lz + oz);
      blob.rotation.set(i * 0.6, i * 1.3, i * 0.25);
      blob.scale.y = 0.8;
    });
  } else if (type === 'acacia') {
    const trunkH = 5.6 * scale;
    const trunk = mesh(new THREE.CylinderGeometry(0.34 * scale, 0.58 * scale, trunkH, 7), trunkMat, group);
    trunk.position.set(lx, base + trunkH / 2, lz);
    trunk.rotation.z = 0.1;
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + roll;
      const blob = mesh(new THREE.DodecahedronGeometry(2.9 * scale, 0), palette[(i + 1) % palette.length], group);
      blob.position.set(lx + Math.cos(a) * 1.9 * scale, base + trunkH + 0.65 * scale + (i % 2) * 0.35 * scale, lz + Math.sin(a) * 1.9 * scale);
      blob.scale.set(1.25, 0.3, 1.05);
      blob.rotation.y = a;
    }
  } else if (type === 'dead') {
    const trunkH = 6.0 * scale;
    const material = island.kind === 'volcano' ? palette[0] : darkTrunkMat;
    const trunk = mesh(new THREE.CylinderGeometry(0.28 * scale, 0.55 * scale, trunkH, 6), material, group);
    trunk.position.set(lx, base + trunkH / 2, lz);
    for (let i = 0; i < 4; i++) {
      const branch = mesh(new THREE.CylinderGeometry(0.1 * scale, 0.24 * scale, 3.1 * scale, 5), material, group);
      const a = i * 1.57 + roll * 2;
      branch.position.set(lx + Math.cos(a) * 0.8 * scale, base + trunkH * (0.6 + i * 0.1), lz + Math.sin(a) * 0.8 * scale);
      branch.rotation.z = Math.cos(a) * 0.95;
      branch.rotation.x = Math.sin(a) * 0.95;
      if (island.kind === 'volcano' && i < 2) {
        const ember = mesh(new THREE.SphereGeometry(0.22 * scale, 7, 5), uniqueMat({ color: 0xff7a28, emissive: 0xff3c00, emissiveIntensity: 2.2, roughness: 0.5 }), group, false, false);
        ember.position.set(lx + Math.cos(a) * 1.9 * scale, base + trunkH * (0.65 + i * 0.1) + 0.4, lz + Math.sin(a) * 1.9 * scale);
      }
    }
  } else if (type === 'crystal') {
    const crystalMat = uniqueMat({
      color: 0x57d6cf, roughness: 0.2, metalness: 0.25, emissive: 0x1c8d94, emissiveIntensity: 0.85,
      transparent: true, opacity: 0.93
    });
    for (let i = 0; i < 4; i++) {
      const h = (2.0 + (i % 3) * 0.9) * scale;
      const shard = mesh(new THREE.ConeGeometry((0.42 + (i % 2) * 0.16) * scale, h, 5), crystalMat, group);
      const a = i * 1.7 + roll;
      shard.position.set(lx + Math.cos(a) * 0.55 * scale, base + h / 2, lz + Math.sin(a) * 0.55 * scale);
      shard.rotation.z = Math.cos(a) * 0.22;
      shard.rotation.x = Math.sin(a) * 0.22;
    }
  } else {
    const trunkH = 6.2 * scale;
    const trunk = mesh(new THREE.CylinderGeometry(0.46 * scale, 0.72 * scale, trunkH, 8), trunkMat, group);
    trunk.position.set(lx, base + trunkH / 2, lz);
    const blobs = [
      [0, trunkH + 1.5 * scale, 0, 3.25 * scale],
      [-1.7 * scale, trunkH + 0.2 * scale, 0.5 * scale, 2.3 * scale],
      [1.7 * scale, trunkH + 0.4 * scale, -0.4 * scale, 2.45 * scale],
      [0.2 * scale, trunkH + 2.9 * scale, 0.3 * scale, 2.15 * scale]
    ];
    blobs.forEach(([ox, oy, oz, radius], i) => {
      const blob = mesh(new THREE.IcosahedronGeometry(radius, 0), palette[i % palette.length], group);
      blob.position.set(lx + ox, base + oy, lz + oz);
      blob.rotation.set(i * 0.6, i * 1.3, i * 0.3);
      blob.scale.y = 0.84;
    });
  }
  colliders.push({ minX: wx - c, maxX: wx + c, minZ: wz - c, maxZ: wz + c, tag: 'tree' });
}

const rockColors = {
  desert: [0xb39a72, 0xa58b63], cliff: [0x7f8984, 0x6c7773], ice: [0xa9c9d8, 0xc5dde8],
  volcano: [0x3c3634, 0x4d3a35], storm: [0x626b67, 0x525c58], nature: [0x7b8178, 0x6e756c],
  jungle: [0x72786a, 0x666d60]
};

export function addRock(island, lx, lz, scale = 1, addCollision = true) {
  const base = terrainHeightLocal(island, lx, lz);
  if (base < -0.2) return;
  const colors = rockColors[island.kind] || rockColors.nature;
  const color = colors[Math.abs(Math.round(lx + lz)) % colors.length];
  const rock = mesh(new THREE.DodecahedronGeometry(1.15 * scale, 0), mat(color, 1), island.group);
  rock.position.set(lx, base + 0.62 * scale, lz);
  rock.rotation.set(lx * 0.07, lz * 0.11, lx * 0.03);
  rock.scale.y = 0.72 + (Math.abs(lz) % 1) * 0.22;
  if (addCollision && scale > 0.9) {
    const wx = island.x + lx, wz = island.z + lz;
    const r = 0.85 * scale;
    colliders.push({ minX: wx - r, maxX: wx + r, minZ: wz - r, maxZ: wz + r, tag: 'rock' });
  }
}

export function addBush(island, lx, lz, scale = 1) {
  const base = terrainHeightLocal(island, lx, lz);
  if (base < 0.3 && !island.isSky) return;
  if (island.kind === 'ice' || island.kind === 'volcano') return;
  const palette = foliagePalettes[island.kind] || foliagePalettes.nature;
  const bush = mesh(new THREE.IcosahedronGeometry(0.95 * scale, 0), palette[Math.abs(Math.round(lx * 3)) % palette.length], island.group);
  bush.position.set(lx, base + 0.58 * scale, lz);
  bush.scale.y = 0.7;
}

// ------------------------------------------------------------------ terrain look
function terrainColorAt(island, lx, lz, h, f, tmp) {
  const kind = island.kind;
  const index = islands.indexOf(island);
  const noise = Math.sin(lx * 0.063 + index * 1.7) * Math.cos(lz * 0.049 + 0.8) * 0.5 + 0.5;
  const highNoise = Math.sin(lx * 0.16 + lz * 0.12) * 0.5 + 0.5;
  const sand = new THREE.Color(kind === 'desert' ? 0xe2c188 : kind === 'ice' ? 0xd9eaf1 : kind === 'volcano' ? 0x5b5550 : 0xe0cb95);
  const grass = new THREE.Color();
  if (kind === 'desert') grass.setHex(0xcfa968).lerp(new THREE.Color(0xb98d54), highNoise * 0.45);
  else if (kind === 'jungle') grass.setHex(0x3c7a3c).lerp(new THREE.Color(0x4c8d48), noise * 0.6);
  else if (kind === 'cliff') grass.setHex(0x74877a).lerp(new THREE.Color(0x97a598), noise * 0.5);
  else if (kind === 'ice') grass.setHex(0xdcecf3).lerp(new THREE.Color(0xa9cee0), highNoise * 0.55);
  else if (kind === 'volcano') grass.setHex(0x3f3936).lerp(new THREE.Color(0x6a3d30), highNoise * 0.6);
  else if (kind === 'storm') grass.setHex(0x385e4c).lerp(new THREE.Color(0x52745c), noise * 0.6);
  else if (kind === 'pirate') grass.setHex(0x5b4c44).lerp(new THREE.Color(0x7a5a48), noise * 0.65);
  else grass.setHex(0x5d8a49).lerp(new THREE.Color(0x76a157), noise * 0.6);

  tmp.copy(grass);
  if (f > 0.7) tmp.lerp(sand, smooth(f, 0.7, 0.93) * (kind === 'ice' ? 0.72 : 0.95));
  // Snowy / ashy peaks and volcanic heat glow.
  if (kind === 'ice') {
    const ridge = smooth(h, 16, 34);
    tmp.lerp(new THREE.Color(0xf4fbff), ridge * 0.7);
  } else if (kind === 'volcano') {
    const v = island.volcano;
    if (v) {
      const vr = Math.hypot(lx - v.x, lz - v.z) / v.radius;
      const heat = smooth(0.36 - vr, 0.0, 0.24) * (0.45 + highNoise * 0.55);
      tmp.lerp(new THREE.Color(0xa84525), heat * 0.85);
      if (vr < 0.2) tmp.lerp(new THREE.Color(0xff6a1c), 0.55);
    }
  } else if (kind === 'storm') {
    tmp.lerp(new THREE.Color(0x6d7a74), smooth(h, 24, 42) * 0.55);
  } else if (kind === 'desert') {
    tmp.lerp(new THREE.Color(0xe8cb95), smooth(noise, 0.55, 0.95) * 0.35);
  }
  return tmp;
}

const rimColors = {
  nature: 0x79d0c5, desert: 0xe7d19d, jungle: 0x79d0c5, cliff: 0x8bd8d6,
  ice: 0xcdeefa, volcano: 0xd0834a, storm: 0x7fb3a0, pirate: 0xb07860
};

let cloudMat = null;

export function buildTerrainWorld() {
  islands.forEach((island, index) => {
    const group = new THREE.Group();
    group.position.set(island.x, 0, island.z);
    group.userData.island = island;
    scene.add(group);
    island.group = group;
    island.index = index;

    const segs = 148, rings = 44;
    const verts = [], colors = [], indices = [];
    const tmp = new THREE.Color();
    for (let j = 0; j <= rings; j++) {
      const f = j / rings;
      for (let i = 0; i <= segs; i++) {
        const a = i / segs * Math.PI * 2;
        const wobble = 1 + 0.045 * Math.sin(a * 5 + index) * Math.sin(a * 3 + index * 0.8) + 0.02 * Math.sin(a * 11 + index * 2);
        const xx = Math.cos(a) * island.r * wobble * f;
        const zz = Math.sin(a) * island.r * 0.82 * wobble * f;
        const h = terrainHeightLocal(island, xx, zz);
        verts.push(xx, h, zz);
        terrainColorAt(island, xx, zz, h, f, tmp);
        colors.push(tmp.r, tmp.g, tmp.b);
      }
    }
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < segs; i++) {
        const a = j * (segs + 1) + i, b = a + segs + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const land = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false }), group, false, true);

    const rim = mesh(
      new THREE.CylinderGeometry(island.r * 1.09, island.r * 1.14, 0.28, 72),
      uniqueMat({ color: rimColors[island.kind] || 0x79d0c5, roughness: 0.7, transparent: true, opacity: 0.55, depthWrite: false }),
      group, false, false
    );
    rim.position.y = WATER_Y - 0.02;
    rim.scale.z = 0.82;
    rim.renderOrder = 1;
    island.rim = rim;

    if (island.riverPoints) {
      const scale = island.riverScale ?? 1;
      const pts = island.riverPoints.map(([x, z]) => [x * scale, z * scale]);
      addRiver(island, pts, island.riverWidth);
    }
    island.land = land;
  });

  cloudMat = uniqueMat({ color: 0xffffff, roughness: 1, emissive: 0x506a75, emissiveIntensity: 0.16 });
  for (let i = 0; i < 26; i++) {
    const group = new THREE.Group();
    const parts = 3 + (i % 4);
    for (let j = 0; j < parts; j++) {
      const r = 7 + ((i + j * 3) % 6) * 2.2;
      const puff = mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat, group, false, false);
      puff.position.set((j - parts / 2) * 9.5, ((j + i) % 2) * 2.6, ((j * 7 + i) % 5) - 2);
      puff.scale.y = 0.55;
    }
    group.position.set(-1500 + ((i * 173) % 3000), 105 + (i % 5) * 16, -1500 + ((i * 347) % 3000));
    scene.add(group);
    clouds.push({ group, speed: 4.0 + (i % 4) * 1.5, phase: i });
  }
}

export function updateClouds(dt, env, focus) {
  const half = 1500;
  for (const c of clouds) {
    c.group.position.x += (c.speed + env.wind * 8) * dt;
    c.group.position.z += env.wind * 2.5 * dt;
    if (c.group.position.x > focus.x + half) c.group.position.x -= half * 2;
    if (c.group.position.x < focus.x - half) c.group.position.x += half * 2;
    if (c.group.position.z > focus.z + half) c.group.position.z -= half * 2;
    if (c.group.position.z < focus.z - half) c.group.position.z += half * 2;
  }
  if (cloudMat) {
    cloudMat.color.copy(env.cloudColor);
    cloudMat.emissive.copy(env.cloudEmissive);
    cloudMat.emissiveIntensity = env.cloudGlow;
  }
  for (const river of riverMaterials) {
    if (river.lava) {
      river.material.emissiveIntensity = 2.0 + Math.sin(env.time * 1.6 + river.phase) * 0.45;
      river.material.color.setHex(Math.sin(env.time * 0.9 + river.phase) > 0 ? 0xff6a1c : 0xff7a28);
    } else {
      river.material.emissiveIntensity = 0.2 + Math.sin(env.time * 1.8 + river.phase) * 0.07;
    }
  }
  for (const island of islands) {
    if (island.rim) island.rim.material.opacity = 0.42 + Math.sin(env.time * 1.1 + island.index) * 0.12 + env.roughness * 0.15;
  }
}

export function updateWorldFx(dt, elapsed, env, focus) {
  updateWater(env, elapsed, focus);
  updateClouds(dt, env, focus);
}

function nearCollider(wx, wz, margin) {
  for (const c of colliders) {
    if (wx > c.minX - margin && wx < c.maxX + margin && wz > c.minZ - margin && wz < c.maxZ + margin) return true;
  }
  return false;
}

export function decorateWorld() {
  islands.forEach((island, index) => {
    const p = island.plateau;
    let placed = 0;
    const treeTarget = island.kind === 'volcano' ? 14 : island.kind === 'desert' ? 17 : 25;
    for (let i = 0; i < 150 && placed < treeTarget; i++) {
      const a = i * 2.39996 + index * 0.7;
      const f = 0.6 + ((i * 13) % 9) * 0.036;
      const lx = Math.cos(a) * island.r * f * 0.94;
      const lz = Math.sin(a) * island.r * 0.82 * f * 0.94;
      if (plateauDistance(island, lx, lz) < 1.22) continue;
      if (terrainHeightLocal(island, lx, lz) < 0.65) continue;
      const wx = island.x + lx, wz = island.z + lz;
      if (nearCollider(wx, wz, 4.8)) continue;
      if (riverDistance(island, lx, lz) < 5.8) continue;
      if (chests.some(c => Math.hypot(c.position.x - wx, c.position.z - wz) < 7.5)) continue;
      if (island.id === 'windrufer' && Math.abs(lx) < 13 && lz > 15) continue;
      if (island.id === 'windrufer' && lx > -12 && lx < 22 && lz > 54) continue;
      if (island.id === 'windrufer' && Math.hypot(lx + 40, lz + 8) < 16) continue;
      if (island.id === 'windrufer' && Math.hypot(lx + 12, lz + 35) < 11) continue;
      if (island.kind === 'volcano' && island.volcano) {
        const vr = Math.hypot(lx - island.volcano.x, lz - island.volcano.z) / island.volcano.radius;
        if (vr < 0.34) continue;
      }
      const palm = island.kind === 'desert' ? i % 3 !== 0 : island.kind === 'jungle' && i % 4 === 0;
      addTree(island, lx, lz, 0.9 + ((i * 5) % 4) * 0.09, palm);
      placed++;
    }

    let rocks = 0;
    const rockTarget = island.kind === 'cliff' || island.kind === 'ice' || island.kind === 'volcano' ? 18 : 10;
    for (let i = 0; i < 130 && rocks < rockTarget; i++) {
      const a = i * 1.718 + index * 0.4;
      const f = 0.52 + ((i * 11) % 11) * 0.038;
      const lx = Math.cos(a) * island.r * f;
      const lz = Math.sin(a) * island.r * 0.82 * f;
      if (plateauDistance(island, lx, lz) < 1.36) continue;
      if (terrainHeightLocal(island, lx, lz) < 0.5) continue;
      const wx = island.x + lx, wz = island.z + lz;
      if (nearCollider(wx, wz, 3.6)) continue;
      if (riverDistance(island, lx, lz) < 5) continue;
      if (chests.some(c => Math.hypot(c.position.x - wx, c.position.z - wz) < 6)) continue;
      if (island.id === 'windrufer' && Math.abs(lx) < 10 && lz > 18) continue;
      if (island.id === 'windrufer' && lx > -14 && lx < 24 && lz > 54) continue;
      if (island.id === 'windrufer' && Math.hypot(lx + 40, lz + 8) < 16) continue;
      if (island.kind === 'volcano' && island.volcano) {
        const vr = Math.hypot(lx - island.volcano.x, lz - island.volcano.z) / island.volcano.radius;
        if (vr < 0.32) continue;
      }
      addRock(island, lx, lz, 0.8 + ((i * 3) % 5) * 0.24);
      rocks++;
    }

    for (let i = 0; i < 22; i++) {
      const a = i * 2.05 + index;
      const lx = Math.cos(a) * p.rx * (0.95 + (i % 3) * 0.085);
      const lz = Math.sin(a) * p.rz * (0.95 + (i % 2) * 0.09);
      if (plateauDistance(island, lx, lz) < 1.16) continue;
      if (nearCollider(island.x + lx, island.z + lz, 2.1)) continue;
      if (riverDistance(island, lx, lz) < 3.8) continue;
      if (island.id === 'windrufer' && Math.abs(lx) < 10 && lz > 15) continue;
      if (island.id === 'windrufer' && lx > -14 && lx < 24 && lz > 54) continue;
      if (island.id === 'windrufer' && Math.hypot(lx + 40, lz + 8) < 18) continue;
      addBush(island, lx, lz, 0.7 + (i % 3) * 0.14);
    }
  });
}
