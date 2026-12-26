import {
  THREE, scene, camera, renderer, canvas, sun, SUN_OFFSET,
  buildings, stations, chests, enemies, npcs, colliders, clouds, blockedAt
} from './core.js';
import {
  islands, WATER_Y, surfaceAt, terrainHeightWorld, riverDistance,
  buildTerrainWorld, decorateWorld, water, waveHeightAt, updateWorldFx,
  findIslandAt, nearestIsland
} from './terrain.js';
import { buildMainTown } from './town.js';
import { buildVillages } from './villages.js';
import { buildingContains } from './structures.js';
import { createHero, createEnemy, createBoss, addNpcToWorld, updateNpcs } from './characters.js';
import { npcSpecs } from './props.js';
import {
  state, SHOP_ITEMS, RECIPES, DRINKS, SELL_ITEMS, BORD_ITEMS, BUILDABLES, BUILD_LIMIT,
  TREASURE_GOAL, SHIP_RECIPE, SHIP_UPGRADES,
  WEAPONS, FIGHTING_STYLES, swordDamage, damageReduction, fmtDist, bountyRank,
  attackReach, attackCooldown, weaponName
} from './state.js';
import { buildForests, forestStats } from './forests.js';
import { initAnimals, updateAnimals, animals } from './animals.js';
import { initWeather, updateWeather, weatherState, getHourString, setWeather, setTime } from './weather.js';
import {
  initShip, revealShip, resetShipToBerth, ship, updateShipVisual, shipForward,
  SHIP_BERTH, SHIP_MAX_SPEED, SHIP_ACCEL, setShipTier
} from './ship.js';
import { harborOffsetOf } from './harbor.js';
import { buildPirateCity } from './piratecity.js';
import {
  buildSkyIsland, SKY_ISLAND, SKY, SKY_LIFT_STURM, SKY_LIFT_RETURN, skyPlatformHeight
} from './skyisland.js';
import {
  initCrew, bindCrewNpcs, updateCrew, findRecruitTarget, attemptRecruit,
  crewList, crewModifiers, hasCrew, CREW_SPECS, getCrewPositions
} from './crew.js';
import {
  initDevilFruits, updateDevilFruits, activateFruitSkill, collectFruit,
  getFruitHud, getFruitModifiers, setSeawater, currentFruit, cycleFruit, FRUITS, getFruitPickups
} from './devilfruits.js';
import { initNaval, updateNaval, patrols, firePlayerCannons, damagePatrol } from './naval.js';
import { BOSSES, bossSpecById, markBossDefeated, bossDefeated, questForIsland } from './quests.js';
import {
  buildStructure, updateConstruction, setConstructionContext, clearStructures,
  placedStructures
} from './construction.js';
import {
  startSurvival as startSurvivalRun, stopSurvival as stopSurvivalRun,
  updateSurvival, survivalInfo, registerSurvivalKill, nourish,
  cleanupSurvivalTick, setSurvivalNeeds, forceNextWave
} from './survival.js';
import * as UI from './ui.js';

let patrolAlertCd = 0;

// ---------------------------------------------------------------- world build
buildTerrainWorld();
buildMainTown();
buildVillages();
buildPirateCity();
buildSkyIsland();
decorateWorld();
buildForests();
initAnimals();
for (const spec of npcSpecs) addNpcToWorld(spec);
initCrew();
bindCrewNpcs();
initShip();
initWeather();
initNaval({
  onSunk: (p, source) => handlePatrolSunk(p, source),
  onPlayerHit: (dmg, p) => damageShip(dmg, p),
  onAlert: (p) => handlePatrolAlert(p)
});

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
  { island: islands[3], name: 'Riffräuber', hp: 5, damage: 14, spots: [[-16, 12], [-17, -7], [18, -5], [1, 21], [17, 16]] },
  { island: islands[4], name: 'Eisbandit', hp: 6, damage: 15, spots: [[-20, 14], [-18, -12], [20, -8], [0, 28], [18, 24], [-30, 4]] },
  { island: islands[5], name: 'Vulkanpirat', hp: 6, damage: 16, spots: [[-20, 14], [-18, -12], [20, -8], [0, 28], [18, 24], [-30, 4]] },
  { island: islands[6], name: 'Sturmpirat', hp: 7, damage: 17, spots: [[-20, 14], [-18, -12], [20, -8], [0, 28], [18, 24], [-30, 4]] },
  { island: islands[7], name: 'Rabenpirat', hp: 7, damage: 17, spots: [[-20, 20], [22, -18], [-18, -18], [20, 22], [0, 34], [-32, 0]] }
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

// Bosses of the nine islands (including the floating sky island).
for (const spec of BOSSES) {
  if (state.bosses?.[spec.id]) continue;
  const island = spec.islandId === 'himmelsinsel'
    ? SKY_ISLAND
    : islands.find((i) => i.id === spec.islandId);
  if (!island) continue;
  const bx = island.x + spec.lx;
  const bz = island.z + spec.lz;
  const boss = createBoss(bx, bz, island, enemyIndex, spec);
  enemyIndex++;
  boss.baseY = boss.root.position.y;
  boss.atkCd = 0.7 + (enemyIndex % 3) * 0.2;
  boss.rotY = Math.PI;
  boss.root.rotation.y = boss.rotY;
  boss.swing = 0;
  boss.homeX = bx;
  boss.homeZ = bz;
}

// ---------------------------------------------------------------------- hero
const hero = createHero(state.appearance, state.weapon);
scene.add(hero);
hero.userData.equipment.setFruit(Boolean(state.hasFruit || state.devilFruit));

const homeIsland = islands[0];
const spawnPoint = { x: homeIsland.x, z: homeIsland.z + 33 };
const HARBOR_OFF = harborOffsetOf(homeIsland);
const camDesired = new THREE.Vector3();
const camLook = new THREE.Vector3();

// Der Holzsteg am Hafen von Windrufer ist begehbar (führt bis ans Ende der Pier).
function inHarborDock(x, z) {
  const lx = x - homeIsland.x;
  const lz = z - homeIsland.z;
  return Math.abs(lx) <= 1.15 && lz >= HARBOR_OFF + 41.6 && lz <= HARBOR_OFF + 54.9;
}

function spawnOnDock() {
  return { x: homeIsland.x, z: homeIsland.z + HARBOR_OFF + 53.6 };
}

