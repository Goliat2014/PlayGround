import {
  THREE, mat, uniqueMat, addBox, addCylinder, stations
} from './core.js';
import {
  PROPS, block, pushNpc, addTable, addStool, addRug, addBarrel, addCrate,
  addBottle, addMug, addBed, addCounter
} from './props.js';

function frontFacing(frontDir) {
  return frontDir === 1 ? Math.PI : 0;
}

function addBackShelf(interior, island, { x, z, fy, frontDir, width = 7.6, palette, goods = 'mixed' }) {
  const depth = 0.44;
  addBox(interior, mat(0x4f3221, 0.9), width, 3.35, depth, x, fy + 1.68, z);
  for (let r = 0; r < 4; r++) {
    const shelfY = fy + 0.72 + r * 0.72;
    addBox(interior, mat(0x7a5031, 0.9), width + 0.14, 0.12, 0.62, x, shelfY, z + frontDir * 0.08);
  }
  const colors = [0x3e7f6b, 0x8b3f2b, 0x9b8436, 0x3d5f85, 0x7f3c66];
  const count = Math.max(5, Math.floor(width / 0.72));
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < count; i++) {
      const px = x - width / 2 + 0.46 + i * ((width - 0.92) / (count - 1));
      const baseY = fy + 0.79 + r * 0.72;
      if ((i + r) % 4 === 0) {
        addBox(interior, mat(goods === 'smith' ? 0x6e777c : 0x9a7643, 0.85), 0.42, 0.42, 0.32, px, baseY + 0.21, z + frontDir * 0.18);
      } else {
        addBottle(interior, px, baseY, z + frontDir * 0.2, colors[(i + r) % colors.length], 0.9);
      }
    }
  }
}

export function furnishHome(b, palette, opts = {}) {
  const { island, interior, x, z, fy, w, d, frontDir } = b;
  const backZ = z - frontDir * (d / 2);
  addRug(interior, x, z + frontDir * (d * 0.07), fy, 2.25, Math.min(3.2, d - 4.2), opts.rug ?? 0x8f3b32);

  const bedX = x - w / 2 + 1.55;
  const bedZ = backZ + frontDir * 2.62;
  addBed(interior, island, bedX, bedZ, fy, opts.blanket ?? 0x2f6577);

  const tableW = Math.min(2.3, Math.max(1.85, w * 0.24));
  const tx = x + w / 2 - 1.78;
  const tz = z + frontDir * (d / 2 - 2.15);
  addTable(interior, island, { x: tx, z: tz, fy, w: tableW, d: 1.42, color: palette.table, tag: 'home-table' });
  addStool(interior, tx, tz + frontDir * 1.22, fy);
  addMug(interior, tx - 0.45, fy + 1.11, tz);
  addMug(interior, tx + 0.52, fy + 1.11, tz - 0.2);

  const shelfX = x + w / 2 - 1.75;
  const shelfZ = backZ + frontDir * 0.72;
  addBox(interior, mat(0x5f402a, 0.9), 2.5, 2.45, 0.55, shelfX, fy + 1.23, shelfZ);
  addBox(interior, mat(0x7c5838, 0.9), 2.7, 0.13, 0.68, shelfX, fy + 1.02, shelfZ + frontDir * 0.05);
  addBox(interior, mat(0x7c5838, 0.9), 2.7, 0.13, 0.68, shelfX, fy + 1.86, shelfZ + frontDir * 0.05);
  addCrate(interior, island, shelfX - 0.65, shelfZ + frontDir * 0.08, fy + 1.09, 0.42, 0, false);
  addCrate(interior, island, shelfX + 0.55, shelfZ + frontDir * 0.08, fy + 1.93, 0.38, 0, false);
  addBottle(interior, shelfX + 0.1, fy + 1.09, shelfZ + frontDir * 0.28, 0x3e7f6b, 0.8);
  addBottle(interior, shelfX - 0.1, fy + 1.93, shelfZ + frontDir * 0.28, 0x8b3f2b, 0.8);
  block(island, shelfX, shelfZ, 2.65, 0.7, 'shelf');

  addBarrel(interior, island, x - w / 2 + 1.0, z + frontDir * (d / 2 - 1.02), fy, 0.82);
  addCrate(interior, island, x - w / 2 + 0.92, backZ + frontDir * 1.05, fy, 0.72, 0.12, false);
  if (opts.extraCrate) {
    addCrate(interior, island, x + w / 2 - 0.92, backZ + frontDir * 1.05, fy, 0.72, -0.1, false);
  }
}

