import { THREE, uniqueMat, colliders, chests } from './core.js';
import {
  islands, terrainHeightLocal, plateauDistance, riverDistance
} from './terrain.js';

// ------------------------------------------------------------ geometry helpers
const unitCache = new Map();

function M(px, py, pz, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Matrix4();
  m.compose(
    new THREE.Vector3(px, py, pz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz)
  );
  return m;
}

function mergeParts(parts) {
  const positions = [];
  const normals = [];
  for (const { geometry, matrix } of parts) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (matrix) g.applyMatrix4(matrix);
    g.computeVertexNormals();
    positions.push(...g.attributes.position.array);
    normals.push(...g.attributes.normal.array);
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return merged;
}

function upCone(radius, height, seg = 5) {
  return new THREE.ConeGeometry(radius, height, seg).translate(0, height / 2, 0);
}

function ico(radius, detail = 0) {
  return new THREE.IcosahedronGeometry(radius, detail);
}

function icoPart(radius, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  return { geometry: ico(radius), matrix: M(x, y, z, sx, sy, sz, rx, ry, rz) };
}

const FOLIAGE_KINDS = {
  broadleaf: [
    icoPart(2.75, 0, 6.8, 0, 1, 0.92, 1),
    icoPart(1.95, -1.65, 5.8, 0.45, 1, 0.9, 1, 0.4, 1.1, 0.2),
    icoPart(2.05, 1.6, 6.05, -0.4, 1, 0.88, 1, 0.7, 0.4, 0.5)
  ],
  pine: [
    { geometry: upCone(2.75, 3.6, 7), matrix: M(0, 3.6, 0) },
    { geometry: upCone(2.15, 3.2, 7), matrix: M(0, 5.55, 0, 1, 1, 1, 0, 0.4, 0) },
    { geometry: upCone(1.35, 2.8, 7), matrix: M(0, 7.5, 0, 1, 1, 1, 0, 0.8, 0) }
  ],
  palm: [
    { geometry: upCone(0.52, 3.7, 5), matrix: M(0, 6.85, 0, 1, 1, 1, 0, 0, -1.26) },
    { geometry: upCone(0.52, 3.7, 5), matrix: M(0, 6.85, 0, 1, 1, 1, 0, 1.26, -1.26) },
    { geometry: upCone(0.52, 3.7, 5), matrix: M(0, 6.85, 0, 1, 1, 1, 0, 2.51, -1.26) },
    { geometry: upCone(0.52, 3.7, 5), matrix: M(0, 6.85, 0, 1, 1, 1, 0, 3.77, -1.26) },
    { geometry: upCone(0.52, 3.7, 5), matrix: M(0, 6.85, 0, 1, 1, 1, 0, 5.03, -1.26) },
    { geometry: upCone(0.52, 3.7, 5), matrix: M(0, 6.85, 0, 1, 1, 1, 0, 0.63, -1.26) }
  ],
  birch: [
    icoPart(2.2, 0, 7.25, 0, 1, 0.95, 1),
    icoPart(1.5, -1.0, 6.2, 0.4, 1, 0.9, 1, 0.5, 0.4, 0.2),
    icoPart(1.58, 1.1, 6.5, -0.2, 1, 0.9, 1, 0.2, 1.1, 0.5)
  ],
  giant: [
    icoPart(4.8, 0, 13.3, 0, 1, 0.8, 1),
    icoPart(3.2, -3.2, 11.7, 0.8, 1, 0.84, 1, 0.6, 1.2, 0.2),
    icoPart(3.4, 3.2, 12.1, -0.8, 1, 0.82, 1, 0.3, 0.5, 0.4),
    icoPart(2.7, 0.4, 15.7, 0.5, 1, 0.82, 1, 0.8, 0.9, 0.1)
  ],
  acacia: [
    icoPart(3.1, 0, 5.85, 0, 1, 0.3, 1),
    icoPart(1.95, -1.5, 6.2, 0.5, 1, 0.34, 1, 0.2, 0.5, 0.1),
    icoPart(1.8, 1.45, 6.05, -0.4, 1, 0.32, 1, 0.1, 1.2, 0.2)
  ],
  dead: [
    { geometry: upCone(0.24, 3.4, 5), matrix: M(0, 4.0, 0, 1, 1, 1, 0, 0, 0.72) },
    { geometry: upCone(0.22, 3.2, 5), matrix: M(0, 4.4, 0, 1, 1, 1, 0.75, 0.6, -0.8) },
    { geometry: upCone(0.18, 2.6, 5), matrix: M(0, 5.0, 0, 1, 1, 1, -0.65, 2.2, -0.35) }
  ],
  crystal: [
    { geometry: upCone(0.62, 5.4, 5), matrix: M(0, 0.2, 0, 1, 1, 1, 0, 0, 0.06) },
    { geometry: upCone(0.42, 3.6, 5), matrix: M(-0.55, 0.15, 0.2, 1, 1, 1, 0.1, 0.5, 0.45) },
    { geometry: upCone(0.46, 4.1, 5), matrix: M(0.62, 0.1, -0.25, 1, 1, 1, -0.15, 1.2, -0.42) }
  ]
};

