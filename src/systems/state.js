// Pure game-state logic: inventory, equipment, stats, quests, crafting, shops and ships.
// Everything here is DOM-free so it can be unit-tested under Node.
import { ITEMS, FRUITS, RARITY, ITEM_CATEGORIES, EQUIP_SLOTS } from '../data/items.js';
import {
  QUESTS, QUEST_BY_ID, RECIPES, RECIPE_BY_ID, STATIONS, SHIPS, SHIP_ORDER,
  SKILL_DEFS, skillLevel, nextSkillXp, playerXpForLevel, SHOPS, NPCS,
} from '../data/content.js';

export const SAVE_KEY = 'grand-ocean-save-v2';
export const GATHER_BASE = 1;

export const QUEST_HINTS = {
  q_ship: 'port_aurora', q_pirates: 'isla_perdida', q_ledger: 'traders_rest', q_ruins: 'drowned_cathedral',
  q_redbeard: 'goldhook_cay', q_kraken: 'obsidian_spire', q_heart: 'elysian_fields',
  s_fishing: 'port_aurora', s_smith: 'port_aurora', s_pearl: 'traders_rest', s_hunter: 'thornwood_reach',
  s_treasure: 'goldhook_cay', s_farmer: 'sunpetal_meadows', s_ghost: 'mistveil_isle',
};

export function newState() {
  return {
    version: 2,
    level: 1, xp: 0, gold: 60, gems: 2,
    hp: 100, hunger: 82, thirst: 78, stamina: 100,
    inv: { bandage: 1, fresh_water: 2, cooked_fish: 1, wood: 2, stone: 1 },
    equip: { weapon: 'rusty_cutlass', armor: 'castaway_rags', tool: null, trinket: null },
    skills: { combat: 0, survival: 0, sailing: 0, crafting: 0 },
    fruits: [],
    quests: {},
    flags: {},
    shipsUnlocked: { sloop: false, schooner: false, frigate: false, galleon: false },
    ship: null,
    defeatedBosses: {}, openedChests: {}, takenFruits: {}, dugSites: {}, visited: {},
    farm: {}, shopLimited: {}, campfires: [],
    altarDone: false, title: null,
    rep: { merchants: 0, navy: 0, pirates: 0 },
    playtime: 0, kills: 0, questsDone: 0, discovered: { port_aurora: true },
    lastDock: null,
    settings: { sound: true, shadows: true },
  };
}

export function itemDef(id) { return ITEMS[id] || null; }
export function countItem(state, id) { return state.inv[id] || 0; }

export function addItem(state, id, qty = 1) {
  if (!ITEMS[id] || qty <= 0) return 0;
  state.inv[id] = (state.inv[id] || 0) + qty;
  return qty;
}

export function removeItem(state, id, qty = 1) {
  if ((state.inv[id] || 0) < qty) return false;
  state.inv[id] -= qty;
  if (state.inv[id] <= 0) delete state.inv[id];
  return true;
}

export function canEquip(id) {
  const def = ITEMS[id];
  return !!def && ['weapon', 'armor', 'tool', 'trinket'].includes(def.type);
}

export function slotForItem(id) {
  const def = ITEMS[id]; if (!def) return null;
  return ['weapon', 'armor', 'tool', 'trinket'].includes(def.type) ? def.type : null;
}

export function equipItem(state, id) {
  const slot = slotForItem(id);
  if (!slot) return { ok: false, msg: 'That cannot be equipped.' };
  if (countItem(state, id) < 1) return { ok: false, msg: 'You do not own that.' };
  if (state.equip[slot] === id) return { ok: false, msg: 'Already equipped.' };
  state.equip[slot] = id;
  return { ok: true, slot, item: ITEMS[id] };
}

export function unequipSlot(state, slot) {
  if (!(slot in state.equip)) return;
  state.equip[slot] = null;
}

export function isEquipped(state, id) {
  return Object.values(state.equip).includes(id);
}

