import {
  state, SHOP_ITEMS, RECIPES, DRINKS, ARMORS, TREASURE_GOAL, SHIP_RECIPE,
  SHIP_UPGRADES, WEAPONS, FIGHTING_STYLES, weaponName, fmt, bountyRank,
  SELL_ITEMS, BORD_ITEMS, BUILDABLES, BUILD_LIMIT
} from './state.js';

const $ = (id) => document.getElementById(id);

const el = {
  hpValue: $('hp-value'), hpbar: $('hpbar'), gold: $('gold'),
  quest: $('quest'), questTitle: $('quest-title'),
  discover: $('discover'), discoverbar: $('discoverbar'),
  weaponValue: $('weapon-value'), armorValue: $('armor-value'),
  islandCount: $('island-count'), bountyValue: $('bounty-value'),
  crewValue: $('crew-value'), fruitValue: $('fruit-value'),
  compassRow: $('compass-row'), compassArrow: $('compass-arrow'), compassText: $('compass-text'),
  interact: $('interact'), toast: $('toast'),
  joystick: $('joystick'), joyKnob: $('joy-knob'),
  bagBtn: $('bag-btn'), attackBtn: $('attack-btn'), skillBtn: $('skill-btn'),
  skillIcon: $('skill-icon'), skillCd: $('skill-cd'),
  bagMenu: $('bag-menu'), closeBag: $('close-bag'),
  bagName: $('bag-name'), bagWeapon: $('bag-weapon'), bagArmor: $('bag-armor'), bagGold: $('bag-gold'),
  bagTreasures: $('bag-treasures'), bagIron: $('bag-iron'), bagWood: $('bag-wood'),
  bagShip: $('bag-ship'), bagFruit: $('bag-fruit'),
  bagMap: $('bag-map'), bagBounty: $('bag-bounty'), bagNote: $('bag-note'),
  bagRank: $('bag-rank'), bagCrew: $('bag-crew'), bagBosses: $('bag-bosses'), bagQuests: $('bag-quests'),
  bagBuilds: $('bag-builds'), bagBestwave: $('bag-bestwave'),
  shipValue: $('ship-value'), weatherIcon: $('weather-icon'), weatherLabel: $('weather-label'),
  weatherTime: $('weather-time'), shipcard: $('shipcard'), shipcardTitle: $('shipcard-title'),
  hullRow: $('hull-row'), hullbar: $('hullbar'), hullValue: $('hull-value'),
  helpText: $('help-text'), crewHud: $('crew-hud'),
  serviceMenu: $('service-menu'), serviceKicker: $('service-kicker'),
  serviceIcon: $('service-icon'), serviceTitle: $('service-title'),
  serviceSubtitle: $('service-subtitle'), serviceGold: $('service-gold'),
  serviceList: $('service-list'), tipsyWrap: $('tipsy-wrap'),
  tipsyBar: $('tipsy-bar'), tipsyPct: $('tipsy-pct'),
  serviceNote: $('service-note'), serviceClose: $('service-close'),
  gameMenu: $('game-menu'), menuTitle: $('menu-title'), menuText: $('menu-text'),
  resume: $('resume'), restart: $('restart'),
  creatorMenu: $('creator-menu'), creatorName: $('creator-name'),
  creatorWeapons: $('creator-weapons'), creatorStyles: $('creator-styles'),
  creatorSummary: $('creator-summary'), creatorConfirm: $('creator-confirm'),
  hurtOverlay: $('hurt-overlay'), drunkOverlay: $('drunk-overlay'),
  survivalHud: $('survival-hud'), survivalWave: $('survival-wave'),
  survivalTimer: $('survival-timer'), survivalScore: $('survival-score'),
  survivalHunger: $('survival-hunger'), survivalHungerVal: $('survival-hunger-val'),
  survivalThirst: $('survival-thirst'), survivalThirstVal: $('survival-thirst-val'),
  survivalEnemies: $('survival-enemies'), survivalBest: $('survival-best'),
  buildBtn: $('build-btn'), survivalBtn: $('survival-btn'), survivalToggle: $('survival-toggle'),
  buildMenu: $('build-menu'), buildTabs: $('build-tabs'), buildList: $('build-list'),
  buildGold: $('build-gold'), buildWood: $('build-wood'), buildIron: $('build-iron'),
  buildCount: $('build-count'), buildClose: $('build-close'), buildNote: $('build-note')
};

export const joy = { x: 0, y: 0, active: false };
let handlers = {};
let toastTimer = 0;
let currentStation = null;
let fruitInfo = null;
let activeQuestInfo = null;
let lastQuestKey = '';
let creatorDraft = null;
let buildTab = 'build';

