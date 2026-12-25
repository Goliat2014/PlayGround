import * as THREE from 'three';
import { mat, box, cyl, cone, texturedMat, makeTextPlane, makeTextSprite, windowMat, createChest, makeGlowTexture } from './Props.js';
import { createCharacter, NPC_LOOKS, animateCharacter, buildWeaponMesh } from './Characters.js';

function rugTexture(colA = '#8c2f2f', colB = '#e2b85a', colC = '#243957') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d');
  g.fillStyle = colA; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = colB; g.lineWidth = 14; g.strokeRect(14, 14, 484, 292);
  g.strokeStyle = colC; g.lineWidth = 7; g.strokeRect(32, 32, 448, 256);
  g.save(); g.translate(256, 160); g.rotate(Math.PI / 4); g.fillStyle = colC; g.fillRect(-70, -70, 140, 140); g.strokeStyle = colB; g.lineWidth = 9; g.strokeRect(-70, -70, 140, 140); g.restore();
  g.fillStyle = colB; g.beginPath(); g.arc(256, 160, 26, 0, 7); g.fill();
  g.strokeStyle = colB; g.lineWidth = 4; g.beginPath(); g.moveTo(410, 70); g.lineTo(470, 70); g.moveTo(440, 40); g.lineTo(440, 100); g.stroke();
  g.beginPath(); g.moveTo(42, 250); g.lineTo(102, 250); g.moveTo(72, 220); g.lineTo(72, 280); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let _rugCache = {};
function rug(w, d, colA, colB, colC) {
  const key = colA + colB + colC;
  if (!_rugCache[key]) _rugCache[key] = rugTexture(colA, colB, colC);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: _rugCache[key], roughness: 0.95 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.receiveShadow = true; return m;
}

function tableSet(x, z, wood, accent = '#8c2f2f') {
  const g = new THREE.Group();
  g.add(box(2.0, 0.14, 1.2, wood, 0, 0.82, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.13, 0.8, 0.13, wood, sx * 0.82, 0.4, sz * 0.42));
  // plates / mugs
  for (const sx of [-1, 1]) {
    const plate = cyl(0.3, 0.3, 0.04, mat('#e8dfcd'), sx * 0.5, 0.92, 0.1, 12, false); g.add(plate);
    const food = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 5), mat('#b8703c')); food.position.set(sx * 0.5, 0.98, 0.1); food.scale.y = 0.6; g.add(food);
    const mug = cyl(0.11, 0.13, 0.28, mat('#9a7a52'), sx * 0.5 + 0.22, 1.0, -0.25, 8); g.add(mug);
  }
  // benches
  for (const sz of [-1, 1]) { g.add(box(2.2, 0.13, 0.45, wood, 0, 0.48, sz * 0.95)); g.add(box(0.14, 0.45, 0.4, wood, -0.8, 0.23, sz * 0.95)); g.add(box(0.14, 0.45, 0.4, wood, 0.8, 0.23, sz * 0.95)); }
  g.position.set(x, 0, z); return g;
}

function barrelStack(x, z, wood, count = 2) {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const b = cyl(0.42, 0.47, 1.08, wood, (i % 2) * 0.95, 0.54 + Math.floor(i / 2) * 1.05, (i > 1 ? 0.1 : 0), 12); g.add(b);
    g.add(cyl(0.46, 0.46, 0.08, mat('#34302d', { metalness: 0.5 }), (i % 2) * 0.95, 0.22 + Math.floor(i / 2) * 1.05, (i > 1 ? 0.1 : 0), 12));
    g.add(cyl(0.44, 0.44, 0.08, mat('#34302d', { metalness: 0.5 }), (i % 2) * 0.95, 0.88 + Math.floor(i / 2) * 1.05, (i > 1 ? 0.1 : 0), 12));
  }
  g.position.set(x, 0, z); return g;
}

function shelf(x, z, w, h, wood, ry = 0, colorful = true) {
  const g = new THREE.Group();
  g.add(box(w, h, 0.42, wood, 0, h / 2, 0));
  const cols = ['#b8453c', '#3e7d9f', '#d8a83f', '#5b9a62', '#8b5aa6', '#d5c6a5', '#b0623c'];
  const rows = Math.max(2, Math.floor(h / 0.72));
  for (let r = 0; r < rows; r++) {
    const y = 0.42 + r * 0.68;
    g.add(box(w + 0.12, 0.09, 0.52, mat('#4b301d'), 0, y, 0.06));
    const n = Math.floor(w / 0.42);
    for (let i = 0; i < n; i++) {
      if (Math.random() < 0.25) continue;
      const col = cols[Math.floor(Math.random() * cols.length)];
      const bh = 0.28 + Math.random() * 0.28, bw = 0.22 + Math.random() * 0.16;
      const item = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.28), mat(col, { roughness: 0.7 }));
      item.position.set(-w / 2 + 0.3 + i * (w - 0.5) / Math.max(1, n - 1), y + 0.06 + bh / 2, 0.08); item.castShadow = true; g.add(item);
    }
  }
  g.position.set(x, 0, z); g.rotation.y = ry; return g;
}

