import { THREE, scene, mat, uniqueMat, mesh } from './core.js';
import { islands, terrainHeightLocal, plateauDistance } from './terrain.js';

export const animals = [];

const eyeMat = mat(0x161616, 0.4);
const whiteMat = mat(0xf4f2ea, 0.85);
const orangeMat = mat(0xe48a2c, 0.7);
const darkMat = mat(0x2a2523, 0.9);
const pinkMat = mat(0xe7a0a0, 0.8);

function ball(parent, material, rx, ry, rz, x, y, z) {
  const m = mesh(new THREE.SphereGeometry(1, 10, 8), material, parent);
  m.position.set(x, y, z);
  m.scale.set(rx, ry, rz);
  return m;
}

function limb(parent, material, rTop, rBot, len, x, y, z) {
  const m = mesh(new THREE.CylinderGeometry(rTop, rBot, len, 6), material, parent);
  m.position.set(x, y, z);
  return m;
}

function coneAt(parent, material, radius, height, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = mesh(new THREE.ConeGeometry(radius, height, 6), material, parent);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

// ------------------------------------------------------------------- models
function makeSeagull() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  ball(body, whiteMat, 0.52, 0.4, 0.95, 0, 0, 0);
  ball(body, whiteMat, 0.31, 0.3, 0.31, 0, 0.22, -0.8);
  coneAt(body, orangeMat, 0.1, 0.44, 0, 0.16, -1.2, -Math.PI / 2);
  ball(body, eyeMat, 0.055, 0.055, 0.055, 0.19, 0.31, -0.98);
  ball(body, eyeMat, 0.055, 0.055, 0.055, -0.19, 0.31, -0.98);
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.38, 0.12, 0);
    body.add(wing);
    const geo = new THREE.BoxGeometry(1.75, 0.07, 0.62);
    geo.translate(side * 0.88, 0, 0.05);
    const m = mesh(geo, mat(0xb9c4c8, 0.85), wing);
    const tipGeo = new THREE.BoxGeometry(0.75, 0.06, 0.4);
    tipGeo.translate(side * 0.38, 0, -0.04);
    mesh(tipGeo, darkMat, wing).position.set(side * 1.65, 0, 0.08);
    wing.userData.mesh = m;
    wings.push(wing);
  }
  root.userData = { wings, body };
  return root;
}

function makeCrab(colorMat, glow = false) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const shell = glow ? uniqueMat({ color: 0x352321, roughness: 0.7, emissive: 0xc93c0c, emissiveIntensity: 1.15 }) : colorMat;
  ball(body, shell, 0.95, 0.36, 0.68, 0, 0.48, 0);
  for (const side of [-1, 1]) {
    limb(body, shell, 0.045, 0.045, 0.36, side * 0.34, 0.86, -0.36);
    ball(body, glow ? orangeMat : shell, 0.09, 0.09, 0.09, side * 0.34, 1.05, -0.38);
    ball(body, eyeMat, 0.045, 0.045, 0.045, side * 0.34, 1.07, -0.42);
  }
  const claws = [];
  for (const side of [-1, 1]) {
    const claw = new THREE.Group();
    claw.position.set(side * 0.78, 0.52, -0.55);
    body.add(claw);
    ball(claw, glow ? orangeMat : shell, 0.34, 0.24, 0.48, side * 0.16, 0.05, -0.22);
    ball(claw, glow ? orangeMat : shell, 0.2, 0.15, 0.3, side * 0.05, 0.22, -0.52);
    limb(claw, shell, 0.08, 0.1, 0.6, -side * 0.16, 0.05, 0.2).rotation.x = 1.2;
    claws.push(claw);
  }
  const legs = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const leg = limb(body, shell, 0.05, 0.035, 0.72, side * 0.88, 0.38, -0.25 + i * 0.3);
      leg.rotation.z = side * 0.9;
      legs.push(leg);
    }
  }
  root.userData = { claws, legs, body };
  return root;
}

