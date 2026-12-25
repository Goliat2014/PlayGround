import * as THREE from 'three';
import { mat, box, cyl, cone, makeTextPlane, windowMat, makeGlowTexture } from './Props.js';
import { lerp, smoothstep } from './noise.js';

function rope(a, b, radius, material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 5), material);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

function buildSail(width, height, material, colorMat, billow = 0.16) {
  const geo = new THREE.PlaneGeometry(width, height, 10, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const u = (x / width + 0.5), v = (y / height + 0.5);
    const bulge = Math.sin(u * Math.PI) * (0.35 + 0.65 * Math.sin(v * Math.PI)) * billow * width;
    pos.setZ(i, bulge);
    pos.setX(i, x * (0.92 + 0.08 * Math.sin(v * Math.PI)));
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  const sail = new THREE.Mesh(geo, material);
  sail.castShadow = true;
  g.add(sail);
  // accent stripe near the foot of the sail
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.9, height * 0.14, 8, 1), colorMat);
  stripe.position.set(0, -height * 0.37, billow * width * 0.34);
  g.add(stripe);
  return { group: g, sail };
}

function buildHull(L, B, draft, hullCol, accentCol) {
  const secs = 16;
  const ring = 7;
  const positions = [], colors = [], indices = [];
  const cRail = new THREE.Color('#3a2718'), cHull = new THREE.Color(hullCol), cStripe = new THREE.Color(accentCol), cBottom = new THREE.Color('#241811');
  const cLine = [cRail, cStripe, cHull, cBottom, cHull, cStripe, cRail];
  const profiles = [];
  for (let i = 0; i <= secs; i++) {
    const t = -1 + (i / secs) * 2;
    const z = t * L / 2;
    const wf = t < -0.35 ? lerp(0.66, 1.0, smoothstep(-1, -0.35, t)) : Math.pow(Math.max(0.0001, 1 - Math.pow(Math.max(0, t), 2.0)), 0.62);
    const w = (B / 2) * wf;
    const rise = Math.pow(Math.max(0, t), 2.4) * L * 0.085;
    const sternRise = Math.pow(Math.max(0, -t - 0.45), 2) * L * 0.045;
    const railY = L * 0.105 + rise + sternRise + 0.18;
    const deckY = railY - 0.28;
    profiles.push({ t, z, w, railY, deckY });
    const y = [railY, railY - 0.38, railY * 0.42, -draft * 0.42, -draft, -draft * 0.42, railY * 0.42];
    const xs = [w, w * 0.985, w * 0.76, w * 0.28, 0, -w * 0.28, -w * 0.76];
    // The ring goes around the hull: right rail -> right bilge -> keel -> left bilge -> left rail.
    const yPts = [railY, railY - 0.42, railY * 0.38, -draft * 0.5, -draft, -draft * 0.5, railY * 0.38];
    const xPts = [w, w * 0.98, w * 0.74, w * 0.3, 0, -w * 0.3, -w * 0.74];
    // add 2 more points on left upper side to close ring
    const yAll = [...yPts, railY - 0.42, railY];
    const xAll = [...xPts, -w * 0.98, -w];
    const cAll = [cRail, cStripe, cHull, cHull, cBottom, cHull, cHull, cStripe, cRail];
    profiles[profiles.length - 1].ring = { xAll, yAll, cAll, w };
  }
  const ringN = profiles[0].ring.xAll.length;
  for (let i = 0; i <= secs; i++) {
    const p = profiles[i];
    for (let j = 0; j < ringN; j++) {
      positions.push(p.ring.xAll[j], p.ring.yAll[j], p.z);
      const c = p.ring.cAll[j];
      colors.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < secs; i++) {
    for (let j = 0; j < ringN - 1; j++) {
      const a = i * ringN + j, b = a + 1, c = (i + 1) * ringN + j, d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0.03, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = true;
  // deck strips
  const deck = new THREE.Group();
  const deckMat = mat('#b28a5b', { roughness: 0.82 });
  for (let i = 0; i < secs; i++) {
    const a = profiles[i], b = profiles[i + 1];
    const wa = a.w * 0.93, wb = b.w * 0.93;
    if (wa < 0.05 && wb < 0.05) continue;
    const quad = new THREE.BufferGeometry();
    const v = new Float32Array([
      -wa, a.deckY, a.z, wa, a.deckY, a.z, -wb, b.deckY, b.z,
      wa, a.deckY, a.z, wb, b.deckY, b.z, -wb, b.deckY, b.z
    ]);
    quad.setAttribute('position', new THREE.BufferAttribute(v, 3));
    quad.computeVertexNormals();
    const uvs = new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]);
    quad.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    const mesh = new THREE.Mesh(quad, deckMat); mesh.receiveShadow = true; deck.add(mesh);
  }
  // gunwales
  for (const p of profiles) {
    // thin rail caps are added as boxes in caller if desired
  }
  return { hull: m, deck, profiles, height: profiles[0].railY };
}

export function createShipModel(shipDef, opts = {}) {
  const { enemy = false, faction = null } = opts;
  const L = shipDef.len, B = L * (shipDef.cls === 'Schaluppe' ? 0.36 : shipDef.cls === 'Brigg' ? 0.35 : shipDef.cls === 'Fregatte' ? 0.33 : 0.34);
  const draft = L * 0.145;
  const g = new THREE.Group();
  const hullCol = shipDef.hull || (shipDef.name === 'Koloss' ? '#33281f' : '#5b3b24');
  const accent = enemy ? '#8c1f28' : (shipDef.accent || '#b53b3b');
  const sailColor = enemy ? '#e6d6c2' : (shipDef.color || '#f0e4ca');
  const { hull, deck, profiles } = buildHull(L, B, draft, hullCol, accent);
  g.add(hull, deck);
  const wood = mat('#4a301c', { roughness: 0.85 });
  const dark = mat('#2b2018', { roughness: 0.8 });
  const baseDeckY = profiles[Math.floor(profiles.length * 0.5)].deckY;

  // gunwale rails along the top edge
  for (let i = 1; i < profiles.length - 1; i++) {
    const p = profiles[i], q = profiles[i + 1];
    const w = (p.w + q.w) * 0.5;
    if (w < 0.25) continue;
    const len = Math.abs(q.z - p.z) + 0.05, zc = (p.z + q.z) / 2, yc = (p.railY + q.railY) / 2 + 0.03;
    const dy = q.railY - p.railY, dz = q.z - p.z;
    for (const sx of [-1, 1]) {
      const rail = box(0.13, 0.14, len, dark, sx * w * 0.98, yc, zc);
      rail.rotation.x = -Math.atan2(dy, dz || 0.01) * (sx > 0 ? 1 : 1);
      g.add(rail);
    }
  }

  // stern deck / cabin
  const stern = profiles[1]; // near stern
  if (shipDef.cls !== 'Schaluppe') {
    const cabinW = B * 0.72, cabinH = L * 0.075, cabinD = L * 0.17;
    const cabinZ = -L * 0.33, cabinY = stern.deckY + cabinH / 2 + 0.25;
    g.add(box(cabinW, cabinH, cabinD, mat('#6b482b', { roughness: 0.8 }), 0, cabinY, cabinZ));
    g.add(box(cabinW + 0.3, 0.14, cabinD + 0.3, dark, 0, stern.deckY + cabinH + 0.3, cabinZ));
    for (const sx of [-1, 1]) {
      for (let k = -1; k <= 1; k++) g.add(box(0.06, 0.42, 0.52, windowMat, sx * (cabinW / 2 + 0.03), cabinY + 0.05, cabinZ + k * cabinD * 0.28, true));
    }
    for (let k = -1; k <= 1; k++) g.add(box(0.52, 0.42, 0.06, windowMat, k * cabinW * 0.28, cabinY + 0.05, cabinZ - cabinD / 2 - 0.03));
    // stern lanterns
    for (const sx of [-1, 1]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 7), windowMat); lamp.position.set(sx * B * 0.38, stern.railY + 0.65, -L / 2 + 0.2); g.add(lamp);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: '#ffd28a', transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(2.2, 2.2, 1); glow.position.copy(lamp.position); g.add(glow);
      g.add(cyl(0.05, 0.07, 1.1, dark, sx * B * 0.38, stern.railY + 0.2, -L / 2 + 0.2, 6));
    }
  } else {
    // small raised stern platform
    g.add(box(B * 0.7, 0.26, L * 0.19, wood, 0, stern.deckY + 0.13, -L * 0.34));
    g.add(box(B * 0.7 + 0.1, 0.1, 0.1, dark, 0, stern.deckY + 0.55, -L * 0.43));
  }
  // helm wheel
  const wheelZ = shipDef.cls === 'Schaluppe' ? -L * 0.25 : -L * 0.2;
  const wheelY = baseDeckY + (shipDef.cls === 'Schaluppe' ? 0.35 : 0.78);
  const wheel = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 6, 16), mat('#7a5229', { roughness: 0.8 })); wheel.add(ring);
  for (let i = 0; i < 4; i++) { const sp = box(0.07, 0.95, 0.07, mat('#7a5229'), 0, 0, 0); sp.rotation.z = (i / 4) * Math.PI; wheel.add(sp); }
  wheel.position.set(0, wheelY, wheelZ); g.add(wheel);
  g.add(cyl(0.07, 0.09, 1.0, dark, 0, baseDeckY + 0.3, wheelZ, 6));

  // bowsprit
  const bowZ = L / 2, bowY = profiles[profiles.length - 2].railY;
  const bsStart = new THREE.Vector3(0, bowY + 0.15, bowZ - 0.4);
  const bsEnd = new THREE.Vector3(0, bowY + 0.95, bowZ + L * 0.22);
  g.add(rope(bsStart, bsEnd, 0.11, wood));
  // bow figurehead / scroll
  const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 6, 12, Math.PI * 1.4), mat(accent, { metalness: 0.4, roughness: 0.45 }));
  scroll.position.set(0, bowY + 0.25, bowZ - 0.08); scroll.rotation.y = Math.PI / 2; g.add(scroll);

  // masts & sails
  const mastZ = shipDef.cls === 'Schaluppe' ? [L * 0.12] : shipDef.cls === 'Brigg' ? [L * 0.19, -L * 0.16] : [L * 0.26, L * 0.02, -L * 0.23];
  const sailMat = new THREE.MeshStandardMaterial({ color: sailColor, roughness: 0.92, side: THREE.DoubleSide, emissive: '#3a3226', emissiveIntensity: 0.08 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.85, side: THREE.DoubleSide });
  const sails = [];
  const flags = [];
  mastZ.forEach((mz, mi) => {
    const isMain = (shipDef.cls === 'Schaluppe') || (mastZ.length === 2 && mi === 0) || (mastZ.length === 3 && mi === 1);
    const baseY = isMain ? baseDeckY : profiles[6].deckY;
    const mh = L * (isMain ? 0.92 : 0.78) + (mi === 0 && mastZ.length > 1 ? 0.5 : 0);
    const mast = cyl(0.09, 0.17, mh, wood, 0, baseY + mh / 2, mz, 8);
    mast.castShadow = true; g.add(mast);
    // top platform / crow's nest
    if (isMain && shipDef.cls !== 'Schaluppe') {
      g.add(cyl(0.42, 0.3, 0.16, dark, 0, baseY + mh * 0.86, mz, 10));
    }
    g.add(cyl(0.07, 0.07, 0.5, wood, 0, baseY + mh + 0.2, mz, 6));
    // yards + sails
    const yardFracs = shipDef.cls === 'Schaluppe' ? [0.55, 0.8] : [0.48, 0.72, 0.92];
    yardFracs.forEach((f, yi) => {
      const y = baseY + mh * f;
      const w = L * (isMain ? 0.36 : 0.3) * (1 - f * 0.35);
      const yard = cyl(0.055, 0.075, w * 2.1, wood, 0, y + 0.1, mz + 0.15, 6);
      yard.rotation.z = Math.PI / 2; g.add(yard);
      const sh = L * (isMain ? 0.19 : 0.16) * (1 - f * 0.2);
      const sw = w * 1.9;
      const sailObj = buildSail(sw, sh, sailMat, stripeMat, isMain ? 0.14 : 0.1);
      sailObj.group.position.set(0, y - sh * 0.48, mz + 0.2);
      sailObj.basePos = sailObj.group.position.clone();
      sailObj.phase = Math.random() * 6;
      sailObj.mast = mi;
      g.add(sailObj.group);
      sails.push(sailObj);
    });
    // flag / pennant at masthead
    const flagShape = new THREE.Shape(); flagShape.moveTo(0, 0); flagShape.lineTo(L * 0.11, -L * 0.024); flagShape.lineTo(0, -L * 0.05); flagShape.closePath();
    const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape), new THREE.MeshStandardMaterial({ color: enemy ? '#8c1f28' : accent, roughness: 0.8, side: THREE.DoubleSide }));
    flag.position.set(0, baseY + mh + 0.42, mz); g.add(flag); flags.push(flag);
    // rigging ropes
    const top = new THREE.Vector3(0, baseY + mh * 0.9, mz);
    const ropeMat = mat('#2d231b', { roughness: 0.9 });
    g.add(rope(top, new THREE.Vector3(B * 0.46, baseDeckY + 0.35, mz - L * 0.1), 0.024, ropeMat));
    g.add(rope(top, new THREE.Vector3(-B * 0.46, baseDeckY + 0.35, mz - L * 0.1), 0.024, ropeMat));
    g.add(rope(top, new THREE.Vector3(B * 0.44, baseDeckY + 0.35, mz + L * 0.1), 0.024, ropeMat));
    g.add(rope(top, new THREE.Vector3(-B * 0.44, baseDeckY + 0.35, mz + L * 0.1), 0.024, ropeMat));
    if (mz > 0) g.add(rope(new THREE.Vector3(0, baseY + mh * 0.86, mz), bsEnd, 0.028, ropeMat));
    else if (mastZ.length > 1) g.add(rope(top, bsStart, 0.024, ropeMat));
  });
  // extra forestay / backstay on sloop
  if (mastZ.length === 1) {
    const top = new THREE.Vector3(0, baseDeckY + L * 0.92 * 0.82, mastZ[0]);
    g.add(rope(top, bsEnd, 0.028, mat('#2d231b')));
    g.add(rope(top, new THREE.Vector3(0, profiles[1].railY + 0.3, -L * 0.46), 0.028, mat('#2d231b')));
  }

  // cannons
  const totalCannons = shipDef.cannons || 2;
  const perSide = Math.ceil(totalCannons / 2);
  const cannonMat = mat('#23272c', { metalness: 0.7, roughness: 0.4 });
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < perSide; i++) {
      const frac = perSide === 1 ? 0.02 : lerp(-0.26, 0.24, i / (perSide - 1));
      const z = frac * L;
      // nearest profile width
      const t = (z / (L / 2));
      const wf = t < -0.35 ? lerp(0.66, 1.0, smoothstep(-1, -0.35, t)) : Math.pow(Math.max(0.0001, 1 - Math.pow(Math.max(0, t), 2)), 0.62);
      const w = B / 2 * wf;
      const y = baseDeckY + 0.2;
      const cn = cyl(0.15, 0.19, 0.95, cannonMat, side * (w - 0.15), y, z, 9);
      cn.rotation.z = Math.PI / 2; g.add(cn);
      const port = box(0.05, 0.5, 0.6, mat('#1c1512'), side * (w + 0.015), y, z); g.add(port);
    }
  }
  // cargo on deck
  if (!enemy) {
    const crate = box(0.7, 0.56, 0.7, mat('#8c633b'), B * 0.22, baseDeckY + 0.3, -L * 0.05); crate.rotation.y = 0.3; g.add(crate);
    const barrel = cyl(0.3, 0.33, 0.75, mat('#6d4a2c'), -B * 0.24, baseDeckY + 0.38, -L * 0.06, 10); g.add(barrel);
  }
  // name plate on the stern (player ships)
  if (!enemy && !opts.hideName) {
    const plate = makeTextPlane(shipDef.name, L * 0.34, L * 0.075, { w: 512, h: 110, font: 'bold 52px Georgia', bg: '#2e1d10', sub: shipDef.cls.toUpperCase() });
    plate.position.set(0, profiles[0].railY * 0.72, -L / 2 - 0.08); plate.rotation.y = Math.PI; g.add(plate);
  }

  g.userData = { sails, flags, wheel, length: L, beam: B, deckY: baseDeckY, profile: profiles };
  return g;
}

// Distant simplified ship for fleets on the horizon (still a real mesh, lower detail via scaled-down model)
export function animateShipModel(group, dt, t, speedFactor = 1) {
  const u = group.userData;
  if (!u) return;
  for (const s of u.sails) {
    s.group.rotation.x = Math.sin(t * 1.4 + s.phase) * 0.035 * speedFactor;
    s.group.scale.z = 1 + Math.sin(t * 1.1 + s.phase) * 0.08;
  }
  for (let i = 0; i < u.flags.length; i++) {
    const f = u.flags[i]; f.rotation.y = Math.sin(t * 3.2 + i) * 0.28; f.scale.x = 0.9 + Math.sin(t * 4.5 + i) * 0.08;
  }
  if (u.wheel) u.wheel.rotation.z = Math.sin(t * 0.8) * 0.25;
}
