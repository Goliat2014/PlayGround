export const TREASURE_GOAL = 9;
export const WORLD_KM = 60;

export const state = {
  gold: 80,
  found: 0,
  hp: 100,
  maxHp: 100,
  iron: 2,
  wood: 4,
  bounty: 0,
  tipsy: 0,
  armorTier: 0,
  bladeTier: 0,
  hasMap: false,
  hasCompass: false,
  hasFruit: false,
  hasShip: false,
  shipName: 'MS Freiheit',
  shipTier: 0,
  shipHp: 100,
  shipMaxHp: 100,
  visited: {},
  won: false,
  // --- Anime-RPG extension ---
  name: 'Käpt\'n Sturm',
  appearance: { skin: 0xc58a5d, tunic: 0x274f66, bandana: 0x9c3030, hair: 0x2e2927 },
  weapon: 'saber',
  fightingStyle: 'swordsman',
  crew: [],
  devilFruit: null,
  fruitsFound: {},
  bosses: {},
  questsDone: [],
  // --- Survival-Modus & Bauen ---
  placedBuilds: 0,
  survival: {
    active: false,
    wave: 0,
    score: 0,
    time: 0,
    kills: 0,
    hunger: 100,
    thirst: 100,
    nextWaveIn: 6,
    inWave: false,
    bestWave: 0,
    bestScore: 0
  }
};

export const WEAPONS = {
  saber: { name: 'Säbel', icon: '⚔️', dmg: 0, reach: 0, cooldown: 1, blade: 0xcbd7d5, scale: 1 },
  katana: { name: 'Katana', icon: '🗡️', dmg: 1, reach: 0.7, cooldown: 1, blade: 0xe6f5ff, scale: 1.12 },
  axe: { name: 'Kriegsaxt', icon: '🪓', dmg: 2, reach: 0.25, cooldown: 1.15, blade: 0xb9c0c2, scale: 1.05 },
  twin: { name: 'Doppelklingen', icon: '⚔️', dmg: 0, reach: 0.35, cooldown: 0.8, blade: 0xf1d98b, scale: 0.95 }
};

export const FIGHTING_STYLES = {
  swordsman: { name: 'Schwertkünstler', icon: '⚔️', desc: '+1 Schaden und +0.6 m Reichweite mit der Waffe.' },
  brawler: { name: 'Faustkämpfer', icon: '👊', desc: '25 % schnellerer Angriff und Flächenschlag mit Rückstoß.' },
  marksman: { name: 'Scharfschütze', icon: '🔫', desc: 'Dein Angriff trifft zusätzlich Gegner aus der Ferne.' }
};

export const SHIP_UPGRADES = [
  { tier: 1, name: 'Verstärkter Rumpf', icon: '🛠️', gold: 140, wood: 8, iron: 3, speed: 1.15, cannon: 1,
    desc: '+15 % Segeltempo und stärkere Breitseiten.' },
  { tier: 2, name: 'Sturmsegel', icon: '⛵', gold: 260, wood: 14, iron: 6, speed: 1.3, cannon: 2,
    desc: '+30 % Segeltempo, +1 Kanonenschaden, goldene Segel.' },
  { tier: 3, name: 'Königskaravelle', icon: '👑', gold: 450, wood: 20, iron: 10, speed: 1.45, cannon: 3,
    desc: '+45 % Segeltempo, +2 Kanonenschaden, königliche Takelage.' }
];

export const BOUNTY_RANKS = [
  { min: 0, name: 'Unbekannter Pirat' },
  { min: 120, name: 'Kleiner Fisch' },
  { min: 300, name: 'Gefürchteter Kapitän' },
  { min: 600, name: 'Supernova' },
  { min: 1000, name: 'Samurai der Meere' },
  { min: 1600, name: 'Kaiser der Meere' },
  { min: 2400, name: 'König der Piraten' }
];

export function bountyRank(value = state.bounty) {
  let rank = BOUNTY_RANKS[0];
  for (const r of BOUNTY_RANKS) if (value >= r.min) rank = r;
  return rank;
}

export const ARMORS = [
  { name: 'Keine Rüstung', label: 'Keine', points: 0, reduction: 0 },
  { name: 'Seemannsrüstung', label: 'Seemannsrüstung', points: 25, reduction: 0.25 },
  { name: 'Kapitänsrüstung', label: 'Kapitänsrüstung', points: 55, reduction: 0.45 }
];

