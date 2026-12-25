import * as THREE from 'three';
import { localToWorld, pointInOBB } from './geo.js';

const F = 0.24; // top of building floor slab in local building space
const STYLE_BASE = {
  temperate: { walls: ['plaster', 'plasterPink', 'plasterBlue'], wallsAlt: ['plasterBlue'], roofs: ['roofRed', 'roofBlue', 'roofBrown', 'roofRed'], trim: 'woodDark', floors: ['woodLight', 'wood'], rugs: ['rugRed', 'rugBlue', 'rugGreen'], cloths: ['clothRed', 'clothBlue', 'clothGreen'] },
  jungle: { walls: ['plasterSand', 'plaster'], wallsAlt: ['woodLight'], roofs: ['thatch', 'roofRed', 'roofTeal', 'thatch'], trim: 'woodDark', floors: ['woodLight', 'wood'], rugs: ['rugGreen', 'rugRed'], cloths: ['clothGreen', 'clothGold'] },
  arctic: { walls: ['woodLight', 'plasterBlue'], wallsAlt: ['wood', 'woodDark'], roofs: ['roofBlue', 'roofGray', 'roofBlue'], trim: 'woodDark', floors: ['wood', 'woodLight'], rugs: ['rugBlue', 'rugCream'], cloths: ['clothBlue', 'clothCream'] },
  volcanic: { walls: ['stone', 'stoneWarm'], wallsAlt: ['stoneDark'], roofs: ['roofGray', 'roofBrown', 'roofGray'], trim: 'woodDark', floors: ['stoneDark', 'woodDark'], rugs: ['rugRed', 'rugCream'], cloths: ['clothRed', 'clothGold'] },
  desert: { walls: ['plasterSand', 'plaster', 'stoneWarm'], wallsAlt: ['plasterSand'], roofs: ['thatch', 'roofBrown', 'thatch'], trim: 'woodDark', floors: ['woodLight', 'stoneWarm'], rugs: ['rugRed', 'rugCream'], cloths: ['clothGold', 'clothRed'] },
  swamp: { walls: ['wood', 'woodLight'], wallsAlt: ['woodDark'], roofs: ['thatch', 'roofBrown', 'roofTeal'], trim: 'woodDark', floors: ['woodDark', 'wood'], rugs: ['rugGreen', 'rugCream'], cloths: ['clothGreen', 'clothPurple'] },
  tropical: { walls: ['plaster', 'woodLight', 'plasterSand'], wallsAlt: ['plasterSand', 'woodLight'], roofs: ['thatch', 'roofTeal', 'roofRed', 'thatch'], trim: 'woodDark', floors: ['woodLight', 'wood'], rugs: ['rugCream', 'rugBlue'], cloths: ['clothBlue', 'clothGold'] },
  atoll: { walls: ['plaster', 'woodLight'], wallsAlt: ['plasterPink'], roofs: ['thatch', 'roofTeal'], trim: 'woodDark', floors: ['woodLight', 'wood'], rugs: ['rugCream', 'rugBlue'], cloths: ['clothBlue', 'clothGold'] },
  forest: { walls: ['wood', 'plaster'], wallsAlt: ['woodLight'], roofs: ['roofBrown', 'roofTeal', 'roofRed', 'roofBrown'], trim: 'woodDark', floors: ['wood', 'woodLight'], rugs: ['rugGreen', 'rugCream'], cloths: ['clothGreen', 'clothGold'] },
  mist: { walls: ['stoneLight', 'plasterBlue'], wallsAlt: ['stone', 'wood'], roofs: ['roofBlue', 'roofGray', 'roofTeal'], trim: 'woodDark', floors: ['wood', 'stoneLight'], rugs: ['rugBlue', 'rugCream'], cloths: ['clothBlue', 'clothCream'] },
  rocky: { walls: ['stone', 'stoneWarm'], wallsAlt: ['plasterBlue'], roofs: ['roofBlue', 'roofGray', 'roofBrown'], trim: 'woodDark', floors: ['wood', 'stone'], rugs: ['rugBlue', 'rugRed'], cloths: ['clothBlue', 'clothRed'] },
  enchanted: { walls: ['plasterViolet', 'plasterBlue'], wallsAlt: ['plasterViolet'], roofs: ['roofPurple', 'roofTeal', 'roofPurple'], trim: 'woodDark', floors: ['wood', 'woodDark'], rugs: ['rugBlue', 'rugCream'], cloths: ['clothPurple', 'clothBlue'] },
  savanna: { walls: ['plasterSand', 'stoneWarm'], wallsAlt: ['plasterSand'], roofs: ['thatch', 'roofBrown', 'roofTeal'], trim: 'woodDark', floors: ['woodLight', 'stoneWarm'], rugs: ['rugRed', 'rugCream', 'rugGreen'], cloths: ['clothGold', 'clothGreen'] },
  meadow: { walls: ['plaster', 'plasterPink', 'plasterSand'], wallsAlt: ['plasterSand'], roofs: ['roofRed', 'thatch', 'roofBrown', 'roofTeal'], trim: 'woodDark', floors: ['woodLight', 'wood'], rugs: ['rugRed', 'rugGreen', 'rugCream'], cloths: ['clothGreen', 'clothGold'] },
  celestial: { walls: ['stoneLight', 'plaster'], wallsAlt: ['stoneLight'], roofs: ['roofGold', 'roofTeal', 'roofBlue'], trim: 'gold', floors: ['stoneLight', 'stoneWarm'], rugs: ['rugBlue', 'rugCream'], cloths: ['clothCream', 'clothGold'] },
};
export function styleFor(meta) {
  const st = { ...(STYLE_BASE[meta.biome] || STYLE_BASE.temperate) };
  if (meta.faction === 'navy') { st.walls = ['stoneLight', 'stone']; st.wallsAlt = ['stone', 'stoneWarm']; st.roofs = ['roofBlue', 'roofGray', 'roofBlue']; st.trim = 'woodDark'; st.cloths = ['clothBlue', 'clothRed']; }
  else if (meta.faction === 'merchants') { st.walls = [...new Set(['plaster', ...st.walls])]; st.roofs = ['roofTeal', 'roofRed', 'roofTeal', 'roofBrown']; st.cloths = ['clothGold', 'clothBlue', 'clothRed']; }
  else if (meta.faction === 'pirates') { st.walls = ['wood', 'woodDark', 'wood']; st.wallsAlt = ['woodLight', 'woodDark']; st.roofs = ['roofBrown', 'thatch', 'roofGray', 'roofBrown']; st.cloths = ['clothRed', 'clothPurple', 'clothGreen']; }
  return st;
}

const DIMS = {
  house: { w: 8, d: 7, h: 3.2, rh: 2.2, door: 2.3 }, tavern: { w: 12, d: 9.5, h: 3.7, rh: 2.7, door: 2.8 }, smithy: { w: 10.5, d: 8.5, h: 3.5, rh: 2.1, door: 3.2 },
  shop: { w: 10, d: 8, h: 3.4, rh: 2.2, door: 2.8 }, workshop: { w: 9.5, d: 8, h: 3.4, rh: 2.1, door: 2.8 }, shipwright: { w: 11.5, d: 8.5, h: 3.7, rh: 2.3, door: 3.2 },
  boathouse: { w: 8, d: 6.5, h: 3.0, rh: 1.9, door: 2.6 }, counting_house: { w: 13, d: 10, h: 4.2, rh: 2.7, door: 2.8 }, chapel: { w: 9.5, d: 13, h: 4.4, rh: 3.0, door: 2.6 }, camp_house: { w: 8.5, d: 7, h: 3.1, rh: 2.1, door: 2.6 },
};
export const BUILDING_TYPES = {
  city: ['tavern', 'smithy', 'shop', 'shipwright', 'counting_house', 'chapel', 'workshop', 'house', 'house', 'house'],
  town: ['tavern', 'smithy', 'shop', 'shipwright', 'workshop', 'house', 'house'],
  village: ['tavern', 'shop', 'workshop', 'boathouse', 'house'],
  ruins: ['boathouse', 'camp_house', 'workshop'],
};
const FACTION_LABEL = { navy: 'Naval', merchants: 'Concord', pirates: 'Freebooter', none: 'Ancient', free: 'Harbor' };