function fireplace(x, z, ry = 0) {
  const g = new THREE.Group();
  const stone = texturedMat('stone', '#847a6e', 2, 1);
  g.add(box(2.6, 2.5, 0.55, stone, 0, 1.25, 0));
  g.add(box(3.0, 0.3, 0.75, mat('#5c5249'), 0, 2.62, 0.03));
  g.add(box(1.4, 1.25, 0.2, mat('#1a1310'), 0, 0.68, 0.3));
  for (let i = 0; i < 3; i++) { const l = cyl(0.1, 0.11, 0.9, mat('#4a2f1b'), -0.3 + i * 0.3, 0.28, 0.48, 6); l.rotation.z = 1.25 + (i - 1) * 0.2; g.add(l); }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.85, 6), new THREE.MeshBasicMaterial({ color: '#ffac3e', transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }));
  flame.position.set(0, 0.68, 0.48); g.add(flame); g.userData.flame = flame;
  const gl = new THREE.PointLight('#ff9a45', 26, 15, 2); gl.position.set(0, 1.2, 1.1); g.add(gl); g.userData.light = gl;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: '#ffb45c', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(4.2, 4.2, 1); glow.position.set(0, 0.9, 0.55); g.add(glow);
  // mantel decor
  g.add(cyl(0.12, 0.16, 0.38, mat('#3f7b9a'), -0.9, 2.95, 0.08, 8)); g.add(cyl(0.1, 0.14, 0.3, mat('#b04e45'), 0.95, 2.91, 0.08, 8));
  g.position.set(x, 0, z); g.rotation.y = ry; return g;
}

function bed(x, z, ry = 0) {
  const g = new THREE.Group();
  const wood = mat('#5b3b25', { roughness: 0.85 });
  g.add(box(2.0, 0.35, 3.0, wood, 0, 0.35, 0));
  g.add(box(2.0, 1.15, 0.22, wood, 0, 0.75, -1.5));
  g.add(box(1.86, 0.32, 2.78, mat('#efe6d3', { roughness: 0.95 }), 0, 0.68, 0));
  g.add(box(1.9, 0.16, 1.9, mat('#3e6b86', { roughness: 0.95 }), 0, 0.86, 0.42));
  g.add(box(1.9, 0.05, 0.34, mat('#e6d7ad'), 0, 0.95, -0.55));
  const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 9, 7), mat('#f7f1e4', { roughness: 0.95 })); p1.scale.set(1.4, 0.42, 0.85); p1.position.set(0, 0.95, -1.12); g.add(p1);
  g.position.set(x, 0, z); g.rotation.y = ry; return g;
}

