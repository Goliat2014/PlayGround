import {
  THREE, scene, mesh, uniqueMat, npcs, enemies, makeLabelSprite
} from './core.js';
import { islands, terrainHeightWorld } from './terrain.js';
import { pushNpc } from './props.js';
import { createPirate } from './characters.js';
import { ship } from './ship.js';
import { state } from './state.js';

export const CREW_SPECS = [
  {
    id: 'fighter', role: 'Kämpfer', name: 'Ragna', icon: '⚔️', cost: 30,
    islandId: 'windrufer', lx: 8.6, lz: 25.4,
    tunic: 0x7b2f2f, bandana: 0xd2a23c,
    desc: 'Stürzt sich im Nahkampf auf Gegner und liefert an Bord zusätzliche Kanonenkraft.'
  },
  {
    id: 'cook', role: 'Koch', name: 'Pia', icon: '🍳', cost: 25,
    islandId: 'sonneninsel', lx: 2.4, lz: 12.4,
    tunic: 0xb47a3e, bandana: 0xe8d8b0,
    desc: 'Versorgt dich unterwegs mit Snacks und heilt kleine Wunden automatisch.'
  },
  {
    id: 'sniper', role: 'Schütze', name: 'Falk', icon: '🎯', cost: 60,
    islandId: 'kristallriff', lx: 0.6, lz: 13.4,
    tunic: 0x40566b, bandana: 0x9c3b34,
    desc: 'Trifft Gegner aus der Ferne und beschießt feindliche Patrouillenschiffe.'
  },
  {
    id: 'doctor', role: 'Arzt', name: 'Lotte', icon: '🩺', cost: 55,
    islandId: 'frostkrone', lx: 0.4, lz: 14.5,
    tunic: 0x3f7078, bandana: 0xe8e2d4,
    desc: 'Verbindet deine Wunden mitten im Gefecht und hält dich länger auf den Beinen.'
  },
  {
    id: 'navigator', role: 'Navigator', name: 'Nero', icon: '🧭', cost: 65,
    islandId: 'sturminsel', lx: 0.6, lz: 13.4,
    tunic: 0x315a6e, bandana: 0xcaa43e,
    desc: 'Erhöht das Segeltempo um 18 % und entdeckt Inseln schon aus größerer Entfernung.'
  },
  {
    id: 'shipwright', role: 'Schiffsbauer', name: 'Timo', icon: '🛠️', cost: 70,
    islandId: 'nebeldschungel', lx: 0.6, lz: 13.4,
    tunic: 0x5a4534, bandana: 0x3f6f78,
    desc: 'Repariert den Rumpf während der Fahrt und verstärkt deine Breitseiten.'
  }
];

export const crewSpecById = Object.fromEntries(CREW_SPECS.map((s) => [s.id, s]));

const members = [];
const npcByCrew = new Map();
const tracers = [];
const textures = {};

function registerCrewRecruiters() {
  for (const spec of CREW_SPECS) {
    const island = islands.find((i) => i.id === spec.islandId);
    if (!island) continue;
    pushNpc(island, spec.lx, spec.lz, {
      kind: 'recruit', crewId: spec.id, role: `Rekrutierbar · ${spec.role}`,
      label: `${spec.name} · ${spec.role}`, rotY: Math.PI * 0.82,
      tunic: spec.tunic, bandana: spec.bandana, scale: 0.78,
      sword: spec.id === 'fighter' || spec.id === 'sniper', wander: null
    });
  }
}
registerCrewRecruiters();

export function bindCrewNpcs() {
  for (const npc of npcs) {
    if (npc.spec?.kind !== 'recruit') continue;
    const spec = crewSpecById[npc.spec.crewId];
    if (!spec) continue;
    npcByCrew.set(spec.id, npc);
    if (state.crew.includes(spec.id)) {
      npc.root.visible = false;
      if (npc.label) npc.label.visible = false;
    }
  }
}

export function hasCrew(id) {
  return state.crew.includes(id);
}

export function crewModifiers() {
  const nav = hasCrew('navigator') ? 1.18 : 1;
  let cannon = 0;
  if (hasCrew('fighter')) cannon += 2;
  if (hasCrew('sniper')) cannon += 2;
  if (hasCrew('shipwright')) cannon += 4;
  const repairPerSec = hasCrew('shipwright') ? 7 : 0;
  const discoveryRadius = hasCrew('navigator') ? 170 : 60;
  return { shipSpeedMul: nav, cannonBonus: cannon, repairPerSec, discoveryRadius };
}

