import * as THREE from 'three';
import { mat, GEO, part } from './models.js';

function hullGeometry(w, L) {
  const k = L / 20;
  const zs = [-0.5, -0.34, -0.1, 0.14, 0.36, 0.5].map(f => f * L);
  const widths = [0.72, 0.92, 1.0, 0.96, 0.76, 0.1].map(f => f * w * 0.5);
  const tops = [1.0, 1.04, 1.0, 1.06, 1.26, 1.62].map(y => y * Math.sqrt(k));
  const bottoms = [-0.45, -0.72, -0.86, -0.82, -0.6, -0.1].map(y => y * k);
  const rings = zs.map((z, i) => {
    const ww = widths[i], t = tops[i], b = bottoms[i], m = t + (b - t) * 0.56;
    return [
      [-ww, t, z], [-ww * 0.86, m, z], [-ww * 0.42, b, z], [ww * 0.42, b, z], [ww * 0.86, m, z], [ww, t, z],
    ];
  });
  const pos = [];
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1];
    for (let j = 0; j < 5; j++) {
      if (j === 0) { tri(A[0], B[0], B[1]); tri(A[0], B[1], A[1]); }
      else if (j === 1) { tri(A[1], B[1], B[2]); tri(A[1], B[2], A[2]); }
      else if (j === 2) { tri(A[2], B[2], B[3]); tri(A[2], B[3], A[3]); }
      else if (j === 3) { tri(A[3], B[3], B[4]); tri(A[3], B[4], A[4]); }
      else { tri(A[4], B[4], B[5]); tri(A[4], B[5], A[5]); }
    }
  }
  // transom (stern face)
  const S = rings[0];
  for (let j = 0; j < 4; j++) tri(S[j + 1], S[0], S[j + 2]);
  // bow cap
  const F = rings[rings.length - 1];
  tri(F[5], F[0], F[1]); tri(F[5], F[1], F[4]); tri(F[4], F[1], F[2]); tri(F[4], F[2], F[3]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function sailGeometry(w, h, bulge) {
  const g = new THREE.PlaneGeometry(w, h, 8, 5);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const bx = Math.cos((x / w) * Math.PI);
    const by = 0.6 + 0.4 * Math.cos((y / h) * Math.PI * 0.9);
    p.setZ(i, bx * by * bulge);
  }
  g.computeVertexNormals();
  return g;
}

function lineBetween(group, a, b, r, material) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va); const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 5), material);
  m.position.copy(va).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  group.add(m); return m;
}

