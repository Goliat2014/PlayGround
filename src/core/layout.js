// Pure planning for every island: harbor buildings, zones, dock, farm, POI and lighthouse anchors.
// Used by both the terrain generator (flattened zones) and the island runtime builder.
export const BUILDING_DIMS = {
  house: { w: 8, d: 7 }, tavern: { w: 12, d: 9.5 }, smithy: { w: 10.5, d: 8.5 }, shop: { w: 10, d: 8 },
  workshop: { w: 9.5, d: 8 }, shipwright: { w: 11.5, d: 8.5 }, boathouse: { w: 8, d: 6.5 },
  counting_house: { w: 13, d: 10 }, chapel: { w: 9.5, d: 13 }, camp_house: { w: 8.5, d: 7 },
};

export const TIER_BUILDINGS = {
  city: ['tavern', 'smithy', 'shop', 'shipwright', 'counting_house', 'chapel', 'workshop', 'house', 'house', 'house'],
  town: ['tavern', 'smithy', 'shop', 'shipwright', 'workshop', 'house', 'house'],
  village: ['tavern', 'shop', 'workshop', 'boathouse', 'house'],
  ruins: ['boathouse', 'camp_house', 'workshop'],
};

export function buildingsFor(meta) {
  if (meta.id === 'port_aurora') return ['tavern', 'smithy', 'shop', 'shipwright', 'counting_house', 'chapel', 'workshop', 'house', 'house', 'house'];
  if (meta.id === 'traders_rest') return ['counting_house', 'tavern', 'smithy', 'shop', 'shipwright', 'workshop', 'house', 'house'];
  return (TIER_BUILDINGS[meta.tier] || TIER_BUILDINGS.village).slice();
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function planIsland(meta) {
  const R = meta.r, a = (meta.harborDeg * Math.PI) / 180;
  const dir = { x: Math.sin(a), z: Math.cos(a) };
  const perp = { x: Math.cos(a), z: -Math.sin(a) };
  const pc = { x: dir.x * R * 0.48, z: dir.z * R * 0.48 };

  // ── Building ring around the plaza ────────────────────────────────────────
  const types = buildingsFor(meta);
  const seaGap = 1.95;                 // open arc toward the sea / dock
  const arc = Math.PI * 2 - seaGap;
  let sumW = 0, maxDiag = 0;
  for (const t of types) { const d = BUILDING_DIMS[t]; sumW += d.w + 3.0; maxDiag = Math.max(maxDiag, Math.hypot(d.w, d.d) / 2); }
  let ringR = Math.max(11.5, sumW / (arc - 0.42));
  // very small islands: allow the ring to sit a little tighter
  const padR = Math.round(Math.max(meta.padR || 20, ringR + maxDiag + 3.2, types.length >= 7 ? 17 : 13));
  const start = a + seaGap / 2;
  const widths = types.map(t => BUILDING_DIMS[t].w + 3.0);
  const usedAng = widths.reduce((s, w) => s + w, 0) / ringR;
  const extra = Math.max(0, (arc - usedAng) / (types.length + 1));
  const buildings = [];
  let th = start + extra;
  for (let i = 0; i < types.length; i++) {
    const t = types[i], dim = BUILDING_DIMS[t];
    const half = (dim.w + 3.0) / 2 / ringR;
    th += half;
    const x = pc.x + Math.sin(th) * ringR, z = pc.z + Math.cos(th) * ringR;
    const rot = Math.atan2(pc.x - x, pc.z - z);
    buildings.push({ index: i, type: t, x, z, rot, ring: ringR });
    th += half + extra;
  }
  const mainY = clamp((meta.maxH * 0.22), 2.55, 4.25);

  // ── Zones (flattened circles) ─────────────────────────────────────────────
  const zones = [{ type: 'main', x: pc.x, z: pc.z, r: padR, y: mainY }];
  const hasFarm = meta.id === 'port_aurora' || meta.id === 'sunpetal_meadows';
  let farm = null;
  if (hasFarm) {
    const fa = a - 1.08, fr = R * 0.6;
    const fx = Math.sin(fa) * fr, fz = Math.cos(fa) * fr;
    farm = { x: fx, z: fz, r: 14.5, y: clamp(meta.maxH * 0.16 + 0.6, 2.8, 4.3), angle: fa, rot: Math.atan2(pc.x - fx, pc.z - fz) };
    zones.push({ type: 'farm', x: fx, z: fz, r: 14.5, y: farm.y });
  }
  const pa = a + 2.05, pr = R * 0.52;
  const poi = { x: Math.sin(pa) * pr, z: Math.cos(pa) * pr, r: meta.boss ? 19 : 14, angle: pa, hasBoss: !!meta.boss };
  poi.y = clamp(meta.maxH * 0.3 + 1.2, 3.3, 8.2);
  zones.push({ type: 'poi', x: poi.x, z: poi.z, r: poi.r, y: poi.y });
  const la = a + 0.44, lr = R * 0.68;
  const light = { x: Math.sin(la) * lr, z: Math.cos(la) * lr, r: 7.2, angle: la };
  light.y = clamp(meta.maxH * 0.2 + 1.0, 2.0, 4.8);
  zones.push({ type: 'light', x: light.x, z: light.z, r: 7.2, y: light.y });
  const campA = a + 1.75, campD = Math.min(ringR * 0.8, padR - 4.5);
  const camp = { x: pc.x + Math.sin(campA) * campD, z: pc.z + Math.cos(campA) * campD, y: mainY, angle: campA };

  // ── Dock: found lazily on the raw island edge along the harbor direction ──
  // (t is distance from island centre along dir; resolved in island runtime)
  const harborAxisT = R * 0.48;
  return {
    R, a, dir, perp, pc, padR, ringR, mainY, buildings, zones, farm, poi, light, camp, harborAxisT,
    start, extra, hasFarm, tier: meta.tier,
  };
}
