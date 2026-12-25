import {
  THREE, scene, camera, renderer, canvas, sun, SUN_OFFSET,
  buildings, stations, chests, enemies, npcs, colliders, clouds, blockedAt
} from './core.js';
import {
  islands, WATER_Y, surfaceAt, terrainHeightWorld, riverDistance,
  buildTerrainWorld, decorateWorld, water
} from './terrain.js';
import { buildMainTown } from './town.js';
import { buildVillages } from './villages.js';
import { buildingContains } from './structures.js';
import { createHero, createEnemy, addNpcToWorld, updateNpcs } from './characters.js';
import { npcSpecs } from './props.js';
import { state, SHOP_ITEMS, RECIPES, DRINKS, swordDamage, damageReduction } from './state.js';
import * as UI from './ui.js';

// ---------------------------------------------------------------- world build
buildTerrainWorld();
buildMainTown();
buildVillages();
decorateWorld();
for (const spec of npcSpecs) addNpcToWorld(spec);

const chestByWorld = chests;

function findClearSpot(island, lx, lz) {
  for (let r = 0; r < 9; r++) {
    for (let a = 0; a < 8; a++) {
      const ang = a * Math.PI / 4 + r * 0.35;
      const wx = island.x + lx + Math.cos(ang) * r * 1.5;
      const wz = island.z + lz + Math.sin(ang) * r * 1.5;
      if (terrainHeightWorld(island, wx, wz) < 0.9) continue;
      if (blockedAt(wx, wz, 1.0)) continue;
      if (riverDistance(island, wx - island.x, wz - island.z) < 3.2) continue;
      if (chestByWorld.some((c) => Math.hypot(c.position.x - wx, c.position.z - wz) < 5.2)) continue;
      return { x: wx, z: wz };
    }
  }
  return { x: island.x + lx, z: island.z + lz };
}

const enemySpawns = [
  { island: islands[0], name: 'Marine-Späher', hp: 3, damage: 10, spots: [[-18, -27], [11, -32], [23, -25], [-23, 27], [20, 28], [2, -39]] },
  { island: islands[1], name: 'Wüstenbandit', hp: 4, damage: 12, spots: [[-16, 12], [-18, -6], [21, -6], [-4, 21], [10, 18]] },
  { island: islands[2], name: 'Dschungelpirat', hp: 4, damage: 13, spots: [[-20, 10], [-18, -9], [15, -15], [11, 21], [25, 21], [-8, 25]] },
  { island: islands[3], name: 'Riffräuber', hp: 5, damage: 14, spots: [[-16, 12], [-17, -7], [18, -5], [1, 21], [17, 16]] }
];

let enemyIndex = 0;
for (const cfg of enemySpawns) {
  for (const [lx, lz] of cfg.spots) {
    const spot = findClearSpot(cfg.island, lx, lz);
    const enemy = createEnemy(spot.x, spot.z, cfg.island, enemyIndex);
    enemy.hp = enemy.maxHp = cfg.hp;
    enemy.damage = cfg.damage;
    enemy.name = cfg.name;
    enemy.value = enemyIndex;
    enemy.baseY = enemy.root.position.y;
    enemy.atkCd = 0.4 + (enemyIndex % 3) * 0.25;
    enemy.rotY = cfg.island.id === 'windrufer' && lz > 0 ? 0 : Math.PI;
    enemy.root.rotation.y = enemy.rotY;
    enemy.swing = 0;
    enemyIndex++;
  }
}

// ---------------------------------------------------------------------- hero
const hero = createHero();
scene.add(hero);

const homeIsland = islands[0];
const spawnPoint = { x: homeIsland.x, z: homeIsland.z + 33 };
const camDesired = new THREE.Vector3();
const camLook = new THREE.Vector3();

// Der Holzsteg am Hafen von Windrufer ist begehbar (führt bis ans Ende der Pier).
function inHarborDock(x, z) {
  const lx = x - homeIsland.x;
  const lz = z - homeIsland.z;
  return Math.abs(lx) <= 1.15 && lz >= 41.6 && lz <= 54.8;
}