export function furnishBar(b, palette) {
  const { island, interior, x, z, fy, w, d, frontDir } = b;
  const backZ = z - frontDir * (d / 2);
  const counterZ = backZ + frontDir * 2.3;
  const counterW = Math.min(w - 3.2, 8.2);

  addRug(interior, x, z + frontDir * (d / 2 - 1.65), fy, 2.1, 2.1, 0x7d2e2b);
  addCounter(interior, island, { x, z: counterZ, fy, w: counterW, d: 1.1, color: 0x6b3e27, tag: 'bar-counter' });
  addBackShelf(interior, island, { x, z: backZ + frontDir * 0.74, fy, frontDir, width: counterW - 0.4, palette });

  for (const side of [-1, 1]) {
    const bx = x + side * (counterW / 2 + 0.62);
    addBarrel(interior, island, bx, counterZ - frontDir * 0.72, fy, 0.86, false);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12), PROPS.wood);
    top.position.set(bx, fy + 1.52, counterZ - frontDir * 0.72);
    interior.add(top);
  }
  for (let i = 0; i < 4; i++) addMug(interior, x - 1.8 + i * 1.2, fy + 1.53, counterZ + frontDir * 0.05);

  const tableOffset = Math.min(3.55, Math.max(2.25, w / 2 - 2.3));
  for (const side of [-1, 1]) {
    const tx = x + side * tableOffset;
    const tz = z + frontDir * (d * 0.19);
    addTable(interior, island, { x: tx, z: tz, fy, w: 2.3, d: 1.65, color: palette.table, tag: 'bar-table' });
    addStool(interior, tx - 0.58, tz + frontDir * 1.38, fy);
    addStool(interior, tx + 0.58, tz + frontDir * 1.38, fy);
    addStool(interior, tx, tz - frontDir * 1.36, fy);
    addMug(interior, tx - 0.48, fy + 1.11, tz - 0.18);
    addMug(interior, tx + 0.42, fy + 1.11, tz + 0.22);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.3, 8), mat(0xf0e0ba, 0.8));
    candle.position.set(tx, fy + 1.3, tz + 0.02);
    interior.add(candle);
  }

  b.stationInfo = {
    kind: 'bar', id: 'taverne', icon: '🍻', kicker: 'Taverne & Bar',
    title: 'Taverne Zum Roten Anker',
    subtitle: 'Mira schenkt Rum, Grog und ein Festmahl aus. Prost – hier vergisst man die Marine für einen Abend.',
    prompt: '🍻 Am Tresen bestellen',
    note: 'Rum macht mutig – und ein bisschen wackelig.',
    localX: x, localZ: counterZ + frontDir * 1.5, radius: 3.25
  };
  b.keeperInfo = {
    name: 'Mira', role: 'Wirtin', lx: x, lz: counterZ - frontDir * 1.0, rotY: frontFacing(frontDir),
    tunic: 0x8f3b45, bandana: 0xd6a544, apron: 0xe8d7b6, scale: 0.75
  };
}