// ── Furniture helpers (all local to current building origin) ─────────────────
function fRug(B, w, d, lx, lz, mat) { B.box(w, 0.035, d, lx, F + 0.02, lz, mat); B.box(w - 0.36, 0.04, d - 0.36, lx, F + 0.025, lz, 'rugCream'); B.box(w - 0.6, 0.045, d - 0.6, lx, F + 0.03, lz, mat); }
function fTable(B, lx, lz, w = 2.1, d = 1.1, mat = 'wood') { B.box(w, 0.13, d, lx, F + 0.84, lz, mat); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.14, 0.78, 0.14, lx + sx * (w / 2 - 0.14), F + 0.39, lz + sz * (d / 2 - 0.14), 'woodDark'); }
function fStool(B, lx, lz, mat = 'wood') { B.cyl(0.29, 0.32, 0.08, lx, F + 0.52, lz, mat, 9); B.cyl(0.09, 0.11, 0.5, lx, F + 0.25, lz, 'woodDark', 6); }
function fBarrel(B, lx, lz, s = 1) { B.cyl(0.48 * s, 0.56 * s, 1.12 * s, lx, F + 0.56 * s, lz, 'woodDark', 10); B.cyl(0.5 * s, 0.5 * s, 0.09 * s, lx, F + 0.34 * s, lz, 'metalDark', 10); B.cyl(0.47 * s, 0.47 * s, 0.1 * s, lx, F + 0.84 * s, lz, 'metalDark', 10); B.cyl(0.43 * s, 0.43 * s, 0.02 * s, lx, F + 1.12 * s, lz, 'wood', 10); }
function fCrate(B, lx, lz, s = 1, ry = 0.2, mat = 'woodLight') { B.box(1.04 * s, 0.96 * s, 1.04 * s, lx, F + 0.48 * s, lz, mat, ry); B.box(1.08 * s, 0.11 * s, 1.08 * s, lx, F + 0.72 * s, lz, 'woodDark', ry); B.box(1.08 * s, 0.1 * s, 1.08 * s, lx, F + 0.2 * s, lz, 'woodDark', ry); }
function fShelf(B, lx, lz, w = 3, levels = 3, kind = 'mixed', ry = 0) {
  // Origin is the shelf centre at floor level, facing +Z by default.
  const tmp = new BuilderProxy(B, lx, F, lz, ry);
  tmp.box(w, 2.45, 0.18, 0, 1.225, 0, 'woodDark'); tmp.box(0.16, 2.45, 0.55, -w / 2, 1.225, 0.18, 'woodDark'); tmp.box(0.16, 2.45, 0.55, w / 2, 1.225, 0.18, 'woodDark');
  for (let l = 0; l < levels; l++) {
    const yy = 0.28 + l * (2.05 / Math.max(1, levels - 1) * 0.82);
    tmp.box(w, 0.09, 0.56, 0, yy, 0.18, 'wood');
    const n = Math.max(2, Math.floor(w / 0.52));
    for (let i = 0; i < n; i++) {
      const px = -w / 2 + 0.34 + i * ((w - 0.68) / Math.max(1, n - 1));
      if (kind === 'books') { const h = 0.32 + ((i * 7 + l * 3) % 5) * 0.035; tmp.box(0.17 + (i % 3) * 0.025, h, 0.3, px, yy + 0.09 + h / 2, 0.2, ['bookRed', 'bookBlue', 'bookGreen', 'bookGold', 'clothPurple'][(i + l) % 5]); }
      else if (kind === 'bottles') { if ((i + l) % 3 === 0) { tmp.cyl(0.08, 0.11, 0.34, px, yy + 0.22, 0.2, ['clothGreen', 'clothGold', 'gem', 'clothRed'][(i + l) % 4], 6); tmp.cyl(0.04, 0.04, 0.14, px, yy + 0.45, 0.2, 'glass', 5); } else { tmp.box(0.32, 0.28 + (i % 2) * 0.08, 0.34, px, yy + 0.18, 0.2, ['clothCream', 'clothRed', 'plaster', 'clothBlue'][(i + l) % 4]); } }
      else { const k = (i + l * 2) % 4; if (k === 0) tmp.box(0.34, 0.3, 0.34, px, yy + 0.2, 0.2, ['clothRed', 'clothBlue', 'clothGreen', 'clothGold'][i % 4]); else if (k === 1) tmp.cyl(0.14, 0.11, 0.26, px, yy + 0.18, 0.2, 'metal', 7); else if (k === 2) tmp.box(0.3, 0.38, 0.24, px, yy + 0.24, 0.2, ['wood', 'woodLight', 'plasterPink'][(i + l) % 3]); else tmp.sphere(0.17, px, yy + 0.25, 0.2, ['clothGold', 'bookRed', 'clothGreen'][(i + l) % 3], 1, 1, 1, 7); }
    }
  }
}
// Helper allowing rotated local furniture groups without changing the Builder's building origin.
class BuilderProxy {
  constructor(B, ox, oy, oz, ry = 0) { this.B = B; this.ox = ox; this.oy = oy; this.oz = oz; this.c = Math.cos(ry); this.s = Math.sin(ry); }
  P(x, y, z) { return { x: this.ox + x * this.c + z * this.s, y: this.oy + y, z: this.oz - x * this.s + z * this.c }; }
  box(w, h, d, x, y, z, m, ry = 0) { const p = this.P(x, y, z); this.B.box(w, h, d, p.x, p.y, p.z, m, ry + (Math.atan2(this.s, this.c))); }
  cyl(rt, rb, h, x, y, z, m, seg = 8, rx = 0, rz = 0) { const p = this.P(x, y, z); this.B.cyl(rt, rb, h, p.x, p.y, p.z, m, seg, rx, rz); }
  sphere(r, x, y, z, m, sx = 1, sy = 1, sz = 1, seg = 8) { const p = this.P(x, y, z); this.B.sphere(r, p.x, p.y, p.z, m, sx, sy, sz, seg); }
  cone(r, h, x, y, z, m, seg = 8, rx = 0, rz = 0) { const p = this.P(x, y, z); this.B.cone(r, h, p.x, p.y, p.z, m, seg, rx, rz); }
}
function fBed(B, lx, lz, blanket = 'clothRed') {
  B.box(2.15, 0.34, 3.1, lx, F + 0.19, lz, 'woodDark'); B.box(2.0, 0.26, 2.92, lx, F + 0.46, lz, 'clothCream');
  B.box(1.88, 0.12, 1.5, lx, F + 0.62, lz + 0.62, blanket); B.box(0.95, 0.16, 0.55, lx, F + 0.64, lz - 1.05, 'plaster'); B.box(2.15, 0.8, 0.16, lx, F + 0.7, lz - 1.52, 'woodDark');
  B.box(2.1, 0.34, 0.16, lx, F + 0.4, lz + 1.5, 'woodDark');
}
function fHearth(B, lx, lz, ry = 0, mats = {}) {
  const p = new BuilderProxy(B, lx, F, lz, ry);
  p.box(1.25, 2.1, 2.5, 0, 1.05, 0, 'stone'); p.box(1.5, 0.2, 2.8, 0, 2.15, 0, 'stoneDark');
  p.box(0.12, 1.05, 1.25, 0.58, 0.6, 0, 'dark'); p.box(0.1, 0.55, 0.8, 0.64, 0.42, 0, 'fire'); p.box(0.12, 0.32, 0.5, 0.66, 0.4, 0.05, 'ember');
  p.box(0.42, 0.25, 1.7, 0.66, 0.19, 0, 'stoneDark');
  p.cyl(0.33, 0.36, 1.7, 0, 3.0, 0, 'stoneDark', 6);
}
function fPlant(B, lx, lz, s = 1) { B.cyl(0.3 * s, 0.24 * s, 0.5 * s, lx, F + 0.25 * s, lz, 'woodDark', 8); B.sphere(0.42 * s, lx, F + 0.86 * s, lz, 'clothGreen', 1, 1.15, 1, 7); B.sphere(0.3 * s, lx + 0.2 * s, F + 1.14 * s, lz + 0.08, 'leavesLight', 1, 1, 1, 6); }
function fLamp(B, lx, ly, lz) { B.cyl(0.025, 0.025, 0.7, lx, ly + 0.35, lz, 'metalDark', 5); B.sphere(0.24, lx, ly, lz, 'lamp', 1, 1.15, 1, 8); }
function fChair(B, lx, lz, ry = 0) { const p = new BuilderProxy(B, lx, F, lz, ry); p.box(0.62, 0.1, 0.62, 0, 0.5, 0, 'wood'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.09, 0.48, 0.09, sx * 0.24, 0.25, sz * 0.24, 'woodDark'); p.box(0.62, 0.72, 0.09, 0, 0.9, -0.3, 'woodDark'); }
function fLogs(B, lx, lz, ry = 0, s = 1) { const p = new BuilderProxy(B, lx, F, lz, ry); for (let i = 0; i < 3; i++) p.cyl(0.16 * s, 0.2 * s, 1.3 * s, 0, 0.18 * s, i * 0.3 * s, 'woodDark', 6); }

