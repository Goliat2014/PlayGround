import {
  THREE, mat, addBox, addCylinder, uniqueMat
} from './core.js';
import { islands, terrainHeightLocal, addDirtPath, addTree, addRock } from './terrain.js';
import { addBuilding } from './structures.js';
import { addChest, addMarketStall, addLampPost } from './landmarks.js';
import { ISLAND_PALETTES, PROPS, pushNpc, block, npcSpecs } from './props.js';

function patchService(building, patch) {
  if (!building.station) return;
  const { keeper, ...stationPatch } = patch;
  Object.assign(building.station, stationPatch);
  if (keeper) {
    const spec = npcSpecs[npcSpecs.length - 1];
    if (spec && spec.kind === 'keeper') {
      spec.label = `${keeper.name} · ${keeper.role}`;
      spec.role = keeper.role;
      if (keeper.tunic != null) spec.tunic = keeper.tunic;
      if (keeper.bandana != null) spec.bandana = keeper.bandana;
      if (keeper.apron != null) {
        spec.apron = keeper.apron;
      }
    }
  }
}

function villager(island, lx, lz, spec) {
  pushNpc(island, lx, lz, {
    kind: 'villager', sword: false, scale: 0.75,
    wander: { radius: 2.8, speed: 0.65, phase: 1.3 }, ...spec
  });
}

function buildPirateSquare(island, palette) {
  const baseY = terrainHeightLocal(island, 0, 0) + 0.05;
  const group = island.group;
  // Dunkles Pflaster mit Totenkopf-Mosaik.
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(10.5, 40), mat(0x4d4340, 0.95));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, baseY + 0.04, 0);
  plaza.receiveShadow = true;
  group.add(plaza);
  const ring = new THREE.Mesh(new THREE.RingGeometry(9.4, 10.4, 40), mat(0x8f6b4d, 0.95));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, baseY + 0.06, 0);
  group.add(ring);
  const skull = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), mat(0xd8cdb8, 0.9));
  skull.rotation.x = -Math.PI / 2;
  skull.scale.set(1, 0.86, 1);
  skull.position.set(0, baseY + 0.075, 0);
  group.add(skull);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.72, 12), mat(0x261f1e, 0.95));
    eye.rotation.x = -Math.PI / 2;
    eye.position.set(side * 1.15, baseY + 0.09, -0.45);
    group.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.75, 3), mat(0x261f1e, 0.95));
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, baseY + 0.095, 0.55);
  group.add(nose);

  // Galgen mit Käfig und Fahnenmast als Wahrzeichen.
  const pole = addCylinder(group, PROPS.darkWood, 0.28, 0.42, 12, 0, baseY + 6, 0, 10);
  pole.castShadow = true;
  addBox(group, PROPS.darkWood, 6.4, 0.4, 0.4, 1.5, baseY + 11.5, 0);
  const rope = addCylinder(group, mat(0xb9a37a, 0.9), 0.06, 0.06, 4.2, 3.4, baseY + 9.5, 0, 6);
  rope.castShadow = false;
  const cage = new THREE.Group();
  cage.position.set(3.4, baseY + 6.3, 0);
  group.add(cage);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    addBox(cage, PROPS.iron, 0.08, 1.9, 0.08, Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85, false);
  }
  for (const y of [-0.95, 0.95]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.07, 6, 20), PROPS.iron);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    cage.add(band);
  }
  block(island, 0, 0, 2.4, 2.4, 'pirate-pole');
  for (const sx of [-1, 1]) {
    const flag = addBox(group, mat(0x8f2e2a, 0.9), 3.6, 2.0, 0.12, sx * 2.2, baseY + 10.0, 0.2, false);
    flag.rotation.z = sx * 0.06;
  }
  addLampPost(island, 0, 0, 4.2, 11.6);
}

