// World assembly and streaming: 20 procedural islands with towns, harbours, landmarks,
// resource nodes, NPCs, chests and enemy spawn definitions. Detailed geometry is streamed
// in near the player and disposed when leaving; far islands use a cheap silhouette mesh.
import * as THREE from 'three';
import { ISLANDS, BIOMES, ISLAND_BY_ID, ITEMS, ENEMIES } from '../data.js';
import { IslandTerrain } from '../engine/Terrain.js';
import {
  createBuilding, createDock, createFountain, createMarketStall, createNoticeBoard,
  createWorkbench, createForgeStation, createCampfire, createChest, createLampPost,
  createSignpost, createBanner, createTreeGeometries, createRockGeo, createBushGeo,
  createGrassTuftGeo, createPickupMesh, mat, makeGlowTexture, makeTextSprite, box, cyl, windowMat, texturedMat
} from '../engine/Props.js';
import { createLandmark } from '../engine/Landmarks.js';
import { createNpcModel, animateCharacter } from '../engine/Characters.js';
import { makeRng, clamp, lerp } from '../engine/noise.js';

export const DETAIL_BUILD_DIST = 560;
export const DETAIL_UNLOAD_DIST = 1250;
export const SHIP_LENGTHS = { moewe: 9, sturmvogel: 14, koenigin: 19, koloss: 25 };

const LM_FLATTEN_R = {
  lighthouse: 5.8, runestone: 5.6, pyramid: 8.6, temple: 8.2, icepalace: 8.6, coral: 6.6, witchtower: 7.4,
  fortress: 9.6, sphinx: 7.8, skullrock: 7.8, forge: 7.2, altar: 6.8, dragoncave: 8.8, crystal: 7.8,
  baobab: 7.8, gardens: 10, pearl: 7.8, volcano: 0, titan: 10.5
};

const RESOURCE_ITEM = {
  'Bauholz': 'holz', 'Treibholz': 'holz', 'Sturmholz': 'holz', 'Stein': 'stein', 'Vulkangestein': 'stein',
  'Kokosnüsse': 'kokosnuss', 'Beeren': 'beere', 'Bananen': 'banane', 'Datteln': 'banane', 'Kakteenfrüchte': 'beere',
  'Heilkräuter': 'beere', 'Sumpfkraut': 'beere', 'Fisch': 'roher_fisch', 'Feuerfisch': 'roher_fisch', 'Lachs': 'roher_fisch',
  'Aal': 'roher_fisch', 'Mondkristall': 'mondkristall', 'Golderz': 'golderz', 'Eisenerz': 'eisen', 'Kohle': 'kohle',
  'Frostkristall': 'frostkristall', 'Kristall': 'kristall', 'Perlen': 'perle', 'Perle': 'perle',
  'Schwarzpulver': 'schwarzpulver', 'Titanensplitter': 'titanensplitter', 'Drachenzahn': 'drachenzahn',
  'Geisteressenz': 'geisteressenz', 'Seil': 'seil', 'Korallen': 'perle', 'Salz': 'stein', 'Baumwolle': 'stoff',
  'Robbenfell': 'leder', 'Rum': 'rum', 'Stahlbarren': 'stahlbarren'
};

// Per-island special resource found in rock veins. Only mineral-like resources count;
// wood/plants are harvested from trees and bushes instead.
const RARE_BY_RESOURCE = {
  'Eisenerz': 'eisen', 'Golderz': 'golderz', 'Mondkristall': 'mondkristall', 'Frostkristall': 'frostkristall',
  'Kristall': 'kristall', 'Titanensplitter': 'titanensplitter', 'Drachenzahn': 'drachenzahn',
  'Geisteressenz': 'geisteressenz', 'Kohle': 'kohle', 'Schwarzpulver': 'schwarzpulver', 'Perlen': 'perle', 'Perle': 'perle',
  'Stahlbarren': 'stahlbarren', 'Vulkangestein': 'kohle', 'Stein': 'kohle', 'Salz': 'kohle'
};
export function resourceItemFor(label) { return RESOURCE_ITEM[label] || 'holz'; }
export function biomeResourceItem(def) {
  for (const res of def.resources || []) {
    const item = RARE_BY_RESOURCE[res];
    if (item) return item;
  }
  return 'kohle';
}

// ---------------------------------------------------------------------------
// NPC naming helpers
// ---------------------------------------------------------------------------
const FIRST = ['Aldo', 'Bram', 'Cato', 'Dario', 'Eldon', 'Faro', 'Gunnar', 'Hakon', 'Ivo', 'Jarek', 'Keno', 'Lars', 'Milo', 'Nero', 'Orin', 'Piet', 'Quin', 'Rurik', 'Sven', 'Timo', 'Ulf', 'Vasco', 'Wim', 'Yanis', 'Zeno', 'Anouk', 'Berta', 'Caja', 'Doreen', 'Elsa', 'Frida', 'Greta', 'Hilde', 'Ines', 'Juna', 'Klara', 'Lotte', 'Mira', 'Nora', 'Olga', 'Petra', 'Runa', 'Sina', 'Tessa', 'Ulla', 'Vera', 'Wanda', 'Yara', 'Zora'];
const LAST = ['Brandt', 'Cortez', 'Dahl', 'Eklund', 'Falk', 'Grimm', 'Holt', 'Iversen', 'Jorgensen', 'Kessler', 'Lind', 'Marek', 'Nacht', 'Ohlsen', 'Pell', 'Quast', 'Rask', 'Storm', 'Tide', 'Uhl', 'Voss', 'Wendt', 'Zander', 'Bucht', 'Klipp', 'Moor', 'Sand', 'Welle', 'Brandung', 'Hafen'];
const TAVERN_NAMES = ['Zum Roten Kraken', 'Goldener Anker', 'Salzige Möwe', 'Letzte Flasche', 'Schwarze Katze', 'Stiller Wind', 'Totenkopf-Eck', 'Glühende Kohle', 'Sirenenklang', 'Drei Masten', 'Krummer Säbel', 'Südstern'];
const SHOP_NAMES = ['Kontor am Kai', 'Handelshaus', 'Krämerladen', 'Speicher des Südens', 'Warenhaus', 'Kontor der Gilde'];
const COLORS = ['#7a2f34', '#2f5f7a', '#566b3a', '#6b4a7a', '#8a5a2b', '#3a6b63', '#7b674c', '#5e3b5a', '#8a3d3d', '#365275'];

function randomLook(rng, role) {
  const palettes = {
    hafenmeister: ['edda', 'bjarne', 'marine'],
    wirt: ['mara', 'edda'],
    haendler: ['hendrik', 'islander', 'marine'],
    schmied: ['bruno', 'pirate'],
    schmuggler: ['vex', 'pirate'],
    seefahrer: ['ole', 'islander', 'pirate'],
    dorfbewohner: ['islander', 'marine', 'pirate', 'ole', 'mara', 'hendrik']
  };
  const list = palettes[role] || palettes.dorfbewohner;
  const look = list[Math.floor(rng() * list.length)];
  return { look, override: { coat: COLORS[Math.floor(rng() * COLORS.length)], hair: ['#3b2a1e', '#7a5637', '#cfc7bd', '#2e2420', '#9b958b'][Math.floor(rng() * 5)] } };
}

function harborTitle(danger) {
  return danger >= 5 ? 'Hafenmeisterin' : danger >= 4 ? 'Hafenmeister' : 'Hafenmeister';
}