// ------------------------------------------------------------- creator helpers
function readCreatorDraft() {
  const app = state.appearance || {};
  return {
    name: state.name || "Käpt'n Sturm",
    appearance: {
      skin: app.skin ?? 0xc58a5d,
      tunic: app.tunic ?? 0x274f66,
      bandana: app.bandana ?? 0x9c3030,
      hair: app.hair ?? 0x2e2927
    },
    weapon: WEAPONS[state.weapon] ? state.weapon : 'saber',
    fightingStyle: FIGHTING_STYLES[state.fightingStyle] ? state.fightingStyle : 'swordsman'
  };
}

function sanitizeCreatorDraft(draft) {
  const cleanName = (draft?.name || '').trim().slice(0, 18) || "Käpt'n Sturm";
  const app = draft?.appearance || {};
  return {
    name: cleanName,
    appearance: {
      skin: Number.isFinite(app.skin) ? app.skin : 0xc58a5d,
      tunic: Number.isFinite(app.tunic) ? app.tunic : 0x274f66,
      bandana: Number.isFinite(app.bandana) ? app.bandana : 0x9c3030,
      hair: Number.isFinite(app.hair) ? app.hair : 0x2e2927
    },
    weapon: WEAPONS[draft?.weapon] ? draft.weapon : 'saber',
    fightingStyle: FIGHTING_STYLES[draft?.fightingStyle] ? draft.fightingStyle : 'swordsman'
  };
}

function renderCreatorChoices() {
  if (!creatorDraft) return;
  el.creatorWeapons.innerHTML = Object.entries(WEAPONS).map(([id, w]) => {
    const bits = [];
    if (w.dmg) bits.push(`+${w.dmg} Schaden`);
    if (w.reach) bits.push(`+${w.reach} m Reichweite`);
    if (w.cooldown < 1) bits.push('schnelle Hiebe');
    else if (w.cooldown > 1) bits.push('schwere Hiebe');
    if (!bits.length) bits.push('ausgewogen');
    return `<button type="button" class="choice${creatorDraft.weapon === id ? ' selected' : ''}" data-weapon="${id}">
      <i>${w.icon}</i><b>${w.name}</b><small>${bits.join(' · ')}</small>
    </button>`;
  }).join('');
  el.creatorStyles.innerHTML = Object.entries(FIGHTING_STYLES).map(([id, st]) => (
    `<button type="button" class="choice${creatorDraft.fightingStyle === id ? ' selected' : ''}" data-style="${id}">
      <i>${st.icon}</i><b>${st.name}</b><small>${st.desc}</small>
    </button>`
  )).join('');
  document.querySelectorAll('#creator-menu [data-group]').forEach((btn) => {
    const group = btn.dataset.group;
    const color = Number(btn.dataset.color);
    btn.classList.toggle('selected', creatorDraft.appearance[group] === color);
  });
  const w = WEAPONS[creatorDraft.weapon];
  const st = FIGHTING_STYLES[creatorDraft.fightingStyle];
  el.creatorSummary.textContent = `${creatorDraft.name || "Käpt'n Sturm"} · ${w.icon} ${w.name} · ${st.icon} ${st.name} — ${st.desc}`;
}

function emitCreatorPreview() {
  if (!creatorDraft) return;
  handlers.onCreatorPreview?.(sanitizeCreatorDraft(creatorDraft));
}

function bindCreator() {
  if (!el.creatorMenu) return;
  el.creatorMenu.addEventListener('click', (e) => {
    const swatch = e.target.closest('button[data-group]');
    if (swatch && creatorDraft) {
      const group = swatch.dataset.group;
      creatorDraft.appearance[group] = Number(swatch.dataset.color);
      renderCreatorChoices();
      emitCreatorPreview();
      return;
    }
    const weapon = e.target.closest('button[data-weapon]');
    if (weapon && creatorDraft) {
      creatorDraft.weapon = weapon.dataset.weapon;
      renderCreatorChoices();
      emitCreatorPreview();
      return;
    }
    const style = e.target.closest('button[data-style]');
    if (style && creatorDraft) {
      creatorDraft.fightingStyle = style.dataset.style;
      renderCreatorChoices();
      emitCreatorPreview();
    }
  });
  el.creatorName?.addEventListener('input', () => {
    if (!creatorDraft) return;
    creatorDraft.name = el.creatorName.value;
    renderCreatorChoices();
    emitCreatorPreview();
  });
  el.creatorName?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      el.creatorConfirm?.click();
    }
  });
  el.creatorConfirm?.addEventListener('click', () => {
    if (!creatorDraft) creatorDraft = readCreatorDraft();
    if (el.creatorName) creatorDraft.name = el.creatorName.value;
    const clean = sanitizeCreatorDraft(creatorDraft);
    handlers.onCreatorConfirm?.(clean);
    closeCreator();
  });
}

