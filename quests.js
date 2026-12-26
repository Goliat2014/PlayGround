import { state } from './state.js';

export const QUESTS = [
  {
    id: 'q_windrufer', islandId: 'windrufer', bossId: 'windrufer',
    title: 'Der Schrecken des Hafens', location: 'Windrufer-Bucht',
    desc: 'Käpt\'n Rostbart terrorisiert die Handelsstraße vor der Stadt. Besiege ihn am östlichen Klippenrand.'
  },
  {
    id: 'q_sonneninsel', islandId: 'sonneninsel', bossId: 'sonneninsel',
    title: 'Sturm in den Dünen', location: 'Sonneninsel',
    desc: 'Sandkönigin Zahra bewacht die alte Karawanenroute. Ringe sie im Südwesten der Dünen nieder.'
  },
  {
    id: 'q_nebeldschungel', islandId: 'nebeldschungel', bossId: 'nebeldschungel',
    title: 'Der Urwaldriese', location: 'Nebeldschungel',
    desc: 'Kago zertrampelt jede Expedition in den Dschungel. Stelle dich ihm im Osten des Urwalds.'
  },
  {
    id: 'q_kristallriff', islandId: 'kristallriff', bossId: 'kristallriff',
    title: 'Klingen aus Kristall', location: 'Kristallriff',
    desc: 'Der Kristallklingen-Meister schneidet tiefer als jedes Riff. Besiege ihn an den westlichen Klippen.'
  },
  {
    id: 'q_frostkrone', islandId: 'frostkrone', bossId: 'frostkrone',
    title: 'Der Frostgeneral', location: 'Frostkrone',
    desc: 'General Björn friert die Handelswege ein. Schlage ihn im verschneiten Westen in die Flucht.'
  },
  {
    id: 'q_feuerberg', islandId: 'feuerberg', bossId: 'feuerberg',
    title: 'Der Magma-Titan', location: 'Feuerberg',
    desc: 'Vulkar steigt aus dem Vulkan. Besiege ihn, bevor die Lava das Basaltdorf erreicht.'
  },
  {
    id: 'q_sturminsel', islandId: 'sturminsel', bossId: 'sturminsel',
    title: 'Auge des Sturms', location: 'Sturminsel',
    desc: 'Admiral Orkan kontrolliert die Himmelsaufzüge. Bezwinge ihn im Südwesten des Hochlands.'
  },
  {
    id: 'q_piratenstadt', islandId: 'piratenstadt', bossId: 'piratenstadt',
    title: 'Herrschaft der Raben', location: 'Rabenbucht',
    desc: 'Schwarzbart der Schreckliche herrscht über den Schwarzmarkt. Fordere ihn auf dem Richtplatz heraus.'
  },
  {
    id: 'q_himmelsinsel', islandId: 'himmelsinsel', bossId: 'himmelsinsel',
    title: 'Der Wolkenkaiser', location: 'Himmelsinsel Wolkenhort',
    desc: 'Wolkenkaiser Aero thront im Himmeltempel. Nur wer den Aufzug der Sturminsel findet, kann ihn stellen.'
  }
];