// ── Derived stats ─────────────────────────────────────────────────────────────
export function computeStats(state) {
  const w = ITEMS[state.equip.weapon], a = ITEMS[state.equip.armor], t = ITEMS[state.equip.tool], tr = ITEMS[state.equip.trinket];
  const fruits = new Set(state.fruits || []);
  const combatLvl = skillLevel(state.skills.combat || 0);
  const survLvl = skillLevel(state.skills.survival || 0);
  const sailLvl = skillLevel(state.skills.sailing || 0);
  const craftLvl = skillLevel(state.skills.crafting || 0);
  const maxHp = Math.round(100 + (tr?.hp || 0) + (fruits.has('iron') ? 35 : 0));
  const maxStamina = Math.round(100 + (fruits.has('tide') ? 25 : 0));
  const armor = (a?.armor || 0) + (fruits.has('iron') ? 5 : 0);
  const dmg = +(6 + (w?.dmg || 0) + (tr?.dmg || 0) + (fruits.has('flame') ? 9 : 0) + (combatLvl - 1) * 1.7).toFixed(1);
  const crit = Math.min(0.4, 0.05 + combatLvl * 0.012);
  return {
    maxHp, maxStamina, armor, dmg, crit,
    speedMul: fruits.has('gale') ? 1.2 : 1,
    sprintCost: fruits.has('gale') ? 0.5 : 1,
    burn: fruits.has('flame'),
    chain: fruits.has('thunder') ? 0.25 : 0,
    tideFruit: fruits.has('tide'),
    shipSpeed: 1 + (fruits.has('tide') ? 0.12 : 0) + (tr?.shipSpeed || 0),
    luck: (tr?.luck || 0) + (survLvl - 1) * 0.01,
    gather: t?.power || 0,
    toolType: t?.tool || null,
    weapon: w, armorItem: a, tool: t, trinket: tr,
    combatLvl, survLvl, sailLvl, craftLvl,
    gatherMul: 1 + (survLvl - 1) * 0.07,
    dmgReduction: Math.min(0.55, armor * 0.018),
  };
}

export function clampVitals(state) {
  const st = computeStats(state);
  state.hp = Math.max(0, Math.min(st.maxHp, state.hp));
  state.stamina = Math.max(0, Math.min(st.maxStamina, state.stamina));
  state.hunger = Math.max(0, Math.min(100, state.hunger));
  state.thirst = Math.max(0, Math.min(100, state.thirst));
  return st;
}

export function addPlayerXp(state, amount) {
  state.xp += Math.max(0, amount);
  let ups = 0;
  while (state.xp >= playerXpForLevel(state.level) && state.level < 60) {
    state.xp -= playerXpForLevel(state.level); state.level++; ups++;
  }
  return ups;
}

export function addSkillXp(state, skill, amount) {
  if (!(skill in state.skills)) state.skills[skill] = 0;
  const before = skillLevel(state.skills[skill]);
  state.skills[skill] += Math.max(0, amount);
  return skillLevel(state.skills[skill]) - before;
}

// ── Using items ───────────────────────────────────────────────────────────────
export function isDirectUsable(id) {
  const def = ITEMS[id];
  if (!def) return false;
  return ['food', 'drink', 'heal'].includes(def.type) || !!FRUITS[id];
}

