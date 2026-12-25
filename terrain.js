import {
  THREE, scene, mat, mesh, uniqueMat, addBox, clouds, colliders, chests
} from './core.js';

export const WATER_Y = -0.55;

export const islands = [
  {
    id: 'windrufer', x: 0, z: -42, r: 54, peak: 9, name: 'Windrufer-Bucht', kind: 'jungle',
    plateau: { x: 0, z: 0, rx: 37, rz: 31, y: 4.5, flat: 1.08, outer: 1.36 },
    riverWidth: 2.8,
    riverPoints: [[20, -36], [26, -29], [31, -18], [34, -4], [33, 10], [29, 22], [23, 33], [18, 40]]
  },
  {
    id: 'sonneninsel', x: -178, z: -190, r: 61, peak: 10, name: 'Sonneninsel', kind: 'desert',
    plateau: { x: 0, z: 0, rx: 22, rz: 18, y: 7.8, flat: 1.02, outer: 1.36 }
  },
  {
    id: 'nebeldschungel', x: 190, z: -310, r: 68, peak: 11, name: 'Nebeldschungel', kind: 'jungle',
    plateau: { x: 0, z: 0, rx: 24, rz: 19, y: 8.5, flat: 1.02, outer: 1.36 },
    riverWidth: 2.4,
    riverPoints: [[-22, -49], [-28, -38], [-34, -24], [-36, -6], [-33, 12], [-29, 28], [-22, 42], [-16, 51]]
  },
  {
    id: 'kristallriff', x: 330, z: 110, r: 55, peak: 10, name: 'Kristallriff', kind: 'cliff',
    plateau: { x: 0, z: 0, rx: 20, rz: 16, y: 7.6, flat: 1.02, outer: 1.36 }
  }
];

const smooth = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

function rawTerrainHeight(island, lx, lz) {
  const dx = lx / island.r;
  const dz = lz / (island.r * 0.82);
  const d = Math.hypot(dx, dz);
  if (d >= 1) return -2.2;
  let h = island.peak * Math.pow(Math.max(0, 1 - d), 0.62);
  const p = island.plateau;
  const ds = Math.hypot((lx - p.x) / p.rx, (lz - p.z) / p.rz);
  const plateauBlend = 1 - smooth(ds, p.flat, p.outer);
  h = lerp(h, p.y, plateauBlend);
  const shore = smooth(d, 0.84, 1.0);
  h -= shore * 1.7;
  return h;
}

export function terrainHeightLocal(island, lx, lz) {
  return rawTerrainHeight(island, lx, lz);
}

export function terrainHeightWorld(island, wx, wz) {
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

export const water = new THREE.Mesh(
  new THREE.PlaneGeometry(2200, 2200, 120, 120),
  new THREE.MeshStandardMaterial({ color: 0x1685a1, roughness: 0.32, metalness: 0.06 })
);
water.rotation.x = -Math.PI / 2;
water.position.y = WATER_Y;
water.receiveShadow = true;
scene.add(water);

const foliagePalettes = {
  jungle: [mat(0x2d6b3f, 1), mat(0x387a45, 1), mat(0x4b8a4b, 1)],
  desert: [mat(0x4f8042, 1), mat(0x5f8d4a, 1)],
  cliff: [mat(0x4b6a4d, 1), mat(0x5b7853, 1)]
};
for (const palette of Object.values(foliagePalettes)) {
  for (const material of palette) {
    material.flatShading = true;
    material.needsUpdate = true;
  }
}
const trunkMat = mat(0x6a472c, 0.95);
const palmTrunkMat = mat(0x805a36, 0.95);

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
  const m = mesh(g, material, parent, cast, false);
  return { curve, mesh: m };
}

export function addRiver(island, points, width) {
  const group = island.group;
  island.riverSamples = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoints(38).map(p => [p.x, p.z]);
  const bankMat = uniqueMat({ color: 0xbfae86, roughness: 1, side: THREE.DoubleSide });
  const riverMat = uniqueMat({
    color: 0x46b9c7, roughness: 0.18, metalness: 0.12, side: THREE.DoubleSide,
    transparent: true, opacity: 0.93, emissive: 0x0c4250, emissiveIntensity: 0.22
  });
  terrainRibbon(island, points, width * 1.85, bankMat, 0.08, 72, group);
  terrainRibbon(island, points, width, riverMat, 0.2, 72, group);
}