function makeBoar() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const fur = mat(0x5a4031, 0.92);
  ball(body, fur, 0.72, 0.68, 1.32, 0, 1.18, 0);
  ball(body, fur, 0.56, 0.54, 0.56, 0, 1.16, -1.18);
  ball(body, mat(0x8a6a55, 0.85), 0.3, 0.25, 0.35, 0, 1.02, -1.62);
  for (const side of [-1, 1]) {
    coneAt(body, whiteMat, 0.09, 0.44, side * 0.25, 0.96, -1.76, -1.1, 0, side * 0.35);
    coneAt(body, fur, 0.16, 0.36, side * 0.4, 1.62, -1.05, 0.1, 0, side * -0.4);
    ball(body, eyeMat, 0.055, 0.055, 0.055, side * 0.33, 1.33, -1.58);
  }
  const legs = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(sx * 0.42, 0.78, sz * 0.82);
      body.add(leg);
      limb(leg, fur, 0.15, 0.12, 0.8, 0, -0.38, 0);
      limb(leg, darkMat, 0.13, 0.14, 0.16, 0, -0.78, 0);
      legs.push(leg);
    }
  }
  root.userData = { legs, body };
  return root;
}

function makeDeer() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const coat = mat(0xa9794d, 0.9);
  const light = mat(0xe5c9a2, 0.9);
  const antler = mat(0x5b4631, 0.9);
  ball(body, coat, 0.54, 0.62, 1.12, 0, 1.58, 0);
  ball(body, light, 0.4, 0.4, 0.85, 0, 1.38, 0);
  const neck = limb(body, coat, 0.22, 0.3, 1.08, 0, 2.22, -0.88);
  neck.rotation.x = -0.32;
  ball(body, coat, 0.3, 0.32, 0.42, 0, 2.76, -1.14);
  ball(body, darkMat, 0.055, 0.055, 0.055, 0.2, 2.86, -1.45);
  ball(body, darkMat, 0.055, 0.055, 0.055, -0.2, 2.86, -1.45);
  for (const side of [-1, 1]) {
    coneAt(body, coat, 0.11, 0.36, side * 0.2, 3.03, -1.02, -0.2, 0, side * 0.5);
    const main = limb(body, antler, 0.04, 0.055, 0.8, side * 0.18, 3.32, -1.06);
    main.rotation.z = side * -0.35;
    for (let i = 0; i < 2; i++) {
      const tine = limb(body, antler, 0.028, 0.04, 0.45, side * (0.26 + i * 0.1), 3.42 + i * 0.2, -1.06);
      tine.rotation.z = side * 0.65;
      tine.rotation.x = 0.25;
    }
  }
  const legs = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(sx * 0.34, 1.12, sz * 0.68);
      body.add(leg);
      limb(leg, coat, 0.11, 0.075, 1.12, 0, -0.56, 0);
      limb(leg, darkMat, 0.08, 0.09, 0.14, 0, -1.14, 0);
      legs.push(leg);
    }
  }
  ball(body, light, 0.13, 0.16, 0.2, 0, 1.86, 1.14);
  root.userData = { legs, body };
  return root;
}

function makeParrot() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const red = uniqueMat({ color: 0xe23d33, roughness: 0.7 });
  const wingA = uniqueMat({ color: 0x2f6fd1, roughness: 0.7 });
  const wingB = uniqueMat({ color: 0xf2c23f, roughness: 0.7 });
  ball(body, red, 0.28, 0.31, 0.5, 0, 0, 0);
  ball(body, uniqueMat({ color: 0x3d9149, roughness: 0.7 }), 0.23, 0.24, 0.25, 0, 0.24, -0.46);
  ball(body, uniqueMat({ color: 0xf2c23f, roughness: 0.7 }), 0.19, 0.13, 0.18, 0, 0.17, -0.61);
  coneAt(body, darkMat, 0.085, 0.28, 0, 0.16, -0.82, -Math.PI / 2);
  const tailGeo = new THREE.BoxGeometry(0.22, 0.05, 1.15);
  tailGeo.translate(0, 0, 0.55);
  mesh(tailGeo, wingA, body).position.set(0, -0.05, 0.42);
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.24, 0.1, -0.05);
    body.add(wing);
    const geo = new THREE.BoxGeometry(0.95, 0.05, 0.42);
    geo.translate(side * 0.48, 0, 0);
    mesh(geo, side > 0 ? wingA : wingB, wing);
    const tipGeo = new THREE.BoxGeometry(0.45, 0.045, 0.3);
    tipGeo.translate(side * 0.23, 0, 0);
    mesh(tipGeo, side > 0 ? wingB : wingA, wing).position.set(side * 0.92, 0, 0.02);
    wings.push(wing);
  }
  root.userData = { wings, body };
  return root;
}

