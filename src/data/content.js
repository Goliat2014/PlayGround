import { ITEMS, FRUITS } from './items.js';

// ── Crafting ────────────────────────────────────────────────────────────────
export const STATIONS = {
  hand: { name: 'Field Crafting', icon: 'hammer', hint: 'Anything you can make by hand' },
  campfire: { name: 'Campfire', icon: 'campfire', hint: 'Cook food and boil water' },
  workbench: { name: 'Workbench', icon: 'workbench', hint: 'Tools, clothing and ship supplies' },
  smithy: { name: 'Smithy', icon: 'anvil', hint: 'Weapons, armour and metalwork' },
  furnace: { name: 'Furnace', icon: 'furnace', hint: 'Smelt ore into ingots' },
  shipwright: { name: 'Shipwright\'s Yard', icon: 'ship', hint: 'Ship-grade materials' },
};

const rec = (id, name, result, qty, station, ingredients, reqCraft, desc) => ({ id, name, result, qty, station, ingredients: Object.entries(ingredients).map(([id, qty]) => ({ id, qty })), reqCraft, desc });

export const RECIPES = [
  rec('campfire_kit', 'Campfire Kit', 'campfire_kit', 1, 'hand', { wood: 4, stone: 3 }, 1, 'A portable fire for cooking and warmth. Use it from your pack.'),
  rec('bandage', 'Healing Poultice', 'bandage', 1, 'hand', { herb: 1, cloth: 1 }, 1, 'Restores 38 health when used.'),
  rec('fishing_rod', 'Fishing Rod', 'fishing_rod', 1, 'hand', { wood: 3, cloth: 2 }, 1, 'Required to fish at fishing spots along any coast.'),
  rec('cooked_fish', 'Grilled Fish', 'cooked_fish', 1, 'campfire', { raw_fish: 1 }, 1, 'Turns a raw catch into a filling meal.'),
  rec('cooked_meat', 'Roast Haunch', 'cooked_meat', 1, 'campfire', { raw_meat: 1 }, 1, 'Roast hunted game over the flames.'),
  rec('flint_axe', 'Flint Hatchet', 'flint_axe', 1, 'workbench', { wood: 3, stone: 2 }, 1, 'Chop trees for more timber.'),
  rec('hoe', 'Farmer\'s Hoe', 'hoe', 1, 'workbench', { wood: 3, stone: 2 }, 1, 'Till farm plots before planting seeds.'),
  rec('sailor_tunic', 'Sailor\'s Tunic', 'sailor_tunic', 1, 'workbench', { cloth: 4, leather: 2 }, 1, 'Simple cloth armour with leather patches.'),
  rec('ship_plank', 'Ship-Grade Planks', 'ship_plank', 2, 'workbench', { wood: 4, iron_ingot: 1 }, 2, 'Tarred planks for shipwrights.'),
  rec('repair_kit', 'Ship Repair Kit', 'repair_kit', 1, 'workbench', { wood: 6, cloth: 3, iron_ingot: 1 }, 2, 'Patches 35% of your ship\'s hull from the inventory.'),
  rec('corsair_coat', 'Corsair\'s Coat', 'corsair_coat', 1, 'workbench', { cloth: 6, leather: 4 }, 3, 'Waxed longcoat with leather pauldrons.'),
  rec('lucky_charm', 'Lucky Charm', 'lucky_charm', 1, 'workbench', { pearl: 2, cloth: 2 }, 3, 'A trinket that improves loot and adds 10 health.'),
  rec('iron_ingot', 'Iron Ingot', 'iron_ingot', 1, 'furnace', { iron_ore: 2, coal: 1 }, 1, 'Smelt red ore into usable iron.'),
  rec('coal', 'Charcoal', 'coal', 1, 'furnace', { wood: 3 }, 1, 'Burn timber down into smoky fuel.'),
  rec('sailor_cutlass', 'Sailor\'s Cutlass', 'sailor_cutlass', 1, 'smithy', { iron_ingot: 3, wood: 2 }, 1, 'A reliable +14 damage blade.'),
  rec('iron_pickaxe', 'Iron Pickaxe', 'iron_pickaxe', 1, 'smithy', { iron_ingot: 4, wood: 2 }, 2, 'Mine ore veins far more efficiently.'),
  rec('iron_axe', 'Iron Woodaxe', 'iron_axe', 1, 'smithy', { iron_ingot: 4, wood: 2 }, 2, 'A heavy axe that yields extra timber.'),
  rec('privateer_saber', 'Privateer Saber', 'privateer_saber', 1, 'smithy', { iron_ingot: 6, leather: 3 }, 3, 'A fast +23 damage saber.'),
  rec('corsair_blade', 'Corsair Blade', 'corsair_blade', 1, 'smithy', { iron_ingot: 8, obsidian: 2, leather: 3 }, 4, 'A pirate lord\'s +34 damage blade.'),
  rec('admiral_rapier', 'Admiral\'s Rapier', 'admiral_rapier', 1, 'smithy', { iron_ingot: 10, pearl: 2 }, 4, 'An elegant +40 damage rapier.'),
  rec('ember_mail', 'Emberforged Mail', 'ember_mail', 1, 'smithy', { iron_ingot: 10, obsidian: 3, coal: 4 }, 5, 'Legendary +27 armour.'),
  rec('flamebrand', 'Flamebrand', 'flamebrand', 1, 'smithy', { iron_ingot: 12, obsidian: 5, sulfur: 4, coal: 5 }, 5, 'A legendary +48 damage blade wreathed in fire.'),
  rec('kraken_cleaver', 'Kraken\'s Cleaver', 'kraken_cleaver', 1, 'smithy', { iron_ingot: 12, obsidian: 6, kraken_tooth: 1 }, 5, 'A legendary +60 damage blade.'),
  rec('shipwright_planks', 'Tarred Ship Planks', 'ship_plank', 3, 'shipwright', { wood: 6, coal: 1 }, 2, 'Shipwrights turn rough timber into tarred planks.'),
  rec('shipwright_repair', 'Shipwright Repair Kit', 'repair_kit', 1, 'shipwright', { wood: 8, cloth: 4, iron_ingot: 2 }, 2, 'A heavy-duty hull repair kit.'),
];
export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map(r => [r.id, r]));

// ── Ships ────────────────────────────────────────────────────────────────────
export const SHIPS = {
  sloop: {
    id: 'sloop', name: 'Little Gull', class: 'Sloop', desc: 'A nimble one-masted sloop. Elena\'s crew built her from the wreck of your old life.',
    speed: 31, hp: 260, dmg: 22, turn: 1.15, reload: 1.55, cannons: 2, cost: 0, build: [], flag: null,
    colors: { hull: 0x6f4427, hull2: 0x4a2c1b, trim: 0xd9b36c, sail: 0xf2ead8, stripe: 0x2b7a8c }, length: 16, width: 6.2, masts: 1,
  },
  schooner: {
    id: 'schooner', name: 'Wave Dancer', class: 'Schooner', desc: 'A sleek two-masted schooner that dances over the swell. Unlocked by proving yourself against the Black Tide.',
    speed: 39, hp: 350, dmg: 30, turn: 0.98, reload: 1.3, cannons: 3, cost: 1800, build: [{ id: 'ship_plank', qty: 12 }, { id: 'iron_ingot', qty: 6 }], flag: 'unlock_schooner',
    colors: { hull: 0x31596b, hull2: 0x203b49, trim: 0xe4c477, sail: 0xf5f0e4, stripe: 0xe2b34a }, length: 22, width: 7.4, masts: 2,
  },
  frigate: {
    id: 'frigate', name: 'Sovereign Tide', class: 'Frigate', desc: 'A three-masted frigate with a navy pedigree and a broadside that ends arguments.',
    speed: 46, hp: 500, dmg: 42, turn: 0.86, reload: 1.15, cannons: 4, cost: 5200, build: [{ id: 'ship_plank', qty: 20 }, { id: 'iron_ingot', qty: 14 }, { id: 'pearl', qty: 2 }], flag: 'unlock_frigate',
    colors: { hull: 0x1f2d46, hull2: 0x121b2c, trim: 0xd7b25e, sail: 0xf4f6f8, stripe: 0x2c5fa8 }, length: 28, width: 9.2, masts: 3,
  },
  galleon: {
    id: 'galleon', name: 'Leviathan\'s Bane', class: 'War Galleon', desc: 'A floating fortress with reinforced oak, three towering masts and enough cannon to hunt krakens.',
    speed: 42, hp: 760, dmg: 58, turn: 0.68, reload: 1.35, cannons: 5, cost: 9800, build: [{ id: 'ship_plank', qty: 28 }, { id: 'iron_ingot', qty: 18 }, { id: 'obsidian', qty: 4 }, { id: 'kraken_tooth', qty: 1 }], flag: 'unlock_galleon',
    colors: { hull: 0x4a2a24, hull2: 0x2a1815, trim: 0xf0c96a, sail: 0xf0e8d6, stripe: 0xb3272d }, length: 35, width: 11.2, masts: 3,
  },
};
export const SHIP_ORDER = ['sloop', 'schooner', 'frigate', 'galleon'];

// ── Fame / skills ────────────────────────────────────────────────────────────
export const SKILL_XP = [0, 90, 240, 480, 820, 1280, 1900, 2700, 3700, 5000, 6800, 9000, 12000, 16000, 22000];
export const SKILL_DEFS = {
  combat: { name: 'Combat', icon: 'sword', desc: 'Raises melee damage and critical strikes.' },
  survival: { name: 'Survival', icon: 'campfire', desc: 'Improves gathering yields, fishing and food.' },
  sailing: { name: 'Sailing', icon: 'ship', desc: 'Makes every ship faster and tougher.' },
  crafting: { name: 'Crafting', icon: 'hammer', desc: 'Unlocks advanced recipes at your stations.' },
};
export function skillLevel(xp) { let l = 1; for (let i = 0; i < SKILL_XP.length; i++) if (xp >= SKILL_XP[i]) l = i + 1; return l; }
export function nextSkillXp(lvl) { return SKILL_XP[Math.min(lvl, SKILL_XP.length - 1)] ?? SKILL_XP[SKILL_XP.length - 1]; }
export function playerXpForLevel(level) { return Math.round(80 + Math.pow(level - 1, 1.65) * 70); }

