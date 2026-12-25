import {
  THREE, mat, addBox, addCylinder, addColliderFromCenter, makeSign
} from './core.js';
import { islands, terrainHeightLocal, addDirtPath } from './terrain.js';
import { addBuilding } from './structures.js';
import { addChest, addLampPost, addMarketStall } from './landmarks.js';
import { addLighthouse, addHarbor, harborOffsetOf } from './harbor.js';
import { PROPS, block, pushNpc, ISLAND_PALETTES } from './props.js';

function buildFountain(island) {
  const group = island.group;
  const baseY = terrainHeightLocal(island, 0, 0) + 0.17;
  const stone = mat(0xb8b2a3, 1);
  const stoneDark = mat(0x8d887d, 1);

  addCylinder(group, stoneDark, 3.28, 3.36, 0.3, 0, baseY + 0.15, 0, 28);
  addCylinder(group, stone, 3.1, 3.22, 0.72, 0, baseY + 0.48, 0, 28);
  addCylinder(group, stoneDark, 2.86, 2.9, 0.1, 0, baseY + 0.86, 0, 28);
  addCylinder(group, PROPS.water, 2.72, 2.72, 0.08, 0, baseY + 0.9, 0, 28);

  addCylinder(group, stone, 0.34, 0.52, 2.82, 0, baseY + 2.3, 0, 14);
  addCylinder(group, stoneDark, 1.22, 0.98, 0.28, 0, baseY + 3.74, 0, 22);
  addCylinder(group, PROPS.water, 1.04, 1.04, 0.06, 0, baseY + 3.9, 0, 22);
  addCylinder(group, stone, 0.14, 0.2, 0.62, 0, baseY + 4.22, 0, 10);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 9), PROPS.gold);
  finial.position.set(0, baseY + 4.6, 0);
  finial.castShadow = true;
  group.add(finial);

  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const spout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.62), PROPS.gold);
    spout.position.set(Math.cos(a) * 0.92, baseY + 3.9, Math.sin(a) * 0.92);
    spout.rotation.y = -a + Math.PI / 2;
    group.add(spout);
  }
  addColliderFromCenter(island.x, island.z, 6.6, 6.6, 'fountain');
}

function buildTownGate(island) {
  const group = island.group;
  const z = 28.6;
  const baseY = terrainHeightLocal(island, 0, z);
  const timber = mat(0x543725, 0.9);
  for (const side of [-1, 1]) {
    addBox(group, timber, 0.62, 6.8, 0.62, side * 3.95, baseY + 3.4, z);
    addBox(group, mat(0x7d5a3c, 0.9), 0.86, 0.35, 0.86, side * 3.95, baseY + 0.17, z);
    addBox(group, PROPS.gold, 0.74, 0.2, 0.74, side * 3.95, baseY + 5.8, z);
  }
  addBox(group, timber, 8.8, 0.7, 0.66, 0, baseY + 6.38, z);
  addBox(group, mat(0x7d5a3c, 0.9), 8.1, 0.18, 0.78, 0, baseY + 6.86, z);

  for (const facing of [1, -1]) {
    addBox(group, mat(0x352015, 0.9), 6.6, 1.53, 0.14, 0, baseY + 6.34, z + facing * 0.38);
    const sign = makeSign('Windrufer-Hafen', 'Tor der Freibeuter', {
      width: 6.4, height: 1.5, bg: '#382015', accent: '#edc660'
    });
    sign.position.set(0, baseY + 6.34, z + facing * 0.47);
    sign.rotation.y = facing === 1 ? 0 : Math.PI;
    group.add(sign);
  }
  block(island, -3.95, z, 0.85, 0.85, 'gate');
  block(island, 3.95, z, 0.85, 0.85, 'gate');
}

