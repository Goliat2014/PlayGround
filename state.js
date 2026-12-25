export const TREASURE_GOAL = 7;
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
  visited: {},
  won: false
};

export const ARMORS = [
  { name: 'Keine Rüstung', label: 'Keine', points: 0, reduction: 0 },
  { name: 'Seemannsrüstung', label: 'Seemannsrüstung', points: 25, reduction: 0.25 },
  { name: 'Kapitänsrüstung', label: 'Kapitänsrüstung', points: 55, reduction: 0.45 }
];

export const SHOP_ITEMS = [
  {
    id: 'proviant', icon: '🍖', name: 'Proviantpaket', price: 20,
    desc: 'Herzhaftes Brot und Fleisch. Heilt sofort 40 Lebenspunkte.'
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
    id: 'frucht', icon: '🍈', name: 'Gummifrucht', price: 180, once: 'hasFruit',
    desc: 'Eine Teufelsfrucht: +25 max. LP und +1 Schaden bei jedem Hieb.'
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
    id: 'rum', icon: '🥃', name: 'Rum aus dem Fass', price: 15, heal: 20, tipsy: 28,
    desc: 'Heilt 20 LP und macht ordentlich Laune.'
  },
  {
    id: 'grog', icon: '🍹', name: 'Heißer Grog', price: 25, heal: 35, tipsy: 16,
    desc: 'Heilt 35 LP und wärmt die Knochen.'
  },
  {
    id: 'festmahl', icon: '🍗', name: 'Festmahl des Kapitäns', price: 45, heal: 999, tipsy: 8,
    desc: 'Füllt deine Lebenspunkte komplett auf.'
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
  return state.bladeTier >= 1 ? 'Stahlklinge' : 'Eisensäbel';
}

export function swordDamage() {
  return 1 + (state.bladeTier >= 1 ? 1 : 0) + (state.hasFruit ? 1 : 0);
}

export function damageReduction() {
  return ARMORS[state.armorTier]?.reduction ?? 0;
}