function groundY(x, z) {
  const sky = skyPlatformHeight(x, z);
  if (sky != null) {
    for (const b of buildings) {
      if (buildingContains(b, x, z)) return Math.max(sky, b.fy);
    }
    return sky;
  }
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

setConstructionContext({
  validator: (x, z) => canWalk(x, z) && !buildings.some((b) => buildingContains(b, x, z)),
  groundY: (x, z) => groundY(x, z)
});

const player = {
  x: spawnPoint.x, z: spawnPoint.z, y: groundY(spawnPoint.x, spawnPoint.z),
  rotY: 0, attackCd: 0, swing: 0, invuln: 0, walkPhase: 0, moveAmt: 0, wobble: 0
};
hero.position.set(player.x, player.y, player.z);
state.visited.windrufer = true;

let insideBuilding = null;
let camYaw = 0;
let yawAutoTarget = null;
let zoomBase = 22;
let zoomFactor = 1;
let landZoom = 22;
let elapsed = 0;
let lastEnv = null;
let envHudTimer = 0;
let shoreMsgCd = 0;
let lastCoastVisit = null;
let deadPending = false;
let interaction = null;
let compassTimer = 1;
let waterMsgCd = 0;
let shipwrecked = false;
const keys = new Set();

// ------------------------------------------------------------------ UI wires
UI.initUI({
  onInteract: () => performInteract(),
  onAttack: () => tryAttack(),
  onSkill: () => tryFruitSkill(),
  onBuy: (id) => buyItem(id),
  onSell: (id) => sellItem(id),
  onCraft: (id) => craftItem(id),
  onDrink: (id) => drinkItem(id),
  onBuild: (id) => buildItem(id),
  onBordBuy: (id) => buyBordItem(id),
  onSurvivalToggle: () => toggleSurvival(),
  onShip: (id) => buildShip(id),
  onUpgradeShip: (tier) => upgradeShip(tier),
  onCreatorPreview: (draft) => applyCreatorDraft(draft, false),
  onCreatorConfirm: (draft) => applyCreatorDraft(draft, true),
  onResume: () => handleResume(),
  onRestart: () => location.reload(),
  onModalChange: () => { UI.resetJoy(); keys.clear(); },
  onServiceClose: () => {}
});
UI.updateHud();
UI.updateCrewHud(crewList());
UI.updateSurvivalHud(survivalInfo());

initDevilFruits({
  skyIsland: SKY_ISLAND,
  getPlayer: () => ({
    x: player.x, y: player.y, z: player.z,
    rotY: ship.sailing ? ship.heading + Math.PI : player.rotY
  }),
  getEnemies: () => enemies.filter((e) => !e.dead
    && Math.abs((e.baseY ?? e.root.position.y) - player.y) < 14),
  damageEnemy: (e, dmg, knock) => damageEnemy(e, dmg, knock, 'fruit'),
  pullEnemy: (e, tx, tz, amount) => pullEnemy(e, tx, tz, amount),
  onCollect: (id) => grantFruit(id, false)
});
UI.openCreator();

// ----------------------------------------------------------- character creator
function applyCreatorDraft(draft, confirmed = false) {
  if (!draft) return;
  state.name = draft.name || "Käpt'n Sturm";
  state.appearance = {
    skin: draft.appearance?.skin ?? 0xc58a5d,
    tunic: draft.appearance?.tunic ?? 0x274f66,
    bandana: draft.appearance?.bandana ?? 0x9c3030,
    hair: draft.appearance?.hair ?? 0x2e2927
  };
  state.weapon = WEAPONS[draft.weapon] ? draft.weapon : 'saber';
  state.fightingStyle = FIGHTING_STYLES[draft.fightingStyle] ? draft.fightingStyle : 'swordsman';
  if (hero?.userData?.equipment) {
    hero.userData.equipment.setLook(state.appearance);
    hero.userData.equipment.setWeapon(state.weapon);
    hero.userData.equipment.setBlade(state.bladeTier);
    hero.userData.equipment.setFruit(Boolean(state.hasFruit || state.devilFruit));
  }
  UI.updateHud();
  if (confirmed) {
    UI.showToast(`⚓ ${state.name} sticht mit ${weaponName()} in See – bereit für die 60-km-Welt!`, 3400);
    updateQuestHud();
  }
}

// --------------------------------------------------------------- fruit helpers
function grantFruit(id, silent = false) {
  const res = collectFruit(id);
  if (!res) return null;
  const { fruit, previous } = res;
  state.hasFruit = state.hasFruit || false; // keep the old Kraftfrucht flag separate
  hero.userData.equipment.setFruit(true);
  if (!silent) {
    const swap = previous && previous !== id
      ? ` (ersetzt ${FRUITS[previous]?.name || previous})`
      : '';
    UI.showToast(`${fruit.icon} ${fruit.name} gegessen${swap}! ${fruit.flavor} · Q = ${fruit.skill.icon} ${fruit.skill.name}`, 4600);
  }
  UI.updateFruitHud(getFruitHud());
  UI.updateHud();
  return res;
}

function tryFruitSkill() {
  if (UI.anyModalOpen() || deadPending) return;
  const res = activateFruitSkill();
  if (res.msg) UI.showToast(res.msg, res.ok ? 2300 : 1800);
  UI.updateFruitHud(getFruitHud());
}

// ------------------------------------------------------------------- economy
function buyItem(id) {
  const item = SHOP_ITEMS.find((i) => i.id === id);
  if (!item || state.gold < item.price) return;
  if (item.once && state[item.once]) return;
  state.gold -= item.price;
  if (id === 'proviant') {
    const before = state.hp;
    state.hp = Math.min(state.maxHp, state.hp + (item.heal ?? 40));
    nourish(item.food ?? 0, item.drink ?? 0);
    const fed = state.survival?.active ? ' · Hunger & Durst gestillt' : '';
    const gained = Math.round(state.hp - before);
    UI.showToast(gained > 0
      ? `🍖 Proviant verzehrt: +${gained} LP${fed}`
      : `🍖 Proviant verzehrt: LP bereits voll${fed}`);
  } else if (id === 'elixier') {
    const before = state.hp;
    state.hp = Math.min(state.maxHp, state.hp + (item.heal ?? 70));
    nourish(0, item.drink ?? 0);
    const gained = Math.round(state.hp - before);
    UI.showToast(gained > 0
      ? `🧪 Elixier getrunken: +${gained} LP · Durst gelöscht`
      : '🧪 Elixier getrunken: LP bereits voll · Durst gelöscht');
  } else if (id === 'erz') {
    state.iron += 1;
    UI.showToast('⛏️ +1 Eisenerz für die Schmiede');
  } else if (id === 'holz') {
    state.wood += 1;
    UI.showToast('🪵 +1 Bauholz für die Werft');
  } else if (id === 'holzbundle') {
    state.wood += 5;
    UI.showToast('🪵 5× Bauholz geliefert – perfekt für dein Bau-Menü');
  } else if (id === 'erzbundle') {
    state.iron += 3;
    UI.showToast('⛏️ 3× Eisenerz geliefert – für Schmiede, Werft & Kanonentürme');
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
    UI.showToast('🍈 Kraftfrucht gegessen: +25 max. LP und +1 Schaden!', 3200);
  }
  UI.updateHud();
}

function sellItem(id) {
  const item = SELL_ITEMS.find((i) => i.id === id);
  if (!item) return;
  const have = state[item.resource] ?? 0;
  if (have < 1) return;
  state[item.resource] = have - 1;
  state.gold += item.price;
  UI.showToast(`🪙 1× ${item.label} verkauft: +${item.price} Dublonen`, 2200);
  UI.updateHud();
}

function buyBordItem(id) {
  const item = BORD_ITEMS.find((i) => i.id === id);
  if (!item || state.gold < item.price) return;
  state.gold -= item.price;
  if (item.heal) state.hp = Math.min(state.maxHp, state.hp + item.heal);
  if (item.tipsy) state.tipsy = Math.min(100, state.tipsy + item.tipsy);
  if (item.food || item.drink) nourish(item.food || 0, item.drink || 0);
  if (item.wood) state.wood += item.wood;
  if (item.iron) state.iron += item.iron;
  UI.showToast(`${item.icon} ${item.name} per Kurier geliefert!`, 2400);
  UI.updateHud();
}

function buildItem(id) {
  if (deadPending) return { ok: false, msg: 'Nicht jetzt – du bist kampfunfähig.' };
  const res = buildStructure(id, { x: player.x, z: player.z, rotY: player.rotY });
  if (!res.ok) {
    UI.showToast(res.msg, 2600);
    UI.updateHud();
    return res;
  }
  UI.showToast(`${res.spec.icon} ${res.spec.name} errichtet! ${res.spec.desc}`, 3400);
  UI.updateHud();
  return res;
}

function toggleSurvival() {
  if (deadPending || UI.creatorVisible()) return;
  const active = Boolean(state.survival?.active);
  if (active) {
    const info = survivalInfo();
    stopSurvivalRun();
    UI.closeMenu();
    UI.updateSurvivalHud(survivalInfo());
    UI.showToast(`🛑 Survival beendet – Welle ${info.wave} · ${info.score} Pkt. · Bestwert Welle ${Math.max(info.bestWave, info.wave)}`, 3600);
    UI.updateHud();
    return;
  }
  startSurvivalRun();
  UI.closeMenu();
  UI.updateSurvivalHud(survivalInfo());
  UI.showToast('🧟 Survival-Modus gestartet! Halte Hunger & Durst im Zaum, baue Lagerfeuer & Türme (V) und überlebe die Wellen.', 4400);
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
  nourish(drink.food || 0, drink.drink || 0);
  UI.showToast(`🍻 ${drink.name}! Prost, Käpt'n!`, 2400);
  UI.updateHud();
}

function buildShip() {
  const r = SHIP_RECIPE;
  if (state.hasShip) return;
  if (state.gold < r.gold || state.iron < r.iron || state.wood < r.wood) return;
  state.gold -= r.gold;
  state.iron -= r.iron;
  state.wood -= r.wood;
  state.hasShip = true;
  state.shipTier = 0;
  state.shipMaxHp = 100;
  state.shipHp = state.shipMaxHp;
  revealShip();
  setShipTier(0);
  UI.showToast(`⛵ Die ${state.shipName} ist vom Stapel gelaufen! Sie liegt am Hafensteg vertäut.`, 3600);
  UI.updateHud();
  updateCrewHudSafe();
}

function upgradeShip(tierStr) {
  const tier = Number(tierStr);
  const up = SHIP_UPGRADES.find((u) => u.tier === tier);
  if (!up || !state.hasShip) return;
  if (state.shipTier >= up.tier || state.shipTier !== up.tier - 1) return;
  if (state.gold < up.gold || state.iron < up.iron || state.wood < up.wood) return;
  state.gold -= up.gold;
  state.iron -= up.iron;
  state.wood -= up.wood;
  state.shipTier = up.tier;
  state.shipMaxHp = 100 + up.tier * 40;
  state.shipHp = state.shipMaxHp;
  setShipTier(up.tier);
  UI.showToast(`${up.icon} ${up.name} verbaut! ${up.desc}`, 3400);
  UI.updateHud();
  updateCrewHudSafe();
}

function updateCrewHudSafe() {
  UI.updateCrewHud(crewList());
  UI.updateFruitHud(getFruitHud());
}

function markVisited(island, announce = true) {
  if (!island || state.visited[island.id]) return;
  state.visited[island.id] = true;
  if (announce) UI.showToast(`🏝️ ${island.name} entdeckt – ${island.biomeLabel}`, 3000);
}

// -------------------------------------------------------------------- combat
function canEnemyWalk(x, z) {
  if (blockedAt(x, z, 0.42)) return false;
  if (skyPlatformHeight(x, z) != null) return true;
  return surfaceAt(x, z) > WATER_Y + 0.2;
}

function pullEnemy(e, tx, tz, amount) {
  if (!e || e.dead) return;
  const dx = tx - e.x, dz = tz - e.z;
  const len = Math.hypot(dx, dz) || 1;
  const step = Math.min(amount, len);
  if (step <= 0.01) return;
  const nx = e.x + dx / len * step;
  const nz = e.z + dz / len * step;
  if (canEnemyWalk(nx, e.z)) e.x = nx;
  if (canEnemyWalk(e.x, nz)) e.z = nz;
}

function damageEnemy(e, dmg, knock = 0, source = 'player') {
  if (!e || e.dead) return false;
  e.hp -= dmg;
  e.hitFlash = 0.22;
  e.aggro = true;
  if (knock > 0) {
    let dx = e.x - player.x;
    let dz = e.z - player.z;
    const len = Math.hypot(dx, dz) || 1;
    if (len < 0.01) { dx = -Math.sin(player.rotY); dz = -Math.cos(player.rotY); }
    const force = knock * (e.isBoss ? 0.3 : 1);
    const nx = e.x + dx / len * force;
    const nz = e.z + dz / len * force;
    if (canEnemyWalk(nx, e.z)) e.x = nx;
    if (canEnemyWalk(e.x, nz)) e.z = nz;
  }
  if (e.hp <= 0) killEnemy(e);
  return true;
}

function killEnemy(e) {
  e.dead = true;
  e.deadT = 0;
  e.aggro = false;
  e.bar.visible = false;
  if (e.aura) e.aura.visible = false;
  if (e.isBoss) {
    const spec = bossSpecById[e.bossId];
    const res = markBossDefeated(e.bossId);
    const gold = spec?.gold ?? 150;
    const iron = spec?.iron ?? 0;
    const wood = spec?.wood ?? 0;
    const bounty = spec?.bounty ?? 200;
    state.gold += gold;
    state.iron += iron;
    state.wood += wood;
    state.bounty += bounty;
    let msg = `☠️ ${e.name} besiegt! +${gold} 🪙 · +${bounty} Kopfgeld`;
    if (iron) msg += ` · +${iron} ⛏️`;
    if (wood) msg += ` · +${wood} 🪵`;
    if (res.first) msg += ` · Quest „${res.quest.title}" erfüllt (+${res.rewardGold} 🪙)`;
    if (spec?.dropFruit && FRUITS[spec.dropFruit]) {
      const dropped = grantFruit(spec.dropFruit, true);
      if (dropped) msg += ` · ${dropped.fruit.icon} ${dropped.fruit.name} erbeutet!`;
    }
    UI.showToast(msg, 5600);
    UI.updateHud();
    updateCrewHudSafe();
    updateQuestHud();
    return;
  }
  const gold = 8 + (e.value % 7);
  state.gold += gold;
  state.bounty += 25;
  if (e.survival) registerSurvivalKill(e);
  let msg = `⚔ ${e.name} besiegt! +${gold} 🪙 · +25 Kopfgeld`;
  if (Math.random() < 0.5) {
    state.iron += 1;
    msg += ' · +1 ⛏️ Erz';
  }
  UI.showToast(msg, 2600);
  UI.updateHud();
}

function performHit() {
  const fm = getFruitModifiers();
  const dmg = swordDamage() + fm.damageBonus;
  const reach = attackReach();
  const brawler = state.fightingStyle === 'brawler';
  const fx = -Math.sin(player.rotY);
  const fz = -Math.cos(player.rotY);
  let hit = false;
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = e.x - player.x;
    const dz = e.z - player.z;
    const dist = Math.hypot(dx, dz);
    const maxRange = brawler ? Math.max(2.9, reach - 0.4) : reach;
    if (dist > maxRange) continue;
    const dot = dist < 0.001 ? 1 : (dx * fx + dz * fz) / dist;
    if (!brawler && dot < -0.15 && dist > 1.7) continue;
    hit = true;
    damageEnemy(e, dmg, brawler ? 1.8 : 0.85, 'melee');
  }
  if (state.fightingStyle === 'marksman') {
    let extra = 0;
    for (const e of enemies) {
      if (e.dead) continue;
      const dx = e.x - player.x;
      const dz = e.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= reach + 0.3 || dist > 22) continue;
      const dot = dist < 0.001 ? 1 : (dx * fx + dz * fz) / dist;
      if (dot < 0.55) continue;
      damageEnemy(e, 2 + (state.bladeTier >= 1 ? 1 : 0), 0.15, 'marksman');
      extra++;
      if (extra >= 2) break;
    }
  }
  return hit;
}