function groundY(x, z) {
  let y = surfaceAt(x, z);
  const plazaR = 11.7;
  if (Math.hypot(x - homeIsland.x, z - homeIsland.z) < plazaR) {
    y = Math.max(y, homeIsland.plateau.y + 0.17);
  }
  if (inHarborDock(x, z)) return Math.max(y, 0.13);
  for (const b of buildings) {
    if (buildingContains(b, x, z)) return Math.max(y, b.fy);
  }
  return y;
}

const player = {
  x: spawnPoint.x, z: spawnPoint.z, y: groundY(spawnPoint.x, spawnPoint.z),
  rotY: 0, attackCd: 0, swing: 0, invuln: 0, walkPhase: 0, moveAmt: 0, wobble: 0
};
hero.position.set(player.x, player.y, player.z);

let insideBuilding = null;
let camYaw = 0;
let yawAutoTarget = null;
let zoomBase = 22;
let zoomFactor = 1;
let elapsed = 0;
let deadPending = false;
let interaction = null;
let compassTimer = 1;
let waterMsgCd = 0;
const keys = new Set();

// ------------------------------------------------------------------ UI wires
UI.initUI({
  onInteract: () => performInteract(),
  onAttack: () => tryAttack(),
  onBuy: (id) => buyItem(id),
  onCraft: (id) => craftItem(id),
  onDrink: (id) => drinkItem(id),
  onResume: () => handleResume(),
  onRestart: () => location.reload(),
  onModalChange: () => { UI.resetJoy(); keys.clear(); },
  onServiceClose: () => {}
});
UI.updateHud();

// ------------------------------------------------------------------- economy
function buyItem(id) {
  const item = SHOP_ITEMS.find((i) => i.id === id);
  if (!item || state.gold < item.price) return;
  if (item.once && state[item.once]) return;
  state.gold -= item.price;
  if (id === 'proviant') {
    state.hp = Math.min(state.maxHp, state.hp + 40);
    UI.showToast('🍖 Proviant verzehrt: +40 Lebenspunkte');
  } else if (id === 'erz') {
    state.iron += 1;
    UI.showToast('⛏️ +1 Eisenerz für die Schmiede');
  } else if (id === 'karte') {
    state.hasMap = true;
    UI.showToast('🗺️ Schatzkarte gekauft – die Anzeige führt dich zum nächsten Schatz');
  } else if (id === 'kompass') {
    state.hasCompass = true;
    UI.showToast('🧭 Kompass der Meere: Du reist 15 % schneller');
  } else if (id === 'frucht') {
    state.hasFruit = true;
    state.maxHp += 25;
    state.hp = Math.min(state.maxHp, state.hp + 25);
    hero.userData.equipment.setFruit(true);
    UI.showToast('🍈 Gummifrucht gegessen: +25 max. LP und +1 Schaden!', 3200);
  }
  UI.updateHud();
}

function craftItem(id) {
  const recipe = RECIPES.find((r) => r.id === id);
  if (!recipe || recipe.owned() || !recipe.requires()) return;
  if (state.iron < recipe.iron || state.gold < recipe.gold) return;
  state.iron -= recipe.iron;
  state.gold -= recipe.gold;
  recipe.apply();
  hero.userData.equipment.setArmor(state.armorTier);
  hero.userData.equipment.setBlade(state.bladeTier);
  UI.showToast(`🔨 ${recipe.name} geschmiedet!`, 2600);
  UI.updateHud();
}

function drinkItem(id) {
  const drink = DRINKS.find((d) => d.id === id);
  if (!drink || state.gold < drink.price) return;
  state.gold -= drink.price;
  state.hp = Math.min(state.maxHp, state.hp + drink.heal);
  state.tipsy = Math.min(100, state.tipsy + drink.tipsy);
  UI.showToast(`🍻 ${drink.name}! Prost, Käpt'n!`, 2400);
  UI.updateHud();
}

// -------------------------------------------------------------------- combat
function canEnemyWalk(x, z) {
  if (blockedAt(x, z, 0.42)) return false;
  return surfaceAt(x, z) > WATER_Y + 0.2;
}