// ── Enemies & bosses ────────────────────────────────────────────────────────
const E = (id, name, kind, model, o) => ({ id, name, kind, model, level: 1, hp: 50, dmg: 8, speed: 4.4, xp: 35, gold: [4, 12], aggro: 16, scale: 1, colors: {}, drops: [], boss: false, ...o });
export const ENEMIES = {
  // common enemies
  dock_rat: E('dock_rat', 'Dock Rat', 'dock_rat', 'beast', { level: 1, hp: 26, dmg: 4, speed: 4.7, xp: 20, gold: [1, 5], aggro: 11, scale: 0.75, modelKind: 'rat', colors: { body: 0x61564c, belly: 0x9a8775 }, drops: [{ id: 'raw_meat', chance: 0.3, min: 1, max: 1 }] }),
  pirate_raider: E('pirate_raider', 'Black Tide Raider', 'pirate_raider', 'humanoid', { level: 2, hp: 58, dmg: 8, speed: 4.8, xp: 46, gold: [10, 26], scale: 1, colors: { coat: 0x8e2828, shirt: 0x2a2530, pants: 0x322a2b, skin: 0xc38d66, hat: 'bandana', hatColor: 0x1c1a22 }, drops: [{ id: 'pirate_bandana', chance: 0.9, min: 1, max: 1 }, { id: 'cloth', chance: 0.25, min: 1, max: 2 }] }),
  pirate_brute: E('pirate_brute', 'Black Tide Brute', 'pirate_brute', 'humanoid', { level: 5, hp: 125, dmg: 15, speed: 3.6, xp: 95, gold: [22, 48], scale: 1.28, colors: { coat: 0x54231f, shirt: 0x302828, pants: 0x2c2524, skin: 0xa97452, hat: 'tricorn', hatColor: 0x211b1a }, drops: [{ id: 'iron_ore', chance: 0.4, min: 1, max: 2 }, { id: 'rum', chance: 0.3, min: 1, max: 1 }] }),
  bandit: E('bandit', 'Dune Bandit', 'bandit', 'humanoid', { level: 3, hp: 62, dmg: 9, speed: 4.5, xp: 50, gold: [12, 30], colors: { coat: 0x8b6c3f, shirt: 0x403831, pants: 0x37302a, skin: 0xb57f5a, hat: 'bandana', hatColor: 0x6d3f2a }, drops: [{ id: 'cloth', chance: 0.35, min: 1, max: 2 }, { id: 'herb', chance: 0.25, min: 1, max: 1 }] }),
  field_bandit: E('field_bandit', 'Field Marauder', 'field_bandit', 'humanoid', { level: 2, hp: 52, dmg: 7, speed: 4.4, xp: 42, gold: [8, 22], colors: { coat: 0x5e6b3a, shirt: 0x3d342a, pants: 0x4a3a2d, skin: 0xc79472, hat: 'straw', hatColor: 0xd9b45b }, drops: [{ id: 'wheat', chance: 0.5, min: 1, max: 2 }, { id: 'cloth', chance: 0.4, min: 1, max: 2 }] }),
  jungle_stalker: E('jungle_stalker', 'Jungle Stalker', 'jungle_stalker', 'beast', { level: 3, hp: 70, dmg: 10, speed: 5.6, xp: 66, gold: [5, 15], modelKind: 'panther', scale: 1.05, colors: { body: 0x24201d, belly: 0x5f5347, accent: 0xe0b04a }, drops: [{ id: 'raw_meat', chance: 0.8, min: 1, max: 2 }, { id: 'leather', chance: 0.6, min: 1, max: 2 }] }),
  bog_lurker: E('bog_lurker', 'Bog Lurker', 'bog_lurker', 'beast', { level: 3, hp: 85, dmg: 11, speed: 3.2, xp: 72, gold: [4, 14], modelKind: 'crab', scale: 1.25, colors: { body: 0x475a3d, belly: 0x71805a, accent: 0xa8c46a }, drops: [{ id: 'herb', chance: 0.75, min: 1, max: 2 }, { id: 'leather', chance: 0.35, min: 1, max: 1 }] }),
  coral_crawler: E('coral_crawler', 'Coral Crawler', 'coral_crawler', 'beast', { level: 3, hp: 66, dmg: 9, speed: 3.8, xp: 58, gold: [5, 16], modelKind: 'crab', scale: 1.1, colors: { body: 0xc46a5a, belly: 0xf1b39d, accent: 0xffd8b0 }, drops: [{ id: 'pearl', chance: 0.25, min: 1, max: 1 }, { id: 'raw_meat', chance: 0.45, min: 1, max: 1 }] }),
  scorpion: E('scorpion', 'Dune Scorpion', 'scorpion', 'beast', { level: 4, hp: 74, dmg: 12, speed: 4.3, xp: 70, gold: [7, 20], modelKind: 'scorpion', scale: 1.15, colors: { body: 0x9b6a3d, belly: 0xc9965d, accent: 0x5a3925 }, drops: [{ id: 'raw_meat', chance: 0.4, min: 1, max: 1 }, { id: 'sulfur', chance: 0.3, min: 1, max: 1 }] }),
  sand_wraith: E('sand_wraith', 'Sand Wraith', 'sand_wraith', 'spirit', { level: 5, hp: 80, dmg: 14, speed: 4.2, xp: 88, gold: [15, 32], scale: 1.1, colors: { body: 0xd9bd82, accent: 0x8a6a3f }, drops: [{ id: 'frost_crystal', chance: 0.2, min: 1, max: 1 }, { id: 'cloth', chance: 0.4, min: 1, max: 2 }] }),
  frost_wraith: E('frost_wraith', 'Frost Wraith', 'frost_wraith', 'spirit', { level: 6, hp: 95, dmg: 15, speed: 4.1, xp: 100, gold: [18, 38], scale: 1.15, colors: { body: 0x9fd7e8, accent: 0x4e8fa8 }, drops: [{ id: 'frost_crystal', chance: 0.55, min: 1, max: 2 }] }),
  direwolf: E('direwolf', 'Direwolf', 'direwolf', 'beast', { level: 5, hp: 95, dmg: 14, speed: 6.1, xp: 92, gold: [8, 20], modelKind: 'wolf', scale: 1.25, colors: { body: 0x4c4b52, belly: 0x8e8a86, accent: 0x2c2a2e }, drops: [{ id: 'raw_meat', chance: 0.9, min: 2, max: 3 }, { id: 'leather', chance: 0.8, min: 1, max: 2 }] }),
  lava_golem: E('lava_golem', 'Lava Golem', 'lava_golem', 'golem', { level: 7, hp: 140, dmg: 19, speed: 3.0, xp: 130, gold: [24, 55], scale: 1.35, colors: { body: 0x3a302d, accent: 0xff6a2a, glow: 0xffb347 }, drops: [{ id: 'obsidian', chance: 0.6, min: 1, max: 2 }, { id: 'coal', chance: 0.6, min: 2, max: 3 }, { id: 'sulfur', chance: 0.35, min: 1, max: 2 }] }),
  magma_hound: E('magma_hound', 'Magma Hound', 'magma_hound', 'beast', { level: 5, hp: 90, dmg: 15, speed: 5.5, xp: 98, gold: [14, 34], modelKind: 'hound', scale: 1.1, colors: { body: 0x3f2e2a, belly: 0x7a3928, accent: 0xff8c3a }, drops: [{ id: 'coal', chance: 0.55, min: 1, max: 2 }, { id: 'sulfur', chance: 0.3, min: 1, max: 1 }] }),
  ember_bat: E('ember_bat', 'Ember Bat', 'ember_bat', 'beast', { level: 4, hp: 58, dmg: 10, speed: 5.9, xp: 72, gold: [8, 19], modelKind: 'bat', scale: 0.9, colors: { body: 0x3a2c30, belly: 0x8c4a37, accent: 0xff7b35 }, flying: true, drops: [{ id: 'sulfur', chance: 0.35, min: 1, max: 1 }, { id: 'cloth', chance: 0.3, min: 1, max: 1 }] }),
  forest_treant: E('forest_treant', 'Thornwood Treant', 'forest_treant', 'tree', { level: 6, hp: 150, dmg: 17, speed: 2.5, xp: 135, gold: [15, 36], scale: 1.3, colors: { body: 0x5a4530, accent: 0x3f7c3a }, drops: [{ id: 'wood', chance: 1, min: 3, max: 5 }, { id: 'herb', chance: 0.6, min: 1, max: 2 }, { id: 'berry', chance: 0.5, min: 1, max: 2 }] }),
  monk_wraith: E('monk_wraith', 'Hollow Monk', 'monk_wraith', 'spirit', { level: 6, hp: 104, dmg: 16, speed: 4.3, xp: 112, gold: [20, 44], scale: 1.15, colors: { body: 0xb8b1a1, accent: 0x5a6570 }, drops: [{ id: 'cloth', chance: 0.65, min: 1, max: 2 }, { id: 'frost_crystal', chance: 0.3, min: 1, max: 1 }] }),
  mist_wisp: E('mist_wisp', 'Mist Wisp', 'mist_wisp', 'spirit', { level: 5, hp: 76, dmg: 14, speed: 5.2, xp: 94, gold: [16, 36], scale: 0.95, colors: { body: 0xa9d8df, accent: 0x5b8fa5 }, drops: [{ id: 'frost_crystal', chance: 0.45, min: 1, max: 1 }, { id: 'herb', chance: 0.4, min: 1, max: 1 }] }),
  moon_wisp: E('moon_wisp', 'Moon Wisp', 'moon_wisp', 'spirit', { level: 6, hp: 86, dmg: 16, speed: 5.3, xp: 108, gold: [20, 42], scale: 1, colors: { body: 0xc7b7ff, accent: 0x7f6ae0 }, drops: [{ id: 'frost_crystal', chance: 0.5, min: 1, max: 1 }] }),
  marsh_wisp: E('marsh_wisp', 'Marsh Wisp', 'marsh_wisp', 'spirit', { level: 3, hp: 60, dmg: 10, speed: 4.7, xp: 63, gold: [8, 22], scale: 0.95, colors: { body: 0xb9e08a, accent: 0x5f7a3e }, drops: [{ id: 'herb', chance: 0.7, min: 1, max: 2 }] }),
  navy_deserter: E('navy_deserter', 'Navy Deserter', 'navy_deserter', 'humanoid', { level: 5, hp: 100, dmg: 14, speed: 4.4, xp: 92, gold: [18, 42], colors: { coat: 0x21375c, shirt: 0xd8d3c7, pants: 0x1f2a3b, skin: 0xc28e6c, hat: 'tricorn', hatColor: 0x17233a }, drops: [{ id: 'cloth', chance: 0.5, min: 1, max: 2 }, { id: 'iron_ore', chance: 0.45, min: 1, max: 2 }] }),
  iron_golem: E('iron_golem', 'Bastion Iron Golem', 'iron_golem', 'golem', { level: 7, hp: 155, dmg: 20, speed: 2.9, xp: 142, gold: [28, 60], scale: 1.4, colors: { body: 0x59616b, accent: 0xc9d2dc, glow: 0x7ec8ff }, drops: [{ id: 'iron_ore', chance: 0.8, min: 2, max: 3 }, { id: 'iron_ingot', chance: 0.35, min: 1, max: 1 }] }),
  drowned_acolyte: E('drowned_acolyte', 'Drowned Acolyte', 'drowned_acolyte', 'spirit', { level: 7, hp: 118, dmg: 18, speed: 4.2, xp: 132, gold: [25, 55], scale: 1.15, colors: { body: 0x5b8a94, accent: 0x243f4c }, drops: [{ id: 'pearl', chance: 0.35, min: 1, max: 1 }, { id: 'cloth', chance: 0.5, min: 1, max: 2 }] }),
  obsidian_sentinel: E('obsidian_sentinel', 'Obsidian Sentinel', 'obsidian_sentinel', 'golem', { level: 8, hp: 175, dmg: 23, speed: 3.3, xp: 165, gold: [30, 68], scale: 1.42, colors: { body: 0x211d29, accent: 0x7c4cff, glow: 0xb18cff }, drops: [{ id: 'obsidian', chance: 0.8, min: 1, max: 2 }, { id: 'coal', chance: 0.5, min: 2, max: 3 }] }),
  elysian_guardian: E('elysian_guardian', 'Elysian Sentinel', 'elysian_guardian', 'golem', { level: 8, hp: 170, dmg: 24, speed: 3.4, xp: 172, gold: [40, 80], scale: 1.4, colors: { body: 0xe9dfc8, accent: 0xf0c96a, glow: 0xfff0b8 }, drops: [{ id: 'pearl', chance: 0.65, min: 1, max: 2 }, { id: 'frost_crystal', chance: 0.4, min: 1, max: 1 }] }),
  savanna_raptor: E('savanna_raptor', 'Savanna Raptor', 'savanna_raptor', 'beast', { level: 4, hp: 78, dmg: 12, speed: 6.0, xp: 82, gold: [10, 26], modelKind: 'raptor', scale: 1.05, colors: { body: 0xa4763e, belly: 0xd8b476, accent: 0x6e3f2a }, drops: [{ id: 'raw_meat', chance: 0.85, min: 1, max: 2 }, { id: 'leather', chance: 0.5, min: 1, max: 1 }] }),
  // ── Bosses ────────────────────────────────────────────────────────────────
  jungle_boar_king: E('jungle_boar_king', 'Jungle Boar King', 'jungle_boar_king', 'beast', { boss: true, level: 6, hp: 360, dmg: 20, speed: 5.0, xp: 520, gold: [160, 260], aggro: 22, scale: 2.0, modelKind: 'boar', colors: { body: 0x59422f, belly: 0x8a6a4c, accent: 0xf3e5c8 }, drops: [{ id: 'raw_meat', chance: 1, min: 3, max: 4 }, { id: 'leather', chance: 1, min: 2, max: 3 }, { id: 'treasure_map', chance: 0.3, min: 1, max: 1 }], gems: [1, 2] }),
  scorpion_queen: E('scorpion_queen', 'Scorpion Queen', 'scorpion_queen', 'beast', { boss: true, level: 8, hp: 470, dmg: 24, speed: 4.7, xp: 700, gold: [220, 340], aggro: 22, scale: 2.1, modelKind: 'scorpion', colors: { body: 0x8f5c32, belly: 0xd09a58, accent: 0x3e2418 }, drops: [{ id: 'sulfur', chance: 1, min: 2, max: 4 }, { id: 'obsidian', chance: 0.7, min: 1, max: 2 }], gems: [2, 3] }),
  icebound_admiral: E('icebound_admiral', 'Icebound Admiral', 'icebound_admiral', 'humanoid', { boss: true, level: 9, hp: 560, dmg: 26, speed: 4.2, xp: 850, gold: [260, 400], aggro: 22, scale: 1.55, colors: { coat: 0x2c4b6e, shirt: 0xdbe9f0, pants: 0x1c2f44, skin: 0xa8c8d8, hat: 'tricorn', hatColor: 0x7fa9c4 }, drops: [{ id: 'frost_crystal', chance: 1, min: 3, max: 5 }, { id: 'admiral_coat', chance: 0.25, min: 1, max: 1 }], gems: [3, 4] }),
  cinder_colossus: E('cinder_colossus', 'Cinder Colossus', 'cinder_colossus', 'golem', { boss: true, level: 9, hp: 640, dmg: 30, speed: 3.2, xp: 980, gold: [300, 470], aggro: 23, scale: 2.2, colors: { body: 0x2e2624, accent: 0xff6426, glow: 0xffc15c }, drops: [{ id: 'obsidian', chance: 1, min: 3, max: 4 }, { id: 'sulfur', chance: 1, min: 3, max: 5 }, { id: 'coal', chance: 1, min: 4, max: 6 }], gems: [3, 5] }),
  mire_mother: E('mire_mother', 'Mire Mother', 'mire_mother', 'beast', { boss: true, level: 7, hp: 400, dmg: 21, speed: 3.8, xp: 600, gold: [180, 280], aggro: 21, scale: 1.9, modelKind: 'crab', colors: { body: 0x3b5235, belly: 0x7c9160, accent: 0xcbdc79 }, drops: [{ id: 'herb', chance: 1, min: 3, max: 5 }, { id: 'pearl', chance: 0.5, min: 1, max: 1 }], gems: [1, 3] }),
  elder_treant: E('elder_treant', 'Elder Treant', 'elder_treant', 'tree', { boss: true, level: 8, hp: 560, dmg: 25, speed: 3.0, xp: 860, gold: [240, 380], aggro: 22, scale: 2.1, colors: { body: 0x4b3a27, accent: 0x2f7a38, glow: 0xb9f07a }, drops: [{ id: 'wood', chance: 1, min: 8, max: 12 }, { id: 'herb', chance: 1, min: 2, max: 4 }, { id: 'treasure_map', chance: 0.4, min: 1, max: 1 }], gems: [2, 4] }),
  hollow_abbot: E('hollow_abbot', 'The Hollow Abbot', 'hollow_abbot', 'spirit', { boss: true, level: 8, hp: 500, dmg: 23, speed: 4.2, xp: 780, gold: [220, 360], aggro: 22, scale: 1.55, colors: { body: 0xd6cfbd, accent: 0x5a6570 }, drops: [{ id: 'frost_crystal', chance: 0.8, min: 2, max: 3 }, { id: 'cloth', chance: 1, min: 3, max: 5 }], gems: [2, 4] }),
  redbeard: E('redbeard', 'Captain Redbeard', 'redbeard', 'humanoid', { boss: true, level: 11, hp: 700, dmg: 31, speed: 4.6, xp: 1300, gold: [400, 650], aggro: 24, scale: 1.55, colors: { coat: 0x701c1c, shirt: 0x211f24, pants: 0x241f21, skin: 0xc18a65, hat: 'tricorn', hatColor: 0x1b1718, beard: 0xb52f22 }, drops: [{ id: 'tide_shard', chance: 1, min: 1, max: 1 }, { id: 'corsair_blade', chance: 0.5, min: 1, max: 1 }, { id: 'treasure_map', chance: 0.6, min: 1, max: 1 }], gems: [5, 8] }),
  alpha_direwolf: E('alpha_direwolf', 'Alpha Direwolf', 'alpha_direwolf', 'beast', { boss: true, level: 8, hp: 470, dmg: 23, speed: 6.0, xp: 720, gold: [200, 320], aggro: 23, scale: 1.75, modelKind: 'wolf', colors: { body: 0x888a93, belly: 0xd8d6d0, accent: 0x4e4c55 }, drops: [{ id: 'leather', chance: 1, min: 3, max: 5 }, { id: 'raw_meat', chance: 1, min: 3, max: 5 }, { id: 'lucky_charm', chance: 0.3, min: 1, max: 1 }], gems: [2, 3] }),
  magma_titan: E('magma_titan', 'Magma Titan', 'magma_titan', 'golem', { boss: true, level: 10, hp: 720, dmg: 33, speed: 3.2, xp: 1100, gold: [340, 520], aggro: 24, scale: 2.35, colors: { body: 0x342624, accent: 0xff5b24, glow: 0xffd166 }, drops: [{ id: 'obsidian', chance: 1, min: 4, max: 6 }, { id: 'sulfur', chance: 1, min: 4, max: 6 }], gems: [4, 6] }),
  veilkeeper: E('veilkeeper', 'The Veilkeeper', 'veilkeeper', 'spirit', { boss: true, level: 10, hp: 620, dmg: 29, speed: 4.8, xp: 1000, gold: [320, 480], aggro: 23, scale: 1.7, colors: { body: 0xa8d9e2, accent: 0x4a6d86 }, drops: [{ id: 'frost_crystal', chance: 1, min: 3, max: 5 }, { id: 'treasure_map', chance: 0.5, min: 1, max: 1 }], gems: [3, 5] }),
  fortress_warden: E('fortress_warden', 'Fortress Warden', 'fortress_warden', 'humanoid', { boss: true, level: 10, hp: 680, dmg: 30, speed: 4.2, xp: 1060, gold: [340, 520], aggro: 23, scale: 1.6, colors: { coat: 0x263d63, shirt: 0xd7d2c5, pants: 0x1c2638, skin: 0xbb8765, hat: 'tricorn', hatColor: 0x142138 }, drops: [{ id: 'admiral_rapier', chance: 0.4, min: 1, max: 1 }, { id: 'iron_ingot', chance: 1, min: 4, max: 6 }], gems: [4, 6] }),
  scarecrow_king: E('scarecrow_king', 'The Scarecrow King', 'scarecrow_king', 'tree', { boss: true, level: 8, hp: 450, dmg: 21, speed: 3.7, xp: 680, gold: [220, 340], aggro: 21, scale: 1.8, colors: { body: 0x7b5a35, accent: 0xd9a441, glow: 0xffa63d }, drops: [{ id: 'wheat', chance: 1, min: 4, max: 7 }, { id: 'sunpetal_seeds', chance: 1, min: 3, max: 5 }, { id: 'sunpetal', chance: 1, min: 2, max: 4 }], gems: [2, 4] }),
  drowned_guardian: E('drowned_guardian', 'The Drowned Guardian', 'drowned_guardian', 'golem', { boss: true, level: 12, hp: 820, dmg: 34, speed: 3.4, xp: 1400, gold: [450, 700], aggro: 25, scale: 2.3, colors: { body: 0x385765, accent: 0x8fd3d9, glow: 0x6ff2ff }, drops: [{ id: 'tide_shard', chance: 1, min: 1, max: 1 }, { id: 'pearl', chance: 1, min: 3, max: 5 }, { id: 'kraken_tooth', chance: 0, min: 0, max: 0 }], gems: [6, 9] }),
  fang_warlord: E('fang_warlord', 'Fang Warlord', 'fang_warlord', 'humanoid', { boss: true, level: 10, hp: 640, dmg: 29, speed: 4.6, xp: 1000, gold: [320, 500], aggro: 23, scale: 1.6, colors: { coat: 0x5d2a27, shirt: 0x2a2524, pants: 0x2c2825, skin: 0xb07b58, hat: 'tricorn', hatColor: 0x211a19, beard: 0x30211c }, drops: [{ id: 'corsair_blade', chance: 0.45, min: 1, max: 1 }, { id: 'rum', chance: 1, min: 2, max: 3 }], gems: [3, 5] }),
  lunar_stag: E('lunar_stag', 'The Lunar Stag', 'lunar_stag', 'beast', { boss: true, level: 10, hp: 620, dmg: 28, speed: 5.6, xp: 1050, gold: [330, 500], aggro: 23, scale: 1.9, modelKind: 'stag', colors: { body: 0x8ea0d8, belly: 0xd7ddff, accent: 0xfff2b8 }, drops: [{ id: 'frost_crystal', chance: 1, min: 3, max: 5 }, { id: 'treasure_map', chance: 0.5, min: 1, max: 1 }], gems: [4, 6] }),
  ivory_lion: E('ivory_lion', 'Ivory Lion', 'ivory_lion', 'beast', { boss: true, level: 10, hp: 640, dmg: 29, speed: 5.4, xp: 1050, gold: [330, 500], aggro: 23, scale: 1.85, modelKind: 'lion', colors: { body: 0xd5b06a, belly: 0xf2d9a6, accent: 0x8d5f31 }, drops: [{ id: 'leather', chance: 1, min: 4, max: 6 }, { id: 'raw_meat', chance: 1, min: 4, max: 6 }], gems: [4, 6] }),
  kraken: E('kraken', 'The Tidebound Kraken', 'kraken', 'kraken', { boss: true, level: 14, hp: 1250, dmg: 38, speed: 3.2, xp: 2200, gold: [700, 1000], aggro: 27, scale: 2.6, colors: { body: 0x3b2c63, accent: 0x9a63d8, glow: 0x7bf5e6 }, drops: [{ id: 'tide_shard', chance: 1, min: 1, max: 1 }, { id: 'kraken_tooth', chance: 1, min: 1, max: 1 }, { id: 'treasure_map', chance: 0.7, min: 1, max: 1 }], gems: [8, 12] }),
  skull_lord: E('skull_lord', 'The Skull Lord', 'skull_lord', 'humanoid', { boss: true, level: 11, hp: 710, dmg: 32, speed: 4.6, xp: 1200, gold: [420, 640], aggro: 24, scale: 1.65, colors: { coat: 0x252023, shirt: 0x6e2329, pants: 0x1e1b1c, skin: 0xd8d2c5, hat: 'tricorn', hatColor: 0x1a1617, skull: true, beard: 0x2a2121 }, drops: [{ id: 'flamebrand', chance: 0.25, min: 1, max: 1 }, { id: 'corsair_blade', chance: 0.4, min: 1, max: 1 }, { id: 'treasure_map', chance: 0.6, min: 1, max: 1 }], gems: [4, 7] }),
  tide_seraph: E('tide_seraph', 'The Tide Seraph', 'tide_seraph', 'spirit', { boss: true, level: 13, hp: 1050, dmg: 36, speed: 4.7, xp: 1800, gold: [600, 900], aggro: 25, scale: 2.0, colors: { body: 0xf5ecd8, accent: 0xf0c96a, glow: 0xfff1b0 }, drops: [{ id: 'tide_amulet', chance: 0.25, min: 1, max: 1 }, { id: 'pearl', chance: 1, min: 4, max: 6 }, { id: 'frost_crystal', chance: 1, min: 2, max: 3 }], gems: [6, 10] }),
  coral_queen: E('coral_queen', 'The Coral Queen', 'coral_queen', 'spirit', { boss: true, level: 9, hp: 540, dmg: 25, speed: 4.4, xp: 880, gold: [260, 420], aggro: 22, scale: 1.65, colors: { body: 0xf3a5b4, accent: 0xff6f91, glow: 0xffe0e8 }, drops: [{ id: 'pearl', chance: 1, min: 3, max: 5 }, { id: 'corsair_coat', chance: 0.3, min: 1, max: 1 }], gems: [3, 5] }),
};

