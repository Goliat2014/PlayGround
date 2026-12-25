// Quest lifecycle: accept, progress, complete and rewards.
// All progress is derived from persistent counters so it survives saving/reloading.
import { QUESTS, ITEMS, SHIPS } from '../data.js';
import { invCount, invAdd, invRemove, addXp, rewardItemsText } from './state.js';

export function isQuestActive(state, id) {
  return state.quests[id]?.status === 'active';
}
export function isQuestDone(state, id) {
  return state.completedQuests.includes(id);
}

function baselineFor(state, step) {
  switch (step.type) {
    case 'kill': return state.killCounts[step.target] || 0;
    case 'gather': return state.gatherCounts[step.target] || 0;
    case 'visit': return state.visitCounts[step.target] || 0;
    default: return 0;
  }
}

export function stepProgress(state, id, idx) {
  const q = QUESTS[id], qs = state.quests[id];
  if (!q || !qs) return { cur: 0, need: 0, done: false };
  const s = q.steps[idx];
  const need = s.count || 1;
  let cur = 0;
  if (s.type === 'have') cur = Math.min(need, invCount(state, s.item));
  else if (s.type === 'talk') cur = Math.min(need, qs.progress[idx] || 0);
  else if (s.type === 'kill') cur = Math.min(need, (state.killCounts[s.target] || 0) - (qs.base[idx] || 0));
  else if (s.type === 'gather') cur = Math.min(need, (state.gatherCounts[s.target] || 0) - (qs.base[idx] || 0));
  else if (s.type === 'visit') cur = Math.min(need, (state.visitCounts[s.target] || 0) - (qs.base[idx] || 0));
  cur = Math.max(0, cur);
  return { cur, need, done: cur >= need };
}

export function questSteps(state, id) {
  const q = QUESTS[id];
  if (!q) return [];
  return q.steps.map((s, i) => ({ ...s, ...stepProgress(state, id, i) }));
}

export function questReady(state, id) {
  const q = QUESTS[id];
  if (!q || !isQuestActive(state, id)) return false;
  return q.steps.every((_, i) => stepProgress(state, id, i).done);
}

export function activeQuests(state) {
  return (state.questOrder || []).filter(id => isQuestActive(state, id));
}

export function acceptQuest(game, id) {
  const state = game.state;
  const q = QUESTS[id];
  if (!q || isQuestActive(state, id) || isQuestDone(state, id)) return false;
  const qs = {
    status: 'active',
    progress: q.steps.map(() => 0),
    base: q.steps.map(s => baselineFor(state, s)),
    acceptedAt: Date.now()
  };
  // The conversation in which a quest is accepted already counts as talking to the giver.
  q.steps.forEach((s, i) => { if (s.type === 'talk' && s.target === q.giver) qs.progress[i] = 1; });
  state.quests[id] = qs;
  state.questOrder.push(id);
  game.onQuestAccept?.(id, q);
  checkQuests(game);
  return true;
}

// Increments every active 'talk' step targeting this NPC. Returns true if anything changed.
export function progressTalk(state, npcId) {
  let changed = false;
  for (const id of state.questOrder || []) {
    const q = QUESTS[id], qs = state.quests[id];
    if (!q || !qs || qs.status !== 'active') continue;
    q.steps.forEach((s, i) => {
      if (s.type === 'talk' && s.target === npcId && (qs.progress[i] || 0) < (s.count || 1)) {
        qs.progress[i] = Math.min(s.count || 1, (qs.progress[i] || 0) + 1);
        changed = true;
      }
    });
  }
  return changed;
}

// Completes every active quest whose steps are all satisfied. Loops because rewards can unlock/auto-accept follow-ups.
export function checkQuests(game) {
  const state = game.state;
  const completed = [];
  let guard = 0;
  let again = true;
  while (again && guard++ < 30) {
    again = false;
    for (const id of [...(state.questOrder || [])]) {
      if (!questReady(state, id)) continue;
      completeQuest(game, id);
      completed.push(id);
      again = true;
    }
  }
  return completed;
}

