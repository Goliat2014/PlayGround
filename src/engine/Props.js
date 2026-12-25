import * as THREE from 'three';
import { BIOMES } from '../data.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------
export const windowMat = new THREE.MeshStandardMaterial({ color: '#ffd88a', emissive: '#ff9b35', emissiveIntensity: 0.55, roughness: 0.4 });
export const flameMat = new THREE.MeshBasicMaterial({ color: '#ffb13b', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
export const flameCoreMat = new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });

const _matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (_matCache.has(key)) return _matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: opts.roughness ?? 0.82, metalness: opts.metalness ?? 0.03, ...opts });
  _matCache.set(key, m);
  return m;
}
export function basicMat(color, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, ...opts });
}

function texCanvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const _tex = {};
function patternTexture(kind) {
  if (_tex[kind]) return _tex[kind];
  let t;
  if (kind === 'wood') {
    t = texCanvas(256, 256, (g, w, h) => {
      g.fillStyle = '#f2e2c8'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        const y = i * (h / 6);
        g.fillStyle = i % 2 ? 'rgba(90,50,20,0.10)' : 'rgba(255,240,210,0.10)';
        g.fillRect(0, y, w, h / 6);
        g.strokeStyle = 'rgba(55,28,8,0.5)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
        for (let k = 0; k < 5; k++) {
          g.strokeStyle = 'rgba(80,42,15,0.18)'; g.lineWidth = 1.4;
          const yy = y + 8 + Math.random() * (h / 6 - 16);
          g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 6, w * 0.6, yy - 6, w, yy + 2); g.stroke();
        }
      }
    });
  } else if (kind === 'planks') {
    t = texCanvas(256, 256, (g, w, h) => {
      g.fillStyle = '#efe4d2'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        const x = i * (w / 8);
        g.fillStyle = i % 2 ? 'rgba(70,40,15,0.12)' : 'rgba(255,240,210,0.10)';
        g.fillRect(x, 0, w / 8, h);
        g.strokeStyle = 'rgba(50,26,8,0.55)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
        for (let k = 0; k < 4; k++) {
          const xx = x + 4 + Math.random() * (w / 8 - 8);
          g.strokeStyle = 'rgba(75,40,15,0.2)'; g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(xx, 0); g.bezierCurveTo(xx + 5, h * 0.3, xx - 4, h * 0.6, xx + 2, h); g.stroke();
        }
      }
    });
  } else if (kind === 'plaster') {
    t = texCanvas(256, 256, (g, w, h) => {
      g.fillStyle = '#faf3e6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) {
        g.fillStyle = `rgba(${120 + Math.random() * 50},${95 + Math.random() * 40},${65 + Math.random() * 30},${0.03 + Math.random() * 0.05})`;
        g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 14, 0, 7); g.fill();
      }
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = 'rgba(90,65,40,0.10)'; g.lineWidth = 1;
        g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + Math.random() * 30 - 15, y + Math.random() * 30); g.stroke();
      }
    });
  } else if (kind === 'stone') {
    t = texCanvas(256, 256, (g, w, h) => {
      g.fillStyle = '#efeae2'; g.fillRect(0, 0, w, h);
      const rows = 6, cols = 4;
      for (let r = 0; r < rows; r++) {
        const y = r * h / rows;
        for (let c = 0; c < cols; c++) {
          const x = c * w / cols + (r % 2 ? w / cols / 2 : 0);
          g.fillStyle = `rgba(${70 + Math.random() * 50},${65 + Math.random() * 45},${60 + Math.random() * 40},0.10)`;
          g.fillRect(x - w / cols, y, w / cols - 4, h / rows - 4);
          g.strokeStyle = 'rgba(30,24,18,0.42)'; g.lineWidth = 3.5;
          g.strokeRect(x - w / cols, y, w / cols, h / rows);
        }
      }
    });
  } else if (kind === 'roof') {
    t = texCanvas(256, 256, (g, w, h) => {
      g.fillStyle = '#f4ece2'; g.fillRect(0, 0, w, h);
      const rows = 8, cols = 8;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * w / cols + (r % 2 ? w / cols / 2 : 0), y = r * h / rows;
          g.fillStyle = `rgba(${40 + Math.random() * 30},${20 + Math.random() * 20},${15 + Math.random() * 15},${0.05 + Math.random() * 0.1})`;
          g.beginPath(); g.arc(x, y + h / rows, w / cols * 0.55, 0, Math.PI); g.fill();
          g.strokeStyle = 'rgba(30,15,10,0.45)'; g.lineWidth = 2.5;
          g.beginPath(); g.arc(x, y + h / rows, w / cols * 0.55, 0, Math.PI); g.stroke();
        }
        g.strokeStyle = 'rgba(30,15,10,0.4)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, r * h / rows); g.lineTo(w, r * h / rows); g.stroke();
      }
    });
  }
  t.repeat.set(2, 2);
  _tex[kind] = t;
  return t;
}

export function texturedMat(kind, color, rx = 2, ry = 2, opts = {}) {
  const base = patternTexture(kind);
  const t = base.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, color, roughness: opts.roughness ?? 0.86, metalness: opts.metalness ?? 0.03, ...opts });
}

function texMat(kind, color, rx, ry, opts) {
  // texture with UV repeat baked in a dedicated material
  return texturedMat(kind, color, rx, ry, opts);
}