export function initCrew() {
  for (let i = 0; i < CREW_SPECS.length; i++) {
    const spec = CREW_SPECS[i];
    const root = createPirate(spec.tunic, spec.bandana);
    root.scale.setScalar(0.76);
    root.visible = false;
    scene.add(root);
    const label = makeLabelSprite(`${spec.icon} ${spec.name}`, '#8fd8d0');
    label.position.set(0, 6.3, 0);
    label.scale.set(5.3 / 0.76, 1.02 / 0.76, 1);
    label.visible = false;
    root.add(label);
    members.push({
      spec, root, label, index: i, active: false,
      x: 0, z: 0, y: 0, heading: 0, walkPhase: i * 1.3,
      attackCd: 0.3 + i * 0.1, healCd: 2.2 + i * 0.4, shootCd: 0.5 + i * 0.2,
      swing: 0
    });
  }
  syncActiveMembers();
}

function syncActiveMembers() {
  for (const m of members) {
    const rec = state.crew.includes(m.spec.id);
    m.active = rec;
    m.root.visible = rec;
    if (m.label) m.label.visible = rec;
    if (rec) {
      const npc = npcByCrew.get(m.spec.id);
      if (npc) {
        npc.root.visible = false;
        if (npc.label) npc.label.visible = false;
      }
    }
  }
}

export function findRecruitTarget(player) {
  let best = null;
  for (const npc of npcs) {
    if (npc.spec?.kind !== 'recruit') continue;
    const spec = crewSpecById[npc.spec.crewId];
    if (!spec || state.crew.includes(spec.id) || !npc.root.visible) continue;
    const d = Math.hypot(npc.root.position.x - player.x, npc.root.position.z - player.z);
    if (d < 5.2 && (!best || d < best.dist)) {
      best = { type: 'recruit', target: spec, npc, dist: d, prompt: `🤝 ${spec.name} (${spec.role}) anheuern · ${spec.cost} 🪙` };
    }
  }
  return best;
}

export function attemptRecruit(crewId, pos = null) {
  const spec = crewSpecById[crewId];
  if (!spec) return { ok: false, msg: '' };
  if (state.crew.includes(crewId)) return { ok: false, msg: `${spec.name} segelt bereits mit dir.` };
  if (state.gold < spec.cost) return { ok: false, msg: `Zu wenig Dublonen! ${spec.name} verlangt ${spec.cost} 🪙.` };
  state.gold -= spec.cost;
  state.crew.push(crewId);
  syncActiveMembers();
  // Erstauftritt direkt neben dem Spieler platzieren.
  const m = members.find((mm) => mm.spec.id === crewId);
  if (m) {
    const px = pos?.x ?? state.playerPos?.x ?? 0;
    const pz = pos?.z ?? state.playerPos?.z ?? 0;
    const py = pos?.y ?? state.playerPos?.y ?? 0;
    m.x = px + 1.2 * (state.crew.length % 2 ? 1 : -1);
    m.z = pz + 2.4;
    m.y = py;
  }
  return { ok: true, spec, msg: `${spec.icon} ${spec.name} (${spec.role}) ist deiner Crew beigetreten!` };
}

export function crewList() {
  return CREW_SPECS.map((spec) => ({ ...spec, recruited: state.crew.includes(spec.id) }));
}

export function getCrewPositions() {
  return members
    .filter((m) => m.active)
    .map((m) => ({ id: m.spec.id, x: m.x, z: m.z, y: m.y, visible: m.root.visible }));
}

function makeTracer(from, to, color = 0xffe08a) {
  const geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(from.x, from.y, from.z),
    new THREE.Vector3(to.x, to.y, to.z)
  ]);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9, toneMapped: false });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  tracers.push({ line, mat, ttl: 0.14 });
}

function updateTracers(dt) {
  for (let i = tracers.length - 1; i >= 0; i--) {
    const t = tracers[i];
    t.ttl -= dt;
    t.mat.opacity = Math.max(0, t.ttl / 0.14);
    if (t.ttl <= 0) {
      scene.remove(t.line);
      t.line.geometry.dispose();
      t.mat.dispose();
      tracers.splice(i, 1);
    }
  }
}

