import {
  THREE, mat, uniqueMat, addBox, addCylinder
} from './core.js';
import { islands, terrainHeightLocal, addDirtPath, addTree, addRock } from './terrain.js';
import { addBuilding } from './structures.js';
import { addChest, addRuinArch, addOasis } from './landmarks.js';
import { ISLAND_PALETTES, PROPS, pushNpc, block, npcSpecs } from './props.js';

function customizeService(building, patch) {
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
    }
  }
}

function addVillageWell(island, lx, lz) {
  const baseY = terrainHeightLocal(island, lx, lz);
  const group = island.group;
  addCylinder(group, mat(0x969186, 1), 1.08, 1.2, 1.15, lx, baseY + 0.575, lz, 16);
  addCylinder(group, mat(0x3f4a4c, 1), 0.86, 0.86, 0.12, lx, baseY + 1.19, lz, 16);
  addCylinder(group, PROPS.water, 0.72, 0.72, 0.07, lx, baseY + 1.25, lz, 16);
  for (const side of [-1, 1]) addBox(group, PROPS.darkWood, 0.17, 2.65, 0.17, lx + side * 1.0, baseY + 1.35, lz);
  addBox(group, PROPS.darkWood, 2.55, 0.2, 0.2, lx, baseY + 2.62, lz);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.95, 4), mat(0x7b3e2d, 0.9));
  roof.position.set(lx, baseY + 3.14, lz);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);
  block(island, lx, lz, 2.5, 2.5, 'well');
}

function addCampfire(island, lx, lz) {
  const baseY = terrainHeightLocal(island, lx, lz);
  const group = island.group;
  const flameMat = uniqueMat({ color: 0xffb13b, roughness: 0.45, emissive: 0xff5b12, emissiveIntensity: 2.3 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mat(0x7c7a72, 1));
    stone.position.set(lx + Math.cos(a) * 0.95, baseY + 0.24, lz + Math.sin(a) * 0.95);
    stone.rotation.set(i * 0.4, i * 0.7, 0);
    stone.castShadow = true;
    group.add(stone);
  }
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 1.55, 8), PROPS.darkWood);
    log.position.set(lx, baseY + 0.3, lz);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = i * Math.PI / 3;
    log.castShadow = true;
    group.add(log);
  }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.25, 7), flameMat);
  flame.position.set(lx, baseY + 1.12, lz);
  group.add(flame);
  const flame2 = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.92, 6), mat(0xffd36d, 0.4));
  flame2.position.set(lx + 0.18, baseY + 0.98, lz - 0.12);
  group.add(flame2);
  block(island, lx, lz, 2.1, 2.1, 'campfire');
}

function addCrystalCluster(island, lx, lz, scale = 1) {
  const baseY = terrainHeightLocal(island, lx, lz);
  const group = new THREE.Group();
  group.position.set(lx, baseY, lz);
  island.group.add(group);
  const crystalMat = uniqueMat({
    color: 0x57d6cf, roughness: 0.2, metalness: 0.25, emissive: 0x1c8d94, emissiveIntensity: 0.8,
    transparent: true, opacity: 0.92
  });
  const shards = [
    [0, 1.9, 0, 0.56, 3.8, 0.06, 0.05],
    [-0.72, 1.25, 0.25, 0.4, 2.6, -0.35, 0.1],
    [0.7, 1.4, -0.18, 0.44, 2.9, 0.38, -0.18],
    [0.18, 0.95, 0.72, 0.32, 2.0, 0.55, 0.16]
  ];
  for (const [ox, oy, oz, radius, height, rz, rx] of shards) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(radius * scale, height * scale, 5), crystalMat);
    shard.position.set(ox * scale, oy * scale * 0.5 + 0.05, oz * scale);
    shard.rotation.z = rz;
    shard.rotation.x = rx;
    shard.castShadow = true;
    group.add(shard);
  }
  addBox(group, mat(0x7e8580, 1), 2.2 * scale, 0.5 * scale, 1.8 * scale, 0, 0.25 * scale, 0);
  block(island, lx, lz, 2.2 * scale, 2.0 * scale, 'crystal');
}