export const ANIMALS = {
  crab: { name: 'Shore Crab', modelKind: 'crab', hp: 18, speed: 2.2, scale: 0.45, xp: 10, colors: { body: 0xc95f45, belly: 0xf2b29c, accent: 0xffd9b8 }, drops: [{ id: 'raw_meat', chance: 0.75, min: 1, max: 1 }] },
  seagull: { name: 'Seagull', modelKind: 'bird', hp: 12, speed: 5, scale: 0.55, flying: true, xp: 8, colors: { body: 0xf0f0ea, accent: 0xe8b53e }, drops: [{ id: 'feather', chance: 0.8, min: 1, max: 2 }] },
  chicken: { name: 'Chicken', modelKind: 'bird', hp: 14, speed: 3.2, scale: 0.55, xp: 10, colors: { body: 0xe9dcc0, accent: 0xc8442e }, drops: [{ id: 'raw_meat', chance: 0.9, min: 1, max: 1 }, { id: 'feather', chance: 0.7, min: 1, max: 2 }] },
  sheep: { name: 'Sheep', modelKind: 'quad', hp: 30, speed: 2.8, scale: 0.8, xp: 16, colors: { body: 0xece8de, belly: 0xd7d0c2, accent: 0x5d5148 }, drops: [{ id: 'cloth', chance: 0.7, min: 1, max: 2 }, { id: 'raw_meat', chance: 0.6, min: 1, max: 1 }] },
  cow: { name: 'Highland Cow', modelKind: 'quad', hp: 46, speed: 2.6, scale: 1.05, xp: 24, colors: { body: 0x7b5a42, belly: 0xcab091, accent: 0x3e2d24 }, drops: [{ id: 'raw_meat', chance: 1, min: 2, max: 3 }, { id: 'leather', chance: 0.85, min: 1, max: 2 }] },
  rabbit: { name: 'Rabbit', modelKind: 'quad', hp: 12, speed: 5.2, scale: 0.4, xp: 10, colors: { body: 0xb9a48c, belly: 0xf0e6d8, accent: 0xe6c5c0 }, drops: [{ id: 'raw_meat', chance: 0.8, min: 1, max: 1 }] },
  deer: { name: 'Forest Deer', modelKind: 'quad', hp: 36, speed: 5.5, scale: 0.95, xp: 22, colors: { body: 0x9a6f4a, belly: 0xdbc3a2, accent: 0x503a28 }, drops: [{ id: 'raw_meat', chance: 1, min: 2, max: 2 }, { id: 'leather', chance: 0.7, min: 1, max: 2 }] },
  boar: { name: 'Wild Boar', modelKind: 'boar', hp: 44, speed: 4.6, scale: 0.95, xp: 26, colors: { body: 0x68503a, belly: 0x9d7c5c, accent: 0xeee2c9 }, drops: [{ id: 'raw_meat', chance: 1, min: 2, max: 3 }, { id: 'leather', chance: 0.6, min: 1, max: 1 }] },
  parrot: { name: 'Jungle Parrot', modelKind: 'bird', hp: 14, speed: 6, scale: 0.55, flying: true, xp: 10, colors: { body: 0xe44c4c, accent: 0x3c9be0 }, drops: [{ id: 'feather', chance: 0.9, min: 1, max: 2 }] },
  monkey: { name: 'Capuchin Monkey', modelKind: 'quad', hp: 20, speed: 5.2, scale: 0.55, xp: 14, colors: { body: 0x7a5a3f, belly: 0xd3b28e, accent: 0x3d2b21 }, drops: [{ id: 'berry', chance: 0.6, min: 1, max: 2 }] },
  wolf: { name: 'Grey Wolf', modelKind: 'wolf', hp: 42, speed: 5.8, scale: 0.95, xp: 28, colors: { body: 0x74747b, belly: 0xb6b2ac, accent: 0x3f3e43 }, drops: [{ id: 'raw_meat', chance: 0.9, min: 1, max: 2 }, { id: 'leather', chance: 0.7, min: 1, max: 1 }] },
  turtle: { name: 'Sea Turtle', modelKind: 'turtle', hp: 50, speed: 1.6, scale: 0.95, xp: 25, colors: { body: 0x5f8755, belly: 0xd9c78f, accent: 0x35523a }, drops: [{ id: 'raw_meat', chance: 0.7, min: 1, max: 2 }] },
  camel: { name: 'Desert Camel', modelKind: 'quad', hp: 50, speed: 4.0, scale: 1.15, xp: 24, colors: { body: 0xc39a5f, belly: 0xe4c590, accent: 0x7d5a35 }, drops: [{ id: 'leather', chance: 0.6, min: 1, max: 1 }] },
  goat: { name: 'Mountain Goat', modelKind: 'quad', hp: 30, speed: 4.2, scale: 0.8, xp: 18, colors: { body: 0xd9d0bf, belly: 0xf2ecdf, accent: 0x6b5a47 }, drops: [{ id: 'raw_meat', chance: 0.8, min: 1, max: 1 }, { id: 'leather', chance: 0.5, min: 1, max: 1 }] },
  owl: { name: 'Moon Owl', modelKind: 'bird', hp: 14, speed: 5, scale: 0.6, flying: true, xp: 12, colors: { body: 0x9c8bc2, accent: 0xf1e3a2 }, drops: [{ id: 'feather', chance: 0.8, min: 1, max: 2 }] },
  zebra: { name: 'Zebra', modelKind: 'quad', hp: 42, speed: 5.2, scale: 1.0, xp: 24, colors: { body: 0xe8e4dc, belly: 0xf7f4ee, accent: 0x2b292a }, drops: [{ id: 'raw_meat', chance: 0.9, min: 1, max: 2 }, { id: 'leather', chance: 0.6, min: 1, max: 1 }] },
  giraffe: { name: 'Giraffe', modelKind: 'quad', hp: 55, speed: 4.5, scale: 1.25, xp: 30, colors: { body: 0xd9b25e, belly: 0xf0d9a5, accent: 0x7a512e }, drops: [{ id: 'raw_meat', chance: 0.9, min: 2, max: 3 }, { id: 'leather', chance: 0.7, min: 1, max: 2 }] },
  lion: { name: 'Golden Lion', modelKind: 'lion', hp: 60, speed: 5.2, scale: 1.1, xp: 40, colors: { body: 0xd3aa64, belly: 0xf0d6a5, accent: 0x8e5f2f }, drops: [{ id: 'raw_meat', chance: 1, min: 2, max: 3 }, { id: 'leather', chance: 0.85, min: 1, max: 2 }] },
};