function buildLayout(def) {
  const rng = makeRng((def.seed * 7919 + 101) | 0);
  const capital = def.id === 'ankerbucht';
  const ang = capital ? Math.PI / 2 : ((def.seed * 47 + 20) % 360) * Math.PI / 180;
  const dir = { x: Math.cos(ang), z: Math.sin(ang) };
  const perp = { x: -dir.z, z: dir.x };
  const dist = def.r * (capital ? 0.22 : 0.3);
  const tc = { x: dir.x * dist, z: dir.z * dist };
  const plateauR = capital ? 30 : clamp(def.r * 0.28, 20, 32);
  const targetH = capital ? 4.6 : clamp(4.0 + def.danger * 0.35 + (def.peak - 14) * 0.05, 4.0, 7.6);

  const terrain = new IslandTerrain(def);
  terrain.flatten = [{ x: tc.x, z: tc.z, r: plateauR, target: targetH, inner: capital ? 0.82 : 0.74 }];
  terrain._generateHeights();

  // --- harbour / dock
  const shore = terrain.findShorePoint(dir.x, dir.z, 0);
  const dockLen = capital ? 34 : 26;
  const attach = { x: shore.lx - dir.x * 3.2, z: shore.lz - dir.z * 3.2 };
  const attachH = terrain.heightAtLocal(attach.x, attach.z);
  const dockY = clamp(attachH - 0.05, 0.55, 1.35);
  const dockYaw = Math.atan2(-dir.x, -dir.z);
  // the pier runs from attach along `dir`; find mooring water beyond the pier end
  let moorDist = dockLen + 8;
  for (; moorDist < dockLen + 34; moorDist += 2) {
    if (terrain.heightAtLocal(attach.x + dir.x * moorDist, attach.z + dir.z * moorDist) < -0.9) break;
  }
  const shipMoor = { x: attach.x + dir.x * moorDist, z: attach.z + dir.z * moorDist, yaw: Math.atan2(dir.x, dir.z) };
  const dock = {
    attach, dir, perp, len: dockLen, yaw: dockYaw, y: dockY, width: capital ? 5.6 : 5.0,
    end: { x: attach.x + dir.x * (dockLen - 2), z: attach.z + dir.z * (dockLen - 2) },
    ship: shipMoor
  };

  // --- landmark site
  const lmInfo = { type: def.landmarkType, name: def.landmark };
  let lm;
  if (def.landmarkType === 'volcano') {
    lm = { x: 0, z: 0, y: terrain.heightAtLocal(0, 0), flatten: 0 };
  } else {
    const fr = LM_FLATTEN_R[def.landmarkType] || 6;
    let best = null;
    for (let attempt = 0; attempt < 160 && !best; attempt++) {
      const minH = attempt < 90 ? targetH + 2.2 : 2.4;
      const a = rng() * Math.PI * 2;
      const d = (0.34 + Math.sqrt(rng()) * 0.34) * def.r;
      const lx = Math.cos(a) * d, lz = Math.sin(a) * d;
      const dx = lx - tc.x, dz = lz - tc.z;
      if (Math.hypot(dx, dz) < plateauR + fr + 6) continue;
      const h = terrain.heightAtLocal(lx, lz);
      if (h < minH || h > def.peak * 0.93) continue;
      if (terrain.slopeAtLocal(lx, lz) > 0.62) continue;
      best = { x: lx, z: lz, y: h };
    }
    if (!best) best = { x: -tc.x, z: -tc.z, y: terrain.heightAtLocal(-tc.x, -tc.z) };
    best.flatten = fr;
    lm = best;
    terrain.flatten.push({ x: lm.x, z: lm.z, r: fr, target: lm.y, inner: 0.7 });
    terrain._generateHeights();
  }
  lm.radius = LM_FLATTEN_R[def.landmarkType] ? Math.max(2.6, LM_FLATTEN_R[def.landmarkType] - 1.8) : 0;

  // secret chest guard location (placed in front of landmark toward the town)
  const toTown = { x: tc.x - lm.x, z: tc.z - lm.z };
  const tlen = Math.hypot(toTown.x, toTown.z) || 1;
  toTown.x /= tlen; toTown.z /= tlen;
  const chestOff = def.landmarkType === 'volcano' ? 7.5 : (LM_FLATTEN_R[def.landmarkType] || 6) + 2.0;
  const secret = { x: lm.x + toTown.x * chestOff, z: lm.z + toTown.z * chestOff };
  secret.y = terrain.heightAtLocal(secret.x, secret.z);

  // --- buildings
  const buildings = [];
  const addB = (b) => {
    b.id = `bld_${def.id}_${b.slug}`;
    b.wx = tc.x + b.lx; b.wz = tc.z + b.lz;
    // face the plaza centre unless an explicit yaw was given
    if (b.yaw === undefined) b.yaw = Math.atan2(-b.lx, -b.lz);
    buildings.push(b);
    return b;
  };

  let npcDefs = [];
  const addNpc = (n) => { n.islandId = def.id; npcDefs.push(n); return n; };

  if (capital) {
    addB({ slug: 'taverne', type: 'tavern', interiorType: 'tavern', name: 'Zum Roten Kraken', lx: -13, lz: -9, w: 11.5, d: 9, h: 5.0, npcName: 'Mara', npcLook: 'mara', npcId: 'mara', shop: 'taverne' });
    addB({ slug: 'kontor', type: 'shop', interiorType: 'shop', name: 'Handelskontor Port Aurora', lx: 12, lz: -8, w: 10.5, d: 8.5, h: 4.6, npcName: 'Hendrik', npcLook: 'hendrik', npcId: 'hendrik', shop: 'general' });
    addB({ slug: 'schmiede', type: 'schmied', interiorType: 'schmied', name: 'Schmiede Feuerfunke', lx: -15, lz: 8.5, w: 9.5, d: 8, h: 4.4, npcName: 'Bruno', npcLook: 'bruno', npcId: 'bruno', shop: 'schmied' });
    addB({ slug: 'werft', type: 'werft', interiorType: 'werft', name: 'Werft der Möwe', lx: 16.5, lz: 8, w: 11, d: 9, h: 4.8, npcName: null, shop: null });
    addB({ slug: 'hafenamt', type: 'hafen', interiorType: 'hafen', name: 'Hafenamt Port Aurora', lx: 7.2, lz: 19, w: 7.5, d: 6.2, h: 4.0, npcName: null, shop: null });
    addB({ slug: 'wohnhaus1', type: 'wohnhaus', interiorType: 'wohnhaus', name: 'Haus am Hafen', lx: -8.6, lz: 19.5, w: 7.2, d: 6.2, h: 4.0, npcName: null, shop: null });
    addB({ slug: 'lager', type: 'lager', interiorType: 'lager', name: 'Lagerhaus Aurora', lx: -24, lz: -2, w: 8.5, d: 7, h: 4.0, npcName: null, shop: null });
    addB({ slug: 'wohnhaus2', type: 'wohnhaus', interiorType: 'wohnhaus', name: 'Kapitänshaus', lx: 0, lz: -21, w: 8.0, d: 6.5, h: 4.2, npcName: null, shop: null });

    addNpc({ id: 'bjarne', name: 'Kapitän Bjarne', role: 'seefahrer', look: 'bjarne', override: {}, lx: attach.x + dir.x * (dockLen * 0.52) + perp.x * 1.1, lz: attach.z + dir.z * (dockLen * 0.52) + perp.z * 1.1, onDock: true, yaw: dockYaw + Math.PI, giver: true, special: 'bjarne' });
    addNpc({ id: 'edda', name: 'Hafenmeisterin Edda', role: 'hafenmeister', look: 'edda', override: {}, lx: tc.x - 7.5, lz: tc.z + 13.2, yaw: Math.PI, giver: true, special: 'edda', shop: 'general' });
    addNpc({ id: 'ole', name: 'Schiffbauer Ole', role: 'seefahrer', look: 'ole', override: {}, lx: tc.x + 12.2, lz: tc.z + 15.0, yaw: Math.PI, giver: true, special: 'ole', shipyard: true });
    addNpc({ id: 'kira', name: 'Rivalin Kira', role: 'seefahrer', look: 'kira', override: {}, lx: tc.x + 6.2, lz: tc.z + 3.6, yaw: Math.PI - 0.6, giver: true, special: 'kira' });
    addNpc({ id: 'lukas', name: 'Leuchtturmwärter Lukas', role: 'dorfbewohner', look: 'lukas', override: {}, lx: lm.x + toTown.x * (lm.radius + 3.2), lz: lm.z + toTown.z * (lm.radius + 3.2), giver: true, special: 'lukas' });
    addNpc({ id: 'Matrose Timo', name: 'Matrose Timo', role: 'dorfbewohner', look: 'marine', override: { coat: '#3d6fa0', hair: '#7a5637' }, lx: tc.x - 4.5, lz: tc.z + 2.4, wander: 3.5, ambient: 'capital1' });
    addNpc({ id: 'Händlerin Rosa', name: 'Händlerin Rosa', role: 'dorfbewohner', look: 'mara', override: { coat: '#8a5a2b', hair: '#3b2a1e' }, lx: tc.x + 1.5, lz: tc.z + 7.5, wander: 3.0, ambient: 'capital2' });
  } else {
    // main building
    let main;
    if (def.id === 'tortuga-nova') {
      main = { slug: 'schwarzmarkt', type: 'schwarzmarkt', interiorType: 'schwarzmarkt', name: 'Schwarzmarkt Tortuga', npcName: 'Vex', npcLook: 'vex', npcId: 'vex', shop: 'blackmarket', stockKey: 'blackmarket' };
      addNpc({ id: 'vex', name: 'Schmugglerin Vex', role: 'schmuggler', look: 'vex', override: {}, lx: 0, lz: 0, giver: true, special: 'vex', interior: true });
    } else if (def.stock === 'blackmarket') {
      const nm = FIRST[Math.floor(rng() * FIRST.length)] + ' ' + LAST[Math.floor(rng() * LAST.length)];
      const vis = randomLook(rng, 'schmuggler');
      main = { slug: 'schwarzmarkt', type: 'schwarzmarkt', interiorType: 'schwarzmarkt', name: `Schattenkontor ${def.harbor}`, npcName: nm, npcLook: vis.look, npcOverride: vis.override, npcId: `dealer_${def.id}`, shop: 'blackmarket', stockKey: 'blackmarket' };
      addNpc({ id: main.npcId, name: nm, role: 'schmuggler', look: vis.look, override: vis.override, lx: 0, lz: 0, interior: true, shop: 'blackmarket', giver: false });
    } else {
      const tavern = (def.seed % 2 === 0) || ['tropical', 'swamp', 'storm', 'savanna'].includes(def.biome);
      const nm = FIRST[Math.floor(rng() * FIRST.length)] + ' ' + LAST[Math.floor(rng() * LAST.length)];
      const vis = randomLook(rng, tavern ? 'wirt' : 'haendler');
      if (tavern) main = { slug: 'taverne', type: 'tavern', interiorType: 'tavern', name: TAVERN_NAMES[def.seed % TAVERN_NAMES.length], npcName: nm, npcLook: vis.look, npcOverride: vis.override, npcId: `wirt_${def.id}`, shop: 'taverne', stockKey: 'taverne' };
      else main = { slug: 'kontor', type: 'shop', interiorType: 'shop', name: `${SHOP_NAMES[def.seed % SHOP_NAMES.length]} ${def.harbor}`, npcName: nm, npcLook: vis.look, npcOverride: vis.override, npcId: `haendler_${def.id}`, shop: 'general', stockKey: 'general' };
      addNpc({ id: main.npcId, name: nm, role: tavern ? 'wirt' : 'haendler', look: vis.look, override: vis.override, lx: 0, lz: 0, interior: true, shop: main.shop, giver: false });
    }
    const spread = clamp(plateauR / 27, 0.74, 1.12);
    addB({ ...main, lx: -11 * spread, lz: -6 * spread, w: 10, d: 8.2, h: 4.4 });
    addB({ slug: 'hafenamt', type: 'hafen', interiorType: 'hafen', name: `Hafenamt ${def.harbor}`, lx: 6.6 * spread, lz: 13.8 * spread, w: 7, d: 6, h: 3.9, npcName: null, shop: null });
    addB({ slug: 'wohnhaus', type: 'wohnhaus', interiorType: 'wohnhaus', name: `Wohnhaus am Platz`, lx: 10.5 * spread, lz: -6.2 * spread, w: 7.6, d: 6.5, h: 4.1, npcName: null, shop: null });
    if (def.r >= 66) addB({ slug: 'lager', type: 'lager', interiorType: 'lager', name: `Lagerhaus ${def.harbor}`, lx: -2.5 * spread, lz: -16.2 * spread, w: 8.2, d: 6.4, h: 3.8, npcName: null, shop: null });

    // harbor master
    const hName = FIRST[Math.floor(rng() * FIRST.length)] + ' ' + LAST[Math.floor(rng() * LAST.length)];
    const hVis = randomLook(rng, 'hafenmeister');
    addNpc({ id: `harbor_${def.id}`, name: `${harborTitle(def.danger)} ${hName}`, role: 'hafenmeister', look: hVis.look, override: hVis.override, lx: tc.x - 3.6, lz: tc.z + 9.2, yaw: Math.PI - 0.3, giver: true, shop: 'general', harborOf: def.id, special: 'harbor', title: harborTitle(def.danger) });
    // a local villager strolling the plaza
    const vName = FIRST[Math.floor(rng() * FIRST.length)] + ' ' + LAST[Math.floor(rng() * LAST.length)];
    const vVis = randomLook(rng, 'dorfbewohner');
    addNpc({ id: `villager_${def.id}`, name: vName, role: 'dorfbewohner', look: vVis.look, override: vVis.override, lx: tc.x + 3.2, lz: tc.z + 4.8, wander: 4.0, ambient: 'island' });
  }

  // --- props (all local coordinates)
  const props = [];
  if (capital) {
    props.push({ kind: 'fountain', x: tc.x, z: tc.z + 2.6, r: 3.4 });
    props.push({ kind: 'market', x: tc.x - 6.2, z: tc.z + 7.8, yaw: 0.25, color: ['#b53b3b', '#f3e4c4', 'Markt'] });
    props.push({ kind: 'market', x: tc.x + 8.4, z: tc.z - 1.6, yaw: -1.1, color: ['#2f6f8f', '#f3e4c4', 'Fisch & Rum'] });
    props.push({ kind: 'notice', x: tc.x - 1.4, z: tc.z + 10.4, yaw: 0 });
    props.push({ kind: 'campfire', x: tc.x + 11.5, z: tc.z + 3.6 });
    props.push({ kind: 'workbench', x: tc.x + 9.8, z: tc.z + 12.6, yaw: Math.PI });
    props.push({ kind: 'forge', x: tc.x - 8.2, z: tc.z + 12.6, yaw: 0 });
    props.push({ kind: 'banner', x: tc.x - 4.2, z: tc.z + 15.2, color: '#b53b3b' });
    props.push({ kind: 'banner', x: tc.x + 4.2, z: tc.z + 15.2, color: '#e2b755' });
    for (let i = -3; i <= 3; i++) props.push({ kind: 'lamp', x: attach.x - dir.x * (10 + i * 9) + perp.x * 3.6, z: attach.z - dir.z * (10 + i * 9) + perp.z * 3.6 });
    for (const [dx, dz] of [[-8, -3], [8, -3], [-8, 10], [9, 10], [0, -12]]) props.push({ kind: 'lamp', x: tc.x + dx, z: tc.z + dz });
    props.push({ kind: 'signpost', x: attach.x - dir.x * 7 + perp.x * 3.0, z: attach.z - dir.z * 7 + perp.z * 3.0, text: 'Port Aurora', sub: 'Hauptstadt der Zwanzig Inseln', yaw: dockYaw });
  } else {
    props.push({ kind: 'fountain', x: tc.x, z: tc.z + 2.2, r: 2.6, small: true });
    props.push({ kind: 'campfire', x: tc.x + 6.8, z: tc.z + 5.2 });
    props.push({ kind: 'workbench', x: tc.x - 7.0, z: tc.z + 8.0, yaw: 0.8 });
    props.push({ kind: 'market', x: tc.x + 1.5, z: tc.z + 8.8, yaw: 0.1, color: [COLORS[def.seed % COLORS.length], '#f3e4c4', def.harbor] });
    props.push({ kind: 'notice', x: tc.x - 4.8, z: tc.z + 5.2, yaw: 0.2 });
    props.push({ kind: 'signpost', x: attach.x - dir.x * 6 + perp.x * 2.8, z: attach.z - dir.z * 6 + perp.z * 2.8, text: def.harbor, sub: def.name, yaw: dockYaw });
    props.push({ kind: 'banner', x: tc.x + 3.6, z: tc.z + 6.6, color: COLORS[def.seed % COLORS.length] });
    for (const [dx, dz] of [[-6, 0], [6, 0], [-6, 9], [6, 9]]) props.push({ kind: 'lamp', x: tc.x + dx, z: tc.z + dz });
    for (let i = 0; i < 3; i++) props.push({ kind: 'lamp', x: attach.x - dir.x * (8 + i * 10) + perp.x * 3.2, z: attach.z - dir.z * (8 + i * 10) + perp.z * 3.2 });
  }
  // a dock-side forge at each settlement? keep crafting fully available in the capital & island taverns.
  const stations = [
    { kind: 'craft', station: 'campfire' }, { kind: 'craft', station: 'werkbank' },
    ...(capital ? [{ kind: 'craft', station: 'schmiede' }] : [])
  ];

  // --- spawn point (south of plaza, toward the harbour, in front of the hafenamt)
  const spawn = { x: tc.x + 0.6, z: tc.z + 11.8 };

  // --- resource node sites (local coords)
  const nodeSites = { trees: [], rocks: [], bushes: [], fish: [], special: [] };
  const tooCloseToTown = (lx, lz, pad = 3) => {
    if (Math.hypot(lx - tc.x, lz - tc.z) < plateauR * 0.86 + pad) return true;
    if (Math.hypot(lx - attach.x, lz - attach.z) < 9) return true;
    return false;
  };
  const lmDist = (lx, lz) => Math.hypot(lx - lm.x, lz - lm.z);
  const treeCount = 10 + def.danger * 2;
  for (let i = 0, tries = 0; nodeSites.trees.length < treeCount && tries < 400; tries++) {
    const a = rng() * Math.PI * 2, d = (0.2 + Math.sqrt(rng()) * 0.68) * def.r;
    const lx = Math.cos(a) * d, lz = Math.sin(a) * d, h = terrain.heightAtLocal(lx, lz);
    if (h < 2.0 || tooCloseToTown(lx, lz, 2.5)) continue;
    if (lmDist(lx, lz) < lm.radius + 3) continue;
    if (terrain.slopeAtLocal(lx, lz) > 0.7) continue;
    if (nodeSites.trees.some(t => Math.hypot(t.lx - lx, t.lz - lz) < 4.4)) continue;
    nodeSites.trees.push({ lx, lz, h, scale: 0.85 + rng() * 0.35, rot: rng() * 6.28 });
  }
  const rockCount = 7 + Math.floor(def.danger / 2) + (capital ? 2 : 0);
  for (let i = 0, tries = 0; nodeSites.rocks.length < rockCount && tries < 400; tries++) {
    const a = rng() * Math.PI * 2, d = (0.24 + Math.sqrt(rng()) * 0.68) * def.r;
    const lx = Math.cos(a) * d, lz = Math.sin(a) * d, h = terrain.heightAtLocal(lx, lz);
    if (h < 1.6 || tooCloseToTown(lx, lz, 1.5) || lmDist(lx, lz) < lm.radius + 2.5) continue;
    if (nodeSites.rocks.some(t => Math.hypot(t.lx - lx, t.lz - lz) < 3.8)) continue;
    nodeSites.rocks.push({ lx, lz, h, scale: 0.8 + rng() * 0.55, rot: rng() * 6.28 });
  }
  for (let i = 0, tries = 0; nodeSites.bushes.length < 6 && tries < 300; tries++) {
    const a = rng() * Math.PI * 2, d = (0.25 + Math.sqrt(rng()) * 0.6) * def.r;
    const lx = Math.cos(a) * d, lz = Math.sin(a) * d, h = terrain.heightAtLocal(lx, lz);
    if (h < 2.2 || tooCloseToTown(lx, lz, 0.5) || lmDist(lx, lz) < lm.radius + 2) continue;
    if (nodeSites.bushes.some(t => Math.hypot(t.lx - lx, t.lz - lz) < 3.5)) continue;
    nodeSites.bushes.push({ lx, lz, h, scale: 0.75 + rng() * 0.3, rot: rng() * 6.28 });
  }
  // fishing spots: two angles beside the harbor entrance
  for (const off of [-0.42, 0.45]) {
    const a = ang + off;
    const sx = Math.cos(a) * def.r * 0.74, sz = Math.sin(a) * def.r * 0.74;
    if (terrain.heightAtLocal(sx, sz) < 0.9) {
      // walk back inland until a dry standing point is found
      for (let k = 0; k < 20; k++) {
        const tx = sx - Math.cos(a) * k * 1.2, tz = sz - Math.sin(a) * k * 1.2;
        if (terrain.heightAtLocal(tx, tz) > 0.8) { nodeSites.fish.push({ lx: tx, lz: tz, h: terrain.heightAtLocal(tx, tz), yaw: Math.atan2(Math.cos(a), Math.sin(a)) }); break; }
      }
    } else nodeSites.fish.push({ lx: sx, lz: sz, h: terrain.heightAtLocal(sx, sz), yaw: Math.atan2(dir.x, dir.z) });
  }

  // --- driftwood washed up along the beach ring (quest item for the Möwe)
  const drift = [];
  for (let tries = 0; tries < 500 && drift.length < 8; tries++) {
    const a = rng() * Math.PI * 2, d = (0.58 + rng() * 0.3) * def.r;
    const lx = Math.cos(a) * d, lz = Math.sin(a) * d, h = terrain.heightAtLocal(lx, lz);
    if (h < 0.45 || h > 1.9) continue;
    if (Math.hypot(lx - attach.x, lz - attach.z) < 7) continue;
    if (Math.hypot(lx - lm.x, lz - lm.z) < lm.radius + 2.5) continue;
    if (drift.some(s => Math.hypot(s.lx - lx, s.lz - lz) < 5)) continue;
    drift.push({ lx, lz, h, rot: rng() * 6.28, scale: 0.9 + rng() * 0.35 });
  }
  nodeSites.drift = drift;

  return {
    def, capital, ang, dir, perp, tc, plateauR, targetH, terrain, dock, lm, secret, buildings, npcDefs, props, stations, spawn, nodeSites
  };
}