// ── Building generator ───────────────────────────────────────────────────────
// Returns world-space spots & station positions. Every building is enterable through its front doorway.
export function addBuilding(S, type, x, z, baseY, rot, style, variant, B) {
  const { island } = S;
  const D = DIMS[type]; const { w, d, h, door } = D; const roofH = D.rh;
  B.setOrigin(x, baseY, z, rot);
  const doorH = 2.68;
  const wallMat = type === 'chapel' || type === 'counting_house' ? (variant % 2 ? 'stone' : 'stoneLight') : type === 'smithy' ? (variant % 2 ? 'stoneWarm' : 'stone') : type === 'boathouse' || type === 'shipwright' ? 'wood' : type === 'camp_house' ? 'woodLight' : style.walls[variant % style.walls.length];
  const roofMat = style.roofs[variant % style.roofs.length];
  const floorMat = type === 'smithy' || type === 'chapel' || type === 'counting_house' ? style.floors[(variant + 1) % style.floors.length] : style.floors[variant % style.floors.length];
  const trim = style.trim; const rug = style.rugs[variant % style.rugs.length]; const cloth = style.cloths[variant % style.cloths.length];
  const W = (lx, ly, lz) => { const p = localToWorld(x, z, rot, lx, lz); return { x: p.x, y: baseY + ly, z: p.z }; };

  // floor slab & doorstep
  B.box(w + 0.8, 0.24, d + 0.8, 0, 0.12, 0, floorMat);
  B.box(door + 0.5, 0.24, 0.62, 0, 0.12, d / 2 + 0.5, 'stoneWarm');
  B.box(door, 0.27, 0.5, 0, 0.135, d / 2 + 0.04, trim);

  // walls (front wall split around the doorway)
  const segW = (w - door) / 2; const wallT = 0.28;
  B.box(wallT, h, d, -w / 2, h / 2, 0, wallMat); B.box(wallT, h, d, w / 2, h / 2, 0, wallMat);
  B.box(w, h, wallT, 0, h / 2, -d / 2, wallMat);
  B.box(segW, h, wallT, -(door / 2 + segW / 2), h / 2, d / 2, wallMat); B.box(segW, h, wallT, door / 2 + segW / 2, h / 2, d / 2, wallMat);
  B.box(door, h - doorH, wallT, 0, doorH + (h - doorH) / 2, d / 2, wallMat);
  // timber corner posts & base trim
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.36, h + 0.1, 0.36, sx * w / 2, (h + 0.1) / 2, sz * d / 2, trim);
  for (const sx of [-1, 1]) B.box(0.32, h + 0.1, 0.32, sx * (w / 2 + 0.02), (h + 0.1) / 2, d / 2, trim);
  // doorway frame
  for (const sx of [-1, 1]) B.box(0.22, doorH + 0.16, 0.36, sx * (door / 2 + 0.09), (doorH + 0.16) / 2, d / 2 + 0.03, trim);
  B.box(door + 0.55, 0.24, 0.4, 0, doorH + 0.1, d / 2 + 0.03, trim);
  // walls colliders
  const obb = (lx, lz, hw, hd) => { const p = localToWorld(x, z, rot, lx, lz); S.colliders.push({ x: p.x, z: p.z, hw, hd, rot, kind: 'wall', islandId: island.meta.id }); };
  obb(-w / 2, 0, 0.2, d / 2); obb(w / 2, 0, 0.2, d / 2); obb(0, -d / 2, w / 2, 0.2);
  obb(-(door / 2 + segW / 2), d / 2, segW / 2, 0.2); obb(door / 2 + segW / 2, d / 2, segW / 2, 0.2);

  // windows
  const win = (lx, ly, lz, face, ww = 0.95, wh = 1.05, frame = true) => {
    const ry = face === 'front' ? 0 : Math.PI / 2;
    if (frame) { const fw = ww + 0.34, fh = wh + 0.34; if (face === 'front') { B.box(fw, fh, 0.12, lx, ly, lz, trim); B.box(ww, wh, 0.17, lx, ly, lz + 0.02, 'glass'); B.box(fw, 0.08, 0.2, lx, ly, lz + 0.03, trim); } else { B.box(0.12, fh, fw, lx, ly, lz, trim); B.box(0.17, wh, ww, lx + face * 0.02, ly, lz, 'glass'); B.box(fw, 0.08, 0.2, lx, ly, lz, trim); } }
    else { if (face === 'front') B.box(ww, wh, 0.1, lx, ly, lz, 'glass'); else B.box(0.1, wh, ww, lx, ly, lz, 'glass'); }
  };
  if (segW > 1.75) for (const sx of [-1, 1]) win(sx * (door / 2 + segW / 2), 1.78, d / 2 + 0.17, 'front');
  const sideZ = type === 'chapel' ? [-3.6, 0, 3.6] : type === 'counting_house' ? [-2.6, 0, 2.6] : [-d / 5, d / 5];
  for (const sx of [-1, 1]) for (const zz of sideZ) {
    const tall = type === 'chapel'; const ww = tall ? 1.15 : 0.9, wh = tall ? 2.0 : 1.0, ly = tall ? 2.25 : 1.78;
    if (sx < 0) win(-w / 2 - 0.17, ly, zz, -1, ww, wh); else win(w / 2 + 0.17, ly, zz, 1, ww, wh);
  }
  // back windows (above furniture)
  for (const sx of [-1, 1]) win(sx * w * 0.27, 2.18, -d / 2 - 0.17, 'front', 0.85, 0.85);

  // roof
  B.prism(w + 1.15, roofH, d + 1.1, 0, h, 0, roofMat);
  B.box(0.18, 0.16, d + 1.2, 0, h + roofH + 0.02, 0, trim);
  for (const sz of [-1, 1]) B.box(w + 1.3, 0.12, 0.2, 0, h + 0.04, sz * (d / 2 + 0.54), trim);
  if (['house', 'tavern', 'smithy', 'workshop', 'counting_house', 'camp_house', 'shipwright', 'boathouse'].includes(type)) {
    const cx = w * 0.29, cz = -d * 0.21, ch = roofH + 1.55 * (type === 'smithy' ? 1.5 : 1);
    B.box(0.82, ch, 0.82, cx, h + ch / 2 + 0.45, cz, 'stone'); B.box(1.0, 0.18, 1.0, cx, h + ch + 0.5, cz, 'stoneDark');
  }
  // hanging sign / banner by the door
  if (['tavern', 'shop', 'smithy', 'counting_house', 'shipwright', 'workshop'].includes(type)) {
    const bx = door / 2 + 1.0; B.box(0.12, 0.12, 1.2, bx, h - 0.34, d / 2 + 0.65, trim);
    B.box(0.08, 0.8, 0.85, bx, h - 0.8, d / 2 + 1.05, cloth);
    B.cyl(0.12, 0.12, 0.04, bx + 0.06, h - 0.8, d / 2 + 1.05, 'gold', 8, 0, Math.PI / 2);
  }
  if (type === 'counting_house') {
    for (const sx of [-1, 1]) {
      B.cyl(0.32, 0.38, h - 0.1, sx * (door / 2 + 1.25), (h - 0.1) / 2 + 0.2, d / 2 + 1.05, 'stoneLight', 10);
      B.box(0.95, 0.28, 0.95, sx * (door / 2 + 1.25), 0.14, d / 2 + 1.05, 'stoneLight');
      const p = localToWorld(x, z, rot, sx * (door / 2 + 1.25), d / 2 + 1.05); S.colliders.push({ x: p.x, z: p.z, hw: 0.38, hd: 0.38, rot, kind: 'pillar', islandId: island.meta.id });
    }
    B.box(w * 0.78, 0.36, 0.9, 0, h - 0.15, d / 2 + 0.95, 'stoneLight');
    B.prism(w * 0.76, 0.85, 1.7, 0, h + 0.03, d / 2 + 0.95, roofMat);
  }
  if (type === 'chapel') {
    B.box(2.1, 2.6, 2.1, 0, h + roofH + 0.75, -d * 0.12, 'stoneLight');
    B.box(2.35, 0.22, 2.35, 0, h + roofH + 2.05, -d * 0.12, trim);
    B.cone(1.75, 2.4, 0, h + roofH + 3.35, -d * 0.12, roofMat, 4, 0, 0, Math.PI / 4);
    B.cyl(0.06, 0.06, 0.9, 0, h + roofH + 4.9, -d * 0.12, 'gold', 6); B.sphere(0.2, 0, h + roofH + 5.15, -d * 0.12, 'gold', 1, 1, 1, 7);
  }
  // exterior dressing
  B.box(w - 0.4, 0.13, 0.42, 0, 0.5, d / 2 + 0.36, 'wood'); // bench/ledge outside front
  for (const sx of [-1, 1]) B.box(0.14, 0.48, 0.4, sx * (w / 2 - 0.6), 0.24, d / 2 + 0.38, 'woodDark');
  fBarrelLocal(B, -w / 2 - 0.25, 0, d / 2 + 0.9, 0.82); fCrateLocal(B, w / 2 + 0.3, 0, d / 2 + 0.95, 0.8, 0.18);
  fPlantLocal(B, -door / 2 - 0.38, 0, d / 2 + 0.42, 0.75);

  // platform for walking / standing inside
  const pc = localToWorld(x, z, rot, 0, 0);
  S.platforms.push({ x: pc.x, z: pc.z, hw: w / 2 + 0.42, hd: d / 2 + 0.42, rot, y: baseY + 0.24, kind: 'building', islandId: island.meta.id });

  // ── Interior furnishing ──────────────────────────────────────────────────
  const stations = []; const spots = []; // local {role, lx, lz, ly:F, lh, primary, placeType}
  const addStation = (station, lx, lz, label, ly = F) => { const p = W(lx, ly, lz); stations.push({ type: 'station', station, label, x: p.x, y: p.y, z: p.z, r: 3.0, islandId: island.meta.id }); };
  const addSpot = (role, lx, lz, lh = 0, primary = true, placeType = type) => spots.push({ role, lx, lz, ly: F, lh, primary, placeType });

  switch (type) {
    case 'house': {
      fRug(B, 3.3, 2.3, 0, 0.0, rug);
      fBed(B, -w / 2 + 1.65, -d / 2 + 1.9, variant % 2 ? 'clothBlue' : 'clothRed');
      fTable(B, w / 2 - 2.15, -d / 2 + 2.25, 1.85, 1.0); fStool(B, w / 2 - 2.95, -d / 2 + 1.65); fStool(B, w / 2 - 1.35, -d / 2 + 1.65);
      fShelf(B, 0.35, -d / 2 + 0.42, 2.5, 3, 'mixed'); fBarrel(B, w / 2 - 0.8, -d / 2 + 0.85); fCrate(B, w / 2 - 1.95, -d / 2 + 0.95, 0.82, 0.2);
      fPlant(B, -w / 2 + 0.75, d / 2 - 1.1, 0.85); fLamp(B, 0, h - 0.82, 0.25);
      fArmchair(B, 2.6, 1.3, -0.6, cloth); fBookshelfLow(B, -2.4, 2.7, cloth);
      addSpot('villager', w / 2 - 2.15, -d / 2 + 3.25, Math.PI);
      break;
    }
    case 'camp_house': {
      fRug(B, 3.0, 2.2, 0, 0.1, rug);
      fBed(B, -w / 2 + 1.6, -d / 2 + 1.9, 'clothGreen'); fBed(B, w / 2 - 1.6, -d / 2 + 1.9, 'clothRed');
      fTable(B, 0, 0.9, 2.6, 1.3, 'woodDark'); fStool(B, -0.65, 0.05); fStool(B, 0.65, 0.05);
      fShelf(B, -1.2, -d / 2 + 0.42, 2.8, 3, 'mixed'); fCrate(B, w / 2 - 0.8, 0.8, 0.9, 0.15); fBarrel(B, -w / 2 + 0.75, 1.8, 0.9);
      B.box(3.0, 0.04, 1.7, 0, F + 0.86, 0.9, 'clothCream'); for (let i = 0; i < 4; i++) B.box(0.34, 0.03, 0.58, -1.0 + i * 0.66, F + 0.885, 0.9, i % 2 ? 'clothBlue' : 'clothRed');
      fLamp(B, 0, h - 0.82, 0.3);
      addSpot('villager', 0.9, 1.9, Math.PI * 0.9);
      break;
    }
    case 'tavern': {
      fRug(B, 5.2, 3.0, 0, 0.9, rug);
      B.box(7.0, 1.08, 0.96, -0.2, F + 0.54, -2.5, 'woodDark'); B.box(7.4, 0.14, 1.25, -0.2, F + 1.15, -2.5, 'wood');
      for (let i = 0; i < 5; i++) B.box(1.16, 0.68, 0.1, -3.0 + i * 1.4, F + 0.56, -1.99, 'woodLight');
      for (let i = 0; i < 6; i++) { B.cyl(0.1, 0.085, 0.24, -3.1 + i * 1.15, F + 1.34, -2.35 - (i % 2) * 0.3, i % 2 ? 'metal' : 'woodLight', 7); }
      B.cyl(0.26, 0.24, 0.16, 1.2, F + 1.31, -2.5, 'metalDark', 9); B.sphere(0.2, 1.2, F + 1.46, -2.5, 'metal', 1, 0.7, 1, 8);
      for (const xx of [-2.4, -0.2, 2.0]) { fStool(B, xx, -1.55, 'woodDark'); fStool(B, xx, -1.2, 'wood'); }
      fShelf(B, -1.45, -d / 2 + 0.48, 6.3, 3, 'bottles'); B.box(6.25, 0.09, 0.62, -1.45, F + 0.34, -d / 2 + 0.65, 'wood');
      fHearth(B, 3.75, -d / 2 + 1.4, -Math.PI / 2);
      fTable(B, 4.15, 2.05, 1.95, 1.05); fStool(B, 4.15, 1.25); fStool(B, 4.15, 2.85); fStool(B, 3.1, 2.05); fStool(B, 5.2, 2.05);
      fTable(B, -4.15, 2.2, 1.95, 1.05); fStool(B, -4.15, 1.4); fStool(B, -4.15, 3.0); fStool(B, -3.1, 2.2);
      fTable(B, 3.6, 3.72, 1.55, 0.9); fStool(B, 2.95, 3.72); fStool(B, 4.25, 3.72);
      fBarrel(B, -5.2, -3.85, 0.95); fBarrel(B, -4.35, -4.05, 0.85); fBarrel(B, -5.2, 3.9, 0.9); fCrate(B, 5.15, -3.95, 0.85, 0.3);
      for (const zz of [-2.7, 0, 2.7]) B.box(w, 0.16, 0.24, 0, h - 0.08, zz, trim);
      for (const [lx, lz] of [[-3.6, 0.6], [0.6, 1.2], [4.0, -0.1]]) fLamp(B, lx, h - 0.86, lz);
      // menu board
      B.box(2.6, 1.05, 0.1, 0.5, 2.55, -d / 2 + 0.3, 'woodDark'); B.box(2.3, 0.82, 0.12, 0.5, 2.55, -d / 2 + 0.36, 'clothCream');
      B.box(1.6, 0.07, 0.13, 0.5, 2.75, -d / 2 + 0.4, 'dark'); B.box(1.9, 0.06, 0.13, 0.5, 2.5, -d / 2 + 0.4, 'dark'); B.box(1.2, 0.06, 0.13, 0.5, 2.28, -d / 2 + 0.4, 'dark');
      addSpot('tavern_keeper', -0.2, -3.65, 0, true, 'tavern'); addSpot('villager', -4.15, 1.05, 0.2, false, 'tavern'); addSpot('villager', 3.15, 1.55, -0.8, false, 'tavern');
      break;
    }
    case 'smithy': {
      // forge (back-left)
      B.box(2.8, 0.95, 1.9, -w / 2 + 1.65, F + 0.475, -d / 2 + 1.35, 'stoneDark'); B.box(2.2, 0.16, 1.1, -w / 2 + 1.65, F + 1.02, -d / 2 + 1.35, 'ember');
      for (let i = 0; i < 5; i++) B.sphere(0.2 + (i % 2) * 0.08, -w / 2 + 1.05 + i * 0.3, F + 1.06, -d / 2 + 1.35 + (i % 3 - 1) * 0.2, i % 2 ? 'fire' : 'lava', 1, 0.6, 1, 6);
      B.box(2.3, 0.95, 1.2, -w / 2 + 1.65, F + 2.95, -d / 2 + 1.2, 'stone'); B.box(0.8, roofH + 0.7, 0.8, -w / 2 + 1.65, F + 3.5, -d / 2 + 1.2, 'stoneDark');
      // anvil
      fAnvil(B, -2.1, -1.05);
      // furnace (back-right)
      const fx = w / 2 - 1.55, fz = -d / 2 + 1.25;
      B.cyl(0.85, 1.0, 1.55, fx, F + 0.78, fz, 'stone', 10); B.cyl(0.45, 0.6, 0.5, fx, F + 1.78, fz, 'stoneDark', 8);
      B.box(0.8, 0.62, 0.3, fx, F + 0.55, fz + 0.9, 'dark'); B.box(0.56, 0.38, 0.12, fx, F + 0.46, fz + 1.06, 'fire');
      B.cyl(0.22, 0.26, 1.3, fx, F + 2.5, fz, 'metalDark', 8); B.cyl(0.42, 0.28, 0.3, fx, F + 3.15, fz, 'metalDark', 8);
      addStation('furnace', w / 2 - 2.75, -d / 2 + 2.25, 'Smelting Furnace');
      // workbench along right wall
      B.box(1.15, 0.14, 3.0, w / 2 - 0.95, F + 0.95, 1.35, 'wood'); for (const zz of [0.0, 2.7]) for (const xx of [-0.45, 0.45]) B.box(0.13, 0.92, 0.13, w / 2 - 0.95 + xx, F + 0.46, zz + 1.35, 'woodDark');
      B.box(0.5, 0.13, 0.2, w / 2 - 0.95, F + 1.1, 0.7, 'metalDark'); B.box(0.08, 0.75, 0.08, w / 2 - 0.65, F + 1.45, 1.7, 'woodDark'); B.box(0.32, 0.2, 0.1, w / 2 - 0.65, F + 1.86, 1.7, 'metal');
      addStation('workbench', w / 2 - 1.9, 1.35, 'Smith\'s Workbench');
      // weapon rack on back wall centre
      B.box(2.3, 1.7, 0.12, 0.55, 1.55, -d / 2 + 0.36, 'woodDark'); B.box(2.15, 0.1, 0.5, 0.55, 2.35, -d / 2 + 0.46, 'wood');
      for (let i = 0; i < 4; i++) { B.box(0.07, 1.45, 0.03, -0.25 + i * 0.52, 1.48, -d / 2 + 0.5, 'metal'); B.box(0.27, 0.06, 0.08, -0.25 + i * 0.52, 2.15, -d / 2 + 0.5, 'gold'); B.box(0.11, 0.28, 0.08, -0.25 + i * 0.52, 2.6, -d / 2 + 0.5, 'woodDark'); }
      // coal pile, water trough, supplies
      for (let i = 0; i < 9; i++) B.sphere(0.2 + (i % 3) * 0.04, -w / 2 + 0.65 + (i % 4) * 0.28, F + 0.16 + (i % 2) * 0.14, 1.55 + Math.floor(i / 4) * 0.3, 'dark', 1, 0.9, 1, 6);
      B.box(2.0, 0.62, 1.0, -w / 2 + 1.3, F + 0.31, 2.95, 'woodDark'); B.box(1.8, 0.08, 0.82, -w / 2 + 1.3, F + 0.63, 2.95, 'water');
      fBarrel(B, w / 2 - 0.75, 3.45, 0.9); fCrate(B, w / 2 - 1.8, 3.5, 0.85, 0.2); fCrate(B, 0.2, -d / 2 + 0.9, 0.8, 0.2);
      addStation('smithy', -2.1, -0.15, 'Anvil & Forge');
      addSpot('smith', -2.75, -0.25, 0.5);
      break;
    }
    case 'shop': {
      fRug(B, 4.0, 2.2, -0.3, 0.7, rug);
      B.box(6.8, 1.06, 0.92, -0.3, F + 0.53, -1.95, 'woodDark'); B.box(7.2, 0.14, 1.16, -0.3, F + 1.13, -1.95, 'wood');
      for (let i = 0; i < 5; i++) B.box(1.08, 0.64, 0.1, -2.95 + i * 1.33, F + 0.56, -1.46, 'woodLight');
      for (let i = 0; i < 5; i++) { B.cyl(0.17, 0.15, 0.2, -2.8 + i * 1.25, F + 1.3, -1.95, ['clothRed', 'metalDark', 'clothBlue', 'gold', 'clothGreen'][i], 8); const p = new BuilderProxy(B, -2.8 + i * 1.25, F + 1.45, -1.95, 0); p.sphere(0.15, 0, 0.1, 0, ['clothGreen', 'gold', 'bookRed', 'metal', 'clothGold'][i], 1, 1, 1, 6); }
      B.cyl(0.16, 0.14, 0.28, 1.6, F + 1.34, -1.95, 'glass', 7); B.cyl(0.13, 0.14, 0.28, 2.0, F + 1.34, -1.95, 'metalDark', 7); B.box(0.42, 0.12, 0.32, 2.0, F + 1.2, -1.95, 'wood');
      fShelf(B, -0.4, -d / 2 + 0.46, 7.2, 3, 'mixed');
      fTable(B, w / 2 - 1.85, 1.0, 1.55, 1.0); for (let i = 0; i < 4; i++) { B.sphere(0.16, w / 2 - 2.3 + (i % 2) * 0.8, F + 1.06, 0.75 + Math.floor(i / 2) * 0.5, ['clothRed', 'clothBlue', 'clothGreen', 'gold'][i], 1, 1.1, 1, 6); }
      fBarrel(B, -w / 2 + 0.9, 2.1, 0.95); fBarrel(B, -w / 2 + 1.75, 3.0, 0.85); fCrate(B, w / 2 - 0.85, 3.25, 0.9, 0.25); fCrate(B, w / 2 - 1.95, 3.35, 0.8, -0.1, 'wood'); fCrate(B, -w / 2 + 0.85, 3.35, 0.8, 0.3);
      // display cabinet on left wall
      B.box(0.6, 2.3, 2.4, -w / 2 + 0.55, F + 1.15, -1.2, 'woodDark'); B.box(0.66, 0.08, 2.2, -w / 2 + 0.55, F + 1.2, -1.2, 'wood'); B.box(0.66, 0.08, 2.2, -w / 2 + 0.55, F + 1.9, -1.2, 'wood');
      for (let i = 0; i < 4; i++) B.cyl(0.1, 0.1, 0.28, -w / 2 + 0.82, F + 1.38, -2.0 + i * 0.52, i % 2 ? 'clothBlue' : 'clothRed', 6);
      for (const [lx, lz] of [[-2.6, 0.5], [2.8, 0.5], [0.0, 1.9]]) fLamp(B, lx, h - 0.85, lz);
      // sacks & scales
      B.sphere(0.34, 3.7, F + 0.34, -3.3, 'clothCream', 1, 1.2, 1, 7); B.sphere(0.34, 4.25, F + 0.34, -3.2, 'clothCream', 1, 1.15, 1, 7);
      addSpot('merchant', -0.3, -3.05, 0, true, 'shop'); addSpot('villager', -3.4, 0.2, 0.9, false, 'shop');
      break;
    }
    case 'workshop': {
      fRug(B, 2.8, 1.8, 0.6, 0.7, rug);
      const bz = -d / 2 + 1.15;
      B.box(6.2, 0.15, 1.25, -0.2, F + 0.96, bz, 'wood'); B.box(6.0, 2.3, 0.14, -0.2, F + 1.25, bz - 0.68, 'woodDark');
      for (const xx of [-3.0, -0.8, 1.4, 2.75]) for (const zz of [-0.45, 0.45]) B.box(0.14, 0.94, 0.14, -0.2 + xx, F + 0.47, bz + zz, 'woodDark');
      // tools on board
      for (let i = 0; i < 7; i++) { const xx = -2.7 + i * 0.82; B.box(0.08, 0.72 + (i % 2) * 0.22, 0.06, xx, F + 1.45, bz - 0.58, 'wood'); B.box(0.3 + (i % 3) * 0.08, 0.18, 0.1, xx, F + 1.84 + (i % 2) * 0.11, bz - 0.55, i % 3 === 0 ? 'metalDark' : 'metal'); }
      B.box(0.7, 0.22, 0.38, -1.4, F + 1.14, bz, 'metalDark'); B.box(0.32, 0.36, 0.3, 0.2, F + 1.2, bz, 'woodLight'); B.cyl(0.14, 0.12, 0.46, 1.5, F + 1.26, bz, 'glass', 8); B.box(0.36, 0.1, 0.3, -2.3, F + 1.08, bz + 0.1, 'metal');
      addStation('workbench', -0.4, bz + 1.35, 'Workbench');
      // lumber rack right wall
      for (let i = 0; i < 5; i++) B.box(0.42, 0.42, 3.0, w / 2 - 0.6, F + 0.25 + (i % 2) * 0.42, -0.2 + (i > 1 ? 0.1 : 0), 'woodLight', 0, 0, 0);
      for (let i = 0; i < 4; i++) B.cyl(0.2, 0.22, 2.8, -w / 2 + 0.65, F + 0.24 + (i % 2) * 0.4, 0.4 + (i > 1 ? 0.45 : 0), 'wood', 7, Math.PI / 2);
      fBarrel(B, -w / 2 + 1.1, 3.15, 0.9); fCrate(B, w / 2 - 0.95, 3.2, 0.9, 0.2); fCrate(B, 0.4, 3.35, 0.8, -0.2, 'wood');
      // table with half-made item & side shelf
      fShelf(B, w / 2 - 1.55, -d / 2 + 0.45, 2.2, 3, 'mixed');
      fTable(B, 2.7, 0.55, 1.9, 1.05); B.box(0.9, 0.16, 0.5, 2.7, F + 1.02, 0.55, 'metalDark'); fStool(B, 2.7, 1.35); fLamp(B, 0, h - 0.85, 0.6);
      addSpot('villager', 2.2, 0.35, 0.4, true, 'workshop'); addSpot('lorekeeper', -2.6, 0.9, 1.2, false, 'workshop');
      break;
    }
    case 'shipwright': {
      fRug(B, 3.6, 2.0, 0.2, 0.0, rug);
      // large drafting table with ship model
      fTable(B, -0.4, -0.8, 3.9, 1.75, 'woodDark'); B.box(3.6, 0.04, 1.5, -0.4, F + 0.925, -0.8, 'clothCream');
      for (let i = 0; i < 3; i++) B.box(2.7 - i * 0.3, 0.03, 0.07, -0.4, F + 0.95, -1.15 + i * 0.3, 'clothBlue');
      // ship model on table
      B.box(0.62, 0.16, 1.25, 0.75, F + 1.02, -1.1, 'wood'); B.box(0.44, 0.24, 0.72, 0.75, F + 1.17, -1.15, 'woodLight'); B.cyl(0.035, 0.045, 0.9, 0.75, F + 1.65, -1.1, 'woodDark', 5);
      B.box(0.06, 0.62, 0.56, 0.75, F + 1.62, -1.04, 'clothCream');
      B.cyl(0.1, 0.1, 0.34, 0.3, F + 1.04, -0.25, 'metal', 7); B.cyl(0.32, 0.24, 0.24, -0.9, F + 0.99, -0.45, 'glass', 8); B.box(0.7, 0.05, 0.5, -2.0, F + 0.94, -0.9, 'clothBlue');
      addStation('shipwright', -0.4, -1.0, 'Shipwright\'s Drafting Table');
      // desk on right
      B.box(0.8, 0.95, 2.6, w / 2 - 0.75, F + 0.475, 1.85, 'woodDark'); B.box(1.0, 0.12, 2.8, w / 2 - 0.75, F + 1.0, 1.85, 'wood');
      B.cyl(0.09, 0.11, 1.0, w / 2 - 0.75, F + 1.55, 1.85, 'metal', 6); B.box(0.6, 0.08, 0.36, w / 2 - 0.75, F + 2.05, 1.85, 'gold');
      B.box(0.45, 0.06, 0.7, w / 2 - 0.75, F + 1.09, 1.2, 'clothCream'); B.cyl(0.06, 0.06, 0.26, w / 2 - 0.9, F + 1.2, 2.5, 'glass', 6);
      fShelf(B, -w / 2 + 1.7, -d / 2 + 0.45, 3.2, 3, 'mixed');
      // lumber + rope coils + anchor by the left wall
      for (let i = 0; i < 5; i++) B.box(0.42, 0.42, 3.1, -w / 2 + 0.65, F + 0.24 + (i % 2) * 0.42, 0.9, i % 2 ? 'woodLight' : 'wood');
      B.cyl(0.55, 0.55, 0.26, -w / 2 + 1.45, F + 0.13, 2.75, 'rope', 10); B.cyl(0.3, 0.3, 0.36, -w / 2 + 1.45, F + 0.2, 2.75, 'woodDark', 10);
      B.box(0.16, 2.2, 0.16, -w / 2 + 0.5, F + 1.1, -2.6, 'metalDark'); B.box(1.2, 0.18, 0.18, -w / 2 + 0.9, F + 1.75, -2.6, 'metalDark'); B.box(0.95, 0.24, 0.24, -w / 2 + 0.85, F + 0.12, -2.6, 'metalDark');
      B.cyl(0.6, 0.6, 0.18, -w / 2 + 1.55, F + 0.09, -2.8, 'metalDark', 12); B.cyl(0.2, 0.2, 0.22, -w / 2 + 1.55, F + 0.11, -2.8, 'woodDark', 8);
      // rolled sails & blueprints on shelf top-left
      for (let i = 0; i < 3; i++) B.cyl(0.16, 0.16, 1.5, -2.4 + i * 0.42, F + 2.5, -d / 2 + 0.5, 'clothCream', 7, 0, 0, Math.PI / 2);
      fBarrel(B, w / 2 - 0.8, -d / 2 + 0.85, 0.9); fCrate(B, w / 2 - 1.75, -d / 2 + 0.95, 0.85, 0.2);
      for (const [lx, lz] of [[-0.4, 1.35], [2.4, 1.2], [-2.6, 1.2]]) fLamp(B, lx, h - 0.86, lz);
      addSpot('shipwright', 1.8, 1.0, 0.3, true, 'shipwright'); addSpot('villager', -3.2, 0.0, 1.0, false, 'shipwright');
      break;
    }
    case 'boathouse': {
      fRug(B, 2.2, 1.5, -0.2, 0.3, rug);
      // station desk
      B.box(2.6, 1.0, 0.8, 1.95, F + 0.5, -d / 2 + 1.15, 'woodDark'); B.box(2.9, 0.13, 1.0, 1.95, F + 1.06, -d / 2 + 1.15, 'wood');
      B.box(1.0, 0.05, 0.66, 1.6, F + 1.15, -d / 2 + 1.15, 'clothCream'); B.box(0.26, 0.34, 0.22, 2.65, F + 1.32, -d / 2 + 1.15, 'glass');
      addStation('shipwright', 1.95, -d / 2 + 2.1, 'Shipwright\'s Desk');
      // half-built skiff on stands
      B.box(1.5, 0.46, 3.1, -2.0, F + 0.58, -0.3, 'wood'); B.box(1.25, 0.3, 2.8, -2.0, F + 0.9, -0.3, 'woodLight'); B.cone(0.8, 1.3, -2.0, F + 0.86, 1.6, 'wood', 4, Math.PI / 2, 0, Math.PI / 4);
      for (const zz of [0.55, -1.1]) B.box(1.9, 0.14, 0.24, -2.0, F + 0.34, zz, 'woodDark');
      for (let i = 0; i < 3; i++) B.box(0.1, 0.46, 2.8, -2.55 + i * 0.55, F + 1.06, -0.3, 'woodDark');
      for (let i = 0; i < 4; i++) B.cyl(0.14, 0.14, 2.5, -w / 2 + 0.52, F + 0.3 + (i % 2) * 0.3, 1.6, 'wood', 6, Math.PI / 2);
      B.cyl(0.45, 0.45, 0.22, 0.45, F + 0.11, 2.35, 'rope', 10); B.cyl(0.25, 0.25, 0.3, 0.45, F + 0.16, 2.35, 'woodDark', 8);
      fShelf(B, -0.9, -d / 2 + 0.44, 2.3, 3, 'mixed'); fBarrel(B, w / 2 - 0.8, 1.8, 0.9); fCrate(B, 2.85, 1.2, 0.82, 0.2); fLamp(B, 0.2, h - 0.82, 0.2);
      addSpot('shipwright', 0.95, -d / 2 + 2.6, -0.15, true, 'shipwright');
      break;
    }
    case 'counting_house': {
      // polished checker floor
      for (let ix = 0; ix < 5; ix++) for (let iz = 0; iz < 4; iz++) if ((ix + iz) % 2 === 0) B.box(w / 5 - 0.04, 0.025, d / 4 - 0.04, -w / 2 + w / 10 + ix * w / 5, F + 0.015, -d / 2 + d / 8 + iz * d / 4, 'stoneWarm');
      fRug(B, 3.4, 3.4, 0, 2.0, rug);
      // columns
      for (const sx of [-1, 1]) for (const zz of [-1.7, 1.9]) { B.cyl(0.42, 0.5, h - 0.2, sx * (w / 2 - 2.0), (h - 0.2) / 2 + 0.15, zz, 'stoneLight', 12); B.box(1.2, 0.3, 1.2, sx * (w / 2 - 2.0), 0.15, zz, 'stoneLight'); B.box(1.15, 0.28, 1.15, sx * (w / 2 - 2.0), h - 0.15, zz, 'gold'); const p = localToWorld(x, z, rot, sx * (w / 2 - 2.0), zz); S.colliders.push({ x: p.x, z: p.z, hw: 0.5, hd: 0.5, rot, kind: 'pillar', islandId: island.meta.id }); }
      // grand counter
      B.box(8.6, 1.12, 1.0, -0.6, F + 0.56, -2.15, 'woodDark'); B.box(9.0, 0.15, 1.25, -0.6, F + 1.19, -2.15, 'stoneLight');
      for (let i = 0; i < 6; i++) { B.box(1.25, 0.76, 0.12, -4.1 + i * 1.4, F + 0.58, -1.63, 'wood'); B.box(1.25, 0.12, 0.05, -4.1 + i * 1.4, F + 0.58, -1.56, 'gold'); }
      B.box(2.0, 0.4, 0.22, 1.2, F + 1.15, -1.65, 'woodDark');
      // shelves behind counter with ledgers
      fShelf(B, -1.7, -d / 2 + 0.46, 6.4, 3, 'books');
      B.cyl(0.28, 0.22, 0.5, 4.2, F + 1.25, -2.1, 'gold', 8); B.sphere(0.22, 4.2, F + 1.55, -2.1, 'gold', 1, 1, 1, 7);
      // vault door
      B.cyl(1.15, 1.15, 0.3, 4.55, 2.15, -d / 2 + 0.28, 'metalDark', 18, Math.PI / 2); B.cyl(0.92, 0.92, 0.34, 4.55, 2.15, -d / 2 + 0.3, 'metal', 18, Math.PI / 2); B.cyl(0.3, 0.3, 0.4, 4.55, 2.15, -d / 2 + 0.34, 'gold', 10, Math.PI / 2);
      B.box(1.5, 0.14, 0.07, 4.55, 2.15, -d / 2 + 0.46, 'gold'); B.box(0.14, 1.5, 0.07, 4.55, 2.15, -d / 2 + 0.46, 'gold');
      // side desks
      fTable(B, -w / 2 + 2.0, 2.55, 2.2, 1.1, 'woodDark'); B.box(0.6, 0.05, 0.46, -w / 2 + 2.0, F + 0.93, 2.55, 'clothCream'); B.cyl(0.07, 0.07, 0.3, -w / 2 + 2.5, F + 1.05, 2.4, 'glass', 6);
      fChair(B, -w / 2 + 2.0, 3.35, Math.PI); fTable(B, w / 2 - 2.0, 2.65, 2.2, 1.1, 'woodDark'); B.box(0.7, 0.06, 0.5, w / 2 - 2.0, F + 0.94, 2.65, 'clothBlue'); fChair(B, w / 2 - 2.0, 3.45, Math.PI);
      fBarrel(B, -w / 2 + 0.75, -d / 2 + 1.0, 0.9); fCrate(B, -w / 2 + 1.65, -d / 2 + 0.95, 0.85, 0.2); fCrate(B, 5.65, 0.1, 0.8, 0.2);
      B.sphere(0.24, 5.2, 1.08, 0.1, 'gold', 1, 1, 1, 7); B.sphere(0.2, 5.55, 1.05, 0.3, 'gold', 1, 1, 1, 7); B.box(1.1, 0.72, 0.9, 5.4, F + 0.36, 0.2, 'woodDark');
      // chandelier
      B.cyl(0.08, 0.08, 0.7, 0, h - 0.35, 0.0, 'gold', 6); B.cyl(1.15, 1.25, 0.14, 0, h - 0.75, 0.0, 'gold', 12); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; B.sphere(0.17, Math.sin(a) * 1.15, h - 0.58, Math.cos(a) * 1.15, 'lamp', 1, 1.3, 1, 6); }
      fPlant(B, -w / 2 + 0.8, 4.4, 1.0); fPlant(B, w / 2 - 0.8, 4.4, 1.0);
      addSpot('merchant_lord', -0.6, -3.35, 0, true, 'counting_house'); addSpot('villager', -w / 2 + 2.0, 3.1, Math.PI, false, 'counting_house');
      break;
    }
    case 'chapel': {
      fRug(B, 1.9, d - 3.4, 0, 0.9, 'rugRed'); // central aisle
      for (const sx of [-1, 1]) for (const zz of [-1.6, 0.6, 2.8]) {
        B.box(2.2, 0.52, 0.66, sx * 2.75, F + 0.26, zz, 'woodDark'); B.box(2.2, 0.78, 0.16, sx * 2.75, F + 0.62, zz - 0.34, 'wood'); B.box(2.3, 0.08, 0.7, sx * 2.75, F + 0.54, zz, 'wood');
        for (const k of [-0.75, 0.75]) B.box(0.16, 0.52, 0.6, sx * 2.75 + k, F + 0.26, zz, 'woodDark');
      }
      // altar dais
      B.box(5.2, 0.3, 2.6, 0, F + 0.15, -d / 2 + 2.5, 'stoneLight'); B.box(3.4, 0.95, 1.25, 0, F + 0.62, -d / 2 + 2.35, 'stone'); B.box(3.7, 0.14, 1.45, 0, F + 1.16, -d / 2 + 2.35, 'stoneLight');
      B.box(2.9, 0.04, 0.9, 0, F + 1.245, -d / 2 + 2.35, 'clothCream');
      for (const sx of [-1.1, -0.55, 0.55, 1.1]) { B.cyl(0.07, 0.09, 0.48, sx, F + 1.48, -d / 2 + 2.0, 'gold', 6); B.sphere(0.09, sx, F + 1.78, -d / 2 + 2.0, 'lamp', 1, 1.5, 1, 6); }
      B.box(0.5, 0.7, 0.4, 0, F + 1.6, -d / 2 + 2.5, 'gold'); B.sphere(0.26, 0, F + 2.05, -d / 2 + 2.5, 'gem', 1, 1.2, 1, 8);
      // statue
      B.box(1.5, 0.8, 1.5, -3.1, F + 0.4, -d / 2 + 1.55, 'stoneLight'); B.cyl(0.48, 0.62, 2.2, -3.1, F + 1.95, -d / 2 + 1.55, 'stoneLight', 9); B.sphere(0.36, -3.1, F + 3.25, -d / 2 + 1.55, 'stoneLight', 1, 1.1, 1, 9);
      B.cyl(0.1, 0.34, 1.4, -3.1, F + 3.55, -d / 2 + 1.55, 'stoneLight', 8); B.sphere(0.2, -3.1, F + 4.35, -d / 2 + 1.55, 'lamp', 1, 1.2, 1, 7);
      // candelabra by the door
      for (const sx of [-1, 1]) { B.cyl(0.08, 0.24, 0.08, sx * 1.75, F + 0.28, d / 2 - 1.7, 'gold', 8); B.cyl(0.045, 0.06, 1.5, sx * 1.75, F + 1.05, d / 2 - 1.7, 'gold', 6); for (const dx of [-0.24, 0, 0.24]) { B.cyl(0.035, 0.035, 0.36, sx * 1.75 + dx, F + 1.92, d / 2 - 1.7, 'clothCream', 5); B.sphere(0.075, sx * 1.75 + dx, F + 2.14, d / 2 - 1.7, 'lamp', 1, 1.5, 1, 6); } }
      B.cyl(0.22, 0.26, 2.0, 3.0, F + 1.0, 1.4, 'stoneLight', 10); B.cyl(0.6, 0.45, 0.3, 3.0, F + 2.0, 1.4, 'stoneLight', 10); B.sphere(0.26, 3.0, F + 2.3, 1.4, 'water', 1, 0.7, 1, 8);
      for (const zz of [-2.8, 0.2, 3.2]) B.box(w, 0.15, 0.24, 0, h - 0.07, zz, trim);
      for (const lz of [-1.8, 1.8]) fLamp(B, 0, h - 0.9, lz);
      addSpot('lorekeeper', 3.15, -d / 2 + 2.9, -0.2, true, 'chapel'); addSpot('villager', 2.75, 1.7, 0.2, false, 'chapel');
      break;
    }
    default: break;
  }

  // Convert spots to world-space
  const spotOut = spots.map(s => { const p = W(s.lx, s.ly, s.lz); return { role: s.role, x: p.x, y: p.y, z: p.z, heading: rot + s.lh, primary: s.primary, placeType: s.placeType, lx: s.lx, lz: s.lz }; });
  return { type, x, z, y: baseY, rot, dims: D, stations, spots: spotOut, world: { x, z } };
}