// Add a feather item used by bird drops
ITEMS.feather = { id: 'feather', name: 'Feather', type: 'resource', icon: 'feather', rarity: 'common', desc: 'A bright plume, useful for fletching and trinkets.', value: 3, stack: 99 };

// ── Quests ──────────────────────────────────────────────────────────────────
export const QUESTS = [
  {
    id: 'q_ship', title: 'A Captain Without a Ship', main: true, giver: 'elena', turnin: 'elena', requires: null, autoNext: true,
    summary: 'Harbor Master Elena has a proposition for a captain who arrived without a ship.',
    offer: 'You washed up on my dock with nothing but salt in your pockets. I have a proposition: help me refit the harbor and I will give you a ship worth sailing.',
    progress: 'The cove east of the harbor is littered with driftwood. Gather four, find three stones, and I will have the Little Gull ready for you.',
    complete: 'Driftwood and stone, just as promised. The Little Gull is yours — she is moored at the end of the pier. Treat her kindly and she will carry you to the ends of the map.',
    objectives: [
      { type: 'talk', target: 'elena', count: 1, label: 'Speak with Harbor Master Elena' },
      { type: 'collect', target: 'driftwood', count: 4, consume: true, label: 'Gather Driftwood on the beaches' },
      { type: 'collect', target: 'stone', count: 3, consume: true, label: 'Collect Rough Stone' },
      { type: 'talk', target: 'elena', count: 1, label: 'Return to Elena' },
    ],
    rewards: { xp: 240, gold: 80, items: [{ id: 'sailor_tunic', qty: 1 }, { id: 'flint_axe', qty: 1 }, { id: 'sunpetal_seeds', qty: 3 }], unlockShip: 'sloop', rep: { merchants: 8, navy: 3 } },
  },
  {
    id: 'q_pirates', title: 'Black Sails over Perdida', main: true, giver: 'elena', turnin: 'elena', requires: 'q_ship', autoNext: true,
    summary: 'Pirates of the Black Tide are raiding Isla Perdida. Elena wants proof they will trouble Port Aurora no more.',
    offer: 'The Black Tide earmarked our harbor on their charts. Their raiders are camped on Isla Perdida, south-east of here. Thin them out and bring me their bandanas.',
    progress: 'Four raiders and two bandanas should send the right message. Sail south-east to Isla Perdida — use your map if you lose your bearings.',
    complete: 'Four bandanas and not a scratch on my pier. You are wasted on land, captain. I will send word to my shipwright: the Wave Dancer can now be built for you.',
    objectives: [
      { type: 'talk', target: 'elena', count: 1, label: 'Speak with Harbor Master Elena' },
      { type: 'kill', target: 'pirate_raider', count: 4, label: 'Defeat Black Tide Raiders on Isla Perdida' },
      { type: 'collect', target: 'pirate_bandana', count: 2, consume: true, label: 'Collect Black Tide Bandanas' },
      { type: 'talk', target: 'elena', count: 1, label: 'Report back to Elena' },
    ],
    rewards: { xp: 520, gold: 360, items: [{ id: 'sailor_cutlass', qty: 1 }, { id: 'repair_kit', qty: 2 }], flag: 'unlock_schooner', rep: { merchants: 8, navy: 5, pirates: -10 } },
  },
  {
    id: 'q_ledger', title: 'The Merchant\'s Ledger', main: true, giver: 'elena', turnin: 'cassio', requires: 'q_pirates', autoNext: true,
    summary: 'Deliver Elena\'s sealed ledger to Merchant Lord Cassio in Traders\' Rest.',
    offer: 'Cassio of the Free Merchant Concord has been asking after a reliable courier. Take this sealed ledger to him in Traders\' Rest, north-west of Port Aurora. Do not open it — Cassio counts every page.',
    progress: 'Traders\' Rest lies north-west of Port Aurora. The merchant houses ring the harbor; Cassio will be at the counting house.',
    complete: 'Sealed, unbroken, and three days early. Elena chose well. The Concord does not forget its friends — tell your shipwright that the Sovereign Tide is yours to commission.',
    objectives: [
      { type: 'talk', target: 'elena', count: 1, label: 'Speak with Harbor Master Elena' },
      { type: 'talk', target: 'cassio', count: 1, label: 'Deliver the ledger to Cassio in Traders\' Rest' },
    ],
    grantOnAccept: [{ id: 'merchants_ledger', qty: 1 }],
    rewards: { xp: 580, gold: 420, items: [{ id: 'fresh_water', qty: 3 }, { id: 'bandage', qty: 2 }], flag: 'unlock_frigate', rep: { merchants: 25 } },
  },
  {
    id: 'q_ruins', title: 'Echoes of the Drowned Cathedral', main: true, giver: 'mira', turnin: 'mira', requires: 'q_ledger',
    summary: 'Scholar Mirabel believes a Tide Shard rests in the flooded nave of the Drowned Cathedral, far to the south-west.',
    offer: 'The tide sings, captain — I am certain of it. A Tide Shard lies in the Drowned Cathedral at the south-western edge of the map. Bring it back, and beware the Guardian that keeps it.',
    progress: 'Sail south-west to the Drowned Cathedral. Its altar lies in the ruins on the island. The Drowned Guardian will not give up its Tide Shard willingly.',
    complete: 'A genuine Tide Shard! The old songs were true. Keep it safe — you will need three if the stories about the Tide Altar are to be believed.',
    objectives: [
      { type: 'talk', target: 'mira', count: 1, label: 'Speak with Scholar Mirabel' },
      { type: 'visit', target: 'drowned_cathedral', count: 1, label: 'Reach the Drowned Cathedral' },
      { type: 'kill', target: 'drowned_guardian', count: 1, label: 'Defeat the Drowned Guardian' },
      { type: 'collect', target: 'tide_shard', count: 1, label: 'Claim a Tide Shard' },
      { type: 'talk', target: 'mira', count: 1, label: 'Bring the shard to Mirabel' },
    ],
    rewards: { xp: 1050, gold: 700, gems: 4, rep: { navy: 8, merchants: 6 } },
  },
  {
    id: 'q_redbeard', title: 'Redbeard\'s Last Tide', main: true, giver: 'elena', turnin: 'elena', requires: 'q_ruins', autoNext: true,
    summary: 'Captain Redbeard, terror of the eastern shipping lanes, has taken Goldhook Cay. End his reign.',
    offer: 'There is a price on Captain Redbeard\'s head and a Tide Shard in his pocket. He holds Goldhook Cay, east of here. Take him down and the sea will breathe easier.',
    progress: 'Goldhook Cay is east of Port Aurora, past the shipping lanes. Redbeard waits in his camp among the rocks. He is fast, strong, and entirely without manners.',
    complete: 'Redbeard, finished! The taverns will sing of this for a year. With his hoard as surety, my shipwright can now lay down a galleon — the Leviathan\'s Bane.',
    objectives: [
      { type: 'talk', target: 'elena', count: 1, label: 'Speak with Harbor Master Elena' },
      { type: 'kill', target: 'redbeard', count: 1, label: 'Defeat Captain Redbeard on Goldhook Cay' },
      { type: 'collect', target: 'tide_shard', count: 1, label: 'Take Redbeard\'s Tide Shard' },
      { type: 'talk', target: 'elena', count: 1, label: 'Return to Elena' },
    ],
    rewards: { xp: 1400, gold: 1100, gems: 5, items: [{ id: 'fresh_water', qty: 4 }, { id: 'bandage', qty: 3 }], flag: 'unlock_galleon', rep: { navy: 15, pirates: -25, merchants: 8 } },
  },
  {
    id: 'q_kraken', title: 'The Kraken\'s Wake', main: true, giver: 'elena', turnin: 'elena', requires: 'q_redbeard', autoNext: true,
    summary: 'The Tidebound Kraken stirs beneath Obsidian Spire in the far west. Only a true captain would sail into that wake.',
    offer: 'The western captains speak of churning water and black tentacles beneath Obsidian Spire. The Kraken guards the third Tide Shard — and something more. If anyone can face it, it is you.',
    progress: 'Obsidian Spire lies far to the west, in the black-glass islands. Find the Obsidian Gate at its heart and wake what sleeps there. Bring repair kits. Bring courage.',
    complete: 'You actually did it. A kraken, slain on dry land! The third Tide Shard is yours, and so is a tooth the size of a cutlass. The Tide Altar on Elysian Fields waits for no one.',
    objectives: [
      { type: 'talk', target: 'elena', count: 1, label: 'Speak with Harbor Master Elena' },
      { type: 'visit', target: 'obsidian_spire', count: 1, label: 'Reach Obsidian Spire' },
      { type: 'kill', target: 'kraken', count: 1, label: 'Defeat the Tidebound Kraken' },
      { type: 'collect', target: 'tide_shard', count: 1, label: 'Claim the Kraken\'s Tide Shard' },
      { type: 'talk', target: 'elena', count: 1, label: 'Return victorious to Elena' },
    ],
    rewards: { xp: 2200, gold: 1800, gems: 10, items: [{ id: 'kraken_tooth', qty: 1 }], rep: { navy: 20, merchants: 12, pirates: -10 } },
  },
  {
    id: 'q_heart', title: 'Heart of the Ocean', main: true, giver: 'elena', turnin: 'elena', requires: 'q_kraken',
    summary: 'With three Tide Shards, seek the Tide Altar on Elysian Fields — the legendary isle at the world\'s eastern edge.',
    offer: 'Three shards. Three old wounds healed. Now sail east beyond the maps to Elysian Fields and present them at the Tide Altar. Whatever the ocean gives you, captain, you have earned.',
    progress: 'Carry three Tide Shards to Elysian Fields, far east of here, and kneel at the Tide Altar in its ruins. Then come home and tell me what the ocean said.',
    complete: 'The Tide Amulet... so the old songs were not just songs. You are no longer merely a captain. You are the Tide Sovereign, and this harbor will remember your name forever.',
    objectives: [
      { type: 'talk', target: 'elena', count: 1, label: 'Speak with Harbor Master Elena' },
      { type: 'collect', target: 'tide_shard', count: 3, consume: true, label: 'Carry three Tide Shards' },
      { type: 'visit', target: 'elysian_fields', count: 1, label: 'Find Elysian Fields at the world\'s eastern edge' },
      { type: 'altar', target: 'tide_altar', count: 1, label: 'Present the shards at the Tide Altar' },
      { type: 'talk', target: 'elena', count: 1, label: 'Return to Elena as Tide Sovereign' },
    ],
    rewards: { xp: 3200, gold: 2500, gems: 15, items: [{ id: 'tide_amulet', qty: 1 }], title: 'Tide Sovereign', rep: { merchants: 30, navy: 20 } },
  },
  // ── Side quests ────────────────────────────────────────────────────────────
  {
    id: 's_fishing', title: 'The One That Got Away', side: true, giver: 'bram', turnin: 'bram', requires: null,
    summary: 'Tavern keeper Bram will pay for fresh fish — and lend you a rod to catch them.',
    offer: 'My grill is empty and my customers are getting rowdy. Catch me three fish from the harbor fishing spots and I will make it worth your while. Here, take my spare rod.',
    progress: 'Equip the rod, walk to a fishing spot at the water\'s edge, and press interact. Three catches should do it.',
    complete: 'Now that is a catch! Here, I grilled a couple for the road. The rest of the tavern will have to fight over the crumbs.',
    objectives: [
      { type: 'talk', target: 'bram', count: 1, label: 'Speak with Bram the tavern keeper' },
      { type: 'fish', target: 'any', count: 3, label: 'Catch fish at fishing spots' },
      { type: 'talk', target: 'bram', count: 1, label: 'Bring the catch to Bram' },
    ],
    grantOnAccept: [{ id: 'fishing_rod', qty: 1 }],
    rewards: { xp: 200, gold: 90, items: [{ id: 'cooked_fish', qty: 2 }, { id: 'rum', qty: 1 }], rep: { merchants: 3 } },
  },
  {
    id: 's_smith', title: 'Steel for the Forge', main: false, giver: 'gunnar', turnin: 'gunnar', requires: null,
    summary: 'Blacksmith Gunnar wants to see if you can smelt proper iron ingots.',
    offer: 'Any fool can swing a pick. Show me you can work a furnace: smelt two iron ingots, and I will share a smith\'s secret with you.',
    progress: 'Collect iron ore and coal from the rocks, then use the furnace beside the smithy to smelt two iron ingots.',
    complete: 'Clean bars, good colour. You have the touch. Take these ingots — you will need them sooner than you think.',
    objectives: [
      { type: 'talk', target: 'gunnar', count: 1, label: 'Speak with Blacksmith Gunnar' },
      { type: 'craft', target: 'iron_ingot', count: 2, label: 'Smelt Iron Ingots at a furnace' },
      { type: 'talk', target: 'gunnar', count: 1, label: 'Show Gunnar your work' },
    ],
    rewards: { xp: 260, gold: 140, items: [{ id: 'iron_ingot', qty: 3 }], rep: { merchants: 4 } },
  },
  {
    id: 's_pearl', title: 'Pearls for the Concord', side: true, giver: 'cassio', turnin: 'cassio', requires: null,
    summary: 'Cassio needs three sea pearls for a Concord auction.',
    offer: 'A pearl necklace for the governor\'s wife — three fine pearls, and I will pay handsomely. The southern atolls are thick with them.',
    progress: 'Pearls come from Coral Crawlers, chests, and the luxury of the southern shallows. Three should be enough.',
    complete: 'Flawless lustre! The Concord thanks you. Spend your coin wisely, captain.',
    objectives: [
      { type: 'talk', target: 'cassio', count: 1, label: 'Speak with Merchant Lord Cassio' },
      { type: 'collect', target: 'pearl', count: 3, consume: true, label: 'Gather Sea Pearls' },
      { type: 'talk', target: 'cassio', count: 1, label: 'Deliver the pearls to Cassio' },
    ],
    rewards: { xp: 300, gold: 320, rep: { merchants: 12 } },
  },
  {
    id: 's_hunter', title: 'Hunters of Thornwood', side: true, giver: 'rowan', turnin: 'rowan', requires: null,
    summary: 'Hunter Rowan wants the direwolf pack near Thornwood Reach thinned.',
    offer: 'The direwolves grow bold. Three of them have taken two goats and a fisherman\'s dog this week. Clear out three and I will make it worth your steel.',
    progress: 'The direwolves roam the forest beyond the palisade. They are fast — let them come to you and strike when they lunge.',
    complete: 'Three less shadows in the trees. The village owes you a warm fire and a full cup. Take these ingots for your trouble.',
    objectives: [
      { type: 'talk', target: 'rowan', count: 1, label: 'Speak with Hunter Rowan' },
      { type: 'kill', target: 'direwolf', count: 3, label: 'Defeat Direwolves in Thornwood Reach' },
      { type: 'talk', target: 'rowan', count: 1, label: 'Report to Rowan' },
    ],
    rewards: { xp: 420, gold: 260, items: [{ id: 'iron_ingot', qty: 4 }, { id: 'leather', qty: 3 }], rep: { merchants: 5 } },
  },
  {
    id: 's_treasure', title: 'X Marks the Spot', side: true, giver: 'old_salt', turnin: 'old_salt', requires: null,
    summary: 'Old Salt swears he has a map to a cache on Goldhook Cay. He is too old to dig it up himself.',
    offer: 'See this chart? I drew it myself, forty years back. There is a cache buried right here on Goldhook. My knees are done for — you dig it up and we split the haul.',
    progress: 'Use the treasure map in your pack to mark the dig site, follow the golden beacon, then interact with the disturbed sand to dig.',
    complete: 'Ha! It was real! Forty years I wondered. Keep the lion\'s share, captain — the story is payment enough for me.',
    objectives: [
      { type: 'talk', target: 'old_salt', count: 1, label: 'Speak with Old Salt' },
      { type: 'dig', target: 'any', count: 1, label: 'Use the map and dig up the buried cache' },
      { type: 'talk', target: 'old_salt', count: 1, label: 'Tell Old Salt what you found' },
    ],
    grantOnAccept: [{ id: 'treasure_map', qty: 1 }],
    rewards: { xp: 480, gold: 620, gems: 3, rep: { merchants: 4 } },
  },
  {
    id: 's_farmer', title: 'Sunpetal Harvest', side: true, giver: 'farmer_mae', turnin: 'farmer_mae', requires: null,
    summary: 'Farmer Mae needs help bringing in the sunpetal harvest.',
    offer: 'The sunpetals are blooming faster than my old back can keep up. Till the plots behind my farmhouse, plant these seeds, and bring in three blooms.',
    progress: 'Equip the hoe, interact with a farm plot to till it, plant the seeds, wait about half a minute for them to bloom, then harvest.',
    complete: 'Look at those petals! You have a farmer\'s hands, captain. Take some seed and water for the road.',
    objectives: [
      { type: 'talk', target: 'farmer_mae', count: 1, label: 'Speak with Farmer Mae' },
      { type: 'harvest', target: 'sunpetal', count: 3, label: 'Harvest Sunpetals from the farm plots' },
      { type: 'talk', target: 'farmer_mae', count: 1, label: 'Bring the harvest to Mae' },
    ],
    grantOnAccept: [{ id: 'hoe', qty: 1 }, { id: 'sunpetal_seeds', qty: 4 }],
    rewards: { xp: 320, gold: 240, items: [{ id: 'fresh_water', qty: 3 }, { id: 'sunpetal_seeds', qty: 4 }], rep: { merchants: 5 } },
  },
  {
    id: 's_ghost', title: 'Light in the Mist', side: true, giver: 'keeper_lyra', turnin: 'keeper_lyra', requires: null,
    summary: 'Keeper Lyra needs frost crystals to relight the mist lanterns of Mistveil.',
    offer: 'The mist lanterns are fading, and without them ships will break on our rocks. Frost crystals cling to the wraiths and the northern shore. Bring me three and I will see the lights burn blue again.',
    progress: 'Frost crystals come from Frost Wraiths, Mist Wisps and frozen rocks. Three should relight every lantern in the village.',
    complete: 'Beautiful. They shine like trapped stars. The lanterns will burn through the darkest fog now — and your name will be spoken kindly on this island.',
    objectives: [
      { type: 'talk', target: 'keeper_lyra', count: 1, label: 'Speak with Keeper Lyra' },
      { type: 'collect', target: 'frost_crystal', count: 3, consume: true, label: 'Collect Frost Crystals' },
      { type: 'talk', target: 'keeper_lyra', count: 1, label: 'Deliver the crystals to Lyra' },
    ],
    rewards: { xp: 480, gold: 380, gems: 3, items: [{ id: 'bandage', qty: 3 }], rep: { merchants: 5 } },
  },
];
export const QUEST_BY_ID = Object.fromEntries(QUESTS.map(q => [q.id, q]));