function killEnemy(e) {
  e.dead = true;
  e.deadT = 0;
  e.aggro = false;
  e.bar.visible = false;
  const gold = 8 + (e.value % 7);
  state.gold += gold;
  state.bounty += 25;
  let msg = `⚔ ${e.name} besiegt! +${gold} 🪙 · +25 Kopfgeld`;
  if (Math.random() < 0.5) {
    state.iron += 1;
    msg += ' · +1 ⛏️ Erz';
  }
  UI.showToast(msg, 2600);
  UI.updateHud();
}

function performHit() {
  const dmg = swordDamage();
  const fx = -Math.sin(player.rotY);
  const fz = -Math.cos(player.rotY);
  let hit = false;
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = e.x - player.x;
    const dz = e.z - player.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 3.6) continue;
    const dot = dist < 0.001 ? 1 : (dx * fx + dz * fz) / dist;
    if (dot < -0.15 && dist > 1.7) continue;
    hit = true;
    e.hp -= dmg;
    e.hitFlash = 0.2;
    e.aggro = true;
    if (dist > 0.001) {
      const nx = e.x + dx / dist * 0.85;
      const nz = e.z + dz / dist * 0.85;
      if (canEnemyWalk(nx, e.z)) e.x = nx;
      if (canEnemyWalk(e.x, nz)) e.z = nz;
    }
    if (e.hp <= 0) killEnemy(e);
  }
  return hit;
}

function tryAttack() {
  if (UI.anyModalOpen() || player.attackCd > 0 || deadPending) return;
  player.attackCd = 0.5;
  player.swing = 0.34;
  // Freundliche Zielhilfe: drehe dich zum nächsten Gegner in Reichweite.
  let best = null, bestD = Infinity;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - player.x, e.z - player.z);
    if (d < 3.5 && d < bestD) { best = e; bestD = d; }
  }
  if (best) player.rotY = Math.atan2(-(best.x - player.x), -(best.z - player.z));
  performHit();
}

function takeDamage(raw) {
  if (player.invuln > 0 || deadPending) return;
  const dmg = Math.max(1, Math.round(raw * (1 - damageReduction())));
  state.hp = Math.max(0, state.hp - dmg);
  player.invuln = 0.5;
  UI.flashHurt();
  UI.updateHud();
  if (state.hp <= 0) {
    deadPending = true;
    UI.resetJoy();
    keys.clear();
    UI.openMenu(
      'Über Bord gespült',
      'Die Marine hat dich erwischt. Du wachst am Hafen von Windrufer wieder auf – 20 Dublonen sind weg, deine Beute bleibt.',
      'AM HAFEN AUFWACHEN'
    );
  }
}

function openChest(chest) {
  const data = chest.userData;
  if (data.open) return;
  data.open = true;
  data.lidTarget = -1.85;
  state.found = Math.min(4, state.found + 1);
  state.gold += 80;
  state.iron += 1;
  UI.showToast(`🗝️ ${data.name}: +80 Dublonen, +1 Eisenerz (${state.found}/4)`, 3200);
  UI.updateHud();
  if (state.found >= 4 && !state.won) {
    state.won = true;
    UI.updateHud();
    setTimeout(() => {
      if (deadPending) return;
      UI.openMenu(
        '🏴‍☠️ König der Piraten!',
        'Alle vier Schätze der Inseln sind geborgen. Die Meere feiern deinen Namen – erkunde weiter, handle, schmiede und genieße den Rum!',
        'WEITER ERKUNDEN'
      );
    }, 1000);
  }
}

function performInteract() {
  if (!interaction || UI.anyModalOpen() || deadPending) return;
  if (interaction.type === 'chest') {
    openChest(interaction.target);
  } else if (interaction.type === 'station') {
    UI.openService(interaction.target);
  }
}

function handleResume() {
  if (deadPending) {
    deadPending = false;
    state.hp = state.maxHp;
    state.gold = Math.max(0, state.gold - 20);
    state.tipsy = 0;
    player.x = spawnPoint.x;
    player.z = spawnPoint.z;
    player.y = groundY(player.x, player.z);
    player.invuln = 1.2;
    for (const e of enemies) { e.aggro = false; }
    UI.updateHud();
    UI.showToast('Du wachst am Hafen von Windrufer auf. Kopf hoch, Pirat!', 2800);
  }
  UI.closeMenu();
}