function deckPoint(m, side, back) {
  const fx = Math.sin(ship.heading), fz = Math.cos(ship.heading);
  const rx = Math.cos(ship.heading), rz = -Math.sin(ship.heading);
  const x = ship.x - fx * back + rx * side;
  const z = ship.z - fz * back + rz * side;
  const y = ship.group ? ship.group.position.y + 2.56 : 2.56;
  return { x, y, z };
}

export function updateCrew(dt, elapsed, ctx) {
  updateTracers(dt);
  const active = members.filter((m) => m.active);
  if (!active.length) return;

  const player = ctx.player;
  const sailing = ship.sailing;
  const patrols = ctx.patrols || [];

  for (const m of active) {
    const { spec, root } = m;
    const ud = root.userData;
    m.attackCd = Math.max(0, m.attackCd - dt);
    m.healCd = Math.max(0, m.healCd - dt);
    m.shootCd = Math.max(0, m.shootCd - dt);
    m.swing = Math.max(0, m.swing - dt);

    if (sailing) {
      m.wasSailing = true;
      const slot = m.index % 6;
      const side = (slot % 2 === 0 ? -1 : 1) * (slot < 2 ? 1.35 : slot < 4 ? 2.0 : 2.3);
      const back = -1.6 + Math.floor(slot / 2) * 1.9;
      const p = deckPoint(m, side, back);
      root.position.set(p.x, p.y + Math.sin(elapsed * 1.6 + m.index) * 0.035, p.z);
      root.rotation.set(ship.group ? ship.group.rotation.x * -0.45 : 0, ship.heading + Math.PI, 0);
      m.x = p.x; m.z = p.z; m.y = p.y; m.heading = ship.heading + Math.PI;
      ud.legs[0].rotation.x = 0;
      ud.legs[1].rotation.x = 0;
      ud.arms[0].rotation.x = Math.sin(elapsed * 1.3 + m.index) * 0.12 - 0.08;
      ud.body.position.y = Math.sin(elapsed * 1.7 + m.index) * 0.03;
      if (spec.id === 'sniper' && patrols.length && m.shootCd <= 0) {
        let best = null, bestD = 240;
        for (const pShip of patrols) {
          if (pShip.dead) continue;
          const d = Math.hypot(pShip.x - ship.x, pShip.z - ship.z);
          if (d < bestD) { bestD = d; best = pShip; }
        }
        if (best) {
          m.shootCd = 2.2;
          makeTracer({ x: p.x, y: p.y + 2.4, z: p.z }, { x: best.x, y: 4.2, z: best.z }, 0xffd27a);
          ctx.damagePatrol?.(best, 3 + (state.shipTier || 0), 'crew');
        }
      }
      continue;
    }

    // --- Landmodus: Formation hinter dem Spieler ---------------------------
    if (m.wasSailing) {
      // Beim Anlegen direkt beim Kapitän an Land gehen statt auf dem Wasser zu stranden.
      m.wasSailing = false;
      const spawnSide = (m.index % 2 === 0 ? -1 : 1) * (1.6 + Math.floor(m.index / 2) * 0.8);
      m.x = player.x + spawnSide;
      m.z = player.z - 1.8 - Math.floor(m.index / 2) * 0.6;
      m.y = player.y;
    }
    let targetX, targetZ;
    let chaseEnemy = null;
    if (spec.id === 'fighter' && !ctx.insideBuilding) {
      let best = null, bestD = 17;
      for (const e of enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - player.x, e.z - player.z);
        if (d < bestD) { bestD = d; best = e; }
      }
      if (best) chaseEnemy = best;
    }

    if (chaseEnemy) {
      const dx = chaseEnemy.x - player.x, dz = chaseEnemy.z - player.z;
      const len = Math.hypot(dx, dz) || 1;
      targetX = chaseEnemy.x - dx / len * 2.0;
      targetZ = chaseEnemy.z - dz / len * 2.0;
      const distToEnemy = Math.hypot(chaseEnemy.x - m.x, chaseEnemy.z - m.z);
      if (distToEnemy < 3.1 && m.attackCd <= 0) {
        m.attackCd = 1.05;
        m.swing = 0.3;
        ctx.damageEnemy?.(chaseEnemy, 2 + Math.floor((state.bounty || 0) / 500), 0.8, 'crew');
      }
    } else {
      const idx = m.index;
      const back = 2.4 + Math.floor(idx / 2) * 1.5;
      const side = (idx % 2 === 0 ? -1 : 1) * (2.1 + Math.floor(idx / 2) * 0.75);
      const sinR = Math.sin(player.rotY), cosR = Math.cos(player.rotY);
      targetX = player.x + sinR * back + cosR * side;
      targetZ = player.z + cosR * back - sinR * side;
    }

    if (ctx.insideBuilding) {
      targetX = m.x; targetZ = m.z;
    }

    const dx = targetX - m.x, dz = targetZ - m.z;
    const dist = Math.hypot(dx, dz);
    const distPlayer = Math.hypot(player.x - m.x, player.z - m.z);
    if (distPlayer > 55) {
      m.x = targetX; m.z = targetZ;
    } else if (dist > 0.35) {
      const sp = (chaseEnemy ? 8.8 : 7.6) * Math.min(1, dist / 2.2 + 0.35);
      const step = Math.min(dist, sp * dt);
      const nx = m.x + dx / dist * step;
      const nz = m.z + dz / dist * step;
      const walkOk = ctx.canFollowerWalk ? ctx.canFollowerWalk(nx, nz) : true;
      if (walkOk) { m.x = nx; m.z = nz; }
      m.heading = Math.atan2(-dx, -dz);
      m.walkPhase += dt * 9.4;
    }

    const gy = ctx.groundY ? ctx.groundY(m.x, m.z) : terrainHeightWorld(ctx.island || islands[0], m.x, m.z);
    m.y += (gy - m.y) * Math.min(1, dt * 12);
    root.position.set(m.x, m.y, m.z);
    root.rotation.y = m.heading;

    const moving = dist > 0.35 && distPlayer <= 55;
    const stride = moving ? Math.sin(m.walkPhase) * 0.55 : 0;
    ud.legs[0].rotation.x = stride;
    ud.legs[1].rotation.x = -stride;
    ud.arms[0].rotation.x = -stride * 0.45;
    if (m.swing > 0) {
      const p = 1 - m.swing / 0.3;
      ud.arms[1].rotation.x = -0.3 - Math.sin(p * Math.PI) * 2.4;
    } else {
      ud.arms[1].rotation.x = -0.28 + stride * 0.3;
    }
    ud.body.position.y = Math.abs(Math.sin(m.walkPhase)) * 0.06 * (moving ? 1 : 0);

    // --- Aktive Klassenfähigkeiten -----------------------------------------
    if (spec.id === 'sniper' && m.shootCd <= 0 && !ctx.insideBuilding) {
      let best = null, bestD = 26;
      for (const e of enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - player.x, e.z - player.z);
        if (d < bestD) { bestD = d; best = e; }
      }
      if (best) {
        m.shootCd = 1.45;
        makeTracer({ x: m.x, y: m.y + 2.6, z: m.z }, { x: best.x, y: best.root.position.y + 2.8, z: best.z });
        ctx.damageEnemy?.(best, 2, 0.2, 'crew');
      }
    }
    if (spec.id === 'doctor' && m.healCd <= 0 && state.hp < state.maxHp * 0.8 && !ctx.insideBuilding) {
      m.healCd = 5.0;
      const before = state.hp;
      ctx.healPlayer?.(10, `🩺 ${spec.name} verbindet deine Wunden`);
      if (state.hp > before + 0.5) ctx.toast?.(`🩺 ${spec.name} verbindet deine Wunden (+10 LP)`, 1800);
    }
    if (spec.id === 'cook' && m.healCd <= 0 && state.hp < state.maxHp && !ctx.insideBuilding) {
      m.healCd = 8.0;
      const before = state.hp;
      ctx.healPlayer?.(5, `🍖 ${spec.name} reicht dir einen Snack`);
      if (state.hp > before + 0.5) ctx.toast?.(`🍖 ${spec.name} reicht dir einen Snack (+5 LP)`, 1800);
    }
  }

  if (sailing && hasCrew('shipwright') && ctx.repairShip) {
    ctx.repairShip(7 * dt);
  }
}