function buildRoom(type, building) {
  const g = new THREE.Group();
  const wood = texturedMat('wood', '#8c633b', 3, 2), darkWood = mat('#4a301d', { roughness: 0.85 }), plaster = texturedMat('plaster', '#e6d5b6', 3, 2);
  // floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.35, 10.8), texturedMat('planks', '#9b7448', 4, 4)); floor.position.y = -0.18; floor.receiveShadow = true; g.add(floor);
  // walls
  const walls = new THREE.Group();
  const back = box(13.6, 4.4, 0.38, plaster, 0, 2.2, -5.3); walls.add(back);
  for (const sx of [-1, 1]) { walls.add(box(0.38, 4.4, 10.8, plaster, sx * 6.6, 2.2, 0)); walls.add(box(0.45, 0.32, 10.8, darkWood, sx * 6.55, 4.42, 0)); walls.add(box(0.45, 0.25, 10.8, darkWood, sx * 6.55, 0.14, 0)); }
  // front low wall so the diorama feels enclosed but camera is unobstructed
  for (const sx of [-1, 1]) { walls.add(box(4.8, 1.1, 0.38, plaster, sx * 4.2, 0.55, 5.2)); walls.add(box(4.9, 0.16, 0.48, darkWood, sx * 4.2, 1.15, 5.2)); walls.add(box(0.2, 1.1, 0.5, darkWood, sx * 1.82, 0.55, 5.2)); }
  // timber framing on back wall
  walls.add(box(13.6, 0.32, 0.46, darkWood, 0, 4.42, -5.3)); walls.add(box(13.6, 0.25, 0.46, darkWood, 0, 0.2, -5.3));
  for (let i = -3; i <= 3; i++) walls.add(box(0.28, 4.4, 0.46, darkWood, i * 1.9, 2.2, -5.3));
  // windows on sides
  for (const sx of [-1, 1]) for (const z of [-2.2, 1.2]) {
    walls.add(box(0.3, 1.6, 1.3, darkWood, sx * 6.62, 2.5, z));
    walls.add(box(0.2, 1.25, 0.95, new THREE.MeshStandardMaterial({ color: '#86c9ee', emissive: '#4d9bd6', emissiveIntensity: 0.75, roughness: 0.2 }), sx * 6.72, 2.5, z));
  }
  g.add(walls);

  // helper to place wall text
  const npcSpot = building.type === 'schmied' ? [-2.6, -2.8] : building.type === 'werft' ? [-2.8, -2.3] : [2.4, -3.2];

  if (type === 'tavern') {
    g.add(rug(5.2, 3.3, '#7e2c2c', '#e0b75a', '#223650')); g.children[g.children.length - 1].position.set(0.4, 0.02, 0.7);
    // bar counter
    g.add(box(6.2, 1.15, 1.1, wood, -1.4, 0.58, -1.9)); g.add(box(6.6, 0.16, 1.45, darkWood, -1.4, 1.22, -1.85));
    g.add(box(0.24, 1.2, 1.2, darkWood, -4.45, 0.6, -1.9)); g.add(box(0.24, 1.2, 1.2, darkWood, 1.65, 0.6, -1.9));
    for (let i = 0; i < 4; i++) g.add(cyl(0.2, 0.25, 0.09, darkWood, -3.6 + i * 1.4, 0.5, -1.9, 8, false));
    // mugs + bottles on bar
    for (let i = 0; i < 5; i++) g.add(cyl(0.09, 0.11, 0.26, mat('#c9a46a'), -3.8 + i * 1.05, 1.43, -1.75, 8));
    for (let i = 0; i < 4; i++) g.add(cyl(0.07, 0.1, 0.42, mat(['#5f8f57', '#8b5aa6', '#b06a38', '#467895'][i], { roughness: 0.3 }), -3.5 + i * 0.6, 1.86, -2.35, 8));
    g.add(shelf(-1.2, -4.75, 6.8, 3.0, darkWood, 0));
    // tables
    g.add(tableSet(3.8, 1.2, wood)); g.add(tableSet(4.1, -2.5, wood)); g.add(tableSet(-3.9, 2.9, wood));
    g.add(fireplace(-5.8, -0.8, Math.PI / 2));
    g.add(barrelStack(-5.1, -3.0, wood, 3)); g.add(barrelStack(5.3, 3.6, wood, 2));
    // chandelier
    g.add(cyl(0.05, 0.05, 2.6, mat('#2e2925'), 0.4, 4.8, 0.2, 5));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.08, 6, 16), mat('#3a3028')); ring.rotation.x = Math.PI / 2; ring.position.set(0.4, 3.5, 0.2); g.add(ring);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(cyl(0.05, 0.06, 0.35, mat('#f4e4bf'), 0.4 + Math.cos(a) * 0.8, 3.72, 0.2 + Math.sin(a) * 0.8, 6)); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffd278' })); fl.position.set(0.4 + Math.cos(a) * 0.8, 3.98, 0.2 + Math.sin(a) * 0.8); g.add(fl); }
    const pl = new THREE.PointLight('#ffd08a', 24, 18, 2); pl.position.set(0.4, 3.4, 0.5); g.add(pl);
    const sign = makeTextPlane(building.name, 5.6, 0.95, { w: 720, h: 122, font: 'bold 58px Georgia', sub: 'TAVERNE · SPEIS & TRANK' }); sign.position.set(-2.2, 3.85, -5.08); g.add(sign);
    // menu board
    g.add(box(1.9, 2.0, 0.12, mat('#2f2a25'), 4.6, 2.6, -5.1)); const menu = makeTextPlane('Fischcurry 32 G\nRum 14 G\nEintopf 18 G', 1.6, 1.7, { w: 300, h: 320, font: 'bold 34px Georgia', sub: '' }); menu.position.set(4.6, 2.6, -5.02); g.add(menu);
  } else if (type === 'shop' || type === 'schwarzmarkt' || type === 'hexenhaus') {
    const dark = type !== 'shop';
    const wallCol = dark ? '#4d3f57' : '#e6d5b6';
    g.add(rug(4.3, 2.7, dark ? '#3f3157' : '#274f68', '#d9b25b', '#8c2f35')).position.set(0.5, 0.02, 1.5);
    // counter
    g.add(box(5.4, 1.1, 1.1, wood, -0.9, 0.56, -1.8)); g.add(box(5.8, 0.16, 1.4, darkWood, -0.9, 1.2, -1.78));
    for (let i = 0; i < 6; i++) { const cols = dark ? ['#b26ad6', '#6de09a', '#f0b44c', '#e35d8e', '#72c9ef', '#e7e1f2'] : ['#d95d4e', '#e2b046', '#6da05e', '#4b8db5', '#e8dcc3', '#b77a47']; const sack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 7), mat(cols[i % cols.length], { roughness: 0.7 })); sack.scale.set(1, 0.75, 0.9); sack.position.set(-3.1 + i * 0.86, 1.48, -1.62 + (i % 2) * 0.22); sack.castShadow = true; g.add(sack); }
    g.add(shelf(-2.6, -4.75, 5.6, 3.6, darkWood, 0, true)); g.add(shelf(-5.8, -1.8, 4.6, 3.6, darkWood, Math.PI / 2, true)); g.add(shelf(5.7, -1.6, 4.4, 3.4, darkWood, -Math.PI / 2, true));
    g.add(barrelStack(4.8, 3.4, wood, 2));
    // crates stacked
    g.add(box(1.0, 1.0, 1.0, wood, 4.8, 0.5, -0.6)); g.add(box(0.9, 0.9, 0.9, wood, 4.7, 1.45, -0.6)); g.add(box(0.85, 0.8, 0.85, wood, 3.7, 0.4, 0.35));
    // scales on counter
    g.add(cyl(0.05, 0.05, 0.5, mat('#c9a24b', { metalness: 0.7, roughness: 0.3 }), 1.3, 1.55, -1.7, 6)); g.add(box(0.9, 0.06, 0.08, mat('#c9a24b', { metalness: 0.7 }), 1.3, 1.85, -1.7)); for (const sx of [-1, 1]) g.add(cyl(0.24, 0.2, 0.06, mat('#c9a24b', { metalness: 0.7 }), 1.3 + sx * 0.42, 1.48, -1.7, 10));
    const sign = makeTextPlane(building.name, 5.8, 0.95, { w: 720, h: 122, font: 'bold 58px Georgia', sub: dark ? 'SCHWARZMARKT · DISKRET' : 'HANDELSKONTOR · FAIRER PREIS' }); sign.position.set(0, 3.92, -5.08); g.add(sign);
    g.add(fireplace(-5.8, 2.6, Math.PI / 2)); // warmth / light source
    if (dark) { for (let i = 0; i < 5; i++) { const col = ['#b26ad6', '#6de09a', '#f0b44c'][i % 3]; const fl = new THREE.PointLight(col, 8, 8, 2); fl.position.set(-4 + i * 2, 2.6, -3.8); g.add(fl); } }
  } else if (type === 'schmied') {
    g.add(rug(3.6, 2.4, '#4e403a', '#b98443', '#2b2b31')).position.set(1.2, 0.02, 1.6);
    // forge
    g.add(box(3.2, 2.6, 1.7, texturedMat('stone', '#6e655c', 2, 1), 3.9, 1.3, -4.2));
    g.add(box(2.0, 0.18, 0.95, new THREE.MeshStandardMaterial({ color: '#ff8a2c', emissive: '#ff5a12', emissiveIntensity: 2.4, roughness: 0.5 }), 3.8, 1.58, -3.7)); // coals top surface
    g.add(box(2.2, 2.2, 0.4, texMatStoneDark(), 3.8, 2.5, -3.0)); // hood front
    g.add(box(1.1, 3.2, 1.1, texturedMat('stone', '#6e655c', 2, 1), 4.6, 3.6, -4.3));
    g.add(cyl(1.05, 1.2, 2.0, mat('#2a2725', { metalness: 0.4 }), 2.15, 1.0, -3.3, 10)); // quench barrel? outer
    g.add(cyl(0.9, 0.9, 0.08, mat('#3d8aa0', { roughness: 0.2, transparent: true, opacity: 0.85 }), 2.15, 1.82, -3.3, 12, false));
    const forgeGlow = new THREE.PointLight('#ff8c3a', 36, 16, 2); forgeGlow.position.set(3.8, 2.2, -2.8); g.add(forgeGlow); g.userData.forgeGlow = forgeGlow;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: '#ff9b45', transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(4.5, 4.5, 1); sp.position.set(3.8, 2.0, -3.4); g.add(sp);
    // anvil in center
    const am = mat('#33373d', { metalness: 0.75, roughness: 0.35 });
    const anvilP = new THREE.Group(); anvilP.add(box(1.6, 0.22, 0.6, am, 0, 1.0, 0)); anvilP.add(box(0.85, 0.4, 0.55, am, 0, 0.7, 0)); anvilP.add(box(0.7, 0.5, 0.7, wood, 0, 0.25, 0)); const horn = cone(0.3, 0.65, am, 1.05, 1.02, 0, 7); horn.rotation.z = -Math.PI / 2; anvilP.add(horn); anvilP.position.set(1.2, 0, 0.2); g.add(anvilP);
    g.add(shelf(-5.7, -2.0, 4.4, 3.4, darkWood, Math.PI / 2, false));
    // weapon rack on back wall (left)
    g.add(box(3.8, 0.25, 0.3, darkWood, -2.8, 3.0, -5.0)); g.add(box(3.8, 0.25, 0.3, darkWood, -2.8, 1.0, -5.0));
    for (let i = 0; i < 4; i++) { const w = buildWeaponMesh(['eisenschwert', 'axt', 'spitzhacke', 'krummsaebel'][i]); w.position.set(-4.2 + i * 0.95, 1.4, -4.78); w.scale.setScalar(0.95); g.add(w); }
    g.add(barrelStack(5.4, 2.2, wood, 2));
    const sign = makeTextPlane(building.name, 5.0, 0.85, { w: 640, h: 110, font: 'bold 58px Georgia', sub: 'SCHMIEDE · FEUER & STAHL' }); sign.position.set(-2.6, 3.95, -5.08); g.add(sign);
  } else if (type === 'werft') {
    g.add(rug(3.4, 2.4, '#274a5e', '#d7b262', '#3a2a20')).position.set(-0.4, 0.02, 1.4);
    // big drafting table with ship plans
    g.add(box(3.8, 0.16, 2.0, wood, -0.7, 1.02, -0.9));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.16, 1.0, 0.16, darkWood, -0.7 + sx * 1.55, 0.5, -0.9 + sz * 0.75));
    const plan = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.55), new THREE.MeshStandardMaterial({ map: makeBlueprintTexture(), roughness: 0.9 })); plan.rotation.x = -Math.PI / 2; plan.position.set(-0.7, 1.11, -0.9); g.add(plan);
    // model ship on table
    g.add(cyl(0.1, 0.1, 1.3, mat('#4f321e'), -2.1, 1.2, -0.4, 6)); const msail = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.75), new THREE.MeshStandardMaterial({ color: '#f2e7cf', side: THREE.DoubleSide })); msail.position.set(-2.1, 1.65, -0.38); g.add(msail);
    // hull under construction (left side)
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1.45, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat('#8f5d34', { roughness: 0.85 })); hull.scale.set(0.85, 1.25, 2.3); hull.rotation.x = Math.PI; hull.position.set(-4.0, 1.15, 0.9); hull.castShadow = true; g.add(hull);
    for (let i = 0; i < 4; i++) g.add(box(0.18, 1.3, 0.18, darkWood, -4.9 + i * 0.6, 0.65, 0.9));
    // wall shelves / tools / wheel
    g.add(shelf(-5.75, -2.7, 3.8, 3.3, darkWood, Math.PI / 2, false));
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.11, 7, 18), mat('#6a4628')); wheel.position.set(3.8, 2.7, -5.0); g.add(wheel);
    for (let i = 0; i < 4; i++) { const sp = box(0.12, 1.7, 0.12, mat('#6a4628'), 3.8, 2.7, -5.0); sp.rotation.z = i * Math.PI / 4; g.add(sp); }
    for (let i = 0; i < 3; i++) { const coil = new THREE.Mesh(new THREE.TorusGeometry(0.36 + i * 0.04, 0.11, 6, 14), mat('#c7b081')); coil.rotation.x = Math.PI / 2; coil.position.set(0.5 + i * 0.45, 0.13 + i * 0.05, 3.3); g.add(coil); }
    g.add(box(1.05, 0.9, 1.05, wood, 4.8, 0.45, 0.4)); g.add(box(0.9, 0.75, 0.9, wood, 4.7, 1.28, 0.4));
    g.add(cyl(0.07, 0.07, 1.3, mat('#3a3632', { metalness: 0.6 }), 2.8, 0.65, -3.8, 6));
    const l = new THREE.PointLight('#ffd391', 22, 15, 2); l.position.set(0.5, 3.8, 1.5); g.add(l);
    const sign = makeTextPlane(building.name, 5.4, 0.9, { w: 720, h: 120, font: 'bold 58px Georgia', sub: 'SCHIFFSWERFT · ENTWURF & BAU' }); sign.position.set(1.8, 3.92, -5.08); g.add(sign);
  } else if (type === 'lager') {
    for (let i = 0; i < 7; i++) {
      const x = -4.8 + (i % 4) * 1.6 + (i > 3 ? 0.8 : 0), z = -3.6 + (i > 3 ? 1.6 : 0);
      const s = 1.1 + (i % 2) * 0.25; g.add(box(s, s, s, texturedMat('wood', '#9c7244', 1, 1), x, s / 2, z));
      if (i % 3 === 0) g.add(box(s * 0.8, s * 0.8, s * 0.8, texturedMat('wood', '#8c6238', 1, 1), x + 0.1, s + s * 0.4, z - 0.05));
    }
    g.add(barrelStack(4.7, -2.8, wood, 4)); g.add(barrelStack(1.8, 0.8, wood, 3)); g.add(barrelStack(-4.9, 2.0, wood, 2));
    g.add(shelf(-5.7, 0.0, 5.0, 3.6, darkWood, Math.PI / 2, false));
    // sacks
    for (let i = 0; i < 5; i++) { const sack = new THREE.Mesh(new THREE.SphereGeometry(0.5, 9, 7), mat('#bfa87c', { roughness: 0.95 })); sack.scale.set(1, 0.82, 0.85); sack.position.set(3.6 + (i % 3) * 0.8, 0.4, 2.6 + Math.floor(i / 3) * 0.8); g.add(sack); }
    g.add(cyl(0.7, 0.6, 0.95, wood, 4.4, 0.48, -0.5, 12));
    // hanging lanterns
    for (const [x, z] of [[-2.5, 0], [3.2, 1.5]]) { g.add(cyl(0.04, 0.04, 1.8, mat('#2d2824'), x, 4.2, z, 5)); const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.42), windowMat); lamp.position.set(x, 3.25, z); g.add(lamp); const pl = new THREE.PointLight('#ffcf86', 18, 14, 2); pl.position.set(x, 3.2, z); g.add(pl); }
    g.add(rug(4.5, 2.7, '#4e3c2e', '#b08d55', '#2c3f4e')).position.set(0, 0.02, 2.2);
    const sign = makeTextPlane(building.name, 5.0, 0.88, { w: 640, h: 112, font: 'bold 58px Georgia', sub: 'LAGERHAUS · FRACHT & VORRÄTE' }); sign.position.set(0, 3.88, -5.08); g.add(sign);
  } else { // wohnhaus
    g.add(rug(4.0, 2.7, '#7a3a36', '#e0bd75', '#31465e')).position.set(0.6, 0.02, 1.8);
    g.add(bed(-3.9, -2.6, 0.25));
    g.add(fireplace(4.9, -3.9, 0));
    // dining table + chairs
    const dt = tableSet(1.1, 2.4, wood); g.add(dt);
    g.add(box(1.2, 0.12, 0.9, wood, 1.1, 0.72, 2.4));
    g.add(shelf(-5.7, -0.2, 3.6, 3.2, darkWood, Math.PI / 2, true));
    // armchair
    const chair = new THREE.Group(); chair.add(box(1.2, 0.45, 1.1, mat('#7b3932', { roughness: 0.9 }), 0, 0.45, 0)); chair.add(box(1.2, 1.2, 0.28, mat('#7b3932'), 0, 1.1, -0.5)); for (const sx of [-1, 1]) chair.add(box(0.24, 0.65, 1.1, mat('#6c2f2b'), sx * 0.62, 0.75, 0)); chair.position.set(3.2, 0, 1.4); chair.rotation.y = -0.6; g.add(chair);
    // potted plant
    g.add(cyl(0.38, 0.3, 0.55, mat('#9b5a3c'), 5.3, 0.28, 2.4, 9));
    for (let i = 0; i < 6; i++) { const lf = cone(0.2, 1.2, mat('#4d8d48'), 5.3 + Math.cos(i) * 0.22, 1.1, 2.4 + Math.sin(i) * 0.22, 5); lf.rotation.z = Math.cos(i) * 0.55; lf.rotation.x = Math.sin(i) * 0.55; g.add(lf); }
    g.add(cyl(0.05, 0.05, 1.5, mat('#2e2925'), 1.1, 4.7, 1.9, 5));
    const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.6, 10, 1, true), mat('#d9b067', { side: THREE.DoubleSide })); lamp.position.set(1.1, 3.85, 1.9); g.add(lamp);
    const pl = new THREE.PointLight('#ffce8a', 24, 16, 2); pl.position.set(1.1, 3.4, 1.9); g.add(pl);
    const sign = makeTextPlane(building.name, 5.0, 0.86, { w: 640, h: 110, font: 'bold 58px Georgia', sub: 'WOHNHAUS · HEIMAT' }); sign.position.set(0.6, 3.92, -5.08); g.add(sign);
  }
  return g;
}