export function makeLabelTexture(text, opts = {}) {
  const { w = 512, h = 128, bg = 'rgba(36,22,12,0.94)', fg = '#f7e3b0', border = '#c9a24b', font = 'bold 54px Georgia', padding = 14, sub = '' } = opts;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.clearRect(0, 0, w, h);
  if (bg) {
    g.fillStyle = bg; roundRect(g, 4, 4, w - 8, h - 8, 18); g.fill();
    g.strokeStyle = border; g.lineWidth = 5; roundRect(g, 9, 9, w - 18, h - 18, 14); g.stroke();
  }
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (sub) {
    g.fillText(text, w / 2, h * 0.4, w - padding * 2);
    g.font = '24px Georgia'; g.fillStyle = border; g.fillText(sub, w / 2, h * 0.76, w - padding * 2);
  } else {
    g.fillText(text, w / 2, h / 2 + 3, w - padding * 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export function makeTextPlane(text, width, height, opts = {}) {
  const t = makeLabelTexture(text, opts);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
  m.renderOrder = 3;
  return m;
}

export function makeTextSprite(text, opts = {}) {
  const { color = '#fff5dd', bg = 'rgba(10,20,32,0.72)', fontSize = 44, scale = 1 } = opts;
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.font = `600 ${fontSize}px "Inter", "Segoe UI", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = Math.min(480, g.measureText(text).width + 44);
  g.fillStyle = bg; roundRect(g, (512 - tw) / 2, 26, tw, 76, 20); g.fill();
  g.strokeStyle = 'rgba(240,200,110,0.55)'; g.lineWidth = 3; roundRect(g, (512 - tw) / 2, 26, tw, 76, 20); g.stroke();
  g.fillStyle = color; g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
  const s = new THREE.Sprite(mat); s.scale.set(4.6 * scale, 1.15 * scale, 1); s.renderOrder = 4;
  return s;
}

export function box(w, h, d, material, x = 0, y = 0, z = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv;
  return m;
}
export function cyl(rt, rb, h, material, x = 0, y = 0, z = 0, seg = 10, cast = true) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
  return m;
}
export function cone(r, h, material, x = 0, y = 0, z = 0, seg = 8) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------------------
export const BUILDING_STYLES = {
  tavern: { wall: '#f0dfbf', trim: '#4a2e1b', roof: '#a63a2e', stone: '#7d7466', ridge: 'z', roofH: 2.9, planks: 'plaster', label: 'Taverne' },
  shop: { wall: '#e9dcc1', trim: '#3e2a1c', roof: '#2f6987', stone: '#7a7268', ridge: 'z', roofH: 2.4, planks: 'plaster', label: 'Handelskontor' },
  schmied: { wall: '#8a7f72', trim: '#2f2824', roof: '#4a3d38', stone: '#5d5852', ridge: 'z', roofH: 2.2, planks: 'stone', label: 'Schmiede' },
  werft: { wall: '#c7a271', trim: '#51351f', roof: '#55666c', stone: '#736a5e', ridge: 'x', roofH: 2.3, planks: 'wood', label: 'Schiffswerft' },
  wohnhaus: { wall: '#e8d8ba', trim: '#4c3422', roof: '#a05338', stone: '#7f776a', ridge: 'z', roofH: 2.3, planks: 'plaster', label: 'Wohnhaus' },
  lager: { wall: '#b68c5a', trim: '#4b301c', roof: '#6d4a35', stone: '#756e64', ridge: 'x', roofH: 2.0, planks: 'wood', label: 'Lagerhaus' },
  hafen: { wall: '#dbc7a1', trim: '#3b2b20', roof: '#8a3f31', stone: '#777066', ridge: 'z', roofH: 2.1, planks: 'plaster', label: 'Hafenamt' },
  schwarzmarkt: { wall: '#6b5a4a', trim: '#241a15', roof: '#3a2a33', stone: '#49423e', ridge: 'z', roofH: 2.2, planks: 'wood', label: 'Schwarzmarkt' },
  hexenhaus: { wall: '#6c6353', trim: '#33261c', roof: '#4c3a4a', stone: '#554f46', ridge: 'z', roofH: 2.8, planks: 'wood', label: 'Kräuterhaus' }
};

export function createBuilding(opts) {
  const { type = 'wohnhaus', name = 'Haus', w = 9, d = 8, h = 4.4, story = 1, styleOverride = {} } = opts;
  const st = { ...(BUILDING_STYLES[type] || BUILDING_STYLES.wohnhaus), ...styleOverride };
  const g = new THREE.Group();
  g.name = `building_${type}`;
  const wallMat = texMat(st.planks === 'stone' ? 'stone' : st.planks, st.wall, Math.max(1, w / 4), Math.max(1, h / 3));
  const trimMat = mat(st.trim, { roughness: 0.8 });
  const stoneMat = texMat('stone', st.stone, 2, 2);
  const roofMat = texMat('roof', st.roof, Math.max(1, w / 3), Math.max(1, d / 3), { roughness: 0.8 });
  const darkWood = mat('#3e2a1b', { roughness: 0.85 });

  // foundation dug deep into the terrain so every building sits solidly on a slope
  g.add(box(w + 0.7, 5.2, d + 0.7, stoneMat, 0, -2.52, 0, true, true));
  g.add(box(w + 0.25, 0.28, d + 0.25, trimMat, 0, 0.13, 0));

  // walls
  g.add(box(w, h, d, wallMat, 0, h / 2 + 0.1, 0));
  // timber frame: corner posts + upper beam + lower beam
  const postX = w / 2 - 0.08, postZ = d / 2 - 0.08;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.3, h, 0.3, trimMat, sx * postX, h / 2 + 0.1, sz * postZ));
  for (const sz of [-1, 1]) {
    g.add(box(w + 0.1, 0.26, 0.28, trimMat, 0, h + 0.02, sz * postZ));
    g.add(box(w + 0.1, 0.22, 0.28, trimMat, 0, 0.35, sz * postZ));
    const bays = Math.max(2, Math.round(w / 3.4));
    for (let i = 1; i < bays; i++) g.add(box(0.22, h, 0.26, trimMat, -w / 2 + (w * i) / bays, h / 2 + 0.1, sz * (d / 2 + 0.02)));
  }
  for (const sx of [-1, 1]) {
    g.add(box(0.28, 0.26, d + 0.1, trimMat, sx * postX, h + 0.02, 0));
    g.add(box(0.28, 0.22, d + 0.1, trimMat, sx * postX, 0.35, 0));
    const bays = Math.max(2, Math.round(d / 3.4));
    for (let i = 1; i < bays; i++) g.add(box(0.26, h, 0.22, trimMat, sx * (w / 2 + 0.02), h / 2 + 0.1, -d / 2 + (d * i) / bays));
  }
  // diagonal timber braces on the front
  for (const sx of [-1, 1]) {
    const brace = box(0.18, Math.min(2.6, h * 0.55), 0.2, trimMat, sx * w * 0.3, h * 0.3, d / 2 + 0.08, false);
    brace.rotation.z = sx * 0.72; g.add(brace);
  }

  // roof (two thick slabs + gable ends)
  const ov = 0.55, rh = st.roofH * (h / 4.4) * 0.9 + 0.3;
  if (st.ridge === 'z') {
    const half = w / 2 + ov, slopeLen = Math.hypot(half, rh), ang = Math.atan2(rh, half);
    const left = box(slopeLen + 0.15, 0.24, d + ov * 2, roofMat, -half / 2, h + rh / 2 + 0.25, 0);
    left.rotation.z = ang; g.add(left);
    const right = box(slopeLen + 0.15, 0.24, d + ov * 2, roofMat, half / 2, h + rh / 2 + 0.25, 0);
    right.rotation.z = -ang; g.add(right);
    // gable triangles
    const tri = new THREE.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, rh); tri.closePath();
    const triGeo = new THREE.ShapeGeometry(tri);
    for (const sz of [-1, 1]) {
      const gm = new THREE.Mesh(triGeo, wallMat);
      gm.position.set(0, h + 0.08, sz * (d / 2 + 0.015)); gm.rotation.y = sz < 0 ? Math.PI : 0; gm.castShadow = true; g.add(gm);
      // little attic vent/window
      const vent = box(0.8, 0.8, 0.12, darkWood, 0, h + rh * 0.42, sz * (d / 2 + 0.06));
      g.add(vent);
    }
    // ridge beam
    g.add(box(0.24, 0.26, d + ov * 2 + 0.15, trimMat, 0, h + rh + 0.28, 0));
  } else {
    const half = d / 2 + ov, slopeLen = Math.hypot(half, rh), ang = Math.atan2(rh, half);
    const front = box(w + ov * 2, 0.24, slopeLen + 0.15, roofMat, 0, h + rh / 2 + 0.25, -half / 2);
    front.rotation.x = -ang; g.add(front);
    const back = box(w + ov * 2, 0.24, slopeLen + 0.15, roofMat, 0, h + rh / 2 + 0.25, half / 2);
    back.rotation.x = ang; g.add(back);
    const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, rh); tri.closePath();
    const triGeo = new THREE.ShapeGeometry(tri);
    for (const sx of [-1, 1]) {
      const gm = new THREE.Mesh(triGeo, wallMat);
      gm.position.set(sx * (w / 2 + 0.015), h + 0.08, 0); gm.rotation.y = sx * Math.PI / 2; gm.castShadow = true; g.add(gm);
    }
    g.add(box(w + ov * 2 + 0.15, 0.26, 0.24, trimMat, 0, h + rh + 0.28, 0));
  }

  // chimney
  const chX = w * 0.27, chZ = -d * 0.18;
  g.add(box(0.85, rh + 2.0, 0.85, stoneMat, chX, h + rh * 0.5 + 0.8, chZ));
  g.add(box(1.05, 0.25, 1.05, trimMat, chX, h + rh * 1.05 + 1.7, chZ));

  // front door
  const doorZ = d / 2 + 0.1;
  g.add(box(1.8, 2.65, 0.2, trimMat, 0, 1.38, doorZ - 0.02));
  const doorMat = texMat('planks', '#7b4c28', 1, 2);
  g.add(box(1.38, 2.35, 0.18, doorMat, 0, 1.25, doorZ + 0.08));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat('#e4b64c', { metalness: 0.75, roughness: 0.3 }));
  knob.position.set(0.45, 1.25, doorZ + 0.21); g.add(knob);
  g.add(box(2.4, 0.16, 0.8, stoneMat, 0, 0.08, d / 2 + 0.55));
  // small porch roof above the door
  g.add(box(2.6, 0.18, 1.15, roofMat, 0, 2.95, d / 2 + 0.42));
  for (const sx of [-1, 1]) g.add(box(0.16, 2.7, 0.16, trimMat, sx * 1.15, 1.45, d / 2 + 0.9));

  // windows (front, sides, back)
  const addWindow = (x, y, z, ry = 0, ww = 1.15, wh = 1.35) => {
    const wg = new THREE.Group();
    wg.add(box(ww + 0.28, wh + 0.28, 0.14, trimMat, 0, 0, 0));
    const glass = box(ww, wh, 0.1, windowMat, 0, 0, 0.05, false, false); wg.add(glass);
    wg.add(box(0.1, wh, 0.14, trimMat, 0, 0, 0.09)); wg.add(box(ww, 0.1, 0.14, trimMat, 0, 0, 0.09));
    // shutters
    for (const sx of [-1, 1]) wg.add(box(ww * 0.42, wh + 0.1, 0.08, mat(st.roof, { roughness: 0.8 }), sx * (ww / 2 + 0.42), 0, 0.02));
    wg.add(box(ww + 0.45, 0.14, 0.32, trimMat, 0, -wh / 2 - 0.16, 0.08));
    wg.position.set(x, y, z); wg.rotation.y = ry; g.add(wg);
  };
  const wy = h * 0.56 + 0.2;
  addWindow(-w * 0.3, wy, d / 2 + 0.07);
  addWindow(w * 0.3, wy, d / 2 + 0.07);
  if (h > 4.6) { addWindow(-w * 0.3, h * 0.25 + 0.35, d / 2 + 0.07, 0, 0.95, 1.0); addWindow(w * 0.3, h * 0.25 + 0.35, d / 2 + 0.07, 0, 0.95, 1.0); }
  for (const sx of [-1, 1]) {
    addWindow(sx * (w / 2 + 0.07), wy, -d * 0.22, sx * Math.PI / 2);
    addWindow(sx * (w / 2 + 0.07), wy, d * 0.22, sx * Math.PI / 2);
  }
  for (const sx of [-1, 1]) addWindow(sx * w * 0.27, wy, -d / 2 - 0.07, Math.PI);

  // hanging sign with the location's name
  const signW = Math.min(4.6, 2.2 + name.length * 0.24);
  const sign = makeTextPlane(name, signW, signW * 0.26, { w: 640, h: 166, font: 'bold 58px Georgia', sub: st.label.toUpperCase() });
  sign.position.set(0, h * 0.9 + 0.3, d / 2 + 0.92); g.add(sign);
  const bar = cyl(0.045, 0.045, signW + 0.5, darkWood, 0, h * 0.9 + 0.55, d / 2 + 0.6, 6);
  bar.rotation.z = Math.PI / 2; g.add(bar);
  for (const sx of [-1, 1]) {
    const chain = cyl(0.025, 0.025, 0.55, darkWood, sx * (signW / 2 - 0.1), h * 0.9 + 0.38, d / 2 + 0.92, 5);
    g.add(chain);
    // lanterns
    const lx = sx * 1.75;
    g.add(box(0.08, 0.08, 0.55, darkWood, lx, 2.95, d / 2 + 0.35));
    const lm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.3), windowMat); lm.position.set(lx, 2.74, d / 2 + 0.6); g.add(lm);
    g.add(box(0.38, 0.06, 0.38, darkWood, lx, 2.99, d / 2 + 0.6)); g.add(box(0.38, 0.06, 0.38, darkWood, lx, 2.5, d / 2 + 0.6));
  }

  // type-specific exterior dressing
  const extra = new THREE.Group();
  const crateMat = texMat('wood', '#a37645', 1, 1);
  const barrelMat = texMat('planks', '#7d5834', 2, 1);
  const addCrate = (x, z, s = 1, ry = 0.2) => { const c = box(0.95 * s, 0.95 * s, 0.95 * s, crateMat, x, 0.6 * s, z); c.rotation.y = ry; extra.add(c); const b = box(1.0 * s, 0.12 * s, 1.0 * s, darkWood, x, 0.6 * s, z); b.rotation.y = ry; extra.add(b); };
  const addBarrel = (x, z) => { const b = cyl(0.42, 0.46, 1.05, barrelMat, x, 0.55, z, 12); extra.add(b); for (const y of [0.22, 0.88]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.035, 5, 14), mat('#3a3632', { metalness: 0.5 })); ring.rotation.x = Math.PI / 2; ring.position.set(x, y, z); extra.add(ring); } };
  if (type === 'tavern') {
    addBarrel(-w / 2 - 0.8, d / 2 - 1.2); addBarrel(-w / 2 - 1.6, d / 2 - 0.6); addCrate(-w / 2 - 0.9, d / 2 - 2.3, 0.9, 0.2);
    // hanging octopus sign disc
    const oct = new THREE.Mesh(new THREE.CircleGeometry(0.52, 24), mat('#8e2c2c', { roughness: 0.6 }));
    oct.position.set(-2.1, h * 0.92, d / 2 + 0.96); extra.add(oct);
  } else if (type === 'shop') {
    // striped awning above windows
    for (let i = 0; i < 6; i++) {
      const stripe = box(w / 6 + 0.02, 0.1, 1.5, mat(i % 2 ? '#f3ead6' : '#3d7ea6', { roughness: 0.8 }), -w / 2 + w / 12 + (i * w) / 6, 2.85, d / 2 + 0.75);
      stripe.rotation.x = 0.28; extra.add(stripe);
    }
    addCrate(w / 2 + 0.9, d / 2 - 0.8, 1, 0.25); addCrate(w / 2 + 1.0, d / 2 - 1.9, 0.8, -0.1); addBarrel(w / 2 + 1.7, d / 2 - 0.4);
  } else if (type === 'schmied') {
    // forge fire glow outside beneath a stone hood
    extra.add(box(2.6, 2.6, 1.8, stoneMat, w / 2 + 1.7, 1.3, d / 2 - 1.2));
    const fire = box(1.2, 0.7, 0.2, new THREE.MeshBasicMaterial({ color: '#ff8a2a' }), w / 2 + 1.7, 1.6, d / 2 - 0.29, false, false); extra.add(fire);
    extra.add(box(2.9, 0.3, 2.2, trimMat, w / 2 + 1.7, 2.72, d / 2 - 1.2));
    // anvil
    const anvil = new THREE.Group();
    const am = mat('#34373d', { metalness: 0.75, roughness: 0.35 });
    anvil.add(box(0.9, 0.24, 0.42, am, 0, 1.2, 0)); anvil.add(box(0.5, 0.35, 0.34, am, 0, 0.95, 0)); anvil.add(box(0.72, 0.4, 0.55, am, 0, 0.6, 0));
    anvil.add(cyl(0.18, 0.22, 0.4, am, 0.58, 1.22, 0, 8));
    anvil.position.set(-w / 2 - 1.3, 0, d / 2 + 0.2); extra.add(anvil);
    // weapon rack
    for (let i = 0; i < 3; i++) { const sw = box(0.08, 1.6, 0.16, mat(i === 1 ? '#cfd6dd' : '#9aa1a8', { metalness: 0.7, roughness: 0.3 }), -w / 2 + 0.9 + i * 0.5, 1.4, d / 2 + 0.22); sw.rotation.z = -0.15 + i * 0.13; extra.add(sw); }
    addBarrel(w / 2 + 3.2, d / 2 - 2.6);
  } else if (type === 'werft') {
    // half-built boat hull beside the yard
    const hull = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mat('#8d5a32', { roughness: 0.8 }));
    hull.scale.set(1.2, 0.9, 2.6); hull.rotation.x = Math.PI; hull.position.set(w / 2 + 3.0, 1.9, d / 2 + 0.5); hull.castShadow = true; extra.add(hull);
    for (let i = 0; i < 4; i++) extra.add(box(0.22, 1.4, 0.22, darkWood, w / 2 + 1.4 + i * 1.1, 0.7, d / 2 + 0.5));
    // crane post
    extra.add(cyl(0.18, 0.24, 7.5, darkWood, -w / 2 - 1.7, 3.75, d / 2 - 1));
    const arm = box(5.2, 0.22, 0.22, darkWood, -w / 2 + 0.8, 7.25, d / 2 - 1); extra.add(arm);
    extra.add(cyl(0.03, 0.03, 3.8, mat('#c8b58c'), -w / 2 + 2.8, 5.4, d / 2 - 1, 5));
    addCrate(-w / 2 - 0.8, d / 2 + 0.4, 1.1, 0.15); addBarrel(-w / 2 - 1.9, d / 2 + 1.3); addBarrel(w / 2 + 0.9, d / 2 - 1.9);
  } else if (type === 'wohnhaus') {
    // flower boxes under the front windows
    for (const sx of [-1, 1]) {
      extra.add(box(1.3, 0.22, 0.36, darkWood, sx * w * 0.3, wy - 0.86, d / 2 + 0.25));
      for (let i = 0; i < 4; i++) {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), mat(['#e35d7a', '#f2c84b', '#e88b3a', '#d95b8a'][i % 4], { roughness: 0.7 }));
        fl.position.set(sx * w * 0.3 - 0.42 + i * 0.28, wy - 0.69, d / 2 + 0.3); extra.add(fl);
      }
    }
    addBarrel(w / 2 + 0.8, d / 2 - 0.8);
  } else if (type === 'lager') {
    // big double cargo doors
    extra.add(box(2.9, 3.1, 0.16, texMat('planks', '#835530', 2, 2), 0, 1.7, d / 2 + 0.16));
    extra.add(box(0.12, 3.1, 0.2, trimMat, 0, 1.7, d / 2 + 0.2));
    addCrate(-w / 2 - 1.1, d / 2 - 0.8, 1.1, 0.2); addCrate(-w / 2 - 1.2, d / 2 - 2.0, 0.9, -0.2); addCrate(-w / 2 - 0.1, d / 2 - 1.6, 0.8, 0.4); addBarrel(w / 2 + 1.0, d / 2 - 1.0); addBarrel(w / 2 + 1.7, d / 2 - 0.3);
  } else if (type === 'hafen') {
    addBarrel(-w / 2 - 1.0, d / 2 - 0.9); addCrate(w / 2 + 0.9, d / 2 - 0.8, 0.9, 0.3);
  } else if (type === 'schwarzmarkt' || type === 'hexenhaus') {
    addBarrel(-w / 2 - 0.9, d / 2 - 0.8); addBarrel(w / 2 + 1.0, d / 2 - 0.6);
    for (let i = 0; i < 5; i++) {
      const bottle = cyl(0.12, 0.16, 0.5, mat(['#6dd59c', '#b57ae0', '#f2c14e'][i % 3], { emissive: ['#1c5f3e', '#4b2b6b', '#6b5214'][i % 3], emissiveIntensity: 0.4 }), -w * 0.3 + i * 0.32, wy - 0.72, d / 2 + 0.3, 7);
      extra.add(bottle);
    }
  }
  g.add(extra);

  // local door position (world transform applied by caller)
  g.userData = {
    type, name, w, d, h, door: new THREE.Vector3(0, 0, d / 2 + 0.6), sign: new THREE.Vector3(0, 3.2, d / 2 + 0.9),
    collider: { hw: w / 2 + 0.2, hd: d / 2 + 0.2 }, chimney: new THREE.Vector3(chX, h + rh + 1.8, chZ), glowForge: type === 'schmied'
  };
  return g;
}

// ---------------------------------------------------------------------------
// Harbour props
// ---------------------------------------------------------------------------
export function createDock(length, width = 5.2) {
  // Pier deck runs along local -Z from 0 (shore end) to -length (sea end). Deck top at y=0.
  const g = new THREE.Group();
  const plankMat = texMat('planks', '#987044', 2, 1);
  const dark = mat('#4b3421', { roughness: 0.85 });
  const planks = 6;
  for (let i = 0; i < planks; i++) {
    const seg = length / planks;
    const p = box(width, 0.22, seg - 0.06, plankMat, 0, -0.11, -(seg * i + seg / 2));
    g.add(p);
  }
  // underside longitudinal beams
  for (const sx of [-1, 1]) g.add(box(0.28, 0.32, length, dark, sx * (width / 2 - 0.35), -0.32, -length / 2));
  // posts every ~7 m
  const posts = Math.max(3, Math.round(length / 7));
  for (let i = 0; i <= posts; i++) {
    const z = -(i / posts) * (length - 0.5);
    for (const sx of [-1, 1]) {
      g.add(cyl(0.2, 0.24, 7.5, dark, sx * (width / 2 - 0.1), -2.6, z, 8));
      // bollard / railing post above deck
      g.add(cyl(0.11, 0.13, 0.95, dark, sx * (width / 2 - 0.12), 0.45, z, 8));
      g.add(cyl(0.15, 0.15, 0.12, dark, sx * (width / 2 - 0.12), 0.95, z, 8));
    }
    // side rope rails
    if (i < posts) {
      const z2 = -((i + 1) / posts) * (length - 0.5);
      for (const sx of [-1, 1]) {
        const rope = cyl(0.035, 0.035, Math.abs(z2 - z), mat('#c5b184'), sx * (width / 2 - 0.12), 0.72, (z + z2) / 2, 5, false);
        rope.rotation.x = Math.PI / 2; g.add(rope);
      }
    }
  }
  // crates, barrels and lanterns along the pier
  const crateMat = texMat('wood', '#9c7244', 1, 1);
  const barrelMat = texMat('planks', '#7e5935', 2, 1);
  const crate = box(1.0, 1.0, 1.0, crateMat, width / 2 - 0.85, 0.5, -length * 0.28, true); crate.rotation.y = 0.2; g.add(crate);
  const crate2 = box(0.8, 0.8, 0.8, crateMat, width / 2 - 0.8, 0.4, -length * 0.28 - 1.25, true); crate2.rotation.y = -0.15; g.add(crate2);
  for (const [x, z] of [[-width / 2 + 0.85, -length * 0.2], [width / 2 - 0.85, -length * 0.72], [-width / 2 + 0.85, -length * 0.82]]) {
    g.add(cyl(0.4, 0.44, 1.0, barrelMat, x, 0.5, z, 12));
  }
  for (const [x, z] of [[-width / 2 + 0.12, -length * 0.1], [width / 2 - 0.12, -length * 0.55], [-width / 2 + 0.12, -length * 0.96], [width / 2 - 0.12, -length * 0.96]]) {
    g.add(cyl(0.07, 0.07, 2.3, dark, x, 1.15, z, 7));
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.34), windowMat); lamp.position.set(x, 2.4, z); g.add(lamp);
    g.add(box(0.45, 0.08, 0.45, dark, x, 2.68, z)); g.add(box(0.45, 0.08, 0.45, dark, x, 2.13, z));
  }
  g.userData = { length, width };
  return g;
}

export function createRamp(length, width, drop) {
  // visual ramp from shore deck height to pier top; box rotated about X. Normally slope = drop/length.
  const g = new THREE.Group();
  const plankMat = texMat('planks', '#987044', 2, 1);
  const dark = mat('#4b3421');
  const L = Math.hypot(length, drop);
  const slab = box(width, 0.22, L, plankMat, 0, 0, 0); slab.rotation.x = Math.atan2(drop, length); g.add(slab);
  for (const sx of [-1, 1]) {
    const beam = box(0.26, 0.3, L, dark, sx * (width / 2 - 0.2), -0.25, 0); beam.rotation.x = Math.atan2(drop, length); g.add(beam);
    for (let i = 0; i <= 4; i++) {
      const z = -L / 2 + (L * i / 4);
      const post = cyl(0.1, 0.12, 0.9, dark, sx * (width / 2 - 0.15), 0.3, z, 7); post.rotation.x = slab.rotation.x; g.add(post);
    }
  }
  return g;
}

export function createLampPost() {
  const g = new THREE.Group();
  const dark = mat('#2e2b29', { metalness: 0.45, roughness: 0.55 });
  g.add(cyl(0.09, 0.14, 3.6, dark, 0, 1.8, 0, 8));
  g.add(cyl(0.22, 0.26, 0.25, dark, 0, 0.12, 0, 8));
  const arm = box(0.9, 0.07, 0.07, dark, 0.4, 3.55, 0); g.add(arm);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.34), windowMat); lamp.position.set(0.8, 3.3, 0); g.add(lamp);
  g.add(cone(0.32, 0.26, dark, 0.8, 3.62, 0, 4));
  return g;
}

export function createFountain() {
  const g = new THREE.Group();
  const stone = texMat('stone', '#a9a193', 3, 1);
  const darkStone = mat('#7d786f', { roughness: 0.9 });
  g.add(cyl(3.2, 3.45, 0.9, stone, 0, 0.45, 0, 18));
  g.add(cyl(2.85, 2.85, 0.12, new THREE.MeshStandardMaterial({ color: '#2e9fc0', roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.88 }), 0, 0.9, 0, 18, false));
  g.add(cyl(0.55, 0.75, 2.2, darkStone, 0, 1.4, 0, 10));
  g.add(cyl(1.25, 0.6, 0.35, stone, 0, 2.65, 0, 14));
  g.add(cyl(1.0, 1.0, 0.1, mat('#49b7d1', { roughness: 0.2, transparent: true, opacity: 0.85 }), 0, 2.86, 0, 14, false));
  g.add(cyl(0.16, 0.22, 1.1, darkStone, 0, 3.35, 0, 8));
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mat('#d5b25a', { metalness: 0.65, roughness: 0.3 })); top.position.y = 3.98; g.add(top);
  return g;
}

export function createMarketStall(colorA = '#b53b3b', colorB = '#f3e4c4', sign = 'Markt') {
  const g = new THREE.Group();
  const wood = mat('#5a3b24', { roughness: 0.85 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cyl(0.09, 0.11, 2.9, wood, sx * 1.8, 1.45, sz * 1.1, 7));
  g.add(box(4.2, 0.18, 2.8, texMat('planks', '#a2784a', 2, 1), 0, 1.08, 0));
  g.add(box(3.9, 0.8, 0.14, texMat('planks', '#8b633d', 2, 1), 0, 0.6, 1.1));
  // sloped striped canopy
  for (let i = 0; i < 8; i++) {
    const stripe = box(4.8 / 8 + 0.01, 0.09, 3.4, mat(i % 2 ? colorA : colorB, { roughness: 0.8 }), -2.4 + 4.8 / 16 + (i * 4.8) / 8, 3.05, 0);
    stripe.rotation.x = 0.18; g.add(stripe);
  }
  // goods on the counter
  const goods = [['#e8b84a', 0.2, 1.35, 0.15], ['#d05a4a', -0.3, 1.35, 0.0], ['#6fae57', 0.6, 1.35, -0.2], ['#e3d5b5', -0.75, 1.3, -0.25], ['#8060b0', -1.1, 1.3, 0.1], ['#e08a3a', 0.95, 1.3, 0.1]];
  for (const [c, x, y, z] of goods) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), mat(c, { roughness: 0.7 })); b.position.set(x, y + 0.14, z + 0.35); b.castShadow = true; g.add(b);
  }
  g.add(box(0.8, 0.5, 0.6, mat('#b79766'), 1.4, 1.42, -0.4)); g.add(box(0.7, 0.45, 0.55, mat('#8c6a46'), -1.45, 1.4, -0.5));
  const label = makeTextPlane(sign, 2.9, 0.62, { w: 512, h: 110, font: 'bold 50px Georgia' }); label.position.set(0, 3.65, 1.25); g.add(label);
  return g;
}

export function createNoticeBoard() {
  const g = new THREE.Group();
  const wood = mat('#51351f', { roughness: 0.85 });
  for (const sx of [-1, 1]) g.add(box(0.2, 2.8, 0.2, wood, sx * 1.25, 1.4, 0));
  g.add(box(2.9, 1.8, 0.16, texMat('planks', '#b08656', 2, 1), 0, 1.9, 0));
  const roof = box(3.3, 0.14, 0.7, mat('#6c3d2a'), 0, 2.85, 0); roof.rotation.x = 0.12; g.add(roof);
  const colors = ['#f1e4c6', '#e9dcc0', '#f5ead0', '#e6d3ae'];
  for (let i = 0; i < 5; i++) {
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.68), new THREE.MeshStandardMaterial({ color: colors[i % 4], roughness: 0.9 }));
    paper.position.set(-0.9 + i * 0.43, 1.85 + (i % 2) * 0.16, 0.09); paper.rotation.z = (i - 2) * 0.035; g.add(paper);
  }
  const label = makeTextPlane('Anschlagbrett', 2.9, 0.55, { w: 512, h: 100, font: 'bold 46px Georgia', bg: '#33200f' });
  label.position.set(0, 2.62, 0.16); g.add(label);
  return g;
}

export function createWorkbench() {
  const g = new THREE.Group();
  const wood = texMat('planks', '#9a6f43', 2, 1), dark = mat('#4c331f');
  g.add(box(2.7, 0.2, 1.25, wood, 0, 1.1, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.18, 1.1, 0.18, dark, sx * 1.15, 0.55, sz * 0.45));
  g.add(box(2.2, 0.12, 0.8, dark, 0, 0.45, 0));
  // tools on top
  g.add(box(0.75, 0.08, 0.42, mat('#8a929a', { metalness: 0.65, roughness: 0.35 }), -0.75, 1.24, 0.1));
  g.add(box(0.12, 0.14, 0.7, dark, -0.42, 1.25, 0.1));
  const hammer = box(0.09, 0.09, 0.8, dark, 0.3, 1.28, 0.0); g.add(hammer); g.add(box(0.3, 0.2, 0.2, mat('#8f979e', { metalness: 0.7, roughness: 0.3 }), 0.3, 1.31, 0.42));
  const saw = box(0.9, 0.06, 0.24, mat('#b9c0c7', { metalness: 0.7, roughness: 0.3 }), 0.85, 1.25, -0.2); saw.rotation.y = 0.2; g.add(saw);
  for (let i = 0; i < 3; i++) g.add(box(0.85, 0.16, 0.3, wood, -0.6 + i * 0.08, 0.65 + i * 0.17, -0.1));
  return g;
}

export function createForgeStation() {
  const g = new THREE.Group();
  const stone = texMat('stone', '#726a62', 2, 1);
  const dark = mat('#2f2c2b', { metalness: 0.5, roughness: 0.6 });
  g.add(box(3.4, 1.3, 2.1, stone, 0, 0.65, 0));
  g.add(box(1.6, 0.28, 0.42, mat('#34383d', { metalness: 0.75, roughness: 0.35 }), 0, 1.5, 0.2));
  g.add(box(0.5, 0.38, 0.34, mat('#34383d', { metalness: 0.75, roughness: 0.35 }), 0, 1.22, 0.2));
  // glowing coals
  const coals = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 1.0), new THREE.MeshStandardMaterial({ color: '#ff7b1c', emissive: '#ff5a00', emissiveIntensity: 2.2, roughness: 0.6 }));
  coals.position.set(0, 1.32, -0.42); g.add(coals);
  g.add(box(0.6, 2.3, 0.6, stone, 1.1, 2.25, -0.75)); g.add(box(0.7, 0.2, 0.7, dark, 1.1, 3.45, -0.75));
  g.userData.isForge = true; g.userData.firePos = new THREE.Vector3(0, 1.7, -0.4).add(new THREE.Vector3(0, 0, 0.4));
  return g;
}

export function createCampfire() {
  const g = new THREE.Group();
  const stoneMat = mat('#6d675e', { roughness: 0.95 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + (i % 3) * 0.04, 0), stoneMat);
    s.position.set(Math.cos(a) * 0.9, 0.17, Math.sin(a) * 0.9); s.rotation.set(i, i * 2, i * 3); s.castShadow = true; g.add(s);
  }
  const logMat = mat('#4d321e', { roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const l = cyl(0.11, 0.13, 1.3, logMat, 0, 0.28, 0, 7);
    l.rotation.z = Math.PI / 2 - 0.45; l.rotation.y = (i / 4) * Math.PI * 2; g.add(l);
  }
  const flame = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.34 - i * 0.06, 1.2 - i * 0.18, 6), i === 0 ? flameMat : flameCoreMat);
    f.position.set((i - 1) * 0.16, 0.72 + i * 0.05, (i % 2) * 0.1 - 0.05); f.rotation.z = (i - 1) * 0.16; f.renderOrder = 4; flame.add(f);
  }
  g.add(flame);
  const light = new THREE.PointLight(0xff9c45, 16, 18, 2); light.position.set(0, 1.3, 0); g.add(light);
  g.userData = { flame, light, fire: true };
  return g;
}

export function createChest(tier = 'normal') {
  const g = new THREE.Group();
  const wood = tier === 'gold' ? texMat('planks', '#7c4d25', 2, 1) : texMat('planks', '#7a5a3a', 2, 1);
  const metal = mat(tier === 'gold' ? '#e0b34a' : '#6f747a', { metalness: 0.75, roughness: 0.32 });
  const base = new THREE.Group();
  base.add(box(1.25, 0.62, 0.82, wood, 0, 0.34, 0));
  for (const sx of [-1, -0.43, 0.43, 1]) base.add(box(0.09, 0.66, 0.87, metal, sx * 0.56, 0.34, 0));
  base.add(box(1.3, 0.1, 0.86, metal, 0, 0.07, 0));
  // front lock plate
  base.add(box(0.26, 0.3, 0.08, metal, 0, 0.48, 0.42));
  g.add(base);
  const lid = new THREE.Group();
  lid.position.set(0, 0.64, -0.41);
  const lidBox = box(1.3, 0.26, 0.86, wood, 0, 0.12, 0.41); lid.add(lidBox);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.3, 10, 1, false, 0, Math.PI), wood);
  top.rotation.z = Math.PI / 2; top.position.set(0, 0.24, 0.41); top.scale.set(1, 1, 0.9); top.castShadow = true; lid.add(top);
  for (const sx of [-1, -0.43, 0.43, 1]) {
    const band = box(0.09, 0.32, 0.88, metal, sx * 0.56, 0.14, 0.41); lid.add(band);
    const btop = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 5, 10, Math.PI), metal); btop.rotation.y = Math.PI / 2; btop.position.set(sx * 0.56, 0.24, 0.41); lid.add(btop);
  }
  lid.add(box(0.26, 0.22, 0.08, metal, 0, 0.28, 0.85));
  g.add(lid);
  g.userData = { lid, tier, opened: false };
  if (tier === 'gold') {
    // faint golden glow sprite
    const glowMat = new THREE.SpriteMaterial({ map: makeGlowTexture(), color: '#ffd77a', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    const glow = new THREE.Sprite(glowMat); glow.scale.set(3.2, 3.2, 1); glow.position.y = 0.7; g.add(glow);
    g.userData.glow = glow;
  }
  return g;
}

let _glowTex;
export function makeGlowTexture() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,240,190,0.8)'); gr.addColorStop(0.6, 'rgba(255,200,90,0.25)'); gr.addColorStop(1, 'rgba(255,180,60,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c); return _glowTex;
}

export function createSignpost(text, sub = '') {
  const g = new THREE.Group();
  const wood = mat('#4f3722'); g.add(cyl(0.1, 0.13, 2.6, wood, 0, 1.3, 0, 7));
  const label = makeTextPlane(text, 3.6, 0.9, { w: 640, h: 160, sub, font: 'bold 54px Georgia' }); label.position.set(0, 2.2, 0.13); g.add(label);
  return g;
}

export function createBanner(color = '#b53b3b', trim = '#e6c15a') {
  const g = new THREE.Group();
  const pole = mat('#3a2a1c'); g.add(cyl(0.06, 0.08, 6, pole, 0, 3, 0, 7));
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.4, 4, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide }));
  cloth.position.set(0.78, 4.45, 0); g.add(cloth);
  g.add(box(1.7, 0.1, 0.1, pole, 0.75, 5.7, 0));
  // emblem circle
  const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), new THREE.MeshStandardMaterial({ color: trim, roughness: 0.6, side: THREE.DoubleSide }));
  emblem.position.set(0.78, 4.55, 0.02); g.add(emblem);
  g.userData.cloth = cloth;
  return g;
}

export function createGrave() {
  const g = new THREE.Group();
  const stone = mat('#767a7d', { roughness: 0.95 });
  g.add(box(0.9, 1.25, 0.24, stone, 0, 0.62, 0)); g.add(box(0.2, 0.55, 0.26, stone, 0, 0.95, 0));
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 5), mat('#4d5143')); mound.scale.set(1, 0.35, 1.6); mound.position.set(0, 0.08, -0.7); g.add(mound);
  return g;
}

// ---------------------------------------------------------------------------
// Vegetation geometry factories
// ---------------------------------------------------------------------------
function xform(geo, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
  m.compose(new THREE.Vector3(...pos), q, new THREE.Vector3(...scale));
  geo.applyMatrix4(m);
  return geo;
}

function mergeAll(geos) {
  const clean = geos.map(geo => {
    // mergeGeometries needs identical attribute sets; keep only position + normal + uv
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    return g;
  });
  const merged = mergeGeometries(clean, false);
  merged.computeBoundingSphere();
  return merged;
}

export function treeKindFor(biome) {
  return (BIOMES[biome] && BIOMES[biome].tree) || 'oak';
}

// Returns { trunk: {geo, mat}, crown: {geo, mat} | null } in tree-local space (base y=0).
export function createTreeGeometries(kind) {
  const bark = '#6f4b2d', barkDark = '#5b3b25';
  const trunkParts = [], crownParts = [];
  const leaf = (color) => mat(color, { roughness: 0.88 });
  if (kind === 'palm') {
    // gently curved trunk built from 4 tilted segments
    const segH = 1.62, segs = 4;
    for (let i = 0; i < segs; i++) {
      const r0 = 0.34 - i * 0.03, r1 = 0.31 - i * 0.03;
      const g = new THREE.CylinderGeometry(r1, r0, segH + 0.1, 7);
      xform(g, [i * 0.245, i * segH + segH / 2, 0], [0, 0, -0.1]);
      trunkParts.push(g);
    }
    const xTop = 3 * 0.245 + 0.28, yTop = 4 * segH - 0.05;
    // crown base
    const base = new THREE.SphereGeometry(0.5, 8, 6); xform(base, [xTop, yTop, 0]); crownParts.push(base);
    // fronds: flattened cones radiating outward
    const frondGeo = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const g = new THREE.ConeGeometry(0.48, 3.8, 4);
      // cone points +Y by default; rotate to lie along +X then pitch down, then fan around Y
      g.rotateZ(-Math.PI / 2 - 0.32 - (i % 2) * 0.16);
      g.rotateY(a);
      g.scale(1, 0.34, 1);
      g.translate(xTop + Math.cos(a) * 1.55, yTop - 0.22 + (i % 3) * 0.12, -Math.sin(a) * 1.55);
      frondGeo.push(g);
    }
    const fronds = mergeAll(frondGeo);
    const mergedCrown = mergeAll([...crownParts, fronds]);
    const nutGeo = [];
    for (let i = 0; i < 3; i++) { const n = new THREE.SphereGeometry(0.2, 7, 6); xform(n, [xTop + Math.cos(i * 2.1) * 0.38, yTop - 0.28, Math.sin(i * 2.1) * 0.38]); nutGeo.push(n); }
    return {
      trunk: { geo: mergeAll(trunkParts), mat: mat(bark, { roughness: 0.92 }) },
      crown: { geo: mergedCrown, mat: leaf('#3d8c3d') }, nuts: { geo: mergeAll(nutGeo), mat: mat('#5a3d22', { roughness: 0.8 }) }
    };
  }
  if (kind === 'pine' || kind === 'snowpine') {
    const trunk = new THREE.CylinderGeometry(0.26, 0.42, 5.2, 7); xform(trunk, [0, 2.6, 0]); trunkParts.push(trunk);
    const layers = [[2.6, 5.6, 3.4, 4.6], [3.9, 4.7, 2.5, 3.9], [5.2, 3.5, 1.6, 3.2]];
    for (const [yr, h, r, yc] of layers) { const c = new THREE.ConeGeometry(r, h, 8); xform(c, [0, yc + 0.9, 0], [0, 0, 0]); crownParts.push(c); }
    return { trunk: { geo: mergeAll(trunkParts), mat: mat(barkDark) }, crown: { geo: mergeAll(crownParts), mat: leaf(kind === 'snowpine' ? '#dfeaf2' : '#2d6145') } };
  }
  if (kind === 'oak' || kind === 'willow' || kind === 'acacia') {
    const th = kind === 'acacia' ? 4.6 : 4.4;
    const trunk = new THREE.CylinderGeometry(0.34, 0.56, th, 8); xform(trunk, [0, th / 2, 0]); trunkParts.push(trunk);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      const br = new THREE.CylinderGeometry(0.14, 0.24, 2.8, 6); xform(br, [Math.cos(a) * 0.8, th * 0.82, Math.sin(a) * 0.8], [Math.sin(a) * 0.65, 0, -Math.cos(a) * 0.65]); trunkParts.push(br);
    }
    if (kind === 'acacia') {
      const flat = (r, y, z = 0, x = 0) => { const s = new THREE.IcosahedronGeometry(r, 1); xform(s, [x, y, z], [0, 0, 0], [1.9, 0.42, 1.55]); crownParts.push(s); };
      flat(2.5, th + 1.7); flat(1.8, th + 2.15, 0.8, 1.0); flat(1.7, th + 2.0, -0.9, -0.8);
    } else if (kind === 'willow') {
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9;
        const s = new THREE.SphereGeometry(1.9, 7, 5); xform(s, [Math.cos(a) * 1.65, th + 1.2 + (i % 2) * 0.4, Math.sin(a) * 1.65], [0, 0, 0], [0.9, 1.05, 0.9]); crownParts.push(s);
        const drape = new THREE.ConeGeometry(0.65, 3.2, 5); xform(drape, [Math.cos(a) * 2.6, th - 0.1, Math.sin(a) * 2.6], [0, 0, 0]); crownParts.push(drape);
      }
    } else {
      const blobs = [[0, th + 1.4, 0, 2.5], [1.5, th + 0.9, 0.6, 1.8], [-1.5, th + 1.0, -0.4, 1.9], [0.3, th + 2.5, -0.8, 1.7], [-0.5, th + 0.8, 1.5, 1.6]];
      for (const [x, y, z, r] of blobs) { const s = new THREE.IcosahedronGeometry(r, 1); xform(s, [x, y, z], [0, 0, 0], [1, 0.82, 1]); crownParts.push(s); }
    }
    return { trunk: { geo: mergeAll(trunkParts), mat: mat(kind === 'willow' ? '#574334' : bark) }, crown: { geo: mergeAll(crownParts), mat: leaf(kind === 'willow' ? '#6b7d4a' : kind === 'acacia' ? '#6c8a45' : '#3f7a3c') } };
  }
  if (kind === 'jungle') {
    const trunk = new THREE.CylinderGeometry(0.3, 0.5, 8.6, 7); xform(trunk, [0, 4.3, 0]); trunkParts.push(trunk);
    for (const [x, y, z, r] of [[0, 10.2, 0, 3.0], [2.2, 9.2, 0.5, 2.2], [-2.0, 9.4, -0.5, 2.3], [0.4, 11.5, -1.2, 2.0], [-0.3, 9.6, 2.1, 2.1], [1.2, 8.2, -1.8, 1.6]]) {
      const s = new THREE.IcosahedronGeometry(r, 1); xform(s, [x, y, z], [0, 0, 0], [1, 0.72, 1]); crownParts.push(s);
    }
    return { trunk: { geo: mergeAll(trunkParts), mat: mat('#5a412c') }, crown: { geo: mergeAll(crownParts), mat: leaf('#2f7a3e') } };
  }
  if (kind === 'cactus') {
    const body = new THREE.CylinderGeometry(0.42, 0.5, 4.4, 9); xform(body, [0, 2.2, 0]); trunkParts.push(body);
    const armL = new THREE.CylinderGeometry(0.25, 0.28, 1.8, 8); xform(armL, [-1.0, 2.7, 0], [0, 0, -0.25]); trunkParts.push(armL);
    const armL2 = new THREE.CylinderGeometry(0.22, 0.25, 1.4, 8); xform(armL2, [-1.25, 3.15, 0], [0, 0, 0.95]); trunkParts.push(armL2);
    const armR = new THREE.CylinderGeometry(0.24, 0.27, 1.5, 8); xform(armR, [0.95, 2.25, 0.1], [0, 0, 0.35]); trunkParts.push(armR);
    const armR2 = new THREE.CylinderGeometry(0.2, 0.24, 1.2, 8); xform(armR2, [1.28, 2.65, 0.1], [0, 0, -0.9]); trunkParts.push(armR2);
    return { trunk: { geo: mergeAll(trunkParts), mat: leaf('#4c8a4f') }, crown: null };
  }
  if (kind === 'cypress') {
    const trunk = new THREE.CylinderGeometry(0.24, 0.38, 3.0, 7); xform(trunk, [0, 1.5, 0]); trunkParts.push(trunk);
    const c = new THREE.ConeGeometry(1.45, 7.2, 8); xform(c, [0, 6.4, 0]); crownParts.push(c);
    const c2 = new THREE.ConeGeometry(1.0, 4.0, 8); xform(c2, [0, 9.0, 0]); crownParts.push(c2);
    return { trunk: { geo: mergeAll(trunkParts), mat: mat(barkDark) }, crown: { geo: mergeAll(crownParts), mat: leaf('#3f6b48') } };
  }
  if (kind === 'crystal') {
    const base = new THREE.CylinderGeometry(0.6, 0.95, 1.2, 6); xform(base, [0, 0.6, 0]); trunkParts.push(base);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.37, r = i === 0 ? 1.0 : 0.55, h = i === 0 ? 5.2 : 2.8 + (i % 2) * 0.9;
      const c = new THREE.ConeGeometry(r, h, 5); xform(c, [i === 0 ? 0 : Math.cos(a) * 0.8, 1.1 + h / 2, i === 0 ? 0 : Math.sin(a) * 0.8], [Math.sin(a) * 0.25, a, Math.cos(a) * 0.25]); crownParts.push(c);
    }
    return { trunk: { geo: mergeAll(trunkParts), mat: mat('#5e6b80', { roughness: 0.8 }) }, crown: { geo: mergeAll(crownParts), mat: new THREE.MeshStandardMaterial({ color: '#9fe9ff', emissive: '#3d9fcc', emissiveIntensity: 0.65, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.96 }) } };
  }
  // dead tree (volcanic / cursed)
  const trunk = new THREE.CylinderGeometry(0.26, 0.48, 4.6, 7); xform(trunk, [0, 2.3, 0], [0, 0, 0.08]); trunkParts.push(trunk);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.4, len = 2.4 + (i % 2) * 0.8;
    const br = new THREE.CylinderGeometry(0.07, 0.16, len, 5); xform(br, [Math.cos(a) * 0.75, 4.4 + (i % 2) * 0.4, Math.sin(a) * 0.75], [Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85]); trunkParts.push(br);
    const tw = new THREE.CylinderGeometry(0.04, 0.08, 1.4, 5); xform(tw, [Math.cos(a) * 1.55 + Math.cos(a + 1.4) * 0.4, 5.15 + (i % 2) * 0.45, Math.sin(a) * 1.55 + Math.sin(a + 1.4) * 0.4], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 1.2]); trunkParts.push(tw);
  }
  return { trunk: { geo: mergeAll(trunkParts), mat: mat('#463b36', { roughness: 0.95 }) }, crown: null };
}

export function createRockGeo() {
  const g = new THREE.DodecahedronGeometry(1, 0);
  // perturb vertices for a more natural silhouette
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i, p.getX(i) * (0.82 + Math.random() * 0.35), p.getY(i) * (0.62 + Math.random() * 0.3), p.getZ(i) * (0.82 + Math.random() * 0.35));
  }
  g.computeVertexNormals();
  return g;
}

export function createBushGeo() {
  const parts = [];
  for (const [x, y, z, r] of [[0, 0.55, 0, 0.75], [0.55, 0.45, 0.2, 0.55], [-0.5, 0.42, -0.15, 0.58], [0.1, 0.4, -0.5, 0.5]]) {
    const s = new THREE.IcosahedronGeometry(r, 1); xform(s, [x, y, z], [0, 0, 0], [1, 0.8, 1]); parts.push(s);
  }
  // berries (same material; we tint via instance color only for whole bush, so berries are not separate). Keep simple.
  return mergeAll(parts);
}

export function createGrassTuftGeo() {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const c = new THREE.ConeGeometry(0.12, 0.75 + (i % 2) * 0.2, 3);
    xform(c, [(i - 2) * 0.12, 0.35, (i % 2) * 0.1], [(i % 2 ? 0.18 : -0.15), i, 0]);
    parts.push(c);
  }
  return mergeAll(parts);
}

// Small pickup token (floating coin / loot orb)
export function createPickupMesh(kind = 'gold') {
  const colors = { gold: ['#ffd34e', '#b57b12'], dubloon: ['#e8e8f0', '#777f9a'], ruby: ['#ff4f76', '#8f1238'], loot: ['#baf1ff', '#4e8fb5'], fruit: ['#ff8c4c', '#b33b35'] };
  const [c1, c2] = colors[kind] || colors.loot;
  const g = new THREE.Group();
  if (kind === 'gold' || kind === 'dubloon') {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14), mat(c1, { metalness: 0.8, roughness: 0.25, emissive: c2, emissiveIntensity: 0.25 }));
    coin.rotation.x = Math.PI / 2; g.add(coin);
  } else if (kind === 'ruby') {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: c1, emissive: c1, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.2 }));
    g.add(gem);
  } else if (kind === 'fruit') {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshStandardMaterial({ color: '#ff7d3b', emissive: '#ff5722', emissiveIntensity: 0.75, roughness: 0.3 }));
    f.scale.y = 0.9; g.add(f);
    const leaf = cone(0.16, 0.3, mat('#4fa35a'), 0.05, 0.34, 0, 5); g.add(leaf);
  } else {
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), new THREE.MeshStandardMaterial({ color: c1, emissive: c2, emissiveIntensity: 0.55, roughness: 0.3 }));
    g.add(orb);
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: c1, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(1.7, 1.7, 1); g.add(glow);
  return g;
}
