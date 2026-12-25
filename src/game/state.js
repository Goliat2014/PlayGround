// Persistent player state, progression, inventory and economy rules.
import { ITEMS, RECIPES, SHIPS, START_REP, ENEMIES } from '../data.js';

export const SAVE_KEY = 'grand-ocean-save-v1';
export const SETTINGS_KEY = 'grand-ocean-settings-v1';
export const MAX_LEVEL = 30;

export function xpForLevel(level) {
  // XP needed to go from `level` to `level + 1`.
  return Math.round(120 * Math.pow(level, 1.32));
}

export function newState() {
  return {
    version: 1,
    name: 'Kapitän',
    createdAt: Date.now(),
    playtime: 0,
    day: 1,
    hour: 16.5,
    weather: 'clear',
    weatherTimer: 140,
    level: 1,
    xp: 0,
    hp: 120,
    stamina: 100,
    hunger: 82,
    thirst: 78,
    gold: 120,
    dubloons: 0,
    rubies: 0,
    inventory: { holz: 2, beere: 2, feldflasche: 1 },
    equipped: { weapon: 'saebel', armor: null, hat: 'kopftuch', accessory: null },
    bonuses: { damagePct: 0, maxHp: 0, speedPct: 0, stamina: 0, defense: 0 },
    consumedFruits: {},
    skills: { kampf: 0, holz: 0, bergbau: 0, angeln: 0, handwerk: 0, seefahrt: 0, farmen: 0 },
    skillXp: { kampf: 0, holz: 0, bergbau: 0, angeln: 0, handwerk: 0, seefahrt: 0, farmen: 0 },
    rep: { ...START_REP },
    quests: {},
    questOrder: [],
    completedQuests: [],
    discovered: ['ankerbucht'],
    visitCounts: { ankerbucht: 1 },
    unlockedRecipes: [],
    openedChests: [],
    killCounts: {},
    gatherCounts: {},
    defeatedBosses: [],
    ship: { owned: [], current: null, hp: 170, x: 0, z: 0, yaw: 0, mooredAt: 'ankerbucht', atSea: false },
    position: { x: 0, z: 0, yaw: Math.PI },
    respawnIsland: 'ankerbucht',
    title: null,
    trackedSecret: null,
    stats: { kills: 0, bosses: 0, gathered: 0, crafted: 0, sailed: 0, deaths: 0, quests: 0, fish: 0, chests: 0 },
    flags: {},
    activeDuel: null
  };
}

export function getSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...defaultSettings(), ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return defaultSettings();
}

export function defaultSettings() {
  return { quality: 'high', music: 0.45, sfx: 0.6, muted: false, sensitivity: 1, showFps: true, autoSave: true };
}

export function saveSettings(s) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1) return null;
    return migrate(data);
  } catch { return null; }
}

export function migrate(data) {
  const base = newState();
  const s = { ...base, ...data };
  s.stats = { ...base.stats, ...(data.stats || {}) };
  s.ship = { ...base.ship, ...(data.ship || {}) };
  s.bonuses = { ...base.bonuses, ...(data.bonuses || {}) };
  s.equipped = { ...base.equipped, ...(data.equipped || {}) };
  s.rep = { ...base.rep, ...(data.rep || {}) };
  s.skills = { ...base.skills, ...(data.skills || {}) };
  s.skillXp = { ...base.skillXp, ...(data.skillXp || {}) };
  s.inventory = data.inventory || base.inventory;
  s.position = { ...base.position, ...(data.position || {}) };
  s.visitCounts = data.visitCounts || { ankerbucht: 1 };
  s.flags = data.flags || {};
  s.quests = data.quests || {};
  s.questOrder = data.questOrder || [];
  s.completedQuests = data.completedQuests || [];
  s.discovered = data.discovered || ['ankerbucht'];
  s.unlockedRecipes = data.unlockedRecipes || [];
  s.openedChests = data.openedChests || [];
  s.killCounts = data.killCounts || {};
  s.gatherCounts = data.gatherCounts || {};
  s.defeatedBosses = data.defeatedBosses || [];
  s.consumedFruits = data.consumedFruits || {};
  return s;
}

export function saveState(state) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function deleteSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------
export function itemDef(id) { return ITEMS[id]; }
export function invCount(state, id) { return state.inventory[id] || 0; }

