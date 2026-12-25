import * as THREE from 'three';
import { mat, box, cyl, cone, texturedMat, makeGlowTexture, windowMat, makeTextPlane } from './Props.js';

function glow(color, size, opacity = 0.55) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(size, size, 1); return s;
}
function group(...children) { const g = new THREE.Group(); children.forEach(c => c && g.add(c)); return g; }

export function createLandmark(type, def = {}) {
  const g = new THREE.Group();
  const stone = texturedMat('stone', '#8d867a', 2, 2);
  const darkStone = mat('#55514c', { roughness: 0.95 });
  const wood = texturedMat('wood', '#70492b', 2, 2);
  const u = {};
  const add = (...c) => { c.forEach(x => x && g.add(x)); return g; };
  let radius = 3.2;

  if (type === 'lighthouse') {
    radius = 3.4;
    add(cyl(3.6, 4.4, 2.2, stone, 0, 1.1, 0, 16));
    const white = mat('#f3eee2', { roughness: 0.75 }), red = mat('#b33831', { roughness: 0.75 });
    // tapered tower in 5 segments, alternating red/white
    let y = 2.2;
    const hs = [4.2, 3.6, 3.2, 2.8, 2.4];
    for (let i = 0; i < hs.length; i++) {
      const rB = 2.35 - i * 0.22, rT = 2.35 - (i + 1) * 0.22;
      add(cyl(rT, rB, hs[i], i % 2 ? red : white, 0, y + hs[i] / 2, 0, 16));
      y += hs[i];
    }
    add(cyl(2.3, 2.0, 0.35, darkStone, 0, y + 0.1, 0, 16));
    // gallery railing
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(cyl(0.06, 0.06, 0.9, mat('#2e2c2b'), Math.cos(a) * 2.15, y + 0.65, Math.sin(a) * 2.15, 5)); }
    { const ring = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.06, 5, 24), mat('#2e2c2b')); ring.rotation.x = Math.PI / 2; ring.position.y = y + 1.05; add(ring); }
    // lantern room
    add(cyl(1.45, 1.45, 2.3, new THREE.MeshStandardMaterial({ color: '#ffe29a', emissive: '#ffb347', emissiveIntensity: 1.7, roughness: 0.2, transparent: true, opacity: 0.92 }), 0, y + 1.45, 0, 14));
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(box(0.14, 2.5, 0.14, mat('#2c2b2b'), Math.cos(a) * 1.5, y + 1.45, Math.sin(a) * 1.5)); }
    add(cone(1.95, 2.2, mat('#a6302a'), 0, y + 3.75, 0, 12));
    add(cyl(0.06, 0.06, 1.4, mat('#c9a24b', { metalness: 0.6 }), 0, y + 5.4, 0, 6));
    const lampGlow = glow('#ffd27a', 13, 0.85); lampGlow.position.set(0, y + 1.5, 0); add(lampGlow);
    const beamMat = new THREE.MeshBasicMaterial({ color: '#ffe7a8', transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const beamGroup = new THREE.Group(); beamGroup.position.set(0, y + 1.5, 0);
    for (const dir of [1, -1]) { const b = new THREE.Mesh(new THREE.ConeGeometry(4.4, 75, 14, 1, true), beamMat); b.rotation.z = dir * Math.PI / 2; b.position.x = dir * 38.5; beamGroup.add(b); }
    add(beamGroup); u.beam = beamGroup;
    u.light = new THREE.PointLight('#ffc46b', 45, 60, 2); u.light.position.set(0, y + 1.5, 0); add(u.light);
    // keeper door at base
    add(box(1.3, 2.5, 0.3, mat('#4a2f1c'), 0, 3.4, 2.25)); add(box(1.7, 0.2, 0.5, darkStone, 0, 4.75, 2.3));
  } else if (type === 'runestone') {
    radius = 3.0;
    const runeMat = new THREE.MeshStandardMaterial({ color: '#7fe8ff', emissive: '#39b9ff', emissiveIntensity: 1.7, roughness: 0.3 });
    add(cyl(3.6, 3.9, 0.35, darkStone, 0, 0.18, 0, 12));
    for (const [x, z, ry, h] of [[-1.8, 0, 0.3, 6.2], [1.8, 0, -0.3, 6.8], [0, -1.7, 0.05, 7.4]]) {
      const st = box(1.6, h, 0.75, stone, x, h / 2, z); st.rotation.y = ry; add(st);
      for (let k = 0; k < 3; k++) { const r = box(0.12, 0.5 + (k % 2) * 0.3, 0.08, runeMat, x, 1.4 + k * 1.2, z + 0.4); r.rotation.y = ry; r.position.x += Math.sin(ry) * 0.4; r.position.z += Math.cos(ry) * 0.4; add(r); }
    }
    add(box(5.6, 0.9, 0.95, stone, 0, 7.3, -0.8)); add(box(5.0, 0.2, 0.2, runeMat, 0, 7.3, -0.28));
    const gl = glow('#6fe0ff', 8, 0.55); gl.position.set(0, 4.2, 0.5); add(gl);
    u.light = new THREE.PointLight('#66d8ff', 20, 26, 2); u.light.position.set(0, 4.2, 1.5); add(u.light);
  } else if (type === 'pyramid') {
    radius = 6.2;
    const sand = texturedMat('stone', '#d5a75e', 3, 2, { roughness: 0.9 });
    add(box(12, 1.2, 12, sand, 0, 0.6, 0)); add(box(9, 2.6, 9, sand, 0, 2.5, 0)); add(box(6.2, 2.8, 6.2, sand, 0, 5.2, 0)); add(box(3.4, 2.8, 3.4, sand, 0, 8.0, 0));
    const cap = cone(1.6, 1.9, mat('#e9bf55', { metalness: 0.55, roughness: 0.35 }), 0, 10.3, 0, 4); cap.rotation.y = Math.PI / 4; add(cap);
    add(box(1.9, 3.1, 0.4, mat('#2e2218'), 0, 1.9, 6.05)); add(box(1.3, 0.2, 0.2, new THREE.MeshBasicMaterial({ color: '#ffcf6a' }), 0, 3.3, 6.28));
    const gl = glow('#ffc86a', 7, 0.35); gl.position.set(0, 3, 6.5); add(gl);
    for (const sx of [-1, 1]) { add(box(0.5, 4.6, 0.5, sand, sx * 4.6, 2.3, 5.0)); add(cone(0.5, 1.0, mat('#e9bf55'), sx * 4.6, 5.1, 5.0, 4)); }
  } else if (type === 'temple') {
    radius = 5.2;
    const moss = mat('#58704f', { roughness: 0.95 }), greenGlow = new THREE.MeshStandardMaterial({ color: '#8dff9a', emissive: '#39d667', emissiveIntensity: 1.6, roughness: 0.3 });
    add(box(10, 1.1, 10, stone, 0, 0.55, 0)); add(box(8, 1.0, 8, moss, 0, 1.55, 0)); add(box(6.4, 0.9, 6.4, stone, 0, 2.45, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { add(cyl(0.48, 0.58, 4.4, stone, sx * 2.6, 5.1, sz * 2.6, 9)); add(box(1.3, 0.35, 1.3, stone, sx * 2.6, 7.45, sz * 2.6)); }
    add(box(7.2, 0.7, 7.2, moss, 0, 7.95, 0)); add(box(4.8, 0.6, 4.8, stone, 0, 8.6, 0));
    // serpent idol
    const snake = []; for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.55 - i * 0.05, 8, 6), greenGlow); s.position.set(0, 9.5 + i * 0.32, i * 0.25 - 0.4); snake.push(s); }
    add(...snake); add(box(0.9, 0.55, 0.9, greenGlow, 0, 11.15, 0.8));
    // vines
    for (let i = 0; i < 5; i++) { const v = box(0.14, 3 + (i % 3), 0.14, mat('#3d7a3e'), -4 + i * 2, 4.3, 3.25); v.rotation.z = (i - 2) * 0.12; add(v); }
    const gl = glow('#7dff8d', 9, 0.55); gl.position.set(0, 10.5, 0.3); add(gl);
    u.light = new THREE.PointLight('#6dff82', 24, 26, 2); u.light.position.set(0, 9, 2.5); add(u.light);
  } else if (type === 'icepalace') {
    radius = 5.6;
    const ice = new THREE.MeshStandardMaterial({ color: '#b9e2f4', emissive: '#3c8fbf', emissiveIntensity: 0.35, roughness: 0.16, metalness: 0.08, transparent: true, opacity: 0.93 });
    const iceDeep = new THREE.MeshStandardMaterial({ color: '#6bb6da', emissive: '#235f88', emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.94 });
    add(box(10, 1.2, 10, iceDeep, 0, 0.6, 0)); add(box(8, 1.2, 8, ice, 0, 1.8, 0)); add(box(6, 1.2, 6, iceDeep, 0, 3.0, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { add(cyl(0.75, 1.0, 5.2, ice, sx * 3.3, 5.9, sz * 3.3, 6)); add(cone(1.0, 3.4, iceDeep, sx * 3.3, 10.2, sz * 3.3, 6)); }
    add(cyl(1.9, 2.4, 6.4, ice, 0, 6.8, -0.6, 8)); add(cone(2.3, 5.0, iceDeep, 0, 12.5, -0.6, 8)); add(cone(0.75, 2.8, ice, 0, 15.8, -0.6, 6));
    add(box(1.8, 3.0, 0.4, new THREE.MeshStandardMaterial({ color: '#d9f6ff', emissive: '#6ad4ff', emissiveIntensity: 1.3, roughness: 0.2 }), 0, 4.2, 2.45));
    add(box(1.2, 1.9, 0.3, iceDeep, 0, 2.4, 4.03));
    const gl = glow('#aeefff', 11, 0.55); gl.position.set(0, 7.5, 0.5); add(gl);
    u.light = new THREE.PointLight('#9fe4ff', 32, 34, 2); u.light.position.set(0, 7, 4); add(u.light);
  } else if (type === 'coral') {
    radius = 3.6;
    const cols = ['#ff7f8e', '#ff9b54', '#48c9c0', '#c37be8', '#ffb86b'];
    add(cyl(3.4, 4.0, 0.8, mat('#655d55', { roughness: 0.95 }), 0, 0.4, 0, 12));
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7, len = 2.2 + (i % 3) * 1.1, lean = 0.25 + (i % 4) * 0.15;
      const c = new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.55, emissive: cols[i % cols.length], emissiveIntensity: 0.12 });
      const trunk = cyl(0.28 + (i % 2) * 0.12, 0.42, len, c, Math.cos(a) * 0.9, 0.8 + len / 2 * Math.cos(lean), Math.sin(a) * 0.9, 7);
      trunk.rotation.z = Math.cos(a) * lean; trunk.rotation.x = Math.sin(a) * lean; add(trunk);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.48 + (i % 2) * 0.16, 9, 7), c); tip.position.set(Math.cos(a) * (0.9 + len * Math.sin(lean) * 0.85), 0.8 + len * Math.cos(lean), Math.sin(a) * (0.9 + len * Math.sin(lean) * 0.85)); add(tip);
    }
    const gl = glow('#ffb3c4', 7, 0.35); gl.position.set(0, 3.5, 0); add(gl);
  } else if (type === 'witchtower') {
    radius = 4.4;
    const dark = mat('#3d3948', { roughness: 0.9 }), roofM = mat('#5a3566', { roughness: 0.8 });
    const greenGlow = new THREE.MeshStandardMaterial({ color: '#b8ff7a', emissive: '#69ff3c', emissiveIntensity: 1.5, roughness: 0.3 });
    add(cyl(3.4, 3.8, 0.7, darkStone, 0, 0.35, 0, 10));
    add(cyl(1.5, 2.2, 6.2, dark, -0.5, 3.8, 0, 9)); add(cyl(1.35, 1.6, 4.6, dark, 0.15, 8.0, -0.2, 9)); add(cone(2.0, 3.2, roofM, 0.45, 11.5, -0.2, 9));
    add(cyl(0.9, 1.3, 4.4, dark, 2.6, 2.9, 1.2, 8)); add(cone(1.3, 2.4, roofM, 2.7, 6.1, 1.2, 8));
    for (const [x, y, z] of [[-0.7, 5.4, 1.55], [0.0, 8.7, 1.25], [2.6, 3.4, 2.15]]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.4, 10), greenGlow); w.position.set(x, y, z); add(w); }
    // cauldron
    const caul = new THREE.Mesh(new THREE.SphereGeometry(1.0, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.6), mat('#201e24', { metalness: 0.5, roughness: 0.5 })); caul.position.set(-2.4, 0.9, 2.2); caul.rotation.x = Math.PI; add(caul);
    const brew = cyl(0.9, 0.9, 0.12, new THREE.MeshStandardMaterial({ color: '#8dff62', emissive: '#5cff2f', emissiveIntensity: 1.6 }), -2.4, 1.08, 2.2, 12); add(brew);
    for (let i = 0; i < 3; i++) add(cyl(0.07, 0.07, 1.0, dark, -2.4 + (i - 1) * 0.6, 0.35, 2.2, 5));
    const gl = glow('#8dff5c', 9, 0.5); gl.position.set(-2.2, 1.6, 2.2); add(gl);
    u.light = new THREE.PointLight('#7dff53', 24, 26, 2); u.light.position.set(-2.2, 1.8, 2.2); add(u.light);
  } else if (type === 'fortress' || type === 'ghostfort') {
    radius = 6.2;
    const ghost = type === 'ghostfort';
    const st = texturedMat('stone', ghost ? '#5c6068' : '#79746c', 3, 2);
    const glowCol = ghost ? '#7fffe6' : '#ffb357';
    add(box(11, 6.5, 9, st, 0, 3.25, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const h = 8.2 + (sx * sz > 0 ? 0.8 : 0);
      add(cyl(1.3, 1.55, h, st, sx * 5.0, h / 2, sz * 4.0, 10));
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; add(box(0.55, 0.7, 0.55, st, sx * 5.0 + Math.cos(a) * 1.2, h + 0.25, sz * 4.0 + Math.sin(a) * 1.2)); }
      add(cone(1.6, 3.0, ghost ? mat('#333a4a') : mat('#7a3a30'), sx * 5.0, h + 2.1, sz * 4.0, 8));
    }
    // crenellations
    for (let i = -4; i <= 4; i++) { if (Math.abs(i) < 1.6) continue; add(box(0.75, 0.75, 0.7, st, i * 1.15, 6.85, 4.2)); add(box(0.75, 0.75, 0.7, st, i * 1.15, 6.85, -4.2)); }
    add(box(2.6, 4.0, 0.5, mat('#1e1b1c'), 0, 2.0, 4.55)); add(box(3.2, 0.5, 0.75, stone, 0, 4.25, 4.5));
    // glowing portal / windows
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.0), new THREE.MeshBasicMaterial({ color: glowCol, transparent: true, opacity: 0.65 })); pg.position.set(0, 1.7, 4.82); add(pg);
    for (const sx of [-1, 1]) for (const y of [2.6, 4.8]) add(box(0.28, 0.75, 0.12, new THREE.MeshBasicMaterial({ color: glowCol }), sx * 2.6, y, 4.58));
    // banners
    for (const sx of [-1, 1]) { const b = box(0.9, 2.3, 0.08, mat(ghost ? '#345069' : '#9c2f2f')); b.position.set(sx * 3.8, 4.4, 4.58); add(b); }
    const gl = glow(glowCol, 9, 0.4); gl.position.set(0, 3.5, 5.2); add(gl);
    u.light = new THREE.PointLight(glowCol, 22, 26, 2); u.light.position.set(0, 3.2, 5.5); add(u.light);
  } else if (type === 'sphinx') {
    radius = 4.4;
    const sand = texturedMat('stone', '#d8b06a', 2, 2, { roughness: 0.9 });
    const gold = mat('#e4b752', { metalness: 0.55, roughness: 0.4 });
    add(box(5.2, 1.0, 9.5, sand, 0, 0.5, 0));
    add(box(3.3, 2.4, 5.6, sand, 0, 2.2, -0.6)); // body
    add(box(2.6, 2.0, 2.2, sand, 0, 1.5, 3.2)); add(box(1.0, 0.9, 3.2, sand, -1.45, 0.95, 3.6)); add(box(1.0, 0.9, 3.2, sand, 1.45, 0.95, 3.6));
    add(box(2.0, 2.2, 1.9, sand, 0, 4.35, 1.4)); // head
    const nemes = box(2.7, 1.9, 2.2, gold, 0, 4.55, 1.2); add(nemes);
    add(box(1.75, 1.85, 1.55, sand, 0, 4.2, 1.82));
    for (const sx of [-1, 1]) { add(box(0.3, 0.16, 0.1, mat('#2e2418'), sx * 0.42, 4.45, 2.62)); add(box(0.7, 1.8, 0.28, gold, sx * 1.15, 4.0, 2.15)); }
    add(box(0.42, 0.32, 0.25, mat('#2e2418'), 0, 4.02, 2.63));
    const gl = glow('#ffd987', 6, 0.3); gl.position.set(0, 4.6, 2.6); add(gl);
  } else if (type === 'skullrock') {
    radius = 5.2;
    const rock = mat('#5d5a5e', { roughness: 0.95 }), dark = mat('#161418', { roughness: 0.9 });
    const skull = new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 10), rock); skull.scale.set(1.0, 1.12, 0.92); skull.position.set(0, 5.2, 0); skull.castShadow = true; add(skull);
    add(box(3.8, 2.6, 2.8, rock, 0, 2.3, 0.9));
    for (const sx of [-1, 1]) {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(1.0, 9, 8), dark); socket.scale.set(1.05, 1.15, 0.5); socket.position.set(sx * 1.4, 5.6, 3.05); add(socket);
      const ember = glow('#ff5a2a', 2.2, 0.8); ember.position.set(sx * 1.4, 5.6, 3.5); add(ember);
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 3), dark); nose.position.set(0, 4.3, 3.35); nose.rotation.x = Math.PI; add(nose);
    for (let i = -2; i <= 2; i++) add(box(0.46, 0.95, 0.42, mat('#e2d8bd', { roughness: 0.65 }), i * 0.62, 2.3, 2.42));
    // pirate flag on top
    add(cyl(0.09, 0.11, 3.6, mat('#3e2d1f'), 1.1, 9.0, -0.4, 6));
    const flag = box(2.0, 1.15, 0.08, mat('#1e1c20'), 2.15, 10.25, -0.4); add(flag);
    const skGlow = glow('#ff7240', 8, 0.25); skGlow.position.set(0, 5, 2.8); add(skGlow);
  } else if (type === 'forge') {
    radius = 4.4;
    const brick = texturedMat('stone', '#77685f', 2, 2);
    const fire = new THREE.MeshBasicMaterial({ color: '#ff9a3a' });
    add(box(5.4, 1.0, 4.8, darkStone, 0, 0.5, 0)); add(box(4.6, 4.2, 3.8, brick, 0, 2.8, 0));
    add(box(1.4, 5.6, 1.4, brick, -1.5, 6.4, -0.8)); add(box(1.6, 3.2, 1.6, brick, 1.4, 5.3, -0.8));
    // glowing mouth
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(1.25, 16, 0, Math.PI), fire); mouth.position.set(0, 1.5, 1.93); add(mouth);
    add(box(2.6, 0.35, 0.35, darkStone, 0, 1.5, 2.05));
    const gl = glow('#ff8a35', 9, 0.65); gl.position.set(0, 2.4, 2.2); add(gl);
    // giant anvil
    const am = mat('#33363b', { metalness: 0.7, roughness: 0.35 });
    add(box(3.0, 0.7, 1.4, am, 0.4, 2.8, 4.0)); add(box(1.2, 1.2, 1.0, am, 0.4, 2.0, 4.0)); add(box(2.1, 1.4, 1.5, am, 0.4, 1.1, 4.0)); const anvilHorn = cone(0.5, 1.1, am, 2.25, 2.85, 4.0, 6); anvilHorn.rotation.z = -Math.PI / 2; add(anvilHorn); 
    const hammer = group(box(1.6, 0.8, 0.8, am, 0, 0, 0), cyl(0.18, 0.18, 3.6, wood, 0, -1.9, 0, 8)); hammer.position.set(-3.2, 2.6, 3.2); hammer.rotation.z = 0.5; add(hammer);
    u.light = new THREE.PointLight('#ff8c3a', 34, 32, 2); u.light.position.set(0, 2.8, 3.2); add(u.light);
    u.flamePos = new THREE.Vector3(0, 2.3, 2.2);
  } else if (type === 'altar') {
    radius = 4.2;
    add(cyl(4.4, 4.8, 0.4, darkStone, 0, 0.2, 0, 16)); add(cyl(3.2, 3.4, 0.4, stone, 0, 0.6, 0, 16));
    add(cyl(1.4, 1.8, 0.8, stone, 0, 1.2, 0, 12)); add(cyl(1.15, 1.25, 1.0, mat('#2b3f55'), 0, 1.9, 0, 12));
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), new THREE.MeshStandardMaterial({ color: '#8fe9ff', emissive: '#38bfff', emissiveIntensity: 1.8, roughness: 0.15, transparent: true, opacity: 0.9 })); orb.position.y = 4.0; add(orb); u.orb = orb;
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const p = box(1.0, 2.8 + (i % 2) * 1.2, 0.7, stone, Math.cos(a) * 3.1, 2.0, Math.sin(a) * 3.1); p.rotation.y = -a; p.rotation.z = Math.sin(a) * 0.08; add(p); const g = glow('#7fe4ff', 1.3, 0.8); g.position.set(Math.cos(a) * 3.1, 3.7, Math.sin(a) * 3.1); add(g); }
    const gl = glow('#7fe6ff', 11, 0.65); gl.position.set(0, 4.0, 0); add(gl);
    u.light = new THREE.PointLight('#6fdcff', 34, 34, 2); u.light.position.set(0, 4.2, 0); add(u.light);
  } else if (type === 'dragoncave') {
    radius = 5.2;
    const rock = mat('#3e3836', { roughness: 0.95 }), rock2 = mat('#57504a', { roughness: 0.95 });
    const mound = new THREE.Mesh(new THREE.SphereGeometry(6.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), rock); mound.position.set(0, 0, 0); add(mound); // mound
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 1.35, 8, 14, Math.PI), rock2); arch.position.set(0, 0.3, 3.2); add(arch);
    // horns
    for (const sx of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(1.15, 6.2, 7), mat('#6a5b50', { roughness: 0.92 })); horn.position.set(sx * 3.4, 5.8, 0.5); horn.rotation.z = sx * -0.55; horn.rotation.x = -0.15; horn.castShadow = true; add(horn); }
    const inner = new THREE.Mesh(new THREE.CircleGeometry(2.6, 18), new THREE.MeshBasicMaterial({ color: '#2a1208' })); inner.position.set(0, 2.4, 2.2); add(inner);
    const glowIn = glow('#ff7a2a', 8, 0.85); glowIn.position.set(0, 2.2, 3.0); add(glowIn);
    for (const sx of [-1, 1]) { const eye = glow('#ffd24a', 1.6, 0.9); eye.position.set(sx * 1.1, 3.0, 3.2); add(eye); }
    // gold pile
    for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 10), mat('#e8bb4f', { metalness: 0.7, roughness: 0.3 })); c.rotation.x = Math.PI / 2 - 0.3; c.position.set(-2 + i * 0.65, 0.6 + (i % 2) * 0.3, 3.6 + (i % 3) * 0.2); add(c); }
    u.light = new THREE.PointLight('#ff7a2a', 28, 28, 2); u.light.position.set(0, 2.5, 4.0); add(u.light);
  } else if (type === 'crystal') {
    radius = 4.4;
    add(cyl(3.4, 4.0, 1.2, mat('#545c70', { roughness: 0.9 }), 0, 0.6, 0, 8));
    const cols = [['#8fe8ff', '#39a8dc'], ['#c59bff', '#7d4cd6'], ['#8cffd9', '#2fb892']];
    for (let i = 0; i < 8; i++) {
      const [c, e] = cols[i % cols.length]; const h = i === 0 ? 9.5 : 3.5 + (i % 4) * 1.5, r = i === 0 ? 1.4 : 0.7 + (i % 3) * 0.3; const a = i * 0.83;
      const m = new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: 0.85, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.9 });
      const cr = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), m); const dist = i === 0 ? 0 : 2.4;
      cr.position.set(Math.cos(a) * dist, 1.2 + h / 2, Math.sin(a) * dist); cr.rotation.z = Math.cos(a) * (i === 0 ? 0 : 0.28); cr.rotation.x = Math.sin(a) * (i === 0 ? 0 : 0.28); cr.castShadow = true; add(cr);
    }
    const gl = glow('#9fe8ff', 13, 0.55); gl.position.set(0, 5.5, 0); add(gl);
    u.light = new THREE.PointLight('#8fdcff', 40, 38, 2); u.light.position.set(0, 5.5, 2.5); add(u.light);
  } else if (type === 'baobab') {
    radius = 4.8;
    const bark = texturedMat('wood', '#7c6246', 3, 3); const leaf = mat('#4e8a44', { roughness: 0.9 });
    add(cyl(2.6, 3.6, 8.5, bark, 0, 4.25, 0, 12));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const root = cyl(0.6, 1.3, 4.2, bark, Math.cos(a) * 2.8, 1.3, Math.sin(a) * 2.8, 7); root.rotation.z = Math.cos(a) * 0.85; root.rotation.x = Math.sin(a) * 0.85; add(root); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.4; const br = cyl(0.35, 0.8, 5.0, bark, Math.cos(a) * 3.2, 10.0, Math.sin(a) * 3.2, 7); br.rotation.z = Math.cos(a) * 0.85; br.rotation.x = Math.sin(a) * 0.85; add(br); }
    for (const [x, y, z, r] of [[0, 13.0, 0, 5.2], [4.4, 12.2, 1, 3.4], [-4.2, 12.4, -0.8, 3.7], [0.5, 12.2, 4.3, 3.5], [-0.6, 12.0, -4.4, 3.6], [2.5, 14.5, -2.4, 3.2]]) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leaf); s.position.set(x, y, z); s.scale.y = 0.66; s.castShadow = true; add(s);
    }
    const hollow = new THREE.Mesh(new THREE.CircleGeometry(1.2, 12), mat('#2a1d14')); hollow.position.set(0, 1.3, 3.62); add(hollow);
    const gl = glow('#d8ff9a', 8, 0.22); gl.position.set(0, 12.5, 0); add(gl);
  } else if (type === 'gardens') {
    radius = 6.8;
    const grass = mat('#5a9a50', { roughness: 0.9 }), stone2 = mat('#a7a093', { roughness: 0.9 }), blossom = mat('#f5a7c0', { roughness: 0.8 }), white = mat('#fff0f6', { roughness: 0.8 });
    for (let i = 0; i < 3; i++) { add(cyl(5.8 - i * 1.6, 6.3 - i * 1.6, 1.5, stone2, 0, 0.75 + i * 1.5, 0, 16)); add(cyl(5.5 - i * 1.6, 5.6 - i * 1.6, 0.32, grass, 0, 1.65 + i * 1.5, 0, 16)); }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.5, dist = 4.2 - (i % 2) * 1.2, baseY = i % 2 ? 1.6 : 3.2;
      add(cyl(0.3, 0.5, 2.8, mat('#6a4a30'), Math.cos(a) * dist, baseY + 1.4, Math.sin(a) * dist, 7));
      for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25 - k * 0.2, 1), k ? blossom : white); s.position.set(Math.cos(a) * dist + Math.cos(k * 2.1 + i) * 0.7, baseY + 3.3 + k * 0.55, Math.sin(a) * dist + Math.sin(k * 2.1 + i) * 0.7); s.castShadow = true; add(s); }
    }
    // waterfall ribbon
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 9.0), new THREE.MeshStandardMaterial({ color: '#7fe6f5', transparent: true, opacity: 0.65, emissive: '#3aaac4', emissiveIntensity: 0.5, roughness: 0.2, side: THREE.DoubleSide }));
    water.position.set(0, 4.7, 4.25); water.rotation.x = -0.16; add(water);
    const gl = glow('#ffe6f2', 11, 0.35); gl.position.set(0, 7.6, 0); add(gl);
  } else if (type === 'pearl') {
    radius = 4.8;
    const shell = mat('#e8c9c0', { roughness: 0.45, metalness: 0.1 }), inner = mat('#ffd9e4', { roughness: 0.35, metalness: 0.25 });
    add(cyl(4.6, 5.2, 0.9, mat('#645c58', { roughness: 0.95 }), 0, 0.45, 0, 14));
    const low = new THREE.Mesh(new THREE.SphereGeometry(3.0, 14, 9, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), shell); low.scale.set(1.25, 0.62, 1.0); low.position.y = 1.6; add(low);
    const topS = new THREE.Mesh(new THREE.SphereGeometry(3.0, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.5), inner); topS.scale.set(1.25, 0.75, 1.0); topS.position.set(0, 2.3, -0.7); topS.rotation.x = -0.55; add(topS);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(2.05, 22, 16), new THREE.MeshStandardMaterial({ color: '#fff4ef', emissive: '#ffc7d8', emissiveIntensity: 0.3, roughness: 0.1, metalness: 0.35 })); pearl.position.set(0, 3.5, 0.4); add(pearl); u.orb = pearl;
    const gl = glow('#fff0f4', 13, 0.6); gl.position.set(0, 3.8, 0.4); add(gl);
    u.light = new THREE.PointLight('#ffe2ea', 28, 24, 2); u.light.position.set(0, 4.2, 2.5); add(u.light);
  } else if (type === 'volcano') {
    // The crater itself is part of the terrain; add lava, glow and smoke source
    radius = 0;
    u.effectOnly = true; u.firePos = new THREE.Vector3(0, 0, 0);
  } else if (type === 'titan') {
    radius = 7.2;
    const st = texturedMat('stone', '#777b80', 3, 3), dark = mat('#4c5057', { roughness: 0.92 });
    for (let i = 0; i < 3; i++) add(box(15 - i * 3, 1.3, 13 - i * 2.5, i % 2 ? dark : st, 0, 0.65 + i * 1.3, 0));
    // throne
    add(box(9.5, 10.5, 2.6, st, 0, 9.2, -5.2)); add(box(11, 1.0, 3.2, dark, 0, 14.7, -5.2));
    for (const sx of [-1, 1]) { add(box(2.6, 6.8, 3.2, st, sx * 5.6, 7.5, -4.2)); add(box(3.0, 1.0, 3.6, dark, sx * 5.6, 11.1, -4.2)); add(cone(1.3, 3.2, dark, sx * 5.6, 13.2, -4.2, 5)); }
    // seated titan
    const rockMat = mat('#8a8a86', { roughness: 0.92, metalness: 0.08 }), rockDark = mat('#565b63', { roughness: 0.9 });
    const tBody = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), rockMat); tBody.position.set(0, 9.5, -2.6); tBody.castShadow = true; add(tBody);
    const tHead = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), rockMat); tHead.position.set(0, 13.7, -2.5); tHead.castShadow = true; add(tHead);
    // glowing eyes
    for (const sx of [-1, 1]) { const e = glow('#ffd468', 1.5, 0.95); e.position.set(sx * 0.65, 13.85, -0.78); add(e); }
    // knees and legs
    for (const sx of [-1, 1]) { const kn = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), rockDark); kn.position.set(sx * 2.2, 8.0, 0.6); add(kn); const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), rockMat); sh.position.set(sx * 2.5, 5.0, 2.0); add(sh); add(box(2.4, 1.3, 3.6, rockDark, sx * 2.5, 4.4, 4.2)); }
    // arms on armrests
    for (const sx of [-1, 1]) { add(cyl(1.0, 1.3, 4.6, rockMat, sx * 5.4, 9.0, -1.8, 7)); const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), rockDark); fist.position.set(sx * 5.5, 7.4, 0.5); add(fist); }
    // sword planted in the ground
    const blade = box(1.4, 11.0, 0.45, mat('#aeb6bf', { metalness: 0.75, roughness: 0.32 }), 5.8, 6.4, 5.3); add(blade);
    add(box(4.4, 0.8, 0.9, mat('#a9873e', { metalness: 0.7, roughness: 0.35 }), 5.8, 11.9, 5.3)); add(cyl(0.4, 0.4, 3.2, mat('#4a3423'), 5.8, 13.8, 5.3, 7));
    const gl = glow('#ffd98a', 15, 0.38); gl.position.set(0, 11, 1.5); add(gl);
    u.light = new THREE.PointLight('#ffd070', 45, 42, 2); u.light.position.set(0, 12, 2); add(u.light);
    u.effectOnly = false;
  } else {
    // generic monolith fallback
    add(box(2, 6, 1, stone, 0, 3, 0));
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow !== false && !o.material.transparent; o.receiveShadow = true; } });
  g.userData = { ...u, radius, type };
  return g;
}