function villager(island, lx, lz, spec) {
  pushNpc(island, lx, lz, {
    kind: 'villager', sword: false, scale: 0.75, wander: { radius: 3.2, speed: 0.7, phase: 0.8 }, ...spec
  });
}

export function buildVillages() {
  // SONNENINSEL: Lehmdorf mit Oase, Brunnen und Ruinenbogen.
  {
    const island = islands[1];
    const palette = ISLAND_PALETTES.sonneninsel;
    const baseY = island.plateau.y;
    addDirtPath(island, [[-12, 4.7], [-5, 4.7], [0, 4.7], [5, 4.7], [12, 4.7]], 2.8, 0xc3a778);
    addDirtPath(island, [[0, 4.7], [0, 9.5], [1.5, 15.5], [4, 22], [6, 29], [7, 35]], 2.5, 0xc3a778);
    addDirtPath(island, [[12, 4.7], [14.4, 6.1], [15.6, 7.0], [17.0, 8.6]], 1.9, 0xc3a778);
    addDirtPath(island, [[-12, 4.7], [-15, 7.5], [-17.5, 12], [-16.5, 18], [-13, 25], [-10, 32]], 2.0, 0xc3a778);

    addBuilding(island, {
      x: -7.2, z: -1.2, w: 9.0, d: 8.0, frontDir: 1, type: 'home', palette,
      name: 'Lehmhaus am Markt', signText: 'Lehmhaus', signSub: 'Sonneninsel',
      wallH: 6.4, roofH: 3.65, signWidth: 4.2,
      homeOptions: { blanket: 0x9a4a35, rug: 0x8e6b2f, extraCrate: true }
    });
    const oaseBar = addBuilding(island, {
      x: 7.4, z: -1.2, w: 9.4, d: 8.2, frontDir: 1, type: 'bar', palette,
      name: 'Oase-Schenke', signText: 'Schenke', signSub: 'Oase · Kühle Getränke',
      wallH: 6.5, roofH: 3.7, signWidth: 4.2, chimney: true
    });
    customizeService(oaseBar, {
      title: 'Oase-Schenke', kicker: 'Taverne & Bar',
      subtitle: 'Fatima zapft kühlen Dattelwein, Rum und Grog – die einzige Wasserstelle der Wüste mit Umdrehung.',
      prompt: '🍻 In der Oase bestellen',
      keeper: { name: 'Fatima', role: 'Wirtin', tunic: 0x9c4a3a, bandana: 0xe2b955 }
    });

    addVillageWell(island, -3.7, 8.3);
    addRoofedBench(island, 4.1, 8.3, 0xc38a45);
    addLampPostSafe(island, -5.5, 6.5);
    addTree(island, -15.5, 5.6, 0.92, true);
    addTree(island, 14.9, -7.0, 0.96, true);
    addTree(island, -13.8, -7.2, 0.86, true);
    addTree(island, 5.9, 12.1, 0.82, true);

    addRuinArch(island, 16.8, 7.25);
    addChest(island, 17.0, 9.25, 'Wüstenschatz');
    addOasis(island, 16.3, 13.2, 2.5);

    villager(island, 2.8, 8.0, {
      label: 'Yara · Dorfälteste', role: 'Dorfälteste', rotY: 2.6, tunic: 0xb25b3f, bandana: 0xe0c37a,
      wander: { radius: 2.8, speed: 0.55, phase: 1.2 }
    });
    villager(island, -2.2, 10.2, {
      label: 'Samir · Wasserverkäufer', role: 'Wasserverkäufer', rotY: -2.2, tunic: 0x3f6e78, bandana: 0xd5b36a,
      wander: { radius: 2.4, speed: 0.65, phase: 3.4 }
    });
    addRock(island, 13.6, -9.8, 1.25);
  }

  // NEBELDSCHUNGEL: Dorf im Wald mit Lagerfeuer und alter Tempelruine.
  {
    const island = islands[2];
    const palette = ISLAND_PALETTES.nebeldschungel;
    addDirtPath(island, [[-13, 4.8], [-6, 4.8], [0, 4.8], [6, 4.8], [13, 4.8]], 2.8, 0xb09a70);
    addDirtPath(island, [[0, 4.8], [0, 10], [2, 16], [4, 22], [5, 28], [6, 34]], 2.5, 0xb09a70);
    addDirtPath(island, [[13, 4.8], [17.5, 6.8], [22, 9.3], [24.2, 11.0], [26.2, 12.8]], 2.2, 0xb09a70);

    addBuilding(island, {
      x: -7.9, z: -1.2, w: 9.2, d: 8.2, frontDir: 1, type: 'home', palette,
      name: 'Dschungelhütte', signText: 'Dschungelhütte', signSub: 'Nebeldschungel',
      wallH: 6.4, roofH: 3.7, signWidth: 4.3,
      homeOptions: { blanket: 0x3e7a47, rug: 0x8b4a2b, extraCrate: true }
    });
    const krautShop = addBuilding(island, {
      x: 7.9, z: -1.2, w: 9.4, d: 8.2, frontDir: 1, type: 'shop', palette,
      name: 'Kräuterkontor', signText: 'Kontor', signSub: 'Kräuter & Proviant',
      wallH: 6.45, roofH: 3.7, signWidth: 4.3, chimney: true
    });
    customizeService(krautShop, {
      title: 'Kräuterkontor', kicker: 'Kontor & Laden',
      subtitle: 'Imani handelt mit Proviant, Eisenerz, Schatzkarten und einer geheimnisvollen Teufelsfrucht aus dem Dschungel.',
      prompt: '🛒 Kräuterkontor öffnen',
      keeper: { name: 'Imani', role: 'Krämerin', tunic: 0x3a7555, bandana: 0xc48a3a }
    });

    addCampfire(island, -3.8, 7.7);
    addLampPostSafe(island, 4.2, 6.6);
    addTree(island, -16.2, 6.4, 1.02, true);
    addTree(island, 16.0, -8.2, 1.08, false);
    addTree(island, -15.8, -8.4, 1.04, false);
    addTree(island, 8.4, 12.7, 0.86, true);
    addRock(island, 15.6, 11.2, 1.35);

    addRuinArch(island, 26.0, 10.9);
    addChest(island, 26.2, 12.85, 'Dschungelschatz');

    villager(island, 2.7, 8.5, {
      label: 'Koa · Sammlerin', role: 'Sammlerin', rotY: 2.5, tunic: 0x3b7a52, bandana: 0xcf9e3e,
      wander: { radius: 2.6, speed: 0.6, phase: 0.4 }
    });
    villager(island, -1.9, 11.0, {
      label: 'Bram · Bootsmann', role: 'Bootsmann', rotY: -2.1, tunic: 0x6b4a3a, bandana: 0x3c596a,
      wander: { radius: 2.3, speed: 0.55, phase: 2.7 }
    });
  }

  // KRISTALLRIFF: Felsendorf zwischen leuchtenden Kristallen.
  {
    const island = islands[3];
    const palette = ISLAND_PALETTES.kristallriff;
    addDirtPath(island, [[-11, 4.5], [-5, 4.5], [0, 4.5], [5, 4.5], [11.6, 4.5]], 2.5, 0xb7ad99);
    addDirtPath(island, [[0, 4.5], [0, 9], [0.5, 13], [1.5, 18]], 2.1, 0xb7ad99);
    addDirtPath(island, [[11.6, 4.5], [12.6, 5.8], [13.3, 6.7], [14.2, 8.4]], 1.8, 0xb7ad99);

    addBuilding(island, {
      x: -6.8, z: -1.1, w: 8.8, d: 8.0, frontDir: 1, type: 'home', palette,
      name: 'Felsenheim', signText: 'Felsenheim', signSub: 'Kristallriff',
      wallH: 6.35, roofH: 3.6, signWidth: 4.2,
      homeOptions: { blanket: 0x2f5d77, rug: 0x5b648f }
    });
    const riffSmith = addBuilding(island, {
      x: 6.9, z: -1.1, w: 9.2, d: 8.2, frontDir: 1, type: 'smith', palette,
      name: 'Kristallschmiede', signText: 'Schmiede', signSub: 'Kristallriff',
      wallH: 6.4, roofH: 3.65, signWidth: 4.2, chimney: true
    });
    customizeService(riffSmith, {
      title: 'Kristallschmiede', kicker: 'Schmiede & Rüstungsschmied',
      subtitle: 'Björn schmiedet aus Eisenerz und Dublonen echte Piratenrüstungen und eine schärfere Klinge.',
      prompt: '🔨 Kristallschmiede öffnen',
      keeper: { name: 'Björn', role: 'Schmied', tunic: 0x4a4f5a, bandana: 0x7a3226 }
    });

    addLampPostSafe(island, -3.8, 6.6);
    addCrystalCluster(island, -12.4, 9.6, 1.05);
    addCrystalCluster(island, 10.2, -8.4, 0.95);
    addCrystalCluster(island, -10.8, -9.0, 0.85);
    addTree(island, 14.4, 2.6, 0.84, false);
    addRock(island, -14.0, 2.0, 1.15);
    addRock(island, 13.2, -4.0, 1.0);

    addRuinArch(island, 14.2, 6.9);
    addChest(island, 14.2, 8.75, 'Riffschatz');

    villager(island, 2.5, 7.6, {
      label: 'Edda · Kristallsucherin', role: 'Kristallsucherin', rotY: 2.5, tunic: 0x4d5a72, bandana: 0x63c7bf,
      wander: { radius: 2.5, speed: 0.55, phase: 1.8 }
    });
    villager(island, -1.8, 9.7, {
      label: 'Oskar · Schmuggler', role: 'Schmuggler', rotY: -2.2, tunic: 0x5c3d35, bandana: 0xb08d43,
      wander: { radius: 2.2, speed: 0.65, phase: 4.1 }
    });
  }

  // Weitere Bewohner der ersten drei Inseln für lebendigere Dörfer.
  villager(islands[1], 4.4, 10.6, {
    label: 'Nadir · Karawanenführer', role: 'Karawanenführer', rotY: 1.4, tunic: 0xb8863f, bandana: 0x7b3a2d,
    wander: { radius: 3.0, speed: 0.7, phase: 0.6 }
  });
  villager(islands[1], -4.2, 9.2, {
    label: 'Leila · Tänzerin', role: 'Tänzerin', rotY: -1.2, tunic: 0xb04a64, bandana: 0xe9c45a,
    wander: { radius: 2.4, speed: 0.6, phase: 2.1 }
  });
  villager(islands[2], 4.6, 11.4, {
    label: 'Sefu · Tempelwächter', role: 'Tempelwächter', rotY: 1.6, tunic: 0x2f5c45, bandana: 0xd8b45a,
    wander: { radius: 3.0, speed: 0.6, phase: 1.9 }
  });
  villager(islands[2], -4.4, 10.2, {
    label: 'Nia · Heilerin', role: 'Heilerin', rotY: -1.6, tunic: 0x3e7b79, bandana: 0xe9ddc0,
    wander: { radius: 2.4, speed: 0.55, phase: 3.7 }
  });
  villager(islands[3], 4.3, 10.4, {
    label: 'Liv · Steinschleiferin', role: 'Steinschleiferin', rotY: 1.3, tunic: 0x4f5f78, bandana: 0x7ad4cf,
    wander: { radius: 2.6, speed: 0.6, phase: 0.8 }
  });
  villager(islands[3], -4.1, 9.4, {
    label: 'Gunnar · Bergführer', role: 'Bergführer', rotY: -1.4, tunic: 0x5c5142, bandana: 0xb7893e,
    wander: { radius: 2.8, speed: 0.65, phase: 2.4 }
  });

  // FROSTKRONE: verschneites Dorf mit Pelzkontor und Eisruine.
  {
    const island = islands[4];
    const palette = ISLAND_PALETTES.frostkrone;
    addDirtPath(island, [[-12, 4.6], [-6, 4.6], [0, 4.6], [6, 4.6], [12, 4.6]], 2.8, 0xbfd6e0);
    addDirtPath(island, [[0, 4.6], [0, 11], [1.4, 18], [2.4, 26], [3, 34]], 2.4, 0xbfd6e0);
    addDirtPath(island, [[12, 4.6], [14.3, 6.1], [15.4, 7.2], [16.2, 8.6]], 1.9, 0xbfd6e0);

    addBuilding(island, {
      x: -7.4, z: -1.2, w: 9.2, d: 8.2, frontDir: 1, type: 'home', palette,
      name: 'Schneehütte', signText: 'Schneehütte', signSub: 'Frostkrone',
      wallH: 6.35, roofH: 3.65, signWidth: 4.2,
      homeOptions: { blanket: 0x2f6178, rug: 0x6c8b9b, extraCrate: true }
    });
    const frostShop = addBuilding(island, {
      x: 7.7, z: -1.2, w: 9.6, d: 8.2, frontDir: 1, type: 'shop', palette,
      name: 'Frostkontor', signText: 'Frostkontor', signSub: 'Pelze & Proviant',
      wallH: 6.45, roofH: 3.7, signWidth: 4.3, chimney: true
    });
    customizeService(frostShop, {
      title: 'Frostkontor', kicker: 'Kontor & Laden',
      subtitle: 'Nuka tauscht warme Pelze, Proviant, Bauholz und Eisenerz gegen Dublonen – hier überlebt man die Kälte.',
      prompt: '🛒 Frostkontor öffnen',
      keeper: { name: 'Nuka', role: 'Pelzhändlerin', tunic: 0x3a5f78, bandana: 0xe7e2d4 }
    });

    addCampfire(island, -3.8, 8.0);
    addLampPostSafe(island, 4.2, 6.7);
    addRoofedBench(island, 4.0, 11.6, 0x4f7a8f);
    addTree(island, -15.8, 5.8, 1.02, false, 'frost');
    addTree(island, 15.4, -7.6, 0.92, false, 'frost');
    addTree(island, -14.6, -8.2, 0.98, false, 'frost');
    addRock(island, 13.2, -5.4, 1.3);
    addRuinArch(island, 16.2, 7.6);
    addChest(island, 16.4, 9.5, 'Eisschatz');

    villager(island, 2.8, 8.3, {
      label: 'Aput · Jäger', role: 'Jäger', rotY: 2.4, tunic: 0x7b8d99, bandana: 0x3f5c70,
      wander: { radius: 2.8, speed: 0.65, phase: 0.9 }
    });
    villager(island, -2.3, 10.4, {
      label: 'Sila · Fellhändlerin', role: 'Fellhändlerin', rotY: -2.0, tunic: 0xb48a56, bandana: 0xe4dcc8,
      wander: { radius: 2.4, speed: 0.6, phase: 2.5 }
    });
    villager(island, 5.4, 10.8, {
      label: 'Nanu · Schlittenführer', role: 'Schlittenführer', rotY: 1.2, tunic: 0x465f7b, bandana: 0xcf6a4a,
      wander: { radius: 3.0, speed: 0.75, phase: 4.2 }
    });
    villager(island, -5.2, 9.0, {
      label: 'Kimi · Eisangler', role: 'Eisangler', rotY: -1.3, tunic: 0x59787a, bandana: 0xead9a8,
      wander: { radius: 2.6, speed: 0.55, phase: 5.3 }
    });
  }

  // FEUERBERG: Basaltdorf am Vulkan mit Glutschmiede.
  {
    const island = islands[5];
    const palette = ISLAND_PALETTES.feuerberg;
    addDirtPath(island, [[-12, 4.6], [-6, 4.6], [0, 4.6], [6, 4.6], [12, 4.6]], 2.8, 0x8a6a58);
    addDirtPath(island, [[0, 4.6], [0, 11], [-1.4, 18], [-2.2, 26], [-2.6, 34]], 2.4, 0x8a6a58);
    addDirtPath(island, [[-12, 4.6], [-14.4, 6.1], [-15.4, 7.2], [-15.8, 8.6]], 1.9, 0x8a6a58);

    addBuilding(island, {
      x: -7.4, z: -1.2, w: 9.2, d: 8.2, frontDir: 1, type: 'home', palette,
      name: 'Basalthütte', signText: 'Basalthütte', signSub: 'Feuerberg',
      wallH: 6.35, roofH: 3.65, signWidth: 4.2,
      homeOptions: { blanket: 0x8f3a2c, rug: 0x5e3a2f, extraCrate: true }
    });
    const fireSmith = addBuilding(island, {
      x: 7.7, z: -1.2, w: 9.8, d: 8.4, frontDir: 1, type: 'smith', palette,
      name: 'Glutschmiede', signText: 'Glutschmiede', signSub: 'Vulkanstahl',
      wallH: 6.55, roofH: 3.8, signWidth: 4.4, chimney: true
    });
    customizeService(fireSmith, {
      title: 'Glutschmiede', kicker: 'Schmiede & Rüstungsschmied',
      subtitle: 'Borok schmiedet mit Lavaglut und Eisenerz Rüstungen, die selbst der Sturm nicht verbiegt.',
      prompt: '🔨 Glutschmiede öffnen',
      keeper: { name: 'Borok', role: 'Vulkanschmied', tunic: 0x4a3b38, bandana: 0xd0542f }
    });

    addCampfire(island, 3.9, 8.2);
    addLampPostSafe(island, -4.2, 6.7);
    addTree(island, -15.8, 5.6, 1.0, false, 'dead');
    addTree(island, 15.2, -8.0, 0.94, false, 'dead');
    addTree(island, -14.8, -7.8, 0.92, false, 'dead');
    addRock(island, 13.4, -5.2, 1.35);
    addRock(island, -12.8, -4.6, 1.1);
    addRuinArch(island, -15.8, 7.5);
    addChest(island, -15.8, 9.4, 'Vulkanschatz');

    villager(island, 2.7, 8.6, {
      label: 'Raku · Aschehändlerin', role: 'Aschehändlerin', rotY: 2.3, tunic: 0x7a4a3a, bandana: 0xd9883e,
      wander: { radius: 2.6, speed: 0.6, phase: 0.5 }
    });
    villager(island, -2.2, 10.6, {
      label: 'Vek · Grubenarbeiter', role: 'Grubenarbeiter', rotY: -2.1, tunic: 0x453f3d, bandana: 0xb84a2e,
      wander: { radius: 2.8, speed: 0.65, phase: 2.3 }
    });
    villager(island, 5.3, 11.0, {
      label: 'Taru · Feuerwächterin', role: 'Feuerwächterin', rotY: 1.3, tunic: 0x8a3f2f, bandana: 0xefb95a,
      wander: { radius: 3.1, speed: 0.7, phase: 4.0 }
    });
    villager(island, -5.0, 9.2, {
      label: 'Mol · Schmiedelehrling', role: 'Schmiedelehrling', rotY: -1.2, tunic: 0x5b4a40, bandana: 0xc9a25a,
      wander: { radius: 2.4, speed: 0.75, phase: 5.5 }
    });
  }

  // STURMINSEL: Hochlanddorf mit Kartographenkontor.
  {
    const island = islands[6];
    const palette = ISLAND_PALETTES.sturminsel;
    addDirtPath(island, [[-12, 4.6], [-6, 4.6], [0, 4.6], [6, 4.6], [12, 4.6]], 2.8, 0xa3a58c);
    addDirtPath(island, [[0, 4.6], [0, 11], [1.4, 18], [2.4, 26], [3.2, 34]], 2.4, 0xa3a58c);
    addDirtPath(island, [[12, 4.6], [14.4, 6.1], [15.4, 7.2], [16.0, 8.6]], 1.9, 0xa3a58c);

    addBuilding(island, {
      x: -7.4, z: -1.2, w: 9.2, d: 8.2, frontDir: 1, type: 'home', palette,
      name: 'Sturmhütte', signText: 'Sturmhütte', signSub: 'Sturminsel',
      wallH: 6.35, roofH: 3.65, signWidth: 4.2,
      homeOptions: { blanket: 0x3d6f58, rug: 0x5e6d52, extraCrate: true }
    });
    const stormShop = addBuilding(island, {
      x: 7.7, z: -1.2, w: 9.6, d: 8.2, frontDir: 1, type: 'shop', palette,
      name: 'Sturmkontor', signText: 'Sturmkontor', signSub: 'Karten & Kompass',
      wallH: 6.45, roofH: 3.7, signWidth: 4.3, chimney: true
    });
    customizeService(stormShop, {
      title: 'Sturmkontor', kicker: 'Kontor & Seekarten',
      subtitle: 'Marella handelt mit Seekarten, Proviant, Bauholz und Glücksbringern für die gefährlichsten Gewässer der Welt.',
      prompt: '🛒 Sturmkontor öffnen',
      keeper: { name: 'Marella', role: 'Kartographin', tunic: 0x3d5a5c, bandana: 0xe2c15c }
    });

    addCampfire(island, -3.9, 8.1);
    addLampPostSafe(island, 4.2, 6.7);
    addRoofedBench(island, 4.0, 11.4, 0x5c7a63);
    addTree(island, -15.8, 5.8, 1.04, false, 'pine');
    addTree(island, 15.2, -8.0, 0.96, false, 'broadleaf');
    addTree(island, -14.8, -8.0, 1.0, false, 'pine');
    addRock(island, 13.4, -5.2, 1.25);
    addRuinArch(island, 15.8, 7.5);
    addChest(island, 15.8, 9.4, 'Sturmschatz');

    villager(island, 2.8, 8.4, {
      label: 'Orin · Wettermacher', role: 'Wettermacher', rotY: 2.4, tunic: 0x446070, bandana: 0xa9c6c2,
      wander: { radius: 2.8, speed: 0.6, phase: 0.7 }
    });
    villager(island, -2.2, 10.5, {
      label: 'Tessa · Segelmacherin', role: 'Segelmacherin', rotY: -2.1, tunic: 0x6b5474, bandana: 0xe6c567,
      wander: { radius: 2.5, speed: 0.65, phase: 2.6 }
    });
    villager(island, 5.2, 10.9, {
      label: 'Birk · Hochlandjäger', role: 'Hochlandjäger', rotY: 1.2, tunic: 0x4f5a3e, bandana: 0x8f6a3c,
      wander: { radius: 3.2, speed: 0.75, phase: 4.4 }
    });
    villager(island, -5.1, 9.1, {
      label: 'Hella · Chronistin', role: 'Chronistin', rotY: -1.3, tunic: 0x5e4d42, bandana: 0xd8cfa8,
      wander: { radius: 2.3, speed: 0.55, phase: 5.6 }
    });
  }
}

