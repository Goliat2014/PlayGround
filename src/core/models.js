import * as THREE from 'three';

// Shared materials keep setup cheap and let NPCs / ships share GPU state.
const matCache = new Map();
export function mat(color, o = {}) {
  const key = `${color}|${o.roughness ?? 0.82}|${o.metalness ?? 0}|${o.emissive ?? 0}|${o.emissiveIntensity ?? 1}|${o.flatShading === false ? 0 : 1}|${o.opacity ?? 1}|${o.side ?? 0}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color, roughness: o.roughness ?? 0.82, metalness: o.metalness ?? 0,
      emissive: o.emissive ?? 0x000000, emissiveIntensity: o.emissiveIntensity ?? 1,
      flatShading: o.flatShading !== false, transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1,
      side: o.side ?? THREE.FrontSide,
    });
    matCache.set(key, m);
  }
  return m;
}
export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(0.5, 12, 9),
  sphereLo: new THREE.IcosahedronGeometry(0.5, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  cone: new THREE.ConeGeometry(0.5, 1, 10),
  capsule: new THREE.CapsuleGeometry(0.5, 0.5, 3, 8),
  torus: new THREE.TorusGeometry(0.5, 0.12, 6, 12),
  octa: new THREE.OctahedronGeometry(0.5, 0),
  dodeca: new THREE.DodecahedronGeometry(0.5, 0),
};
export function part(geo, material, sx, sy, sz, x, y, z) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m;
}