export function buildMainTown() {
  const island = islands[0];
  const group = island.group;
  const baseY = island.plateau.y;

  addDirtPath(island, [[0, 25], [0, 17], [0, 11], [0, 0], [0, -11], [0, -24]], 5.2, 0xb7a176);
  addDirtPath(island, [[-31, 0], [-18, 0], [0, 0], [18, 0], [31, 0]], 4.4, 0xb7a176);
  addDirtPath(island, [[-30, -12.4], [-11, -12.4], [0, -12.4], [11, -12.4], [30, -12.4]], 3.3, 0xb7a176);
  addDirtPath(island, [[-30, 12.4], [-11, 12.4], [0, 12.4], [11, 12.4], [30, 12.4]], 3.3, 0xb7a176);
  addDirtPath(island, [[0, 25], [0, 32], [0, 38], [0, 42.2]], 4.2, 0xb39c70);

  const plaza = new THREE.Mesh(new THREE.CircleGeometry(11.6, 56), mat(0xc8b895, 0.96));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, baseY + 0.17, 0);
  plaza.receiveShadow = true;
  group.add(plaza);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(5.2, 40), mat(0xd3c4a3, 0.96));
  inner.rotation.x = -Math.PI / 2;
  inner.position.set(0, baseY + 0.185, 0);
  inner.receiveShadow = true;
  group.add(inner);
  const border = new THREE.Mesh(new THREE.RingGeometry(11.15, 11.68, 56), mat(0x9b8a6d, 1));
  border.rotation.x = -Math.PI / 2;
  border.position.set(0, baseY + 0.18, 0);
  group.add(border);

  buildFountain(island);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) addLampPost(island, sx * 4.15, sz * 4.15, 4.3, 0.18);
  }

  addMarketStall(island, -7.8, 6.6, 2.27, 0xb84635, 'fruit', 'Frische Früchte', {
    name: 'Rosa', role: 'Obstbäuerin', tunic: 0x9c463e, bandana: 0xd9aa45
  });
  addMarketStall(island, 7.8, -6.6, -0.86, 0x2f6f86, 'fish', 'Frischer Fisch', {
    name: 'Pablo', role: 'Fischer', tunic: 0x356a7a, bandana: 0x30302e
  });

  addBuilding(island, {
    x: -22, z: -17, w: 12, d: 10, frontDir: 1, type: 'bar', style: 0,
    name: 'Taverne Zum Roten Anker', signText: 'Taverne', signSub: 'Zum Roten Anker',
    wallH: 6.9, roofH: 4.05, chimney: true
  });
  addBuilding(island, {
    x: -8, z: -17, w: 10, d: 9.6, frontDir: 1, type: 'home', style: 1,
    name: 'Kapitänshaus', signText: 'Kapitänshaus', signSub: 'Windrufer-Hafen',
    homeOptions: { blanket: 0x8f342f, rug: 0x2f5e70 }
  });
  addBuilding(island, {
    x: 8, z: -17, w: 11.2, d: 10, frontDir: 1, type: 'smith', style: 3,
    name: 'Schmiede Feuerfaust', signText: 'Schmiede', signSub: 'Feuerfaust',
    wallH: 7.0, roofH: 4.05, chimney: true
  });
  addBuilding(island, {
    x: 22, z: -17, w: 10, d: 9.6, frontDir: 1, type: 'home', style: 2,
    name: 'Navigatorenhaus', signText: 'Navigator', signSub: 'Karten & Kompass',
    homeOptions: { blanket: 0x2f667a, rug: 0x8a4b2f }
  });

  addBuilding(island, {
    x: -22, z: 17, w: 10, d: 9.6, frontDir: -1, type: 'home', style: 2,
    name: 'Fischerhaus', signText: 'Fischerhaus', signSub: 'Windrufer-Hafen',
    homeOptions: { blanket: 0x3d6f58, rug: 0x7c372f }
  });
  addBuilding(island, {
    x: -8, z: 17, w: 12, d: 10, frontDir: -1, type: 'shop',
    palette: { wall: 0xf0d69c, roof: 0x2f5266, trim: 0x4a3023, floor: 0x8d6742, table: 0x7b5233, base: 0x8a8276 },
    name: 'Kontor der Sieben Meere', signText: 'Kontor', signSub: 'Sieben Meere',
    wallH: 6.9, roofH: 4.05, chimney: true
  });
  addBuilding(island, {
    x: 8, z: 17, w: 10, d: 9.6, frontDir: -1, type: 'home', style: 0,
    name: 'Schreiberhaus', signText: 'Schreiber', signSub: 'Tinte & Seekarten',
    homeOptions: { blanket: 0x7a4a2e, rug: 0x3a6570, extraCrate: true }
  });
  addBuilding(island, {
    x: 22, z: 17, w: 10, d: 9.6, frontDir: -1, type: 'home', style: 3,
    name: 'Bootsmannsheim', signText: 'Bootsmann', signSub: 'Windrufer-Hafen',
    homeOptions: { blanket: 0x355f7b, rug: 0x8f3d32 }
  });

  buildTownGate(island);

  addDirtPath(island, [[0, -22.8], [-2.5, -27], [-7, -30.4], [-10.4, -32.2], [-11.9, -33.0]], 2.6, 0xb7a176);
  addLighthouse(island, -12, -35);
  addChest(island, -5.8, -36.0, 'Leuchtturm-Schatz');

  // --- Werft am Westrand der Stadt -----------------------------------------
  const townPalette = ISLAND_PALETTES.windrufer;
  addDirtPath(island, [[-30, -12.4], [-33.6, -11.0], [-36.0, -9.6], [-38.0, -8.7]], 3.0, 0xb7a176);
  addBuilding(island, {
    x: -38, z: -14, w: 13, d: 10.2, frontDir: 1, type: 'shipyard', palette: townPalette,
    name: 'Werft der Freien Meere', signText: 'Werft', signSub: 'Schiffsbau & Reisen',
    wallH: 7.2, roofH: 4.3, signWidth: 4.9, chimney: true
  });
  buildShipyardYard(island);

  // --- Hafenweg, Laternen und Hafenpersonal --------------------------------
  const off = harborOffsetOf(island);
  addDirtPath(island, [[0, 41.6], [0, 50], [0, 59], [0, 68], [0, off + 42.6]], 4.2, 0xb39c70);
  for (const lz of [49, 59, 69, off + 38]) {
    for (const sx of [-1, 1]) addLampPost(island, sx * 3.3, lz, 4.3, 0.12);
  }
  pushNpc(island, -2.0, off + 44.4, {
    kind: 'villager', sword: false, scale: 0.75, role: 'Hafenmeisterin',
    label: 'Alma · Hafenmeisterin', rotY: 0.5, tunic: 0x2f5f73, bandana: 0xd3a84c,
    wander: { radius: 2.6, speed: 0.55, phase: 1.1 }
  });
  pushNpc(island, 3.1, off + 45.2, {
    kind: 'villager', sword: false, scale: 0.75, role: 'Dockarbeiter',
    label: 'Piet · Dockarbeiter', rotY: 2.2, tunic: 0x6b4a34, bandana: 0x3f5a70,
    wander: { radius: 3.4, speed: 0.65, phase: 2.7 }
  });

  // --- Lebendige Stadt: Bewohner, Händler und Wachleute ---------------------
  const townsfolk = [
    { lx: 4.9, lz: 33.6, name: 'Jonas', role: 'Schiffsjunge', tunic: 0x3d6f86, bandana: 0xd9a545, radius: 2.8, speed: 0.8, phase: 0.3 },
    { lx: -4.7, lz: 31.2, name: 'Mara', role: 'Seefahrerin', tunic: 0x8a3d3d, bandana: 0x2f4f63, radius: 3.0, speed: 0.7, phase: 1.4 },
    { lx: 7.2, lz: 11.8, name: 'Lina', role: 'Bäckerin', tunic: 0xb5814a, bandana: 0xe7d3ad, radius: 2.6, speed: 0.6, phase: 2.2 },
    { lx: -6.6, lz: 21.0, name: 'Karla', role: 'Wäscherin', tunic: 0x4d7b8e, bandana: 0xf0e0c0, radius: 2.5, speed: 0.55, phase: 3.5 },
    { lx: 11.8, lz: -9.6, name: 'Rumi', role: 'Straßenhändler', tunic: 0x8c5a2e, bandana: 0x3a7a64, radius: 2.2, speed: 0.65, phase: 4.0 },
    { lx: -12.2, lz: -9.4, name: 'Greta', role: 'Kartenzeichnerin', tunic: 0x395f7d, bandana: 0xe3be6a, radius: 2.4, speed: 0.6, phase: 5.1 },
    { lx: -25.5, lz: -8.2, name: 'Finn', role: 'Bootsbauer', tunic: 0x5c4636, bandana: 0xb08c45, radius: 2.8, speed: 0.6, phase: 0.9 },
    { lx: 15.2, lz: 9.6, name: 'Ole', role: 'Wachmann', tunic: 0x38465a, bandana: 0xb6433a, radius: 3.2, speed: 0.7, phase: 2.9 }
  ];
  townsfolk.forEach((t, i) => {
    pushNpc(island, t.lx, t.lz, {
      kind: 'villager', sword: false, scale: 0.75, role: t.role,
      label: `${t.name} · ${t.role}`, rotY: i * 0.8 + 0.5, tunic: t.tunic, bandana: t.bandana,
      wander: { radius: t.radius, speed: t.speed, phase: t.phase }
    });
  });

  addHarbor(island);
}

