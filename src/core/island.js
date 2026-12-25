import * as THREE from 'three';
import { BIOMES, ISLAND_BY_ID } from '../data/islands.js';
import { ITEMS, FRUITS } from '../data/items.js';
import { NPCS, NAME_POOLS, LORE_LINES, ENEMIES, ANIMALS, QUESTS } from '../data/content.js';
import { buildTerrain, localToWorld, clamp, rng, hashStr, smoothstep, lerp } from './geo.js';
import { planIsland } from './layout.js';
import { Builder, createWorldMaterials } from './builder.js';
import { addBuilding, styleFor } from './settlement.js';
import { mat, GEO, part } from './models.js';
import { makeHumanoid, shadeHex } from './humanoid.js';
import { makeCreature } from './beasts.js';
import { treeGeometry, bushGeometry, herbGeometry, rockGeometry, driftwoodGeometry, clamGeometry, crystalGeometry, grassGeometry, treeTypeFor, TREE_COLLIDER_R, shade } from './veg.js';

const mats = createWorldMaterials();
export const DOCK_Y = 1.35;
const DOCK_HALF = 17.0;

const TREE_LABEL = { broadleaf: 'Broadleaf Tree', pine: 'Pine Tree', palm: 'Coconut Palm', acacia: 'Acacia Tree', dead: 'Dead Tree', cactus: 'Cactus', mangrove: 'Mangrove', redwood: 'Redwood', golden: 'Golden Tree', snowpine: 'Snow Pine' };

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function instMatrix(x, y, z, ry, s, sy = s) { _e.set(0, ry, 0); _q.setFromEuler(_e); _v.set(x, y, z); _s.set(s, sy, s); return new THREE.Matrix4().compose(_v, _q, _s); }