export function creatorVisible() { return Boolean(el.creatorMenu?.classList.contains('show')); }

export function openCreator() {
  creatorDraft = readCreatorDraft();
  if (el.creatorName) el.creatorName.value = creatorDraft.name;
  renderCreatorChoices();
  el.creatorMenu?.classList.add('show');
  emitCreatorPreview();
  handlers.onModalChange?.();
}

export function closeCreator() {
  el.creatorMenu?.classList.remove('show');
  handlers.onModalChange?.();
  updateHud();
}

// ------------------------------------------------------------------- main init
export function initUI(h) {
  handlers = h;

  el.bagBtn.addEventListener('click', () => (bagVisible() ? hideBag() : openBag()));
  el.closeBag.addEventListener('click', hideBag);
  el.bagMenu.addEventListener('click', (e) => { if (e.target === el.bagMenu) hideBag(); });

  el.serviceClose.addEventListener('click', closeService);
  el.serviceMenu.addEventListener('click', (e) => { if (e.target === el.serviceMenu) closeService(); });
  el.serviceList.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;
    const { action, id } = btn.dataset;
    if (action === 'buy') handlers.onBuy?.(id);
    else if (action === 'sell') handlers.onSell?.(id);
    else if (action === 'craft') handlers.onCraft?.(id);
    else if (action === 'drink') handlers.onDrink?.(id);
    else if (action === 'ship') handlers.onShip?.(id);
    else if (action === 'upgrade') handlers.onUpgradeShip?.(id);
    renderService();
  });

  el.buildBtn?.addEventListener('click', () => openBuild('build'));
  el.survivalBtn?.addEventListener('click', () => handlers.onSurvivalToggle?.());
  el.survivalToggle?.addEventListener('click', () => handlers.onSurvivalToggle?.());
  el.buildClose?.addEventListener('click', closeBuild);
  el.buildMenu?.addEventListener('click', (e) => { if (e.target === el.buildMenu) closeBuild(); });
  el.buildTabs?.addEventListener('click', (e) => {
    const tab = e.target.closest('button[data-tab]');
    if (!tab) return;
    buildTab = tab.dataset.tab;
    renderBuild();
  });
  el.buildList?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;
    const { action, id } = btn.dataset;
    if (action === 'build') {
      handlers.onBuild?.(id);
    } else if (action === 'bordbuy') {
      handlers.onBordBuy?.(id);
    }
    renderBuild();
    updateHud();
  });

  el.interact.addEventListener('click', () => handlers.onInteract?.());
  el.attackBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); handlers.onAttack?.(); });
  el.attackBtn.addEventListener('click', () => handlers.onAttack?.());
  el.skillBtn?.addEventListener('click', () => handlers.onSkill?.());

  el.resume.addEventListener('click', () => handlers.onResume?.());
  el.restart.addEventListener('click', () => handlers.onRestart?.());
  el.gameMenu.addEventListener('click', (e) => { if (e.target === el.gameMenu) handlers.onResume?.(); });

  bindCreator();
  initJoystick();
}

function initJoystick() {
  const stick = el.joystick;
  const knob = el.joyKnob;
  let pointerId = null;

  const setFromEvent = (e) => {
    const rect = stick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const max = rect.width * 0.33;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    joy.x = dx / max;
    joy.y = dy / max;
    joy.active = true;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const reset = () => {
    pointerId = null;
    joy.x = joy.y = 0;
    joy.active = false;
    knob.style.transform = 'translate(0px, 0px)';
  };

  stick.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pointerId = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    setFromEvent(e);
  });
  stick.addEventListener('pointermove', (e) => {
    if (pointerId !== e.pointerId) return;
    e.preventDefault();
    setFromEvent(e);
  });
  const end = (e) => {
    if (pointerId !== null && e.pointerId !== pointerId) return;
    reset();
  };
  stick.addEventListener('pointerup', end);
  stick.addEventListener('pointercancel', end);
  stick.addEventListener('lostpointercapture', end);
}

export function resetJoy() {
  joy.x = joy.y = 0;
  joy.active = false;
  if (el.joyKnob) el.joyKnob.style.transform = 'translate(0px, 0px)';
}

export function showToast(message, ms = 2300) {
  el.toast.textContent = message;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), ms);
}

let lastPrompt = '';
export function setInteract(prompt) {
  const next = prompt || '';
  if (next === lastPrompt) return;
  lastPrompt = next;
  if (!next) {
    el.interact.classList.remove('show');
    el.interact.textContent = '';
    return;
  }
  el.interact.textContent = next;
  el.interact.classList.add('show');
}