// A detailed, readable sailing ship. Local forward is +Z, waterline is y=0.
export function makeShipVisual(def) {
  const { colors: c, length: L, width: w, masts } = def;
  const g = new THREE.Group();
  const hullMat = mat(c.hull, { roughness: 0.82, side: THREE.DoubleSide });
  const hull2 = mat(c.hull2, { roughness: 0.85 });
  const trim = mat(c.trim, { roughness: 0.55, metalness: 0.35 });
  const sailMat = mat(c.sail, { roughness: 0.92, side: THREE.DoubleSide, flatShading: false });
  const dark = mat(0x2d2824, { roughness: 0.8 });
  const glowMat = mat(0xffd27a, { emissive: 0xffa63d, emissiveIntensity: 2.4 });
  const k = Math.sqrt(L / 20);

  const hull = new THREE.Mesh(hullGeometry(w, L), hullMat); hull.castShadow = true; hull.receiveShadow = true; g.add(hull);
  // deck
  const deckW = w * 0.8, deckL = L * 0.7;
  g.add(part(GEO.box, mat(0xa57a4c, { roughness: 0.9 }), deckW, 0.13, deckL, 0, 0.98, -0.04 * L));
  for (let i = -3; i <= 3; i++) g.add(part(GEO.box, hull2, deckW * 0.98, 0.035, 0.08, 0, 1.055, -0.04 * L + i * deckL / 8));
  // gunwales / bulwarks
  for (const s of [-1, 1]) {
    g.add(part(GEO.box, hull2, 0.2, 0.42, L * 0.66, s * w * 0.47, 1.2, -0.045 * L));
    g.add(part(GEO.box, trim, 0.25, 0.09, L * 0.66, s * w * 0.47, 1.44, -0.045 * L));
    // bow cheek rails
    const bowRail = part(GEO.box, hull2, 0.18, 0.36, L * 0.26, s * w * 0.3, 1.36, L * 0.35); bowRail.rotation.y = s * 0.42; g.add(bowRail);
    const bowTrim = part(GEO.box, trim, 0.22, 0.08, L * 0.26, s * w * 0.3, 1.57, L * 0.35); bowTrim.rotation.y = s * 0.42; g.add(bowTrim);
  }
  // waterline stripe
  for (const s of [-1, 1]) g.add(part(GEO.box, trim, 0.08, 0.2, L * 0.7, s * w * 0.485, 0.72, -0.03 * L));

  // stern castle
  const sternH = 1.05 * k, sternL = L * 0.17;
  g.add(part(GEO.box, hull2, w * 0.84, sternH, sternL, 0, 1.12 + sternH / 2, -L * 0.36));
  g.add(part(GEO.box, mat(0xa57a4c), w * 0.9, 0.14, sternL + 0.5, 0, 1.12 + sternH + 0.05, -L * 0.36));
  g.add(part(GEO.trim ? GEO.box : GEO.box, trim, w * 0.93, 0.12, sternL + 0.7, 0, 1.12 + sternH + 0.14, -L * 0.36));
  for (const x of [-0.28, 0, 0.28]) g.add(part(GEO.box, glowMat, w * 0.1, 0.28 * k, 0.08, x * w, 1.12 + sternH * 0.62, -L * 0.36 - sternL / 2 - 0.04));
  for (const s of [-1, 1]) {
    g.add(part(GEO.box, hull2, 0.14, 0.5, sternL, s * w * 0.42, 1.12 + sternH + 0.42, -L * 0.36));
    g.add(part(GEO.sphere, glowMat, 0.34, 0.42, 0.34, s * w * 0.38, 1.82 + sternH, -L * 0.36 - sternL / 2 + 0.25));
  }
  // wheel
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.52 * k, 0.08, 6, 14), trim); wheel.position.set(0, 1.55 + sternH * 0.55, -L * 0.32); g.add(wheel);

  // bowsprit
  const bowsprit = part(GEO.cyl, dark, 0.2 * k, L * 0.36, 0.2 * k, 0, 1.92 * k, L * 0.55); bowsprit.rotation.x = Math.PI / 2 - 0.2; g.add(bowsprit);
  g.add(part(GEO.sphere, trim, 0.3 * k, 0.3 * k, 0.3 * k, 0, 2.12 * k, L * 0.7));

  // masts & sails
  const mastInfo = masts === 1 ? [{ z: 0.03 * L, h: 0.88 * L }] : masts === 2 ? [{ z: -0.15 * L, h: 0.8 * L }, { z: 0.17 * L, h: 0.88 * L }] : [{ z: -0.22 * L, h: 0.7 * L }, { z: 0.0 * L, h: 0.9 * L }, { z: 0.2 * L, h: 0.8 * L }];
  const sails = [], flags = [];
  mastInfo.forEach((m, mi) => {
    const baseY = 1.0 + (m.z < -L * 0.2 ? sternH : 0);
    const mast = part(GEO.cyl, dark, 0.3 * k, m.h, 0.3 * k, 0, baseY + m.h / 2, m.z); g.add(mast);
    g.add(part(GEO.cyl, trim, 0.44 * k, 0.18, 0.44 * k, 0, baseY + m.h * 0.6, m.z));
    if (m.h > L * 0.75) { // crow's nest
      g.add(part(GEO.cyl, hull2, 0.9 * k, 0.18, 0.9 * k, 0, baseY + m.h * 0.74, m.z));
      g.add(part(GEO.cyl, trim, 1.02 * k, 0.07, 1.02 * k, 0, baseY + m.h * 0.74 + 0.12, m.z));
    }
    const sw = w * (mi === 1 ? 1.72 : 1.48) * (masts === 1 ? 1.15 : 1);
    const levels = [{ y0: 0.2, y1: 0.49, wf: 1.0 }, { y0: 0.55, y1: 0.77, wf: 0.8 }];
    if (L > 23) levels[1].y1 = 0.8;
    levels.forEach((lv, li) => {
      const hh = m.h * (lv.y1 - lv.y0), yy = baseY + m.h * (lv.y0 + lv.y1) / 2;
      const sg = sailGeometry(sw * lv.wf, hh, 0.7 * k);
      const sm = new THREE.Mesh(sg, sailMat); sm.position.set(0, yy, m.z + 0.28); sm.castShadow = true; g.add(sm); sails.push(sm);
      for (const yy2 of [baseY + m.h * lv.y0, baseY + m.h * lv.y1]) g.add(part(GEO.cyl, dark, 0.15, sw * lv.wf + 0.5, 0.15, 0, yy2, m.z + 0.2).rotateZ(Math.PI / 2));
      // reef band
      g.add(part(GEO.box, mat(c.stripe, { roughness: 0.8, side: THREE.DoubleSide }), sw * lv.wf * 0.92, 0.16, 0.08, 0, yy - hh * 0.12, m.z + 0.34));
    });
    // flag
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.62, 4, 2), mat(c.stripe, { side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(0.72, baseY + m.h + 0.25, m.z); g.add(flag); flags.push(flag);
    lineBetween(g, [0, baseY + m.h + 0.1, m.z], [0.9, baseY + m.h + 0.55, m.z], 0.04, dark);
    // rigging
    const rope = mat(0x3b3128, { roughness: 0.9 });
    lineBetween(g, [0, baseY + m.h * 0.92, m.z], [0, 2.0 * k, L * 0.67], 0.025, rope);
    lineBetween(g, [0, baseY + m.h * 0.92, m.z], [0, 2.1 * k + sternH, -L * 0.45], 0.025, rope);
    lineBetween(g, [0, baseY + m.h * 0.55, m.z], [w * 0.46, 1.4, m.z - L * 0.1], 0.022, rope);
    lineBetween(g, [0, baseY + m.h * 0.55, m.z], [-w * 0.46, 1.4, m.z - L * 0.1], 0.022, rope);
  });
  // jib sail for sloop/schooner
  if (masts <= 2) {
    const fore = mastInfo[mastInfo.length - 1];
    const jib = new THREE.BufferGeometry();
    const top = [0, 1.0 + fore.h * 0.8, fore.z + 0.25], tip = [0, 2.25 * k, L * 0.68], clew = [0, 2.0, fore.z + 0.55];
    jib.setAttribute('position', new THREE.Float32BufferAttribute([...top, ...clew, ...tip], 3)); jib.computeVertexNormals();
    const jm = new THREE.Mesh(jib, sailMat); jm.castShadow = true; g.add(jm); sails.push(jm);
  }
  // cannons
  const nCan = Math.max(2, def.cannons ?? 2);
  for (const s of [-1, 1]) for (let i = 0; i < Math.min(5, nCan + 1); i++) {
    const z = (-0.26 + (i / Math.max(1, Math.min(4, nCan))) * 0.46) * L;
    const cannon = part(GEO.cyl, mat(0x272a2f, { metalness: 0.55, roughness: 0.45 }), 0.26 * k, 1.25, 0.26 * k, s * (w * 0.5 - 0.12), 1.02, z);
    cannon.rotation.z = Math.PI / 2; g.add(cannon);
    g.add(part(GEO.box, mat(0x16171a), 0.14, 0.36, 0.5, s * (w * 0.475), 1.14, z));
  }
  // wakes (foam strips) — opacity animated in game
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
  const wakes = [];
  for (const s of [-1, 1]) {
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(1.4, L * 0.9), wakeMat.clone());
    wm.rotation.x = -Math.PI / 2; wm.position.set(s * w * 0.32, 0.16, -L * 0.68); g.add(wm); wakes.push(wm);
  }
  const bowFoam = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, 1.8), wakeMat.clone()); bowFoam.rotation.x = -Math.PI / 2; bowFoam.position.set(0, 0.17, L * 0.42); g.add(bowFoam); wakes.push(bowFoam);

  g.userData.parts = { sails, flags, wakes, wheel, length: L, width: w, masts };
  return g;
}
