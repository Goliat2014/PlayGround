import {
  THREE, scene, mat, uniqueMat, mesh, enemies, npcs, makeLabelSprite
} from './core.js';
import { terrainHeightWorld } from './terrain.js';

const HERO_SCALE = 0.82;

export function createPirate(tunic = 0x284f63, bandana = 0x9c3030, opts = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const skin = mat(0xc58a5d, 0.85);
  const cloth = mat(tunic, 0.9);
  const dark = mat(0x2e2927, 0.9);
  const leather = mat(0x5a3d28, 0.88);
  const goldMat = mat(0xe4b84b, 0.45, 0.35);
  const bladeMat = uniqueMat({ color: 0xcbd7d5, roughness: 0.28, metalness: 0.75 });

  const torso = mesh(new THREE.CapsuleGeometry(0.74, 1.25, 4, 10), cloth, body);
  torso.position.y = 2.58;
  const belt = mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.2, 14), leather, body);
  belt.position.y = 2.06;
  const buckle = mesh(new THREE.BoxGeometry(0.34, 0.28, 0.12), goldMat, body);
  buckle.position.set(0, 2.06, -0.77);

  const head = mesh(new THREE.SphereGeometry(0.55, 16, 12), skin, body);
  head.position.set(0, 4.05, 0);
  const hair = mesh(new THREE.SphereGeometry(0.575, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), dark, body);
  hair.position.copy(head.position);
  const nose = mesh(new THREE.SphereGeometry(0.12, 8, 6), skin, body);
  nose.position.set(0, 4.02, -0.54);
  for (const side of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.075, 8, 6), mat(0x1d1b1a, 0.5), body);
    eye.position.set(side * 0.2, 4.14, -0.5);
  }

  const brim = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.13, 18), dark, body);
  brim.position.set(0, 4.58, 0);
  const hat = mesh(new THREE.CylinderGeometry(0.52, 0.64, 0.62, 14), cloth, body);
  hat.position.set(0, 4.91, 0);
  const bandMat = opts.bandanaBand != null ? mat(opts.bandanaBand, 0.72) : goldMat;
  const hatband = mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.12, 14), bandMat, body);
  hatband.position.set(0, 4.79, 0);

  if (opts.apron != null) {
    const apron = mesh(new THREE.BoxGeometry(1.05, 1.35, 0.16), mat(opts.apron, 0.95), body);
    apron.position.set(0, 2.35, -0.68);
    const apronLow = mesh(new THREE.BoxGeometry(1.15, 0.78, 0.16), mat(opts.apron, 0.95), body);
    apronLow.position.set(0, 1.58, -0.58);
  }

  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.38, 1.42, 0);
    body.add(leg);
    const pants = mesh(new THREE.CapsuleGeometry(0.29, 0.8, 3, 7), dark, leg);
    pants.position.y = -0.55;
    const boot = mesh(new THREE.BoxGeometry(0.56, 0.32, 0.82), leather, leg);
    boot.position.set(0, -1.25, -0.16);
    const cuff = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 8), mat(0x3e2b20, 0.9), leg);
    cuff.position.set(0, -1.07, 0);
    legs.push(leg);
  }

  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.9, 3.35, 0);
    body.add(arm);
    const sleeve = mesh(new THREE.CapsuleGeometry(0.26, 0.72, 3, 7), cloth, arm);
    sleeve.rotation.z = side * -0.14;
    sleeve.position.set(side * 0.06, -0.42, 0);
    const hand = mesh(new THREE.SphereGeometry(0.24, 10, 8), skin, arm);
    hand.position.set(side * 0.1, -0.93, -0.04);
    arms.push(arm);
  }

  const swordPivot = new THREE.Group();
  swordPivot.position.set(0.13, -0.98, -0.05);
  arms[1].add(swordPivot);
  const grip = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.64, 8), leather, swordPivot);
  grip.rotation.x = Math.PI / 2;
  grip.position.z = -0.22;
  const guard = mesh(new THREE.BoxGeometry(0.7, 0.13, 0.16), goldMat, swordPivot);
  guard.position.z = -0.55;
  const blade = mesh(new THREE.BoxGeometry(0.2, 0.12, 1.6), bladeMat, swordPivot);
  blade.position.z = -1.38;
  const tip = mesh(new THREE.ConeGeometry(0.13, 0.38, 4), bladeMat, swordPivot);
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = -2.37;

  root.userData = { body, legs, arms, swordPivot, blade, bladeMat, torso, head, hat, brim };
  return root;
}