export function furnishShop(b, palette) {
  const { island, interior, x, z, fy, w, d, frontDir } = b;
  const backZ = z - frontDir * (d / 2);
  const counterZ = backZ + frontDir * 2.3;
  const counterW = Math.min(w - 3.6, 8.0);

  addRug(interior, x, z + frontDir * (d / 2 - 1.7), fy, 2.1, 2.0, 0x2f6274);
  addCounter(interior, island, { x, z: counterZ, fy, w: counterW, d: 1.1, color: 0x6d4b2f, tag: 'shop-counter' });
  addBackShelf(interior, island, { x, z: backZ + frontDir * 0.74, fy, frontDir, width: counterW + 0.2, palette });

  addBox(interior, mat(0xd8c49a, 0.9), 1.5, 0.08, 0.85, x - 2.2, fy + 1.56, counterZ);
  addBox(interior, mat(0xb0463a, 0.9), 0.9, 0.14, 0.6, x - 2.45, fy + 1.66, counterZ);
  addBox(interior, mat(0x3d6f82, 0.9), 0.7, 0.13, 0.55, x - 1.85, fy + 1.66, counterZ - frontDir * 0.06);
  const scale = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.09, 12), PROPS.gold);
  scale.position.set(x + 2.35, fy + 1.58, counterZ);
  interior.add(scale);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), PROPS.gold);
  post.position.set(x + 2.35, fy + 1.95, counterZ);
  interior.add(post);

  const tx = x - w / 2 + 1.85;
  const tz = z + frontDir * (d / 2 - 2.15);
  addTable(interior, island, { x: tx, z: tz, fy, w: 2.05, d: 1.55, color: palette.table, tag: 'shop-display' });
  addBox(interior, mat(0xb04538, 0.9), 0.75, 0.16, 0.85, tx - 0.45, fy + 1.2, tz);
  addBox(interior, mat(0x367287, 0.9), 0.72, 0.16, 0.85, tx + 0.42, fy + 1.2, tz);
  addBottle(interior, tx - 0.42, fy + 1.28, tz, 0x8a3c2a, 0.6);
  addBottle(interior, tx + 0.42, fy + 1.28, tz, 0x3e7f6b, 0.6);

  addCrate(interior, island, x + w / 2 - 1.15, z + frontDir * (d / 2 - 2.9), fy, 0.82, 0.08);
  addCrate(interior, island, x + w / 2 - 1.05, z + frontDir * (d / 2 - 1.85), fy, 0.65, -0.06, false);
  addBarrel(interior, island, x + w / 2 - 1.0, backZ + frontDir * 1.08, fy, 0.82);
  for (let i = 0; i < 4; i++) {
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), mat([0xd8a335, 0xb84a3b, 0x6c963f, 0xd8a335][i], 0.8));
    fruit.position.set(tx - 0.6 + i * 0.4, fy + 1.32, tz - 0.05);
    interior.add(fruit);
  }

  b.stationInfo = {
    kind: 'shop', id: 'kontor', icon: '🛒', kicker: 'Kontor & Laden',
    title: 'Kontor der Sieben Meere',
    subtitle: 'Tobias handelt mit Proviant, Eisenerz, Schatzkarten und einer geheimnisvollen Teufelsfrucht.',
    prompt: '🛒 Kontor öffnen',
    note: 'Frischer Proviant heilt sofort – ihr könnt ihn nicht horten.',
    localX: x, localZ: counterZ + frontDir * 1.5, radius: 3.25
  };
  b.keeperInfo = {
    name: 'Tobias', role: 'Krämer', lx: x, lz: counterZ - frontDir * 1.0, rotY: frontFacing(frontDir),
    tunic: 0x356b5a, bandana: 0x7b3d2e, apron: null, scale: 0.75
  };
}

