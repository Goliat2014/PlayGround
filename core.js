import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

export { THREE };

export const canvas = document.querySelector('#world');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

export const scene = new THREE.Scene();
scene.background = new THREE.Color('#84c5cf');
scene.fog = new THREE.FogExp2('#83c0c9', 0.00014);

// 60 km × 60 km open world: the camera has to see far islands and a huge sky dome.
export const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.25, 90000);

export const hemi = new THREE.HemisphereLight(0xdff5ff, 0x45654c, 1.7);
scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xffedc4, 2.9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -62;
sun.shadow.camera.right = 62;
sun.shadow.camera.top = 62;
sun.shadow.camera.bottom = -62;
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 420;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.035;
scene.add(sun);
scene.add(sun.target);
export const SUN_OFFSET = new THREE.Vector3(-70, 120, 66);

const materialCache = new Map();
export function mat(color, rough = 0.85, metalness = 0) {
  const key = `${color}|${rough}|${metalness}`;
  if (!materialCache.has(key)) materialCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness }));
  return materialCache.get(key);
}

export function uniqueMat(params) {
  return new THREE.MeshStandardMaterial(params);
}

export function mesh(geometry, material, parent = scene, cast = true, receive = true) {
  const m = new THREE.Mesh(geometry, material);
  parent.add(m);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

export function addBox(parent, material, w, h, d, x = 0, y = 0, z = 0, cast = true) {
  const m = mesh(new THREE.BoxGeometry(w, h, d), material, parent, cast, true);
  m.position.set(x, y, z);
  return m;
}

export function addCylinder(parent, material, rTop, rBottom, h, x = 0, y = 0, z = 0, segments = 12, cast = true) {
  const m = mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), material, parent, cast, true);
  m.position.set(x, y, z);
  return m;
}

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function roundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function fitText(ctx, text, maxWidth, startSize, fontFamily, weight = 'bold') {
  let size = startSize;
  do {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 16);
  return size;
}

export function makeSign(text, sub = '', opts = {}) {
  const W = 768;
  const H = 180;
  const bg = opts.bg ?? '#3c2115';
  const accent = opts.accent ?? '#edc660';
  const fg = opts.fg ?? '#fff0c6';
  const tex = canvasTexture(W, H, (ctx) => {
    roundedRect(ctx, 5, 5, W - 10, H - 10, 22);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = accent;
    ctx.stroke();
    roundedRect(ctx, 19, 19, W - 38, H - 38, 12);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(68, H / 2, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W - 68, H / 2, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const hasSub = Boolean(sub);
    const title = text.toUpperCase();
    const size = fitText(ctx, title, W - 180, hasSub ? 60 : 66, 'Georgia, serif');
    ctx.font = `bold ${size}px Georgia, serif`;
    ctx.fillStyle = fg;
    ctx.shadowColor = 'rgba(0,0,0,.55)';
    ctx.shadowBlur = 8;
    ctx.fillText(title, W / 2, hasSub ? 72 : H / 2 + 2);
    ctx.shadowBlur = 0;
    if (hasSub) {
      const subSize = fitText(ctx, sub.toUpperCase(), W - 190, 23, '"Trebuchet MS", sans-serif');
      ctx.font = `bold ${subSize}px "Trebuchet MS", sans-serif`;
      ctx.fillStyle = accent;
      ctx.fillText(sub.toUpperCase(), W / 2, 126);
    }
  });
  const material = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(opts.width ?? 5.6, opts.height ?? 1.32), material);
  sign.castShadow = false;
  sign.receiveShadow = false;
  return sign;
}

export function makeLabelSprite(text, accent = '#edc660') {
  const W = 640;
  const H = 128;
  const tex = canvasTexture(W, H, (ctx) => {
    roundedRect(ctx, 6, 14, W - 12, H - 28, 42);
    ctx.fillStyle = 'rgba(5,18,31,.88)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(48, H / 2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const size = fitText(ctx, text, W - 112, 43, '"Trebuchet MS", sans-serif');
    ctx.font = `bold ${size}px "Trebuchet MS", sans-serif`;
    ctx.fillStyle = '#f4fbff';
    ctx.fillText(text, W / 2 + 24, H / 2 + 2);
  });
  const material = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(4.9, 0.98, 1);
  sprite.renderOrder = 5;
  return sprite;
}

export const buildings = [];
export const stations = [];
export const chests = [];
export const enemies = [];
export const npcs = [];
export const colliders = [];
export const clouds = [];

export function addCollider(minX, maxX, minZ, maxZ, tag = '') {
  colliders.push({ minX, maxX, minZ, maxZ, tag });
}

export function addColliderFromCenter(x, z, w, d, tag = '') {
  addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, tag);
}

export function blockedAt(x, z, radius = 0.55) {
  for (const c of colliders) {
    if (x > c.minX - radius && x < c.maxX + radius && z > c.minZ - radius && z < c.maxZ + radius) return true;
  }
  return false;
}

export function clearRegistries() {
  for (const list of [buildings, stations, chests, enemies, npcs, colliders, clouds]) list.length = 0;
}