export function addItem(game, id, qty = 1, opts = {}) {
  if (!ITEMS[id] || qty <= 0) return 0;
  const max = opts.max ?? 999;
  const cur = state_inv(game, id);
  const next = Math.min(max, cur + qty);
  set_inv(game, id, next);
  return next - cur;
}
function state_inv(game, id) { return (game.state.inventory[id] || 0); }
function set_inv(game, id, v) {
  if (v <= 0) delete game.state.inventory[id]; else game.state.inventory[id] = v;
  game.markDirty?.();
}
// Wrapper object style used when no Game is available (tests)
export function invAdd(state, id, qty = 1) {
  if (!ITEMS[id] || qty <= 0) return 0;
  state.inventory[id] = (state.inventory[id] || 0) + qty;
  return qty;
}
export function invRemove(state, id, qty = 1) {
  const cur = state.inventory[id] || 0;
  if (cur < qty) return false;
  if (cur - qty <= 0) delete state.inventory[id]; else state.inventory[id] = cur - qty;
  return true;
}
export function hasItems(state, need) {
  return need.every(n => (state.inventory[n.id] || 0) >= n.qty);
}

export function inventoryList(state) {
  return Object.entries(state.inventory).filter(([, q]) => q > 0).map(([id, qty]) => ({ id, qty, def: ITEMS[id] })).filter(x => x.def);
}

export function sortedInventory(state) {
  const order = { weapon: 0, tool: 1, armor: 2, hat: 3, accessory: 4, fruit: 5, map: 6, drink: 7, food: 8, resource: 9, special: 10 };
  return inventoryList(state).sort((a, b) => (order[a.def.type] ?? 20) - (order[b.def.type] ?? 20) || a.def.name.localeCompare(b.def.name));
}

// ---------------------------------------------------------------------------
// Derived stats
// ---------------------------------------------------------------------------
export function computeStats(state) {
  const eq = state.equipped || {};
  let defense = state.bonuses.defense || 0;
  for (const slot of ['armor', 'hat', 'accessory']) {
    const def = eq[slot] && ITEMS[eq[slot]];
    if (def?.stats?.defense) defense += def.stats.defense;
    if (def?.stats?.maxHp) defense += 0;
  }
  let bonusMaxHp = state.bonuses.maxHp || 0;
  for (const slot of ['armor', 'hat', 'accessory']) {
    const def = eq[slot] && ITEMS[eq[slot]];
    if (def?.stats?.maxHp) bonusMaxHp += def.stats.maxHp;
  }
  const weapon = eq.weapon && ITEMS[eq.weapon] ? ITEMS[eq.weapon] : null;
  const wStats = weapon?.stats || { damage: 4 };
  const skill = state.skills?.kampf || 0;
  const maxHp = 120 + (state.level - 1) * 18 + bonusMaxHp;
  const maxStamina = 100 + (state.level - 1) * 2 + (state.bonuses.stamina || 0);
  const damageMult = (1 + (state.level - 1) * 0.045 + (state.bonuses.damagePct || 0) + skill * 0.02);
  const speedMult = 1 + (state.bonuses.speedPct || 0);
  return {
    maxHp, maxStamina, defense,
    defensePct: Math.min(0.72, defense / (defense + 55)),
    weaponId: eq.weapon || null,
    weaponName: weapon?.name || 'Fäuste',
    weaponDamage: wStats.damage || 4,
    ranged: !!wStats.ranged,
    range: wStats.range || 3.6,
    cooldown: wStats.cooldown || 0.55,
    damageMult,
    damage: Math.round((wStats.damage || 4) * damageMult * 10) / 10,
    speedMult,
    luck: (eq.accessory && ITEMS[eq.accessory]?.stats?.luck) || 0,
    toolPower: toolPower(state)
  };
}

export function toolPower(state) {
  // Best tool in the backpack determines harvesting power (data: toolPower 2 = double yield).
  let best = 1;
  for (const [id, qty] of Object.entries(state.inventory || {})) {
    if (qty <= 0) continue;
    const d = ITEMS[id];
    if (d?.type === 'tool' && d.stats?.toolPower) best = Math.max(best, d.stats.toolPower);
  }
  return best;
}

export function bestTool(state, toolKind) {
  // Returns item id of the owned tool of this kind with the highest toolPower.
  let best = null, power = 0;
  for (const [id, qty] of Object.entries(state.inventory || {})) {
    if (qty <= 0) continue;
    const d = ITEMS[id];
    if (d?.type === 'tool' && d.tool === toolKind && (d.stats?.toolPower || 0) > power) { best = id; power = d.stats.toolPower; }
  }
  return best;
}

