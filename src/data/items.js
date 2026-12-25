// Every item is real, obtainable, and wired into inventory / crafting / loot / shops.
const R = (id, name, icon, desc, value, extra = {}) => ({ id, name, type: 'resource', icon, rarity: 'common', desc, value, stack: 99, ...extra });

export const ITEMS = {
  // ── Resources ─────────────────────────────────────────────────────────────
  wood: R('wood', 'Oak Timber', 'tree', 'Sturdy timber for building, crafting and campfires.', 4),
  driftwood: R('driftwood', 'Driftwood', 'log', 'Sun-bleached wood washed up on the tide line. Elena needs plenty.', 3),
  stone: R('stone', 'Rough Stone', 'rock', 'Common stone, handy for tools and fire rings.', 3),
  gold_ore: R('gold_ore', 'Gold Ore', 'ore', 'Bright yellow ore veined with raw gold. Sells well to any merchant.', 26, { rarity: 'uncommon' }),
  iron_ore: R('iron_ore', 'Iron Ore', 'ore', 'Red-veined ore. Smelt it into ingots at a furnace.', 10),
  iron_ingot: R('iron_ingot', 'Iron Ingot', 'ingot', 'A clean bar of smelted iron for weapons, tools and ships.', 28),
  coal: R('coal', 'Coal', 'coal', 'Burns hot enough to smelt ore.', 8),
  obsidian: R('obsidian', 'Obsidian', 'obsidian', 'Volcanic glass, sharper than steel and prized by master smiths.', 24),
  pearl: R('pearl', 'Sea Pearl', 'pearl', 'A lustrous pearl from the southern shallows.', 45),
  frost_crystal: R('frost_crystal', 'Frost Crystal', 'crystal', 'A shard of ice that never melts.', 35),
  sulfur: R('sulfur', 'Sulfur', 'sulfur', 'Yellow volcanic crystal used in alchemy and gunpowder.', 14),
  cloth: R('cloth', 'Bolts of Cloth', 'cloth', 'Woven canvas and linen for sails and clothing.', 9),
  leather: R('leather', 'Cured Leather', 'leather', 'Tough hide, valued by tailors and armourers.', 14),
  herb: R('herb', 'Healing Herb', 'herb', 'Bitter leaves with genuine restorative power.', 6),
  berry: R('berry', 'Wild Berries', 'berry', 'Sweet forest berries. Restores a little hunger and thirst.', 4, { type: 'food', hunger: 7, thirst: 4, stack: 99 }),
  coconut: R('coconut', 'Coconut', 'coconut', 'Crack it open for sweet water and a mouthful of food.', 5, { type: 'food', hunger: 9, thirst: 16, stack: 99 }),
  wheat: R('wheat', 'Golden Wheat', 'wheat', 'A sheaf of sun-ripened wheat.', 6),
  sunpetal: R('sunpetal', 'Sunpetal Bloom', 'flower', 'A radiant golden flower; the pride of Sunpetal Meadows.', 18, { type: 'resource' }),
  // ── Food & Drink ──────────────────────────────────────────────────────────
  raw_fish: R('raw_fish', 'Raw Fish', 'fish', 'Edible in a pinch. Cook it over a campfire for far more sustenance.', 6, { type: 'food', hunger: 8, hp: -2, stack: 99 }),
  cooked_fish: R('cooked_fish', 'Grilled Fish', 'fish', 'Flaky, golden and filling. A sailor\'s staple.', 16, { type: 'food', hunger: 34, thirst: 4, hp: 8, stack: 99 }),
  raw_meat: R('raw_meat', 'Raw Meat', 'meat', 'Fresh game. Cook it before eating.', 8, { type: 'food', hunger: 10, hp: -3, stack: 99 }),
  cooked_meat: R('cooked_meat', 'Roast Haunch', 'meat', 'Hearty roasted meat that restores health and hunger.', 22, { type: 'food', hunger: 48, thirst: 2, hp: 16, stack: 99 }),
  fresh_water: R('fresh_water', 'Fresh Water Flask', 'drop', 'Clean drinking water. Refill at taverns and campfires.', 8, { type: 'drink', thirst: 42, stack: 99 }),
  rum: R('rum', 'Spiced Rum', 'bottle', 'Warms the belly. Restores thirst and stamina, slightly blurs the horizon.', 16, { type: 'drink', thirst: 20, stamina: 30, hp: 4, stack: 99 }),
  bandage: R('bandage', 'Healing Poultice', 'bandage', 'Herbs wrapped in clean cloth. Restores 38 health.', 24, { type: 'heal', hp: 38, stack: 99 }),
  // ── Weapons ───────────────────────────────────────────────────────────────
  rusty_cutlass: { id: 'rusty_cutlass', name: 'Rusty Cutlass', type: 'weapon', icon: 'sword', rarity: 'common', desc: 'A notched blade pulled from the surf. Better than bare knuckles.', value: 18, stack: 1, dmg: 8 },
  sailor_cutlass: { id: 'sailor_cutlass', name: 'Sailor\'s Cutlass', type: 'weapon', icon: 'sword', rarity: 'uncommon', desc: 'Balanced steel issued to trusted crew. +14 damage.', value: 110, stack: 1, dmg: 14 },
  privateer_saber: { id: 'privateer_saber', name: 'Privateer Saber', type: 'weapon', icon: 'sword', rarity: 'rare', desc: 'A cavalry guard and fullered blade. +23 damage.', value: 340, stack: 1, dmg: 23 },
  corsair_blade: { id: 'corsair_blade', name: 'Corsair Blade', type: 'weapon', icon: 'sword', rarity: 'epic', desc: 'Forged for a pirate lord, perfectly balanced. +34 damage.', value: 950, stack: 1, dmg: 34 },
  admiral_rapier: { id: 'admiral_rapier', name: 'Admiral\'s Rapier', type: 'weapon', icon: 'sword', rarity: 'epic', desc: 'Thin, gleaming and deadly. +40 damage.', value: 1400, stack: 1, dmg: 40 },
  flamebrand: { id: 'flamebrand', name: 'Flamebrand', type: 'weapon', icon: 'flame', rarity: 'legendary', desc: 'A molten blade that leaves embers in its wake. +48 damage and searing strikes.', value: 3200, stack: 1, dmg: 48, burn: true },
  kraken_cleaver: { id: 'kraken_cleaver', name: 'Kraken\'s Cleaver', type: 'weapon', icon: 'sword', rarity: 'legendary', desc: 'A barnacle-crusted monster of a blade. +60 damage.', value: 5000, stack: 1, dmg: 60 },
  // ── Clothing & Armour ─────────────────────────────────────────────────────
  castaway_rags: { id: 'castaway_rags', name: 'Castaway Rags', type: 'armor', icon: 'shirt', rarity: 'common', desc: 'Torn sailcloth. Offers almost no protection.', value: 2, stack: 1, armor: 0 },
  sailor_tunic: { id: 'sailor_tunic', name: 'Sailor\'s Tunic', type: 'armor', icon: 'shirt', rarity: 'common', desc: 'A sturdy navy-blue tunic. +4 armour.', value: 70, stack: 1, armor: 4 },
  corsair_coat: { id: 'corsair_coat', name: 'Corsair\'s Coat', type: 'armor', icon: 'shirt', rarity: 'rare', desc: 'Waxed longcoat with leather pauldrons. +11 armour.', value: 420, stack: 1, armor: 11 },
  admiral_coat: { id: 'admiral_coat', name: 'Admiral\'s Greatcoat', type: 'armor', icon: 'shirt', rarity: 'epic', desc: 'Gold-braided navy wool over a steel cuirass. +19 armour.', value: 1500, stack: 1, armor: 19 },
  ember_mail: { id: 'ember_mail', name: 'Emberforged Mail', type: 'armor', icon: 'shield', rarity: 'legendary', desc: 'Obsidian-steel rings that glow faintly. +27 armour.', value: 3600, stack: 1, armor: 27 },
  // ── Tools ─────────────────────────────────────────────────────────────────
  flint_axe: { id: 'flint_axe', name: 'Flint Hatchet', type: 'tool', tool: 'axe', icon: 'axe', rarity: 'common', desc: 'Fells trees faster and yields more timber.', value: 45, stack: 1, power: 2 },
  iron_axe: { id: 'iron_axe', name: 'Iron Woodaxe', type: 'tool', tool: 'axe', icon: 'axe', rarity: 'uncommon', desc: 'A heavy felling axe. +3 timber per tree.', value: 190, stack: 1, power: 3 },
  iron_pickaxe: { id: 'iron_pickaxe', name: 'Iron Pickaxe', type: 'tool', tool: 'pickaxe', icon: 'pickaxe', rarity: 'uncommon', desc: 'Breaks rock and ore veins efficiently. +3 ore per node.', value: 220, stack: 1, power: 3 },
  fishing_rod: { id: 'fishing_rod', name: 'Fishing Rod', type: 'tool', tool: 'rod', icon: 'fish', rarity: 'common', desc: 'Necessary for catching fish at fishing spots.', value: 60, stack: 1, power: 1 },
  hoe: { id: 'hoe', name: 'Farmer\'s Hoe', type: 'tool', tool: 'hoe', icon: 'hoe', rarity: 'common', desc: 'Tills farm plots so seeds can be planted.', value: 35, stack: 1, power: 1 },
  // ── Trinkets ──────────────────────────────────────────────────────────────
  lucky_charm: { id: 'lucky_charm', name: 'Lucky Charm', type: 'trinket', icon: 'star', rarity: 'rare', desc: 'A pearl-and-cloth charm. +10% better loot and +10 max health.', value: 260, stack: 1, hp: 10, luck: 0.1 },
  tide_amulet: { id: 'tide_amulet', name: 'Tide Amulet', type: 'trinket', icon: 'anchor', rarity: 'legendary', desc: 'The heart of the ocean, worn at the throat. +45 health, +20% ship speed.', value: 8000, stack: 1, hp: 45, shipSpeed: 0.2 },
  kraken_tooth: { id: 'kraken_tooth', name: 'Kraken Tooth', type: 'trinket', icon: 'skull', rarity: 'epic', desc: 'A jagged trophy. +12 melee damage.', value: 1500, stack: 1, dmg: 12 },
  // ── Materials & consumables for ships/crafting ────────────────────────────
  ship_plank: R('ship_plank', 'Ship-Grade Plank', 'plank', 'Tarred oak plank, ready for a shipwright\'s yard.', 40),
  repair_kit: R('repair_kit', 'Ship Repair Kit', 'hammer', 'Use from the inventory to patch your ship\'s hull by 35%.', 90, { type: 'shiprepair', repair: 0.35 }),
  campfire_kit: R('campfire_kit', 'Campfire Kit', 'campfire', 'Use to place a crackling campfire anywhere on solid ground.', 30, { type: 'placeable', place: 'campfire' }),
  sunpetal_seeds: { id: 'sunpetal_seeds', name: 'Sunpetal Seeds', type: 'seed', icon: 'flower', rarity: 'common', desc: 'Plant in a tilled farm plot. Grows in about 30 seconds.', value: 8, stack: 99, crop: 'sunpetal' },
  // ── Quest & treasure items ────────────────────────────────────────────────
  pirate_bandana: { id: 'pirate_bandana', name: 'Black Tide Bandana', type: 'quest', icon: 'bandana', rarity: 'uncommon', desc: 'Proof of a pirate raider defeated. Elena wants to see them.', value: 12, stack: 99 },
  merchants_ledger: { id: 'merchants_ledger', name: 'Sealed Merchant Ledger', type: 'quest', icon: 'book', rarity: 'rare', desc: 'A wax-sealed ledger for Merchant Lord Cassio in Traders\' Rest.', value: 0, stack: 1, noSell: true },
  cargo_manifest: { id: 'cargo_manifest', name: 'Concord Cargo Manifest', type: 'quest', icon: 'scroll', rarity: 'rare', desc: 'Proof of delivery for the Free Merchant Concord.', value: 0, stack: 1, noSell: true },
  tide_shard: { id: 'tide_shard', name: 'Tide Shard', type: 'quest', icon: 'crystal', rarity: 'legendary', desc: 'A resonant fragment of the ocean\'s heart. Three are needed at the Tide Altar.', value: 500, stack: 10 },
  treasure_map: { id: 'treasure_map', name: 'Weathered Treasure Map', type: 'map', icon: 'map', rarity: 'rare', desc: 'Use (double-click or Use button) to mark a buried cache on the nearest land.', value: 120, stack: 10 },
  // ── Ships (recipes for the shipwright) ────────────────────────────────────
  sloop_blueprint: { id: 'sloop_blueprint', name: 'Sloop Blueprint: Little Gull', type: 'ship', icon: 'ship', rarity: 'common', desc: 'Plans for a nimble one-masted sloop. Fast enough to outrun trouble.', value: 0, stack: 1, ship: 'sloop', noSell: true },
  schooner_blueprint: { id: 'schooner_blueprint', name: 'Schooner Blueprint: Wave Dancer', type: 'ship', icon: 'ship', rarity: 'uncommon', desc: 'Plans for a two-masted schooner with a proud spread of canvas.', value: 0, stack: 1, ship: 'schooner', noSell: true },
  frigate_blueprint: { id: 'frigate_blueprint', name: 'Frigate Blueprint: Sovereign Tide', type: 'ship', icon: 'ship', rarity: 'rare', desc: 'Plans for a three-masted navy frigate with a devastating broadside.', value: 0, stack: 1, ship: 'frigate', noSell: true },
  galleon_blueprint: { id: 'galleon_blueprint', name: 'Galleon Blueprint: Leviathan\'s Bane', type: 'ship', icon: 'ship', rarity: 'legendary', desc: 'Plans for a floating fortress built to hunt krakens.', value: 0, stack: 1, ship: 'galleon', noSell: true },
};

