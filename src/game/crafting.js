// Crafting rules shared by the crafting UI and the tests.
import { RECIPES, ITEMS } from '../data.js';
import { invCount, invAdd, invRemove, addXp, addSkillXp } from './state.js';

export const STATIONS = {
  campfire: { name: 'Lagerfeuer', icon: '🔥', desc: 'Kocht Speisen, braut Tränke und röstet Fisch.' },
  werkbank: { name: 'Werkbank', icon: '🛠️', desc: 'Fertigt Tau, Leder, Ausrüstung und Schusswaffen.' },
  schmiede: { name: 'Schmiede', icon: '⚒️', desc: 'Schmilzt Erz und schmiedet Klingen und Rüstungen.' }
};

export function recipesFor(state, station) {
  return RECIPES.filter(r => r.station === station && isRecipeVisible(state, r));
}

export function isRecipeVisible(state, recipe) {
  if (recipe.default) return true;
  const key = recipe.unlockKey || recipe.id;
  return (state.unlockedRecipes || []).includes(key);
}

export function isRecipeUnlocked(state, recipe) {
  if (recipe.default) return true;
  return (state.unlockedRecipes || []).includes(recipe.unlockKey || recipe.id);
}

export function canCraft(state, recipe) {
  if (!isRecipeVisible(state, recipe)) return { ok: false, reason: 'Bauplan noch nicht freigeschaltet' };
  if ((recipe.level || 1) > state.level) return { ok: false, reason: `Benötigt Stufe ${recipe.level}` };
  for (const n of recipe.need) {
    if ((state.inventory[n.id] || 0) < n.qty) return { ok: false, reason: `Zu wenig ${ITEMS[n.id]?.name || n.id}` };
  }
  return { ok: true };
}

// Returns { ok, recipe, output } or { ok:false, reason }
export function craft(state, recipeId, hooks = {}) {
  const recipe = RECIPES.find(r => r.id === recipeId);
  if (!recipe) return { ok: false, reason: 'Unbekanntes Rezept' };
  const c = canCraft(state, recipe);
  if (!c.ok) return c;
  for (const n of recipe.need) invRemove(state, n.id, n.qty);
  invAdd(state, recipe.output.id, recipe.output.qty);
  state.stats.crafted = (state.stats.crafted || 0) + 1;
  const skillUps = addSkillXp(state, 'handwerk', 2);
  const levels = addXp(state, 6 + (recipe.level || 1) * 4);
  hooks.onCrafted?.({ recipe, output: recipe.output, skillUps, levels });
  return { ok: true, recipe, output: recipe.output, skillUps, levels };
}