export const SHOP_ITEMS = [
  {
    id: 'proviant', icon: '🍖', name: 'Proviantpaket', price: 20, heal: 40, food: 35, drink: 10,
    desc: 'Herzhaftes Brot und Fleisch. Heilt sofort 40 LP und stillt Hunger & Durst.'
  },
  {
    id: 'erz', icon: '⛏️', name: 'Eisenerz', price: 25,
    desc: 'Werkstoff für Hilda in der Schmiede. +1 Eisenerz.'
  },
  {
    id: 'holz', icon: '🪵', name: 'Bauholz', price: 14,
    desc: 'Handfestes Plankenholz für die Werft. +1 Bauholz.'
  },
  {
    id: 'karte', icon: '🗺️', name: 'Schatzkarte', price: 45, once: 'hasMap',
    desc: 'Zeigt dir im HUD jederzeit Richtung und Entfernung zum nächsten Schatz.'
  },
  {
    id: 'kompass', icon: '🧭', name: 'Kompass der Meere', price: 90, once: 'hasCompass',
    desc: 'Du reist 15 % schneller über Land und durch die See.'
  },
  {
    id: 'frucht', icon: '🍈', name: 'Kraftfrucht', price: 180, once: 'hasFruit',
    desc: 'Saftige Riesenbeere: +25 max. LP und +1 Schaden bei jedem Hieb.'
  },
  {
    id: 'holzbundle', icon: '🪵', name: 'Bauholz-Bündel (5×)', price: 60,
    desc: 'Fünf Planken für Bauwerke und Werft. Spart 10 Dublonen gegenüber dem Einzelkauf.'
  },
  {
    id: 'erzbundle', icon: '⛏️', name: 'Eisenerz-Bündel (3×)', price: 65,
    desc: 'Drei Mal Eisenerz für Schmiede, Werft und Kanonentürme. Spart 10 Dublonen.'
  },
  {
    id: 'elixier', icon: '🧪', name: 'Seemanns-Elixier', price: 45, heal: 70, drink: 20,
    desc: 'Ein herber Sud, der sofort 70 Lebenspunkte wiederherstellt und den Durst löscht.'
  }
];

// Sell values at merchants for surplus building materials.
export const SELL_ITEMS = [
  { id: 'holz', icon: '🪵', name: 'Bauholz verkaufen', resource: 'wood', label: 'Bauholz', price: 7 },
  { id: 'erz', icon: '⛏️', name: 'Eisenerz verkaufen', resource: 'iron', label: 'Eisenerz', price: 12 }
];

// Bordbasar: bequeme Notversorgung aus dem Bau-Menü, mit kleinem Lieferaufschlag.
export const BORD_ITEMS = [
  { id: 'proviant', icon: '🍖', name: 'Proviantpaket', price: 24, heal: 45, food: 40, drink: 12, desc: 'Heilt sofort 45 LP und stillt Hunger sowie Durst – per Kurier geliefert.' },
  { id: 'holz', icon: '🪵', name: 'Bauholz', price: 17, wood: 1, desc: '+1 Bauholz für dein Bau-Menü.' },
  { id: 'erz', icon: '⛏️', name: 'Eisenerz', price: 30, iron: 1, desc: '+1 Eisenerz für Schmiede und Kanonentürme.' },
  { id: 'rum', icon: '🥃', name: 'Rum aus dem Fass', price: 18, heal: 20, tipsy: 28, food: 15, drink: 25, desc: 'Heilt 20 LP, löscht Durst und hebt die Laune.' },
  { id: 'grog', icon: '🍹', name: 'Heißer Grog', price: 30, heal: 35, tipsy: 16, food: 20, drink: 30, desc: 'Heilt 35 LP, wärmt die Knochen und stillt den Durst.' },
  { id: 'festmahl', icon: '🍗', name: 'Festmahl des Kapitäns', price: 54, heal: 999, tipsy: 8, food: 100, drink: 60, desc: 'Füllt deine Lebenspunkte komplett auf und sättigt für lange Wellen.' }
];

// In-game construction menu (Bau-Menü). Structures are placed in front of the player.
export const BUILD_LIMIT = 16;
export const BUILDABLES = [
  {
    id: 'campfire', icon: '🔥', name: 'Lagerfeuer', gold: 10, wood: 2, iron: 0,
    heal: 4, radius: 5.5,
    desc: 'Wärmt und heilt dich in der Nähe langsam (4 LP/s). Ideal zwischen den Wellen.'
  },
  {
    id: 'barricade', icon: '🪵', name: 'Palisaden-Barrikade', gold: 15, wood: 3, iron: 1,
    colliderW: 2.9, colliderD: 0.85,
    desc: 'Stabile Holzsperre, die Angreifer aufhält und Engpässe sichert.'
  },
  {
    id: 'lazarett', icon: '⛺', name: 'Feldlazarett', gold: 35, wood: 3, iron: 2,
    heal: 9, radius: 6.5,
    desc: 'Heilt dich im Umkreis von 6,5 m deutlich schneller (9 LP/s).'
  },
  {
    id: 'turret', icon: '💥', name: 'Kanonenturm', gold: 45, wood: 4, iron: 3,
    damage: 8, range: 20, cooldown: 1.1,
    desc: 'Automatischer Wachturm: beschießt Gegner im Umkreis von 20 m (8 Schaden).'
  }
];