function texMatStoneDark() { return mat('#4a453f', { roughness: 0.9 }); }
let _bp;
function makeBlueprintTexture() {
  if (_bp) return _bp;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = 'rgba(90,65,35,0.5)'; g.lineWidth = 2;
  for (let x = 0; x <= 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.strokeStyle = '#3f2f1f'; g.lineWidth = 5; g.beginPath(); g.moveTo(110, 128); g.quadraticCurveTo(170, 70, 400, 110); g.lineTo(400, 160); g.quadraticCurveTo(220, 185, 110, 128); g.stroke();
  g.beginPath(); g.moveTo(265, 95); g.lineTo(265, 40); g.moveTo(215, 55); g.lineTo(315, 55); g.stroke();
  g.strokeRect(265, 42, 70, 45); g.beginPath(); g.arc(265, 128, 4, 0, 7); g.fill();
  g.font = 'bold 18px Georgia'; g.fillStyle = '#4a3520'; g.fillText('MÖWE-KLASSE · KIEL 1:50', 22, 236);
  _bp = new THREE.CanvasTexture(c); _bp.colorSpace = THREE.SRGBColorSpace; return _bp;
}

export class InteriorManager {
  constructor(game) {
    this.game = game;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1018');
    this.scene.fog = new THREE.Fog('#0c1018', 30, 62);
    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
    this.camera.position.set(0, 9.2, 12.6); this.camera.lookAt(0, 1.4, -1.0);
    this.ambient = new THREE.HemisphereLight('#ffe9c8', '#3a2c24', 1.25); this.scene.add(this.ambient);
    const key = new THREE.DirectionalLight('#ffe3ba', 1.9); key.position.set(4, 11, 8); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -9; key.shadow.camera.right = 9; key.shadow.camera.top = 9; key.shadow.camera.bottom = -9; key.shadow.camera.far = 30; key.shadow.bias = -0.001; this.scene.add(key);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.active = null;
    this.cache = new Map();
    this.playerChar = createCharacter({ ...NPC_LOOKS.player, noCape: true, name: '', nameTag: false });
    this.playerChar.group.visible = false; this.root.add(this.playerChar.group);
    this.promptTarget = null;
  }

  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  enter(building) {
    const key = building.id;
    if (!this.cache.has(key)) {
      const group = buildRoom(building.interiorType, building);
      // NPC owner
      let npcChar = null, npcSpot = null;
      const npcName = building.npcName || '';
      if (npcName) {
        const lookKey = building.npcLook || (building.interiorType === 'tavern' ? 'mara' : building.interiorType === 'shop' ? 'hendrik' : building.interiorType === 'schmied' ? 'bruno' : building.interiorType === 'werft' ? 'ole' : building.interiorType === 'schwarzmarkt' ? 'vex' : 'islander');
        npcChar = createCharacter({ ...NPC_LOOKS[lookKey], name: npcName, tagY: 2.85 });
        npcSpot = building.interiorType === 'schmied' ? [-2.6, -2.8] : building.interiorType === 'werft' ? [-2.8, -2.3] : building.interiorType === 'tavern' ? [-1.0, -3.4] : [1.2, -3.5];
        // NPC behind the counter, facing the customer (+Z)
        npcChar.group.position.set(npcSpot[0], 0, npcSpot[1]); npcChar.group.rotation.y = 0;
        npcChar.baseY = 1;
        group.add(npcChar.group);
      }
      // loot chest for every interior (once per save)
      const chestId = `chest_${key}`;
      const chest = createChest('normal');
      const chestPos = building.interiorType === 'lager' ? [4.2, 2.2] : building.interiorType === 'werft' ? [4.4, 2.9] : building.interiorType === 'schmied' ? [-3.8, 2.8] : building.interiorType === 'tavern' ? [5.1, 0.3] : building.interiorType === 'wohnhaus' ? [-0.3, -3.9] : building.interiorType === 'shop' || building.interiorType === 'schwarzmarkt' ? [-3.8, 2.8] : [4.2, 2.6];
      chest.position.set(chestPos[0], 0, chestPos[1]); chest.rotation.y = building.interiorType === 'wohnhaus' ? 0 : building.interiorType === 'tavern' ? -0.7 : 0.3;
      group.add(chest);
      const chestOpened = (this.game.state?.openedChests || []).includes(chestId);
      chest.userData.lid.rotation.x = chestOpened ? -1.75 : 0; chest.userData.opened = chestOpened; if (chest.userData.glow) chest.userData.glow.visible = !chestOpened;
      const entry = { group, npcChar, npcName, chest, chestId, chestPos, building };
      // exit door mat
      const matDoor = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), new THREE.MeshStandardMaterial({ color: '#e0b760', roughness: 0.8, emissive: '#6b4a16', emissiveIntensity: 0.3 })); matDoor.rotation.x = -Math.PI / 2; matDoor.position.set(0, 0.03, 4.4); group.add(matDoor);
      const exitLabel = makeTextSprite('⬅ Ausgang (E)', { scale: 0.8, color: '#ffe9b8' }); exitLabel.position.set(0, 1.6, 4.55); group.add(exitLabel); entry.exitLabel = exitLabel;
      this.cache.set(key, entry);
    }
    const entry = this.cache.get(key);
    // ensure chest state is up to date
    const opened = (this.game.state?.openedChests || []).includes(entry.chestId);
    entry.chest.userData.opened = opened; entry.chest.userData.lid.rotation.x = opened ? -1.75 : 0; if (entry.chest.userData.glow) entry.chest.userData.glow.visible = !opened;
    this.root.clear();
    this.root.add(entry.group);
    this.playerChar.group.visible = true; this.root.add(this.playerChar.group);
    this.playerChar.group.position.set(0, 0, 3.6); this.playerChar.group.rotation.y = Math.PI;
    this.camera.position.set(0, 9.2, 12.6); this.camera.lookAt(0, 1.4, -1.0);
    this.camera.aspect = window.innerWidth / window.innerHeight; this.camera.updateProjectionMatrix();
    this.active = entry;
    return entry;
  }

  exit() {
    this.active = null; this.playerChar.group.visible = false; this.root.clear(); this.promptTarget = null;
  }

  update(dt, moveVec, sprint) {
    if (!this.active) return;
    const ch = this.playerChar;
    const g = ch.group;
    const speed = 5.2 * (sprint ? 1.35 : 1);
    let moving = 0;
    if (moveVec && (Math.abs(moveVec.x) + Math.abs(moveVec.z) > 0.02)) {
      const len = Math.hypot(moveVec.x, moveVec.z);
      const vx = (moveVec.x / len) * speed, vz = (moveVec.z / len) * speed;
      g.position.x = THREE.MathUtils.clamp(g.position.x + vx * dt, -5.7, 5.7);
      g.position.z = THREE.MathUtils.clamp(g.position.z + vz * dt, -4.3, 4.55);
      // simple furniture keep-out zones
      this._collide(g.position);
      const targetYaw = Math.atan2(vx, vz);
      let dy = targetYaw - g.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      g.rotation.y += dy * Math.min(1, dt * 12);
      moving = 1;
    }
    animateCharacter(ch, dt, moving * speed);
    // animate NPC idle
    const npc = this.active.npcChar;
    if (npc) animateCharacter(npc, dt, 0);
    const fire = this.active.group.userData.flame;
    if (fire) { fire.scale.y = 0.9 + Math.sin(performance.now() * 0.009) * 0.14; }
    // prompt target: npc, chest, exit
    const px = g.position.x, pz = g.position.z;
    let target = null;
    if (npc && Math.hypot(px - npc.group.position.x, pz - npc.group.position.z) < 4.6) target = { kind: 'npc', entry: this.active, label: `Sprechen · ${this.active.npcName}`, dist: Math.hypot(px - npc.group.position.x, pz - npc.group.position.z) };
    const cpos = this.active.chest.position;
    if (Math.hypot(px - cpos.x, pz - cpos.z) < 2.6) {
      const d = Math.hypot(px - cpos.x, pz - cpos.z) - 1.2;
      if (!target || d < target.dist) target = { kind: 'chest', entry: this.active, label: this.active.chest.userData.opened ? 'Truhe (leer)' : 'Truhe öffnen', dist: d };
    }
    if (pz > 3.55 && (!target || 0.2 < target.dist)) target = { kind: 'exit', entry: this.active, label: 'Zurück nach draußen', dist: 0.2 };
    this.promptTarget = target;
  }

  _collide(pos) {
    // keep the player out of solid furniture (circles shared with the room layout)
    const t = this.active.building.interiorType;
    const cols = [];
    if (t === 'tavern') cols.push([-1.4, -1.9, 3.3], [-5.8, -0.8, 1.6]);
    else if (t === 'shop' || t === 'schwarzmarkt' || t === 'hexenhaus') cols.push([-0.9, -1.8, 3.0], [-5.9, -1.8, 1.6], [4.8, -0.6, 1.0]);
    else if (t === 'schmied') cols.push([3.9, -4.0, 2.2], [1.2, 0.2, 1.1], [2.15, -3.3, 1.1]);
    else if (t === 'werft') cols.push([-0.7, -0.9, 2.3], [-4.0, 0.9, 1.5], [4.8, 0.4, 1.0]);
    else if (t === 'lager') cols.push([-3.5, -3.2, 2.6], [4.7, -2.8, 1.6], [1.8, 0.8, 1.3], [-4.9, 2.0, 1.3]);
    else cols.push([-3.9, -2.6, 1.8], [1.1, 2.4, 1.6], [4.9, -3.9, 1.5]);
    for (const [x, z, r] of cols) {
      const dx = pos.x - x, dz = pos.z - z; const d = Math.hypot(dx, dz);
      if (d < r && d > 0.001) { pos.x = x + (dx / d) * r; pos.z = z + (dz / d) * r; }
    }
  }
}

export function getInteriorAspect() { return window.innerWidth / window.innerHeight; }