export function createHero() {
  const hero = createPirate(0x274f66, 0x9c3030);
  hero.scale.setScalar(HERO_SCALE);
  hero.userData.parts = { legs: hero.userData.legs, arms: hero.userData.arms, swordPivot: hero.userData.swordPivot };
  const { body, bladeMat, blade } = hero.userData;

  const lightMat = mat(0xa7b2b6, 0.38, 0.55);
  const heavyMat = mat(0x3a4755, 0.34, 0.55);
  const trimGold = mat(0xdcb04d, 0.38, 0.45);

  const light = new THREE.Group();
  body.add(light);
  const lightCuirass = mesh(new THREE.CapsuleGeometry(0.8, 1.02, 4, 12), lightMat, light);
  lightCuirass.position.y = 2.62;
  lightCuirass.scale.z = 0.86;
  for (const side of [-1, 1]) {
    const pad = mesh(new THREE.SphereGeometry(0.36, 12, 9), lightMat, light);
    pad.position.set(side * 0.95, 3.42, 0);
    pad.scale.y = 0.72;
  }
  light.visible = false;

  const heavy = new THREE.Group();
  body.add(heavy);
  const heavyCuirass = mesh(new THREE.CapsuleGeometry(0.83, 1.02, 4, 12), heavyMat, heavy);
  heavyCuirass.position.y = 2.62;
  heavyCuirass.scale.z = 0.88;
  const chestPlate = mesh(new THREE.BoxGeometry(0.72, 0.8, 0.12), trimGold, heavy);
  chestPlate.position.set(0, 2.72, -0.77);
  for (const side of [-1, 1]) {
    const pad = mesh(new THREE.SphereGeometry(0.39, 12, 9), heavyMat, heavy);
    pad.position.set(side * 0.98, 3.44, 0);
    pad.scale.y = 0.72;
    const rim = mesh(new THREE.TorusGeometry(0.38, 0.055, 6, 16), trimGold, heavy);
    rim.position.copy(pad.position);
    rim.rotation.x = Math.PI / 2;
  }
  const heavyBelt = mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.22, 16), trimGold, heavy);
  heavyBelt.position.y = 2.06;
  heavy.visible = false;

  const sash = new THREE.Group();
  body.add(sash);
  const sashBand = mesh(new THREE.BoxGeometry(0.34, 2.45, 0.12), mat(0xb33a32, 0.85), sash);
  sashBand.position.set(0.04, 2.62, -0.79);
  sashBand.rotation.z = -0.62;
  const sashKnot = mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(0xe0b44f, 0.5, 0.3), sash);
  sashKnot.position.set(0.78, 1.75, -0.72);
  sash.visible = false;

  hero.userData.equipment = {
    light, heavy, sash,
    setArmor(tier) {
      light.visible = tier === 1;
      heavy.visible = tier >= 2;
    },
    setBlade(tier) {
      bladeMat.color.setHex(tier >= 1 ? 0xe2f3ff : 0xcbd7d5);
      bladeMat.emissive.setHex(tier >= 1 ? 0x3f7f9a : 0x000000);
      bladeMat.emissiveIntensity = tier >= 1 ? 0.55 : 0;
      bladeMat.needsUpdate = true;
      blade.scale.set(tier >= 1 ? 1.28 : 1, tier >= 1 ? 1.2 : 1, tier >= 1 ? 1.16 : 1);
    },
    setFruit(eaten) {
      sash.visible = eaten;
    }
  };
  return hero;
}

function addHealthBar() {
  const group = new THREE.Group();
  const backMat = new THREE.MeshBasicMaterial({ color: 0x230e10, transparent: true, opacity: 0.85, depthTest: false, toneMapped: false });
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, 0.05), backMat);
  back.renderOrder = 20;
  group.add(back);
  const fillMat = new THREE.MeshBasicMaterial({ color: 0xe4574d, depthTest: false, toneMapped: false });
  const fill = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.12, 0.06), fillMat);
  fill.position.z = 0.03;
  fill.renderOrder = 21;
  group.add(fill);
  scene.add(group);
  return { group, fill, fillMat };
}