// ------------------------------------------------------------------- HUD state
export function setQuestInfo(info) {
  const key = info ? `${info.title}|${info.text}|${info.done ? 1 : 0}` : '';
  if (key === lastQuestKey) return;
  lastQuestKey = key;
  activeQuestInfo = info || null;
  updateQuestText();
}

function updateQuestText() {
  if (state.won) {
    el.questTitle.textContent = 'König der Piraten';
    el.quest.textContent = `Alle ${TREASURE_GOAL} Schätze sind geborgen! Die Meere gehören dir.`;
    return;
  }
  if (activeQuestInfo) {
    el.questTitle.textContent = `${activeQuestInfo.done ? '✅' : '📜'} ${activeQuestInfo.title}`;
    el.quest.textContent = activeQuestInfo.text;
    return;
  }
  if (state.hasShip) {
    el.questTitle.textContent = 'Kurs auf die neun Inseln';
    el.quest.textContent = `Die ${state.shipName} liegt am Steg. Bereise die 60-km-Welt, stelle die Bosse und finde alle Schätze · ${state.found}/${TREASURE_GOAL}`;
  } else {
    el.questTitle.textContent = 'Die Schätze der neun Inseln';
    el.quest.textContent = `Baue in der Werft ein Schiff, bereise die 60-km-Welt und finde alle Schätze · ${state.found}/${TREASURE_GOAL}`;
  }
}

export function updateHud() {
  const hp = Math.max(0, Math.ceil(state.hp));
  el.hpValue.textContent = `${hp} / ${state.maxHp} LP`;
  el.hpbar.style.width = `${Math.max(0, Math.min(100, (state.hp / state.maxHp) * 100))}%`;
  el.gold.textContent = fmt(state.gold);
  el.weaponValue.textContent = weaponName();
  el.armorValue.textContent = ARMORS[state.armorTier]?.label ?? 'Keine';
  el.islandCount.textContent = `${state.found} / ${TREASURE_GOAL}`;
  el.bountyValue.textContent = fmt(state.bounty);
  el.shipValue.textContent = state.hasShip ? state.shipName : 'Nicht gebaut';
  const crewCount = state.crew?.length || 0;
  if (el.crewValue) el.crewValue.textContent = `${crewCount} / 6`;
  if (el.fruitValue) {
    if (fruitInfo?.fruit) el.fruitValue.textContent = `${fruitInfo.fruit.icon} ${fruitInfo.fruit.name}${fruitInfo.weak ? ' · 🌊' : ''}`;
    else el.fruitValue.textContent = 'Keine';
  }
  const pct = Math.round(state.found / TREASURE_GOAL * 100);
  el.discover.textContent = `${pct}%`;
  el.discoverbar.style.width = `${pct}%`;

  updateQuestText();
  el.compassRow.classList.toggle('show', state.hasMap || state.hasCompass);
  updateBag();
  updateShipHud(state.shipHp, state.shipMaxHp);
}

export function updateShipHud(hp = state.shipHp, max = state.shipMaxHp) {
  if (!el.hullbar) return;
  const safeMax = Math.max(1, max || 100);
  const pct = Math.max(0, Math.min(100, (hp / safeMax) * 100));
  el.hullbar.style.width = `${pct}%`;
  el.hullbar.style.background = pct < 30
    ? 'linear-gradient(90deg, #ff4d4d, #ff8a4d)'
    : 'linear-gradient(90deg, #e0a94a, #f1d37a)';
  el.hullValue.textContent = `${Math.ceil(Math.max(0, hp))}`;
  el.hullRow?.classList.toggle('show', Boolean(state.hasShip));
}

export function updateCrewHud(list = []) {
  if (!el.crewHud) return;
  const active = (list || []).filter((c) => c.recruited);
  el.crewHud.innerHTML = active.map((c) => (
    `<span class="crew-chip" title="${c.desc || ''}">${c.icon} <b>${c.name}</b><small>${c.role}</small></span>`
  )).join('');
}