function fBarrelLocal(B, lx, ly, lz, s = 1) { B.cyl(0.42 * s, 0.48 * s, 0.95 * s, lx, ly + 0.48 * s, lz, 'woodDark', 9); B.cyl(0.44 * s, 0.44 * s, 0.08 * s, lx, ly + 0.32 * s, lz, 'metalDark', 9); B.cyl(0.41 * s, 0.41 * s, 0.08 * s, lx, ly + 0.72 * s, lz, 'metalDark', 9); }
function fCrateLocal(B, lx, ly, lz, s = 1, ry = 0) { B.box(0.9 * s, 0.82 * s, 0.9 * s, lx, ly + 0.41 * s, lz, 'woodLight', ry); B.box(0.94 * s, 0.09 * s, 0.94 * s, lx, ly + 0.6 * s, lz, 'woodDark', ry); }
function fPlantLocal(B, lx, ly, lz, s = 1) { B.cyl(0.28 * s, 0.22 * s, 0.48 * s, lx, ly + 0.24 * s, lz, 'woodDark', 8); B.sphere(0.4 * s, lx, ly + 0.82 * s, lz, 'clothGreen', 1, 1.15, 1, 7); B.sphere(0.28 * s, lx + 0.18 * s, ly + 1.08 * s, lz, 'leavesLight', 1, 1, 1, 6); }
function fArmchair(B, lx, lz, ry, cloth) { const p = new BuilderProxy(B, lx, F, lz, ry); p.box(1.15, 0.38, 1.05, 0, 0.32, 0, 'woodDark'); p.box(0.98, 0.26, 0.86, 0, 0.62, 0.04, cloth); p.box(1.15, 0.95, 0.26, 0, 0.82, -0.42, 'woodDark'); p.box(0.95, 0.74, 0.2, 0, 0.84, -0.27, cloth); for (const sx of [-1, 1]) p.box(0.2, 0.6, 1.05, sx * 0.52, 0.6, 0, 'woodDark'); }
function fBookshelfLow(B, lx, lz, cloth) { B.box(2.0, 1.05, 0.55, lx, F + 0.525, lz, 'woodDark'); B.box(2.08, 0.08, 0.62, lx, F + 1.05, lz, 'wood'); for (let i = 0; i < 4; i++) B.box(0.34, 0.26, 0.4, lx - 0.65 + i * 0.44, F + 1.22, lz, i % 2 ? cloth : 'clothCream'); }
function fAnvil(B, lx, lz) {
  B.cyl(0.42, 0.56, 0.72, lx, F + 0.36, lz, 'stoneDark', 9); B.box(1.0, 0.34, 0.48, lx, F + 0.9, lz, 'metalDark'); B.box(0.62, 0.2, 0.52, lx, F + 1.16, lz, 'metal'); B.box(0.34, 0.42, 0.44, lx - 0.42, F + 0.94, lz, 'metalDark');
  const horn = new BuilderProxy(B, lx + 0.55, F + 0.92, lz, 0); horn.cone(0.17, 0.62, 0, 0, 0, 'metalDark', 7, 0, -Math.PI / 2);
  B.box(0.07, 0.44, 0.07, lx + 0.3, F + 1.38, lz + 0.1, 'woodDark'); B.box(0.36, 0.16, 0.14, lx + 0.3, F + 1.62, lz + 0.1, 'metal');
}
