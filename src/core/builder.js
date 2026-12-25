import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { prismGeometry } from './geo.js';

export function createWorldMaterials() {
  const S = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.86, metalness: o.metalness ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.emissiveIntensity ?? 1, side: o.side ?? THREE.FrontSide });
  return {
    stone: S(0x8e8a82), stoneDark: S(0x5c5954), stoneLight: S(0xd4ccba), stoneWarm: S(0xb4a58e),
    plaster: S(0xe9dfcb), plasterBlue: S(0xc4d1d5), plasterPink: S(0xdcc3ae), plasterSand: S(0xe4cfa4), plasterViolet: S(0xbfb7d9),
    wood: S(0x8f6039, { roughness: 0.9 }), woodDark: S(0x563823, { roughness: 0.9 }), woodLight: S(0xb88757, { roughness: 0.9 }), woodPale: S(0xd5b789, { roughness: 0.9 }),
    roofRed: S(0xa84736), roofBlue: S(0x375f80), roofBrown: S(0x6d4b34), roofTeal: S(0x2f7770), roofGray: S(0x5d636b), roofPurple: S(0x5b4a86), roofGold: S(0xc99a3f, { metalness: 0.3, roughness: 0.55 }), thatch: S(0xc6a255, { roughness: 1 }),
    metal: S(0x98a1a8, { metalness: 0.55, roughness: 0.45 }), metalDark: S(0x454b52, { metalness: 0.5, roughness: 0.5 }), gold: S(0xe4b64a, { metalness: 0.7, roughness: 0.32 }),
    glass: S(0x6fa9c2, { roughness: 0.25, metalness: 0.1, emissive: 0x234c63, emissiveIntensity: 0.4 }),
    lamp: S(0xffdf9e, { emissive: 0xffb44d, emissiveIntensity: 2.6, roughness: 0.4 }), fire: S(0xff9a3d, { emissive: 0xff5a1a, emissiveIntensity: 2.8, roughness: 0.5 }),
    ember: S(0xd8451e, { emissive: 0xd83a12, emissiveIntensity: 1.7 }), lava: S(0xff7a26, { emissive: 0xff5a14, emissiveIntensity: 2.1 }), water: S(0x3d9bb2, { roughness: 0.15, metalness: 0.25, emissive: 0x164a5a, emissiveIntensity: 0.4 }),
    rugRed: S(0x8e3235, { roughness: 1 }), rugBlue: S(0x2f4d76, { roughness: 1 }), rugGreen: S(0x3f6a4d, { roughness: 1 }), rugCream: S(0xd6c4a0, { roughness: 1 }),
    clothRed: S(0x96313a, { roughness: 0.95 }), clothBlue: S(0x315c8f, { roughness: 0.95 }), clothCream: S(0xe8dcc1, { roughness: 0.95 }), clothGreen: S(0x3f7450, { roughness: 0.95 }), clothPurple: S(0x654581, { roughness: 0.95 }), clothGold: S(0xd9aa4c, { roughness: 0.95 }),
    dark: S(0x222228, { roughness: 0.8 }), soil: S(0x5c4029, { roughness: 1 }), soilWet: S(0x3c291b, { roughness: 1 }), sand: S(0xd8c18a, { roughness: 1 }),
    bookRed: S(0x7b312d), bookBlue: S(0x2e466a), bookGreen: S(0x3c5c40), bookGold: S(0xc4963d, { metalness: 0.3 }), gem: S(0x42c8d8, { emissive: 0x1b8998, emissiveIntensity: 0.8, roughness: 0.3 }),
    leaves: S(0x3f7f3a, { roughness: 0.95 }), leavesLight: S(0x6aa54b, { roughness: 0.95 }), cropStem: S(0x7f9e40, { roughness: 0.95 }), flowerGold: S(0xf3c84a, { roughness: 0.8 }), flowerPink: S(0xef87a8, { roughness: 0.8 }), rope: S(0xb29566, { roughness: 1 }),
  };
}

// Batches boxes / cylinders / custom shapes by material and merges them into a handful of draw calls.
export class Builder {
  constructor() { this.buckets = new Map(); this.origin = new THREE.Matrix4(); this.local = new THREE.Matrix4(); }
  setOrigin(x, y, z, rot = 0) {
    this.origin.makeRotationY(rot); this.origin.setPosition(x, y, z); return this;
  }
  reset() { this.origin.identity(); return this; }
  _push(geom, matKey, lx, ly, lz, rx, ry, rz, sx, sy, sz) {
    const e = new THREE.Euler(rx, ry, rz, 'YXZ');
    this.local.compose(new THREE.Vector3(lx, ly, lz), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(sx, sy, sz));
    const m = new THREE.Matrix4().multiplyMatrices(this.origin, this.local);
    if (geom.index) { const ng = geom.toNonIndexed(); geom.dispose(); geom = ng; }
    for (const name of Object.keys(geom.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geom.deleteAttribute(name);
    if (!geom.attributes.normal) geom.computeVertexNormals();
    if (!geom.attributes.uv) geom.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geom.attributes.position.count * 2), 2));
    geom.applyMatrix4(m);
    if (!matKey) console.warn('builder: missing matKey', new Error().stack);
    if (!this.buckets.has(matKey)) this.buckets.set(matKey, []);
    this.buckets.get(matKey).push(geom);
  }
  addGeo(geom, matKey, lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { this._push(geom, matKey, lx, ly, lz, rx, ry, rz, sx, sy, sz); return this; }
  box(w, h, d, lx, ly, lz, matKey, ry = 0, rz = 0, rx = 0) { this._push(new THREE.BoxGeometry(w, h, d), matKey, lx, ly, lz, rx, ry, rz, 1, 1, 1); return this; }
  cyl(rt, rb, h, lx, ly, lz, matKey, seg = 8, rx = 0, rz = 0, ry = 0) { this._push(new THREE.CylinderGeometry(rt, rb, h, seg), matKey, lx, ly, lz, rx, ry, rz, 1, 1, 1); return this; }
  cone(r, h, lx, ly, lz, matKey, seg = 8, rx = 0, rz = 0, ry = 0) { this._push(new THREE.ConeGeometry(r, h, seg), matKey, lx, ly, lz, rx, ry, rz, 1, 1, 1); return this; }
  sphere(r, lx, ly, lz, matKey, sx = 1, sy = 1, sz = 1, seg = 9) { this._push(new THREE.SphereGeometry(r, seg, Math.max(5, seg - 2)), matKey, lx, ly, lz, 0, 0, 0, sx, sy, sz); return this; }
  prism(w, h, d, lx, ly, lz, matKey, ry = 0, rz = 0) { this._push(prismGeometry(w, h, d), matKey, lx, ly, lz, 0, ry, rz, 1, 1, 1); return this; }
  build(mats) {
    const group = new THREE.Group();
    for (const [key, list] of this.buckets) {
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      list.forEach(g => g.dispose());
      if (!merged) { console.warn('merge failed for', key); continue; }
      const material = mats[key] || mats.stone;
      const mesh = new THREE.Mesh(merged, material);
      const emissive = material.emissive && material.emissiveIntensity > 0.7;
      mesh.castShadow = !emissive; mesh.receiveShadow = true; mesh.name = `batch_${key}`;
      group.add(mesh);
    }
    this.buckets.clear();
    return group;
  }
}