// Use food / drink / medicine / devil fruit in place. Returns {ok, msg, action?, effects?}.
export function useItem(state, id) {
  const def = ITEMS[id];
  if (!def) return { ok: false, msg: 'Unknown item.' };
  if (countItem(state, id) < 1) return { ok: false, msg: 'None left in your pack.' };
  const fruit = FRUITS[id];
  if (fruit) {
    if (state.fruits.includes(fruit.power)) return { ok: false, msg: `${fruit.name} is already awakened within you.` };
    removeItem(state, id, 1);
    state.fruits.push(fruit.power);
    const st = clampVitals(state);
    state.hp = Math.min(st.maxHp, state.hp + 20);
    return { ok: true, action: 'fruit', fruit: fruit.power, msg: `Awakened the ${fruit.name}! ${fruit.desc}` };
  }
  if (['food', 'drink', 'heal'].includes(def.type)) {
    removeItem(state, id, 1);
    const st = clampVitals(state);
    const parts = [];
    if (def.hunger) { state.hunger = Math.max(0, Math.min(100, state.hunger + def.hunger)); parts.push(`+${def.hunger} food`); }
    if (def.thirst) { state.thirst = Math.max(0, Math.min(100, state.thirst + def.thirst)); parts.push(`+${def.thirst} water`); }
    if (def.stamina) { state.stamina = Math.max(0, Math.min(st.maxStamina, state.stamina + def.stamina)); parts.push(`+${def.stamina} stamina`); }
    if (def.hp) {
      state.hp = Math.max(1, Math.min(st.maxHp, state.hp + def.hp));
      parts.push(`${def.hp > 0 ? '+' : ''}${def.hp} health`);
    }
    return { ok: true, action: def.type, msg: `Used ${def.name}${parts.length ? ' — ' + parts.join(', ') : ''}.` };
  }
  return { ok: false, msg: `${def.name} cannot be used from the pack.` };
}

// ── Quests ────────────────────────────────────────────────────────────────────
export function initQuests(state) {
  if (!state.quests) state.quests = {};
  for (const q of QUESTS) {
    let qs = state.quests[q.id];
    if (!qs) state.quests[q.id] = { status: q.requires ? 'locked' : 'available', obj: q.objectives.map(() => 0) };
    else {
      if (!Array.isArray(qs.obj) || qs.obj.length !== q.objectives.length) qs.obj = q.objectives.map(() => 0);
    }
  }
  refreshQuests(state);
}

export function refreshQuests(state) {
  for (const q of QUESTS) {
    const qs = state.quests[q.id]; if (!qs) continue;
    if (qs.status === 'locked' && (!q.requires || state.quests[q.requires]?.status === 'done')) qs.status = 'available';
  }
}

export function activeQuests(state) {
  return QUESTS.filter(q => state.quests[q.id]?.status === 'active');
}
export function completedQuests(state) {
  return QUESTS.filter(q => state.quests[q.id]?.status === 'done');
}

export function availableQuestFor(state, npcId) {
  return QUESTS.find(q => q.giver === npcId && state.quests[q.id]?.status === 'available') || null;
}
export function activeQuestsFor(state, npcId) {
  return QUESTS.filter(q => state.quests[q.id]?.status === 'active' && (q.giver === npcId || q.turnin === npcId));
}
export function progressFor(state, q) {
  const qs = state.quests[q.id];
  const list = q.objectives.map((o, i) => {
    const raw = o.type === 'collect' ? countItem(state, o.target) : (qs.obj[i] || 0);
    return { ...o, cur: Math.min(raw, o.count), raw, done: raw >= o.count };
  });
  return { list, allDone: list.every(x => x.done) };
}

export function notifyQuest(state, type, target, amount = 1) {
  const crossed = [];
  for (const q of QUESTS) {
    const qs = state.quests[q.id];
    if (!qs || qs.status !== 'active') continue;
    q.objectives.forEach((o, i) => {
      if (o.type !== type) return;
      if (o.target !== target && o.target !== 'any') return;
      const before = qs.obj[i] || 0;
      if (before >= o.count) return;
      qs.obj[i] = Math.min(o.count, before + amount);
      if (qs.obj[i] >= o.count) crossed.push({ questId: q.id, questTitle: q.title, label: o.label });
    });
  }
  return crossed;
}