function makePenguin() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const black = mat(0x1e2733, 0.85);
  ball(body, black, 0.5, 0.86, 0.46, 0, 0.98, 0);
  ball(body, whiteMat, 0.36, 0.7, 0.25, 0, 0.92, -0.25);
  ball(body, black, 0.39, 0.38, 0.37, 0, 1.95, 0);
  ball(body, whiteMat, 0.25, 0.2, 0.2, 0, 1.86, -0.22);
  coneAt(body, orangeMat, 0.1, 0.38, 0, 1.83, -0.56, -Math.PI / 2);
  for (const side of [-1, 1]) {
    ball(body, eyeMat, 0.055, 0.055, 0.055, side * 0.18, 2.04, -0.3);
    const wing = mesh(new THREE.BoxGeometry(0.13, 0.85, 0.36), black, body);
    wing.position.set(side * 0.55, 1.05, 0.0);
    wing.rotation.z = side * -0.32;
    const foot = mesh(new THREE.BoxGeometry(0.32, 0.1, 0.5), orangeMat, body);
    foot.position.set(side * 0.22, 0.07, -0.14);
  }
  root.userData = { body };
  return root;
}

function makePolarBear() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const fur = uniqueMat({ color: 0xf0f1ec, roughness: 0.96 });
  const shade = uniqueMat({ color: 0xd7dce0, roughness: 0.96 });
  ball(body, fur, 0.92, 0.88, 1.5, 0, 1.5, 0);
  ball(body, shade, 0.72, 0.66, 0.78, 0, 1.82, -1.44);
  ball(body, fur, 0.6, 0.54, 0.62, 0, 1.76, -1.55);
  ball(body, fur, 0.36, 0.28, 0.42, 0, 1.55, -2.05);
  ball(body, darkMat, 0.13, 0.11, 0.11, 0, 1.6, -2.44);
  for (const side of [-1, 1]) {
    ball(body, fur, 0.2, 0.2, 0.14, side * 0.48, 2.25, -1.5);
    ball(body, eyeMat, 0.06, 0.06, 0.06, side * 0.35, 1.97, -2.03);
  }
  const legs = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(sx * 0.52, 1.0, sz * 0.92);
      body.add(leg);
      limb(leg, fur, 0.27, 0.23, 0.95, 0, -0.48, 0);
      ball(leg, shade, 0.28, 0.16, 0.34, 0, -0.95, -0.08);
      legs.push(leg);
    }
  }
  root.userData = { legs, body };
  return root;
}

function makeMonkey() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const fur = mat(0x6e4a2f, 0.92);
  const skin = mat(0xd8ad7f, 0.85);
  ball(body, fur, 0.42, 0.55, 0.4, 0, 1.0, 0);
  ball(body, fur, 0.36, 0.34, 0.34, 0, 1.62, -0.04);
  ball(body, skin, 0.26, 0.24, 0.16, 0, 1.58, -0.3);
  for (const side of [-1, 1]) {
    ball(body, fur, 0.14, 0.15, 0.08, side * 0.37, 1.66, -0.02);
    ball(body, eyeMat, 0.05, 0.05, 0.05, side * 0.13, 1.7, -0.44);
    const arm = limb(body, fur, 0.1, 0.085, 0.85, side * 0.38, 0.85, -0.05);
    arm.rotation.z = side * 0.25;
    const leg = limb(body, fur, 0.11, 0.09, 0.6, side * 0.22, 0.42, 0);
    leg.rotation.x = 0.15;
  }
  // Curled tail made from three tilted segments.
  const tail1 = limb(body, fur, 0.07, 0.09, 0.75, 0, 0.95, 0.52);
  tail1.rotation.x = 1.05;
  const tail2 = limb(body, fur, 0.055, 0.07, 0.6, 0, 1.2, 0.98);
  tail2.rotation.x = 0.15;
  const tail3 = limb(body, fur, 0.04, 0.055, 0.45, 0, 1.2, 1.3);
  tail3.rotation.x = -0.9;
  root.userData = { body, legs: [] };
  return root;
}

const FACTORY = {
  seagull: makeSeagull,
  crab: () => makeCrab(uniqueMat({ color: 0xc4532f, roughness: 0.72 })),
  boar: makeBoar,
  deer: makeDeer,
  parrot: makeParrot,
  penguin: makePenguin,
  polarBear: makePolarBear,
  magmaCrab: () => makeCrab(null, true),
  monkey: makeMonkey
};

const FLYERS = new Set(['seagull', 'parrot']);