export function updateFruitHud(info) {
  fruitInfo = info && info.fruit ? info : null;
  if (el.skillBtn) {
    const has = Boolean(fruitInfo?.fruit);
    el.skillBtn.classList.toggle('hidden', !has);
    if (has) {
      const { fruit, ready, cooldown, weak } = fruitInfo;
      if (el.skillIcon) el.skillIcon.textContent = fruit.icon;
      el.skillBtn.title = `${fruit.skill.name} (Q): ${fruit.skill.desc}`;
      el.skillBtn.classList.toggle('ready', Boolean(ready));
      el.skillBtn.classList.toggle('weak', Boolean(weak));
      el.skillBtn.classList.toggle('cooling', cooldown > 0);
      el.skillCd.textContent = weak ? '🌊' : cooldown > 0 ? `${Math.ceil(cooldown)}s` : 'Q';
    }
  }
  if (el.fruitValue) {
    el.fruitValue.textContent = fruitInfo?.fruit
      ? `${fruitInfo.fruit.icon} ${fruitInfo.fruit.name}${fruitInfo.weak ? ' · 🌊' : ''}`
      : 'Keine';
  }
}

export function updateEnvironment(weather, hour) {
  if (!el.weatherIcon) return;
  const h = parseInt(hour, 10);
  const night = h >= 20 || h < 5;
  el.weatherIcon.textContent = night
    ? (weather.type === 'clear' || weather.type === 'partly' ? '🌙' : weather.icon)
    : weather.icon;
  el.weatherLabel.textContent = weather.label;
  el.weatherTime.textContent = hour;
  el.weatherTime.dataset.type = weather.type;
  el.weatherLabel.dataset.type = weather.type;
}

let sailingUi = false;
export function setSailing(on) {
  if (sailingUi === on) return;
  sailingUi = on;
  if (!el.shipcard) return;
  el.shipcard.classList.toggle('sailing', on);
  el.shipcardTitle.textContent = on ? `⛵ ${state.shipName} · Auf See` : '🏴‍☠️ Freier Seefahrer';
  el.helpText.innerHTML = on
    ? 'W / S oder Joystick: Fahrt &amp; Bremsen<br>A / D: Ruder · ⚔ / Leertaste: Breitseite<br>E: Anlegen, sobald Land in Sicht ist'
    : 'Joystick / WASD: bewegen · ⚔ angreifen · Q: Frucht<br>E: Aktion · V: Bau-Menü · rechts: Bauen &amp; Survival<br>60 km Open World · 9 Inseln · 9 Schätze';
}

export function updateCompass(angleRad, text) {
  el.compassArrow.style.transform = `rotate(${angleRad}rad)`;
  el.compassText.textContent = text;
}

export function updateOverlays() {
  el.drunkOverlay.style.opacity = String(Math.min(0.92, state.tipsy / 100 * 0.95));
}

let hurtTimer = 0;
export function flashHurt() {
  el.hurtOverlay.style.opacity = '0.9';
  clearTimeout(hurtTimer);
  hurtTimer = setTimeout(() => { el.hurtOverlay.style.opacity = '0'; }, 190);
}

export function updateBag() {
  if (el.bagName) el.bagName.textContent = state.name || "Käpt'n Sturm";
  el.bagWeapon.textContent = weaponName();
  el.bagArmor.textContent = ARMORS[state.armorTier]?.name ?? 'Keine';
  el.bagGold.textContent = fmt(state.gold);
  el.bagTreasures.textContent = `${state.found} / ${TREASURE_GOAL}`;
  el.bagIron.textContent = `${state.iron}`;
  if (el.bagWood) el.bagWood.textContent = `${state.wood}`;
  if (el.bagShip) el.bagShip.textContent = state.hasShip ? `${state.shipName} · seetüchtig` : 'Nicht gebaut';
  if (el.bagFruit) {
    el.bagFruit.textContent = fruitInfo?.fruit
      ? `${fruitInfo.fruit.icon} ${fruitInfo.fruit.name}${fruitInfo.weak ? ' · 🌊 geschwächt' : ''}`
      : (state.hasFruit ? 'Kraftfrucht gegessen' : 'Keine');
  }
  el.bagMap.textContent = state.hasMap ? 'Gekauft' : (state.hasCompass ? 'Kompass an Bord' : 'Nicht gekauft');
  el.bagBounty.textContent = fmt(state.bounty);
  if (el.bagRank) el.bagRank.textContent = bountyRank().name;
  if (el.bagCrew) el.bagCrew.textContent = `${state.crew?.length || 0} / 6`;
  const bossCount = Object.values(state.bosses || {}).filter(Boolean).length;
  if (el.bagBosses) el.bagBosses.textContent = `${bossCount} / 9`;
  if (el.bagQuests) el.bagQuests.textContent = `${state.questsDone?.length || 0} / 9`;
  if (el.bagBuilds) el.bagBuilds.textContent = `${state.placedBuilds ?? 0} / ${BUILD_LIMIT}`;
  if (el.bagBestwave) el.bagBestwave.textContent = `${state.survival?.bestWave || 0}`;
  el.bagNote.textContent = fruitInfo?.fruit
    ? `${fruitInfo.fruit.icon} ${fruitInfo.fruit.name}: ${fruitInfo.fruit.skill.desc} Drücke Q für die aktive Fähigkeit – aber meide Seewasser, dort bist du geschwächt.`
    : (state.hasFruit
      ? 'Die Kraftfrucht wirkt: Du bist stärker und zäher als jeder gewöhnliche Pirat.'
      : 'Tipp: Im Kontor gibt es Bauholz, Bündel, Elixiere und Ankauf; in Schmiede, Werft und Taverne findest du Ausrüstung und Stärkung. Mit V öffnest du das Bau-Menü samt Bordbasar, über 🧟 Survival startest du den Überlebensmodus mit Hunger, Durst und Gegnerwellen.');
}