function tryAttack() {
  if (UI.anyModalOpen() || player.attackCd > 0 || deadPending) return;
  if (ship.sailing) {
    player.attackCd = 0.35;
    const upgrades = SHIP_UPGRADES.find((u) => u.tier === state.shipTier);
    const cm = crewModifiers();
    const res = firePlayerCannons({ cannonBonus: cm.cannonBonus + (upgrades?.cannon || 0) });
    if (res.fired) UI.showToast('💥 Breitseite abgefeuert!', 900);
    else if (res.msg) UI.showToast(res.msg, 1300);
    return;
  }
  player.attackCd = attackCooldown();
  player.swing = 0.34;
  // Freundliche Zielhilfe: drehe dich zum nächsten Gegner in Reichweite.
  let best = null, bestD = Infinity;
  const assistRange = attackReach() + 0.6;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - player.x, e.z - player.z);
    if (d < assistRange && d < bestD) { best = e; bestD = d; }
  }
  if (best) player.rotY = Math.atan2(-(best.x - player.x), -(best.z - player.z));
  performHit();
}

function takeDamage(raw) {
  if (player.invuln > 0 || deadPending) return;
  const fm = getFruitModifiers();
  const dmg = Math.max(1, Math.round(raw * (1 - damageReduction()) * (fm.defenseMul ?? 1)));
  state.hp = Math.max(0, state.hp - dmg);
  player.invuln = 0.5;
  UI.flashHurt();
  UI.updateHud();
  if (state.hp <= 0) handlePlayerDeath();
}

