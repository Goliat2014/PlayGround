// DOM user interface: HUD, minimap, world labels, dialogue, modals and menus.
// State logic lives in src/systems/state.js; this file only renders and dispatches.
import * as THREE from 'three';
import { icon } from './icons.js';
import { ITEMS, FRUITS, EQUIP_SLOTS, RARITY, ITEM_CATEGORIES } from '../data/items.js';
import {
  QUESTS, QUEST_BY_ID, STATIONS, RECIPES, SHIPS, SHIP_ORDER, SKILL_DEFS, SKILL_XP,
  skillLevel, nextSkillXp, playerXpForLevel, NPCS, SHOPS, LORE_LINES,
} from '../data/content.js';
import { BIOMES, ISLANDS, ISLAND_BY_ID } from '../data/islands.js';
import * as S from '../systems/state.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (v, max) => `${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100)).toFixed(1)}%`;
const clamp01 = v => Math.max(0, Math.min(1, v));
const hex = n => '#' + (n & 0xffffff).toString(16).padStart(6, '0');
const _v = new THREE.Vector3();

export const QUICK_ITEMS = ['bandage', 'fresh_water', 'cooked_fish', 'rum', 'campfire_kit'];
const CAT_ORDER = ['weapon', 'armor', 'tool', 'trinket', 'fruit', 'food', 'drink', 'heal', 'placeable', 'map', 'seed', 'ship', 'quest', 'resource'];
const MAP_HALF = 4700;
const DANGER_LABEL = ['', 'Calm', 'Troubled', 'Dangerous', 'Deadly', 'Legendary'];
const FACTION_LABEL = { free: 'Free Ports', navy: 'Royal Navy', pirates: 'Black Tide', merchants: 'Merchant Concord', none: 'Unclaimed' };

function itemMeta(id) {
  const d = ITEMS[id];
  if (!d) return '';
  return `${ITEM_CATEGORIES[d.type] || 'Item'} · ${RARITY[d.rarity]?.label || 'Common'} · ${d.value} gold`;
}
function biomeOf(meta) { return BIOMES[meta.biome] || BIOMES.temperate; }

export class UI {
  constructor(game) {
    this.game = game;
    this.modal = null;          // { type, data }
    this.dialogue = null;       // npc currently talking
    this._dlgOptions = [];
    this._dirty = true;
    this._prev = {};
    this._hudT = 0;
    this._miniT = 0;
    this._trackerT = 0;
    this._labelPool = [];
    this._toastCount = 0;
    this.mapSelected = null;
    this._bannerTimer = null;
    this._bind();
    this._buildHotbar();
  }

  // ── Wiring ─────────────────────────────────────────────────────────────────
  _bind() {
    const g = this.game;
    const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };

    on('menu-new', 'click', () => { g.audio.init(); g.startNew(); });
    on('menu-continue', 'click', () => { g.audio.init(); g.continueGame(); });
    on('menu-help', 'click', () => this.openHelp());
    on('menu-sound', 'click', () => g.toggleSound());
    on('hb-sound', 'click', () => g.toggleSound());
    on('hb-menu', 'click', () => { if (g.mode === 'play') this.openPause(); });
    on('death-btn', 'click', () => g.respawn());
    on('modal-close', 'click', () => this.closeModal());