function buildShipyardYard(island) {
  const group = island.group;
  const baseY = terrainHeightLocal(island, -37.5, -5.2);
  const timber = mat(0x7a5535, 0.92);
  const dark = mat(0x4a3120, 0.92);
  const oak = mat(0x9a7346, 0.9);

  // Stapel aus Bauholz und Fässern vor der Werft.
  const stack = new THREE.Group();
  stack.position.set(-37.5, baseY, -5.2);
  stack.rotation.y = 0.18;
  group.add(stack);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3 - r; c++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 5.2, 9), r % 2 ? timber : oak);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, 0.36 + r * 0.6, -1.0 + c * 0.72 + r * 0.36);
      log.castShadow = true;
      log.receiveShadow = true;
      stack.add(log);
    }
  }
  block(island, -37.5, -5.2, 5.6, 3.4, 'timber-stack');

  // Kielle eines Bootes im Trockendock.
  const boat = new THREE.Group();
  boat.position.set(-44.7, baseY, -2.5);
  boat.rotation.y = 0.55;
  group.add(boat);
  addBox(boat, dark, 2.2, 0.35, 6.4, 0, 0.25, 0);
  addBox(boat, timber, 0.26, 1.5, 6.2, -1.0, 1.0, 0);
  addBox(boat, timber, 0.26, 1.5, 6.2, 1.0, 1.0, 0);
  addBox(boat, timber, 2.3, 0.24, 0.3, 0, 1.7, -3.0);
  addBox(boat, timber, 2.3, 0.24, 0.3, 0, 1.7, 3.0);
  addBox(boat, oak, 1.4, 0.2, 5.6, 0, 0.65, 0);
  for (let i = 0; i < 4; i++) {
    addBox(boat, timber, 2.16, 0.18, 0.22, 0, 1.1 + i * 0.12, -2.2 + i * 1.45);
  }
  block(island, -44.7, -2.5, 4.6, 6.2, 'dry-dock-boat');

  // Kran mit Seilwinde.
  const crane = new THREE.Group();
  crane.position.set(-46.0, baseY, -18.0);
  group.add(crane);
  addCylinder(crane, dark, 0.32, 0.42, 5.4, 0, 2.7, 0, 8);
  const boom = addBox(crane, timber, 0.24, 0.24, 7.0, 1.8, 5.2, 0);
  boom.rotation.x = -0.32;
  boom.rotation.y = 0.5;
  addCylinder(crane, PROPS.iron, 0.05, 0.05, 3.0, 2.6, 3.9, 1.9, 6);
  addBox(crane, PROPS.iron, 0.9, 0.8, 0.9, 2.6, 2.4, 1.9);
  block(island, -46.0, -18.0, 1.2, 1.2, 'shipyard-crane');
}
