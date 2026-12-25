import { state, SHOP_ITEMS, RECIPES, DRINKS, ARMORS, TREASURE_GOAL, SHIP_RECIPE, weaponName, fmt } from './state.js';

const $ = (id) => document.getElementById(id);

const el = {
  hpValue: $('hp-value'), hpbar: $('hpbar'), gold: $('gold'),
  quest: $('quest'), questTitle: $('quest-title'),
  discover: $('discover'), discoverbar: $('discoverbar'),
  weaponValue: $('weapon-value'), armorValue: $('armor-value'),
  islandCount: $('island-count'), bountyValue: $('bounty-value'),
  compassRow: $('compass-row'), compassArrow: $('compass-arrow'), compassText: $('compass-text'),
  interact: $('interact'), toast: $('toast'),
  joystick: $('joystick'), joyKnob: $('joy-knob'),
  bagBtn: $('bag-btn'), attackBtn: $('attack-btn'),
  bagMenu: $('bag-menu'), closeBag: $('close-bag'),
  bagWeapon: $('bag-weapon'), bagArmor: $('bag-armor'), bagGold: $('bag-gold'),
  bagTreasures: $('bag-treasures'), bagIron: $('bag-iron'), bagWood: $('bag-wood'),
  bagShip: $('bag-ship'), bagFruit: $('bag-fruit'),
  bagMap: $('bag-map'), bagBounty: $('bag-bounty'), bagNote: $('bag-note'),
  shipValue: $('ship-value'), weatherIcon: $('weather-icon'), weatherLabel: $('weather-label'),
  weatherTime: $('weather-time'), shipcard: $('shipcard'), shipcardTitle: $('shipcard-title'),
  helpText: $('help-text'),
  serviceMenu: $('service-menu'), serviceKicker: $('service-kicker'),
  serviceIcon: $('service-icon'), serviceTitle: $('service-title'),
  serviceSubtitle: $('service-subtitle'), serviceGold: $('service-gold'),
  serviceList: $('service-list'), tipsyWrap: $('tipsy-wrap'),
  tipsyBar: $('tipsy-bar'), tipsyPct: $('tipsy-pct'),
  serviceNote: $('service-note'), serviceClose: $('service-close'),
  gameMenu: $('game-menu'), menuTitle: $('menu-title'), menuText: $('menu-text'),
  resume: $('resume'), restart: $('restart'),
  hurtOverlay: $('hurt-overlay'), drunkOverlay: $('drunk-overlay')
};