export function bagVisible() { return el.bagMenu.classList.contains('show'); }
export function openBag() { updateBag(); el.bagMenu.classList.add('show'); handlers.onModalChange?.(); }
export function hideBag() { el.bagMenu.classList.remove('show'); handlers.onModalChange?.(); }

export function serviceVisible() { return el.serviceMenu.classList.contains('show'); }
export function menuVisible() { return el.gameMenu.classList.contains('show'); }

export function openService(station) {
  currentStation = station;
  el.serviceMenu.classList.add('show');
  renderService();
  handlers.onModalChange?.();
}

export function closeService() {
  el.serviceMenu.classList.remove('show');
  currentStation = null;
  handlers.onServiceClose?.();
  handlers.onModalChange?.();
}

function itemCard({ icon, name, desc, owned, cost, disabled, label, action, id }) {
  return `<div class="item-card${owned ? ' owned' : ''}">
    <div class="item-icon">${icon}</div>
    <div class="item-info"><strong>${name}</strong><span>${desc}</span></div>
    <div class="item-side">
      <span class="item-cost">${cost}</span>
      <button class="item-buy" data-action="${action}" data-id="${id}" ${disabled ? 'disabled' : ''}>${label}</button>
    </div>
  </div>`;
}

export function renderService() {
  const station = currentStation;
  if (!station) return;
  el.serviceKicker.textContent = station.kicker;
  el.serviceIcon.textContent = station.icon;
  el.serviceTitle.textContent = station.title;
  el.serviceSubtitle.textContent = station.subtitle;
  el.serviceGold.textContent = fmt(state.gold);
  el.serviceNote.textContent = station.note || '';
  el.tipsyWrap.classList.toggle('show', station.kind === 'bar');
  el.tipsyBar.style.width = `${Math.min(100, state.tipsy)}%`;
  el.tipsyPct.textContent = `${Math.round(state.tipsy)}%`;

  if (station.kind === 'shop') {
    let html = `<div class="service-section-title">Vorräte, Material &amp; Ausrüstung</div>`;
    html += SHOP_ITEMS.map((item) => {
      const owned = Boolean(item.once && state[item.once]);
      const short = state.gold < item.price;
      const cost = owned
        ? '<span class="short">Bereits gekauft</span>'
        : `🪙 ${item.price}${short ? ' <span class="short">· zu wenig</span>' : ''}`;
      return itemCard({
        icon: item.icon, name: item.name, desc: item.desc, owned,
        cost, disabled: owned || short,
        label: owned ? 'GEKAUFT' : 'KAUFEN', action: 'buy', id: item.id
      });
    }).join('');
    html += `<div class="service-section-title">Ankauf · überschüssiges Material verkaufen</div>`;
    html += SELL_ITEMS.map((item) => {
      const have = state[item.resource] ?? 0;
      const empty = have < 1;
      const cost = empty
        ? `<span class="short">Kein ${item.label} an Bord</span>`
        : `+🪙 ${item.price} · Bestand ${have}`;
      return itemCard({
        icon: item.icon, name: item.name,
        desc: `Verkaufe 1× ${item.label} an den Kontor und erhalte ${item.price} Dublonen.`,
        owned: false, cost, disabled: empty,
        label: 'VERKAUFEN', action: 'sell', id: item.id
      });
    }).join('');
    el.serviceList.innerHTML = html;
  } else if (station.kind === 'smith') {
    el.serviceList.innerHTML = RECIPES.map((recipe) => {
      const owned = recipe.owned();
      const missingReq = !recipe.requires();
      const missingIron = state.iron < recipe.iron;
      const missingGold = state.gold < recipe.gold;
      const disabled = owned || missingReq || missingIron || missingGold;
      const label = owned ? 'GESCHMIEDET' : missingReq ? 'GESPERRT' : missingIron ? 'ZU WENIG ERZ' : missingGold ? 'ZU WENIG GOLD' : 'SCHMIEDEN';
      const cost = owned
        ? '<span class="short">In deinem Besitz</span>'
        : `⛏️ ${recipe.iron} Erz · 🪙 ${recipe.gold}${missingReq ? ` · <span class="short">${recipe.requireText}</span>` : ''}`;
      return itemCard({
        icon: recipe.icon, name: recipe.name, desc: recipe.desc, owned, cost, disabled,
        label, action: 'craft', id: recipe.id
      });
    }).join('');
  } else if (station.kind === 'bar') {
    el.serviceList.innerHTML = DRINKS.map((drink) => {
      const short = state.gold < drink.price;
      const cost = `🪙 ${drink.price}${short ? ' <span class="short">· zu wenig</span>' : ''}`;
      return itemCard({
        icon: drink.icon, name: drink.name, desc: drink.desc, owned: false,
        cost, disabled: short, label: 'TRINKEN', action: 'drink', id: drink.id
      });
    }).join('');
  } else if (station.kind === 'shipyard') {
    const r = SHIP_RECIPE;
    const ownedShip = state.hasShip;
    let html = '';
    if (!ownedShip) {
      const missingGold = state.gold < r.gold;
      const missingIron = state.iron < r.iron;
      const missingWood = state.wood < r.wood;
      const disabled = missingGold || missingIron || missingWood;
      const label = missingWood ? 'ZU WENIG HOLZ' : missingIron ? 'ZU WENIG ERZ' : missingGold ? 'ZU WENIG GOLD' : 'SCHIFF BAUEN';
      const cost = `🪙 ${r.gold} · ⛏️ ${r.iron} Erz · 🪵 ${r.wood} Holz`;
      html += itemCard({
        icon: r.icon, name: r.name, desc: r.desc, owned: false, cost, disabled,
        label, action: 'ship', id: r.id
      });
    }
    for (const up of SHIP_UPGRADES) {
      const ownedUp = state.shipTier >= up.tier;
      const prevOk = state.shipTier >= up.tier - 1;
      const needsShip = !state.hasShip;
      const missingGold = state.gold < up.gold;
      const missingIron = state.iron < up.iron;
      const missingWood = state.wood < up.wood;
      const disabled = ownedUp || needsShip || !prevOk || missingGold || missingIron || missingWood;
      const label = ownedUp ? 'INSTALLIERT'
        : needsShip ? 'SCHIFF ZUERST'
        : !prevOk ? 'VORSTUFE FEHLT'
        : missingWood ? 'ZU WENIG HOLZ'
        : missingIron ? 'ZU WENIG ERZ'
        : missingGold ? 'ZU WENIG GOLD'
        : 'EINBAUEN';
      const cost = ownedUp
        ? '<span class="short">Bereits verbaut</span>'
        : `🪙 ${up.gold} · ⛏️ ${up.iron} Erz · 🪵 ${up.wood} Holz`;
      html += itemCard({
        icon: up.icon, name: `Stufe ${up.tier} · ${up.name}`, desc: up.desc, owned: ownedUp,
        cost, disabled, label, action: 'upgrade', id: String(up.tier)
      });
    }
    html += `<div class="ship-build-note">${ownedShip
      ? `Deine ${state.shipName} liegt am Hafensteg. Stufe ${state.shipTier}/3 · Rumpf ${Math.ceil(state.shipHp)}/${state.shipMaxHp}. Upgrades verbessern Tempo, Breitseiten und Robustheit.`
      : r.note}</div>`;
    el.serviceList.innerHTML = html;
  }
}