// ── Named NPCs ───────────────────────────────────────────────────────────────
export const NPCS = {
  elena: { id: 'elena', name: 'Harbor Master Elena', short: 'Elena', title: 'Harbor Master', role: 'harbor_master', island: 'port_aurora', place: 'dock', quests: ['q_ship', 'q_pirates', 'q_ledger', 'q_redbeard', 'q_kraken', 'q_heart'], colors: { coat: 0x24546b, shirt: 0xf0e6d2, pants: 0x2a2d36, skin: 0xd0a07d, hair: 0x6b3a22, hat: 'tricorn', hatColor: 0x1c3c50 }, greeting: 'Keep your boots dry and your charts dry, captain. What do you need?' },
  bram: { id: 'bram', name: 'Bram the Tavern Keeper', short: 'Bram', title: 'Tavern Keeper', role: 'tavern_keeper', island: 'port_aurora', place: 'tavern', shop: 'tavern', quests: ['s_fishing'], colors: { coat: 0x7a4b2b, shirt: 0xd8cdb9, pants: 0x3a332c, skin: 0xc8936f, beard: 0x5d3f2a, apron: true }, greeting: 'Welcome to the Salty Lantern! First mug is never free, but the advice is.' },
  rosa: { id: 'rosa', name: 'Rosa the Provisioner', short: 'Rosa', title: 'Provisioner', role: 'merchant', island: 'port_aurora', place: 'market', shop: 'general', quests: [], colors: { coat: 0x8b3d55, shirt: 0xf1e3c8, pants: 0x3b2c37, skin: 0xb97e5e, hair: 0x2f2320, hat: 'headscarf', hatColor: 0xe2b34a }, greeting: 'Fresh water, sharp steel, honest prices. Mostly honest.' },
  gunnar: { id: 'gunnar', name: 'Blacksmith Gunnar', short: 'Gunnar', title: 'Blacksmith', role: 'smith', island: 'port_aurora', place: 'smithy', shop: 'smith', quests: ['s_smith'], colors: { coat: 0x4a3a33, shirt: 0x9a5a3d, pants: 0x2e2a29, skin: 0xb98160, beard: 0x8f5a3b, apron: true }, greeting: 'Mind the sparks. If you want something folded, cut or forged, you have come to the right anvil.' },
  mira: { id: 'mira', name: 'Scholar Mirabel', short: 'Mirabel', title: 'Tide Scholar', role: 'scholar', island: 'port_aurora', place: 'plaza', quests: ['q_ruins'], colors: { coat: 0x5b4a8a, shirt: 0xe9e2d4, pants: 0x332c47, skin: 0xd9ad8c, hair: 0xcdbb9c, hat: 'hat', hatColor: 0x4a3b78 }, greeting: 'Oh! A new face. Do you know that the tide hums a different note on every island?' },
  milo: { id: 'milo', name: 'Shipwright Milo', short: 'Milo', title: 'Master Shipwright', role: 'shipwright', island: 'port_aurora', place: 'shipyard', shop: 'shipwright', quests: [], colors: { coat: 0x395b4e, shirt: 0xe8dcc6, pants: 0x3b3227, skin: 0xb9825f, hair: 0x6e4b2d, hat: 'bandana', hatColor: 0x2e4f43 }, greeting: 'Every plank has a purpose. Tell me what kind of ship you want to be standing on.' },
  cassio: { id: 'cassio', name: 'Merchant Lord Cassio', short: 'Cassio', title: 'Merchant Lord', role: 'merchant_lord', island: 'traders_rest', place: 'counting_house', shop: 'luxury', quests: ['s_pearl'], colors: { coat: 0x7a2e3c, shirt: 0xf3e8d2, pants: 0x2e2630, skin: 0xc7916f, hair: 0x30241f, hat: 'plumed', hatColor: 0x1f2633 }, greeting: 'Welcome to the counting house. Gold speaks every language; I speak several more.' },
  tessa: { id: 'tessa', name: 'Provisioner Tessa', short: 'Tessa', title: 'Provisioner', role: 'merchant', island: 'traders_rest', place: 'market', shop: 'general', quests: [], colors: { coat: 0xb0782e, shirt: 0xf4ead6, pants: 0x3c322b, skin: 0xd1a17f, hair: 0x9a6a3e, hat: 'headscarf', hatColor: 0x7a2e3c }, greeting: 'Everything you need for a long voyage, and a few things you merely want.' },
  old_salt: { id: 'old_salt', name: 'Old Salt', short: 'Old Salt', title: 'Retired Sailor', role: 'old_sailor', island: 'goldhook_cay', place: 'tavern', quests: ['s_treasure'], colors: { coat: 0x5a6a78, shirt: 0xd8cdb9, pants: 0x3a332c, skin: 0xa8795b, beard: 0xd8d4cc, hat: 'bandana', hatColor: 0x32485a }, greeting: 'Forty years at sea and the only thing I never lost was my stories. Pull up a barrel.' },
  rowan: { id: 'rowan', name: 'Hunter Rowan', short: 'Rowan', title: 'Village Hunter', role: 'hunter', island: 'thornwood_reach', place: 'camp', quests: ['s_hunter'], colors: { coat: 0x455334, shirt: 0xbaa98a, pants: 0x3b3328, skin: 0xc0906d, hair: 0x4b3626, hood: true }, greeting: 'Quiet. The trees are listening — and so are the wolves.' },
  farmer_mae: { id: 'farmer_mae', name: 'Farmer Mae', short: 'Mae', title: 'Sunpetal Farmer', role: 'farmer', island: 'sunpetal_meadows', place: 'farm', shop: 'produce', quests: ['s_farmer'], colors: { coat: 0x7c8a3a, shirt: 0xf0e2c4, pants: 0x5a4630, skin: 0xc99a79, hair: 0x8e5a2f, hat: 'straw', hatColor: 0xe3c36c }, greeting: 'Morning! Mind the flowerbeds — or better yet, lend a hand in them.' },
  keeper_lyra: { id: 'keeper_lyra', name: 'Keeper Lyra', short: 'Lyra', title: 'Lighthouse Keeper', role: 'lorekeeper', island: 'mistveil_isle', place: 'lighthouse', quests: ['s_ghost'], colors: { coat: 0x31546b, shirt: 0xe8e2d4, pants: 0x2d3540, skin: 0xd2a888, hair: 0xcfd8de, hat: 'hood', hatColor: 0x31546b }, greeting: 'The lanterns are fading, and the mist is hungry. You are either brave or lost.' },
};