export const joy = { x: 0, y: 0, active: false };
let handlers = {};
let toastTimer = 0;
let currentStation = null;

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
    else if (action === 'craft') handlers.onCraft?.(id);
    else if (action === 'drink') handlers.onDrink?.(id);
    else if (action === 'ship') handlers.onShip?.(id);
    renderService();
  });

  el.interact.addEventListener('click', () => handlers.onInteract?.());
  el.attackBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); handlers.onAttack?.(); });
  el.attackBtn.addEventListener('click', () => handlers.onAttack?.());

  el.resume.addEventListener('click', () => handlers.onResume?.());
  el.restart.addEventListener('click', () => handlers.onRestart?.());
  el.gameMenu.addEventListener('click', (e) => { if (e.target === el.gameMenu) handlers.onResume?.(); });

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
  const pct = Math.round(state.found / TREASURE_GOAL * 100);
  el.discover.textContent = `${pct}%`;
  el.discoverbar.style.width = `${pct}%`;

  if (state.won) {
    el.questTitle.textContent = 'König der Piraten';
    el.quest.textContent = `Alle ${TREASURE_GOAL} Schätze sind geborgen! Die Meere gehören dir.`;
  } else if (state.hasShip) {
    el.questTitle.textContent = 'Kurs auf die sieben Inseln';
    el.quest.textContent = `Die ${state.shipName} liegt am Steg. Bereise die 60-km-Welt und finde alle Schätze · ${state.found}/${TREASURE_GOAL}`;
  } else {
    el.questTitle.textContent = 'Die Schätze der sieben Inseln';
    el.quest.textContent = `Baue in der Werft ein Schiff, bereise die 60-km-Welt und finde alle Schätze · ${state.found}/${TREASURE_GOAL}`;
  }
  el.compassRow.classList.toggle('show', state.hasMap || state.hasCompass);
  updateBag();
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
  el.shipcardTitle.textContent = on ? '⛵ MS Freiheit · Auf See' : '🏴‍☠️ Freier Seefahrer';
  el.helpText.innerHTML = on
    ? 'W / S oder Joystick: Fahrt &amp; Bremsen<br>A / D: Ruder · Ziehen: Kamera<br>E: Anlegen, sobald Land in Sicht ist'
    : 'Joystick / WASD: bewegen · ⚔ angreifen<br>Türen, Händler &amp; Schiffe: E / Aktion<br>60 km Open World · 7 Inseln · 7 Schätze';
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
  el.bagWeapon.textContent = weaponName();
  el.bagArmor.textContent = ARMORS[state.armorTier]?.name ?? 'Keine';
  el.bagGold.textContent = fmt(state.gold);
  el.bagTreasures.textContent = `${state.found} / ${TREASURE_GOAL}`;
  el.bagIron.textContent = `${state.iron}`;
  if (el.bagWood) el.bagWood.textContent = `${state.wood}`;
  if (el.bagShip) el.bagShip.textContent = state.hasShip ? `${state.shipName} · seetüchtig` : 'Nicht gebaut';
  el.bagFruit.textContent = state.hasFruit ? 'Gegessen (+25 LP, +1 Schaden)' : 'Nicht gegessen';
  el.bagMap.textContent = state.hasMap ? 'Gekauft' : (state.hasCompass ? 'Kompass an Bord' : 'Nicht gekauft');
  el.bagBounty.textContent = fmt(state.bounty);
  el.bagNote.textContent = state.hasFruit
    ? 'Die Teufelsfrucht wirkt: Du bist stärker und zäher als jeder gewöhnliche Pirat.'
    : 'Tipp: Im Kontor gibt es Bauholz und Ausrüstung, in der Schmiede Rüstungen, in der Werft die MS Freiheit und in der Taverne stärkende Getränke.';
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
    el.serviceList.innerHTML = SHOP_ITEMS.map((item) => {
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
    const owned = state.hasShip;
    const missingGold = state.gold < r.gold;
    const missingIron = state.iron < r.iron;
    const missingWood = state.wood < r.wood;
    const disabled = owned || missingGold || missingIron || missingWood;
    const label = owned ? 'GEBAUT' : missingWood ? 'ZU WENIG HOLZ' : missingIron ? 'ZU WENIG ERZ' : missingGold ? 'ZU WENIG GOLD' : 'SCHIFF BAUEN';
    const cost = owned
      ? '<span class="short">Liegt am Hafensteg</span>'
      : `🪙 ${r.gold} · ⛏️ ${r.iron} Erz · 🪵 ${r.wood} Holz`;
    el.serviceList.innerHTML = itemCard({
      icon: r.icon, name: r.name, desc: r.desc, owned, cost, disabled,
      label, action: 'ship', id: r.id
    }) + `<div class="ship-build-note">${r.note}</div>`;
  }
}

export function openMenu(title, text, primaryLabel = 'WEITER SPIELEN', hideSecondary = false) {
  el.menuTitle.textContent = title;
  el.menuText.textContent = text;
  el.resume.textContent = primaryLabel;
  el.restart.style.display = hideSecondary ? 'none' : '';
  el.bagMenu.classList.remove('show');
  el.serviceMenu.classList.remove('show');
  el.gameMenu.classList.add('show');
  handlers.onModalChange?.();
}

export function closeMenu() {
  el.gameMenu.classList.remove('show');
  handlers.onModalChange?.();
}

export function anyModalOpen() {
  return bagVisible() || serviceVisible() || menuVisible();
}