// ── Chest visual ─────────────────────────────────────────────────────────────
export function makeChestMesh(tier = 1, small = false) {
  const g = new THREE.Group();
  const k = small ? 0.7 : 1;
  const wood = mat(tier >= 4 ? 0x3b2a1e : 0x6a4527, { roughness: 0.85 });
  const trim = mat(tier >= 3 ? 0xd7aa4a : 0x9a8a66, { metalness: tier >= 3 ? 0.65 : 0.35, roughness: 0.42 });
  g.add(part(GEO.box, wood, 1.7, 0.82, 1.05, 0, 0.41, 0));
  for (const x of [-0.62, 0, 0.62]) g.add(part(GEO.box, trim, 0.12, 0.86, 1.09, x, 0.42, 0));
  g.add(part(GEO.box, trim, 1.74, 0.1, 0.08, 0, 0.58, 0.54));
  g.add(part(GEO.box, mat(0xf2cf6a, { metalness: 0.7, roughness: 0.3, emissive: 0xffb347, emissiveIntensity: 0.35 }), 0.24, 0.3, 0.1, 0, 0.62, 0.57));
  const glow = part(GEO.box, mat(0xffe09a, { emissive: 0xffb347, emissiveIntensity: 1.8 }), 1.45, 0.12, 0.8, 0, 0.8, 0);
  glow.visible = false; g.add(glow);
  const lid = new THREE.Group(); lid.position.set(0, 0.82, -0.525); g.add(lid);
  lid.add(part(GEO.box, wood, 1.7, 0.3, 1.05, 0, 0.15, 0.525));
  for (const x of [-0.62, 0, 0.62]) lid.add(part(GEO.box, trim, 0.12, 0.33, 1.09, x, 0.17, 0.525));
  lid.add(part(GEO.box, trim, 1.74, 0.09, 0.09, 0, 0.26, 1.05));
  g.scale.setScalar(k);
  g.userData.lid = lid; g.userData.glow = glow;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function buildIsland(meta) {
  const island = buildTerrain(meta);
  const plan = island.plan, pal = BIOMES[meta.biome];
  const B = new Builder();
  const group = new THREE.Group(); group.name = `island_${meta.id}`;
  const dyn = new THREE.Group(); dyn.name = 'dyn';
  const colliders = [], platforms = [], stations = [], anchors = {}, nodes = [], chests = [], fishing = [], fruitPickups = [];
  const buildings = [], farms = [], lights = [], props = [];
  const S = { island, colliders, platforms };
  const l2w = (lx, lz, rot = 0, ox = 0, oz = 0) => localToWorld(meta.x + ox, meta.z + oz, rot, lx, lz);
  const sampleLocal = (x, z) => island.sampleHeight(x, z);
  const worldH = (lx, lz) => sampleLocal(lx, lz);
  const rnd = rng(meta.seed * 7 + 13);
  const dir = plan.dir, a = plan.a;
  const addCollider = (x, z, hw, hd, rot = 0, kind = 'prop') => colliders.push({ x, z, hw, hd, rot, kind, islandId: meta.id });

  // ── Shore & dock ───────────────────────────────────────────────────────────
  let tShore = plan.harborAxisT + plan.padR * 1.1;
  for (let t = plan.harborAxisT + plan.padR * 1.05; t < island.R * 1.5; t += 1.2) {
    if (sampleLocal(dir.x * t, dir.z * t) >= 0.85) tShore = t;
  }
  const perp = plan.perp;
  const dockStartT = tShore - 2.6;
  const dockEndT = dockStartT + DOCK_HALF * 2;
  const dockC = { x: meta.x + dir.x * (dockStartT + DOCK_HALF), z: meta.z + dir.z * (dockStartT + DOCK_HALF) };
  platforms.push({ x: dockC.x, z: dockC.z, hw: 2.0, hd: DOCK_HALF, rot: a, y: DOCK_Y, kind: 'dock', islandId: meta.id });
  island.dock = { x: dockC.x, z: dockC.z, rot: a, hw: 2.0, hd: DOCK_HALF, y: DOCK_Y, startT: dockStartT, endT: dockEndT, endX: meta.x + dir.x * dockEndT, endZ: meta.z + dir.z * dockEndT, sideX: perp.x, sideZ: perp.z };
  // Build pier in local space: +Z runs out to sea from the landward centre.
  B.setOrigin(dockC.x, DOCK_Y, dockC.z, a);
  const NPL = Math.floor((DOCK_HALF * 2) / 1.28);
  for (let i = 0; i < NPL; i++) {
    const z = -DOCK_HALF + 0.64 + i * 1.28;
    B.box(3.9, 0.16, 1.17, 0, -0.09, z, i % 2 ? 'wood' : 'woodLight', 0, 0, 0);
  }
  B.box(0.26, 0.3, DOCK_HALF * 2, -1.55, -0.3, 0, 'woodDark'); B.box(0.26, 0.3, DOCK_HALF * 2, 1.55, -0.3, 0, 'woodDark');
  for (let z = -DOCK_HALF + 2; z <= DOCK_HALF; z += 5.2) {
    for (const x of [-1.82, 1.82]) {
      B.cyl(0.22, 0.26, 5.6, x, -2.9, z, 'woodDark', 7);
      B.cyl(0.24, 0.24, 0.12, x, 0.16, z, 'wood', 7);
    }
    B.box(3.9, 0.16, 0.22, 0, -0.42, z, 'woodDark');
  }
  // railings (both sides, with gaps for mooring)
  for (const side of [-1, 1]) {
    for (let z = -DOCK_HALF + 1.2; z < DOCK_HALF - 1; z += 2.2) {
      if (side === 1 && z > 6 && z < 14) continue;
      B.box(0.12, 1.0, 0.12, side * 1.86, 0.45, z, 'woodDark');
      B.box(0.1, 0.1, 2.2, side * 1.86, 0.86, z + 1.1, 'wood');
    }
  }
  // lanterns at intervals
  for (const [lx, lz, s] of [[-1.86, -DOCK_HALF + 1.5, 1], [1.86, -4.8, 1], [-1.86, 4.8, 1], [1.86, DOCK_HALF - 1.6, 1], [-1.86, DOCK_HALF - 1.6, 1]]) {
    B.cyl(0.11, 0.14, 2.5, lx, 1.25, lz, 'woodDark', 7);
    B.box(0.62, 0.1, 0.1, lx + (lx < 0 ? 0.26 : -0.26), 2.46, lz, 'woodDark');
    const nx = lx + (lx < 0 ? 0.5 : -0.5);
    B.box(0.28, 0.36, 0.28, nx, 2.2, lz, 'lamp');
    B.box(0.36, 0.07, 0.36, nx, 2.42, lz, 'metalDark'); B.box(0.32, 0.06, 0.32, nx, 1.99, lz, 'metalDark');
  }
  // crates & barrels near the landward end
  B.box(1.0, 0.9, 1.0, -1.15, 0.45, -DOCK_HALF + 1.3, 'woodLight'); B.box(1.05, 0.12, 1.05, -1.15, 0.7, -DOCK_HALF + 1.3, 'woodDark');
  B.box(0.9, 0.8, 0.9, -1.2, 1.3, -DOCK_HALF + 1.35, 'wood', 0.2);
  B.cyl(0.4, 0.46, 0.95, -1.2, 0.48, -DOCK_HALF + 2.5, 'woodDark', 9);
  B.box(0.85, 0.85, 0.85, 1.25, 0.42, -DOCK_HALF + 1.4, 'wood', -0.1);
  B.setOrigin(0, 0, 0, 0);
  anchors.dock = { x: meta.x + dir.x * (tShore - 1.6) + perp.x * 1.25, z: meta.z + dir.z * (tShore - 1.6) + perp.z * 1.25, y: DOCK_Y, heading: a + 0.4 };
  anchors.spawn = { x: meta.x + dir.x * (tShore - 4.2) + perp.x * -0.5, z: meta.z + dir.z * (tShore - 4.2) + perp.z * -0.5, y: DOCK_Y, heading: a + Math.PI };
  island.shipMoor = { x: meta.x + dir.x * (dockStartT + 26.5) + perp.x * 4.3, z: meta.z + dir.z * (dockStartT + 26.5) + perp.z * 4.3, yaw: a + 0.06, heading: a };

  // ── Buildings ──────────────────────────────────────────────────────────────
  const style = styleFor(meta);
  for (const pb of plan.buildings) {
    const bx = meta.x + pb.x, bz = meta.z + pb.z;
    const res = addBuilding(S, pb.type, bx, bz, plan.mainY, pb.rot, style, pb.index, B);
    res.plan = pb; buildings.push(res);
    for (const st of res.stations) stations.push(st);
  }

  // ── Plaza, fountain, market stalls ─────────────────────────────────────────
  const pcw = { x: meta.x + plan.pc.x, z: meta.z + plan.pc.z };
  B.setOrigin(pcw.x, plan.mainY, pcw.z, a);
  const PR = Math.min(10.5, plan.ringR * 0.52);
  B.cyl(PR, PR + 0.15, 0.1, 0, 0.04, 0, 'stoneWarm', 26);
  B.cyl(PR * 0.72, PR * 0.72, 0.12, 0, 0.055, 0, 'stoneLight', 22);
  B.cyl(PR * 0.52, PR * 0.52, 0.13, 0, 0.06, 0, 'stoneWarm', 18);
  // fountain / well
  const bigFountain = plan.tier === 'city' || plan.tier === 'town';
  B.cyl(2.5, 2.7, 0.75, 0, 0.37, 0, 'stoneLight', 16);
  B.cyl(2.2, 2.2, 0.16, 0, 0.8, 0, 'water', 16);
  B.cyl(0.5, 0.66, 2.6, 0, 1.55, 0, 'stoneLight', 10);
  if (bigFountain) {
    B.cyl(1.35, 1.0, 0.32, 0, 2.75, 0, 'stoneLight', 14); B.cyl(1.12, 1.12, 0.12, 0, 2.92, 0, 'water', 14);
    B.cyl(0.24, 0.34, 1.0, 0, 3.4, 0, 'stoneLight', 8); B.sphere(0.4, 0, 4.05, 0, 'gold', 1, 1.25, 1, 9);
    for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + 0.4; B.cyl(0.07, 0.1, 0.6, Math.sin(an) * 2.2, 0.95, Math.cos(an) * 2.2, 'gold', 6); B.sphere(0.17, Math.sin(an) * 2.2, 1.35, Math.cos(an) * 2.2, 'lamp', 1, 1.3, 1, 7); }
  } else {
    B.box(0.1, 0.1, 3.2, 0, 2.6, 0, 'woodDark'); B.box(3.0, 0.12, 0.14, 0, 2.6, 0, 'woodDark');
    for (const s of [-1, 1]) { B.box(0.1, 0.85, 0.1, s * 1.4, 2.2, 0, 'woodDark'); B.cyl(0.15, 0.17, 0.28, s * 1.4, 1.78, 0, 'wood', 7); }
    for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + 0.7; B.cyl(0.06, 0.1, 0.55, Math.sin(an) * 2.35, 1.05, Math.cos(an) * 2.35, 'woodDark', 6); B.sphere(0.16, Math.sin(an) * 2.35, 1.4, Math.cos(an) * 2.35, 'lamp', 1, 1.3, 1, 7); }
  }
  addCollider(pcw.x, pcw.z, 2.5, 2.5, 0, 'fountain');
  // lamp posts around plaza
  for (let i = 0; i < 4; i++) {
    const an = a + i * Math.PI / 2 + 0.78, rr = PR * 0.86;
    const lp = l2w(Math.sin(an) * rr, Math.cos(an) * rr, 0, plan.pc.x, plan.pc.z);
    B.setOrigin(lp.x, plan.mainY, lp.z, 0);
    B.cyl(0.2, 0.28, 0.3, 0, 0.15, 0, 'stoneDark', 8); B.cyl(0.09, 0.12, 3.3, 0, 1.9, 0, 'metalDark', 7);
    B.box(0.62, 0.08, 0.08, 0, 3.4, 0, 'metalDark');
    for (const s of [-1, 1]) { B.box(0.26, 0.34, 0.26, s * 0.32, 3.16, 0, 'lamp'); B.box(0.34, 0.06, 0.34, s * 0.32, 3.36, 0, 'metalDark'); }
    addCollider(lp.x, lp.z, 0.28, 0.28, 0, 'lamp');
  }
  // market stalls in the landward half of the plaza
  for (let i = 0; i < 3; i++) {
    const lx = -PR * 0.52 + i * PR * 0.52, lz = -PR * 0.38 - (i % 2) * 1.4;
    const sp = l2w(lx, lz, 0, plan.pc.x, plan.pc.z);
    B.setOrigin(sp.x, plan.mainY, sp.z, a + 0.25 * (i - 1));
    const cloth = ['clothRed', 'clothGold', 'clothBlue'][i % 3];
    B.box(2.9, 0.16, 1.15, 0, 1.02, 0, 'wood'); B.box(2.8, 0.8, 0.9, 0, 0.52, 0, 'woodDark');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.12, 2.45, 0.12, sx * 1.32, 1.22, sz * 0.5, 'woodDark');
    B.box(3.2, 0.1, 2.0, 0, 2.5, -0.1, cloth, 0, 0, 0.1); B.box(3.2, 0.1, 2.0, 0, 2.5, -0.1, 'clothCream', 0, 0, 0.1);
    B.box(2.4, 0.09, 0.6, 0, 2.47, 0.85, cloth, 0, 0, 0.22);
    for (let k = 0; k < 4; k++) { B.sphere(0.17 + (k % 2) * 0.05, -0.9 + k * 0.6, 1.2, 0.05 + (k % 2) * 0.22, ['clothRed', 'clothGold', 'clothGreen', 'plasterSand'][(k + i) % 4], 1, 0.9, 1, 7); }
    B.cyl(0.26, 0.3, 0.5, 1.0, 1.35, -0.25, 'woodDark', 8);
    addCollider(sp.x, sp.z, 1.5, 0.65, a + 0.25 * (i - 1), 'stall');
  }
  anchors.plaza = { ...l2w(4.4, 3.1, 0, plan.pc.x, plan.pc.z), y: plan.mainY, heading: a + Math.PI + 0.35 };
  anchors.market = { ...l2w(-PR * 0.52, -PR * 0.38 + 2.2, 0, plan.pc.x, plan.pc.z), y: plan.mainY, heading: a };
  B.setOrigin(0, 0, 0, 0);

  // ── Campfire (always available) ────────────────────────────────────────────
  const campW = { x: meta.x + plan.camp.x, z: meta.z + plan.camp.z };
  const campY = sampleLocal(plan.camp.x, plan.camp.z);
  const campRot = a + 1.75;
  B.setOrigin(campW.x, campY, campW.z, campRot);
  for (let i = 0; i < 9; i++) { const an = i / 9 * Math.PI * 2; B.sphere(0.27, Math.sin(an) * 0.95, 0.15, Math.cos(an) * 0.95, i % 2 ? 'stone' : 'stoneDark', 1, 0.75, 1, 7); }
  for (let i = 0; i < 4; i++) { const an = i * 1.57 + 0.3; B.cyl(0.13, 0.16, 1.35, Math.sin(an) * 0.2, 0.32, Math.cos(an) * 0.2, 'woodDark', 6, Math.PI / 2 - 0.35, 0, an + 0.3); }
  B.cone(0.42, 1.05, 0, 0.72, 0, 'fire', 7); B.cone(0.26, 0.75, 0.12, 0.75, 0.08, 'lamp', 6);
  B.cyl(0.06, 0.07, 1.8, 0.86, 0.9, 0.2, 'woodDark', 6); B.box(1.3, 0.07, 0.07, 0.72, 1.68, 0.2, 'woodDark');
  B.cyl(0.32, 0.26, 0.44, 0.42, 1.16, 0.2, 'metalDark', 9); B.sphere(0.24, 0.42, 1.4, 0.2, 'metal', 1, 0.5, 1, 8);
  for (const s of [-1, 1]) { B.cyl(0.28, 0.28, 2.1, 2.0 + s * 0.6, 0.34, 1.2, 'wood', 8, 0, Math.PI / 2); B.cyl(0.26, 0.26, 0.08, 2.0 + s * 0.6, 0.34, 2.26, 'woodDark', 8, 0, Math.PI / 2); }
  // simple A-frame tent behind the fire
  for (const s of [-1, 1]) { B.box(0.14, 3.3, 0.14, s * 1.35, 1.45, -3.2, 'woodDark', 0, s * 0.66); }
  B.box(2.95, 0.12, 3.5, 0, 2.3, -3.2, 'clothCream', 0, 0, 0); B.box(3.0, 0.1, 3.2, 0, 2.0, -3.25, 'clothRed', 0, 0, 0.46); B.box(3.0, 0.1, 3.2, 0, 2.0, -3.15, 'clothRed', 0, 0, -0.49);
  addCollider(campW.x, campW.z, 1.0, 1.0, 0, 'campfire');
  B.setOrigin(0, 0, 0, 0);
  anchors.camp = { ...l2w(1.95, 1.75, campRot, plan.camp.x, plan.camp.z), y: campY, heading: campRot - 1.1 };
  stations.push({ type: 'station', station: 'campfire', label: 'Campfire', x: campW.x, y: campY, z: campW.z, r: 3.2, islandId: meta.id });
  lights.push({ x: campW.x, y: campY + 1.2, z: campW.z, color: 0xff9a3d, size: 4.5, kind: 'fire' });

  // ── Lighthouse ─────────────────────────────────────────────────────────────
  const lw = { x: meta.x + plan.light.x, z: meta.z + plan.light.z, y: plan.light.y };
  B.setOrigin(lw.x, lw.y, lw.z, plan.light.angle);
  B.cyl(3.0, 3.6, 0.5, 0, 0.25, 0, 'stoneDark', 14); B.cyl(2.5, 3.0, 1.1, 0, 1.05, 0, 'stoneLight', 14);
  const towerH = 11.5;
  for (let i = 0; i < 6; i++) { const rt = 2.05 - i * 0.13, rb = 2.2 - i * 0.13, y = 1.6 + i * (towerH / 6) + towerH / 12; B.cyl(rt, rb, towerH / 6, 0, y, 0, i % 2 ? 'stoneLight' : (meta.faction === 'navy' ? 'plasterBlue' : 'stone'), 12); }
  B.box(1.05, 2.15, 0.3, 0, 2.4, 2.42, 'woodDark'); B.box(0.72, 1.85, 0.22, 0, 2.25, 2.5, 'wood');
  for (const yy of [5.2, 8.4]) { B.box(0.55, 0.85, 0.2, 0, yy, 2.25 - yy * 0.075, 'glass'); B.box(0.78, 0.1, 0.24, 0, yy - 0.48, 2.28 - yy * 0.075, 'woodDark'); }
  B.cyl(2.85, 2.5, 0.28, 0, 13.25, 0, 'stoneDark', 14); B.cyl(2.65, 2.65, 0.12, 0, 13.42, 0, 'stoneLight', 14);
  for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; B.cyl(0.06, 0.06, 0.85, Math.sin(an) * 2.6, 13.85, Math.cos(an) * 2.6, 'metalDark', 5); }
  B.cyl(2.62, 2.62, 0.08, 0, 14.28, 0, 'metalDark', 14, 0.1);
  B.cyl(1.25, 1.25, 1.9, 0, 14.35, 0, 'glass', 12); B.cyl(1.35, 1.35, 2.1, 0, 14.35, 0, 'lamp', 12);
  for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; B.cyl(0.07, 0.07, 2.05, Math.sin(an) * 1.3, 14.35, Math.cos(an) * 1.3, 'metalDark', 5); }
  B.cone(1.7, 2.0, 0, 16.3, 0, 'roofRed', 12); B.cyl(0.1, 0.14, 0.9, 0, 17.65, 0, 'metalDark', 6); B.sphere(0.22, 0, 18.15, 0, 'gold', 1, 1, 1, 7);
  addCollider(lw.x, lw.z, 2.4, 2.4, 0, 'lighthouse');
  B.setOrigin(0, 0, 0, 0);
  anchors.lighthouse = { ...l2w(0, 4.6, plan.light.angle, plan.light.x, plan.light.z), y: plan.light.y, heading: plan.light.angle + Math.PI };
  lights.push({ x: lw.x, y: lw.y + 14.4, z: lw.z, color: 0xffe2a0, size: 9, kind: 'lighthouse' });

  // ── POI: shrine, altar and boss arena ──────────────────────────────────────
  const pw = { x: meta.x + plan.poi.x, z: meta.z + plan.poi.z, y: plan.poi.y };
  const poiRot = plan.poi.angle;
  B.setOrigin(pw.x, pw.y, pw.z, poiRot);
  const celestial = meta.id === 'elysian_fields', drowned = meta.id === 'drowned_cathedral';
  const stoneA = celestial ? 'stoneLight' : drowned ? 'stoneDark' : 'stone';
  const stoneB = celestial ? 'plaster' : drowned ? 'stone' : 'stoneDark';
  B.cyl(7.2, 7.6, 0.16, 0, 0.06, 0, stoneA, 22); B.cyl(4.9, 5.1, 0.14, 0, 0.16, 0, stoneB, 18);
  B.cyl(1.25, 1.25, 0.1, 0, 0.24, 0, celestial ? 'gold' : 'gold', 16);
  for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; const r = 5.9; B.box(0.12, 0.04, 1.3, Math.sin(an) * r, 0.15, Math.cos(an) * r, 'gold', an); B.cyl(0.4, 0.4, 0.05, Math.sin(an + 0.35) * 5.9, 0.15, Math.cos(an + 0.35) * 5.9, celestial ? 'lamp' : 'gem', 6); }
  // ring of pillars, some broken
  for (let i = 0; i < 7; i++) {
    const an = i / 7 * Math.PI * 2 + 0.22, r = 9.4, px = Math.sin(an) * r, pz = Math.cos(an) * r;
    const h = i === 2 || i === 5 ? 3.2 : (i === 1 ? 5.6 : 7.6);
    B.box(1.5, 0.5, 1.5, px, 0.25, pz, stoneA); B.box(1.25, 0.3, 1.25, px, 0.64, pz, stoneB);
    B.cyl(0.52, 0.62, h, px, 0.78 + h / 2, pz, stoneA, 10);
    if (h > 6) { B.box(1.3, 0.34, 1.3, px, h + 0.95, pz, stoneB); B.cyl(0.32, 0.5, 0.55, px, h + 1.4, pz, stoneB, 8); if (i % 2) B.sphere(0.26, px, h + 1.86, pz, 'gem', 1, 1.2, 1, 8); }
    else { B.cyl(0.42, 0.58, 0.5, px + 0.5, 0.96, pz + 0.3, stoneA, 7, 0.6, 0.5); }
    addCollider(meta.x + plan.poi.x + px, meta.z + plan.poi.z + pz, 0.72, 0.72, 0, 'pillar');
  }
  // braziers
  for (const s of [-1, 1]) {
    const bx = s * 3.9, bz = 3.2;
    B.cyl(0.55, 0.75, 0.75, bx, 0.45, bz, 'stoneDark', 8); B.cyl(0.08, 0.16, 1.1, bx, 1.25, bz, 'metalDark', 6); B.cyl(0.62, 0.36, 0.42, bx, 1.95, bz, 'metalDark', 9);
    B.cone(0.42, 0.95, bx, 2.5, bz, 'fire', 7); B.cone(0.22, 0.6, bx, 2.5, bz, 'lamp', 6);
    lights.push({ x: meta.x + plan.poi.x + Math.sin(poiRot) * bz + Math.cos(poiRot) * bx, y: pw.y + 2.5, z: meta.z + plan.poi.z + Math.cos(poiRot) * bz - Math.sin(poiRot) * bx, color: 0xffa347, size: 5.5, kind: 'fire' });
  }
  if (celestial) {
    // Tide Altar: a grand white-and-gold plinth with floating tide stone
    B.box(3.4, 0.6, 2.1, 0, 0.62, -2.6, stoneA); B.box(2.6, 0.7, 1.5, 0, 1.25, -2.6, stoneB);
    B.box(3.0, 0.16, 1.9, 0, 1.68, -2.6, 'gold'); B.box(1.2, 0.2, 0.9, 0, 1.86, -2.6, 'clothCream');
    B.sphere(0.46, 0, 2.75, -2.6, 'gem', 1, 1.25, 1, 10); B.sphere(0.3, 0, 2.75, -2.6, 'lamp', 1, 1.25, 1, 9);
    for (const s of [-1, 1]) { B.cyl(0.3, 0.42, 3.0, s * 2.4, 1.6, -2.2, stoneA, 10); B.sphere(0.28, s * 2.4, 3.25, -2.2, 'lamp', 1, 1.3, 1, 8); }
    for (let k = 0; k < 3; k++) { const an = k / 3 * Math.PI * 2; B.cone(0.3, 0.7, Math.sin(an) * 0.9, 2.0, -2.6 + Math.cos(an) * 0.5, 'gold', 5); }
    addCollider(pw.x - Math.sin(poiRot) * 2.6, pw.z - Math.cos(poiRot) * 2.6, 1.75, 1.1, poiRot, 'altar');
    anchors.altar = { ...l2w(0, -0.7, poiRot, plan.poi.x, plan.poi.z), y: pw.y + 0.2, heading: poiRot + Math.PI };
    island.altar = { x: meta.x + plan.poi.x - Math.sin(poiRot) * 2.6, y: pw.y + 1.3, z: meta.z + plan.poi.z - Math.cos(poiRot) * 2.6, r: 4.2 };
  } else {
    // generic ancient obelisk / idol / fane
    const h = meta.boss ? 5.5 : 3.6;
    B.box(1.7, 0.6, 1.7, 0, 0.45, -4.2, stoneA); B.cyl(0.55, 0.85, h, 0, 0.75 + h / 2, -4.2, stoneA, 4, 0, 0, Math.PI / 4); B.cone(0.95, 1.2, 0, 0.75 + h + 0.6, -4.2, stoneB, 4, 0, 0, Math.PI / 4);
    B.sphere(0.24, 0, 0.75 + h * 0.72, -3.55, 'gem', 1, 1.2, 1, 8);
    addCollider(meta.x + plan.poi.x - Math.sin(poiRot) * 4.2, meta.z + plan.poi.z - Math.cos(poiRot) * 4.2, 1.0, 1.0, poiRot, 'obelisk');
  }
  B.setOrigin(0, 0, 0, 0);
  const poiChestPos = l2w(-4.6, -3.4, poiRot, plan.poi.x, plan.poi.z);
  const bossPos = { x: pw.x, y: pw.y + 0.3, z: pw.z };

  // ── Farm (Port Aurora & Sunpetal Meadows) ──────────────────────────────────
  if (plan.farm) {
    const f = plan.farm, fw = { x: meta.x + f.x, z: meta.z + f.z, y: f.y, rot: f.rot };
    B.setOrigin(fw.x, fw.y, fw.z, f.rot);
    // fence
    for (let i = -5; i <= 5; i++) {
      const px = i * 1.15;
      for (const pz of [-6.2, 6.2]) {
        if (pz === 6.2 && Math.abs(px) < 1.6) continue;
        B.box(0.22, 1.45, 0.22, px, 0.72, pz, 'woodDark'); B.box(0.3, 0.12, 0.3, px, 1.5, pz, 'wood');
      }
      if (Math.abs(px) > 1.5 || true) { B.box(0.08, 0.14, 12.4, px, 0.55, 0, 'woodLight'); B.box(0.08, 0.14, 12.4, px, 1.05, 0, 'woodLight'); }
    }
    for (const sx of [-5.75, 5.75]) for (let i = -5; i <= 5; i++) B.box(0.22, 1.45, 0.22, sx, 0.72, i * 1.24, 'woodDark');
    for (let i = 0; i < 5; i++) { const zz = -5.6 + i * 2.8; for (const sx of [-5.75, 5.75]) { B.box(0.08, 0.14, 2.8, sx, 0.55, zz + 1.4, 'woodLight'); B.box(0.08, 0.14, 2.8, sx, 1.05, zz + 1.4, 'woodLight'); } }
    // gate posts
    for (const sx of [-1.7, 1.7]) { B.box(0.36, 2.5, 0.36, sx, 1.25, 6.2, 'woodDark'); B.sphere(0.24, sx, 2.62, 6.2, 'wood', 1, 1, 1, 7); }
    B.box(4.0, 0.28, 0.28, 0, 2.42, 6.2, 'woodDark');
    // fence colliders
    addCollider(fw.x, fw.z, 0.2, 6.3, f.rot, 'fence');
    const left = l2w(-5.9, 0, f.rot, f.x, f.z), right = l2w(5.9, 0, f.rot, f.x, f.z);
    addCollider(left.x, left.z, 0.2, 6.3, f.rot, 'fence'); addCollider(right.x, right.z, 0.2, 6.3, f.rot, 'fence');
    for (const s of [-1, 1]) { const fp = l2w(s * 3.75, 6.2, f.rot, f.x, f.z); addCollider(fp.x, fp.z, 2.15, 0.2, f.rot, 'fence'); }
    // produce stall outside the gate
    B.setOrigin(...(() => { const sp = l2w(5.2, 8.3, f.rot, f.x, f.z); return [sp.x, f.y, sp.z, f.rot + 0.1]; })());
    B.box(2.6, 0.15, 1.05, 0, 1.0, 0, 'wood'); B.box(2.5, 0.8, 0.85, 0, 0.51, 0, 'woodDark');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.12, 2.35, 0.12, sx * 1.2, 1.17, sz * 0.45, 'woodDark');
    B.box(3.0, 0.1, 1.75, 0, 2.4, -0.08, 'clothGold', 0, 0, 0.09);
    for (let k = 0; k < 4; k++) { B.sphere(0.22, -0.8 + k * 0.55, 1.28, 0.08, k % 2 ? 'flowerGold' : 'cropStem', 1, 0.9, 1, 7); }
    B.box(1.0, 0.5, 0.9, 1.9, 0.25, -0.6, 'woodLight'); B.sphere(0.26, 1.9, 0.65, -0.6, 'flowerGold', 1, 0.85, 1, 7);
    B.setOrigin(0, 0, 0, 0);
    // scarecrow
    B.setOrigin(fw.x, fw.y, fw.z, f.rot);
    B.cyl(0.09, 0.11, 2.3, -3.9, 1.15, -4.6, 'woodDark', 6); B.box(2.1, 0.12, 0.12, -3.9, 1.75, -4.6, 'woodDark');
    B.box(1.0, 0.95, 0.5, -3.9, 1.62, -4.6, 'clothRed'); B.sphere(0.36, -3.9, 2.35, -4.6, 'clothCream', 1, 1.05, 1, 8);
    B.cone(0.62, 0.6, -3.9, 2.85, -4.6, 'straw' in mats ? 'thatch' : 'wood', 8);
    B.setOrigin(0, 0, 0, 0);
    // dynamic plots
    const plotLocal = [[-2.6, -3.4], [2.6, -3.4], [-2.6, -0.4], [2.6, -0.4], [-2.6, 2.6], [2.6, 2.6]];
    const plotW = 4.0, plotD = 2.5;
    B.setOrigin(fw.x, fw.y, fw.z, f.rot);
    const soilMatBase = new THREE.MeshStandardMaterial({ color: 0x6f5a3e, roughness: 1 });
    for (const [lx, lz] of plotLocal) {
      B.box(plotW + 0.24, 0.2, plotD + 0.24, lx, 0.1, lz, 'woodDark');
      B.box(plotW, 0.1, plotD, lx, 0.19, lz, 'wood');
    }
    B.setOrigin(0, 0, 0, 0);
    const plots = [];
    plotLocal.forEach(([lx, lz], i) => {
      const wp = l2w(lx, lz, f.rot, f.x, f.z);
      const soil = new THREE.Mesh(new THREE.BoxGeometry(plotW - 0.24, 0.22, plotD - 0.24), soilMatBase.clone());
      soil.position.set(wp.x, f.y + 0.27, wp.z); soil.rotation.y = f.rot; soil.receiveShadow = true; dyn.add(soil);
      const furrows = new THREE.Group(); furrows.position.copy(soil.position); furrows.rotation.y = f.rot;
      for (let k = 0; k < 4; k++) { const fm = new THREE.Mesh(new THREE.BoxGeometry(plotW - 0.5, 0.06, 0.16), mat(0x3b2817, { roughness: 1 })); fm.position.set(0, 0.12, -0.75 + k * 0.5); furrows.add(fm); }
      furrows.visible = false; dyn.add(furrows);
      const crop = new THREE.Group(); crop.position.set(wp.x, f.y + 0.38, wp.z); crop.rotation.y = f.rot; crop.visible = false; dyn.add(crop);
      const stemMat = mat(0x6f9c3c, { roughness: 0.9 }), petalMat = mat(0xf7c843, { roughness: 0.75, emissive: 0x6b4a00, emissiveIntensity: 0.25 });
      for (let c = 0; c < 6; c++) {
        const cx = -1.35 + (c % 3) * 1.35, cz = -0.5 + Math.floor(c / 3) * 1.0;
        const stem = new THREE.Mesh(GEO.cyl, stemMat); stem.position.set(cx, 0.42, cz); stem.scale.set(0.09, 0.84, 0.09); stem.castShadow = true; crop.add(stem);
        const head = new THREE.Group(); head.position.set(cx, 0.92, cz); crop.add(head);
        const core = new THREE.Mesh(GEO.sphere, mat(0x7a4a22)); core.scale.setScalar(0.26); head.add(core);
        for (let p = 0; p < 6; p++) { const an = p / 6 * Math.PI * 2; const petal = new THREE.Mesh(GEO.sphere, petalMat); petal.position.set(Math.sin(an) * 0.32, 0.04, Math.cos(an) * 0.32); petal.scale.set(0.26, 0.1, 0.42); petal.rotation.y = an; petal.castShadow = true; head.add(petal); }
        const leaf = new THREE.Mesh(GEO.box, stemMat); leaf.position.set(cx + 0.22, 0.35, cz + 0.06); leaf.scale.set(0.42, 0.07, 0.2); leaf.rotation.z = 0.4; leaf.rotation.y = c; crop.add(leaf);
      }
      const rec = { id: `plot_${i}`, index: i, x: wp.x, z: wp.z, lx, lz, y: f.y, rot: f.rot, state: 'wild', growth: 0, soil, furrows, crop, r: 2.6 };
      plots.push(rec);
    });
    farms.push({ x: fw.x, z: fw.z, y: fw.y, rot: f.rot, plots });
    const maeP = l2w(3.05, 7.6, f.rot, f.x, f.z);
    anchors.farm = { x: maeP.x, z: maeP.z, y: f.y, heading: f.rot + Math.PI + 0.25 };
  }

  // ── Chests ─────────────────────────────────────────────────────────────────
  const addChest = (id, x, y, z, rot, tier, label) => {
    const g = makeChestMesh(tier); g.position.set(x, y, z); g.rotation.y = rot; dyn.add(g);
    const ch = { id: `${meta.id}:${id}`, localId: id, kind: 'chest', label: label || 'Treasure Chest', x, y, z, rot, r: 3.3, tier, group: g, lid: g.userData.lid, glow: g.userData.glow, opened: false, openedAt: 0 };
    chests.push(ch); return ch;
  };
  addChest('poi', poiChestPos.x, pw.y + 0.16, poiChestPos.z, poiRot + Math.PI, Math.min(5, meta.danger + 1), 'Ancient Chest');
  const lightChestP = l2w(3.6, 2.4, plan.light.angle, plan.light.x, plan.light.z);
  addChest('lighthouse', lightChestP.x, plan.light.y + 0.02, lightChestP.z, plan.light.angle + 2.2, Math.min(5, meta.danger), 'Keeper\'s Chest');
  const tavern = buildings.find(b => b.type === 'tavern');
  if (tavern) {
    const p = localToWorld(tavern.x, tavern.z, tavern.rot, tavern.dims.w / 2 - 1.4, -tavern.dims.d / 2 - 1.2);
    addChest('tavern', p.x, tavern.y + 0.03, p.z, tavern.rot + Math.PI * 0.6, Math.min(5, meta.danger), 'Smuggler\'s Chest');
  } else {
    const p = l2w(-3.4, -4.8, 0, plan.pc.x, plan.pc.z);
    addChest('cache', p.x, plan.mainY, p.z, plan.poi.angle, Math.min(5, meta.danger), 'Castaway\'s Chest');
  }

  // ── Devil fruit pickup ─────────────────────────────────────────────────────
  const fh = hashStr(`fruit:${meta.id}`);
  const fruitList = Object.keys(FRUITS);
  if ((fh % 100) < 45 || meta.id === 'isla_perdida' || meta.id === 'sunpetal_meadows' || meta.id === 'drowned_cathedral' || meta.id === 'obsidian_spire' || meta.id === 'elysian_fields') {
    const fruitId = fruitList[fh % fruitList.length];
    const fdef = FRUITS[fruitId];
    const fp = l2w(-2.6, -2.0, poiRot, plan.poi.x, plan.poi.z);
    const g = new THREE.Group(); g.position.set(fp.x, pw.y + 0.9, fp.z);
    const col = new THREE.Color(fdef.color).getHex();
    const bodyMat = mat(col, { roughness: 0.35, emissive: col, emissiveIntensity: 0.7 });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), bodyMat); orb.castShadow = true; g.add(orb);
    const swirlMat = mat(0x2c1f33, { roughness: 0.5 });
    for (let s = 0; s < 3; s++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.035, 6, 20), swirlMat); ring.rotation.set(s * 1.05, s * 0.7, s * 0.5); g.add(ring); }
    const stem = new THREE.Mesh(GEO.cyl, mat(0x5a3f26)); stem.scale.set(0.12, 0.34, 0.12); stem.position.y = 0.5; stem.rotation.z = 0.4; g.add(stem);
    dyn.add(g);
    fruitPickups.push({ id: `${meta.id}:fruit`, kind: 'fruit', fruitId, x: fp.x, y: pw.y, z: fp.z, group: g, baseY: pw.y + 0.9, taken: false, r: 2.4, label: fdef.name });
  }

  // ── Fishing spots ──────────────────────────────────────────────────────────
  const shoreAtAngle = (angle, minH = 0.4) => {
    for (let rr = island.R * 1.42; rr > island.R * 0.3; rr -= 1.2) {
      const x = Math.sin(angle) * rr, z = Math.cos(angle) * rr;
      if (sampleLocal(x, z) >= minH) return { x, z, r: rr };
    }
    return null;
  };
  island.shoreAtAngle = shoreAtAngle;
  const fishOffsets = [-0.3, -0.18, 0.18, 0.32, -1.15, 1.2, 2.35];
  for (const off of fishOffsets) {
    const ang = a + off; const sp = shoreAtAngle(ang, 0.35); if (!sp) continue;
    // step a little further out so the bobber floats at the surf line
    let rr = sp.r; for (let k = 0; k < 14; k++) { rr += 0.6; if (sampleLocal(Math.sin(ang) * rr, Math.cos(ang) * rr) < 0.2) break; }
    rr += 1.2;
    const wx = meta.x + Math.sin(ang) * rr, wz = meta.z + Math.cos(ang) * rr;
    const g = new THREE.Group(); g.position.set(wx, 0.14, wz);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 20), ringMat); ring.rotation.x = -Math.PI / 2; g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.03, 22), ringMat.clone()); ring2.rotation.x = -Math.PI / 2; g.add(ring2);
    const bob = new THREE.Mesh(GEO.sphere, mat(0xe8483f, { roughness: 0.5 })); bob.scale.set(0.18, 0.24, 0.18); bob.position.y = 0.14; g.add(bob);
    const cap = new THREE.Mesh(GEO.sphere, mat(0xf5f2ea, { roughness: 0.5 })); cap.scale.set(0.19, 0.12, 0.19); cap.position.y = 0.24; g.add(cap);
    dyn.add(g);
    fishing.push({ x: wx, z: wz, y: 0.15, r: 3.4, group: g, ring, ring2, bob, phase: rnd() * 6.28 });
  }
  island.waterSpots = fishing;

  return finishIsland(island, { meta, plan, pal, group, dyn, B, colliders, platforms, stations, anchors, nodes, chests, fishing, fruitPickups, buildings, farms, lights, props, S, dir, a, tShore, pw, poiRot, bossPos, island, rnd, l2w, addCollider });
}