export const NAME_POOLS = {
  male: ['Aldo', 'Bram', 'Cato', 'Dorian', 'Elias', 'Finn', 'Gideon', 'Hector', 'Ivo', 'Jorah', 'Kael', 'Lucian', 'Marlow', 'Nico', 'Orrin', 'Pike', 'Quin', 'Rafe', 'Silas', 'Tobias', 'Ulric', 'Vane', 'Willem', 'Yorick'],
  female: ['Ada', 'Bess', 'Celia', 'Dara', 'Esme', 'Freya', 'Greta', 'Hana', 'Ines', 'Jora', 'Kira', 'Lena', 'Mara', 'Nell', 'Orla', 'Pia', 'Quilla', 'Rhea', 'Sena', 'Talia', 'Uma', 'Vera', 'Wren', 'Yara'],
  roles: {
    general: { titles: { merchant: ['Provisioner', 'Trader', 'Shopkeeper'], tavern_keeper: ['Tavern Keeper', 'Innkeeper'], shipwright: ['Shipwright', 'Boatwright'], lorekeeper: ['Island Elder', 'Storyteller', 'Keeper'], villager: ['Villager', 'Fisher', 'Sailor'], guard: ['Harbor Guard', 'Watchman'] }, shops: { merchant: 'general', tavern_keeper: 'tavern', shipwright: 'shipwright' } },
    jungle: { titles: { merchant: ['Pearl Trader', 'Herbalist'], tavern_keeper: ['Longhouse Keeper'], shipwright: ['Canoe Builder'], lorekeeper: ['Village Elder', 'Storyteller'], villager: ['Diver', 'Hunter'], guard: ['Village Watch'] }, shops: { merchant: 'general', tavern_keeper: 'tavern' } },
    arctic: { titles: { merchant: ['Whaling Supplier', 'Fur Trader'], tavern_keeper: ['Longhouse Host'], shipwright: ['Ice Shipwright'], lorekeeper: ['Rune Keeper'], villager: ['Whaler', 'Trapper'], guard: ['Naval Watch'] }, shops: { merchant: 'general', tavern_keeper: 'tavern', shipwright: 'shipwright' } },
    volcanic: { titles: { merchant: ['Ember Trader', 'Ore Broker'], tavern_keeper: ['Forge Taproom Keeper'], shipwright: ['Iron Shipwright'], lorekeeper: ['Ember Priest'], villager: ['Smith', 'Miner'], guard: ['Forge Guard'] }, shops: { merchant: 'general', tavern_keeper: 'tavern', shipwright: 'shipwright' } },
    desert: { titles: { merchant: ['Water Seller', 'Spice Trader'], tavern_keeper: ['Oasis Host'], shipwright: ['Dhow Builder'], lorekeeper: ['Keeper of Names'], villager: ['Date Farmer', 'Dune Guide'], guard: ['Oasis Watch'] }, shops: { merchant: 'general', tavern_keeper: 'tavern', shipwright: 'shipwright' } },
    swamp: { titles: { merchant: ['Root Trader', 'Swamp Peddler'], tavern_keeper: ['Stilt Tavern Keeper'], shipwright: ['Skiff Builder'], lorekeeper: ['Marsh Witch'], villager: ['Reed Cutter', 'Frog Catcher'], guard: ['Smuggler Lookout'] }, shops: { merchant: 'general', tavern_keeper: 'tavern' } },
    tropical: { titles: { merchant: ['Shell Trader', 'Fruit Seller'], tavern_keeper: ['Beach Bar Keeper'], shipwright: ['Catamaran Builder'], lorekeeper: ['Island Elder'], villager: ['Fisher', 'Pearl Diver'], guard: ['Harbor Watch'] }, shops: { merchant: 'general', tavern_keeper: 'tavern', shipwright: 'shipwright' } },
    forest: { titles: { merchant: ['Herbalist', 'Fur Trader'], tavern_keeper: ['Timber Lodge Keeper'], shipwright: ['Timber Shipwright'], lorekeeper: ['Forest Warden', 'Storyteller'], villager: ['Woodcutter', 'Trapper'], guard: ['Palisade Guard'] }, shops: { merchant: 'general', tavern_keeper: 'tavern', shipwright: 'shipwright' } },
    rocky: { titles: { merchant: ['Chandler', 'Iron Trader'], tavern_keeper: ['Dockside Tavern Keeper'], shipwright: ['Admiralty Shipwright'], lorekeeper: ['Old Chronicler'], villager: ['Dockhand', 'Quarryman'], guard: ['Fortress Guard'] }, shops: { merchant: 'general', tavern_keeper: 'tavern', shipwright: 'shipwright' } },
    mist: { titles: { merchant: ['Lantern Seller', 'Herbalist'], tavern_keeper: ['Mist Inn Keeper'], shipwright: ['Mist Shipwright'], lorekeeper: ['Keeper of Lanterns'], villager: ['Lamp Lighter', 'Fisher'], guard: ['Watchman'] }, shops: { merchant: 'general', tavern_keeper: 'tavern' } },
    enchanted: { titles: { merchant: ['Moon Trader', 'Dream Herbalist'], tavern_keeper: ['Hollow Inn Keeper'], shipwright: ['Moonwood Shipwright'], lorekeeper: ['Star Reader'], villager: ['Mushroom Forager', 'Lamp Lighter'], guard: ['Circle Warden'] }, shops: { merchant: 'general', tavern_keeper: 'tavern' } },
    meadow: { titles: { merchant: ['Seed Seller', 'Produce Trader'], tavern_keeper: ['Harvest Inn Keeper'], shipwright: ['River Shipwright'], lorekeeper: ['Old Storyteller'], villager: ['Farmer', 'Beekeeper'], guard: ['Village Watch'] }, shops: { merchant: 'general', tavern_keeper: 'tavern' } },
    savanna: { titles: { merchant: ['Spice Trader', 'Hide Trader'], tavern_keeper: ['Caravanserai Keeper'], shipwright: ['Dhow Shipwright'], lorekeeper: ['Griot', 'Elder'], villager: ['Herder', 'Ivory Carver'], guard: ['Town Watch'] }, shops: { merchant: 'general', tavern_keeper: 'tavern' } },
    celestial: { titles: { merchant: ['Relic Keeper'], tavern_keeper: ['Pilgrim Host'], shipwright: ['Temple Shipwright'], lorekeeper: ['Oracle'], villager: ['Pilgrim'], guard: ['Temple Guardian'] }, shops: {} },
  },
};

