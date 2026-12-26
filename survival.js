import { scene, enemies } from './core.js';
import { state } from './state.js';

export const survivalSpawned = [];

let sailingNotified = false;
let warnedHunger = false;
let warnedThirst = false;
let exposureTimer = 0;
let noSpotCooldown = 0;
let cleanupTimer = 0;
let clearPending = false;

const SURVIVAL_NAMES = ['Strandräuber', 'Marine-Wache', 'Plünderer', 'Klingenschläger', 'Hafenbandit'];

function ensureSurvival() {
  if (!state.survival) {
    state.survival = {
      active: false, wave: 0, score: 0, time: 0, kills: 0,
      hunger: 100, thirst: 100, nextWaveIn: 6, inWave: false,
      bestWave: 0, bestScore: 0
    };
  }
  return state.survival;
}

function removeEnemy(e) {
  const idx = enemies.indexOf(e);
  if (idx >= 0) enemies.splice(idx, 1);
  if (e.root) scene.remove(e.root);
  if (e.bar && e.bar.parent) e.bar.parent.remove(e.bar);
}

export function cleanupSurvivalEnemies(removeAll = false) {
  for (let i = survivalSpawned.length - 1; i >= 0; i--) {
    const e = survivalSpawned[i];
    if (removeAll || (e.dead && (e.deadT ?? 0) > 2.2)) {
      survivalSpawned.splice(i, 1);
      removeEnemy(e);
    }
  }
}

export function startSurvival() {
  const s = ensureSurvival();
  clearPending = false;
  cleanupSurvivalEnemies(true);
  s.active = true;
  s.wave = 0;
  s.score = 0;
  s.time = 0;
  s.kills = 0;
  s.hunger = 100;
  s.thirst = 100;
  s.nextWaveIn = 6;
  s.inWave = false;
  sailingNotified = false;
  warnedHunger = false;
  warnedThirst = false;
  exposureTimer = 0;
  noSpotCooldown = 0;
  cleanupTimer = 0;
  return s;
}

export function stopSurvival() {
  const s = ensureSurvival();
  if (s.active) {
    s.bestWave = Math.max(s.bestWave || 0, s.wave || 0);
    s.bestScore = Math.max(s.bestScore || 0, s.score || 0);
  }
  s.active = false;
  s.inWave = false;
  // Nicht mitten in der Gegner-Schleife aus dem Array entfernen – nächster Frame räumt auf.
  clearPending = true;
  sailingNotified = false;
  return s;
}

export function cleanupSurvivalTick() {
  if (!clearPending) return;
  clearPending = false;
  cleanupSurvivalEnemies(true);
}

export function registerSurvivalKill(e) {
  const s = ensureSurvival();
  if (!s.active) return;
  s.kills += 1;
  s.score += 25 + (s.wave || 0) * 5;
  s.bestScore = Math.max(s.bestScore || 0, s.score);
  void e;
}

export function nourish(food = 0, drink = 0) {
  const s = ensureSurvival();
  if (food) s.hunger = Math.max(0, Math.min(100, (s.hunger ?? 100) + food));
  if (drink) s.thirst = Math.max(0, Math.min(100, (s.thirst ?? 100) + drink));
  if (s.hunger > 35) warnedHunger = false;
  if (s.thirst > 35) warnedThirst = false;
  return s;
}

export function survivalInfo() {
  const s = ensureSurvival();
  return {
    active: Boolean(s.active),
    wave: s.wave || 0,
    inWave: Boolean(s.inWave),
    nextWaveIn: Math.max(0, s.nextWaveIn || 0),
    score: s.score || 0,
    kills: s.kills || 0,
    hunger: s.hunger ?? 100,
    thirst: s.thirst ?? 100,
    alive: survivalSpawned.filter((e) => !e.dead).length,
    bestWave: s.bestWave || 0,
    bestScore: s.bestScore || 0,
    time: s.time || 0
  };
}

function difficultyForWave(wave) {
  const count = Math.min(14, 2 + wave + Math.floor(wave / 2));
  const hp = 3 + Math.floor(wave / 2);
  const damage = Math.min(38, 8 + wave * 2);
  const speed = 2.9 + Math.min(1.6, wave * 0.12);
  return { count, hp, damage, speed };
}

function spawnWave(s, ctx) {
  const wave = s.wave + 1;
  const cfg = difficultyForWave(wave);
  const spawned = [];
  // Erst versuchen, die ganze Gruppe rund um den Spieler zu verteilen.
  for (let i = 0; i < cfg.count; i++) {
    let spot = null;
    for (let attempt = 0; attempt < 26 && !spot; attempt++) {
      const ang = (i / cfg.count) * Math.PI * 2 + (attempt * 0.83) + Math.random() * 0.4;
      const radius = 8.5 + (attempt % 3) * 2.8 + Math.random() * 2.2;
      const x = ctx.player.x + Math.cos(ang) * radius;
      const z = ctx.player.z + Math.sin(ang) * radius;
      if (ctx.canSpawnAt && !ctx.canSpawnAt(x, z)) continue;
      if (Math.hypot(x - ctx.player.x, z - ctx.player.z) < 6) continue;
      spot = { x, z };
    }
    if (!spot) continue;
    const enemy = ctx.spawnEnemy(spot.x, spot.z, wave, i);
    if (!enemy) continue;
    const elite = cfg.count >= 6 && i === 0;
    enemy.maxHp = cfg.hp + (elite ? 3 : 0);
    enemy.hp = enemy.maxHp;
    enemy.damage = cfg.damage + (elite ? 3 : 0);
    enemy.moveSpeed = cfg.speed + (elite ? 0.25 : 0);
    enemy.name = `${elite ? 'Wellenhäuptling' : SURVIVAL_NAMES[(i + wave) % SURVIVAL_NAMES.length]}`;
    enemy.value = 40 + wave * 3 + i;
    enemy.survival = true;
    enemy.survivalOwned = true;
    enemy.aggro = true;
    enemy.aggroRange = 60;
    enemy.atkCd = 0.5 + (i % 3) * 0.22;
    enemy.homeX = enemy.x;
    enemy.homeZ = enemy.z;
    enemy.swing = 0;
    enemy.rotY = Math.atan2(-(ctx.player.x - enemy.x), -(ctx.player.z - enemy.z));
    enemy.root.rotation.y = enemy.rotY;
    if (enemy.bar) enemy.bar.visible = false;
    survivalSpawned.push(enemy);
    spawned.push(enemy);
  }
  if (!spawned.length) return 0;
  s.wave = wave;
  s.inWave = true;
  s.nextWaveIn = 0;
  s.bestWave = Math.max(s.bestWave || 0, wave);
  ctx.toast?.(`🧟 Welle ${wave} bricht über dich herein! ${spawned.length} Gegner`, 3000);
  return spawned.length;
}