// -------------------------------------------------------------------- player
function canWalk(x, z) {
  if (blockedAt(x, z, 0.55)) return false;
  if (inHarborDock(x, z)) return true;
  return surfaceAt(x, z) > WATER_Y + 0.2;
}

function shortestAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function updatePlayer(dt) {
  player.attackCd = Math.max(0, player.attackCd - dt);
  player.swing = Math.max(0, player.swing - dt);
  player.invuln = Math.max(0, player.invuln - dt);
  waterMsgCd = Math.max(0, waterMsgCd - dt);

  if (state.tipsy > 0) state.tipsy = Math.max(0, state.tipsy - dt * 1.45);

  let ix = UI.joy.x;
  let iy = UI.joy.y;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) iy += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iy -= 1;
  const inputLen = Math.hypot(ix, iy);
  if (inputLen > 1) { ix /= inputLen; iy /= inputLen; }

  const wobble = state.tipsy / 100;
  let moveX = Math.cos(camYaw) * ix + Math.sin(camYaw) * iy;
  let moveZ = -Math.sin(camYaw) * ix + Math.cos(camYaw) * iy;
  if (wobble > 0.08) {
    // Betrunkene Schlangenlinien
    const sway = Math.sin(elapsed * 2.6) * wobble * 0.42;
    moveX += Math.cos(camYaw) * sway;
    moveZ += -Math.sin(camYaw) * sway;
  }
  const moveLen = Math.hypot(moveX, moveZ);
  const speed = 7.2 * (state.hasCompass ? 1.15 : 1) * (1 - wobble * 0.24);
  let moving = false;

  if (moveLen > 0.06) {
    const dirX = moveX / moveLen;
    const dirZ = moveZ / moveLen;
    const nx = player.x + dirX * speed * dt;
    const nz = player.z + dirZ * speed * dt;
    let blockedByWater = false;
    if (canWalk(nx, player.z)) player.x = nx;
    else if (surfaceAt(nx, player.z) <= WATER_Y + 0.2) blockedByWater = true;
    if (canWalk(player.x, nz)) player.z = nz;
    else if (surfaceAt(player.x, nz) <= WATER_Y + 0.2) blockedByWater = true;
    if (blockedByWater && waterMsgCd <= 0) {
      waterMsgCd = 3;
      UI.showToast('🌊 Das Wasser ist hier zu tief – folge der Küste oder dem Steg.', 2200);
    }
    const targetRot = Math.atan2(-dirX, -dirZ);
    player.rotY += shortestAngle(targetRot - player.rotY) * Math.min(1, dt * 13);
    player.walkPhase += dt * 9.2 * (moveLen > 0.3 ? 1 : 0.5);
    moving = true;
  }
  player.moveAmt += ((moving ? 1 : 0) - player.moveAmt) * Math.min(1, dt * 10);

  const targetY = groundY(player.x, player.z);
  player.y += (targetY - player.y) * Math.min(1, dt * 14);

  // Gebäude betreten/verlassen
  let nowInside = null;
  for (const b of buildings) {
    const inside = buildingContains(b, player.x, player.z);
    if (inside !== b.inside) {
      b.inside = inside;
      if (inside) {
        UI.showToast(`🚪 ${b.name}`, 1500);
        // Kamera auf die Türseite drehen, damit man nicht von hinten in den Raum schaut.
        yawAutoTarget = b.frontDir === 1 ? 0 : Math.PI;
      }
    }
    if (inside) nowInside = b;
  }
  if (!nowInside) yawAutoTarget = null;
  insideBuilding = nowInside;

  hero.position.set(player.x, player.y, player.z);
  hero.rotation.y = player.rotY;

  // Angriffsblinken
  hero.visible = player.invuln <= 0 || Math.floor(elapsed * 18) % 2 === 0;

  const ud = hero.userData;
  const stride = Math.sin(player.walkPhase) * player.moveAmt;
  ud.legs[0].rotation.x = stride * 0.6;
  ud.legs[1].rotation.x = -stride * 0.6;
  ud.arms[0].rotation.x = -stride * 0.45;

  if (player.swing > 0) {
    const p = 1 - player.swing / 0.34;
    const arc = Math.sin(p * Math.PI);
    ud.arms[1].rotation.x = -0.25 - arc * 2.5;
    ud.arms[1].rotation.z = arc * 0.4;
    ud.body.rotation.y = -arc * 0.35;
  } else {
    ud.arms[1].rotation.x = -0.3 + stride * 0.3;
    ud.arms[1].rotation.z += (0 - ud.arms[1].rotation.z) * Math.min(1, dt * 10);
    ud.body.rotation.y += (0 - ud.body.rotation.y) * Math.min(1, dt * 10);
  }
  ud.body.position.y = Math.abs(Math.sin(player.walkPhase)) * 0.07 * player.moveAmt;
}