// ------------------------------------------------------- survival & build UI
export function updateSurvivalHud(info) {
  const active = Boolean(info?.active);
  el.survivalHud?.classList.toggle('show', active);
  document.body.classList.toggle('survival-active', active);
  if (el.survivalToggle) {
    el.survivalToggle.textContent = active ? '🛑 SURVIVAL-MODUS BEENDEN' : '🧟 SURVIVAL-MODUS STARTEN';
  }
  if (el.survivalBtn) {
    el.survivalBtn.classList.toggle('active', active);
    const span = el.survivalBtn.querySelector('span');
    if (span) span.textContent = active ? 'BEENDEN' : 'SURVIVAL';
  }
  if (!active || !el.survivalHud) return;
  const wave = Math.max(0, info.wave || 0);
  const alive = info.alive || 0;
  el.survivalWave.textContent = wave > 0 ? `Welle ${wave}` : 'Bereit';
  el.survivalTimer.textContent = info.inWave
    ? `Welle läuft · ${alive} Gegner`
    : `Nächste Welle in ${Math.max(0, Math.ceil(info.nextWaveIn || 0))}s`;
  el.survivalScore.textContent = `${fmt(info.score || 0)} Pkt.`;
  const hunger = Math.max(0, Math.min(100, Math.round(info.hunger ?? 100)));
  const thirst = Math.max(0, Math.min(100, Math.round(info.thirst ?? 100)));
  el.survivalHunger.style.width = `${hunger}%`;
  el.survivalHunger.style.background = hunger < 25
    ? 'linear-gradient(90deg, #ff5548, #ff9a52)'
    : 'linear-gradient(90deg, #e29c3f, #ffd36b)';
  el.survivalHungerVal.textContent = `${hunger}%`;
  el.survivalThirst.style.width = `${thirst}%`;
  el.survivalThirst.style.background = thirst < 25
    ? 'linear-gradient(90deg, #ff5548, #ff9a52)'
    : 'linear-gradient(90deg, #4a9fd8, #7fd8f2)';
  el.survivalThirstVal.textContent = `${thirst}%`;
  el.survivalEnemies.textContent = `Gegner: ${alive}`;
  el.survivalBest.textContent = `Bestwelle: ${Math.max(info.bestWave || 0, wave)}`;
}