export function xpProgress(state) {
  const need = xpForLevel(state.level);
  return { xp: state.xp, need, pct: Math.min(1, state.xp / need) };
}

// Adds XP and handles multi-level-ups. Returns number of levels gained.
export function addXp(state, amount) {
  if (amount <= 0) return 0;
  let gained = 0;
  state.xp += amount;
  while (state.level < MAX_LEVEL && state.xp >= xpForLevel(state.level)) {
    state.xp -= xpForLevel(state.level);
    state.level++;
    gained++;
  }
  if (state.level >= MAX_LEVEL) state.xp = Math.min(state.xp, xpForLevel(MAX_LEVEL));
  return gained;
}

export function addSkillXp(state, skill, amount = 1) {
  if (!(skill in state.skills)) return 0;
  state.skillXp[skill] = (state.skillXp[skill] || 0) + amount;
  let ups = 0;
  // skill levels cost 4, 8, 12 ... xp
  while (state.skillXp[skill] >= (state.skills[skill] + 1) * 6 && state.skills[skill] < 20) {
    state.skillXp[skill] -= (state.skills[skill] + 1) * 6;
    state.skills[skill]++;
    ups++;
  }
  return ups;
}

// ---------------------------------------------------------------------------
// Items: consumption, equipment, prices
// ---------------------------------------------------------------------------
export function canConsume(state, id) {
  const d = ITEMS[id];
  if (!d || (state.inventory[id] || 0) <= 0) return { ok: false, reason: 'Nicht im Inventar' };
  if (d.type === 'fruit' && state.consumedFruits[id]) return { ok: false, reason: 'Bereits gegessen' };
  if (d.effect || d.type === 'fruit') return { ok: true };
  if (id === 'schiffsflicken') return { ok: true };
  if (id === 'schatzkarte') return { ok: true };
  return { ok: false, reason: 'Nicht benutzbar' };
}

// Applies an item effect directly to state. Returns an object describing what changed.
export function applyItem(state, id) {
  const d = ITEMS[id];
  const c = canConsume(state, id);
  if (!c.ok) return { ok: false, reason: c.reason };
  const before = { hp: state.hp, stamina: state.stamina, hunger: state.hunger, thirst: state.thirst };
  const changes = {};
  if (d.effect) for (const [k, v] of Object.entries(d.effect)) {
    if (k.startsWith('permanent')) continue;
    if (k === 'hunger') state.hunger = Math.max(0, Math.min(100, state.hunger + v));
    if (k === 'thirst') state.thirst = Math.max(0, Math.min(100, state.thirst + v));
    if (k === 'hp') { /* clamp against maxHp later using computeStats */ state.hp = state.hp + v; }
    if (k === 'stamina') state.stamina = Math.max(0, Math.min(computeStats(state).maxStamina, state.stamina + v));
  }
  let permanent = null;
  if (d.type === 'fruit' && d.effect) {
    const b = state.bonuses;
    if (d.effect.permanentDamage) b.damagePct += d.effect.permanentDamage;
    if (d.effect.permanentSpeed) b.speedPct += d.effect.permanentSpeed;
    if (d.effect.permanentMaxHp) b.maxHp += d.effect.permanentMaxHp;
    if (d.effect.permanentStamina) b.stamina += d.effect.permanentStamina;
    if (d.effect.permanentDefense) b.defense += d.effect.permanentDefense;
    state.consumedFruits[id] = true;
    permanent = d.effect;
  }
  if (d.type === 'food' || d.type === 'drink' || d.type === 'fruit') invRemove(state, id, 1);
  for (const k of ['hp', 'stamina', 'hunger', 'thirst']) {
    const delta = Math.round(state[k] - before[k]);
    if (delta !== 0) changes[k] = delta;
  }
  return { ok: true, changes, permanent, type: d.type };
}

export function equipItem(state, id) {
  const d = ITEMS[id];
  if (!d || (state.inventory[id] || 0) <= 0) return { ok: false, reason: 'Nicht im Inventar' };
  const slot = d.type === 'weapon' ? 'weapon' : ['armor', 'hat', 'accessory'].includes(d.type) ? d.type : null;
  if (!slot) return { ok: false, reason: 'Nicht ausrüstbar' };
  // One copy moves from inventory into the equipment slot; the old item returns to the inventory.
  const prev = state.equipped[slot];
  invRemove(state, id, 1);
  if (prev) invAdd(state, prev, 1);
  state.equipped[slot] = id;
  return { ok: true, slot, prev };
}