// ------------------------------------------------------------------- enemies
function updateEnemies(dt) {
  for (const e of enemies) {
    if (e.dead) {
      e.deadT += dt;
      e.root.rotation.z = Math.min(1.45, e.deadT * 5.5);
      e.root.position.y = e.baseY - Math.max(0, e.deadT - 0.7) * 0.5;
      if (e.deadT > 1.7) e.root.visible = false;
      e.bar.visible = false;
      continue;
    }
    const dx = player.x - e.x;
    const dz = player.z - e.z;
    const dist = Math.hypot(dx, dz);
    e.atkCd = Math.max(0, e.atkCd - dt);
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    e.swing = Math.max(0, e.swing - dt);

    if (!insideBuilding && dist < 11.5 && Math.abs(player.y - e.baseY) < 6.5) e.aggro = true;
    if (insideBuilding || dist > 30) e.aggro = false;

    let moving = false;
    if (e.aggro) {
      e.rotY = Math.atan2(-dx, -dz);
      if (dist > 2.15) {
        const sp = 3.0 * dt;
        const nx = e.x + dx / dist * sp;
        const nz = e.z + dz / dist * sp;
        if (canEnemyWalk(nx, e.z)) e.x = nx;
        if (canEnemyWalk(e.x, nz)) e.z = nz;
        e.walkPhase += dt * 9.2;
        moving = true;
      } else if (e.atkCd <= 0) {
        e.atkCd = 1.25;
        e.swing = 0.32;
        takeDamage(e.damage);
      }
    } else {
      const hx = e.homeX - e.x;
      const hz = e.homeZ - e.z;
      const hd = Math.hypot(hx, hz);
      if (hd > 0.4) {
        const sp = 1.8 * dt;
        const nx = e.x + hx / hd * sp;
        const nz = e.z + hz / hd * sp;
        if (canEnemyWalk(nx, e.z)) e.x = nx;
        if (canEnemyWalk(e.x, nz)) e.z = nz;
        e.rotY = Math.atan2(-hx, -hz);
        e.walkPhase += dt * 7.4;
        moving = true;
      } else if (dist < 16) {
        e.rotY = Math.atan2(-dx, -dz);
      }
    }

    const oldY = e.baseY ?? e.root.position.y;
    const gy = surfaceAt(e.x, e.z);
    e.baseY = gy;
    e.root.position.set(e.x, e.root.position.y + (gy - oldY), e.z);
    if (e.root.position.y < gy - 3) e.root.position.y = gy;
    e.root.rotation.set(0, e.rotY, 0);

    const ud = e.root.userData;
    const stride = moving ? Math.sin(e.walkPhase) : 0;
    ud.legs[0].rotation.x = stride * 0.5;
    ud.legs[1].rotation.x = -stride * 0.5;
    ud.arms[0].rotation.x = -stride * 0.4;
    if (e.swing > 0) {
      const p = 1 - e.swing / 0.32;
      ud.arms[1].rotation.x = -0.25 - Math.sin(p * Math.PI) * 2.4;
    } else {
      ud.arms[1].rotation.x = -0.3 + stride * 0.3;
    }
    ud.body.position.y = Math.abs(Math.sin(e.walkPhase)) * 0.07 * (moving ? 1 : 0);
    e.root.scale.setScalar(e.scale * (1 + e.hitFlash * 1.1));

    const showBar = e.aggro || e.hp < e.maxHp;
    e.bar.visible = showBar;
    if (showBar) {
      e.bar.position.set(e.x, e.root.position.y + 4.75, e.z);
      e.bar.quaternion.copy(camera.quaternion);
      const ratio = Math.max(0.001, Math.min(1, e.hp / e.maxHp));
      e.barFill.scale.x = ratio;
      e.barFill.position.x = -(1 - ratio) * 0.87;
    }
  }
}