// ── Shops ───────────────────────────────────────────────────────────────────
// price.currency: gold (default), gems or doubloons. sellMod is what the merchant pays vs. item value.
export const SHOPS = {
  general: {
    name: 'Provisioner', keeper: 'General Goods', sellMod: 0.55,
    stock: [
      { id: 'fresh_water', price: 12 }, { id: 'cooked_fish', price: 24 }, { id: 'coconut', price: 8 }, { id: 'berry', price: 6 }, { id: 'bandage', price: 34 },
      { id: 'herb', price: 12 }, { id: 'cloth', price: 16 }, { id: 'wood', price: 9 }, { id: 'stone', price: 7 }, { id: 'coal', price: 15 },
      { id: 'flint_axe', price: 70 }, { id: 'fishing_rod', price: 85 }, { id: 'hoe', price: 55 }, { id: 'sunpetal_seeds', price: 12 },
      { id: 'campfire_kit', price: 48 }, { id: 'repair_kit', price: 150 }, { id: 'treasure_map', price: 320 },
    ],
  },
  tavern: {
    name: 'Tavern', keeper: 'The Salty Lantern', sellMod: 0.5,
    stock: [
      { id: 'rum', price: 20 }, { id: 'fresh_water', price: 10 }, { id: 'cooked_fish', price: 22 }, { id: 'cooked_meat', price: 30 },
      { id: 'berry', price: 5 }, { id: 'bandage', price: 30 }, { id: 'coconut', price: 7 }, { id: 'sunpetal_seeds', price: 10 },
    ],
  },
  produce: {
    name: 'Mae\'s Farm Stall', keeper: 'Farm Produce', sellMod: 0.6,
    stock: [
      { id: 'sunpetal_seeds', price: 8 }, { id: 'sunpetal', price: 24 }, { id: 'wheat', price: 8 }, { id: 'berry', price: 4 }, { id: 'coconut', price: 6 },
      { id: 'fresh_water', price: 8 }, { id: 'cooked_meat', price: 26 }, { id: 'hoe', price: 45 }, { id: 'cloth', price: 12 }, { id: 'leather', price: 18 },
    ],
  },
  smith: {
    name: 'Gunnar\'s Forge', keeper: 'Weapons & Armour', sellMod: 0.55,
    stock: [
      { id: 'sailor_cutlass', price: 240 }, { id: 'privateer_saber', price: 720 }, { id: 'sailor_tunic', price: 140 }, { id: 'iron_pickaxe', price: 280 },
      { id: 'iron_axe', price: 260 }, { id: 'iron_ingot', price: 48 }, { id: 'coal', price: 14 }, { id: 'iron_ore', price: 20 }, { id: 'wood', price: 9 },
      { id: 'repair_kit', price: 150 }, { id: 'flamebrand', price: 9800 }, { id: 'ember_mail', price: 7200, currency: 'gems', qtyGems: 24 },
    ],
  },
  luxury: {
    name: 'Concord Counting House', keeper: 'Rare Imports & Curiosities', sellMod: 0.7,
    stock: [
      { id: 'gale_fruit', price: 14, currency: 'gems', limited: 'gale_fruit' }, { id: 'flame_fruit', price: 22, currency: 'gems', limited: 'flame_fruit' },
      { id: 'thunder_fruit', price: 30, currency: 'gems', limited: 'thunder_fruit' }, { id: 'iron_fruit', price: 10, currency: 'gems', limited: 'iron_fruit' },
      { id: 'treasure_map', price: 260 }, { id: 'corsair_coat', price: 1600 }, { id: 'pearl', price: 70 },
      { id: 'frost_crystal', price: 52 }, { id: 'obsidian', price: 34 }, { id: 'privateer_saber', price: 560 }, { id: 'fresh_water', price: 15 },
      { id: 'cooked_meat', price: 34 }, { id: 'bandage', price: 38 }, { id: 'lucky_charm', price: 420 },
    ],
  },
  shipwright: {
    name: 'Shipwright\'s Stores', keeper: 'Hull, Sail & Timber', sellMod: 0.5,
    stock: [
      { id: 'ship_plank', price: 62 }, { id: 'repair_kit', price: 155 }, { id: 'iron_ingot', price: 44 }, { id: 'cloth', price: 14 }, { id: 'wood', price: 9 },
      { id: 'coal', price: 14 }, { id: 'sailor_cutlass', price: 250 },
    ],
  },
  sea_trade: {
    name: 'Merchant Ship', keeper: 'Sea Trade', sellMod: 0.55,
    stock: [
      { id: 'fresh_water', price: 18 }, { id: 'cooked_fish', price: 34 }, { id: 'bandage', price: 48 }, { id: 'herb', price: 18 }, { id: 'cloth', price: 22 },
      { id: 'ship_plank', price: 75 }, { id: 'iron_ingot', price: 58 }, { id: 'pearl', price: 88 }, { id: 'frost_crystal', price: 65 }, { id: 'sunpetal_seeds', price: 16 },
      { id: 'treasure_map', price: 420 }, { id: 'tide_fruit', price: 16, currency: 'gems', limited: 'tide_fruit' },
    ],
  },
};