export function createEnemy(x, z, island, index) {
  const enemyRoot = createPirate(index % 2 ? 0x56434f : 0x493c34, index % 2 ? 0x553139 : 0x34282c);
  enemyRoot.scale.setScalar(0.8);
  const y = terrainHeightWorld(island, x, z);
  enemyRoot.position.set(x, y, z);
  scene.add(enemyRoot);
  const bar = addHealthBar();
  const enemy = {
    root: enemyRoot, island, x, z, homeX: x, homeZ: z,
    hp: 3, maxHp: 3, bar: bar.group, barFill: bar.fill, barFillMat: bar.fillMat,
    phase: index * 1.7, dead: false, aggro: false, walkPhase: index, hitFlash: 0, scale: 0.8
  };
  enemies.push(enemy);
  return enemy;
}

export function addNpcToWorld(spec) {
  const scale = spec.scale ?? 0.75;
  const root = createPirate(spec.tunic ?? 0x3f6270, spec.bandana ?? 0x8c3a2f, {
    apron: spec.apron ?? null,
    bandanaBand: spec.bandana ?? 0xdcb04d
  });
  root.scale.setScalar(scale);
  if (spec.sword === false) root.userData.swordPivot.visible = false;
  const lift = spec.lift ?? 0.2;
  root.position.set(spec.x, spec.baseY + lift, spec.z);
  root.rotation.y = spec.rotY ?? 0;
  scene.add(root);

  let label = null;
  if (spec.label) {
    label = makeLabelSprite(spec.label, spec.kind === 'keeper' ? '#edc660' : '#8fd8d0');
    label.position.set(0, 6.15, 0);
    label.scale.set(5.6 / scale, 1.12 / scale, 1);
    root.add(label);
  }

  const npc = {
    spec, root, label, kind: spec.kind || 'villager', role: spec.role || '',
    homeX: spec.x, homeZ: spec.z, radius: spec.wander?.radius ?? 0, speed: spec.wander?.speed ?? 0,
    phase: spec.wander?.phase ?? 0, moving: 0, baseRot: spec.rotY ?? 0,
    homeY: spec.baseY + lift, lift
  };
  npcs.push(npc);
  return npc;
}

export function updateNpcs(dt, elapsed) {
  for (const npc of npcs) {
    const { root, spec } = npc;
    const ud = root.userData;
    if (npc.radius > 0) {
      const t = elapsed * npc.speed + npc.phase;
      const tx = npc.homeX + Math.cos(t * 0.63) * npc.radius;
      const tz = npc.homeZ + Math.sin(t * 0.87) * npc.radius * 0.8;
      const dx = tx - root.position.x, dz = tz - root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.05) {
        const step = Math.min(dist, npc.speed * 1.35 * dt);
        root.position.x += dx / dist * step;
        root.position.z += dz / dist * step;
        root.rotation.y += (Math.atan2(-dx, -dz) - root.rotation.y) * Math.min(1, dt * 4);
        npc.moving += step;
      }
      const swing = Math.sin(npc.moving * 3.6) * 0.32;
      ud.legs[0].rotation.x = swing;
      ud.legs[1].rotation.x = -swing;
      ud.arms[0].rotation.x = -swing * 0.45;
      ud.body.position.y = Math.abs(Math.sin(npc.moving * 3.6)) * 0.07;
    } else {
      ud.arms[0].rotation.x = Math.sin(elapsed * 1.2 + npc.phase) * 0.09;
      ud.body.position.y = Math.sin(elapsed * 1.6 + npc.phase) * 0.025;
    }
    // Wandernde Dorfbewohner bleiben auf dem Boden ihrer Insel.
    if (npc.spec.island) {
      const gy = terrainHeightWorld(npc.spec.island, root.position.x, root.position.z) + (npc.lift ?? 0.2);
      const targetY = Math.max(gy, npc.homeY - 1.2);
      root.position.y += (targetY - root.position.y) * Math.min(1, dt * 6);
    }
  }
}

export { HERO_SCALE };