function handlePlayerDeath() {
  if (deadPending) return;
  deadPending = true;
  UI.resetJoy();
  keys.clear();
  let survivalNote = '';
  if (state.survival?.active) {
    const info = survivalInfo();
    stopSurvivalRun();
    UI.updateSurvivalHud(survivalInfo());
    survivalNote = ` Im Survival-Modus erreichst du Welle ${info.wave} mit ${info.score} Punkten (Bestwert: Welle ${Math.max(info.bestWave, info.wave)}).`;
  }
  UI.openMenu(
    'Über Bord gespült',
    `Die Marine hat dich erwischt. Du wachst am Hafen von Windrufer wieder auf – 20 Dublonen sind weg, deine Beute bleibt.${survivalNote}`,
    'AM HAFEN AUFWACHEN',
    false,
    true
  );
}

function damagePlayerExposure(raw) {
  if (deadPending) return;
  const fm = getFruitModifiers();
  const dmg = Math.max(1, Math.round(raw * (fm.defenseMul ?? 1)));
  state.hp = Math.max(0, state.hp - dmg);
  UI.flashHurt();
  UI.updateHud();
  if (state.hp <= 0) handlePlayerDeath();
}

function openChest(chest) {
  const data = chest.userData;
  if (data.open) return;
  data.open = true;
  data.lidTarget = -1.85;
  state.found = Math.min(TREASURE_GOAL, state.found + 1);
  state.gold += 80;
  state.iron += 1;
  UI.showToast(`🗝️ ${data.name}: +80 Dublonen, +1 Eisenerz (${state.found}/${TREASURE_GOAL})`, 3200);
  UI.updateHud();
  if (state.found >= TREASURE_GOAL && !state.won) {
    state.won = true;
    UI.updateHud();
    setTimeout(() => {
      if (deadPending) return;
      UI.openMenu(
        '🏴‍☠️ König der Piraten!',
        'Alle neun Schätze der 60-km-Welt sind geborgen. Die Meere feiern deinen Namen – erkunde weiter, stelle die Bosse, handle, schmiede, segle und genieße den Rum!',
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
  } else if (interaction.type === 'board') {
    boardShip();
  } else if (interaction.type === 'land') {
    landAt(interaction.target);
  } else if (interaction.type === 'recruit') {
    const spec = interaction.target;
    const res = attemptRecruit(spec.id, { x: player.x, y: player.y, z: player.z });
    if (res.msg) UI.showToast(res.msg, 3200);
    UI.updateHud();
    updateCrewHudSafe();
    updateInteraction();
  } else if (interaction.type === 'skyLift') {
    useSkyLift(interaction.target);
  }
}

function boardShip() {
  if (!state.hasShip || ship.sailing) return;
  ship.sailing = true;
  ship.speed = 0;
  ship.turn = 0;
  landZoom = zoomBase;
  camYaw = ship.heading + Math.PI + 0.32;
  yawAutoTarget = null;
  zoomBase = 32;
  UI.setSailing(true);
  UI.showToast('⛵ Leinen los! W/S = Fahrt · A/D = Ruder · E = Anlegen', 3200);
  updateInteraction();
}

/** Finds a walkable beach point on the line between the ship and the island centre. */
function findLanding(island) {
  if (!island) return null;
  const dx = island.x - ship.x;
  const dz = island.z - ship.z;
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len, uz = dz / len;
  for (let t = 0; t <= len + island.r; t += 0.9) {
    const x = ship.x + ux * t;
    const z = ship.z + uz * t;
    const h = surfaceAt(x, z);
    if (h <= WATER_Y + 0.65) continue;
    const ix = x + ux * 2.4, iz = z + uz * 2.4;
    if (surfaceAt(ix, iz) > WATER_Y + 0.85 && !blockedAt(ix, iz, 0.9)) {
      return { x: ix, z: iz };
    }
  }
  return null;
}

function landAt(island) {
  if (!ship.sailing || !island) return;
  let spot = null;
  if (island.id === 'windrufer' && Math.hypot(ship.x - SHIP_BERTH.x, ship.z - SHIP_BERTH.z) < 110) {
    spot = spawnOnDock();
  }
  if (!spot) spot = findLanding(island);
  if (!spot) {
    UI.showToast('🌊 Hier ist keine sichere Anlegestelle – such eine flachere Küste.', 2600);
    return;
  }
  ship.sailing = false;
  ship.speed = 0;
  ship.turn = 0;
  UI.setSailing(false);
  zoomBase = landZoom;
  player.x = spot.x;
  player.z = spot.z;
  player.y = groundY(spot.x, spot.z);
  player.invuln = 1.1;
  player.rotY = Math.atan2(-(island.x - spot.x), -(island.z - spot.z));
  hero.position.set(player.x, player.y, player.z);
  hero.rotation.set(0, player.rotY, 0);
  markVisited(island, false);
  UI.updateHud();
  updateQuestHud();
  UI.showToast(`⚓ Angelegt auf ${island.name} – ${island.biomeLabel}`, 3400);
  updateInteraction();
}

function useSkyLift(to) {
  const sturm = SKY_LIFT_STURM.island;
  let x, z;
  if (to === 'toSky') {
    x = SKY.x;
    z = SKY.z + 15.2;
    markVisited(SKY_ISLAND, false);
    UI.showToast('☁️ Der Himmelsaufzug trägt dich nach Wolkenhort – über den Wolken der Sturminsel!', 3800);
  } else {
    x = sturm.x + SKY_LIFT_STURM.lx + 4.6;
    z = sturm.z + SKY_LIFT_STURM.lz + 3.2;
    markVisited(sturm, false);
    UI.showToast('⬇️ Der Aufzug bringt dich zurück auf die Sturminsel.', 2400);
  }
  ship.sailing = false;
  insideBuilding = null;
  player.x = x;
  player.z = z;
  player.y = groundY(x, z);
  player.invuln = 1.1;
  hero.position.set(player.x, player.y, player.z);
  hero.rotation.set(0, player.rotY, 0);
  updateCamera(0, true);
  updateBuildingOcclusion();
  UI.updateHud();
  updateQuestHud();
  updateInteraction();
}

function sailingSpeedAt(x, z, heading) {
  const fx = Math.sin(heading), fz = Math.cos(heading);
  return Math.max(
    surfaceAt(x, z),
    surfaceAt(x + fx * 11, z + fz * 11),
    surfaceAt(x - fx * 7, z - fz * 7),
    surfaceAt(x + fz * 4, z - fx * 4),
    surfaceAt(x - fz * 4, z + fx * 4)
  );
}

const WORLD_LIMIT = 29400;

function updateShipSailing(dt) {
  shoreMsgCd = Math.max(0, shoreMsgCd - dt);
  patrolAlertCd = Math.max(0, patrolAlertCd - dt);
  player.attackCd = Math.max(0, player.attackCd - dt);
  player.swing = Math.max(0, player.swing - dt);
  let throttle = 0, steer = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) throttle += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) throttle -= 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) steer -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) steer += 1;
  throttle = THREE.MathUtils.clamp(throttle - UI.joy.y, -1, 1);
  steer = THREE.MathUtils.clamp(steer + UI.joy.x, -1, 1);

  const upgrade = SHIP_UPGRADES.find((u) => u.tier === state.shipTier);
  const bonus = (state.hasCompass ? 1.15 : 1)
    * (upgrade?.speed || 1)
    * crewModifiers().shipSpeedMul;
  const maxSpeed = SHIP_MAX_SPEED * bonus;
  if (throttle > 0.05) ship.speed += SHIP_ACCEL * bonus * throttle * dt;
  else if (throttle < -0.05) ship.speed += SHIP_ACCEL * 0.7 * bonus * throttle * dt;
  else ship.speed += (0 - ship.speed) * Math.min(1, dt * 0.55);
  ship.speed -= ship.speed * 0.08 * dt;
  ship.speed = THREE.MathUtils.clamp(ship.speed, -maxSpeed * 0.42, maxSpeed);

  const speedRatio = Math.min(1, Math.abs(ship.speed) / 45);
  const directionSign = ship.speed < -3 ? -1 : 1;
  ship.heading += steer * (0.36 + speedRatio * 0.58) * directionSign * dt;
  ship.turn += (steer * speedRatio - ship.turn) * Math.min(1, dt * 3.5);

  if (Math.abs(ship.speed) > 0.05) {
    const fx = Math.sin(ship.heading), fz = Math.cos(ship.heading);
    const nx = ship.x + fx * ship.speed * dt;
    const nz = ship.z + fz * ship.speed * dt;
    const outOfBounds = Math.abs(nx) > WORLD_LIMIT || Math.abs(nz) > WORLD_LIMIT;
    const hitLand = sailingSpeedAt(nx, nz, ship.heading) > WATER_Y + 0.25;
    if (outOfBounds || hitLand) {
      ship.speed *= -0.22;
      if (shoreMsgCd <= 0) {
        shoreMsgCd = 2.4;
        UI.showToast('⚠️ Flaches Wasser – die MS Freiheit läuft auf Grund! Dreh bei oder leg an.', 2200);
      }
    } else {
      ship.x = nx;
      ship.z = nz;
    }
  }

  // Keep the player marker on the ship for compass, weather and enemy distance checks.
  player.x = ship.x;
  player.z = ship.z;

  // First visit toast when the shore comes into view (navigator extends the range).
  const near = nearestIsland(ship.x, ship.z);
  if (near.island && near.distance < crewModifiers().discoveryRadius && !state.visited[near.island.id]) {
    markVisited(near.island);
  }
}