export function completeQuest(game, id) {
  const state = game.state;
  const q = QUESTS[id];
  const qs = state.quests[id];
  if (!q || !qs || qs.status !== 'active') return;
  qs.status = 'done';
  qs.completedAt = Date.now();
  if (!state.completedQuests.includes(id)) state.completedQuests.push(id);
  state.stats.quests = (state.stats.quests || 0) + 1;
  const r = { ...(q.rewards || {}) };
  const granted = { xp: 0, gold: 0, items: [], levels: 0, ship: null, title: null, recipes: [] };
  if (r.gold) { state.gold += r.gold; granted.gold = r.gold; }
  if (r.dubloons) state.dubloons += r.dubloons;
  if (r.rubies) state.rubies += r.rubies;
  if (q.xp) { granted.levels = addXp(state, q.xp); granted.xp = q.xp; }
  for (const it of r.items || []) { invAdd(state, it.id, it.qty); granted.items.push(it); }
  for (const it of r.take || []) invRemove(state, it.id, it.qty);
  for (const [f, v] of Object.entries(r.rep || {})) state.rep[f] = Math.max(-100, Math.min(100, (state.rep[f] || 0) + v));
  if (r.unlockRecipe && !state.unlockedRecipes.includes(r.unlockRecipe)) { state.unlockedRecipes.push(r.unlockRecipe); granted.recipes.push(r.unlockRecipe); }
  if (r.ship) {
    if (!state.ship.owned.includes(r.ship)) state.ship.owned.push(r.ship);
    state.ship.current = r.ship;
    state.ship.hp = SHIPS[r.ship]?.hp || 170;
    granted.ship = r.ship;
    game.onShipGranted?.(r.ship);
  }
  if (q.title) { state.title = q.title; granted.title = q.title; }
  // Clamp vitals after level-up
  game.clampVitals?.();
  game.onQuestComplete?.(id, q, { ...granted, rewards: r, rewardText: rewardItemsText(r) });
  if (q.next && !isQuestActive(state, q.next) && !isQuestDone(state, q.next)) {
    // Follow-up main quests are accepted automatically (next checkQuests pass can complete them if already satisfied).
    const nextQ = QUESTS[q.next];
    if (nextQ) {
      state.quests[q.next] = {
        status: 'active',
        progress: nextQ.steps.map(() => 0),
        base: nextQ.steps.map(s => baselineFor(state, s)),
        acceptedAt: Date.now()
      };
      state.questOrder.push(q.next);
      game.onQuestAccept?.(q.next, nextQ, true);
    }
  }
}

// Quests an NPC can offer right now.
export function availableQuestsForNpc(state, npcId) {
  const out = [];
  for (const [id, q] of Object.entries(QUESTS)) {
    if (q.giver !== npcId) continue;
    if (isQuestActive(state, id) || isQuestDone(state, id)) continue;
    if (q.type === 'main') continue; // main chain is auto-accepted
    if ((q.level || 1) > state.level) { out.push({ id, quest: q, locked: true, reason: `Stufe ${q.level} nötig` }); continue; }
    out.push({ id, quest: q, locked: false });
  }
  return out.sort((a, b) => (a.quest.type === 'side' ? 0 : 1) - (b.quest.type === 'side' ? 0 : 1) || (a.quest.level || 1) - (b.quest.level || 1));
}

// Active quests that this NPC is involved in (giver or any remaining talk target).
export function questsForNpc(state, npcId) {
  return activeQuests(state).filter(id => {
    const q = QUESTS[id];
    return q.giver === npcId || q.steps.some(s => s.type === 'talk' && s.target === npcId);
  }).map(id => ({ id, quest: QUESTS[id], ready: questReady(state, id), steps: questSteps(state, id) }));
}

// Pick the current main objective for the HUD tracker.
export function trackedQuests(state, limit = 3) {
  const order = { main: 0, side: 1, contract: 2 };
  return activeQuests(state).sort((a, b) => order[QUESTS[a].type] - order[QUESTS[b].type]).slice(0, limit).map(id => ({ id, quest: QUESTS[id], steps: questSteps(state, id), ready: questReady(state, id) }));
}

export function itemName(id) { return ITEMS[id]?.name || id; }