    const modal = $('modal');
    if (modal) {
      modal.addEventListener('mousedown', e => { if (e.target === modal) this.closeModal(); });
    }
    const body = $('modal-body');
    if (body) {
      body.addEventListener('click', e => {
        const t = e.target.closest('[data-act]');
        if (!t || t.disabled) return;
        this._onModalAction(t.dataset.act, t.dataset, t);
      });
      body.addEventListener('change', e => {
        const t = e.target.closest('[data-change]');
        if (t) this._onModalChange(t.dataset.change, t.dataset, t);
      });
    }
    const dlgOpts = $('dlg-options');
    if (dlgOpts) {
      dlgOpts.addEventListener('click', e => {
        const b = e.target.closest('[data-opt]');
        if (!b) return;
        const fn = this._dlgOptions[Number(b.dataset.opt)];
        if (fn && fn.act) fn.act();
      });
    }
    const ui = $('ui');
    if (ui) {
      ui.addEventListener('click', e => {
        if (e.target.closest('.btn, .tab, .hud-btn, .slot, .icon-btn, .equip-slot, .tbtn')) g.audio.sfx('click');
      });
    }
  }

  _buildHotbar() {
    const el = $('hotbar');
    if (!el) return;
    el.innerHTML = QUICK_ITEMS.map((id, i) => {
      const def = ITEMS[id];
      return `<button class="slot" type="button" data-quick="${i}" title="${esc(def.name)}">
        <span class="slot-key">${i + 1}</span>
        <span class="slot-icon">${icon(def.icon, 24)}</span>
        <span class="slot-qty"></span>
        <span class="slot-name">${esc(def.name)}</span>
      </button>`;
    }).join('');
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-quick]');
      if (b) this.useQuickSlot(Number(b.dataset.quick));
    });
  }

  // ── Visibility / blocking ──────────────────────────────────────────────────
  isBlocking() {
    const g = this.game;
    if (g.mode !== 'play') return true;
    const modal = $('modal'), dlg = $('dialogue');
    return (modal && !modal.classList.contains('hidden')) || (dlg && !dlg.classList.contains('hidden'));
  }
  showHUD(show) { const h = $('hud'); if (h) h.classList.toggle('hidden', !show); }
  showMenu(show) { const m = $('main-menu'); if (m) m.classList.toggle('hidden', !show); }
  showDeath(show, data) {
    const d = $('death'); if (!d) return;
    if (data) {
      const t = $('death-title'), p = $('death-text');
      if (t) t.textContent = data.title || 'Lost to the Deep';
      if (p) p.textContent = data.text || 'The sea takes its due, but a captain always washes ashore again.';
    }
    d.classList.toggle('hidden', !show);
  }
  markDirty() { this._dirty = true; }

  // ── Fade, banner, toasts, floaters ─────────────────────────────────────────
  fade(text = 'Charting the waters…') {
    const f = $('fader'); if (!f) return;
    f.innerHTML = `<div class="fader-text">${esc(text)}</div>`;
    f.classList.add('on');
  }
  unfade() { const f = $('fader'); if (f) f.classList.remove('on'); }

  banner(title, sub = '', ms = 3400) {
    const el = $('banner'); if (!el) return;
    el.innerHTML = `<strong>${esc(title)}</strong>${sub ? `<span>${esc(sub)}</span>` : ''}`;
    el.classList.remove('hidden');
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => el.classList.add('hidden'), ms);
  }

  toast(msg, kind = '', iconName = null) {
    const el = $('toasts'); if (!el || !msg) return;
    const d = document.createElement('div');
    d.className = 'toast' + (kind ? ' ' + kind : '');
    d.innerHTML = (iconName ? icon(iconName, 16) : '') + `<span>${esc(msg)}</span>`;
    el.appendChild(d);
    while (el.children.length > 5) el.removeChild(el.firstChild);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 340); }, 3700);
  }

  floater(worldPos, text, cls = '') {
    const p = this.game.project(worldPos);
    if (!p.visible) return;
    const root = $('floaters'); if (!root) return;
    const el = document.createElement('div');
    el.className = 'floater ' + cls;
    el.textContent = text;
    el.style.left = `${p.x.toFixed(1)}px`; el.style.top = `${p.y.toFixed(1)}px`;
    root.appendChild(el);
    while (root.children.length > 28) root.removeChild(root.firstChild);
    setTimeout(() => el.remove(), 1080);
  }

  // ── HUD ────────────────────────────────────────────────────────────────────
  updateHUD(dt = 0) {
    const g = this.game, st = g.state;
    if (!st) return;
    const P = this._prev;

    // Sound button reflects state
    if (P.sound !== st.settings.sound || this._dirty) {
      P.sound = st.settings.sound;
      const on = !!st.settings.sound;
      const ms = $('menu-sound'); if (ms) ms.textContent = `Sound: ${on ? 'On' : 'Off'}`;
      const bs = $('hb-sound'); if (bs) bs.innerHTML = `<span class="hb-ic">${icon(on ? 'sound' : 'mute', 18)}</span>`;
    }

    if (g.mode === 'play') {
      const stats = S.computeStats(st);
      const setText = (id, key, val) => { if (P[key] !== val) { P[key] = val; const el = $(id); if (el) el.textContent = val; } };
      const setW = (id, key, val) => { if (P[key] !== val) { P[key] = val; const el = $(id); if (el) el.style.width = val; } };
      setText('v-title', 'title', st.title || 'Castaway');
      setText('v-level', 'level', `Level ${st.level}`);
      setText('v-gold', 'gold', String(st.gold));
      setText('v-gems', 'gems', String(st.gems));
      setW('bar-hp', 'hpW', pct(st.hp, stats.maxHp));
      setText('txt-hp', 'hpT', `${Math.ceil(st.hp)} / ${stats.maxHp}`);
      setW('bar-stamina', 'stW', pct(st.stamina, stats.maxStamina));
      setW('bar-hunger', 'huW', pct(st.hunger, 100));
      setW('bar-thirst', 'thW', pct(st.thirst, 100));
      const need = playerXpForLevel(st.level);
      setW('bar-xp', 'xpW', pct(st.xp, need));
      // Low vitals pulse (cheap class toggle)
      const low = st.hp / stats.maxHp < 0.28;
      if (P.low !== low) { P.low = low; const v = $('vitals'); if (v) v.classList.toggle('critical', low); }

      // Ship HUD
      const showShip = !!g.aboard;
      if (P.showShip !== showShip) {
        P.showShip = showShip;
        const sh = $('ship-hud'); if (sh) sh.classList.toggle('hidden', !showShip);
        const bf = $('btn-fire'); if (bf) bf.classList.toggle('hidden', !showShip);
        const bj = $('btn-jump'); if (bj) bj.classList.toggle('hidden', showShip);
        const bi = $('btn-interact'); if (bi) bi.textContent = showShip ? 'LAND' : 'USE';
        if (!showShip) { const p = $('prompt'); if (p) p.classList.add('hidden'); }
      }
      if (showShip && g.ship) {
        const s = g.ship;
        setText('ship-name', 'shipName', `${s.def.name} — ${s.def.class}`);
        setText('ship-speed', 'shipSpd', `${(Math.abs(s.speed) * 0.42).toFixed(1)} kn`);
        setW('bar-hull', 'hullW', pct(s.hp, s.maxHp));
        setText('txt-hull', 'hullT', `Hull ${Math.ceil((s.hp / s.maxHp) * 100)}%`);
      }
    }

    // Dirty-driven panels (tracker + quick-bar)
    this._trackerT -= dt;
    if (this._dirty || this._trackerT <= 0) {
      this._trackerT = 0.45;
      this._renderTracker();
      this._updateHotbar();
      this._dirty = false;
    }
  }

  _updateHotbar() {
    const st = this.game.state; const el = $('hotbar'); if (!el || !st) return;
    el.querySelectorAll('[data-quick]').forEach(b => {
      const id = QUICK_ITEMS[Number(b.dataset.quick)];
      const n = st.inv[id] || 0;
      const q = b.querySelector('.slot-qty'); if (q) q.textContent = n > 0 ? String(n) : '';
      b.classList.toggle('empty', n <= 0);
    });
  }

  _renderTracker() {
    const el = $('tracker-list'); const st = this.game.state; if (!el || !st) return;
    const active = QUESTS.filter(q => st.quests[q.id]?.status === 'active');
    let html = '';
    if (!active.length) {
      html = '<div class="tr-head">Captain\'s Log</div><div class="tr-obj">Speak with <b style="color:var(--gold-bright)">&nbsp;Harbor Master Elena&nbsp;</b> on the pier to begin.</div>';
    } else {
      html = '<div class="tr-head">' + icon('scroll', 13) + ' Captain\'s Log</div>';
      for (const q of active.slice(0, 4)) {
        const prog = S.progressFor(st, q);
        const todo = prog.list.filter(o => !o.done).slice(0, 2);
        html += `<div class="tr-quest ${q.main ? '' : 'tr-side'}">
          <div class="tr-title">${esc(q.title)}</div>
          ${todo.map(o => {
            let count = '';
            if (o.type === 'collect') count = ` (${Math.min(o.raw, o.count)}/${o.count})`;
            else if (o.count > 1) count = ` (${Math.min(o.cur, o.count)}/${o.count})`;
            return `<div class="tr-obj"><span class="bullet">▸</span><span>${esc(o.label || o.target)}${count}</span></div>`;
          }).join('')}
        </div>`;
      }
      if (active.length > 4) html += `<div class="tr-obj muted">+ ${active.length - 4} more in your quest journal (Q)</div>`;
    }
    el.innerHTML = html;
  }

  // ── Prompt ─────────────────────────────────────────────────────────────────
  setPrompt(inter) {
    const el = $('prompt'); if (!el) return;
    const key = this.game.aboard ? 'E' : 'E';
    if (!inter || !inter.label || this.isBlocking()) { el.classList.add('hidden'); this._promptSig = null; return; }
    const sig = key + '|' + inter.label;
    if (this._promptSig === sig) return;
    this._promptSig = sig;
    const k = $('prompt-key'), t = $('prompt-text');
    if (k) k.textContent = key;
    if (t) t.textContent = inter.label;
    el.classList.remove('hidden');
  }

  // ── World labels ───────────────────────────────────────────────────────────
  updateLabels() {
    const g = this.game, st = g.state, pool = this._labelPool;
    const labelRoot = $('labels');
    if (!labelRoot) return;
    if (g.mode !== 'play' || !g.world || !g.player) { for (const el of pool) el.style.display = 'none'; return; }
    const focus = g.aboard && g.ship ? g.ship : g.player;
    const fx = focus.x, fz = focus.z;
    const targets = [];
    for (const isl of g.world.loaded.values()) {
      for (const n of isl.npcs) {
        const dx = n.x - fx, dz = n.z - fz, d = Math.hypot(dx, dz);
        if (d > 26) continue;
        let mark = '', cls = 'world-label';
        const av = S.availableQuestFor(st, n.id);
        if (av) { mark = '<span class="wl-mark">!</span>'; cls += ' quest'; }
        else {
          const aq = S.activeQuestsFor(st, n.id);
          const ready = aq.find(q => q.turnin === n.id && S.progressFor(st, q).allDone);
          if (ready) { mark = '<span class="wl-mark turnin">?</span>'; cls += ' quest'; }
          else if (aq.length) { mark = '<span class="wl-mark" style="opacity:.75">…</span>'; if (aq.some(q => q.main)) cls += ' quest'; }
        }
        targets.push({ key: 'n:' + n.uid, x: n.x, y: n.y + 2.62, z: n.z, html: `${esc(n.name)}${mark}<span class="wl-title">${esc(n.title || '')}</span>`, cls });
      }
      for (const e of isl.enemies) {
        if (!e.alive) continue;
        const d = Math.hypot(e.x - fx, e.z - fz);
        if (e.boss ? d > 80 : (d > 30 || (d > e.aggro * 1.25 && e.hp >= e.maxHp))) continue;
        const top = 2.5 * (e.def.scale || 1) + 0.55;
        targets.push({ key: 'e:' + e.uid, x: e.x, y: e.y + top, z: e.z, html: `${esc(e.name)} · Lv ${e.level}`, cls: 'world-label' + (e.boss ? ' boss' : '') });
      }
      for (const fp of isl.fruitPickups) {
        if (fp.taken) continue;
        if (Math.hypot(fp.x - fx, fp.z - fz) > 16) continue;
        targets.push({ key: 'f:' + fp.id, x: fp.x, y: fp.y + 1.75, z: fp.z, html: esc(fp.label), cls: 'world-label quest' });
      }
      // Named NPCs that carry a marker are visible a little farther out
    }
    const w = window.innerWidth, h = window.innerHeight;
    let count = 0;
    for (const t of targets) {
      _v.set(t.x, t.y, t.z).project(g.camera);
      if (_v.z > 1 || _v.z < -1 || Math.abs(_v.x) > 1.18 || Math.abs(_v.y) > 1.25) continue;
      let el = pool[count];
      if (!el) { el = document.createElement('div'); el.className = 'world-label'; labelRoot.appendChild(el); pool.push(el); }
      const sx = (_v.x * 0.5 + 0.5) * w, sy = (-_v.y * 0.5 + 0.5) * h;
      el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
      el.style.left = '0'; el.style.top = '0';
      const sig = t.cls + '|' + t.html;
      if (el.dataset.sig !== sig) { el.dataset.sig = sig; el.className = t.cls; el.innerHTML = t.html; }
      el.style.display = 'block';
      count++;
    }
    for (let i = count; i < pool.length; i++) pool[i].style.display = 'none';
  }

  // ── Minimap ────────────────────────────────────────────────────────────────
  updateMinimap(dt = 0) {
    this._miniT -= dt;
    if (this._miniT > 0) return;
    this._miniT = 0.1;
    const g = this.game, st = g.state;
    if (g.mode !== 'play' || !g.world || !g.player) return;
    const c = $('minimap'); if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const W = c.width, H = c.height, cx = W / 2, cy = H / 2, R = W / 2;
    const focus = g.aboard && g.ship ? g.ship : g.player;
    const range = g.aboard ? 780 : 430;
    const scale = (R - 12) / range;
    const mx = x => cx + (x - focus.x) * scale, my = z => cy + (z - focus.z) * scale;

    // Ocean
    const grd = ctx.createRadialGradient(cx, cy, 8, cx, cy, R);
    grd.addColorStop(0, '#124e73'); grd.addColorStop(0.72, '#0c3452'); grd.addColorStop(1, '#071f33');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
    // Faint swell lines
    ctx.strokeStyle = 'rgba(140, 210, 240, 0.06)'; ctx.lineWidth = 2;
    for (let r = 60; r < R; r += 62) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }

    // Islands (all known sea charts; undiscovered ones are ghosted)
    for (const meta of ISLANDS) {
      const ix = mx(meta.x), iz = my(meta.z), rr = meta.r * scale * 0.95;
      if (ix < -rr - 20 || ix > W + rr + 20 || iz < -rr - 20 || iz > H + rr + 20) continue;
      const discovered = !!st.discovered[meta.id];
      ctx.beginPath(); ctx.arc(ix, iz, Math.max(2.5, rr), 0, Math.PI * 2);
      if (discovered) {
        ctx.fillStyle = hex(biomeOf(meta).grass); ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;
        ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(232, 210, 150, 0.85)'; ctx.stroke();
        if (rr > 13) {
          ctx.fillStyle = 'rgba(244, 231, 200, 0.88)'; ctx.font = '600 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 4;
          ctx.fillText(meta.name, ix, iz + rr + 11); ctx.shadowBlur = 0;
        }
      } else {
        ctx.fillStyle = 'rgba(34, 64, 90, 0.75)'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(170, 200, 225, 0.35)'; ctx.stroke(); ctx.setLineDash([]);
      }
    }

    // Active quest hint rings
    for (const q of QUESTS) {
      if (st.quests[q.id]?.status !== 'active') continue;
      const islId = q.type !== 'side' || true ? S.QUEST_HINTS[q.id] : null;
      const meta = islId && ISLAND_BY_ID[islId]; if (!meta) continue;
      const ix = mx(meta.x), iz = my(meta.z);
      if (ix < -40 || ix > W + 40 || iz < -40 || iz > H + 40) continue;
      ctx.beginPath(); ctx.arc(ix, iz, Math.max(10, meta.r * scale) + 8, 0, Math.PI * 2);
      ctx.lineWidth = 2.5; ctx.strokeStyle = q.main ? 'rgba(255, 214, 122, 0.95)' : 'rgba(120, 225, 225, 0.9)'; ctx.stroke();
    }

    // Loaded island detail dots
    for (const isl of g.world.loaded.values()) {
      if (Math.abs(isl.meta.x - focus.x) > range + isl.R || Math.abs(isl.meta.z - focus.z) > range + isl.R) continue;
      for (const s of isl.stations) { ctx.fillStyle = '#6fe3dd'; ctx.beginPath(); ctx.arc(mx(s.x), my(s.z), 2, 0, 6.3); ctx.fill(); }
      for (const n of isl.npcs) {
        const hasQ = !!S.availableQuestFor(st, n.id) || S.activeQuestsFor(st, n.id).length;
        ctx.fillStyle = hasQ ? '#ffe08a' : '#e8c77a';
        ctx.beginPath(); ctx.arc(mx(n.x), my(n.z), hasQ ? 3.4 : 2.3, 0, 6.3); ctx.fill();
      }
      for (const e of isl.enemies) {
        if (!e.alive) continue;
        ctx.fillStyle = e.boss ? '#ff8a5c' : '#e0503f';
        ctx.beginPath(); ctx.arc(mx(e.x), my(e.z), e.boss ? 4.2 : 2.4, 0, 6.3); ctx.fill();
        if (e.boss) { ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255, 170, 120, 0.8)'; ctx.stroke(); }
      }
      for (const fp of isl.fruitPickups) {
        if (fp.taken) continue;
        ctx.fillStyle = '#d18cff'; ctx.beginPath(); ctx.arc(mx(fp.x), my(fp.z), 3, 0, 6.3); ctx.fill();
      }
      for (const ch of isl.chests) {
        if (ch.opened) continue;
        ctx.fillStyle = '#f1c24b'; ctx.fillRect(mx(ch.x) - 2.2, my(ch.z) - 2.2, 4.4, 4.4);
      }
      if (isl.meta.shipMoor) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(mx(isl.meta.x + 0), my(isl.meta.z + 0), 0, 0, 6.3); ctx.fill();
      }
    }

    // Ship marker
    if (g.ship && !g.aboard) {
      const sx = mx(g.ship.x), sy = my(g.ship.z);
      if (Math.hypot(sx - cx, sy - cy) < R - 8) {
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(-g.ship.yaw + Math.PI);
        ctx.fillStyle = '#f4efe0'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    // Center: player arrow, or ship arrow when sailing
    const heading = g.aboard && g.ship ? g.ship.yaw : g.player.yaw;
    ctx.save(); ctx.translate(cx, cy);
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fillStyle = 'rgba(4, 12, 22, 0.55)'; ctx.fill();
    const dx = Math.sin(heading), dy = Math.cos(heading);
    ctx.fillStyle = g.aboard ? '#7fe8ff' : '#ffd77a';
    ctx.strokeStyle = '#1a1206'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(dx * 11, dy * 11); ctx.lineTo(-dx * 7 - dy * 6, -dy * 7 + dx * 6); ctx.lineTo(-dx * 3, -dy * 3); ctx.lineTo(-dx * 7 + dy * 6, -dy * 7 - dx * 6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ── Dialogue ───────────────────────────────────────────────────────────────
  openDialogue(npc) {
    this.dialogue = npc;
    const st = this.game.state;
    const crossed = S.notifyQuest(st, 'talk', npc.id, 1);
    if (crossed.length) this._announceCrossed(crossed);
    this.renderDialogue(npc.greeting || 'Fine weather for it, captain.');
    const el = $('dialogue'); if (el) el.classList.remove('hidden');
    this.game.audio.sfx('open');
    this.game.afterAction?.();
  }

  _announceCrossed(crossed) {
    for (const c of crossed) {
      this.toast(`Objective complete: ${c.label}`, 'quest', 'check');
      this.game.audio.sfx('quest');
      const q = QUEST_BY_ID[c.questId];
      if (q && q.turnin && this.dialogue && q.turnin === this.dialogue.id) this.toast(`Return to ${NPCS[q.turnin]?.short || this.dialogue.short} to claim your reward.`, 'quest', 'star');
    }
  }

  renderDialogue(text) {
    const npc = this.dialogue; if (!npc) return;
    const st = this.game.state;
    const init = $('dlg-initial'), name = $('dlg-name'), title = $('dlg-title'), txt = $('dlg-text'), opts = $('dlg-options');
    if (init) init.textContent = (npc.short || npc.name || '?').trim().charAt(0).toUpperCase();
    if (name) name.textContent = npc.name;
    if (title) title.textContent = npc.title || '';
    if (txt) txt.textContent = text;
    const list = [];
    // Offer an available quest
    const av = S.availableQuestFor(st, npc.id);
    if (av) list.push({
      label: `Accept: ${av.title}`, cls: 'opt-quest', act: () => {
        const res = S.acceptQuest(st, av.id);
        if (!res.ok) { this.toast(res.msg, 'bad', 'close'); return; }
        this.game.audio.sfx('quest');
        this.toast(`Quest accepted: ${av.title}`, 'quest', 'scroll');
        const extra = av.grantOnAccept?.length ? '\n\nReceived: ' + av.grantOnAccept.map(g => ITEMS[g.id]?.name || g.id).join(', ') : '';
        this.game.afterAction?.();
        this.renderDialogue(av.offer + extra);
      },
    });
    // Active quests involving this NPC
    for (const q of S.activeQuestsFor(st, npc.id)) {
      const prog = S.progressFor(st, q);
      if (q.turnin === npc.id && prog.allDone) {
        list.push({
          label: `Complete: ${q.title}`, cls: 'opt-complete', act: () => {
            const res = S.completeQuest(st, q.id);
            if (!res.ok) { this.toast(res.msg, 'bad', 'close'); return; }
            this.game.onQuestComplete(q, res);
            const r = res.rewards;
            const bits = [];
            if (r.xp) bits.push(`${r.xp} XP`); if (r.gold) bits.push(`${r.gold} gold`); if (r.gems) bits.push(`${r.gems} gems`);
            if (r.items?.length) bits.push(...r.items.map(i => `${ITEMS[i.id]?.name || i.id} ×${i.qty}`));
            this.game.afterAction?.();
            this.renderDialogue(q.complete + (bits.length ? `\n\nRewards: ${bits.join(' · ')}` : ''));
          },
        });
      } else {
        list.push({ label: `Quest: ${q.title}`, cls: '', act: () => this.renderDialogue(q.progress || q.summary || q.offer) });
      }
    }
    // Shop
    if (npc.shop && SHOPS[npc.shop] && npc.shop !== 'shipwright') {
      list.push({ label: `Trade — ${SHOPS[npc.shop].name}`, cls: 'opt-shop', act: () => { this.closeDialogue(); this.openShop(npc.shop, npc); } });
    }
    // Shipwright services
    if (npc.shop === 'shipwright' || npc.role === 'shipwright') {
      if (!list.some(o => o.cls === 'opt-shop')) list.push({ label: `Trade — ${SHOPS.shipwright.name}`, cls: 'opt-shop', act: () => { this.closeDialogue(); this.openShop('shipwright', npc); } });
      list.push({ label: 'Shipyard — commission a ship', cls: 'opt-shop', act: () => { this.closeDialogue(); this.openShipyard(); } });
    }
    // Lore
    const meta = ISLAND_BY_ID[npc.islandId];
    if (meta) {
      const lore = `${meta.name} — ${meta.desc}\n\n${meta.history}` + (meta.secret ? `\n\nRumour: ${meta.secret}` : '');
      list.push({ label: `Ask about ${meta.name}`, cls: '', act: () => this.renderDialogue(lore) });
    } else {
      const line = LORE_LINES[Math.floor(Math.random() * LORE_LINES.length)];
      list.push({ label: 'Ask for news', cls: '', act: () => this.renderDialogue(line) });
    }
    list.push({ label: 'Farewell', cls: 'ghost', act: () => this.closeDialogue() });
    this._dlgOptions = list;
    if (opts) opts.innerHTML = list.map((o, i) => `<button class="btn ${o.cls}" type="button" data-opt="${i}">${esc(o.label)}</button>`).join('');
  }

  closeDialogue() {
    this.dialogue = null;
    const el = $('dialogue'); if (el) el.classList.add('hidden');
    this.game.afterAction?.();
  }

  // ── Modal scaffolding ──────────────────────────────────────────────────────
  _openModal(type, data, title) {
    this.modal = { type, data: data || {} };
    const modal = $('modal'); if (!modal) return;
    modal.style.zIndex = this.game.mode === 'play' ? '50' : '62';
    const t = $('modal-title'); if (t) t.innerHTML = title;
    modal.classList.remove('hidden');
    this.renderModal();
    this.game.audio.sfx('open');
  }

  closeModal() {
    const modal = $('modal'); if (modal) modal.classList.add('hidden');
    this.modal = null;
    this.mapSelected = null;
    this.game.afterModalClose?.();
  }

  closeAll() {
    this.closeDialogue();
    const modal = $('modal'); if (modal) modal.classList.add('hidden');
    this.modal = null; this.mapSelected = null;
    const d = $('dialogue'); if (d) d.classList.add('hidden');
  }

  refreshIfOpen() { if (this.modal) this.renderModal(); }

  openInventory(tab = 'pack') { this._openModal('inventory', { tab }, `${icon('backpack', 20)} Captain's Pack`); }
  openQuests() { this._openModal('quests', {}, `${icon('scroll', 20)} Quest Journal`); }
  openMap() { this._openModal('map', {}, `${icon('map', 20)} Chart of the Shattered Isles`); }
  openHelp() { this._openModal('help', {}, `${icon('question', 20)} How to Play`); }
  openPause() { this._openModal('pause', {}, `${icon('compass', 20)} Captain's Log`); }
  openCraft(station = 'hand') { this._openModal('craft', { station }, `${icon('hammer', 20)} Crafting`); }
  openShop(shopId, npc = null) { this._openModal('shop', { shopId, npcName: npc?.name || '', npcTitle: npc?.title || '' }, `${icon('coin', 20)} ${esc(SHOPS[shopId]?.name || 'Shop')}`); }
  openShipyard() { this._openModal('shipyard', {}, `${icon('ship', 20)} Shipwright's Yard`); }

  renderModal() {
    const m = this.modal; if (!m) return;
    const body = $('modal-body'); if (!body) return;
    const scroll = body.scrollTop;
    let html = '';
    switch (m.type) {
      case 'inventory': html = this._renderInventory(m.data.tab || 'pack'); break;
      case 'craft': html = this._renderCraft(m.data.station || 'hand'); break;
      case 'quests': html = this._renderQuests(); break;
      case 'map': html = this._renderMapShell(); break;
      case 'shop': html = this._renderShop(m.data.shopId); break;
      case 'shipyard': html = this._renderShipyard(); break;
      case 'help': html = this._renderHelp(); break;
      case 'pause': html = this._renderPause(); break;
      default: html = '';
    }
    body.innerHTML = html;
    body.scrollTop = m.type === 'map' || m.type === 'help' ? 0 : scroll;
    if (m.type === 'map') this._initMap();
  }

  // ── Modal action dispatcher ────────────────────────────────────────────────
  _onModalAction(act, d, el) {
    const g = this.game, st = g.state;
    switch (act) {
      case 'tab': {
        if (!this.modal) break;
        if (this.modal.type === 'inventory') this.modal.data.tab = d.tab;
        else if (this.modal.type === 'craft') this.modal.data.station = d.tab;
        this.renderModal();
        const body = $('modal-body'); if (body) body.scrollTop = 0;
        break;
      }
      case 'resume': this.closeModal(); break;
      case 'help': this.openHelp(); break;
      case 'save': g.saveGame(true); break;
      case 'sound': g.toggleSound(); this.renderModal(); break;
      case 'title': g.returnToTitle(); break;
      case 'use': this.useItemFromUI(d.id); break;
      case 'equip': {
        const res = S.equipItem(st, d.id);
        if (res.ok) { this.toast(`Equipped ${res.item.name}.`, 'good', res.item.icon); g.audio.sfx('pickup'); }
        else this.toast(res.msg, 'bad', 'close');
        g.afterAction(); this.refreshIfOpen();
        break;
      }
      case 'equip-slot': {
        this._cycleEquipSlot(d.slot);
        break;
      }
      case 'unequip': {
        S.unequipSlot(st, d.slot);
        g.afterAction(); this.refreshIfOpen();
        break;
      }
      case 'craft': this._doCraft(d.id); break;
      case 'buy': this._doBuy(d.id, el); break;
      case 'sell': this._doSell(d.id); break;
      case 'build': this._doBuildShip(d.id); break;
      default: break;
    }
  }

  _onModalChange(change, d, el) {
    // Compact selects
    if (change === 'equip-select') {
      const st = this.game.state; const id = el.value;
      if (id) { const res = S.equipItem(st, id); if (res.ok) this.toast(`Equipped ${res.item.name}.`, 'good', res.item.icon); }
      else S.unequipSlot(st, d.slot);
      this.game.afterAction(); this.refreshIfOpen();
    }
  }

  _cycleEquipSlot(slot) {
    const st = this.game.state, g = this.game;
    const owned = Object.keys(st.inv).filter(id => {
      if ((st.inv[id] || 0) < 1) return false;
      const def = ITEMS[id]; return def && S.slotForItem(id) === slot && ITEMS[id];
    });
    const cur = st.equip[slot];
    const idx = owned.indexOf(cur);
    const next = owned[(idx + 1) % (owned.length + 1)] || null;
    if (next) { const res = S.equipItem(st, next); if (res.ok) { this.toast(`Equipped ${res.item.name}.`, 'good', res.item.icon); g.audio.sfx('pickup'); } }
    else { S.unequipSlot(st, slot); }
    g.afterAction(); this.refreshIfOpen();
  }

  // ── Inventory / Character ──────────────────────────────────────────────────
  _renderInventory(tab) {
    const st = this.game.state;
    const tabs = `<div class="tabs">
      <button class="tab ${tab === 'pack' ? 'active' : ''}" type="button" data-act="tab" data-tab="pack">${icon('backpack', 14)} Pack (${Object.keys(st.inv).filter(k => st.inv[k] > 0).length})</button>
      <button class="tab ${tab === 'character' ? 'active' : ''}" type="button" data-act="tab" data-tab="character">${icon('shield', 14)} Character &amp; Skills</button>
    </div>`;
    if (tab === 'character') return tabs + this._renderCharacter(st);
    return tabs + this._renderPack(st);
  }

  _renderPack(st) {
    const entries = Object.entries(st.inv).filter(([id, q]) => q > 0 && ITEMS[id]);
    if (!entries.length) return tabsEmpty('Your pack is empty. Gather resources, visit merchants, or open a chest.');
    entries.sort((a, b) => {
      const da = ITEMS[a[0]], db = ITEMS[b[0]];
      const ca = CAT_ORDER.indexOf(da.type), cb = CAT_ORDER.indexOf(db.type);
      return ca - cb || da.name.localeCompare(db.name);
    });
    let html = `<div class="row wrap" style="justify-content:space-between;margin-bottom:10px">
      <span class="muted small">${entries.length} kinds of goods · ${entries.reduce((n, e) => n + e[1], 0)} items carried</span>
      <span class="small">${icon('coin', 13)} ${st.gold} gold &nbsp; ${icon('gem', 13)} ${st.gems} gems</span>
    </div><div class="item-grid">`;
    for (const [id, qty] of entries) {
      const def = ITEMS[id];
      const slot = S.slotForItem(id);
      const equipped = slot && st.equip[slot] === id;
      const acts = [];
      if (equipped) acts.push(`<button class="btn small" type="button" data-act="unequip" data-slot="${slot}">Unequip</button>`);
      else if (slot && S.canEquip(id)) acts.push(`<button class="btn small primary" type="button" data-act="equip" data-id="${id}">Equip</button>`);
      if (S.isDirectUsable(id)) acts.push(`<button class="btn small ${acts.length ? '' : 'primary'}" type="button" data-act="use" data-id="${id}">Use</button>`);
      if (def.type === 'shiprepair') acts.push(`<button class="btn small" type="button" data-act="use" data-id="${id}" ${st.ship ? '' : 'disabled'}>Repair Ship</button>`);
      if (def.type === 'placeable') acts.push(`<button class="btn small" type="button" data-act="use" data-id="${id}">Place</button>`);
      if (def.type === 'map') acts.push(`<button class="btn small" type="button" data-act="use" data-id="${id}">Use Map</button>`);
      let hint = '';
      if (def.type === 'seed') hint = 'Plant in a tilled farm plot.';
      if (def.type === 'ship') hint = 'A shipwright can lay down this vessel once its commission is earned.';
      if (def.type === 'shiprepair' && !st.ship) hint = 'You need a ship to use this.';
      html += `<div class="item-card">
        <div class="item-ic r-${def.rarity || 'common'}">${icon(def.icon || 'star', 22)}</div>
        <div class="item-body">
          <div class="item-name">${esc(def.name)}${qty > 1 ? `<span class="qty">×${qty}</span>` : ''}${equipped ? '<span class="equipped-tag">Equipped</span>' : ''}</div>
          <div class="item-meta">${esc(itemMeta(id))}</div>
          <div class="item-desc">${esc(def.desc)}${hint ? ' ' + esc(hint) : ''}</div>
          ${acts.length ? `<div class="item-actions">${acts.join('')}</div>` : ''}
        </div>
      </div>`;
    }
    return html + '</div>';
  }

  _renderCharacter(st) {
    const stats = S.computeStats(st);
    const sk = st.skills;
    const slots = EQUIP_SLOTS.map(sl => {
      const id = st.equip[sl.key]; const def = id ? ITEMS[id] : null;
      return `<button class="equip-slot" type="button" data-act="equip-slot" data-slot="${sl.key}" title="Click to equip your next ${esc(sl.label.toLowerCase())}">
        <span class="slot-ic">${def ? icon(def.icon || 'star', 20) : icon('plus' in {} ? 'plus' : 'lock', 18)}</span>
        <span><span class="k">${esc(sl.label)}</span><span class="v">${def ? esc(def.name) : 'Empty'}</span></span>
      </button>`;
    }).join('');
    const statCards = [
      ['Attack', `${stats.dmg}`, 'dmg'], ['Defence', `${stats.armor}`, `${Math.round(stats.dmgReduction * 100)}% reduction`],
      ['Max Health', `${stats.maxHp}`, 'hp'], ['Critical', `${(stats.crit * 100).toFixed(1)}%`, 'chance'],
      ['Gathering', `+${Math.round((stats.gatherMul - 1) * 100)}%`, stats.toolType ? `${stats.toolType} +${stats.gather}` : 'no tool'],
      ['Luck', `+${Math.round(stats.luck * 100)}%`, 'loot'], ['Move Speed', `${Math.round(stats.speedMul * 100)}%`, 'sprint ×' + stats.sprintCost],
      ['Ship Speed', `+${Math.round((stats.shipSpeed - 1) * 100)}%`, 'flagship'],
    ].map(([k, v, sub]) => `<div class="stat-card"><div class="k">${k}</div><div class="v">${v} <small>${sub}</small></div></div>`).join('');
    const skills = Object.entries(SKILL_DEFS).map(([key, def]) => {
      const xp = sk[key] || 0; const lvl = skillLevel(xp);
      const prev = SKILL_XP[lvl - 1] ?? 0; const next = lvl >= SKILL_XP.length ? prev : SKILL_XP[lvl];
      const frac = lvl >= SKILL_XP.length ? 1 : clamp01((xp - prev) / Math.max(1, next - prev));
      return `<div class="skill-row" title="${esc(def.desc)}">
        <span class="sk-name">${icon(def.icon, 14)} ${esc(def.name)}</span>
        <div class="skill-track"><div style="width:${(frac * 100).toFixed(0)}%"></div></div>
        <span class="sk-lv">Lv ${lvl}</span>
      </div>`;
    }).join('');
    const fruitPills = (st.fruits || []).map(p => {
      const f = Object.values(FRUITS).find(x => x.power === p);
      return f ? `<span class="fruit-pill"><i style="background:${hex(f.color)}"></i>${esc(f.name)}</span>` : '';
    }).join('');
    return `<div class="char-grid">
      <div>
        <div class="sec-title">Captain</div>
        <div class="stat-cards">${statCards}</div>
        <div class="muted small" style="margin-bottom:8px">Level ${st.level} · ${st.xp} / ${playerXpForLevel(st.level)} XP · Title: ${esc(st.title || 'Castaway')}</div>
        <div class="sec-title">Equipment <span class="muted small" style="font-family:Inter,sans-serif;text-transform:none;letter-spacing:0">click a slot to cycle</span></div>
        <div class="equip-slots">${slots}</div>
        <div class="sec-title" style="margin-top:14px">Devil Fruit Powers</div>
        <div class="fruit-list">${fruitPills || '<span class="muted small">None awakened yet. Rare Devil Fruits are hidden at ancient sites and sold at the Concord Counting House.</span>'}</div>
      </div>
      <div>
        <div class="sec-title">Skills</div>
        ${skills}
        <div class="sep"></div>
        <div class="sec-title">Voyage Record</div>
        <div class="stat-line"><span>Quests completed</span><b>${st.questsDone}</b></div>
        <div class="stat-line"><span>Islands discovered</span><b>${Object.keys(st.discovered || {}).length} / ${ISLANDS.length}</b></div>
        <div class="stat-line"><span>Bosses defeated</span><b>${Object.keys(st.defeatedBosses || {}).length} / 21</b></div>
        <div class="stat-line"><span>Enemies defeated</span><b>${st.kills}</b></div>
        <div class="sec-title" style="margin-top:12px">Bounties &amp; Reputation</div>
        <div class="stat-line"><span>${icon('coin', 13)} Gold</span><b>${st.gold}</b></div>
        <div class="stat-line"><span>${icon('gem', 13)} Gems</span><b>${st.gems}</b></div>
        <div class="stat-line"><span>Merchants</span><b>${st.rep.merchants || 0}</b></div>
        <div class="stat-line"><span>Royal Navy</span><b>${st.rep.navy || 0}</b></div>
        <div class="stat-line"><span>Black Tide</span><b>${st.rep.pirates || 0}</b></div>
      </div>
    </div>`;
  }

  // ── Crafting ───────────────────────────────────────────────────────────────
  _renderCraft(station) {
    const st = this.game.state, g = this.game;
    const nearby = ['hand', ...(g.getNearbyStationKeys ? g.getNearbyStationKeys() : [])];
    if (!nearby.includes(station)) station = 'hand';
    const stn = STATIONS[station] || STATIONS.hand;
    const tabs = nearby.map(k => `<button class="tab ${k === station ? 'active' : ''}" type="button" data-act="tab" data-tab="${k}">${icon(STATIONS[k].icon, 14)} ${esc(STATIONS[k].name)}</button>`).join('');
    const clvl = skillLevel(st.skills.crafting || 0);
    const list = RECIPES.filter(r => r.station === station);
    const cards = list.map(r => {
      const chk = S.canCraft(st, r.id);
      const locked = clvl < r.reqCraft;
      const res = ITEMS[r.result];
      const chips = r.ingredients.map(ing => {
        const have = st.inv[ing.id] || 0;
        return `<span class="ing-chip ${have >= ing.qty ? 'have' : 'miss'}">${esc(ITEMS[ing.id]?.name || ing.id)} ${have}/${ing.qty}</span>`;
      }).join('');
      return `<div class="recipe ${chk.ok ? 'ok' : ''} ${locked ? 'locked' : ''}">
        <div class="item-ic r-${res?.rarity || 'common'}">${icon(res?.icon || 'star', 22)}</div>
        <div class="grow">
          <div class="recipe-name">${esc(r.name)}${r.qty > 1 ? ` <span class="muted">×${r.qty}</span>` : ''}</div>
          <div class="item-desc">${esc(r.desc || res?.desc || '')}</div>
          <div class="recipe-ing">${chips}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end;min-width:74px">
          <button class="btn small primary" type="button" data-act="craft" data-id="${r.id}" ${chk.ok ? '' : 'disabled'}>Craft</button>
          <span class="small ${chk.ok ? 'muted' : ''}" style="text-align:right;line-height:1.25">${chk.ok ? '' : esc(locked ? `Crafting Lv ${r.reqCraft} needed` : chk.reason)}</span>
        </div>
      </div>`;
    }).join('');
    return `<div class="tabs">${tabs}</div>
      <div class="station-banner">${icon(stn.icon, 20)}<div><b>${esc(stn.name)}</b> — ${esc(stn.hint)} <span class="muted">· Your Crafting skill: Lv ${clvl}</span></div></div>
      <div class="recipe-grid">${cards || tabsEmpty('No recipes at this station.')}</div>`;
  }

  _doCraft(recipeId) {
    const g = this.game, st = g.state;
    const res = S.craft(st, recipeId);
    if (!res.ok) { this.toast(res.msg, 'bad', 'close'); g.audio.sfx('error'); return; }
    this.toast(`Crafted ${res.item.name}${res.qty > 1 ? ' ×' + res.qty : ''}.`, 'good', res.item.icon);
    g.audio.sfx('craft');
    g.afterAction();
    if (res.skillUp) this.toast(`Crafting skill increased to Lv ${skillLevel(st.skills.crafting)}!`, 'good', 'star');
    this._announceCrossed(res.crossed || []);
    this.refreshIfOpen();
  }

  // ── Quests journal ─────────────────────────────────────────────────────────
  _renderQuests() {
    const st = this.game.state;
    const groups = { active: [], available: [], done: [] };
    for (const q of QUESTS) {
      const qs = st.quests[q.id]; if (!qs) continue;
      if (qs.status === 'active') groups.active.push([q, qs]);
      else if (qs.status === 'available') groups.available.push([q, qs]);
      else if (qs.status === 'done') groups.done.push([q, qs]);
    }
    const card = (q, qs) => {
      const prog = S.progressFor(st, q);
      const giver = NPCS[q.giver], turnin = NPCS[q.turnin];
      const hintMeta = ISLAND_BY_ID[S.QUEST_HINTS[q.id]];
      const objHtml = q.objectives.map((o, i) => {
        const p = prog.list[i];
        const count = o.type === 'collect' ? `${Math.min(p.raw, o.count)}/${o.count}` : (o.count > 1 ? `${Math.min(p.cur, o.count)}/${o.count}` : '');
        return `<div class="q-obj ${p.done ? 'done' : ''}"><span class="tick">${p.done ? '✓' : ''}</span><span>${esc(o.label || o.target)}</span>${count ? `<span class="count">${count}</span>` : ''}</div>`;
      }).join('');
      const r = q.rewards || {};
      const rew = [];
      if (r.xp) rew.push(`${r.xp} XP`); if (r.gold) rew.push(`${r.gold} gold`); if (r.gems) rew.push(`${r.gems} gems`);
      if (r.items?.length) rew.push(...r.items.map(i => `${ITEMS[i.id]?.name || i.id}${i.qty > 1 ? ' ×' + i.qty : ''}`));
      if (r.title) rew.push(`Title: ${r.title}`);
      if (r.unlockShip) rew.push(`Ship commission: ${SHIPS[r.unlockShip]?.name || r.unlockShip}`);
      if (r.flag) { const shipId = Object.keys(SHIPS).find(k => SHIPS[k].flag === r.flag); if (shipId) rew.push(`Ship commission: ${SHIPS[shipId].name}`); }
      let where = '';
      if (qs.status === 'available') where = `Speak with <b>${esc(giver?.name || q.giver)}</b>${hintMeta ? ` on <b>${esc(hintMeta.name)}</b>` : ''}.`;
      else if (qs.status === 'active') where = q.turnin === q.giver || !turnin ? '' : `Turn in to <b>${esc(turnin.name)}</b>${hintMeta ? ` · region: <b>${esc(hintMeta.name)}</b>` : ''}.`;
      return `<div class="quest-card ${q.main ? 'main' : 'side'} ${qs.status}">
        <div class="q-head"><span class="q-title">${esc(q.title)}</span><span class="q-tag">${q.main ? 'Main' : 'Side'}</span><span class="q-tag">${qs.status === 'done' ? 'Completed' : qs.status === 'available' ? 'Available' : 'In Progress'}</span></div>
        <div class="q-sum">${esc(qs.status === 'active' ? q.summary : q.summary)}</div>
        ${qs.status === 'done' ? '' : objHtml}
        ${where && qs.status !== 'done' ? `<div class="q-reward"><span>${where}</span></div>` : ''}
        ${rew.length ? `<div class="q-reward"><span>Reward:</span>${rew.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
      </div>`;
    };
    let html = '';
    html += `<div class="sec-title">Active Quests (${groups.active.length})</div>`;
    html += groups.active.length ? groups.active.map(([q, qs]) => card(q, qs)).join('') : tabsEmpty('No active quests. Find someone with a golden ! above their head.');
    html += `<div class="sec-title" style="margin-top:14px">Available (${groups.available.length})</div>`;
    html += groups.available.length ? groups.available.map(([q, qs]) => card(q, qs)).join('') : tabsEmpty('Talk to harbor masters, tavern keepers and islanders to find work.');
    if (groups.done.length) {
      html += `<div class="sec-title" style="margin-top:14px">Completed (${groups.done.length})</div>`;
      html += groups.done.map(([q, qs]) => card(q, qs)).join('');
    }
    return html;
  }

  // ── World map ──────────────────────────────────────────────────────────────
  _renderMapShell() {
    return `<canvas id="map-canvas" width="1024" height="760" aria-label="World map"></canvas>
      <div id="map-info" class="station-banner" style="margin-top:10px"></div>
      <div class="map-legend">
        <span><i class="lg-dot" style="background:#ffd77a"></i> You</span>
        <span><i class="lg-dot" style="background:#7fe8ff"></i> Your ship</span>
        <span><i class="lg-dot" style="background:#ffe08a;border:2px solid #ffe08a;box-shadow:0 0 0 2px rgba(255,215,122,.35)"></i> Active quest region</span>
        <span><i class="lg-dot" style="background:rgba(34,64,90,.9);border:1px dashed #9ab"></i> Unexplored</span>
        <span class="muted">· Click an island for details</span>
      </div>`;
  }

  _initMap() {
    const canvas = $('map-canvas'); if (!canvas) return;
    const g = this.game, st = g.state;
    // Default selection: current / nearest island
    const focus = g.aboard && g.ship ? g.ship : g.player;
    if (!this.mapSelected) {
      let best = null, bd = Infinity;
      for (const meta of ISLANDS) { const d = Math.hypot(meta.x - focus.x, meta.z - focus.z) - meta.r; if (d < bd) { bd = d; best = meta.id; } }
      this.mapSelected = best;
    }
    const draw = () => { this._drawWorldMap(canvas, this.mapSelected); this._updateMapInfo(this.mapSelected); };
    canvas.addEventListener('click', e => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * (canvas.width / r.width), y = (e.clientY - r.top) * (canvas.height / r.height);
      const S_ = canvas.height, ox = (canvas.width - S_) / 2, sc = S_ / (MAP_HALF * 2);
      let hit = null, hd = Infinity;
      for (const meta of ISLANDS) {
        const ix = ox + (meta.x + MAP_HALF) * sc, iy = (meta.z + MAP_HALF) * sc;
        const d = Math.hypot(x - ix, y - iy), rr = Math.max(14, meta.r * sc * 1.15) + 8;
        if (d <= rr && d < hd) { hd = d; hit = meta.id; }
      }
      if (hit) { this.mapSelected = hit; draw(); g.audio.sfx('click'); }
    });
    draw();
  }

  _drawWorldMap(canvas, selectedId) {
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const g = this.game, st = g.state;
    const W = canvas.width, H = canvas.height, S_ = H, ox = (W - S_) / 2, sc = S_ / (MAP_HALF * 2);
    const px = x => ox + (x + MAP_HALF) * sc, py = z => (z + MAP_HALF) * sc;

    // Parchment-chart sea
    const bg = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.62);
    bg.addColorStop(0, '#154c6e'); bg.addColorStop(0.55, '#0d3452'); bg.addColorStop(1, '#06182a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // Chart grid
    ctx.strokeStyle = 'rgba(160, 205, 235, 0.08)'; ctx.lineWidth = 1;
    for (let x = -4500; x <= 4500; x += 1500) { ctx.beginPath(); ctx.moveTo(px(x), 0); ctx.lineTo(px(x), H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ox, py(x)); ctx.lineTo(ox + S_, py(x)); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(232, 184, 75, 0.35)'; ctx.lineWidth = 2; ctx.strokeRect(ox + 1, 1, S_ - 2, H - 2);

    // Active quest regions
    const qIslands = new Map();
    for (const q of QUESTS) {
      if (st.quests[q.id]?.status !== 'active') continue;
      const id = S.QUEST_HINTS[q.id]; if (!id) continue;
      const prev = qIslands.get(id);
      qIslands.set(id, prev === 'main' || q.main ? 'main' : 'side');
    }

    // Islands
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const meta of ISLANDS) {
      const cx = px(meta.x), cy = py(meta.z), rr = Math.max(5, meta.r * sc * 1.15);
      const discovered = !!st.discovered[meta.id];
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      if (discovered) {
        const pal = biomeOf(meta);
        const gr = ctx.createRadialGradient(cx - rr * 0.3, cy - rr * 0.3, rr * 0.1, cx, cy, rr);
        gr.addColorStop(0, hex(pal.grass2)); gr.addColorStop(0.65, hex(pal.grass)); gr.addColorStop(1, hex(pal.sand));
        ctx.fillStyle = gr; ctx.fill();
        ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(244, 231, 200, 0.55)'; ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(26, 52, 78, 0.92)'; ctx.fill();
        ctx.lineWidth = 1.4; ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(160, 190, 215, 0.35)'; ctx.stroke(); ctx.setLineDash([]);
      }
      // Quest ring
      const qi = qIslands.get(meta.id);
      if (qi) {
        ctx.beginPath(); ctx.arc(cx, cy, rr + 8, 0, Math.PI * 2);
        ctx.lineWidth = 2.5; ctx.strokeStyle = qi === 'main' ? 'rgba(255, 214, 122, 0.95)' : 'rgba(120, 225, 225, 0.9)'; ctx.stroke();
      }
      // Selection ring
      if (selectedId === meta.id) {
        ctx.beginPath(); ctx.arc(cx, cy, rr + 13, 0, Math.PI * 2);
        ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]); ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'; ctx.stroke(); ctx.setLineDash([]);
      }
      // Label
      ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 5;
      if (discovered) {
        ctx.font = `600 ${selectedId === meta.id ? 15 : 13}px Inter, system-ui, sans-serif`;
        ctx.fillStyle = selectedId === meta.id ? '#ffe3a0' : 'rgba(242, 236, 220, 0.92)';
        ctx.fillText(meta.name, cx, cy + rr + 14);
      } else {
        ctx.font = '700 15px Cinzel, Georgia, serif'; ctx.fillStyle = 'rgba(190, 210, 230, 0.6)';
        ctx.fillText('?', cx, cy + rr + 13);
      }
      ctx.shadowBlur = 0;
    }

    // Compass rose
    const rx = W - 86, ry = 84;
    ctx.save(); ctx.translate(rx, ry);
    ctx.strokeStyle = 'rgba(232, 184, 75, 0.75)'; ctx.fillStyle = 'rgba(232, 184, 75, 0.9)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(8, 0); ctx.lineTo(0, 46); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(0, -8); ctx.lineTo(38, 0); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0a2136'; ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(5, 0); ctx.lineTo(0, 28); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe3a0'; ctx.font = '700 16px Cinzel, Georgia, serif'; ctx.fillText('N', 0, -58);
    ctx.restore();

    // Ship marker
    if (g.ship) {
      const sx = px(g.ship.x), sy = py(g.ship.z);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.PI - g.ship.yaw);
      ctx.fillStyle = '#7fe8ff'; ctx.strokeStyle = '#05202e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6.5, 8); ctx.lineTo(0, 4.5); ctx.lineTo(-6.5, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // Player marker
    if (!g.aboard) {
      const ax = px(g.player.x), ay = py(g.player.z), yaw = g.player.yaw;
      const dx = Math.sin(yaw), dy = Math.cos(yaw);
      ctx.fillStyle = '#ffd77a'; ctx.strokeStyle = '#23160a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ax + dx * 12, ay + dy * 12); ctx.lineTo(ax - dx * 8 - dy * 7, ay - dy * 8 + dx * 7); ctx.lineTo(ax - dx * 3.5, ay - dy * 3.5); ctx.lineTo(ax - dx * 8 + dy * 7, ay - dy * 8 - dx * 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }

  _updateMapInfo(id) {
    const el = $('map-info'); const meta = id && ISLAND_BY_ID[id]; if (!el) return;
    if (!meta) { el.innerHTML = 'Select an island.'; return; }
    const st = this.game.state, discovered = !!st.discovered[meta.id], visited = !!st.visited[meta.id];
    const questsHere = QUESTS.filter(q => st.quests[q.id]?.status === 'active' && S.QUEST_HINTS[q.id] === meta.id);
    if (!discovered) {
      el.innerHTML = `${icon('compass', 20)}<div><b>Uncharted waters</b> — rumours speak of ${meta.tier === 'ruins' ? 'an ancient ruin' : meta.tier === 'city' ? 'a great port' : meta.tier === 'town' ? 'a bustling town' : 'a small settlement'} in this direction.<br/><span class="muted small">Sail there to chart it. Danger: ${DANGER_LABEL[meta.danger] || meta.danger}.</span></div>`;
      return;
    }
    const biome = biomeOf(meta);
    const res = meta.resources?.slice(0, 6).map(r => ITEMS[r]?.name || r).join(', ');
    el.innerHTML = `${icon('map', 20)}<div>
      <b>${esc(meta.name)}</b> <span class="muted small">· ${esc(biome.label || meta.biome)} · ${meta.tier} · ${FACTION_LABEL[meta.faction] || meta.faction} · Danger: ${DANGER_LABEL[meta.danger] || meta.danger}</span>
      <div class="small" style="margin-top:3px">${esc(meta.desc)}</div>
      <div class="small muted" style="margin-top:3px">${visited ? 'Visited' : 'Charted, not yet visited'} · Resources: ${esc(res || '—')}${meta.boss ? ` · Guardian: ${esc(ENEMY_NAME(meta.boss))}` : ''}</div>
      ${questsHere.length ? `<div class="small" style="margin-top:3px;color:var(--gold-bright)">Active quest objective here: ${questsHere.map(q => esc(q.title)).join(' · ')}</div>` : ''}
    </div>`;
  }

  // ── Shops ──────────────────────────────────────────────────────────────────
  _renderShop(shopId) {
    const st = this.game.state, shop = SHOPS[shopId]; if (!shop) return tabsEmpty('This merchant has nothing to trade.');
    const buy = shop.stock.map(e => {
      const def = ITEMS[e.id]; if (!def) return '';
      const price = S.shopEntryPrice(st, e); const sold = S.isShopEntrySold(st, shopId, e);
      const wallet = price.currency === 'gems' ? st.gems : st.gold;
      const afford = wallet >= price.amount;
      return `<div class="shop-row ${sold ? 'sold' : ''}">
        <div class="item-ic r-${def.rarity || 'common'}">${icon(def.icon || 'star', 19)}</div>
        <div class="grow"><div class="item-name">${esc(def.name)}</div><div class="item-meta">${esc(def.desc)}</div></div>
        <span class="price ${price.currency === 'gems' ? 'gems' : ''}">${sold ? 'Sold' : `${price.amount} ${price.currency === 'gems' ? 'gems' : 'gold'}`}</span>
        <button class="btn small primary" type="button" data-act="buy" data-id="${e.id}" ${sold || !afford ? 'disabled' : ''}>Buy</button>
      </div>`;
    }).join('');
    const sellables = Object.entries(st.inv).filter(([id, q]) => q > 0 && S.sellPrice(st, shopId, id) > 0)
      .sort((a, b) => S.sellPrice(st, shopId, b[0]) - S.sellPrice(st, shopId, a[0]));
    const sellList = sellables.map(([id, q]) => {
      const def = ITEMS[id]; const price = S.sellPrice(st, shopId, id);
      return `<div class="shop-row">
        <div class="item-ic r-${def.rarity || 'common'}">${icon(def.icon || 'star', 19)}</div>
        <div class="grow"><div class="item-name">${esc(def.name)}${q > 1 ? `<span class="qty">×${q}</span>` : ''}</div><div class="item-meta">${esc(ITEM_CATEGORIES[def.type] || 'Item')}</div></div>
        <span class="price">${price} gold</span>
        <button class="btn small" type="button" data-act="sell" data-id="${id}">Sell</button>
      </div>`;
    }).join('');
    return `<div class="shop-head">
        <div><b>${esc(shop.keeper || shop.name)}</b> <span class="muted small">· ${esc(shop.name)}${this.modal?.data?.npcName ? ' · ' + esc(this.modal.data.npcName) : ''}</span></div>
        <div class="shop-wallet"><span>${icon('coin', 15)} ${st.gold}</span><span>${icon('gem', 15)} ${st.gems}</span></div>
      </div>
      <div class="shop-cols">
        <div><div class="sec-title">Buy</div><div class="shop-list">${buy || tabsEmpty('Sold out.')}</div></div>
        <div><div class="sec-title">Sell from your pack</div><div class="shop-list">${sellList || tabsEmpty('Nothing in your pack this merchant will buy.')}</div></div>
      </div>`;
  }

  _doBuy(itemId, el) {
    const g = this.game, st = g.state, shopId = this.modal?.data?.shopId;
    if (!shopId) return;
    const res = S.buyShopEntry(st, shopId, itemId);
    if (!res.ok) { this.toast(res.msg, 'bad', 'close'); g.audio.sfx('error'); return; }
    this.toast(`Bought ${res.item.name} for ${res.price.amount} ${res.price.currency}.`, 'good', res.item.icon);
    g.audio.sfx('coin');
    g.afterAction(); this.refreshIfOpen();
  }

  _doSell(itemId) {
    const g = this.game, st = g.state, shopId = this.modal?.data?.shopId;
    if (!shopId) return;
    const res = S.sellItem(st, shopId, itemId);
    if (!res.ok) { this.toast(res.msg, 'bad', 'close'); g.audio.sfx('error'); return; }
    this.toast(`Sold ${res.item.name} for ${res.amount} gold.`, 'good', 'coin');
    g.audio.sfx('coin');
    g.afterAction(); this.refreshIfOpen();
  }

  // ── Shipyard ───────────────────────────────────────────────────────────────
  _renderShipyard() {
    const st = this.game.state;
    const cards = SHIP_ORDER.map(id => {
      const def = SHIPS[id]; const stats = S.shipStats(st, id);
      const owned = st.ship?.id === id;
      const unlocked = S.shipUnlocked(st, id);
      const chk = S.canBuildShip(st, id);
      const quest = QUESTS.find(q => q.rewards?.flag === def.flag || q.rewards?.unlockShip === id);
      const reqs = (def.build || []).map(b => {
        const have = st.inv[b.id] || 0;
        return `<span class="ing-chip ${have >= b.qty ? 'have' : 'miss'}">${esc(ITEMS[b.id]?.name || b.id)} ${have}/${b.qty}</span>`;
      }).join('') + (def.cost ? `<span class="ing-chip ${st.gold >= def.cost ? 'have' : 'miss'}">${def.cost} gold</span>` : '');
      let btn;
      if (owned) btn = `<button class="btn small" type="button" disabled>Current Flagship</button>`;
      else if (!unlocked) btn = `<button class="btn small" type="button" disabled>Commission Not Yet Earned</button>`;
      else btn = `<button class="btn small primary" type="button" data-act="build" data-id="${id}" ${chk.ok ? '' : 'disabled'}>Commission — ${def.cost ? def.cost.toLocaleString() + ' gold' : 'Free'}</button>`;
      return `<div class="ship-card ${owned ? 'owned' : ''} ${unlocked ? '' : 'locked'}">
        <div class="ship-ic">${icon('ship', 26)}</div>
        <div><h4>${esc(def.name)}</h4><div class="cls">${esc(def.class)}</div></div>
        <p>${esc(def.desc)}</p>
        <div class="ship-stats"><span>Speed <b>${stats.speed}</b></span><span>Hull <b>${stats.maxHp}</b></span><span>Cannons <b>${def.cannons}</b></span><span>Damage <b>${stats.dmg}</b></span><span>Reload <b>${stats.reload}s</b></span></div>
        ${unlocked ? (owned ? '<div class="small muted">Sailing her now.</div>' : `<div class="build-req">${reqs}</div>${chk.ok ? '' : `<div class="small" style="color:#ffb1a8">Needs ${esc(chk.reason)}</div>`}`) : `<div class="small muted">Earn the commission by completing <b style="color:var(--gold-bright)">${esc(quest?.title || 'the main story')}</b>${quest?.giver && NPCS[quest.giver] ? ` (${esc(NPCS[quest.giver].short)})` : ''}.</div>`}
        <div>${btn}</div>
      </div>`;
    }).join('');
    return `<div class="station-banner">${icon('ship', 20)}<div><b>Master Shipwright's Yard</b> — Your flagship is moored at the harbor. Sailing skill makes every vessel faster and tougher, and a new flagship is delivered fully repaired.</div></div>
      <div class="ship-grid">${cards}</div>`;
  }

  _doBuildShip(id) {
    const g = this.game, st = g.state;
    const res = S.buildShip(st, id);
    if (!res.ok) { this.toast(res.msg, 'bad', 'close'); g.audio.sfx('error'); return; }
    g.onShipBuilt(res.def);
    this.toast(`The ${res.def.name} is ready at the harbor!`, 'quest', 'ship');
    g.audio.sfx('quest');
    g.afterAction(); this.refreshIfOpen();
  }

  // ── Help & pause ───────────────────────────────────────────────────────────
  _renderHelp() {
    const card = (title, body) => `<div class="help-card"><h4>${title}</h4>${body}</div>`;
    return `<div class="station-banner">${icon('compass', 20)}<div><b>Your first hour</b> — You start on the pier at Port Aurora. Follow the golden <b>!</b> to Harbor Master Elena, accept <i>A Captain Without a Ship</i>, then gather driftwood and stone along the shore. She rewards you with the <b>Little Gull</b> and unlocks the rest of the ocean.</div></div>
      <div class="help-grid">
        ${card('Controls — Keyboard &amp; Mouse', '<div><span class="kbd">W A S D</span> move · <span class="kbd">Shift</span> sprint · <span class="kbd">Space</span> jump / fire cannons · drag to look · wheel to zoom</div><div style="margin-top:5px"><span class="kbd">E</span> interact / board / land · <span class="kbd">J</span> or click strike · <span class="kbd">F</span> fire cannons</div><div style="margin-top:5px"><span class="kbd">I</span> pack · <span class="kbd">Q</span> journal · <span class="kbd">M</span> map · <span class="kbd">C</span> craft · <span class="kbd">1</span>–<span class="kbd">5</span> quick items · <span class="kbd">Esc</span> close / pause</div>')}
        ${card('Controls — Touch', 'Use the left joystick to move, drag anywhere on the world to look around, and the right-hand buttons to <b>STRIKE</b>, <b>USE</b> (interact, board, land), <b>JUMP</b>, <b>RUN</b> and <b>FIRE</b> (while sailing). The hotbar and panels work with taps. Everything saves automatically.')}
        ${card('Survival', 'Watch the four bars: <b>health</b>, <b>stamina</b>, <b>hunger</b> and <b>thirst</b>. Eat food, drink water or rum, and rest. An empty stomach or empty flask drains health. Healing poultices restore health directly. Food can be cooked at any campfire for far more nourishment.')}
        ${card('Gathering &amp; Crafting', 'Interact with trees, rocks, ore veins, bushes, herbs, driftwood, clams and fishing spots. Equip the matching tool (hatchet, pickaxe, fishing rod, hoe) for bigger yields. Use stations — campfires, workbenches, furnaces, forges and shipwright tables — to craft meals, tools, weapons, armour, ingots and ship supplies. Press <span class="kbd">C</span> to craft by hand anywhere.')}
        ${card('Combat', 'Strike with <span class="kbd">J</span>, click or the STRIKE button. Attacks hit enemies and huntable animals in front of you. Enemies aggro when you come close — bosses guard each island\'s ancient ruin. Defeat bosses for rare loot, gems and quest progress. Equip better weapons and armour, and awaken Devil Fruits for special powers.')}
        ${card('Ships &amp; Sailing', 'Elena gives you the Little Gull. Board her at the pier (or walk up to her), then steer with <span class="kbd">W/S</span> and <span class="kbd">A/D</span>. Fire a broadside with <span class="kbd">F</span>, <span class="kbd">Space</span> or click. When you near an island\'s harbor or a beach, press <span class="kbd">E</span> to go ashore. Shipwrights build faster flagships as you progress the story. Repair kits patch your hull from the pack.')}
        ${card('Quests, Trading &amp; Saving', 'Talk to islanders with a golden <b>!</b> to accept quests. The Captain\'s Log tracks objectives; return to the quest giver (green <b>?</b>) to claim rewards. Merchants buy and sell goods — sell loot you do not need. Your voyage autosaves in this browser every few seconds, when you open the menu and when you leave the page. Use <b>Continue Voyage</b> on the title screen to resume.')}
        ${card('Charting the Isles', 'The world holds 27 islands across 15 biomes, from the temperate port of Port Aurora to frozen fjords, volcanic ridges, drowned ruins and the legendary Elysian Fields in the far east. Use the minimap and the world chart (<span class="kbd">M</span>) to find quest regions. Unexplored islands appear as dashed outlines until you visit them.')}
      </div>
      <div class="sep"></div>
      <p class="small muted center">Grand Ocean — Tides of the Shattered Isles · 3D open-world pirate survival RPG built with Three.js. Touch and keyboard supported. All progress saves locally; no account required.</p>`;
  }

  _renderPause() {
    const g = this.game, st = g.state;
    const mins = Math.floor((st.playtime || 0) / 60);
    return `<div class="pause-actions">
        <button class="btn primary" type="button" data-act="resume">${icon('play', 16)} Resume Voyage</button>
        <button class="btn" type="button" data-act="save">${icon('save', 16)} Save Now</button>
        <button class="btn" type="button" data-act="help">${icon('question', 16)} How to Play</button>
        <button class="btn" type="button" data-act="sound">${icon(st.settings.sound ? 'sound' : 'mute', 16)} Sound: ${st.settings.sound ? 'On' : 'Off'}</button>
        <button class="btn danger" type="button" data-act="title">${icon('home', 16)} Return to Title</button>
      </div>
      <div class="pause-note">The voyage is saved automatically. Returning to the title keeps your progress.</div>
      <div class="sep"></div>
      <div class="sec-title">Captain's Record</div>
      <div class="stat-line"><span>Level</span><b>${st.level}</b></div>
      <div class="stat-line"><span>Title</span><b>${esc(st.title || 'Castaway')}</b></div>
      <div class="stat-line"><span>Gold / Gems</span><b>${st.gold} / ${st.gems}</b></div>
      <div class="stat-line"><span>Quests completed</span><b>${st.questsDone}</b></div>
      <div class="stat-line"><span>Islands discovered</span><b>${Object.keys(st.discovered || {}).length} / ${ISLANDS.length}</b></div>
      <div class="stat-line"><span>Enemies defeated</span><b>${st.kills}</b></div>
      <div class="stat-line"><span>Play time</span><b>${mins} min</b></div>
      ${g.aboard ? '<div class="stat-line"><span>Flagship</span><b>' + esc(g.ship?.def.name || '—') + '</b></div>' : ''}`;
  }

  // ── Item use from UI ───────────────────────────────────────────────────────
  useQuickSlot(i) {
    if (this.isBlocking()) return;
    const id = QUICK_ITEMS[i]; if (!id) return;
    if ((this.game.state.inv[id] || 0) < 1) { this.toast(`No ${ITEMS[id]?.name || 'item'} in your pack.`, 'bad', 'close'); this.game.audio.sfx('error'); return; }
    this.useItemFromUI(id);
  }

  useItemFromUI(id) {
    const g = this.game;
    const res = g.useItem(id);
    if (res?.msg) this.toast(res.msg, res.ok ? 'good' : 'bad', res.ok ? (ITEMS[id]?.icon || 'check') : 'close');
    if (res && !res.ok) g.audio.sfx('error');
    g.afterAction();
    this.refreshIfOpen();
  }
}

function tabsEmpty(text) { return `<div class="empty-note">${esc(text)}</div>`; }
function ENEMY_NAME(id) { try { return (ITEMS[id] && ITEMS[id].name) || id.replace(/_/g, ' '); } catch { return id; } }