export function buildVisible() { return Boolean(el.buildMenu?.classList.contains('show')); }

export function openBuild(tab = 'build') {
  buildTab = tab === 'bord' ? 'bord' : 'build';
  renderBuild();
  el.buildMenu?.classList.add('show');
  handlers.onModalChange?.();
}

export function closeBuild() {
  if (!buildVisible()) return;
  el.buildMenu?.classList.remove('show');
  handlers.onModalChange?.();
}

export function renderBuild() {
  if (!el.buildList) return;
  const builtCount = state.placedBuilds ?? 0;
  el.buildGold.textContent = fmt(state.gold);
  el.buildWood.textContent = `${state.wood}`;
  el.buildIron.textContent = `${state.iron}`;
  el.buildCount.textContent = `${builtCount}/${BUILD_LIMIT}`;
  el.buildTabs?.querySelectorAll('button[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === buildTab);
  });
  if (buildTab === 'build') {
    const limitReached = builtCount >= BUILD_LIMIT;
    el.buildNote.textContent = 'Bauwerke werden 3 m vor dir platziert – dreh dich vorher in die richtige Richtung.';
    el.buildList.innerHTML = BUILDABLES.map((spec) => {
      const missingGold = state.gold < spec.gold;
      const missingWood = state.wood < spec.wood;
      const missingIron = state.iron < spec.iron;
      const disabled = limitReached || missingGold || missingWood || missingIron;
      const label = limitReached ? 'LIMIT ERREICHT'
        : missingWood ? 'ZU WENIG HOLZ'
        : missingIron ? 'ZU WENIG ERZ'
        : missingGold ? 'ZU WENIG GOLD'
        : 'BAUEN';
      const cost = `🪙 ${spec.gold} · 🪵 ${spec.wood} · ⛏️ ${spec.iron}`;
      return itemCard({
        icon: spec.icon, name: spec.name, desc: spec.desc, owned: false,
        cost, disabled, label, action: 'build', id: spec.id
      });
    }).join('');
  } else {
    el.buildNote.textContent = 'Bordbasar: Lieferung per Kurier mit kleinem Aufschlag – funktioniert überall, auch im Survival-Modus.';
    el.buildList.innerHTML = BORD_ITEMS.map((item) => {
      const short = state.gold < item.price;
      const cost = `🪙 ${item.price}${short ? ' <span class="short">· zu wenig</span>' : ''}`;
      return itemCard({
        icon: item.icon, name: item.name, desc: item.desc, owned: false,
        cost, disabled: short, label: 'LIEFERN', action: 'bordbuy', id: item.id
      });
    }).join('');
  }
}

export function openMenu(title, text, primaryLabel = 'WEITER SPIELEN', hideSecondary = false, hideSurvival = false) {
  el.menuTitle.textContent = title;
  el.menuText.textContent = text;
  el.resume.textContent = primaryLabel;
  el.restart.style.display = hideSecondary ? 'none' : '';
  if (el.survivalToggle) el.survivalToggle.style.display = hideSurvival ? 'none' : '';
  el.bagMenu.classList.remove('show');
  el.serviceMenu.classList.remove('show');
  el.buildMenu?.classList.remove('show');
  el.gameMenu.classList.add('show');
  handlers.onModalChange?.();
}

export function closeMenu() {
  el.gameMenu.classList.remove('show');
  handlers.onModalChange?.();
}

export function anyModalOpen() {
  return creatorVisible() || bagVisible() || serviceVisible() || menuVisible() || buildVisible();
}