export function addDirtPath(island, points, width = 3, color = 0xbaa57b) {
  const pathMat = uniqueMat({ color, roughness: 1, side: THREE.DoubleSide });
  terrainRibbon(island, points, width, pathMat, 0.1, 32, island.group);
}

export function addTree(island, lx, lz, scale = 1, palm = false) {
  const base = terrainHeightLocal(island, lx, lz);
  if (base < 0.35) return;
  const group = island.group;
  const palette = foliagePalettes[island.kind] || foliagePalettes.jungle;
  if (palm) {
    const trunkH = 7.4 * scale;
    const trunk = mesh(new THREE.CylinderGeometry(0.34 * scale, 0.58 * scale, trunkH, 8), palmTrunkMat, group);
    trunk.position.set(lx, base + trunkH / 2, lz);
    trunk.rotation.z = 0.055;
    const crown = new THREE.Group();
    crown.position.set(lx - 0.18 * scale, base + trunkH + 0.05, lz);
    group.add(crown);
    for (let i = 0; i < 8; i++) {
      const geo = new THREE.ConeGeometry(1.05 * scale, 5.4 * scale, 4);
      geo.translate(0, 2.7 * scale, 0);
      const leaf = mesh(geo, palette[i % palette.length], crown);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = i * Math.PI / 4 + 0.2;
      leaf.rotation.x = 1.08 + (i % 3) * 0.12;
    }
    for (let i = 0; i < 3; i++) {
      const nut = mesh(new THREE.SphereGeometry(0.34 * scale, 8, 6), mat(0x5c3b24, 0.9), crown);
      nut.position.set(Math.cos(i * 2.1) * 0.5 * scale, -0.25 * scale, Math.sin(i * 2.1) * 0.5 * scale);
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
  const wx = island.x + lx, wz = island.z + lz;
  const c = 0.55 * scale;
  colliders.push({ minX: wx - c, maxX: wx + c, minZ: wz - c, maxZ: wz + c, tag: 'tree' });
}

export function addRock(island, lx, lz, scale = 1, addCollision = true) {
  const base = terrainHeightLocal(island, lx, lz);
  if (base < -0.2) return;
  const color = island.kind === 'desert' ? 0xb39a72 : island.kind === 'cliff' ? 0x7f8984 : 0x7b8178;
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
  if (base < 0.3) return;
  const palette = foliagePalettes[island.kind] || foliagePalettes.jungle;
  const bush = mesh(new THREE.IcosahedronGeometry(0.95 * scale, 0), palette[Math.abs(Math.round(lx * 3)) % palette.length], island.group);
  bush.position.set(lx, base + 0.58 * scale, lz);
  bush.scale.y = 0.7;
}

export function buildTerrainWorld() {
  islands.forEach((island, index) => {
    const group = new THREE.Group();
    group.position.set(island.x, 0, island.z);
    group.userData.island = island;
    scene.add(group);
    island.group = group;

    const segs = 128, rings = 34;
    const verts = [], colors = [], indices = [];
    const grass = new THREE.Color(island.kind === 'desert' ? 0xc9a566 : island.kind === 'cliff' ? 0x808d7f : 0x5d8a49);
    const sand = new THREE.Color(0xe0cb95);
    const tmp = new THREE.Color();
    for (let j = 0; j <= rings; j++) {
      const f = j / rings;
      for (let i = 0; i <= segs; i++) {
        const a = i / segs * Math.PI * 2;
        const wobble = 1 + 0.04 * Math.sin(a * 5 + index) * Math.sin(a * 3 + index * 0.8);
        const xx = Math.cos(a) * island.r * wobble * f;
        const zz = Math.sin(a) * island.r * 0.82 * wobble * f;
        verts.push(xx, terrainHeightLocal(island, xx, zz), zz);
        tmp.copy(grass).lerp(sand, smooth(f, 0.72, 0.93));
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
    const land = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), group, false, true);

    const rim = mesh(
      new THREE.CylinderGeometry(island.r * 1.09, island.r * 1.14, 0.28, 64),
      uniqueMat({ color: 0x79d0c5, roughness: 0.7, transparent: true, opacity: 0.55, depthWrite: false }),
      group, false, false
    );
    rim.position.y = WATER_Y - 0.02;
    rim.scale.z = 0.82;
    rim.renderOrder = 1;

    if (island.riverPoints) addRiver(island, island.riverPoints, island.riverWidth);
    island.land = land;
  });

  const cloudMat = uniqueMat({ color: 0xffffff, roughness: 1, emissive: 0x506a75, emissiveIntensity: 0.16 });
  for (let i = 0; i < 12; i++) {
    const group = new THREE.Group();
    const parts = 3 + (i % 3);
    for (let j = 0; j < parts; j++) {
      const r = 6 + ((i + j * 3) % 5) * 1.8;
      const puff = mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat, group, false, false);
      puff.position.set((j - parts / 2) * 8.5, ((j + i) % 2) * 2.4, ((j * 7 + i) % 5) - 2);
      puff.scale.y = 0.55;
    }
    group.position.set(-650 + ((i * 137) % 1300), 74 + (i % 4) * 9, -620 + ((i * 271) % 1240));
    scene.add(group);
    clouds.push({ group, speed: 2.2 + (i % 3) * 0.7 });
  }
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
    for (let i = 0; i < 90 && placed < 22; i++) {
      const a = i * 2.39996 + index * 0.7;
      const f = 0.63 + ((i * 13) % 7) * 0.04;
      const lx = Math.cos(a) * island.r * f * 0.94;
      const lz = Math.sin(a) * island.r * 0.82 * f * 0.94;
      if (plateauDistance(island, lx, lz) < 1.2) continue;
      if (terrainHeightLocal(island, lx, lz) < 0.65) continue;
      const wx = island.x + lx, wz = island.z + lz;
      if (nearCollider(wx, wz, 4.4)) continue;
      if (riverDistance(island, lx, lz) < 5.4) continue;
      if (chests.some(c => Math.hypot(c.position.x - wx, c.position.z - wz) < 6.5)) continue;
      if (island.id === 'windrufer' && Math.abs(lx) < 8.5 && lz > 18) continue;
      if (island.id === 'windrufer' && Math.hypot(lx + 12, lz + 35) < 11) continue;
      const palm = island.kind === 'desert' ? i % 3 !== 0 : island.kind === 'jungle' && i % 4 === 0;
      addTree(island, lx, lz, 0.88 + ((i * 5) % 4) * 0.085, palm);
      placed++;
    }

    let rocks = 0;
    for (let i = 0; i < 90 && rocks < (island.kind === 'cliff' ? 16 : 9); i++) {
      const a = i * 1.718 + index * 0.4;
      const f = 0.55 + ((i * 11) % 9) * 0.045;
      const lx = Math.cos(a) * island.r * f;
      const lz = Math.sin(a) * island.r * 0.82 * f;
      if (plateauDistance(island, lx, lz) < 1.34) continue;
      if (terrainHeightLocal(island, lx, lz) < 0.5) continue;
      const wx = island.x + lx, wz = island.z + lz;
      if (nearCollider(wx, wz, 3.4)) continue;
      if (riverDistance(island, lx, lz) < 4.6) continue;
      if (chests.some(c => Math.hypot(c.position.x - wx, c.position.z - wz) < 5.5)) continue;
      if (island.id === 'windrufer' && Math.abs(lx) < 8 && lz > 18) continue;
      addRock(island, lx, lz, 0.72 + ((i * 3) % 5) * 0.2);
      rocks++;
    }

    for (let i = 0; i < 16; i++) {
      const a = i * 2.05 + index;
      const lx = Math.cos(a) * p.rx * (0.92 + (i % 3) * 0.075);
      const lz = Math.sin(a) * p.rz * (0.9 + (i % 2) * 0.08);
      if (plateauDistance(island, lx, lz) < 1.1) continue;
      if (nearCollider(island.x + lx, island.z + lz, 2.1)) continue;
      if (riverDistance(island, lx, lz) < 3.8) continue;
      addBush(island, lx, lz, 0.7 + (i % 3) * 0.14);
    }
  });
}