function syncHeroToDeck() {
  const fx = Math.sin(ship.heading), fz = Math.cos(ship.heading);
  const deckY = ship.group.position.y + 2.56;
  hero.position.set(ship.x - fx * 0.8, deckY, ship.z - fz * 0.8);
  hero.rotation.set(ship.group.rotation.x * -0.45, ship.heading + Math.PI, ship.group.rotation.z * -0.45);
  hero.visible = true;
  const ud = hero.userData;
  ud.legs[0].rotation.x = 0;
  ud.legs[1].rotation.x = 0;
  ud.arms[0].rotation.x = Math.sin(elapsed * 1.4) * 0.12 - 0.1;
  ud.arms[1].rotation.x = -0.32 + Math.sin(elapsed * 1.1) * 0.06;
  ud.arms[1].rotation.z += (0 - ud.arms[1].rotation.z) * 0.15;
  ud.body.rotation.y += (0 - ud.body.rotation.y) * 0.2;
  ud.body.position.y = Math.sin(elapsed * 1.6) * 0.03;
}

function handleResume() {
  if (deadPending) {
    deadPending = false;
    state.hp = state.maxHp;
    state.gold = Math.max(0, state.gold - 20);
    state.tipsy = 0;
    if (shipwrecked) {
      shipwrecked = false;
      resetShipToBerth();
      state.shipHp = Math.max(35, Math.round(state.shipMaxHp * 0.5));
      ship.sailing = false;
      UI.setSailing(false);
    }
    player.x = spawnPoint.x;
    player.z = spawnPoint.z;
    player.y = groundY(player.x, player.z);
    player.invuln = 1.2;
    insideBuilding = null;
    hero.position.set(player.x, player.y, player.z);
    for (const e of enemies) { e.aggro = false; }
    updateCamera(0, true);
    UI.updateHud();
    updateQuestHud();
    UI.showToast('Du wachst am Hafen von Windrufer auf. Kopf hoch, Pirat!', 2800);
  }
  UI.closeMenu();
}