export function furnishSmith(b, palette) {
  const { island, interior, x, z, fy, w, d, frontDir } = b;
  const backZ = z - frontDir * (d / 2);
  const forgeX = x - w / 2 + 2.25;
  const forgeZ = backZ + frontDir * 1.85;
  const anvilX = x + 1.55;
  const anvilZ = backZ + frontDir * 2.55;

  addBox(interior, mat(0x56534f, 1), 3.25, 1.9, 2.45, forgeX, fy + 0.95, forgeZ);
  addBox(interior, mat(0x6f6961, 1), 3.55, 0.28, 2.7, forgeX, fy + 1.9, forgeZ);
  addBox(interior, PROPS.fire, 1.75, 1.0, 0.2, forgeX, fy + 1.25, forgeZ + frontDir * 1.22);
  addBox(interior, mat(0x2e2925, 1), 2.0, 0.25, 0.32, forgeX, fy + 1.82, forgeZ + frontDir * 1.24);
  for (let i = 0; i < 5; i++) {
    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), PROPS.fire);
    ember.position.set(forgeX - 0.7 + i * 0.35, fy + 2.08, forgeZ + frontDir * (0.35 + (i % 2) * 0.3));
    interior.add(ember);
  }
  addBox(interior, mat(0x4a4744, 1), 2.65, 1.25, 1.8, forgeX, fy + 2.65, forgeZ - frontDir * 0.1);
  block(island, forgeX, forgeZ, 3.4, 2.65, 'forge');

  addBox(interior, mat(0x5a5854, 1), 0.92, 0.72, 0.82, anvilX, fy + 0.36, anvilZ);
  addBox(interior, mat(0x3d4246, 0.55, 0.5), 0.48, 0.58, 0.44, anvilX, fy + 1.0, anvilZ);
  addBox(interior, mat(0x4a5055, 0.5, 0.55), 1.85, 0.34, 0.76, anvilX, fy + 1.44, anvilZ);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.92, 7), mat(0x4a5055, 0.5, 0.55));
  horn.rotation.z = -Math.PI / 2;
  horn.position.set(anvilX + 1.25, fy + 1.44, anvilZ);
  horn.castShadow = true;
  interior.add(horn);
  block(island, anvilX + 0.25, anvilZ, 2.6, 0.95, 'anvil');

  addBarrel(interior, island, x + w / 2 - 1.12, backZ + frontDir * 1.25, fy, 0.86);
  const quench = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.06, 14), PROPS.water);
  quench.position.set(x + w / 2 - 1.12, fy + 1.47, backZ + frontDir * 1.25);
  interior.add(quench);

  const rackX = x + w / 2 - 0.55;
  const rackZ = z + frontDir * (d / 2 - 2.9);
  addBox(interior, mat(0x4f3424, 0.9), 0.32, 3.0, 2.9, rackX, fy + 1.55, rackZ);
  for (let i = 0; i < 3; i++) {
    const sz = rackZ - 0.9 + i * 0.9;
    addBox(interior, mat(0xb9c7c9, 0.3, 0.5), 0.12, 1.95, 0.2, rackX - 0.24, fy + 1.75, sz);
    addBox(interior, PROPS.trim, 0.18, 0.16, 0.62, rackX - 0.24, fy + 1.05, sz);
  }
  block(island, rackX, rackZ, 0.75, 3.05, 'weapon-rack');

  const standX = x - w / 2 + 1.25;
  const standZ = z + frontDir * (d / 2 - 1.25);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.18, 14), PROPS.darkWood);
  base.position.set(standX, fy + 0.09, standZ);
  interior.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.55, 8), PROPS.darkWood);
  pole.position.set(standX, fy + 0.9, standZ);
  interior.add(pole);
  const cuirass = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.62, 4, 10), mat(0x9aa5aa, 0.42, 0.55));
  cuirass.position.set(standX, fy + 2.18, standZ);
  cuirass.scale.z = 0.72;
  interior.add(cuirass);
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), mat(0x9aa5aa, 0.42, 0.55));
    pauldron.position.set(standX + side * 0.68, fy + 2.55, standZ);
    pauldron.scale.y = 0.72;
    interior.add(pauldron);
  }
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat(0xb08a3e, 0.45, 0.45));
  helmet.position.set(standX, fy + 3.12, standZ);
  interior.add(helmet);
  block(island, standX, standZ, 1.05, 1.0, 'armor-stand');

  b.stationInfo = {
    kind: 'smith', id: 'schmiede', icon: '🔨', kicker: 'Schmiede & Rüstungsschmied',
    title: 'Schmiede Feuerfaust',
    subtitle: 'Hilda schmiedet aus Eisenerz und Dublonen echte Piratenrüstungen und eine schärfere Klinge.',
    prompt: '🔨 Schmiede öffnen',
    note: 'Eisenerz findest du bei Gegnern, in Kisten oder im Kontor.',
    localX: anvilX - 0.05, localZ: anvilZ + frontDir * 1.55, radius: 3.15
  };
  b.keeperInfo = {
    name: 'Hilda', role: 'Schmiedin', lx: anvilX + 0.42, lz: anvilZ - frontDir * 1.02, rotY: frontFacing(frontDir),
    tunic: 0x4b4e55, bandana: 0x7a2f22, apron: 0x5a3d28, scale: 0.77
  };
}