const TREE_PARTS = {
  broadleaf: {
    trunk: mergeParts([{ geometry: new THREE.CylinderGeometry(0.42, 0.64, 5.7, 6), matrix: M(0, 2.85, 0) }]),
    canopy: mergeParts(FOLIAGE_KINDS.broadleaf)
  },
  pine: {
    trunk: mergeParts([{ geometry: new THREE.CylinderGeometry(0.24, 0.46, 4.9, 6), matrix: M(0, 2.45, 0) }]),
    canopy: mergeParts(FOLIAGE_KINDS.pine)
  },
  palm: {
    trunk: mergeParts([{ geometry: new THREE.CylinderGeometry(0.27, 0.5, 7.1, 7), matrix: M(0.1, 3.55, 0, 1, 1, 1, 0, 0, 0.09) }]),
    canopy: mergeParts(FOLIAGE_KINDS.palm)
  },
  birch: {
    trunk: mergeParts([{ geometry: new THREE.CylinderGeometry(0.21, 0.36, 6.5, 6), matrix: M(0, 3.25, 0) }]),
    canopy: mergeParts(FOLIAGE_KINDS.birch)
  },
  giant: {
    trunk: mergeParts([{ geometry: new THREE.CylinderGeometry(0.95, 1.5, 11.2, 8), matrix: M(0, 5.6, 0) }]),
    canopy: mergeParts(FOLIAGE_KINDS.giant)
  },
  acacia: {
    trunk: mergeParts([{ geometry: new THREE.CylinderGeometry(0.3, 0.52, 5.3, 6), matrix: M(0.08, 2.65, 0, 1, 1, 1, 0, 0, 0.08) }]),
    canopy: mergeParts(FOLIAGE_KINDS.acacia)
  },
  dead: {
    trunk: mergeParts([{ geometry: new THREE.CylinderGeometry(0.26, 0.52, 5.8, 6), matrix: M(0, 2.9, 0) }]),
    canopy: mergeParts(FOLIAGE_KINDS.dead)
  },
  crystal: {
    trunk: mergeParts([{ geometry: new THREE.CylinderGeometry(0.34, 0.52, 1.0, 6), matrix: M(0, 0.5, 0) }]),
    canopy: mergeParts(FOLIAGE_KINDS.crystal)
  }
};