export function acceptQuest(state, id) {
  const q = QUEST_BY_ID[id], qs = state.quests[id];
  if (!q || !qs) return { ok: false, msg: 'No such quest.' };
  if (qs.status !== 'available') return { ok: false, msg: 'That quest is not available right now.' };
  qs.status = 'active';
  qs.obj = q.objectives.map(() => 0);
  if (q.grantOnAccept) for (const g of q.grantOnAccept) addItem(state, g.id, g.qty);
  const first = q.objectives[0];
  if (first && first.type === 'talk' && first.target === q.giver) qs.obj[0] = 1;
  return { ok: true, quest: q };
}

export function completeQuest(state, id) {
  const q = QUEST_BY_ID[id], qs = state.quests[id];
  if (!q || !qs) return { ok: false, msg: 'No such quest.' };
  if (qs.status !== 'active') return { ok: false, msg: 'That quest is not active.' };
  const prog = progressFor(state, q);
  if (!prog.allDone) return { ok: false, msg: 'Not every objective is complete yet.' };
  for (let i = 0; i < q.objectives.length; i++) {
    const o = q.objectives[i];
    if (o.type === 'collect' && o.consume) removeItem(state, o.target, o.count);
  }
  const r = q.rewards || {};
  const gained = { xp: 0, gold: 0, gems: 0, items: [], levels: 0, title: null, flags: [], ships: [] };
  if (r.xp) { gained.xp = r.xp; gained.levels = addPlayerXp(state, r.xp); }
  if (r.gold) { state.gold += r.gold; gained.gold = r.gold; }
  if (r.gems) { state.gems += r.gems; gained.gems = r.gems; }
  if (r.items) for (const it of r.items) { addItem(state, it.id, it.qty); gained.items.push(it); }
  if (r.title) { state.title = r.title; gained.title = r.title; }
  if (r.rep) for (const [k, v] of Object.entries(r.rep)) state.rep[k] = (state.rep[k] || 0) + v;
  if (r.unlockShip) {
    state.shipsUnlocked[r.unlockShip] = true; gained.ships.push(r.unlockShip);
    if (r.unlockShip !== 'sloop') state.flags['unlock_' + r.unlockShip] = true;
  }
  if (r.flag) {
    state.flags[r.flag] = true;
    const map = { unlock_schooner: 'schooner', unlock_frigate: 'frigate', unlock_galleon: 'galleon' };
    if (map[r.flag]) { state.shipsUnlocked[map[r.flag]] = true; gained.ships.push(map[r.flag]); }
  }
  qs.status = 'done'; state.questsDone++;
  refreshQuests(state);
  clampVitals(state);
  return { ok: true, quest: q, rewards: r, gained };
}

export function questHintIsland(id) { return QUEST_HINTS[id] || null; }

// Text shown on the quest tracker for the next incomplete objective.
export function nextObjective(state, q) {
  const prog = progressFor(state, q);
  return prog.list.find(o => !o.done) || null;
}

// ── Crafting ──────────────────────────────────────────────────────────────────
export function canCraft(state, recipeId) {
  const r = typeof recipeId === 'string' ? RECIPE_BY_ID[recipeId] : recipeId;
  if (!r) return { ok: false, reason: 'Unknown recipe.' };
  const lvl = skillLevel(state.skills.crafting || 0);
  if (lvl < r.reqCraft) return { ok: false, reason: `Crafting Lv ${r.reqCraft} required` };
  for (const ing of r.ingredients) if (countItem(state, ing.id) < ing.qty) return { ok: false, reason: `Need ${ing.qty - countItem(state, ing.id)} more ${ITEMS[ing.id]?.name || ing.id}` };
  return { ok: true };
}

export function craft(state, recipeId) {
  const r = RECIPE_BY_ID[recipeId]; const c = canCraft(state, r);
  if (!c.ok) return { ok: false, msg: c.reason };
  for (const ing of r.ingredients) removeItem(state, ing.id, ing.qty);
  addItem(state, r.result, r.qty);
  const before = skillLevel(state.skills.crafting || 0);
  addSkillXp(state, 'crafting', 8 + r.reqCraft * 6);
  const after = skillLevel(state.skills.crafting || 0);
  const crossed = notifyQuest(state, 'craft', r.result, r.qty);
  return { ok: true, recipe: r, item: ITEMS[r.result], qty: r.qty, skillUp: after > before, crossed };
}