export const BOSSES = [
  {
    id: 'windrufer', islandId: 'windrufer', name: 'Käpt\'n Rostbart', title: 'Hafen-Schreck',
    lx: 30, lz: 8, hp: 20, damage: 14, scale: 2.0, speed: 3.4, aggroRange: 15, attackRange: 3.9, interval: 1.35,
    tunic: 0x5a2b2b, bandana: 0x3b2a22, gold: 90, iron: 2, wood: 2, bounty: 90
  },
  {
    id: 'sonneninsel', islandId: 'sonneninsel', name: 'Sandkönigin Zahra', title: 'Herrin der Dünen',
    lx: -28, lz: 34, hp: 28, damage: 18, scale: 2.1, speed: 3.6, aggroRange: 16, attackRange: 4.0, interval: 1.3,
    tunic: 0xa66a32, bandana: 0xd4b23f, gold: 130, iron: 3, wood: 1, bounty: 170, dropFruit: 'gum'
  },
  {
    id: 'nebeldschungel', islandId: 'nebeldschungel', name: 'Urwaldriese Kago', title: 'Wächter des Nebels',
    lx: 32, lz: 36, hp: 36, damage: 20, scale: 2.45, speed: 3.3, aggroRange: 16, attackRange: 4.4, interval: 1.45,
    tunic: 0x355a3a, bandana: 0x7a5a2f, gold: 170, iron: 3, wood: 5, bounty: 230, dropFruit: 'beast'
  },
  {
    id: 'kristallriff', islandId: 'kristallriff', name: 'Kristallklingen-Meister', title: 'Schneide des Riffs',
    lx: -26, lz: 26, hp: 34, damage: 22, scale: 2.1, speed: 4.0, aggroRange: 16, attackRange: 4.1, interval: 1.2,
    tunic: 0x3f6470, bandana: 0x8fd8d4, gold: 200, iron: 5, wood: 2, bounty: 270
  },
  {
    id: 'frostkrone', islandId: 'frostkrone', name: 'Frostgeneral Björn', title: 'Eiserner Vollstrecker',
    lx: -44, lz: 26, hp: 44, damage: 24, scale: 2.25, speed: 3.5, aggroRange: 17, attackRange: 4.2, interval: 1.35,
    tunic: 0x35506a, bandana: 0xd9ecf4, gold: 230, iron: 5, wood: 3, bounty: 330
  },
  {
    id: 'feuerberg', islandId: 'feuerberg', name: 'Magma-Titan Vulkar', title: 'Zorn des Vulkans',
    lx: -34, lz: 36, hp: 54, damage: 27, scale: 2.65, speed: 3.2, aggroRange: 18, attackRange: 4.8, interval: 1.5,
    tunic: 0x4a2620, bandana: 0xe85a24, gold: 290, iron: 8, wood: 2, bounty: 410, dropFruit: 'flame'
  },
  {
    id: 'sturminsel', islandId: 'sturminsel', name: 'Sturmadmiral Orkan', title: 'Peitsche des Hochlands',
    lx: -42, lz: 36, hp: 62, damage: 30, scale: 2.3, speed: 3.8, aggroRange: 18, attackRange: 4.3, interval: 1.25,
    tunic: 0x2f4a4e, bandana: 0xc6e2dd, gold: 350, iron: 7, wood: 4, bounty: 500
  },
  {
    id: 'piratenstadt', islandId: 'piratenstadt', name: 'Schwarzbart der Schreckliche', title: 'Herr der Raben',
    lx: -24, lz: 21, hp: 72, damage: 33, scale: 2.4, speed: 3.7, aggroRange: 18, attackRange: 4.5, interval: 1.3,
    tunic: 0x2e2a30, bandana: 0x9c2626, gold: 440, iron: 10, wood: 6, bounty: 640
  },
  {
    id: 'himmelsinsel', islandId: 'himmelsinsel', name: 'Wolkenkaiser Aero', title: 'Herrscher über den Himmel',
    lx: 0, lz: -13.5, hp: 66, damage: 31, scale: 2.45, speed: 4.0, aggroRange: 18, attackRange: 4.6, interval: 1.25,
    tunic: 0x496f8a, bandana: 0xf2d16a, gold: 520, iron: 8, wood: 6, bounty: 760, dropFruit: 'gravity'
  }
];

export const bossSpecById = Object.fromEntries(BOSSES.map((b) => [b.id, b]));
export const questByBossId = Object.fromEntries(QUESTS.map((q) => [q.bossId, q]));
export const questByIslandId = Object.fromEntries(QUESTS.map((q) => [q.islandId, q]));

export function bossDefeated(bossId) {
  return Boolean(state.bosses?.[bossId]);
}

export function markBossDefeated(bossId) {
  state.bosses[bossId] = true;
  const quest = questByBossId[bossId];
  if (!quest) return { quest: null, first: false };
  if (state.questsDone.includes(quest.id)) return { quest, first: false };
  state.questsDone.push(quest.id);
  const rewardGold = 60 + Math.round((bossSpecById[bossId]?.bounty || 0) * 0.35);
  const rewardBounty = 40;
  state.gold += rewardGold;
  state.bounty += rewardBounty;
  return { quest, first: true, rewardGold, rewardBounty };
}

export function questForIsland(islandId) {
  return questByIslandId[islandId] || null;
}

export function totalQuestsDone() {
  return QUESTS.filter((q) => state.questsDone.includes(q.id)).length;
}

export function totalBossesDefeated() {
  return BOSSES.filter((b) => bossDefeated(b.id)).length;
}