// ----------------------------------------------------------- biome composition
const BIOMES = {
  nature: {
    weights: [['broadleaf', 0.44], ['birch', 0.3], ['pine', 0.26]], count: 420,
    colors: {
      broadleaf: { trunk: 0x61452c, leaf: 0x3b7f49 },
      birch: { trunk: 0xcdc9b8, leaf: 0x6b9c50 },
      pine: { trunk: 0x4d3a2a, leaf: 0x2c6049 }
    }
  },
  desert: {
    weights: [['palm', 0.56], ['acacia', 0.44]], count: 215,
    colors: {
      palm: { trunk: 0x8a633d, leaf: 0x5c8a49 },
      acacia: { trunk: 0x725132, leaf: 0x7f9a4e }
    }
  },
  jungle: {
    weights: [['giant', 0.32], ['palm', 0.3], ['broadleaf', 0.38]], count: 530,
    colors: {
      giant: { trunk: 0x5a422d, leaf: 0x2c6f40 },
      palm: { trunk: 0x7f5b37, leaf: 0x3a8949 },
      broadleaf: { trunk: 0x5a412b, leaf: 0x347545 }
    }
  },
  cliff: {
    weights: [['pine', 0.3], ['birch', 0.25], ['crystal', 0.25], ['broadleaf', 0.2]], count: 305,
    colors: {
      pine: { trunk: 0x514133, leaf: 0x366a5e },
      birch: { trunk: 0xc2c2b8, leaf: 0x78a38a },
      crystal: { trunk: 0x5f6e6c, leaf: 0x63d6cf, emissive: 0x1c8d94, emissiveIntensity: 0.85 },
      broadleaf: { trunk: 0x5a4a3b, leaf: 0x477c64 }
    }
  },
  ice: {
    weights: [['pine', 0.84], ['dead', 0.16]], count: 410,
    colors: {
      pine: { trunk: 0x47413e, leaf: 0xdfeef6 },
      dead: { trunk: 0x333a40, leaf: 0x3f4b52 }
    }
  },
  volcano: {
    weights: [['dead', 0.72], ['pine', 0.28]], count: 270,
    colors: {
      dead: { trunk: 0x2c2422, leaf: 0x392b28 },
      pine: { trunk: 0x2c2422, leaf: 0x43302b }
    }
  },
  storm: {
    weights: [['pine', 0.4], ['broadleaf', 0.32], ['birch', 0.16], ['dead', 0.12]], count: 560,
    colors: {
      pine: { trunk: 0x45372c, leaf: 0x2b5644 },
      broadleaf: { trunk: 0x4a3a2d, leaf: 0x316549 },
      birch: { trunk: 0xbcc0b3, leaf: 0x6a9274 },
      dead: { trunk: 0x34312d, leaf: 0x403c36 }
    }
  }
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted(weights, r) {
  let acc = 0;
  for (const [type, w] of weights) {
    acc += w;
    if (r <= acc) return type;
  }
  return weights[weights.length - 1][0];
}

function blockedByLocalCollider(wx, wz, margin) {
  for (const c of colliders) {
    if (wx > c.minX - margin && wx < c.maxX + margin && wz > c.minZ - margin && wz < c.maxZ + margin) return true;
  }
  return false;
}

export const forestStats = { trees: 0, meshes: 0, flowers: 0 };

function buildForestForIsland(island, islandIndex) {
  const biome = BIOMES[island.kind] || BIOMES.nature;
  const rng = mulberry32(1337 + islandIndex * 7919);
  const groups = new Map();
  for (const [type] of biome.weights) groups.set(type, []);
  const maxColliders = 70;
  let colliderCount = 0;
  let placed = 0;
  const wanted = biome.count;
  const maxTries = wanted * 9;

  for (let attempt = 0; attempt < maxTries && placed < wanted; attempt++) {
    const a = rng() * Math.PI * 2;
    const f = 0.5 + Math.sqrt(rng()) * 0.455;
    const wobble = 1 + 0.045 * Math.sin(a * 5 + islandIndex) * Math.sin(a * 3 + islandIndex * 0.8);
    const lx = Math.cos(a) * island.r * wobble * f;
    const lz = Math.sin(a) * island.r * 0.82 * wobble * f;

    // Let forests breathe: leave clearings and meadows instead of an even carpet.
    const clearing = Math.sin(lx * 0.021 + islandIndex * 1.3) + Math.cos(lz * 0.019 - 0.7) + Math.sin((lx + lz) * 0.011);
    const dense = island.kind === 'ice' || island.kind === 'volcano' ? -0.4 : -0.1;
    if (clearing < dense && rng() < 0.7) continue;

    const h = terrainHeightLocal(island, lx, lz);
    if (h < 0.72) continue;
    if (plateauDistance(island, lx, lz) < 1.25) continue;
    if (riverDistance(island, lx, lz) < 5.6) continue;

    if (island.kind === 'volcano' && island.volcano) {
      const vr = Math.hypot(lx - island.volcano.x, lz - island.volcano.z) / island.volcano.radius;
      if (vr < 0.3) continue;
    }
    const wx = island.x + lx, wz = island.z + lz;
    if (island.id === 'windrufer' && Math.abs(lx) < 14 && lz > 14) continue;
    if (island.id === 'windrufer' && lx > -14 && lx < 24 && lz > 54) continue;
    if (island.id === 'windrufer' && Math.hypot(lx + 40, lz + 8) < 18) continue;
    if (island.id === 'windrufer' && Math.hypot(lx + 12, lz + 35) < 11) continue;
    if (blockedByLocalCollider(wx, wz, 3.3)) continue;
    if (chests.some(c => Math.hypot(c.position.x - wx, c.position.z - wz) < 7)) continue;

    const type = pickWeighted(biome.weights, rng());
    const scale = 0.76 + rng() * 0.7;
    const rot = rng() * Math.PI * 2;
    groups.get(type).push({ x: lx, z: lz, y: h - 0.12, scale, rot, v: rng() });
    placed++;

    // Register physics only near the playable ring; distant forests stay lightweight.
    if (colliderCount < maxColliders && Math.hypot(lx, lz) < Math.min(island.r * 0.85, 195) && type !== 'giant') {
      const c = 0.55 * scale;
      colliders.push({ minX: wx - c, maxX: wx + c, minZ: wz - c, maxZ: wz + c, tag: 'forest-tree' });
      colliderCount++;
    }
  }

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (const [type, list] of groups) {
    if (!list.length) continue;
    const parts = TREE_PARTS[type];
    const style = biome.colors[type] || { trunk: 0x5a4028, leaf: 0x3b7f49 };

    const trunkMat = uniqueMat({ color: style.trunk, roughness: 0.94 });
    const trunkMesh = new THREE.InstancedMesh(parts.trunk, trunkMat, list.length);
    const canopyMat = uniqueMat({
      color: 0xffffff, roughness: 0.93, flatShading: true,
      emissive: style.emissive ?? 0x000000, emissiveIntensity: style.emissiveIntensity ?? 0
    });
    const canopyMesh = new THREE.InstancedMesh(parts.canopy, canopyMat, list.length);
    const baseColor = new THREE.Color(style.leaf);

    list.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);
      canopyMesh.setMatrixAt(i, dummy.matrix);
      color.copy(baseColor);
      const light = style.emissive ? (t.v - 0.5) * 0.12 : (t.v - 0.5) * 0.16;
      color.offsetHSL((t.v - 0.5) * 0.025, (t.v - 0.5) * 0.08, light);
      canopyMesh.setColorAt(i, color);
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyMesh.instanceMatrix.needsUpdate = true;
    if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
    trunkMesh.castShadow = false;
    trunkMesh.receiveShadow = false;
    canopyMesh.castShadow = false;
    canopyMesh.receiveShadow = false;
    trunkMesh.frustumCulled = false;
    canopyMesh.frustumCulled = false;
    trunkMesh.name = `${island.id}-${type}-trunks`;
    canopyMesh.name = `${island.id}-${type}-canopies`;
    island.group.add(trunkMesh, canopyMesh);
    forestStats.meshes += 2;
    forestStats.trees += list.length;
  }
}