// ── NPC ship classes ─────────────────────────────────────────────────────────
export const NPC_SHIP_FACTIONS = {
  merchant: { name: 'Merchant', names: ['Golden Gull', 'Spice Maiden', 'Fair Ledger', 'Dawn Trader', 'Silver Scales', 'Amber Breeze'], speed: 16, hp: 210, dmg: 13, reload: 2.4, turn: 0.55, colors: { hull: 0x7a5634, hull2: 0x4d3522, trim: 0xe0bb6a, sail: 0xf2e8cb, stripe: 0x2f8a8c }, masts: 2 },
  navy: { name: 'Royal Navy', names: ['HMS Resolute', 'HMS Valor', 'HMS Dauntless', 'HMS Tempest', 'HMS Crown', 'HMS Vigil'], speed: 23, hp: 320, dmg: 27, reload: 1.9, turn: 0.7, colors: { hull: 0x1f3354, hull2: 0x122036, trim: 0xe2c171, sail: 0xf5f6f2, stripe: 0x2f63b0 }, masts: 3 },
  pirate: { name: 'Black Tide', names: ['Black Tide', 'Crimson Wake', 'Salt Reaper', 'Dread Gull', 'Broken Oath', 'Red Rum', 'Night Fangs'], speed: 22, hp: 260, dmg: 24, reload: 1.8, turn: 0.8, colors: { hull: 0x4b2424, hull2: 0x281414, trim: 0x9e8a6a, sail: 0x2c262d, stripe: 0xb42727 }, masts: 2 },
};

// NPC small talk & lore
export const LORE_LINES = [
  'The sea keeps every promise — just not always the one you wanted.',
  'They say a devil fruit tastes like the worst mistake you ever made. The power is worth it.',
  'A good captain knows the tide. A great one knows when to stay in port.',
  'Redbeard\'s cannons can be heard three islands away on a still night.',
  'The Concord prices rise with the tide — bring pearls or don\'t bother haggling.',
  'No map shows Elysian Fields twice in the same place. Or so the old pilots swear.',
];