// --------------------------------------------------------------- interaction
function updateInteraction() {
  let best = null;
  if (insideBuilding) {
    for (const s of stations) {
      if (s.building !== insideBuilding) continue;
      const d = Math.hypot(s.x - player.x, s.z - player.z);
      if (d < s.radius) {
        best = { type: 'station', target: s, prompt: s.prompt, dist: d };
        break;
      }
    }
  }
  for (const chest of chests) {
    if (chest.userData.open) continue;
    const d = Math.hypot(chest.position.x - player.x, chest.position.z - player.z);
    if (d < 3.9 && (!best || d < best.dist)) {
      best = { type: 'chest', target: chest, prompt: `🗝️ ${chest.userData.name} öffnen`, dist: d };
    }
  }
  interaction = best;
  UI.setInteract(best ? best.prompt : null);
}

// -------------------------------------------------------------------- camera
function updateCamera(dt, snap = false) {
  if (yawAutoTarget != null) {
    const diff = shortestAngle(yawAutoTarget - camYaw);
    camYaw += diff * Math.min(1, dt * 2.8);
    if (Math.abs(diff) < 0.01) yawAutoTarget = null;
  }
  const targetFactor = insideBuilding ? 0.74 : 1;
  zoomFactor += (targetFactor - zoomFactor) * Math.min(1, dt * 4);
  const dist = zoomBase * zoomFactor;
  const height = dist * 0.74 + 1.2;
  camDesired.set(
    player.x + Math.sin(camYaw) * dist,
    player.y + height,
    player.z + Math.cos(camYaw) * dist
  );
  if (snap) camera.position.copy(camDesired);
  else camera.position.lerp(camDesired, Math.min(1, dt * 6));
  camLook.set(player.x, player.y + 2.4, player.z);
  camera.lookAt(camLook);
}

function updateSun() {
  sun.position.set(player.x + SUN_OFFSET.x, SUN_OFFSET.y, player.z + SUN_OFFSET.z);
  sun.target.position.set(player.x, player.y, player.z);
  sun.target.updateMatrixWorld();
}

// 2D-Schnitttest (Liang-Barsky): verdeckt ein Haus die Sicht von der Kamera auf den Spieler?
function segmentHitsBox(ax, az, bx, bz, minX, maxX, minZ, maxZ) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  const checks = [[-dx, ax - minX], [dx, maxX - ax], [-dz, az - minZ], [dz, maxZ - az]];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
      else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
  }
  return t0 <= t1;
}

// Häuser, in denen man steht oder die die Sicht verdecken, werden als Schnittmodell ausgeblendet.
function updateBuildingOcclusion() {
  const cx = camera.position.x;
  const cz = camera.position.z;
  for (const b of buildings) {
    let hide = b.inside;
    if (!hide) {
      const m = 0.45;
      hide = segmentHitsBox(
        cx, cz, player.x, player.z,
        b.wx - b.w / 2 - m, b.wx + b.w / 2 + m,
        b.wz - b.d / 2 - m, b.wz + b.d / 2 + m
      );
    }
    b.shell.visible = !hide;
  }
}

function updateCompassTarget() {
  if (!(state.hasMap || state.hasCompass)) return;
  let nearest = null;
  let bestD = Infinity;
  for (const c of chests) {
    if (c.userData.open) continue;
    const d = Math.hypot(c.position.x - player.x, c.position.z - player.z);
    if (d < bestD) { bestD = d; nearest = c; }
  }
  if (!nearest) {
    UI.updateCompass(0, 'Alle Schätze geborgen!');
    return;
  }
  const dx = nearest.position.x - player.x;
  const dz = nearest.position.z - player.z;
  const len = bestD || 1;
  const nx = dx / len, nz = dz / len;
  const upDot = (-Math.sin(camYaw)) * nx + (-Math.cos(camYaw)) * nz;
  const rightDot = Math.cos(camYaw) * nx + (-Math.sin(camYaw)) * nz;
  const angle = Math.atan2(-upDot, rightDot);
  const dir = upDot > 0.72 ? ' · geradeaus' : '';
  UI.updateCompass(angle, `${nearest.userData.name} · ${Math.round(bestD)} m${dir}`);
}