function clearWave(s, ctx) {
  const bonusGold = 25 + s.wave * 12;
  const bonusWood = s.wave % 2 === 0 ? 1 : 0;
  const bonusIron = s.wave % 3 === 0 ? 1 : 0;
  const bonusScore = s.wave * 100;
  state.gold += bonusGold;
  state.wood += bonusWood;
  state.iron += bonusIron;
  s.score += bonusScore;
  s.bestWave = Math.max(s.bestWave || 0, s.wave);
  s.bestScore = Math.max(s.bestScore || 0, s.score);
  s.inWave = false;
  s.nextWaveIn = Math.max(5, 9 - Math.floor(s.wave / 2));
  let msg = `✅ Welle ${s.wave} abgewehrt! +${bonusGold} 🪙 · +${bonusScore} Pkt.`;
  if (bonusWood) msg += ' · +1 🪵';
  if (bonusIron) msg += ' · +1 ⛏️';
  ctx.toast?.(msg, 3800);
}

export function updateSurvival(dt, elapsed, ctx) {
  const s = ensureSurvival();
  if (!s.active) return survivalInfo();
  const sailing = Boolean(ctx.sailing);
  s.time = (s.time || 0) + dt;

  // Hunger & Durst sinken langsam; an Bord nur halb so schnell.
  const drainMul = sailing ? 0.5 : 1;
  s.hunger = Math.max(0, (s.hunger ?? 100) - 0.55 * drainMul * dt);
  s.thirst = Math.max(0, (s.thirst ?? 100) - 0.8 * drainMul * dt);

  if (s.hunger < 25 && !warnedHunger) {
    warnedHunger = true;
    ctx.toast?.('🍖 Hunger macht sich breit – kauf Proviant im Laden oder Bordbasar (V).', 3200);
  }
  if (s.thirst < 25 && !warnedThirst) {
    warnedThirst = true;
    ctx.toast?.('💧 Dein Durst ist groß – Grog oder ein Elixier hilft (V für den Bordbasar).', 3200);
  }

  if (s.hunger <= 0 || s.thirst <= 0) {
    exposureTimer -= dt;
    if (exposureTimer <= 0) {
      exposureTimer = 1.2;
      const dmg = s.thirst <= 0 && s.hunger <= 0 ? 6 : 4;
      ctx.damagePlayer?.(dmg, s.thirst <= 0 ? 'thirst' : 'hunger');
    }
  } else {
    exposureTimer = 0;
  }

  cleanupTimer -= dt;
  if (cleanupTimer <= 0) {
    cleanupTimer = 0.6;
    cleanupSurvivalEnemies(false);
    noSpotCooldown = Math.max(0, noSpotCooldown - 0.6);
  }

  if (sailing) {
    if (!sailingNotified) {
      sailingNotified = true;
      ctx.toast?.('⛵ An Bord ruhen die Wellen – geh an Land, um sie zu bestehen.', 3000);
    }
    s.alive = survivalSpawned.filter((e) => !e.dead).length;
    return survivalInfo();
  }
  sailingNotified = false;

  if (!s.inWave) {
    s.nextWaveIn = Math.max(0, (s.nextWaveIn ?? 0) - dt);
    if (s.nextWaveIn <= 0) {
      if (noSpotCooldown > 0) {
        s.nextWaveIn = 0.4;
      } else {
        const count = spawnWave(s, ctx);
        if (!count) {
          noSpotCooldown = 2.5;
          s.nextWaveIn = 0.6;
          ctx.toast?.('⚠️ Kein freier Boden für die nächste Welle – such eine offene Fläche auf der Insel.', 2600);
        }
      }
    }
  } else {
    const alive = survivalSpawned.filter((e) => !e.dead).length;
    s.alive = alive;
    if (alive === 0) clearWave(s, ctx);
  }
  return survivalInfo();
}

export function setSurvivalNeeds(hunger, thirst) {
  const s = ensureSurvival();
  if (Number.isFinite(hunger)) s.hunger = Math.max(0, Math.min(100, hunger));
  if (Number.isFinite(thirst)) s.thirst = Math.max(0, Math.min(100, thirst));
  if (s.hunger > 35) warnedHunger = false;
  if (s.thirst > 35) warnedThirst = false;
  return survivalInfo();
}

export function forceNextWave() {
  const s = ensureSurvival();
  if (s.active && !s.inWave) s.nextWaveIn = 0;
  return survivalInfo();
}