function addRoofedBench(island, lx, lz, color) {
  const baseY = terrainHeightLocal(island, lx, lz);
  const group = island.group;
  addBox(group, PROPS.darkWood, 2.35, 0.22, 1.0, lx, baseY + 0.9, lz);
  for (const side of [-1, 1]) {
    addBox(group, PROPS.darkWood, 0.25, 0.9, 0.95, lx + side * 1.0, baseY + 0.45, lz);
    addBox(group, PROPS.darkWood, 0.16, 2.6, 0.16, lx + side * 1.25, baseY + 1.3, lz - 0.72);
  }
  addBox(group, mat(0xa27a4d, 0.9), 2.9, 0.16, 1.9, lx, baseY + 2.75, lz - 0.15);
  addBox(group, mat(0xb3a07c, 0.95), 1.8, 0.35, 0.6, lx - 0.2, baseY + 1.19, lz);
  addBox(group, mat(color, 0.9), 0.55, 0.35, 0.55, lx + 0.72, baseY + 1.19, lz);
  block(island, lx, lz, 2.9, 1.4, 'bench');
}

function addLampPostSafe(island, lx, lz) {
  const baseY = terrainHeightLocal(island, lx, lz);
  const group = new THREE.Group();
  group.position.set(lx, baseY, lz);
  island.group.add(group);
  const trim = PROPS.trim;
  addCylinder(group, trim, 0.3, 0.4, 0.28, 0, 0.14, 0, 10);
  addCylinder(group, trim, 0.1, 0.16, 4.3, 0, 2.15, 0, 8);
  addBox(group, trim, 0.68, 0.18, 0.68, 0, 4.34, 0);
  addBox(group, uniqueMat({ color: 0xffe4a0, roughness: 0.35, emissive: 0xffb347, emissiveIntensity: 1.7 }), 0.46, 0.62, 0.46, 0, 4.74, 0, false);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.36, 4), trim);
  cap.position.y = 5.24;
  cap.rotation.y = Math.PI / 4;
  group.add(cap);
  block(island, lx, lz, 0.5, 0.5, 'lamp');
}