function buildGroundCover(island, islandIndex) {
  if (island.kind === 'volcano' || island.kind === 'ice') return;
  const rng = mulberry32(771 + islandIndex * 131);
  const flowerColors = island.kind === 'desert'
    ? [0xf2d06b, 0xe8a04a, 0xd86a5a]
    : island.kind === 'cliff'
      ? [0x7fe0dc, 0xc5e8ff, 0xe9f7ff]
      : island.kind === 'jungle'
        ? [0xff7b6b, 0xffd166, 0xf29ac2, 0xffffff]
        : [0xffe066, 0xffffff, 0xf28ca8, 0x9ad0ff];
  const flowerCount = island.kind === 'desert' ? 90 : 190;
  const flowerGeo = new THREE.OctahedronGeometry(0.16, 0);
  const flowerMat = uniqueMat({ color: 0xffffff, roughness: 0.8, flatShading: true });
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  for (let i = 0; i < flowerCount * 8 && placed < flowerCount; i++) {
    const a = rng() * Math.PI * 2;
    const f = 0.46 + Math.sqrt(rng()) * 0.48;
    const lx = Math.cos(a) * island.r * f * 0.93;
    const lz = Math.sin(a) * island.r * 0.82 * f * 0.93;
    if (plateauDistance(island, lx, lz) < 1.16) continue;
    const h = terrainHeightLocal(island, lx, lz);
    if (h < 1.0) continue;
    if (island.kind === 'volcano' || riverDistance(island, lx, lz) < 3) continue;
    if (island.id === 'windrufer' && Math.abs(lx) < 10 && lz > 15) continue;
    if (island.id === 'windrufer' && lx > -14 && lx < 24 && lz > 54) continue;
    dummy.position.set(lx, h + 0.22 + rng() * 0.25, lz);
    dummy.rotation.set(rng(), rng() * 6, rng());
    const s = 0.7 + rng() * 0.9;
    dummy.scale.set(s, s * 0.55, s);
    dummy.updateMatrix();
    flowers.setMatrixAt(placed, dummy.matrix);
    color.setHex(flowerColors[Math.floor(rng() * flowerColors.length)]);
    flowers.setColorAt(placed, color);
    placed++;
  }
  flowers.count = placed;
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  flowers.frustumCulled = false;
  flowers.name = `${island.id}-flowers`;
  island.group.add(flowers);
  forestStats.flowers += placed;

  if (island.kind === 'desert') return;
  // Simple grass tufts give meadows a softer, less empty look.
  const grassCount = 320;
  const grassGeo = new THREE.ConeGeometry(0.22, 1.0, 4).translate(0, 0.5, 0);
  const grassMat = uniqueMat({ color: 0xffffff, roughness: 1, flatShading: true });
  const grass = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  const grassBase = island.kind === 'cliff' ? 0x6d9a7a : island.kind === 'jungle' ? 0x4f9245 : 0x6aa052;
  let grassPlaced = 0;
  for (let i = 0; i < grassCount * 7 && grassPlaced < grassCount; i++) {
    const a = rng() * Math.PI * 2;
    const f = 0.42 + Math.sqrt(rng()) * 0.5;
    const lx = Math.cos(a) * island.r * f * 0.93;
    const lz = Math.sin(a) * island.r * 0.82 * f * 0.93;
    if (plateauDistance(island, lx, lz) < 1.14) continue;
    const h = terrainHeightLocal(island, lx, lz);
    if (h < 0.85) continue;
    if (riverDistance(island, lx, lz) < 2.8) continue;
    if (island.id === 'windrufer' && Math.abs(lx) < 9 && lz > 15) continue;
    if (island.id === 'windrufer' && lx > -14 && lx < 24 && lz > 54) continue;
    dummy.position.set(lx, h, lz);
    dummy.rotation.set(0, rng() * 6, 0);
    const s = 0.8 + rng() * 1.1;
    dummy.scale.set(s, s * (0.8 + rng() * 0.9), s);
    dummy.updateMatrix();
    grass.setMatrixAt(grassPlaced, dummy.matrix);
    color.setHex(grassBase).offsetHSL((rng() - 0.5) * 0.03, (rng() - 0.5) * 0.1, (rng() - 0.5) * 0.14);
    grass.setColorAt(grassPlaced, color);
    grassPlaced++;
  }
  grass.count = grassPlaced;
  grass.instanceMatrix.needsUpdate = true;
  if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  grass.frustumCulled = false;
  grass.name = `${island.id}-grass`;
  island.group.add(grass);
}

export function buildForests() {
  islands.forEach((island, index) => {
    buildForestForIsland(island, index);
    buildGroundCover(island, index);
  });
}