// ---------------------------------------------------------------------- input
window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();

  if (code === 'Escape') {
    if (UI.bagVisible()) { UI.hideBag(); return; }
    if (UI.serviceVisible()) { UI.closeService(); return; }
    if (UI.menuVisible()) {
      if (!deadPending) UI.closeMenu();
      return;
    }
    keys.clear();
    UI.resetJoy();
    UI.openMenu('Pause', 'Die Meere warten. Erkunde die Inseln, handle, schmiede und suche die vier Schätze.', 'WEITER SPIELEN');
    return;
  }
  if (code === 'KeyB' || code === 'Tab') {
    if (UI.serviceVisible() || UI.menuVisible()) return;
    if (UI.bagVisible()) UI.hideBag();
    else { keys.clear(); UI.resetJoy(); UI.openBag(); }
    return;
  }
  if (UI.anyModalOpen()) return;
  if (e.repeat) return;
  if (code === 'KeyE' || code === 'KeyF' || code === 'Enter') { performInteract(); return; }
  if (code === 'Space' || code === 'KeyJ') { tryAttack(); return; }
  if (code === 'KeyP') {
    keys.clear();
    UI.resetJoy();
    UI.openMenu('Pause', 'Die Meere warten. Erkunde die Inseln, handle, schmiede und suche die vier Schätze.', 'WEITER SPIELEN');
    return;
  }
  keys.add(code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); UI.resetJoy(); });

let dragging = false;
let dragX = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (UI.anyModalOpen()) return;
  dragging = true;
  yawAutoTarget = null;
  dragX = e.clientX;
  try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - dragX;
  dragX = e.clientX;
  camYaw -= dx * 0.0055;
});
const endDrag = () => { dragging = false; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoomBase = THREE.MathUtils.clamp(zoomBase + e.deltaY * 0.012, 13, 34);
}, { passive: false });

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ------------------------------------------------------------------------ loop
const clock = new THREE.Clock();

function updateWorldAmbience(dt) {
  water.position.y = WATER_Y + Math.sin(elapsed * 0.8) * 0.05;
  for (const c of clouds) {
    c.group.position.x += c.speed * dt;
    if (c.group.position.x > 720) c.group.position.x = -720;
  }
  for (const chest of chests) {
    const target = chest.userData.lidTarget;
    if (target == null) continue;
    const lid = chest.userData.lid;
    lid.rotation.x += (target - lid.rotation.x) * Math.min(1, dt * 7);
  }
}

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  const modal = UI.anyModalOpen();
  if (!modal) {
    updatePlayer(dt);
    updateEnemies(dt);
    updateNpcs(dt, elapsed);
    updateInteraction();
  } else {
    UI.setInteract(null);
  }

  updateWorldAmbience(dt);
  updateCamera(dt);
  updateBuildingOcclusion();
  updateSun();
  UI.updateOverlays();

  compassTimer += dt;
  if (compassTimer > 0.1) {
    compassTimer = 0;
    updateCompassTarget();
  }

  renderer.render(scene, camera);
}

updateCamera(0, true);
updateBuildingOcclusion();
updateSun();
updateInteraction();
frame();

// Kleine Diagnose-Schnittstelle (z. B. für Browser-Tests).
window.__grandTides = {
  player, state, islands, buildings, stations, chests, enemies, npcs, colliders,
  get insideBuilding() { return insideBuilding; },
  get camYaw() { return camYaw; },
  setCamYaw(v) { camYaw = v; },
  teleport(x, z) { player.x = x; player.z = z; player.y = groundY(x, z); updateCamera(0, true); updateBuildingOcclusion(); },
  teleportLocal(island, lx, lz) { this.teleport(island.x + lx, island.z + lz); }
};

setTimeout(() => {
  UI.showToast('🏴‍☠️ Willkommen in Windrufer-Hafen! Folge dem Weg durch das Tor in die Stadt.', 3600);
}, 500);