// ---------------------------------------------------------------------------
// World
// ---------------------------------------------------------------------------
export class World {
  constructor(game, scene) {
    this.game = game;
    this.scene = scene;
    this.islands = new Map();
    this.group = new THREE.Group(); this.group.name = 'islands';
    scene.add(this.group);
    this.npcDefs = new Map();
    this.active = new Set();
    this.builtCount = 0;
    this.lastFocusKey = '';
    this.time = 0;
    this.ambientGroup = null;
    this.loading = false;
    this._tmp = new THREE.Vector3();
    this._ray = new THREE.Raycaster();
    this._initStaticColors();
  }

  _initStaticColors() {
    this.glowTex = makeGlowTexture();
    this.rockGeo = createRockGeo();
    this.bushGeo = createBushGeo();
    this.grassGeo = createGrassTuftGeo();
    this.treeCache = new Map();
    this.farMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: false });
    this.rockMat = mat('#8a8378', { roughness: 0.96 });
  }

  async init(onProgress) {
    // 1) build all layouts (deterministic, also gives every island its flattened town/landmark)
    const total = ISLANDS.length;
    for (let i = 0; i < ISLANDS.length; i++) {
      const def = ISLANDS[i];
      const layout = buildLayout(def);
      const entry = {
        id: def.id, def, terrain: layout.terrain, layout, farMesh: null, nearMesh: null,
        built: false, group: null, interactables: [], colliders: [], npcs: [], enemySpawns: [],
        bossSpawn: null, enemyModels: new Map(), farmPlots: []
      };
      this.islands.set(def.id, entry);
      // register NPC definitions globally so dialogs/shops can be resolved any time
      for (const n of layout.npcDefs) {
        const nd = { ...n, islandId: def.id, lookStyle: n.look, role: n.role };
        this.npcDefs.set(n.id, nd);
      }
      onProgress?.(i / total * 0.55, `Kartiere ${def.name} …`);
      if (i % 2 === 1) await new Promise(r => setTimeout(r, 0));
    }
    // 2) cheap far meshes for every island
    for (let i = 0; i < ISLANDS.length; i++) {
      const entry = this.islands.get(ISLANDS[i].id);
      entry.farMesh = this._buildFarMesh(entry);
      this.group.add(entry.farMesh);
      onProgress?.(0.55 + i / ISLANDS.length * 0.25, `Zeichne Küsten …`);
      if (i % 3 === 2) await new Promise(r => setTimeout(r, 0));
    }
    // 3) pre-build home island so the first frame already shows the capital
    onProgress?.(0.85, 'Baue Port Aurora …');
    await new Promise(r => setTimeout(r, 0));
    this.buildIsland(this.islands.get('ankerbucht'));
    onProgress?.(1, 'Segel hissen!');
  }

  _buildFarMesh(entry) {
    const def = entry.def, terrain = entry.terrain, ext = terrain.ext;
    const S = 26;
    const geo = new THREE.PlaneGeometry(ext * 2, ext * 2, S, S);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const b = BIOMES[def.biome], sand = new THREE.Color(b.sand), mid = new THREE.Color(b.mid), top = new THREE.Color(b.top), rock = new THREE.Color(b.rock);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), lz = pos.getZ(i);
      let h = terrain.heightAtLocal(lx, lz);
      if (h < 0) h = Math.max(h, -3.2);
      pos.setY(i, h);
      const f = clamp(h / def.peak, 0, 1);
      if (h < 2.2) c.copy(sand); else c.copy(mid).lerp(top, clamp((f - 0.25) * 1.6, 0, 1)).lerp(rock, clamp((f - 0.72) * 2.5, 0, 0.6));
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, this.farMat);
    mesh.position.set(def.x, 0, def.z);
    mesh.receiveShadow = false; mesh.castShadow = false;
    mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    mesh.name = `far_${def.id}`;
    return mesh;
  }

  buildIsland(entry) {
    if (entry.built) return entry;
    const def = entry.def, L = entry.layout, terrain = entry.terrain;
    const ox = def.x, oz = def.z;
    const group = new THREE.Group(); group.name = `island_${def.id}`;
    const W = (lx, lz) => [ox + lx, oz + lz];
    const groundY = (lx, lz) => terrain.heightAtLocal(lx, lz);

    // detailed terrain mesh
    const near = terrain.buildMesh(true);
    near.receiveShadow = true;
    group.add(near); entry.nearMesh = near;
    entry.farMesh.visible = false;

    const interactables = [], colliders = [];

    // --- dock
    const [dwx, dwz] = W(L.dock.attach.x, L.dock.attach.z);
    const dock = createDock(L.dock.len, L.dock.width);
    dock.position.set(dwx, L.dock.y, dwz); dock.rotation.y = L.dock.yaw;
    group.add(dock);
    // The mooring interaction lives where the pier meets the shore so it is
    // reachable on foot without having to swim below the planks.
    interactables.push({ kind: 'dock', x: ox + L.dock.attach.x + L.dock.dir.x * 1.4, y: L.dock.y, z: oz + L.dock.attach.z + L.dock.dir.z * 1.4, radius: 7.0, label: 'Ablegen / Anlegen' });

    // --- landmark
    let lmObj = null;
    const [lmx, lmz] = W(L.lm.x, L.lm.z);
    if (def.landmarkType === 'volcano') {
      // lava lake + smoke in the crater
      const lava = new THREE.Mesh(new THREE.CircleGeometry(6.5, 24), new THREE.MeshStandardMaterial({ color: '#ff6a1c', emissive: '#ff3d00', emissiveIntensity: 2.4, roughness: 0.45 }));
      lava.rotation.x = -Math.PI / 2;
      const lavaY = terrain.heightAtLocal(L.lm.x, L.lm.z) + 0.35;
      lava.position.set(lmx, lavaY, lmz); group.add(lava);
      const lg = new THREE.PointLight('#ff6a26', 60, 46, 2); lg.position.set(lmx, lavaY + 4, lmz); group.add(lg);
      const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: '#ff7b30', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
      glowS.scale.set(24, 24, 1); glowS.position.set(lmx, lavaY + 2.5, lmz); group.add(glowS);
      // few basalt spikes
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.8, 4 + (i % 3) * 1.4, 5), mat('#322b2d', { roughness: 0.95 })); const sx = Math.cos(a) * 8.4, sz = Math.sin(a) * 8.4; sp.position.set(ox + L.lm.x + sx, terrain.heightAtLocal(L.lm.x + sx, L.lm.z + sz) + 2, oz + L.lm.z + sz); sp.castShadow = true; group.add(sp); }
      entry.lavaPos = new THREE.Vector3(lmx, lavaY, lmz);
    } else {
      lmObj = createLandmark(def.landmarkType, def);
      const ly = Math.max(terrain.heightAtLocal(L.lm.x, L.lm.z), 0.1);
      lmObj.position.set(lmx, ly, lmz);
      lmObj.rotation.y = Math.atan2(-L.lm.x, -L.lm.z) * 0.3;
      group.add(lmObj);
      const radius = lmObj.userData.radius || 4;
      colliders.push({ x: lmx, z: lmz, r: radius * 0.82 });
      if (def.landmarkType === 'runestone' || def.landmarkType === 'icepalace' || def.landmarkType === 'temple' || def.landmarkType === 'pyramid' || def.landmarkType === 'dragoncave') {
        interactables.push({ kind: 'landmark', x: lmx, y: ly, z: lmz, radius: radius + 3.0, label: `Erkunden · ${def.landmark}`, islandId: def.id });
      }
    }

    // --- buildings
    for (const b of L.buildings) {
      const [bx, bz] = W(b.wx, b.wz);
      const by = b.type === 'hafen' || b.onDock ? Math.max(groundY(b.wx, b.wz), L.targetH - 0.35) : groundY(b.wx, b.wz);
      const model = createBuilding({ type: b.type, name: b.name, w: b.w, d: b.d, h: b.h });
      model.position.set(bx, L.targetH, bz);
      model.rotation.y = b.yaw;
      group.add(model);
      colliders.push({ x: bx, z: bz, yaw: b.yaw, hw: b.w / 2 + 0.22, hd: b.d / 2 + 0.22, box: true });
      // door interaction position: local (0, 0, d/2 + 1.0) rotated by yaw
      const s = Math.sin(b.yaw), c = Math.cos(b.yaw);
      const doorOff = b.d / 2 + 1.15;
      const dx = bx + s * doorOff, dz = bz + c * doorOff;
      interactables.push({ kind: 'door', x: dx, y: L.targetH, z: dz, radius: 2.7, label: `Eintreten · ${b.name}`, building: b, islandId: def.id });
      // outdoor merchant sign / NPC positions already in NPC list
      b.door = { x: dx, y: L.targetH, z: dz };
    }

    // --- NPCs
    const npcs = [];
    for (const n of L.npcDefs) {
      if (n.interior) {
        // place holder object so the door interaction can offer "talk to owner" when inside
        const b = L.buildings.find(bb => bb.npcId === n.id);
        if (b) { b.npcName = n.name; b.npcLook = n.look; b.npcOverride = n.override; b.npcId = n.id; b.shopKey = n.shop; n.building = b; }
        continue;
      }
      const [nx, nz] = W(n.lx, n.lz);
      const ny = n.onDock ? L.dock.y + 0.02 : groundY(n.lx, n.lz);
      let char;
      try { char = createNpcModel({ ...n, override: n.override }); } catch (e) { console.warn('NPC model failed', n.id, e); continue; }
      char.group.position.set(nx, ny, nz);
      char.group.rotation.y = n.yaw ?? Math.atan2(-n.lx, -n.lz);
      if (char.nameTag) { char.nameTag.material.depthTest = false; char.nameTag.renderOrder = 6; }
      group.add(char.group);
      const npcObj = { def: n, char, x: nx, z: nz, homeX: nx, homeZ: nz, y: ny, wander: n.wander || 0, phase: Math.random() * 6, wx: nx, wz: nz, wt: 0 };
      npcs.push(npcObj);
      if (n.wander) colliders.push(null);
      interactables.push({ kind: 'npc', x: nx, y: ny, z: nz, radius: 3.4, npcId: n.id, ref: npcObj, label: `Sprechen · ${n.name}`, dynamic: true });
    }
    entry.npcs = npcs;

    // --- props
    for (const p of L.props) {
      let obj = null, radius = 0, yOff = 0;
      const [px, pz] = W(p.x, p.z);
      const gy = groundY(p.x, p.z);
      if (p.kind === 'fountain') { obj = createFountain(); if (p.small) obj.scale.setScalar(0.82); colliders.push({ x: px, z: pz, r: (p.small ? 2.7 : 3.4) }); interactables.push({ kind: 'water', x: px, z: pz, y: gy, radius: p.small ? 4.4 : 5.4, label: 'Erfrischen am Brunnen' }); }
      else if (p.kind === 'market') { obj = createMarketStall(p.color[0], p.color[1], p.color[2]); obj.rotation.y = p.yaw; colliders.push({ x: px, z: pz, r: 1.9 }); }
      else if (p.kind === 'notice') { obj = createNoticeBoard(); obj.rotation.y = p.yaw; interactables.push({ kind: 'notice', x: px, z: pz, y: gy, radius: 3.4, label: 'Anschlagbrett lesen' }); }
      else if (p.kind === 'campfire') { obj = createCampfire(); colliders.push({ x: px, z: pz, r: 1.15 }); interactables.push({ kind: 'craft', station: 'campfire', x: px, z: pz, y: gy, radius: 3.2, label: 'Kochen am Lagerfeuer' }); }
      else if (p.kind === 'workbench') { obj = createWorkbench(); obj.rotation.y = p.yaw; colliders.push({ x: px, z: pz, r: 1.3 }); interactables.push({ kind: 'craft', station: 'werkbank', x: px, z: pz, y: gy, radius: 3.2, label: 'Basteln an der Werkbank' }); }
      else if (p.kind === 'forge') { obj = createForgeStation(); obj.rotation.y = p.yaw; colliders.push({ x: px, z: pz, r: 1.9 }); interactables.push({ kind: 'craft', station: 'schmiede', x: px, z: pz, y: gy, radius: 3.4, label: 'Schmieden an der Esse' }); }
      else if (p.kind === 'banner') { obj = createBanner(p.color); }
      else if (p.kind === 'lamp') { obj = createLampPost(); interactables.push({ kind: 'lamp', x: px, z: pz, y: gy, radius: 0, label: '' }); }
      else if (p.kind === 'signpost') { obj = createSignpost(p.text, p.sub || ''); obj.rotation.y = p.yaw || 0; }
      if (obj) { obj.position.set(px, gy, pz); if (p.kind === 'signpost' || !['market', 'notice', 'workbench', 'forge'].includes(p.kind)) { /* yaw set above where needed */ } group.add(obj); }
    }

    // --- secret chest
    {
      const [cx, cz] = W(L.secret.x, L.secret.z);
      const cy = groundY(L.secret.x, L.secret.z);
      const chest = createChest('gold');
      chest.position.set(cx, cy, cz); chest.rotation.y = Math.atan2(L.tc.x - L.secret.x, L.tc.z - L.secret.z) + Math.PI;
      chest.userData.id = `secret_${def.id}`; chest.userData.kind = 'secret';
      group.add(chest);
      const opened = (this.game.state.openedChests || []).includes(`secret_${def.id}`);
      chest.userData.opened = opened; chest.userData.lid.rotation.x = opened ? -1.75 : 0; if (chest.userData.glow) chest.userData.glow.visible = !opened;
      interactables.push({ kind: 'chest', chest, id: `secret_${def.id}`, secret: true, x: cx, y: cy, z: cz, radius: 2.9, label: opened ? 'Versiegelte Truhe (leer)' : 'Versiegelte Schatztruhe öffnen', dynamic: true });
      entry.secretChest = chest;
    }

    // --- trees (choppable) & decorative trees
    const treeKind = BIOMES[def.biome].tree;
    const tGeo = this._treeGeo(treeKind);
    const treeGroup = new THREE.Group(); group.add(treeGroup);
    const addTree = (site, idx, choppable) => {
      const [tx, tz] = W(site.lx, site.lz);
      const tg = new THREE.Group();
      const trunk = new THREE.Mesh(tGeo.trunk.geo, tGeo.trunk.mat); trunk.castShadow = true; trunk.receiveShadow = true; tg.add(trunk);
      if (tGeo.crown) { const crown = new THREE.Mesh(tGeo.crown.geo, tGeo.crown.mat); crown.castShadow = true; crown.receiveShadow = true; tg.add(crown); }
      if (tGeo.nuts) { const nuts = new THREE.Mesh(tGeo.nuts.geo, tGeo.nuts.mat); tg.add(nuts); }
      tg.position.set(tx, site.h - 0.15, tz); tg.rotation.y = site.rot; tg.scale.setScalar(site.scale);
      treeGroup.add(tg);
      if (choppable) {
        const bonus = ['tropical', 'jungle', 'savanna'].includes(def.biome) ? 'kokosnuss' : null;
        const node = { alive: true, x: tx, y: site.h, z: tz, group: tg, id: `${def.id}_tree_${idx}`, bonus };
        interactables.push({ kind: 'tree', x: tx, y: site.h, z: tz, radius: 2.7, node, label: 'Baum fällen', dynamic: true });
        colliders.push({ x: tx, z: tz, r: 0.55 });
      }
    };
    L.nodeSites.trees.forEach((s, i) => addTree(s, i, true));
    // decorative saplings without interaction near plateau rim
    const rng2 = makeRng((def.seed * 131 + 7) | 0);
    for (let i = 0; i < 6; i++) {
      const a = rng2() * Math.PI * 2, d = (0.42 + rng2() * 0.28) * def.r;
      const lx = Math.cos(a) * d, lz = Math.sin(a) * d, h = groundY(lx, lz);
      if (h < 2.4 || Math.hypot(lx - L.tc.x, lz - L.tc.z) < L.plateauR + 2.5 || Math.hypot(lx - L.lm.x, lz - L.lm.z) < L.lm.radius + 3) continue;
      addTree({ lx, lz, h, scale: 0.7 + rng2() * 0.25, rot: rng2() * 6.28 }, -1, false);
    }

    // --- rocks (minable)
    const rockMat = mat(def.biome === 'volcanic' ? '#3b3538' : def.biome === 'frozen' || def.biome === 'crystal' ? '#8aa0b4' : '#8a8378', { roughness: 0.95 });
    const rareItem = biomeResourceItem(def);
    L.nodeSites.rocks.forEach((s, i) => {
      const [rx, rz] = W(s.lx, s.lz);
      const mesh = new THREE.Mesh(this.rockGeo, rockMat); mesh.position.set(rx, s.h + 0.35, rz); mesh.scale.set(s.scale * 1.25, s.scale * 0.9, s.scale * 1.15); mesh.rotation.y = s.rot; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
      // mineral vein crystal shard for rare resource
      const veinCol = { eisen: '#b7835a', kohle: '#2a2828', golderz: '#ffd25e', mondkristall: '#9fd8ff', frostkristall: '#c4f1ff', kristall: '#b696ff', titanensplitter: '#ffd88a', drachenzahn: '#ffb26a', geisteressenz: '#9fffe6', perle: '#ffe7f0' }[rareItem] || '#d7b56d';
      const vein = new THREE.Mesh(new THREE.OctahedronGeometry(0.3 * s.scale, 0), new THREE.MeshStandardMaterial({ color: veinCol, emissive: veinCol, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.3 }));
      vein.position.set(rx + 0.55 * s.scale, s.h + 0.85, rz + 0.25); group.add(vein);
      const node = { alive: true, x: rx, y: s.h, z: rz, group: mesh, vein, id: `${def.id}_rock_${i}`, rare: rareItem };
      interactables.push({ kind: 'rock', x: rx, y: s.h, z: rz, radius: 2.8, node, label: 'Fels abbauen', dynamic: true });
      colliders.push({ x: rx, z: rz, r: 0.85 * s.scale });
    });

    // --- bushes (berries)
    L.nodeSites.bushes.forEach((s, i) => {
      const [bx, bz] = W(s.lx, s.lz);
      const mesh = new THREE.Mesh(this.bushGeo, mat('#4b8a43', { roughness: 0.9 })); mesh.position.set(bx, s.h, bz); mesh.scale.setScalar(s.scale); mesh.rotation.y = s.rot; mesh.castShadow = true; group.add(mesh);
      const node = { alive: true, x: bx, y: s.h, z: bz, group: mesh, id: `${def.id}_bush_${i}` };
      interactables.push({ kind: 'bush', x: bx, y: s.h, z: bz, radius: 2.3, node, label: 'Beeren pflücken', dynamic: true });
    });

    // --- driftwood logs on the beach
    const driftMat = mat('#a39178', { roughness: 0.95 });
    L.nodeSites.drift.forEach((s, i) => {
      const [dxw, dzw] = W(s.lx, s.lz);
      const dg = new THREE.Group();
      const log1 = cyl(0.13, 0.17, 1.7 * s.scale, driftMat, 0, 0.16, 0, 6); log1.rotation.z = Math.PI / 2; log1.rotation.y = 0.22; dg.add(log1);
      const log2 = cyl(0.08, 0.1, 0.9 * s.scale, driftMat, 0.25, 0.32, 0.12, 5); log2.rotation.z = 1.25; log2.rotation.y = -0.5; dg.add(log2);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.19 * s.scale, 6, 5), mat('#c2b49d', { roughness: 0.9 })); knot.position.set(-0.5, 0.2, 0.05); dg.add(knot);
      dg.position.set(dxw, s.h, dzw); dg.rotation.y = s.rot;
      group.add(dg);
      const node = { alive: true, x: dxw, y: s.h, z: dzw, group: dg, id: `${def.id}_drift_${i}` };
      interactables.push({ kind: 'driftwood', x: dxw, y: s.h, z: dzw, radius: 2.8, node, label: 'Treibholz aufsammeln', dynamic: true });
    });

    // --- fishing spots
    L.nodeSites.fish.forEach((s, i) => {
      const [fx, fz] = W(s.lx, s.lz);
      // small fishing rod rack marker
      const post = cyl(0.055, 0.07, 2.0, mat('#5a3d22'), fx + 0.9, s.h + 1.0, fz, 6); group.add(post);
      const rod = cyl(0.018, 0.028, 2.6, mat('#8a6a45'), fx + 1.55, s.h + 1.7, fz + 0.2, 5); rod.rotation.z = -0.9; group.add(rod);
      interactables.push({ kind: 'fish', x: fx, y: s.h, z: fz, radius: 2.9, label: 'Angeln', node: { id: `${def.id}_fish_${i}`, cd: 0 } });
    });

    // --- instanced grass tufts for lushness
    const grassCount = (def.biome === 'desert' || def.biome === 'frozen' || def.biome === 'volcanic' || def.biome === 'rocky' || def.biome === 'crystal') ? 0 : 90;
    if (grassCount > 0) {
      const grassColor = new THREE.Color(BIOMES[def.biome].mid).lerp(new THREE.Color(BIOMES[def.biome].top), 0.5);
      const inst = new THREE.InstancedMesh(this.grassGeo, new THREE.MeshStandardMaterial({ color: grassColor, roughness: 0.95 }), grassCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < grassCount; i++) {
        const a = rng2() * Math.PI * 2, d = (0.28 + rng2() * 0.52) * def.r;
        const lx = Math.cos(a) * d, lz = Math.sin(a) * d, h = groundY(lx, lz);
        dummy.position.set(ox + lx, Math.max(h, -0.2), oz + lz);
        dummy.rotation.y = rng2() * 6.28; dummy.scale.setScalar(0.7 + rng2() * 0.7);
        if (h < 2.1) dummy.scale.setScalar(0.001);
        dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true; inst.receiveShadow = true; inst.frustumCulled = false;
      group.add(inst);
    }

    // --- enemy spawn sites (local/world)
    const es = [];
    const count = 4 + def.danger;
    for (let tries = 0, i = 0; i < count && tries < 300; tries++) {
      const a = rng2() * Math.PI * 2, d = (0.3 + Math.sqrt(rng2()) * 0.52) * def.r;
      const wx = def.x + Math.cos(a) * d, wz = def.z + Math.sin(a) * d;
      const lx = wx - ox, lz = wz - oz, h = groundY(lx, lz);
      if (h < 2.2) continue;
      if (Math.hypot(lx - L.tc.x, lz - L.tc.z) < L.plateauR + 7) continue;
      if (Math.hypot(lx - L.lm.x, lz - L.lm.z) < L.lm.radius + 5) continue;
      if (es.some(e => Math.hypot(e.x - wx, e.z - wz) < 7)) continue;
      es.push({ type: def.enemyType, x: wx, z: wz, y: h, islandId: def.id, danger: def.danger, hpScale: 0.9 + Math.random() * 0.2 });
      i++;
    }
    // guarantee at least 4 spawn sites even on cramped islands
    while (es.length < 4) {
      const a = rng2() * Math.PI * 2, d = def.r * 0.55;
      const lx = Math.cos(a) * d, lz = Math.sin(a) * d, wx = ox + lx, wz = oz + lz;
      const h = Math.max(groundY(lx, lz), 2.5);
      es.push({ type: def.enemyType, x: wx, z: wz, y: h, islandId: def.id, danger: def.danger, hpScale: 1 });
    }
    entry.enemySpawns = es;
    // boss site
    entry.bossSpawn = null;
    if (def.boss) {
      let px, pz;
      if (def.landmarkType === 'volcano') {
        px = L.lm.x + L.dir.x * 7.5; pz = L.lm.z + L.dir.z * 7.5;
      } else {
        const tdx = L.tc.x - L.lm.x, tdz = L.tc.z - L.lm.z, tlen = Math.hypot(tdx, tdz) || 1;
        const off = L.lm.radius + 5.5;
        px = L.lm.x + tdx / tlen * off; pz = L.lm.z + tdz / tlen * off;
      }
      entry.bossSpawn = { type: def.boss, x: ox + px, z: oz + pz, y: Math.max(groundY(px, pz), 0.5), islandId: def.id, danger: def.danger, boss: true };
    }

    entry.group = group; entry.interactables = interactables; entry.colliders = colliders.filter(Boolean);
    entry.built = true;
    this.group.add(group);
    this.active.add(entry.id);
    this.builtCount++;
    // let the game know so it can spawn live enemy instances + enemy ships
    this.game.onIslandBuilt?.(entry);
    return entry;
  }

  unloadIsland(entry) {
    if (!entry.built) return;
    // remove live enemies belonging to this island
    this.game.onIslandUnload?.(entry);
    this.group.remove(entry.group);
    entry.group.traverse(o => {
      if (o.isMesh) {
        // geometry may be shared/cached (trees, rocks, grass) - never dispose cached geometries
        if (o.geometry && !o.geometry.userData.shared) { /* individual geometries: let GC handle via renderer lists */ }
      }
    });
    entry.group = null; entry.nearMesh = null; entry.interactables = []; entry.colliders = []; entry.npcs = [];
    entry.built = false;
    entry.farMesh.visible = true;
    this.active.delete(entry.id);
  }

  _treeGeo(kind) {
    if (!this.treeCache.has(kind)) this.treeCache.set(kind, createTreeGeometries(kind));
    return this.treeCache.get(kind);
  }

  // Streaming update. `focus` is a Vector3 near the player/ship.
  updateStreaming(focus, dt = 0.016) {
    this.time += dt;
    // build within radius
    const nearIds = [];
    for (const entry of this.islands.values()) {
      const d = Math.hypot(focus.x - entry.def.x, focus.z - entry.def.z);
      entry.dist = d;
      if (!entry.built && d < DETAIL_BUILD_DIST + entry.def.r) nearIds.push(entry);
    }
    nearIds.sort((a, b) => a.dist - b.dist);
    for (const entry of nearIds) {
      if (Math.hypot(focus.x - entry.def.x, focus.z - entry.def.z) < DETAIL_BUILD_DIST + entry.def.r) this.buildIsland(entry);
    }
    // unload distant (never unload the island the player is standing on)
    for (const entry of [...this.active]) {
      const focusOnIsland = Math.hypot(focus.x - entry.def.x, focus.z - entry.def.z) < entry.def.r * 1.25;
      if (!focusOnIsland && entry.dist > DETAIL_UNLOAD_DIST + entry.def.r) this.unloadIsland(entry);
    }
    // animate NPCs & stations on active islands close to focus
    for (const id of this.active) {
      const entry = this.islands.get(id);
      if (!entry || !entry.npcs) continue;
      if (entry.dist > DETAIL_BUILD_DIST) continue;
      for (const n of entry.npcs) {
        const c = n.char;
        let moving = 0;
        if (n.wander) {
          n.wt -= dt;
          if (n.wt <= 0) {
            n.wt = 2.5 + Math.random() * 4;
            const a = Math.random() * Math.PI * 2, r = Math.random() * n.wander;
            n.wx = n.homeX + Math.cos(a) * r; n.wz = n.homeZ + Math.sin(a) * r;
          }
          const dx = n.wx - n.x, dz = n.wz - n.z, dl = Math.hypot(dx, dz);
          if (dl > 0.25) {
            const sp = 1.25;
            n.x += dx / dl * Math.min(dl, sp * dt); n.z += dz / dl * Math.min(dl, sp * dt);
            const ty = Math.atan2(dx, dz); let dy = ty - c.group.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
            c.group.rotation.y += dy * Math.min(1, dt * 5);
            moving = 1;
          }
          c.group.position.x = n.x; c.group.position.z = n.z;
          c.group.position.y = this._groundFromTerrains(n.x, n.z, n.y);
        } else {
          // face the player when close
          const p = this.game.focusPos;
          if (p) { const dx = p.x - n.x, dz = p.z - n.z, dl = Math.hypot(dx, dz); if (dl < 6.5) { const ty = Math.atan2(dx, dz); let dy = ty - c.group.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; c.group.rotation.y += dy * Math.min(1, dt * 3.5); } }
        }
        animateCharacter(c, dt, moving * 1.1);
      }
    }
  }

  _groundFromTerrains(x, z, fallback = 0) {
    let best = fallback;
    for (const e of this.islands.values()) {
      const dx = x - e.def.x, dz = z - e.def.z;
      if (Math.hypot(dx, dz) > e.terrain.ext + 2) continue;
      const h = e.terrain.heightAtWorld(x, z);
      if (h > best - 0.01) best = h;
    }
    return best;
  }

  // Highest terrain under a world position (or -2.4 when only open sea).
  groundAt(x, z) {
    let best = -2.4;
    for (const e of this.islands.values()) {
      const dx = x - e.def.x, dz = z - e.def.z;
      if (Math.abs(dx) > e.terrain.ext + 1 || Math.abs(dz) > e.terrain.ext + 1) continue;
      const h = e.terrain.heightAtWorld(x, z);
      if (h > best) best = h;
    }
    return best;
  }

  islandAt(x, z, margin = 1.35) {
    let best = null, bd = Infinity;
    for (const e of this.islands.values()) {
      const d = Math.hypot(x - e.def.x, z - e.def.z);
      if (d < e.def.r * margin && d < bd) { best = e; bd = d; }
    }
    return best;
  }

  // Bank/collision push-out against buildings and large props of active islands.
  resolveCollision(pos, radius = 0.42) {
    for (const id of this.active) {
      const entry = this.islands.get(id);
      if (!entry || Math.hypot(pos.x - entry.def.x, pos.z - entry.def.z) > entry.def.r * 1.35) continue;
      for (const c of entry.colliders) {
        if (!c) continue;
        if (c.box) {
          const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
          const dx = pos.x - c.x, dz = pos.z - c.z;
          // to local
          const lx = dx * co - dz * s, lz = dx * s + dz * co;
          const px = c.hw + radius, pz = c.hd + radius;
          if (Math.abs(lx) < px && Math.abs(lz) < pz) {
            const ox = px - Math.abs(lx), oz = pz - Math.abs(lz);
            let nlx = lx, nlz = lz;
            if (ox < oz) nlx = Math.sign(lx || 1) * px; else nlz = Math.sign(lz || 1) * pz;
            pos.x = c.x + nlx * co + nlz * s;
            pos.z = c.z - nlx * s + nlz * co;
          }
        } else if (c.r) {
          const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz);
          const min = c.r + radius;
          if (d < min && d > 0.0001) { pos.x = c.x + dx / d * min; pos.z = c.z + dz / d * min; }
        }
      }
    }
  }

  spawnPoint(islandId = 'ankerbucht') {
    const e = this.islands.get(islandId) || this.islands.get('ankerbucht');
    const L = e.layout;
    return { x: e.def.x + L.spawn.x, z: e.def.z + L.spawn.z };
  }

  shipMoorPose(islandId = 'ankerbucht') {
    const e = this.islands.get(islandId) || this.islands.get('ankerbucht');
    const s = e.layout.dock.ship;
    return { x: e.def.x + s.x, z: e.def.z + s.z, yaw: s.yaw };
  }

  dockEndPose(islandId = 'ankerbucht') {
    const e = this.islands.get(islandId) || this.islands.get('ankerbucht');
    const s = e.layout.dock.end;
    return { x: e.def.x + s.x, z: e.def.z + s.z };
  }

  // Counts for HUD / performance stats
  get stats() {
    const built = [...this.islands.values()].filter(e => e.built);
    return { active: built.length, total: this.islands.size, built: this.builtCount };
  }

  dispose() {
    for (const e of [...this.active]) this.unloadIsland(this.islands.get(e));
    this.scene.remove(this.group);
  }
}