// ── Runtime finishing: vegetation, resources, NPCs, enemies, animals ───────
const VEG_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
const VEG_MAT_SOFT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
const BARK_HATS = ['tricorn', 'bandana', 'straw', 'hood', 'headscarf', 'hat'];
const COAT_POOL = [0x36546b, 0x7a4b2b, 0x4a5a3a, 0x5b3f6e, 0x8a3d4a, 0x2f6b66, 0x6d5a3a, 0x3f4a5c, 0x8b5f2d];
const SKIN_POOL = [0xd7a983, 0xc18f6a, 0xa97550, 0xe1b895, 0x8f5f42, 0xf0cba8];
const HAIR_POOL = [0x3a281c, 0x5b3a22, 0x201a16, 0x8c6239, 0xb8b2a8, 0x6d3d1c, 0x9c4a2d];

function finishIsland(terrain, ctx) {
  const { meta, plan, pal, group, dyn, B, colliders, platforms, stations, anchors, nodes, chests, fishing, fruitPickups, buildings, farms, lights, props, S, dir, a, tShore, pw, poiRot, bossPos, l2w, addCollider, rnd } = ctx;
  const island = terrain;
  island.fishing = fishing; island.chests = chests; island.fruitPickups = fruitPickups; island.farms = farms;
  island.buildings = buildings; island.stations = stations; island.anchors = anchors; island.lights = lights; island.stations = stations;
  const localH = (lx, lz) => island.sampleHeight(lx, lz);
  const worldToLocal = (x, z) => ({ x: x - meta.x, z: z - meta.z });

  const spawnLocalZ = -13.4; // kept for reference
  // Final static geometry batch
  const bGroup = B.build(mats);
  group.add(bGroup);
  group.add(island.mesh);

  // Spawn point on the dock deck near the landward end, facing the town
  const dockCenterX = meta.x + dir.x * (tShore + 14.4), dockCenterZ = meta.z + dir.z * (tShore + 14.4);
  const perp = plan.perp;
  const spawnX = dockCenterX - dir.x * 13.4 + perp.x * 0.45;
  const spawnZ = dockCenterZ - dir.z * 13.4 + perp.z * 0.45;
  anchors.spawn = { x: spawnX, z: spawnZ, y: DOCK_Y, heading: a + Math.PI };
  // Elena / dock NPC stands a little seaward on the pier
  const dockNpcX = dockCenterX - dir.x * 8.6 - perp.x * 0.75;
  const dockNpcZ = dockCenterZ - dir.z * 8.6 - perp.z * 0.75;
  anchors.dockNpc = { x: dockNpcX, z: dockNpcZ, y: DOCK_Y, heading: a + 0.2 };

  // Helper: deterministic hash for this island
  const seed = meta.seed;
  const ri = rng(seed * 31 + 7);
  const height = (x, z) => { const l = worldToLocal(x, z); return island.sampleHeight(l.x, l.z); };
  const distToPad = (x, z) => Math.hypot(x - (meta.x + plan.pc.x), z - (meta.z + plan.pc.z));
  const nearCollider = (x, z, r) => {
    for (const c of colliders) {
      if (Math.abs(x - c.x) > c.hw + c.hd + r + 2 || Math.abs(z - c.z) > c.hw + c.hd + r + 2) continue;
      const dx = x - c.x, dz = z - c.z, reach = Math.max(c.hw, c.hd) * 1.45 + r;
      if (dx * dx + dz * dz < reach * reach) return true;
    }
    return false;
  };
  const inFarm = (x, z) => island.farms.some(f => Math.hypot(x - f.x, z - f.z) < 12.5);
  const inPoi = (x, z, pad = 2) => Math.hypot(x - (meta.x + plan.poi.x), z - (meta.z + plan.poi.z)) < plan.poi.r * 0.72 + pad;
  const occupied = []; // {x,z,r}
  const reserve = (x, z, r) => occupied.push({ x, z, r });
  const isFree = (x, z, r) => {
    if (nearCollider(x, z, r)) return false;
    for (const o of occupied) { const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz < (r + o.r) * (r + o.r)) return false; }
    return true;
  };
  // Reserve buildings, farm and big props so scattered nature keeps clear
  for (const b of buildings) {
    const rr = Math.hypot(b.dims.w, b.dims.d) * 0.56 + 1.6;
    reserve(b.x, b.z, rr);
  }
  for (const f of island.farms) reserve(f.x, f.z, 11.5);
  reserve(meta.x + plan.pc.x, meta.z + plan.pc.z, plan.ringR * 0.62 + 3);
  reserve(meta.x + plan.camp.x, meta.z + plan.camp.z, 6.5);

  const randLand = ({ minH = 2.3, maxH = 1e9, maxSlope = 0.85, minR = 0, maxR = 0.9, clearPad = 3, clearPoi = 2, clearFarm = true, r = 0.5, beachOnly = false, tries = 160 } = {}) => {
    for (let t = 0; t < tries; t++) {
      const ang = ri() * Math.PI * 2;
      let rad;
      if (beachOnly) {
        const sp = island.shoreAtAngle(ang, 0.55);
        if (!sp) continue;
        rad = sp.r + (ri() - 0.35) * 7;
      } else rad = Math.sqrt(ri()) * meta.r * maxR;
      if (rad < meta.r * minR) continue;
      const lx = Math.sin(ang) * rad, lz = Math.cos(ang) * rad;
      const h = localH(lx, lz);
      if (h < minH || h > maxH) continue;
      if (island.slopeAt(lx, lz) > maxSlope) continue;
      const x = meta.x + lx, z = meta.z + lz;
      if (distToPad(x, z) < plan.padR + clearPad) continue;
      if (clearPoi && inPoi(x, z, clearPoi)) continue;
      if (clearFarm && inFarm(x, z)) continue;
      if (!isFree(x, z, r)) continue;
      return { x, z, lx, lz, h, ang };
    }
    return null;
  };

  // ── Resource nodes ────────────────────────────────────────────────────────
  const resources = [];
  const addResource = (kind, label, x, y, z, geo, r, opts = {}) => {
    const mesh = new THREE.Mesh(geo, VEG_MAT);
    mesh.position.set(x, y, z);
    mesh.rotation.y = opts.rot ?? ri() * Math.PI * 2;
    const s = opts.scale ?? 1; mesh.scale.setScalar(s);
    mesh.castShadow = opts.shadow !== false; mesh.receiveShadow = false;
    mesh.name = `res_${kind}`;
    dyn.add(mesh);
    const rec = {
      id: `${meta.id}:res:${resources.length}`, kind, label, x, y, z, r, mesh, baseScale: s, uses: opts.uses ?? 3, maxUses: opts.uses ?? 3,
      respawnAt: 0, respawnMs: opts.respawnMs ?? 52000, drops: opts.drops || [], tool: opts.tool || null, toolBonus: opts.toolBonus ?? 2,
      solid: opts.solid ?? false, shake: 0, islandId: meta.id, collideR: opts.collideR ?? 0,
    };
    if (rec.solid) { addCollider(x, z, rec.collideR || 0.5, rec.collideR || 0.5, 0, 'tree'); rec.collider = colliders[colliders.length - 1]; }
    resources.push(rec); reserve(x, z, opts.reserve ?? 1.2);
    return rec;
  };
  const treePal = { foliage: pal.foliage, trunk: pal.trunk };
  const resList = meta.resources;
  // Trees for timber
  const woodCount = 22 + Math.round(meta.r / 42) + (resList.includes('wood') ? 4 : 0);
  const kinds = [];
  for (let i = 0; i < 22; i++) kinds.push(treeTypeFor(meta, ri));
  for (let i = 0; i < woodCount; i++) {
    const p = randLand({ minH: 2.8, maxR: 0.86, clearPad: 4, r: 1.5 });
    if (!p) continue;
    const kind = kinds[i % kinds.length];
    const geo = treeGeometry(kind, treePal, seed + i * 17);
    const sc = 0.85 + ri() * 0.45;
    const rec = addResource('tree', `${TREE_LABEL[kind] || 'Tree'}`, p.x, p.h - 0.05, p.z, geo, 2.6, {
      scale: sc, uses: kind === 'redwood' ? 5 : kind === 'dead' ? 2 : 3, drops: [{ id: 'wood', min: 2, max: 3 }], tool: 'axe', toolBonus: 2, solid: true, collideR: (TREE_COLLIDER_R[kind] || 0.6), reserve: 0.8, respawnMs: 70000,
    });
    if (rec) nodes.push(rec);
  }
  // Ore rocks, stone rocks and gems
  const oreSpecs = [];
  oreSpecs.push({ id: 'stone', n: resList.includes('stone') ? 7 : 4, color: null, label: 'Stone Outcrop', kind: 'rock' });
  if (resList.includes('iron_ore')) oreSpecs.push({ id: 'iron_ore', n: 5, color: 0xd0744c, label: 'Iron Vein', kind: 'ore' });
  if (resList.includes('coal')) oreSpecs.push({ id: 'coal', n: 4, color: 0x26262b, label: 'Coal Seam', kind: 'ore' });
  if (resList.includes('obsidian')) oreSpecs.push({ id: 'obsidian', n: 4, color: 0x2a1f3d, label: 'Obsidian Glass', kind: 'ore' });
  if (resList.includes('sulfur')) oreSpecs.push({ id: 'sulfur', n: 4, color: 0xf2d64a, label: 'Sulfur Crust', kind: 'ore' });
  if (resList.includes('frost_crystal')) oreSpecs.push({ id: 'frost_crystal', n: 4, color: 0x9fe8ff, label: 'Frozen Crystal', kind: 'crystal' });
  if (resList.includes('gold_ore')) oreSpecs.push({ id: 'gold_ore', n: 3, color: 0xf1c24b, label: 'Gold Ore', kind: 'ore' });
  let oi = 0;
  for (const spec of oreSpecs) {
    for (let i = 0; i < spec.n; i++) {
      const p = randLand({ minH: 2.4, maxSlope: 0.9, maxR: 0.88, r: 1.25, clearPad: 5 });
      if (!p) continue;
      let geo, y, sc;
      if (spec.kind === 'crystal') {
        geo = crystalGeometry(spec.color ?? 0x9fe8ff, seed + oi * 11); sc = 0.9 + ri() * 0.5; y = p.h - 0.05;
      } else {
        geo = rockGeometry(seed + (++oi) * 13, spec.color, spec.kind === 'rock'); sc = 0.85 + ri() * 0.5; y = p.h - 0.12;
      }
      const drops = spec.id === 'stone' ? [{ id: 'stone', min: 2, max: 3 }] : [{ id: spec.id, min: spec.id === 'gold_ore' ? 1 : 1, max: spec.id === 'gold_ore' ? 2 : 2 }];
      const rec = addResource(spec.kind, spec.label, p.x, y, p.z, geo, 2.55, {
        scale: sc, uses: spec.id === 'stone' ? 3 : 3, drops, tool: 'pickaxe', toolBonus: 2, solid: true, collideR: 0.95 * sc, reserve: 0.9, respawnMs: 75000, shadow: true,
      });
      nodes.push(rec);
    }
  }
  // Berry bushes
  if (resList.includes('berry')) {
    for (let i = 0; i < 8; i++) {
      const p = randLand({ minH: 2.6, maxR: 0.84, r: 0.9, clearPad: 3 });
      if (!p) continue;
      const geo = bushGeometry(treePal, pal.biome === 'enchanted' ? 0x9ce3ff : 0xd6425c, seed + i * 5);
      const rec = addResource('bush', 'Berry Bush', p.x, p.h - 0.04, p.z, geo, 2.3, { scale: 0.85 + ri() * 0.3, uses: 2, drops: [{ id: 'berry', min: 2, max: 3 }], respawnMs: 60000, reserve: 0.6 });
      nodes.push(rec);
    }
  }
  // Herbs
  if (resList.includes('herb')) {
    for (let i = 0; i < 9; i++) {
      const p = randLand({ minH: 2.4, maxR: 0.88, r: 0.6, clearPad: 2 });
      if (!p) continue;
      const geo = herbGeometry(treePal);
      const rec = addResource('herb', 'Healing Herb', p.x, p.h - 0.02, p.z, geo, 2.1, { scale: 0.9 + ri() * 0.35, uses: 2, drops: [{ id: 'herb', min: 1, max: 2 }], respawnMs: 58000, reserve: 0.4 });
      nodes.push(rec);
    }
  }
  // Driftwood on beaches
  if (resList.includes('driftwood')) {
    for (let i = 0; i < 10; i++) {
      const p = randLand({ beachOnly: true, minH: 0.5, maxH: 1.55, maxSlope: 0.6, r: 0.8, clearPad: 2.5, clearPoi: 0, clearFarm: false, tries: 220 });
      if (!p) continue;
      const geo = driftwoodGeometry(seed + i * 3);
      const rec = addResource('driftwood', 'Driftwood', p.x, p.h + 0.05, p.z, geo, 2.4, { scale: 0.9 + ri() * 0.35, uses: 1, drops: [{ id: 'driftwood', min: 1, max: 2 }], respawnMs: 48000, reserve: 0.5 });
      nodes.push(rec);
    }
  }
  // Pearls in clams along the shallows
  if (resList.includes('pearl')) {
    for (let i = 0; i < 7; i++) {
      const p = randLand({ beachOnly: true, minH: 0.25, maxH: 1.0, maxSlope: 0.5, r: 0.8, clearPad: 1, clearPoi: 0, clearFarm: false, tries: 240 });
      if (!p) continue;
      const geo = clamGeometry();
      const rec = addResource('clam', 'Pearl Clam', p.x, Math.max(p.h, 0.1) + 0.02, p.z, geo, 2.3, { scale: 0.9 + ri() * 0.35, uses: 2, drops: [{ id: 'pearl', min: 1, max: 1 }], respawnMs: 84000, reserve: 0.4 });
      nodes.push(rec);
    }
  }

  // ── Background vegetation (instanced, non-interactive) ────────────────────
  // Trees
  const bgTreeCount = Math.round(52 + meta.r * 0.26);
  const bgKinds = [];
  for (let i = 0; i < 12; i++) bgKinds.push(treeTypeFor(meta, ri));
  const bgSlots = [];
  for (let i = 0; i < bgTreeCount; i++) {
    const p = randLand({ minH: 2.9, maxSlope: 0.8, maxR: 0.94, clearPad: 1.5, clearPoi: 1, r: 0.9, tries: 80 });
    if (!p) continue;
    bgSlots.push({ ...p, kind: bgKinds[i % bgKinds.length], sc: 0.78 + ri() * 0.62, ry: ri() * Math.PI * 2 });
    reserve(p.x, p.z, 0.55);
    addCollider(p.x, p.z, 0.45, 0.45, 0, 'tree');
  }
  const kindGroups = new Map();
  for (const s of bgSlots) { if (!kindGroups.has(s.kind)) kindGroups.set(s.kind, []); kindGroups.get(s.kind).push(s); }
  for (const [kind, list] of kindGroups) {
    const geo = treeGeometry(kind, treePal, seed + 101 + kind.length * 13);
    const im = new THREE.InstancedMesh(geo, VEG_MAT_SOFT, list.length);
    const col = new THREE.Color();
    list.forEach((s, i) => {
      im.setMatrixAt(i, instMatrix(s.x, s.h - 0.08, s.z, s.ry, s.sc, s.sc * (0.92 + ri() * 0.18)));
      col.setHex(0xffffff).multiplyScalar(0.86 + ri() * 0.24); im.setColorAt(i, col);
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = true; im.receiveShadow = false; im.name = `bg_trees_${kind}`; group.add(im);
  }
  // Bushes (non-interactive decoration)
  const bushSlots = [];
  for (let i = 0; i < 26; i++) {
    const p = randLand({ minH: 2.6, maxR: 0.9, r: 0.5, clearPad: 2, clearPoi: 0, tries: 60 });
    if (p) bushSlots.push({ ...p, sc: 0.55 + ri() * 0.5 });
  }
  if (bushSlots.length) {
    const geo = bushGeometry(treePal, pal.biome === 'enchanted' ? 0xa9e8ff : pal.biome === 'arctic' ? 0xcc4444 : 0xd9535f, seed + 77);
    const im = new THREE.InstancedMesh(geo, VEG_MAT_SOFT, bushSlots.length);
    bushSlots.forEach((s, i) => im.setMatrixAt(i, instMatrix(s.x, s.h - 0.02, s.z, ri() * 6.28, s.sc)));
    im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.name = 'bg_bushes'; group.add(im);
  }
  // Grass tufts & flowers
  const grassSlots = [];
  const grassCount = Math.round(150 + meta.r * 0.5);
  for (let i = 0; i < grassCount; i++) {
    const ang = ri() * Math.PI * 2, rad = Math.sqrt(ri()) * meta.r * 0.92;
    const lx = Math.sin(ang) * rad, lz = Math.cos(ang) * rad, h = localH(lx, lz);
    if (h < 2.35 || island.slopeAt(lx, lz) > 0.7) continue;
    const x = meta.x + lx, z = meta.z + lz;
    if (distToPad(x, z) < plan.padR + 0.5 && !inFarm(x, z)) continue;
    if (inPoi(x, z, 0)) continue;
    grassSlots.push({ x, z, h, sc: 0.75 + ri() * 0.9, ry: ri() * 6.28, flower: ri() < 0.28 ? pal.flower[Math.floor(ri() * pal.flower.length)] : null });
  }
  const plainGrass = grassSlots.filter(s => s.flower == null), flowerGrass = grassSlots.filter(s => s.flower != null);
  if (plainGrass.length) {
    const geo = grassGeometry(pal.grass, pal.grass2, null);
    const im = new THREE.InstancedMesh(geo, VEG_MAT_SOFT, plainGrass.length);
    plainGrass.forEach((s, i) => im.setMatrixAt(i, instMatrix(s.x, s.h - 0.02, s.z, s.ry, s.sc)));
    im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.name = 'bg_grass'; group.add(im);
  }
  if (flowerGrass.length) {
    const geo = grassGeometry(pal.grass, pal.grass2, pal.flower[0]);
    const im = new THREE.InstancedMesh(geo, VEG_MAT_SOFT, flowerGrass.length);
    const col = new THREE.Color();
    flowerGrass.forEach((s, i) => { im.setMatrixAt(i, instMatrix(s.x, s.h - 0.02, s.z, s.ry, s.sc * 1.1)); col.setHex(s.flower); im.setColorAt(i, col); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.name = 'bg_flowers'; group.add(im);
  }
  // Scattered decorative boulders
  const decoRocks = [];
  for (let i = 0; i < 16; i++) {
    const p = randLand({ minH: 1.6, maxR: 0.93, r: 0.8, clearPad: 2, clearPoi: 0, clearFarm: false, tries: 60 });
    if (p) decoRocks.push({ ...p, sc: 0.4 + ri() * 0.9 });
  }
  if (decoRocks.length) {
    const geo = rockGeometry(seed + 311, pal.biome === 'volcanic' ? 0x342e2c : null, false);
    const im = new THREE.InstancedMesh(geo, VEG_MAT_SOFT, decoRocks.length);
    const col = new THREE.Color();
    decoRocks.forEach((s, i) => { im.setMatrixAt(i, instMatrix(s.x, s.h - 0.12, s.z, ri() * 6.28, s.sc)); col.setHex(pal.cliff).multiplyScalar(0.92 + ri() * 0.2); im.setColorAt(i, col); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; im.name = 'bg_rocks'; group.add(im);
  }

  // ── NPCs ──────────────────────────────────────────────────────────────────
  const npcs = [];
  const claimed = new Set();
  const spotKey = (b, s) => `${b.index}:${s.lx.toFixed(2)}:${s.lz.toFixed(2)}`;
  const findBuilding = (type) => buildings.find(b => b.type === type);
  const spotForRole = (b, role) => {
    if (!b) return null;
    const spots = b.spots || [];
    return spots.find(s => s.role === role && s.primary) || spots.find(s => s.role === role) || spots.find(s => s.primary) || spots[0] || null;
  };
  const buildNpc = (def, x, y, z, heading, opts = {}) => {
    const g = makeHumanoid({ colors: def.colors || {}, weapon: opts.weapon ?? null });
    g.position.set(x, y, z); g.rotation.y = heading;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    dyn.add(g);
    const n = {
      uid: `${meta.id}:npc:${def.id || opts.genericId}`,
      id: def.id || opts.genericId, name: def.name, short: def.short || def.name, title: def.title || '',
      role: def.role || 'villager', shop: def.shop || opts.shop || null, quests: def.quests || [],
      greeting: def.greeting || 'Fine weather for it, captain.', generic: !!opts.generic,
      x, y, z, heading, group: g, islandId: meta.id, phase: ri() * 6.28, walkOffset: ri() * 6.28,
      namepool: opts.pool || null,
    };
    npcs.push(n); reserve(x, z, 0.9);
    return n;
  };

  const namedDefs = Object.values(NPCS).filter(n => n.island === meta.id);
  const tavernB = findBuilding('tavern'), smithyB = findBuilding('smithy'), shopB = findBuilding('shop'), shipyardB = findBuilding('shipwright'), countB = findBuilding('counting_house');
  for (const def of namedDefs) {
    let pos = null, building = null, heading = 0;
    switch (def.place) {
      case 'dock': pos = { ...anchors.dockNpc }; break;
      case 'tavern': building = tavernB; break;
      case 'smithy': building = smithyB; break;
      case 'shipyard': building = shipyardB; break;
      case 'counting_house': building = countB; break;
      case 'market': pos = { ...anchors.market }; break;
      case 'plaza': pos = { ...anchors.plaza }; break;
      case 'camp': pos = { ...anchors.camp }; break;
      case 'farm': pos = { ...anchors.farm }; break;
      case 'lighthouse': pos = { ...anchors.lighthouse }; break;
      default: break;
    }
    if (building) {
      const role = def.role;
      const spot = spotForRole(building, role === 'tavern_keeper' ? 'tavern_keeper' : role === 'smith' ? 'smith' : role === 'shipwright' ? 'shipwright' : role === 'merchant_lord' ? 'merchant_lord' : role === 'merchant' ? 'merchant' : 'villager');
      if (spot) {
        // step slightly toward the counter / away from back wall
        pos = { x: spot.x, z: spot.z, y: spot.y, heading: spot.heading };
        claimed.add(spotKey(building, spot));
      }
    }
    if (!pos) pos = { ...anchors.plaza, heading: a + Math.PI };
    // avoid identical positions when two named NPCs share an anchor
    let px = pos.x, pz = pos.z;
    for (let k = 0; k < 6; k++) {
      if (!npcs.some(n => Math.hypot(n.x - px, n.z - pz) < 1.4)) break;
      px += 1.5; pz += 0.7;
    }
    buildNpc(def, px, pos.y ?? plan.mainY, pz, pos.heading ?? (a + Math.PI), { weapon: def.role === 'harbor_master' || def.role === 'hunter' ? 'steel' : null });
  }
  // Generic residents & keepers for unclaimed spots
  const pool = NAME_POOLS.roles[meta.biome] || NAME_POOLS.roles.general;
  let genCount = 0;
  const usedNames = new Set(npcs.map(n => n.name));
  const uniqueName = (gender) => {
    const list = NAME_POOLS[gender]; for (let k = 0; k < 20; k++) { const nm = list[Math.floor(ri() * list.length)]; if (!usedNames.has(nm)) { usedNames.add(nm); return nm; } }
    return list[Math.floor(ri() * list.length)] + ' II';
  };
  const shopForRole = (role) => role === 'tavern_keeper' ? 'tavern' : role === 'merchant' ? 'general' : role === 'smith' ? 'smith' : role === 'shipwright' ? 'shipwright' : role === 'merchant_lord' ? 'luxury' : null;
  const titleForRole = (role) => {
    if (role === 'smith') return ['Blacksmith', 'Armorer', 'Forge Master'][Math.floor(ri() * 3)];
    if (role === 'merchant_lord') return ['Merchant Lord', 'Trade Baron'][Math.floor(ri() * 2)];
    const t = pool.titles[role] || pool.titles.villager || ['Resident'];
    return t[Math.floor(ri() * t.length)];
  };
  // Iterate buildings; prioritize shop keepers first
  const priority = { tavern_keeper: 0, merchant: 1, smith: 2, shipwright: 3, merchant_lord: 4, lorekeeper: 5, villager: 6 };
  const spotJobs = [];
  for (const b of buildings) for (const s of b.spots || []) {
    if (claimed.has(spotKey(b, s))) continue;
    if (!s.primary && genCount >= 2 && (s.role === 'villager')) continue;
    spotJobs.push({ b, s });
  }
  spotJobs.sort((x, y) => (priority[x.s.role] ?? 9) - (priority[y.s.role] ?? 9));
  for (const { b, s } of spotJobs) {
    if (genCount >= 6) break;
    // avoid stacking too many villagers at the same building
    const keep = s.primary || s.role === 'merchant' || s.role === 'tavern_keeper' || s.role === 'shipwright' || s.role === 'lorekeeper';
    if (!keep) continue;
    if (npcs.some(n => Math.hypot(n.x - s.x, n.z - s.z) < 1.5)) continue;
    const gender = ri() < 0.5 ? 'male' : 'female';
    const nm = uniqueName(gender);
    const role = s.role; const title = titleForRole(role);
    const coat = COAT_POOL[Math.floor(ri() * COAT_POOL.length)];
    const skin = SKIN_POOL[Math.floor(ri() * SKIN_POOL.length)];
    const hat = role === 'merchant' || role === 'lorekeeper' || ri() < 0.4 ? BARK_HATS[Math.floor(ri() * BARK_HATS.length)] : 'none';
    const colors = { coat, shirt: ri() < 0.5 ? 0xe7dcc6 : 0xd9d2c2, pants: 0x352e2a, skin, hair: HAIR_POOL[Math.floor(ri() * HAIR_POOL.length)], hat, hatColor: shadeHex(coat, 0.7), apron: ri() < 0.25, beard: ri() < 0.3 ? HAIR_POOL[Math.floor(ri() * HAIR_POOL.length)] : null };
    if (colors.beard === null) delete colors.beard;
    const def = { name: `${nm}`, short: nm, title, role, greeting: role === 'merchant' ? `Welcome, captain. Fresh stock and fair prices, or at least fair-ish.` : role === 'tavern_keeper' ? `Pull up a stool. The fire is warm and the gossip is free.` : role === 'smith' ? `Mind the sparks. What are we forging?` : role === 'shipwright' ? `A stout hull is the only ship worth sailing.` : role === 'lorekeeper' ? LORE_LINES[Math.floor(ri() * LORE_LINES.length)] : `Good day to you, captain. ${island_Title(meta)} has its charms, if you know where to look.`, quests: [] };
    const shop = shopForRole(role);
    // Slight forward offset from counter spots so the player can reach them
    buildNpc(def, s.x, s.y, s.z, s.heading, { generic: true, genericId: `gen${genCount}`, shop, pool });
    claimed.add(spotKey(b, s));
    genCount++;
  }
  // Guarantee each settlement has a general merchant & tavern keeper even in villages with odd spots
  if (!npcs.some(n => n.shop === 'general')) {
    const p = anchors.market || anchors.plaza;
    const nm = uniqueName(ri() < 0.6 ? 'female' : 'male');
    buildNpc({ name: nm, short: nm, title: titleForRole('merchant'), role: 'merchant', greeting: 'Potions, provisions, timber — if it fits on a mule or a sloop, I sell it.', quests: [] }, p.x + 1.1, p.y ?? plan.mainY, p.z - 0.8, (p.heading ?? a) + Math.PI, { generic: true, genericId: 'genM', shop: 'general', pool });
  }
  if (tavernB && !npcs.some(n => n.shop === 'tavern')) {
    const sp0 = spotForRole(tavernB, 'tavern_keeper');
    if (sp0 && !npcs.some(n => Math.hypot(n.x - sp0.x, n.z - sp0.z) < 1.2)) {
      const nm = uniqueName(ri() < 0.5 ? 'female' : 'male');
      buildNpc({ name: nm, short: nm, title: titleForRole('tavern_keeper'), role: 'tavern_keeper', greeting: 'Welcome to my tavern. First mug is never free, but the advice is.', quests: [] }, sp0.x, sp0.y, sp0.z, sp0.heading, { generic: true, genericId: 'genT', shop: 'tavern', pool });
    }
  }
  // Merchant clerk beside the named merchant on the market plaza (if any) to keep company — skip when already lots of NPCs
  island.npcs = npcs;

  // ── Enemies ───────────────────────────────────────────────────────────────
  const enemies = [];
  const enemyLandSpots = [];
  const enemyList = (meta.enemies || []).filter(id => ENEMIES[id]);
  const regular = enemyList.filter(id => !ENEMIES[id].boss);
  const bossId = meta.boss && ENEMIES[meta.boss] && !ENEMIES[meta.boss].shipOnly ? meta.boss : null;
  // Boost key quest enemy counts so objectives are achievable in one visit
  const spawnList = [];
  if (regular.length) {
    const baseCount = 4 + Math.min(3, meta.danger | 0);
    for (let i = 0; i < baseCount; i++) spawnList.push(regular[i % regular.length]);
    if (meta.id === 'isla_perdida') for (let i = 0; i < 4; i++) spawnList.push('pirate_raider');
    if (meta.id === 'thornwood_reach') for (let i = 0; i < 4; i++) spawnList.push('direwolf');
    if (meta.id === 'mistveil_isle') for (let i = 0; i < 2; i++) spawnList.push('frost_wraith');
  }
  const addEnemy = (defId, x, y, z, yaw, boss = false) => {
    const def = ENEMIES[defId]; if (!def) return null;
    const uid = `${meta.id}:enemy:${enemies.length}`;
    const isBoss = boss || def.boss;
    if (isBoss && (ctx?.state?.defeatedBosses?.[meta.id] || S.defeatedBosses?.[meta.id])) return null;
    const kind = def.model === 'humanoid' ? 'humanoid' : (def.modelKind || def.model || 'beast');
    let group;
    if (def.model === 'humanoid') group = makeHumanoid({ colors: def.colors, weapon: def.boss ? 'steel' : 'cutlass', boss: !!def.boss });
    else group = makeCreature(kind, def.colors || {}, {});
    group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    group.position.set(x, y, z); group.rotation.y = yaw; group.scale.setScalar(def.scale || 1);
    dyn.add(group);
    // health bar (billboarded by game loop)
    const bar = new THREE.Group();
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.14), new THREE.MeshBasicMaterial({ color: 0x1a1210, transparent: true, opacity: 0.75, depthTest: false }));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(1.17, 0.085), new THREE.MeshBasicMaterial({ color: isBoss ? 0xff5b3d : 0xe0503f, depthTest: false }));
    fill.position.z = 0.002; bar.add(bg); bar.add(fill); bar.renderOrder = 20; bar.visible = false; dyn.add(bar);
    const e = {
      uid, id: defId, def, name: def.name, kind, boss: isBoss, level: def.level, hp: def.hp, maxHp: def.hp, dmg: def.dmg, speed: def.speed,
      x, y, z, homeX: x, homeZ: z, yaw, group, bar, barFill: fill, alive: true, state: 'idle', aggro: def.aggro || 16,
      attackCd: 0, attackAnim: 0, hurt: 0, wanderTarget: null, wanderCd: ri() * 3, respawnAt: 0, respawnMs: isBoss ? 0 : (45000 + ri() * 20000),
      phase: ri() * 6.28, moveSpeed: 0, claimed: false, islandId: meta.id,
    };
    enemies.push(e); enemyLandSpots.push({ x, z });
    return e;
  };
  // Boss at the POI arena
  if (bossId) {
    const gy = localH(plan.poi.x, plan.poi.z);
    const bY = Math.max(gy, pw.y + 0.2);
    addEnemy(bossId, bossPos.x, pw.y + 0.25, bossPos.z, poiRot + Math.PI, true);
  }
  // Regular enemies scattered over the wilds
  for (const id of spawnList) {
    let p = null;
    for (let tries = 0; tries < 90 && !p; tries++) {
      const cand = randLand({ minH: 2.6, maxSlope: 0.7, minR: 0.32, maxR: 0.86, r: 1.4, clearPad: 7, clearPoi: 6, clearFarm: true, tries: 1 });
      if (!cand) continue;
      if (enemyLandSpots.some(q => Math.hypot(q.x - cand.x, q.z - cand.z) < 7)) continue;
      p = cand;
    }
    if (!p) p = { x: meta.x + Math.sin(ri() * 6.28) * plan.padR * 1.3, z: meta.z + Math.cos(ri() * 6.28) * plan.padR * 1.3, h: localH(Math.sin(ri() * 6.28) * plan.padR * 1.3, Math.cos(ri() * 6.28) * plan.padR * 1.3) };
    const y = Math.max(sampleLand(meta, p.x, p.z, height), 1.5);
    addEnemy(id, p.x, y, p.z, ri() * 6.28);
  }
  island.enemies = enemies;

  // ── Animals ───────────────────────────────────────────────────────────────
  const animals = [];
  const animalIds = (meta.animals || []).filter(id => ANIMALS[id]);
  if (animalIds.length) {
    const count = 5 + Math.min(2, meta.danger);
    for (let i = 0; i < count; i++) {
      const id = animalIds[i % animalIds.length], def = ANIMALS[id];
      const p = randLand({ minH: 1.9, maxSlope: 0.65, maxR: 0.9, r: 1.0, clearPad: 3.5, clearPoi: 3, clearFarm: false, tries: 110 });
      if (!p) continue;
      const flying = !!def.flying;
      const g = makeCreature(def.modelKind || 'quad', def.colors || {}, {});
      g.scale.setScalar(def.scale || 1);
      const y = p.h + (flying ? 2.4 : 0.02);
      g.position.set(p.x, y, p.z); g.rotation.y = ri() * 6.28;
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      dyn.add(g);
      animals.push({
        uid: `${meta.id}:animal:${i}`, id, def, name: def.name, modelKind: def.modelKind, x: p.x, y, z: p.z, homeX: p.x, homeZ: p.z, flying,
        hp: 16, yaw: g.rotation.y, group: g, alive: true, state: 'idle', wanderCd: ri() * 2.5, wanderTarget: null, timer: ri() * 5,
        speed: (def.speed || 3) * 0.35, fleeUntil: 0, islandId: meta.id, phase: ri() * 6.28,
      });
      reserve(p.x, p.z, 1.2);
    }
  }
  island.animals = animals;

  // Extra NPC chatter anchors: plaza bench, dock crane crates colliders
  // Return runtime island
  island.resources = resources;
  island.dyn = dyn;
  island.nodes = nodes;
  island.kind = 'full';
  island.ready = true;
  island.group = group;
  island.colliders = colliders;
  island.platforms = platforms;
  island.stations = stations;
  island.npcs = npcs;
  island.enemies = enemies;
  island.animals = animals;
  island.props = props;
  island.pal = pal;
  // Put everything in the world group
  group.add(dyn);
  return island;
}

function island_Title(meta) { return meta.name; }
function sampleLand(meta, x, z, heightFn) { return heightFn(x, z); }