// ── Devil Fruits ────────────────────────────────────────────────────────────
// Using a fruit consumes it and permanently awakens its power.
export const FRUITS = {
  gale_fruit: { id: 'gale_fruit', name: 'Gale-Gale Fruit', type: 'fruit', icon: 'fruit', rarity: 'epic', desc: 'Awakens the wind: +20% movement speed and halved sprint stamina cost.', value: 2400, stack: 1, power: 'gale', color: '#58d6b1' },
  flame_fruit: { id: 'flame_fruit', name: 'Flame-Flame Fruit', type: 'fruit', icon: 'fruit', rarity: 'epic', desc: 'Awakens fire: +9 melee damage and your strikes ignite enemies.', value: 2600, stack: 1, power: 'flame', color: '#ff7a3d' },
  iron_fruit: { id: 'iron_fruit', name: 'Iron-Iron Fruit', type: 'fruit', icon: 'fruit', rarity: 'epic', desc: 'Awakens living steel: +35 maximum health and +5 armour.', value: 2500, stack: 1, power: 'iron', color: '#98a6b8' },
  tide_fruit: { id: 'tide_fruit', name: 'Tide-Tide Fruit', type: 'fruit', icon: 'fruit', rarity: 'legendary', desc: 'Awakens the deep: +25 stamina and +12% ship speed.', value: 3200, stack: 1, power: 'tide', color: '#3d9be9' },
  thunder_fruit: { id: 'thunder_fruit', name: 'Thunder-Thunder Fruit', type: 'fruit', icon: 'fruit', rarity: 'legendary', desc: 'Awakens lightning: 25% chance to chain 22 bonus lightning damage on hit.', value: 3400, stack: 1, power: 'thunder', color: '#f5d84a' },
};
export const FRUIT_IDS = Object.keys(FRUITS);
Object.assign(ITEMS, FRUITS);

export const RARITY = {
  common: { label: 'Common', color: '#c8d2dc' },
  uncommon: { label: 'Uncommon', color: '#69d68a' },
  rare: { label: 'Rare', color: '#59a9ff' },
  epic: { label: 'Epic', color: '#c47cff' },
  legendary: { label: 'Legendary', color: '#ffbf4d' },
};

export const ITEM_CATEGORIES = { weapon: 'Weapons', armor: 'Clothing', tool: 'Tools', trinket: 'Trinkets', fruit: 'Devil Fruits', food: 'Food', drink: 'Drinks', heal: 'Remedies', map: 'Maps', ship: 'Ship Plans', seed: 'Seeds' };

export const EQUIP_SLOTS = [
  { key: 'weapon', label: 'Weapon', accepts: ['weapon'] },
  { key: 'armor', label: 'Clothing', accepts: ['armor'] },
  { key: 'tool', label: 'Tool', accepts: ['tool'] },
  { key: 'trinket', label: 'Trinket', accepts: ['trinket'] },
];

export function item(id) { return ITEMS[id]; }