// ── Shops ─────────────────────────────────────────────────────────────────────
export function shopRepMod(state) { return Math.min(0.12, Math.max(0, state.rep.merchants || 0) * 0.002); }
export function shopEntryPrice(state, entry) {
  if (entry.currency === 'gems') return { currency: 'gems', amount: entry.price };
  const amount = Math.max(1, Math.round(entry.price * (1 - shopRepMod(state))));
  return { currency: 'gold', amount };
}
export function shopSoldKey(shopId, entryId) { return `${shopId}:${entryId}`; }
export function isShopEntrySold(state, shopId, entry) {
  return !!(entry.limited && state.shopLimited[shopSoldKey(shopId, entry.id)]);
}
export function buyShopEntry(state, shopId, itemId) {
  const shop = SHOPS[shopId]; if (!shop) return { ok: false, msg: 'No such shop.' };
  const entry = shop.stock.find(e => e.id === itemId);
  if (!entry) return { ok: false, msg: 'Out of stock.' };
  if (isShopEntrySold(state, shopId, entry)) return { ok: false, msg: 'Already sold.' };
  const price = shopEntryPrice(state, entry);
  if (price.currency === 'gems') {
    if (state.gems < price.amount) return { ok: false, msg: `Need ${price.amount} gems.` };
    state.gems -= price.amount;
  } else {
    if (state.gold < price.amount) return { ok: false, msg: `Need ${price.amount} gold.` };
    state.gold -= price.amount;
  }
  addItem(state, itemId, 1);
  if (entry.limited) { state.shopLimited[shopSoldKey(shopId, entry.id)] = true; state.flags[entry.limited] = true; }
  state.rep.merchants = (state.rep.merchants || 0) + 1;
  return { ok: true, item: ITEMS[itemId], price };
}

export function sellPrice(state, shopId, itemId) {
  const shop = SHOPS[shopId]; const def = ITEMS[itemId];
  if (!shop || !def) return 0;
  if (def.noSell || !(def.value > 0)) return 0;
  return Math.max(1, Math.floor(def.value * shop.sellMod * (1 + Math.min(0.12, Math.max(0, state.rep.merchants || 0) * 0.003))));
}

export function sellItem(state, shopId, itemId) {
  if (countItem(state, itemId) < 1) return { ok: false, msg: 'You do not have that.' };
  const value = sellPrice(state, shopId, itemId);
  if (value <= 0) return { ok: false, msg: 'No merchant will buy that.' };
  removeItem(state, itemId, 1);
  if (countItem(state, itemId) < 1) {
    for (const slot of Object.keys(state.equip)) if (state.equip[slot] === itemId) state.equip[slot] = null;
  }
  state.gold += value;
  return { ok: true, amount: value, item: ITEMS[itemId] };
}

// ── Ships ─────────────────────────────────────────────────────────────────────
export function shipStats(state, shipId) {
  const def = SHIPS[shipId]; const st = computeStats(state);
  if (!def) return null;
  return {
    ...def,
    maxHp: Math.round(def.hp * (1 + (st.sailLvl - 1) * 0.06)),
    speed: +(def.speed * (1 + (st.sailLvl - 1) * 0.035) * st.shipSpeed).toFixed(1),
    dmg: +(def.dmg * (1 + (st.sailLvl - 1) * 0.05)).toFixed(1),
    reload: +(def.reload / (1 + (st.sailLvl - 1) * 0.03)).toFixed(2),
  };
}

export function shipUnlocked(state, shipId) { return !!state.shipsUnlocked[shipId]; }