export function furnishShipyard(b, palette) {
  const { island, interior, x, z, fy, w, d, frontDir } = b;
  const backZ = z - frontDir * (d / 2);
  const counterZ = backZ + frontDir * 2.35;
  const counterW = Math.min(w - 4.2, 6.6);

  addRug(interior, x, z + frontDir * (d / 2 - 1.75), fy, 2.4, 2.2, 0x2c5a72);
  addCounter(interior, island, { x, z: counterZ, fy, w: counterW, d: 1.15, color: 0x63452d, tag: 'shipyard-counter' });
  addBackShelf(interior, island, { x, z: backZ + frontDir * 0.74, fy, frontDir, width: counterW - 0.6, palette, goods: 'smith' });

  // Baupläne und ein kleines Schiffsmodell auf der Werkbank.
  const planX = x - w / 2 + 2.45;
  const planZ = z + frontDir * (d / 2 - 2.35);
  addTable(interior, island, { x: planX, z: planZ, fy, w: 2.9, d: 1.95, color: palette.table, tag: 'plan-table' });
  addBox(interior, mat(0xcda968, 0.86), 2.5, 0.07, 1.55, planX, fy + 1.1, planZ, false);
  addBox(interior, mat(0xf0e2c0, 0.9), 2.15, 0.035, 1.25, planX - 0.1, fy + 1.15, planZ, false);
  addBox(interior, mat(0x6a4529, 0.9), 0.2, 0.16, 0.86, planX + 0.82, fy + 1.3, planZ + 0.05);
  addCylinder(interior, PROPS.darkWood, 0.022, 0.032, 0.85, planX + 0.82, fy + 1.78, planZ + 0.05, 6);
  addBox(interior, mat(0xf4ead2, 0.9), 0.035, 0.52, 0.48, planX + 0.82, fy + 1.72, planZ + 0.05, false);
  // Zirkel und Lineal
  addBox(interior, PROPS.gold, 0.06, 0.03, 0.7, planX - 0.65, fy + 1.19, planZ - 0.32, false);
  addBox(interior, PROPS.iron, 0.06, 0.03, 0.52, planX - 0.5, fy + 1.19, planZ - 0.28, false).rotation.y = 0.35;

  // Rollen aus Segeltuch und Fässer.
  for (let i = 0; i < 3; i++) {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.5, 10), mat(0xeadfc4, 0.95));
    roll.rotation.z = Math.PI / 2;
    roll.position.set(x + w / 2 - 1.5 + i * 0.07, fy + 0.3 + i * 0.44, z + frontDir * (d / 2 - 1.45));
    roll.castShadow = true;
    interior.add(roll);
  }
  block(island, x + w / 2 - 1.5, z + frontDir * (d / 2 - 1.45), 2.7, 1.0, 'sail-rolls');
  addBarrel(interior, island, x + w / 2 - 1.1, backZ + frontDir * 1.25, fy, 0.86);
  addCrate(interior, island, x - w / 2 + 1.0, backZ + frontDir * 1.2, fy, 0.8, 0.1, false);

  b.stationInfo = {
    kind: 'shipyard', id: 'werft', icon: '⛵', kicker: 'Werft & Schiffsbau',
    title: 'Werft der Freien Meere',
    subtitle: 'Meister Bjarne baut aus Dublonen, Eisen und Bauholz die MS Freiheit – dein Schiff für die 60-km-Open-World.',
    prompt: '⛵ Werft & Schiffsbau öffnen',
    note: 'Bauholz findest du im Kontor. Danach liegt die MS Freiheit am Hafensteg bereit.',
    localX: x, localZ: counterZ + frontDir * 1.5, radius: 3.4
  };
  b.keeperInfo = {
    name: 'Bjarne', role: 'Werftmeister', lx: x, lz: counterZ - frontDir * 1.0, rotY: frontFacing(frontDir),
    tunic: 0x3b5b6d, bandana: 0xc79a3c, apron: 0x6b4a2f, scale: 0.78
  };
}

export function finishBuildingInterior(b, palette) {
  if (b.type === 'home') furnishHome(b, palette, b.homeOptions || {});
  else if (b.type === 'bar') furnishBar(b, palette);
  else if (b.type === 'shop') furnishShop(b, palette);
  else if (b.type === 'smith') furnishSmith(b, palette);
  else if (b.type === 'shipyard') furnishShipyard(b, palette);

  if (b.stationInfo) {
    const info = b.stationInfo;
    const station = {
      kind: info.kind, id: info.id, icon: info.icon, kicker: info.kicker, title: info.title,
      subtitle: info.subtitle, prompt: info.prompt, note: info.note || '',
      island: b.island, x: b.island.x + info.localX, z: b.island.z + info.localZ, y: b.fy,
      radius: info.radius || 3.2, building: b
    };
    stations.push(station);
    b.station = station;
  }
  if (b.keeperInfo) {
    const k = b.keeperInfo;
    pushNpc(b.island, k.lx, k.lz, {
      kind: 'keeper', role: k.role, label: `${k.name} · ${k.role}`,
      rotY: k.rotY, tunic: k.tunic, bandana: k.bandana, apron: k.apron,
      scale: k.scale || 0.76, sword: false, wander: null
    });
  }
}