const SPEC = {
  seagull: { altitude: [11, 24], radius: [18, 42], speed: 0.22, scale: 1.0 },
  parrot: { altitude: [8, 17], radius: [10, 26], speed: 0.3, scale: 0.9 },
  crab: { radius: [2.4, 5.0], speed: 1.2, scale: 0.8 },
  magmaCrab: { radius: [2.5, 5.5], speed: 1.0, scale: 1.05 },
  boar: { radius: [5, 11], speed: 1.8, scale: 1.05 },
  deer: { radius: [6, 12], speed: 1.6, scale: 1.05 },
  penguin: { radius: [2.5, 6], speed: 0.9, scale: 0.9 },
  polarBear: { radius: [4, 9], speed: 1.15, scale: 1.05 },
  monkey: { radius: [3, 7], speed: 1.5, scale: 0.9 }
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function findSpot(island, rng, opts = {}) {
  const { minF = 0.42, maxF = 0.76, minH = 1.0, beach = false, dsMin = 1.45 } = opts;
  for (let i = 0; i < 80; i++) {
    const a = rng() * Math.PI * 2;
    let f = minF + rng() * (maxF - minF);
    if (beach) f = 0.88 + rng() * 0.075;
    const lx = Math.cos(a) * island.r * f;
    const lz = Math.sin(a) * island.r * 0.82 * f;
    const h = terrainHeightLocal(island, lx, lz);
    if (h < minH) continue;
    if (!beach && plateauDistance(island, lx, lz) < dsMin) continue;
    return { lx, lz, h };
  }
  return null;
}

function spawn(species, island, lx, lz, rng) {
  const spec = SPEC[species];
  const baseH = terrainHeightLocal(island, lx, lz);
  const root = FACTORY[species]();
  root.scale.setScalar(spec.scale);
  const fly = FLYERS.has(species);
  const alt = fly ? baseH + spec.altitude[0] + rng() * (spec.altitude[1] - spec.altitude[0]) : baseH;
  root.position.set(island.x + lx, alt, island.z + lz);
  scene.add(root);
  const animal = {
    species, island, root, lx, lz, homeX: island.x + lx, homeZ: island.z + lz,
    fly, alt, phase: rng() * Math.PI * 2, radius: spec.radius[0] + rng() * (spec.radius[1] - spec.radius[0]),
    speed: spec.speed * (0.8 + rng() * 0.45), rotY: rng() * Math.PI * 2,
    x: island.x + lx, z: island.z + lz, visible: true
  };
  root.rotation.y = animal.rotY;
  animals.push(animal);
  return animal;
}

const SPAWN_PLAN = {
  windrufer: [['seagull', 6], ['crab', 5], ['boar', 4], ['deer', 4], ['parrot', 2]],
  sonneninsel: [['crab', 4], ['parrot', 4], ['seagull', 3]],
  nebeldschungel: [['parrot', 5], ['monkey', 4], ['boar', 3], ['seagull', 2]],
  kristallriff: [['seagull', 4], ['crab', 4]],
  frostkrone: [['penguin', 6], ['polarBear', 3], ['seagull', 3]],
  feuerberg: [['magmaCrab', 5], ['seagull', 1]],
  sturminsel: [['boar', 4], ['deer', 4], ['seagull', 3]]
};

export function initAnimals() {
  animals.length = 0;
  const rng = mulberry32(20261225);
  islands.forEach((island, idx) => {
    const plan = SPAWN_PLAN[island.id] || [];
    for (const [species, count] of plan) {
      for (let i = 0; i < count; i++) {
        let spot;
        if (island.id === 'windrufer' && species === 'crab') {
          // Crabs scuttle along the beaches near the harbour so they are easy to meet.
          const lx = (rng() * 2 - 1) * (22 + i * 4);
          const lz = 64 + rng() * 9;
          const h = terrainHeightLocal(island, lx, lz);
          if (h > 0.35 && Math.abs(lx) > 4) spot = { lx, lz, h };
        }
        if (!spot && island.id === 'windrufer' && species === 'seagull') {
          // Gulls circle above the town and harbour.
          const lx = (rng() * 2 - 1) * 22;
          const lz = i < 3 ? 50 + rng() * 24 : -8 + rng() * 16;
          spot = { lx, lz, h: terrainHeightLocal(island, lx, lz) };
        }
        if (!spot) {
          const opts = species === 'crab' || species === 'magmaCrab'
            ? { beach: true, minH: 0.45 }
            : (species === 'seagull' || species === 'parrot') ? { minF: 0.2, maxF: 0.7, dsMin: 1.2, minH: 0.8 } : {};
          spot = findSpot(island, rng, opts);
        }
        if (!spot) continue;
        const animal = spawn(species, island, spot.lx, spot.lz, rng);
        if (species === 'parrot' && island.kind === 'jungle') animal.alt = Math.max(animal.alt, 15 + rng() * 9);
        if (island.kind === 'ice' && species === 'penguin') {
          // Keep penguins close to their colony and out of the steep interior.
          animal.radius = Math.min(animal.radius, 4.5);
        }
      }
    }
  });
}

export function updateAnimals(dt, elapsed, focus) {
  for (const a of animals) {
    const dxF = a.x - focus.x, dzF = a.z - focus.z;
    const far = dxF * dxF + dzF * dzF;
    const limit = a.fly ? 900 * 900 : 420 * 420;
    if (far > limit) continue;

    const ud = a.root.userData;
    if (a.fly) {
      const t = elapsed * a.speed + a.phase;
      const tx = a.homeX + Math.cos(t) * a.radius;
      const tz = a.homeZ + Math.sin(t * 0.86 + 0.5) * a.radius * 0.78;
      const ty = a.alt + Math.sin(t * 1.7) * 1.6;
      const vx = tx - a.x, vz = tz - a.z;
      a.x = tx; a.z = tz;
      a.root.position.set(tx, ty, tz);
      if (Math.hypot(vx, vz) > 0.0005) {
        const heading = Math.atan2(-vx, -vz);
        a.root.rotation.y += ((heading - a.root.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 5);
      }
      a.root.rotation.z = Math.sin(t) * 0.08;
      const flap = Math.sin(elapsed * (a.species === 'parrot' ? 12 : 7.2) + a.phase) * (a.species === 'parrot' ? 0.62 : 0.48);
      if (ud.wings) {
        ud.wings[0].rotation.z = flap;
        ud.wings[1].rotation.z = -flap;
      }
      continue;
    }

    // Ground animals wander on gentle Lissajous paths around their home meadow.
    const t = elapsed * 0.24 * a.speed + a.phase;
    let tx = a.homeX + Math.cos(t) * a.radius;
    let tz = a.homeZ + Math.sin(t * 0.83 + a.phase) * a.radius * 0.78;
    const h = Math.max(terrainHeightLocal(a.island, tx - a.island.x, tz - a.island.z), terrainHeightLocal(a.island, a.x - a.island.x, a.z - a.island.z));
    if (h < 0.4) {
      tx = a.homeX; tz = a.homeZ;
    }
    const dx = tx - a.x, dz = tz - a.z;
    const d = Math.hypot(dx, dz);
    let stride = 0;
    if (d > 0.08) {
      const step = Math.min(d, a.speed * dt);
      a.x += dx / d * step;
      a.z += dz / d * step;
      stride = dt * a.speed * 6.2;
      const target = Math.atan2(-dx, -dz);
      a.root.rotation.y += (((target - a.root.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 4.5);
    }
    const localX = a.x - a.island.x, localZ = a.z - a.island.z;
    const groundY = terrainHeightLocal(a.island, localX, localZ);
    const bob = Math.abs(Math.sin(elapsed * a.speed * 5.2 + a.phase)) * (d > 0.08 ? 0.08 : 0.025);
    a.root.position.set(a.x, groundY + bob, a.z);

    const walk = Math.sin(elapsed * a.speed * 5.2 + a.phase);
    if (a.species === 'penguin') {
      if (d > 0.08) a.root.rotation.z = walk * 0.14;
      if (ud.body) ud.body.position.y = Math.abs(walk) * 0.05;
    } else if (a.species === 'crab' || a.species === 'magmaCrab') {
      if (ud.claws) {
        ud.claws[0].rotation.x = Math.sin(elapsed * 3.2 + a.phase) * 0.25 - 0.15;
        ud.claws[1].rotation.x = Math.sin(elapsed * 3.2 + a.phase + 1.6) * 0.25 - 0.15;
      }
      if (ud.legs) ud.legs.forEach((leg, i) => { leg.rotation.x = walk * 0.32 * (i % 2 ? 1 : -1); });
    } else if (ud.legs && ud.legs.length) {
      const amp = d > 0.08 ? 0.48 : 0.02;
      ud.legs.forEach((leg, i) => {
        const phase = (i === 0 || i === 3) ? 1 : -1;
        leg.rotation.x = walk * amp * phase;
      });
    } else if (a.species === 'monkey' && d > 0.08) {
      a.root.position.y += Math.abs(walk) * 0.18;
    }
  }
}

export function animalSpeciesNear(focus, radius = 400) {
  const counts = {};
  for (const a of animals) {
    if (Math.hypot(a.x - focus.x, a.z - focus.z) < radius) counts[a.species] = (counts[a.species] || 0) + 1;
  }
  return counts;
}