export function buildPirateCity() {
  const island = islands.find((i) => i.id === 'piratenstadt');
  if (!island) return;
  const palette = ISLAND_PALETTES.piratenstadt || {
    wall: 0x8f7a6c, roof: 0x5a2a24, trim: 0x33211b, floor: 0x5f4a3d, table: 0x4b3a33, base: 0x665c58
  };
  ISLAND_PALETTES.piratenstadt = palette;

  addDirtPath(island, [[-30, 2], [-18, 2], [0, 2], [18, 2], [30, 2]], 3.2, 0x7d6656);
  addDirtPath(island, [[0, -23], [0, -12], [0, 2], [0, 14], [1.2, 22], [2.4, 30]], 3.0, 0x7d6656);
  addDirtPath(island, [[0, 2], [-6, 8], [-12, 12], [-19, 16], [-24, 19]], 2.2, 0x7d6656);
  addDirtPath(island, [[0, 2], [6, 8], [12, 12], [19, 16], [23, 20]], 2.2, 0x7d6656);

  buildPirateSquare(island, palette);

  const tavern = addBuilding(island, {
    x: -12, z: -10, w: 11.6, d: 9.4, frontDir: 1, type: 'bar', palette,
    name: 'Taverne Zum Schwarzen Kater', signText: 'Zum Schwarzen Kater', signSub: 'Rum · Karten · Gerüchte',
    wallH: 6.9, roofH: 4.0, signWidth: 4.9, chimney: true
  });
  patchService(tavern, {
    title: 'Taverne Zum Schwarzen Kater', kicker: 'Piratenkneipe & Bar',
    subtitle: 'Kapitänin Vega zapft den stärksten Rum der Meere und kennt jedes Geheimnis der Schatzinseln.',
    prompt: '🍻 In der Taverne bestellen',
    keeper: { name: 'Vega', role: 'Piratenwirtin', tunic: 0x6e2f3c, bandana: 0xd2a74a }
  });
  const shop = addBuilding(island, {
    x: 12, z: -10, w: 11.6, d: 9.4, frontDir: 1, type: 'shop', palette,
    name: 'Schwarzmarkt der Raben', signText: 'Schwarzmarkt', signSub: 'Alles ohne Fragen',
    wallH: 6.9, roofH: 4.0, signWidth: 4.6, chimney: true
  });
  patchService(shop, {
    title: 'Schwarzmarkt der Raben', kicker: 'Schmuggelware & Vorräte',
    subtitle: 'Eine maskierte Händlerin verkauft Proviant, Erz, Bauholz, Seekarten – und eine Teufelsfrucht unter dem Tresen.',
    prompt: '🛒 Schwarzmarkt öffnen',
    keeper: { name: 'Rabe', role: 'Hehlerin', tunic: 0x33313b, bandana: 0x8f2e2a }
  });
  const smith = addBuilding(island, {
    x: -12, z: 14, w: 11.0, d: 9.2, frontDir: -1, type: 'smith', palette,
    name: 'Klauenschmiede', signText: 'Klauenschmiede', signSub: 'Waffen für Gesetzlose',
    wallH: 6.8, roofH: 4.0, signWidth: 4.5, chimney: true
  });
  patchService(smith, {
    title: 'Klauenschmiede', kicker: 'Schmiede & Waffen',
    subtitle: 'Meister Hacke schmiedet Klingen und Rüstungen aus erbeutetem Eisen – schnell, scharf und ohne Gewähr.',
    prompt: '🔨 Klauenschmiede öffnen',
    keeper: { name: 'Hacke', role: 'Piratenschmied', tunic: 0x433b3a, bandana: 0xa8452c }
  });
  addBuilding(island, {
    x: 12, z: 14, w: 10.4, d: 9.0, frontDir: -1, type: 'home', palette,
    name: 'Rabenhorst', signText: 'Rabenhorst', signSub: 'Herberge',
    homeOptions: { blanket: 0x5c2a2e, rug: 0x4b4038, extraCrate: true }
  });

  addMarketStall(island, -5.4, 8.6, 2.2, 0x6e2f3c, 'fruit', 'Schmuggelware', {
    name: 'Kralle', role: 'Hehler', tunic: 0x4c3a3a, bandana: 0xc9462f
  });
  addMarketStall(island, 6.4, 8.2, -0.9, 0x2f4f63, 'fish', 'Beute des Tages', {
    name: 'Mako', role: 'Fischhändler', tunic: 0x33586a, bandana: 0x2b2725
  });

  addChest(island, 24.5, 22.0, 'Piratenschatz von Rabenbucht');

  // Waffen, Fässer und Fahnen rund um den Platz.
  const group = island.group;
  const baseY = terrainHeightLocal(island, 0, 0);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.5;
    const bx = Math.cos(a) * 8.6;
    const bz = Math.sin(a) * 8.6;
    const pr = addCylinder(group, PROPS.iron, 0.42, 0.52, 2.8, bx, baseY + 1.5, bz, 10);
    pr.rotation.set(Math.PI / 2, 0, a);
    block(island, bx, bz, 2.3, 2.3, 'cannon-prop');
  }

  villager(island, 3.2, 6.4, {
    label: 'Kralle · Hehler', role: 'Hehler', rotY: 2.2, tunic: 0x4c3a3a, bandana: 0xc9462f,
    wander: { radius: 2.4, speed: 0.7, phase: 0.6 }
  });
  villager(island, -3.4, 6.8, {
    label: 'Nyx · Messerstecherin', role: 'Messerstecherin', rotY: -1.8, tunic: 0x5a3d5a, bandana: 0x2b2a2e,
    wander: { radius: 3.0, speed: 0.85, phase: 2.2 }
  });
  villager(island, -18.5, 8.0, {
    label: 'Bram · Schmuggler', role: 'Schmuggler', rotY: 1.4, tunic: 0x5d4738, bandana: 0xb88a3c,
    wander: { radius: 2.6, speed: 0.65, phase: 3.4 }
  });
  villager(island, 18.2, 7.2, {
    label: 'Sable · Piratenjägerin', role: 'Piratenjägerin', rotY: -1.2, tunic: 0x3f4a58, bandana: 0xa53b2b,
    wander: { radius: 2.8, speed: 0.75, phase: 4.6 }
  });

  addTree(island, -24, -20, 1.0, true);
  addTree(island, 25, -22, 0.94, true);
  addTree(island, -22, 26, 0.9, false, 'dead');
  addTree(island, 26, 27, 0.88, false, 'dead');
  addRock(island, 30, 10, 1.2);
  addRock(island, -30, -8, 1.1);
}