export function unequipItem(state, slot) {
  const prev = state.equipped[slot];
  if (!prev) return { ok: false };
  invAdd(state, prev, 1);
  state.equipped[slot] = null;
  return { ok: true, prev };
}

// Shop helpers
export function shopStock(stockKey) {
  // Accepts SHOP_STOCK key or an explicit array.
  if (Array.isArray(stockKey)) return stockKey.filter(id => ITEMS[id]);
  return (SHOP_LIST[stockKey] || []).filter(id => ITEMS[id]);
}

// Filled lazily to avoid circular imports with data.js helpers
import { SHOP_STOCK } from '../data.js';
const SHOP_LIST = SHOP_STOCK;

export function buyPrice(state, id, currency = 'gold') {
  const item = ITEMS[id];
  if (!item) return 0;
  if (currency === 'dubloons') {
    let p = item.price > 0 ? Math.max(1, Math.ceil(item.price * 0.55)) : 15;
    if ((state.rep.piraten || 0) >= 30) p = Math.ceil(p * 0.9);
    return p;
  }
  let p = item.price || 0;
  if (p <= 0) p = 150;
  if ((state.rep.handel || 0) >= 30) p = Math.ceil(p * 0.92);
  else if ((state.rep.marine || 0) >= 30) p = Math.ceil(p * 0.95);
  return p;
}

export function sellPrice(state, id) {
  const item = ITEMS[id];
  if (!item) return 0;
  const base = item.price > 0 ? item.price : 120;
  const rep = Math.min(60, state.rep.handel || 0);
  return Math.max(1, Math.floor(base * (0.42 + rep * 0.0018)));
}

export function currencyOf(shop) {
  return shop.currency || 'gold';
}

// Ship helpers
export function shipDef(state) {
  const id = state.ship.current;
  return id && SHIPS[id] ? { id, ...SHIPS[id] } : null;
}

export function shipMaxHp(shipId) {
  return SHIPS[shipId]?.hp || 170;
}

export function canBuyShip(state, shipId) {
  const def = SHIPS[shipId];
  if (!def) return { ok: false, reason: 'Unbekanntes Schiff' };
  if (state.ship.owned.includes(shipId) && state.ship.current === shipId) return { ok: false, reason: 'Bereits dein Flaggschiff' };
  if (state.level < def.level) return { ok: false, reason: `Benötigt Stufe ${def.level}`, level: true };
  if (state.gold < (def.cost.gold || 0)) return { ok: false, reason: `${def.cost.gold} Gold nötig`, gold: true };
  if (state.dubloons < (def.cost.dubloons || 0)) return { ok: false, reason: `${def.cost.dubloons} Dublonen nötig` };
  for (const [k, v] of Object.entries(def.cost)) {
    if (k === 'gold' || k === 'dubloons') continue;
    if ((state.inventory[k] || 0) < v) return { ok: false, reason: `${v}× ${ITEMS[k]?.name || k} nötig` };
  }
  return { ok: true };
}

export function buyShip(state, shipId) {
  const c = canBuyShip(state, shipId);
  if (!c.ok) return c;
  const def = SHIPS[shipId];
  state.gold -= def.cost.gold || 0;
  state.dubloons -= def.cost.dubloons || 0;
  for (const [k, v] of Object.entries(def.cost)) {
    if (k === 'gold' || k === 'dubloons') continue;
    invRemove(state, k, v);
  }
  if (!state.ship.owned.includes(shipId)) state.ship.owned.push(shipId);
  state.ship.current = shipId;
  state.ship.hp = def.hp;
  return { ok: true, def };
}

export function rewardItemsText(rewards) {
  const parts = [];
  if (rewards.xp) parts.push(`+${rewards.xp} EP`);
  if (rewards.gold) parts.push(`+${rewards.gold} Gold`);
  if (rewards.dubloons) parts.push(`+${rewards.dubloons} Dublonen`);
  if (rewards.rubies) parts.push(`+${rewards.rubies} Rubine`);
  for (const it of rewards.items || []) parts.push(`${it.qty}× ${ITEMS[it.id]?.name || it.id}`);
  return parts;
}

export { ITEMS, RECIPES, SHIPS, ENEMIES };