export function canBuildShip(state, shipId) {
  const def = SHIPS[shipId]; if (!def) return { ok: false, reason: 'Unknown ship.' };
  if (!state.shipsUnlocked[shipId]) return { ok: false, reason: 'Commission not yet earned' };
  if (state.ship && state.ship.id === shipId) return { ok: false, reason: 'Already your flagship' };
  const cost = def.cost || 0;
  const issues = [];
  if (state.gold < cost) issues.push(`${cost - state.gold} more gold`);
  for (const b of def.build || []) {
    const have = countItem(state, b.id);
    if (have < b.qty) issues.push(`${b.qty - have} more ${ITEMS[b.id]?.name || b.id}`);
  }
  if (issues.length) return { ok: false, reason: 'Needs ' + issues.join(', ') };
  return { ok: true, cost, build: def.build || [] };
}

export function buildShip(state, shipId) {
  const chk = canBuildShip(state, shipId);
  if (!chk.ok) return { ok: false, msg: chk.reason };
  const def = SHIPS[shipId];
  if (def.cost) state.gold -= def.cost;
  for (const b of def.build || []) removeItem(state, b.id, b.qty);
  const st = shipStats(state, shipId);
  state.ship = { id: shipId, hp: st.maxHp, x: null, z: null, yaw: null };
  return { ok: true, def, stats: st };
}

// ── Serialization ─────────────────────────────────────────────────────────────
export function serializeState(state) { return JSON.stringify(state); }

export function deserializeState(raw) {
  try {
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!data || typeof data !== 'object') return null;
    const base = newState();
    const merged = { ...base, ...data };
    merged.inv = { ...(data.inv || {}) };
    merged.equip = { ...base.equip, ...(data.equip || {}) };
    merged.skills = { ...base.skills, ...(data.skills || {}) };
    merged.rep = { ...base.rep, ...(data.rep || {}) };
    merged.shipsUnlocked = { ...base.shipsUnlocked, ...(data.shipsUnlocked || {}) };
    merged.settings = { ...base.settings, ...(data.settings || {}) };
    merged.flags = data.flags || {};
    merged.fruits = Array.isArray(data.fruits) ? data.fruits.filter(f => !!FRUITS[Object.keys(FRUITS).find(k => FRUITS[k].power === f)]) : [];
    merged.farm = data.farm || {};
    merged.campfires = Array.isArray(data.campfires) ? data.campfires : [];
    merged.shopLimited = data.shopLimited || {};
    merged.visited = data.visited || { port_aurora: true };
    merged.discovered = data.discovered || { port_aurora: true };
    merged.defeatedBosses = data.defeatedBosses || {};
    merged.openedChests = data.openedChests || {};
    merged.takenFruits = data.takenFruits || {};
    merged.dugSites = data.dugSites || {};
    merged.quests = data.quests || {};
    for (const k of Object.keys(merged.inv)) if (!ITEMS[k] || merged.inv[k] <= 0) delete merged.inv[k];
    for (const s of Object.keys(merged.equip)) {
      const id = merged.equip[s];
      if (id && (!ITEMS[id] || (merged.inv[id] || 0) < 1)) merged.equip[s] = null;
    }
    merged.level = Math.max(1, merged.level | 0);
    merged.gold = Math.max(0, merged.gold || 0);
    merged.gems = Math.max(0, merged.gems || 0);
    initQuests(merged);
    clampVitals(merged);
    return merged;
  } catch { return null; }
}

export function itemCategoryLabel(id) {
  const d = ITEMS[id]; if (!d) return '';
  return ITEM_CATEGORIES[d.type] || 'Items';
}
export function rarityLabel(id) { return RARITY[ITEMS[id]?.rarity]?.label || 'Common'; }
export function rarityColor(id) { return RARITY[ITEMS[id]?.rarity]?.color || '#c8d2dc'; }

export { QUESTS, QUEST_BY_ID, RECIPES, RECIPE_BY_ID, STATIONS, SHIPS, SHIP_ORDER, SKILL_DEFS, SHOPS, NPCS, ITEMS, FRUITS, EQUIP_SLOTS, RARITY, skillLevel, nextSkillXp, playerXpForLevel };