export const SHIP_RECIPE = {
  id: 'schiff', icon: '⛵', name: 'MS Freiheit', gold: 60, iron: 2, wood: 4,
  desc: 'Eine seetüchtige Karavelle mit Kanonen, Sturmsegeln und begehbarem Deck. Damit bereist du die gesamte 60-km-Open-World.',
  note: 'Bezahle Gold, Eisen und Bauholz. Danach liegt die MS Freiheit am Steg der Werft vertäut.'
};

export const RECIPES = [
  {
    id: 'weste', icon: '🦺', name: 'Seemannsrüstung', iron: 2, gold: 60,
    desc: '+25 Rüstung · 25 % weniger Schaden von Gegnern.',
    owned: () => state.armorTier >= 1,
    requires: () => true,
    requireText: '',
    apply: () => { state.armorTier = 1; }
  },
  {
    id: 'kapitän', icon: '🛡️', name: 'Kapitänsrüstung', iron: 4, gold: 220,
    desc: '+55 Rüstung · 45 % weniger Schaden · +25 max. LP.',
    owned: () => state.armorTier >= 2,
    requires: () => state.armorTier >= 1,
    requireText: 'Benötigt: Seemannsrüstung',
    apply: () => {
      state.armorTier = 2;
      state.maxHp += 25;
      state.hp = Math.min(state.maxHp, state.hp + 25);
    }
  },
  {
    id: 'klinge', icon: '⚔️', name: 'Stahlklinge', iron: 2, gold: 100,
    desc: '+1 Schaden bei jedem Säbelhieb. Ersetzt den Eisensäbel.',
    owned: () => state.bladeTier >= 1,
    requires: () => true,
    requireText: '',
    apply: () => { state.bladeTier = 1; }
  }
];

export const DRINKS = [
  {
    id: 'rum', icon: '🥃', name: 'Rum aus dem Fass', price: 15, heal: 20, tipsy: 28, food: 15, drink: 25,
    desc: 'Heilt 20 LP, stillt Hunger & Durst und macht ordentlich Laune.'
  },
  {
    id: 'grog', icon: '🍹', name: 'Heißer Grog', price: 25, heal: 35, tipsy: 16, food: 20, drink: 30,
    desc: 'Heilt 35 LP, wärmt die Knochen und stillt den Durst.'
  },
  {
    id: 'festmahl', icon: '🍗', name: 'Festmahl des Kapitäns', price: 45, heal: 999, tipsy: 8, food: 100, drink: 60,
    desc: 'Füllt deine Lebenspunkte komplett auf und sättigt für lange Wellen.'
  }
];

export function fmt(n) {
  return Math.round(n).toLocaleString('de-DE');
}

export function fmtDist(units) {
  if (units >= 1000) return `${(units / 1000).toFixed(1).replace('.', ',')} km`;
  return `${Math.round(units)} m`;
}

export function weaponName() {
  return (WEAPONS[state.weapon] || WEAPONS.saber).name + (state.bladeTier >= 1 ? ' (Stahl)' : '');
}

export function swordDamage() {
  const w = WEAPONS[state.weapon] || WEAPONS.saber;
  const styleBonus = state.fightingStyle === 'swordsman' ? 1 : 0;
  return 1 + w.dmg + (state.bladeTier >= 1 ? 1 : 0) + (state.hasFruit ? 1 : 0) + styleBonus;
}

export function attackReach() {
  const w = WEAPONS[state.weapon] || WEAPONS.saber;
  return 3.6 + w.reach + (state.fightingStyle === 'swordsman' ? 0.6 : 0);
}

export function attackCooldown() {
  const w = WEAPONS[state.weapon] || WEAPONS.saber;
  return 0.5 * w.cooldown * (state.fightingStyle === 'brawler' ? 0.75 : 1);
}

export function damageReduction() {
  return ARMORS[state.armorTier]?.reduction ?? 0;
}