// -------------------------------------------------------------------- player
function canWalk(x, z) {
  if (blockedAt(x, z, 0.55)) return false;
  if (skyPlatformHeight(x, z) != null) return true;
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
  const fruitMods = getFruitModifiers();
  const speed = 7.2 * (state.hasCompass ? 1.15 : 1) * (1 - wobble * 0.24) * fruitMods.speedMul;
  if (fruitMods.scaleMul) {
    const targetScale = 0.82 * fruitMods.scaleMul;
    hero.scale.setScalar(hero.scale.x + (targetScale - hero.scale.x) * Math.min(1, dt * 6));
  }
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

  const here = findIslandAt(player.x, player.z);
  if (here && here !== lastCoastVisit) {
    lastCoastVisit = here;
    markVisited(here);
  }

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

function spawnSurvivalEnemy(x, z, wave, index) {
  const island = findIslandAt(x, z) || nearestIsland(x, z).island || homeIsland;
  const enemy = createEnemy(x, z, island, enemyIndex++);
  enemy.baseY = groundY(x, z);
  enemy.root.position.y = enemy.baseY;
  enemy.aggro = true;
  enemy.root.visible = true;
  void wave; void index;
  return enemy;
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
      if (e.aura) e.aura.visible = false;
      continue;
    }
    const dx = player.x - e.x;
    const dz = player.z - e.z;
    const dist = Math.hypot(dx, dz);
    e.atkCd = Math.max(0, e.atkCd - dt);
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    e.swing = Math.max(0, e.swing - dt);
    if (e.isBoss) {
      e.slamCd = Math.max(0, (e.slamCd ?? 4.5) - dt);
      e.slam = Math.max(0, (e.slam ?? 0) - dt);
    }

    const aggroRange = e.aggroRange ?? 11.5;
    const verticalReach = e.isBoss ? 14 : 6.5;
    if (!insideBuilding && !ship.sailing && dist < aggroRange && Math.abs(player.y - e.baseY) < verticalReach) e.aggro = true;
    if (insideBuilding || ship.sailing || dist > (e.isBoss ? 46 : 30)) e.aggro = false;

    let moving = false;
    if (e.aggro) {
      e.rotY = Math.atan2(-dx, -dz);
      const moveSpeed = e.moveSpeed ?? 3.0;
      const stopDist = e.isBoss ? Math.max(2.3, (e.attackRange ?? 4.0) * 0.68) : 2.15;
      // Boss area slam with visible golden aura telegraph.
      if (e.isBoss && e.slam <= 0 && e.slamCd <= 0 && dist < 9.5 && dist > 2.6) {
        e.slam = 0.9;
        e.slamCd = Math.max(5.2, (e.interval ?? 1.35) * 4.2);
      }
      if (e.slam > 0) {
        const prog = 1 - e.slam / 0.9;
        if (e.aura) {
          e.aura.visible = true;
          e.aura.scale.setScalar(1.2 + prog * 3.4);
          e.auraMat.opacity = 0.35 + prog * 0.5;
        }
        if (e.slam <= dt * 0.5 && !e.slamDone) {
          e.slamDone = true;
          if (!ship.sailing && Math.hypot(player.x - e.x, player.z - e.z) < 5.8) {
            takeDamage(Math.round(e.damage * 1.2));
          }
        }
      } else {
        e.slamDone = false;
      }
      const slowed = e.slam > 0 ? 0.35 : 1;
      if (dist > stopDist) {
        const sp = moveSpeed * slowed * dt;
        const nx = e.x + dx / dist * sp;
        const nz = e.z + dz / dist * sp;
        if (canEnemyWalk(nx, e.z)) e.x = nx;
        if (canEnemyWalk(e.x, nz)) e.z = nz;
        e.walkPhase += dt * (e.isBoss ? 8.2 : 9.2);
        moving = true;
      } else if (e.atkCd <= 0 && e.slam <= 0) {
        e.atkCd = e.interval ?? 1.25;
        e.swing = 0.32;
        takeDamage(e.damage);
      }
    } else {
      const hx = e.homeX - e.x;
      const hz = e.homeZ - e.z;
      const hd = Math.hypot(hx, hz);
      if (hd > 0.4) {
        const sp = (e.isBoss ? 2.4 : 1.8) * dt;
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

    if (e.isBoss) {
      if (e.aura) {
        if (!(e.slam > 0)) {
          e.aura.visible = e.aggro;
          const pulse = 1 + Math.sin(elapsed * 3 + e.phase) * 0.12;
          e.aura.scale.setScalar(pulse);
          e.auraMat.opacity = 0.45;
        }
      }
    }

    const oldY = e.baseY ?? e.root.position.y;
    const gy = groundY(e.x, e.z);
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
      e.bar.position.set(e.x, e.root.position.y + (e.isBoss ? e.scale * 5.9 : 4.75), e.z);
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
  if (ship.sailing) {
    const near = nearestIsland(ship.x, ship.z);
    if (near.island && near.distance < 36 && findLanding(near.island)) {
      best = {
        type: 'land', target: near.island,
        prompt: `⚓ Auf ${near.island.name} anlegen`, dist: near.distance
      };
    }
    interaction = best;
    UI.setInteract(best ? best.prompt : null);
    return;
  }

  const onSky = skyPlatformHeight(player.x, player.z) != null;
  const sturm = SKY_LIFT_STURM.island;
  const dLiftSturm = Math.hypot(
    player.x - (sturm.x + SKY_LIFT_STURM.lx),
    player.z - (sturm.z + SKY_LIFT_STURM.lz)
  );
  if (!onSky && dLiftSturm < 8.0) {
    best = {
      type: 'skyLift', target: 'toSky',
      prompt: '☁️ Himmelsaufzug nach Wolkenhort', dist: dLiftSturm
    };
  }
  if (onSky) {
    const dLiftSky = Math.hypot(player.x - SKY_LIFT_RETURN.x, player.z - SKY_LIFT_RETURN.z);
    if (dLiftSky < 6.5 && (!best || dLiftSky < best.dist)) {
      best = {
        type: 'skyLift', target: 'toSturm',
        prompt: '⬇️ Himmelsaufzug zur Sturminsel', dist: dLiftSky
      };
    }
  }

  if (insideBuilding) {
    for (const s of stations) {
      if (s.building !== insideBuilding) continue;
      const d = Math.hypot(s.x - player.x, s.z - player.z);
      if (d < s.radius && (!best || d < best.dist)) {
        best = { type: 'station', target: s, prompt: s.prompt, dist: d };
        break;
      }
    }
  }
  for (const chest of chests) {
    if (chest.userData.open) continue;
    const d = Math.hypot(chest.position.x - player.x, chest.position.z - player.z);
    const dy = Math.abs((chest.position.y + 0.8) - player.y);
    if (d < 3.9 && dy < 4 && (!best || d < best.dist)) {
      best = { type: 'chest', target: chest, prompt: `🗝️ ${chest.userData.name} öffnen`, dist: d };
    }
  }
  if (state.hasShip && !ship.sailing) {
    const d = Math.hypot(ship.x - player.x, ship.z - player.z);
    if (d < 25 && Math.abs(player.y - (ship.group?.position.y ?? 0)) < 10 && (!best || d < best.dist)) {
      best = { type: 'board', target: ship, prompt: `⛵ ${state.shipName} betreten`, dist: d };
    }
  }
  const recruit = findRecruitTarget(player);
  if (recruit && (!best || recruit.dist < best.dist)) best = recruit;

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
  if (ship.sailing) {
    zoomFactor += (1 - zoomFactor) * Math.min(1, dt * 4);
    const dist = zoomBase * zoomFactor;
    const height = dist * 0.78 + 5;
    camDesired.set(
      ship.x + Math.sin(camYaw) * dist,
      ship.group.position.y + height,
      ship.z + Math.cos(camYaw) * dist
    );
    if (snap) camera.position.copy(camDesired);
    else camera.position.lerp(camDesired, Math.min(1, dt * 4.5));
    const fx = Math.sin(ship.heading), fz = Math.cos(ship.heading);
    camLook.set(ship.x + fx * 11, ship.group.position.y + 3.6, ship.z + fz * 11);
    camera.lookAt(camLook);
    return;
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
  const travel = ship.sailing ? ` · ${nearest.userData.island?.name ?? ''}` : '';
  UI.updateCompass(angle, `${nearest.userData.name} · ${fmtDist(bestD)}${dir}${travel}`);
}

function updateQuestHud() {
  let island = null;
  if (ship.sailing) island = nearestIsland(ship.x, ship.z).island;
  else if (skyPlatformHeight(player.x, player.z) != null) island = SKY_ISLAND;
  else island = findIslandAt(player.x, player.z);
  const quest = island ? questForIsland(island.id) : null;
  if (!quest) {
    UI.setQuestInfo(null);
    return;
  }
  const done = bossDefeated(quest.bossId);
  UI.setQuestInfo({
    title: quest.title,
    text: done
      ? `✅ Erfüllt! ${quest.location} ist wieder frei – erkunde weiter oder segle zur nächsten Insel.`
      : `☠️ ${quest.desc}`,
    done
  });
}

// ---------------------------------------------------------------------- input
window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();

  if (code === 'Escape') {
    if (UI.creatorVisible()) return;
    if (UI.bagVisible()) { UI.hideBag(); return; }
    if (UI.buildVisible()) { UI.closeBuild(); return; }
    if (UI.serviceVisible()) { UI.closeService(); return; }
    if (UI.menuVisible()) {
      if (!deadPending) UI.closeMenu();
      return;
    }
    keys.clear();
    UI.resetJoy();
    UI.openMenu('Pause', 'Die Meere warten. Erkunde die neun Inseln, stelle die Bosse, segle mit der MS Freiheit, handle, schmiede und suche alle Schätze.', 'WEITER SPIELEN');
    return;
  }
  if (code === 'KeyB' || code === 'Tab') {
    if (UI.serviceVisible() || UI.menuVisible() || UI.buildVisible()) return;
    if (UI.bagVisible()) UI.hideBag();
    else { keys.clear(); UI.resetJoy(); UI.openBag(); }
    return;
  }
  if (code === 'KeyV') {
    if (UI.creatorVisible() || UI.bagVisible() || UI.serviceVisible() || UI.menuVisible()) return;
    keys.clear();
    UI.resetJoy();
    if (UI.buildVisible()) UI.closeBuild();
    else UI.openBuild('build');
    return;
  }
  if (UI.anyModalOpen()) return;
  if (e.repeat) return;
  if (code === 'KeyE' || code === 'KeyF' || code === 'Enter') { performInteract(); return; }
  if (code === 'Space' || code === 'KeyJ') { tryAttack(); return; }
  if (code === 'KeyQ') { tryFruitSkill(); return; }
  if (code === 'KeyC') {
    const next = cycleFruit();
    if (next) {
      UI.showToast(`${next.icon} ${next.name} aktiv · ${next.skill.icon} ${next.skill.name}`, 2200);
      UI.updateFruitHud(getFruitHud());
      UI.updateHud();
    }
    return;
  }
  if (code === 'KeyP') {
    keys.clear();
    UI.resetJoy();
    UI.openMenu('Pause', 'Die Meere warten. Erkunde die neun Inseln, stelle die Bosse, segle mit der MS Freiheit, handle, schmiede und suche alle Schätze.', 'WEITER SPIELEN');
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

// -------------------------------------------------------- ship & naval hooks
function handlePatrolSunk(patrol) {
  if (!patrol) return;
  state.gold += patrol.gold || 55;
  state.bounty += patrol.bounty || 70;
  state.iron += 1;
  UI.showToast(`💥 ${patrol.name} versenkt! +${patrol.gold || 55} 🪙 · +${patrol.bounty || 70} Kopfgeld · +1 ⛏️ Erz`, 3600);
  UI.updateHud();
}

function handlePatrolAlert(patrol) {
  if (patrolAlertCd > 0) return;
  patrolAlertCd = 7;
  UI.showToast(`⚠️ ${patrol?.name || 'Feindliches Schiff'} nimmt die Verfolgung auf! ⚔ / Leertaste feuert deine Breitseite.`, 3000);
}

function damageShip(raw) {
  if (!state.hasShip || deadPending || !ship.sailing) return;
  const reduction = Math.min(0.5, state.shipTier * 0.1);
  const dmg = Math.max(1, Math.round(raw * (1 - reduction)));
  state.shipHp = Math.max(0, state.shipHp - dmg);
  UI.flashHurt();
  UI.updateShipHud(state.shipHp, state.shipMaxHp);
  if (state.shipHp <= 0) sinkShip();
}

function sinkShip() {
  if (shipwrecked || deadPending) return;
  shipwrecked = true;
  deadPending = true;
  ship.sailing = false;
  ship.speed = 0;
  ship.turn = 0;
  landZoom = zoomBase;
  resetShipToBerth();
  if (ship.group) ship.group.visible = true;
  state.shipHp = Math.max(30, Math.round(state.shipMaxHp * 0.5));
  UI.setSailing(false);
  keys.clear();
  UI.resetJoy();
  UI.setInteract(null);
  UI.openMenu(
    '🌊 Schiffbruch!',
    `Die ${state.shipName} wurde versenkt. Sie treibt halb reparaturbedürftig wieder am Hafensteg von Windrufer – du wachst am Hafen auf. Die Bergung kostet 20 Dublonen.`,
    'AM HAFEN AUFWACHEN',
    false,
    true
  );
}

function repairShip(amount) {
  if (!state.hasShip || amount <= 0) return;
  if (state.shipHp < state.shipMaxHp) {
    state.shipHp = Math.min(state.shipMaxHp, state.shipHp + amount);
  }
}

// ------------------------------------------------------------------------ loop
const clock = new THREE.Clock();

function updateWorldAmbience(dt) {
  for (const chest of chests) {
    const target = chest.userData.lidTarget;
    if (target == null) continue;
    const lid = chest.userData.lid;
    lid.rotation.x += (target - lid.rotation.x) * Math.min(1, dt * 7);
  }
}

const iceIsland = islands.find((i) => i.kind === 'ice');

function focusIsSnowy(focus) {
  return Boolean(iceIsland) && Math.hypot(focus.x - iceIsland.x, focus.z - iceIsland.z) < iceIsland.r * 1.35;
}

let lastCrewKey = '';
let lastSeawaterWeak = false;
let healHudDirty = false;
let healHudTimer = 0;

const survivalCtx = {
  get player() { return player; },
  get sailing() { return ship.sailing; },
  toast: (msg, ms) => UI.showToast(msg, ms),
  canSpawnAt: (x, z) => canEnemyWalk(x, z)
    && !buildings.some((b) => buildingContains(b, x, z))
    && Math.abs(groundY(x, z) - player.y) < 9,
  spawnEnemy: (x, z, wave, index) => spawnSurvivalEnemy(x, z, wave, index),
  damagePlayer: (raw) => damagePlayerExposure(raw)
};

function syncSeawater() {
  const weak = Boolean(ship.sailing && state.devilFruit);
  setSeawater(weak);
  if (weak !== lastSeawaterWeak) {
    lastSeawaterWeak = weak;
    UI.updateFruitHud(getFruitHud());
  }
}

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  const modal = UI.anyModalOpen();
  if (!modal) {
    if (ship.sailing) {
      updateShipSailing(dt);
      updateNpcs(dt, elapsed);
      updateNaval(dt, elapsed, { sailing: true });
      updateInteraction();
    } else {
      updatePlayer(dt);
      updateEnemies(dt);
      updateNpcs(dt, elapsed);
      updateNaval(dt, elapsed, { sailing: false });
      updateInteraction();
    }
    if (state.hasShip && !ship.sailing && state.shipHp < state.shipMaxHp) {
      repairShip(dt * 3);
    }
    syncSeawater();
    const crewCtx = {
      player,
      insideBuilding,
      patrols,
      damageEnemy: (e, dmg, knock) => damageEnemy(e, dmg, knock, 'crew'),
      damagePatrol: (pShip, dmg, src) => damagePatrol(pShip, dmg, src),
      healPlayer: (amount) => {
        state.hp = Math.min(state.maxHp, state.hp + amount);
        UI.updateHud();
      },
      toast: (msg, ms) => UI.showToast(msg, ms),
      repairShip: (amount) => repairShip(amount),
      groundY: (x, z) => groundY(x, z),
      canFollowerWalk: (x, z) => canWalk(x, z),
      island: findIslandAt(player.x, player.z)
    };
    updateCrew(dt, elapsed, crewCtx);

    updateConstruction(dt, elapsed, {
      player,
      sailing: ship.sailing,
      enemies,
      healPlayer: (amount) => {
        if (state.hp >= state.maxHp) return;
        state.hp = Math.min(state.maxHp, state.hp + amount);
        healHudDirty = true;
      },
      damageEnemy: (e, dmg, knock, source) => damageEnemy(e, dmg, knock, source)
    });
    healHudTimer += dt;
    if (healHudDirty && healHudTimer > 0.18) {
      healHudTimer = 0;
      healHudDirty = false;
      UI.updateHud();
    }
    updateSurvival(dt, elapsed, survivalCtx);
    UI.updateSurvivalHud(survivalInfo());
  } else {
    UI.setInteract(null);
  }
  cleanupSurvivalTick();

  const focus = ship.sailing
    ? { x: ship.x, y: 1.5, z: ship.z }
    : { x: player.x, y: player.y, z: player.z };
  syncSeawater();
  updateDevilFruits(dt, elapsed, focus, ship.sailing || modal);

  const env = updateWeather(dt, elapsed, focus, focusIsSnowy(focus) || Boolean(weatherState.forcedSnow));
  lastEnv = env;
  updateWorldFx(dt, elapsed, env, focus);
  updateShipVisual(dt, elapsed, env);
  if (ship.sailing) syncHeroToDeck();
  updateAnimals(dt, elapsed, focus);
  updateWorldAmbience(dt);

  updateCamera(dt);
  updateBuildingOcclusion();
  updateSun();
  UI.updateOverlays();

  envHudTimer += dt;
  if (envHudTimer > 0.2) {
    envHudTimer = 0;
    UI.updateEnvironment(weatherState, getHourString());
    UI.updateFruitHud(getFruitHud());
    UI.updateShipHud(state.shipHp, state.shipMaxHp);
    const crewKey = (state.crew || []).join(',');
    if (crewKey !== lastCrewKey) {
      lastCrewKey = crewKey;
      UI.updateCrewHud(crewList());
    }
    updateQuestHud();
    UI.updateSurvivalHud(survivalInfo());
  }

  compassTimer += dt;
  if (compassTimer > 0.1) {
    compassTimer = 0;
    updateCompassTarget();
  }

  renderer.render(scene, camera);
}

updateWeather(0, 0, { x: player.x, y: player.y, z: player.z }, false);
updateShipVisual(0, 0, { waveAmp: 0.65 });
updateCamera(0, true);
updateBuildingOcclusion();
updateSun();
updateInteraction();
updateQuestHud();
UI.updateFruitHud(getFruitHud());
UI.updateShipHud(state.shipHp, state.shipMaxHp);
UI.updateEnvironment(weatherState, getHourString());
UI.updateSurvivalHud(survivalInfo());
frame();

// Kleine Diagnose-Schnittstelle (z. B. für Browser-Tests).
window.__grandTides = {
  player, state, islands, buildings, stations, chests, enemies, npcs, colliders,
  ship, weather: weatherState, patrols, SKY, SKY_ISLAND, SKY_LIFT_STURM, SKY_LIFT_RETURN,
  bossSpecs: BOSSES, crewList, weaponName, bountyRank,
  get crewPositions() { return getCrewPositions(); },
  get env() { return lastEnv; },
  get insideBuilding() { return insideBuilding; },
  get camYaw() { return camYaw; },
  get interaction() { return interaction; },
  get bosses() { return enemies.filter((e) => e.isBoss); },
  get fruitHud() { return getFruitHud(); },
  get fruitPickups() { return getFruitPickups(); },
  setCamYaw(v) { camYaw = v; },
  teleport(x, z) {
    ship.sailing = false;
    UI.setSailing(false);
    player.x = x; player.z = z; player.y = groundY(x, z);
    hero.position.set(player.x, player.y, player.z);
    updateCamera(0, true);
    updateBuildingOcclusion();
    updateInteraction();
    updateQuestHud();
  },
  teleportLocal(island, lx, lz) {
    const target = typeof island === 'string' ? islands.find((i) => i.id === island) : island;
    if (target) this.teleport(target.x + lx, target.z + lz);
  },
  teleportSky(lx = 0, lz = 15) { this.teleport(SKY.x + lx, SKY.z + lz); },
  buildShip() { state.gold += SHIP_RECIPE.gold; state.iron += SHIP_RECIPE.iron; state.wood += SHIP_RECIPE.wood; buildShip(); },
  upgradeShip(tier) { state.gold += 500; state.iron += 20; state.wood += 20; upgradeShip(tier); },
  boardShip() { boardShip(); },
  landAt(islandId) {
    const island = islandId === 'himmelsinsel' ? SKY_ISLAND : islands.find((i) => i.id === islandId);
    if (island) landAt(island);
  },
  useSkyLift(to) { useSkyLift(to); },
  grantFruit(id) { return grantFruit(id, false); },
  openCreator() { UI.openCreator(); },
  applyCreator(draft) { applyCreatorDraft(draft, true); UI.closeCreator(); },
  recruit(crewId) { state.gold += 100; const res = attemptRecruit(crewId, { x: player.x, y: player.y, z: player.z }); updateCrewHudSafe(); return res; },
  firePlayerCannons() { return firePlayerCannons({ cannonBonus: crewModifiers().cannonBonus }); },
  simulateCrew(seconds) {
    const ctx = {
      player, insideBuilding: false, patrols,
      damageEnemy: (e, dmg, knock) => damageEnemy(e, dmg, knock, 'crew'),
      damagePatrol: (pShip, dmg, src) => damagePatrol(pShip, dmg, src),
      healPlayer: (amount) => { state.hp = Math.min(state.maxHp, state.hp + amount); UI.updateHud(); },
      toast: () => {}, repairShip: (amount) => repairShip(amount),
      groundY: (x, z) => groundY(x, z), canFollowerWalk: (x, z) => canWalk(x, z),
      island: findIslandAt(player.x, player.z)
    };
    const steps = Math.max(1, Math.round(seconds * 30));
    for (let i = 0; i < steps; i++) updateCrew(1 / 30, elapsed + i / 30, ctx);
  },
  setWeather, setTime,
  getHourString,
  // Survival & Bau-Menü
  get placedStructures() { return placedStructures; },
  get buildOpen() { return UI.buildVisible(); },
  get survival() { return survivalInfo(); },
  openBuild() { UI.openBuild('build'); },
  openBord() { UI.openBuild('bord'); },
  closeBuild() { UI.closeBuild(); },
  build(id) {
    state.gold += 500;
    state.wood += 50;
    state.iron += 50;
    const res = buildItem(id);
    UI.renderBuild();
    return res;
  },
  clearBuilds() { clearStructures(); UI.updateHud(); },
  sellItem(id) { sellItem(id); },
  buyBordItem(id) { buyBordItem(id); },
  buy(id) { buyItem(id); },
  drink(id) { drinkItem(id); },
  toggleSurvival() { toggleSurvival(); },
  startSurvival() { if (!state.survival.active) toggleSurvival(); return survivalInfo(); },
  stopSurvival() { if (state.survival.active) toggleSurvival(); return survivalInfo(); },
  forceSurvivalWave() { forceNextWave(); return survivalInfo(); },
  setSurvivalNeeds(h, t) { const info = setSurvivalNeeds(h, t); UI.updateSurvivalHud(info); return info; },
  survivalClearEnemies() { cleanupSurvivalTick(); },
  survivalSpawnNow() {
    const s = state.survival;
    if (!s.active) return survivalInfo();
    s.nextWaveIn = 0;
    return updateSurvival(0.01, elapsed, survivalCtx);
  }
};
