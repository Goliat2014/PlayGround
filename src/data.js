// Grand Ocean – world, item, quest and faction data.
// Every number here is used by the simulation; nothing is display-only.

export const BIOMES = {
  tropical: { label: 'Tropen', icon: '🌴', top: '#3f8f4a', mid: '#62a84e', sand: '#ead7a0', rock: '#88796a', snow: '#f2f4f2', tree: 'palm' },
  mist: { label: 'Nebelwald', icon: '🌫️', top: '#416b52', mid: '#557d61', sand: '#c7c3a4', rock: '#5b6768', snow: '#e8eff0', tree: 'pine' },
  desert: { label: 'Wüste', icon: '🏜️', top: '#cf9b5d', mid: '#e2b778', sand: '#f0d399', rock: '#a8734d', snow: '#f4e3bd', tree: 'cactus' },
  jungle: { label: 'Dschungel', icon: '🌿', top: '#2b7040', mid: '#3f8a48', sand: '#d9c88d', rock: '#66705a', snow: '#e7eadb', tree: 'jungle' },
  frozen: { label: 'Eiswüste', icon: '❄️', top: '#dbe9f2', mid: '#c3dce9', sand: '#e9f2f6', rock: '#7b8fa2', snow: '#ffffff', tree: 'snowpine' },
  volcanic: { label: 'Vulkaninsel', icon: '🌋', top: '#514647', mid: '#665552', sand: '#76665b', rock: '#3a343a', snow: '#2b2730', tree: 'dead' },
  swamp: { label: 'Sumpf', icon: '🐊', top: '#3d5231', mid: '#54613a', sand: '#777750', rock: '#4c5148', snow: '#5d6655', tree: 'willow' },
  storm: { label: 'Sturmküste', icon: '⛈️', top: '#4f6859', mid: '#6a806d', sand: '#a5a18c', rock: '#4e5962', snow: '#c9cfd4', tree: 'pine' },
  savanna: { label: 'Savanne', icon: '🦁', top: '#9b994c', mid: '#b9aa5c', sand: '#e5ca8b', rock: '#8b7455', snow: '#d6be86', tree: 'acacia' },
  temperate: { label: 'Mischwald', icon: '🌳', top: '#4d7b4a', mid: '#6b9652', sand: '#d8c99b', rock: '#7b776d', snow: '#eef1ec', tree: 'oak' },
  rocky: { label: 'Steilküste', icon: '🪨', top: '#687d5b', mid: '#83906a', sand: '#cfbe98', rock: '#73736c', snow: '#b8b6a9', tree: 'cypress' },
  crystal: { label: 'Kristallküste', icon: '💎', top: '#8699b7', mid: '#a8b6d1', sand: '#dde7ee', rock: '#67758e', snow: '#f2f7fd', tree: 'crystal' },
  cursed: { label: 'Geisterküste', icon: '👻', top: '#55594f', mid: '#6d7262', sand: '#b9b299', rock: '#4e4d52', snow: '#8e9388', tree: 'dead' },
  titan: { label: 'Titanenland', icon: '🏔️', top: '#4d6e50', mid: '#718b59', sand: '#d4c697', rock: '#6d6964', snow: '#e7e9e6', tree: 'oak' }
};

// The twenty crowns of the archipelago. Coordinates are world metres (x east, z south).
export const ISLANDS = [
  {
    id: 'ankerbucht', name: 'Ankerbucht', epithet: 'Herz der Seefahrer', biome: 'tropical', x: 0, z: 0, r: 92, peak: 17, danger: 1, seed: 11,
    harbor: 'Port Aurora', landmark: 'Leuchtturm von Aurora', landmarkType: 'lighthouse', enemyType: 'crab',
    lore: 'Die sichere Bucht, in der jeder Kapitän einmal angefangen hat. Hinter der Hafenmauer liegt Port Aurora mit Taverne, Schmiede, Kontor und einer Werft, die schon bessere Schiffe als die alte Möwe gebaut hat.',
    history: 'Vor 212 Jahren landete Admiral Aurora hier und hisste die erste Krone der zwanzig Inseln. Der Leuchtturm brennt seitdem ohne eine einzige Nacht Pause.',
    resources: ['Bauholz', 'Stein', 'Kokosnüsse', 'Beeren', 'Treibholz', 'Fisch'],
    fauna: ['Strandkrabben', 'Möwen', 'Hafenkatzen'],
    secret: 'Unter der alten Kanone am Südpier liegt eine vergessene Schatzkiste – der Schlüssel ist eine Schatzkarte.',
    stock: 'general', size: 1.0
  },
  {
    id: 'nebelholm', name: 'Nebelholm', epithet: 'Insel der alten Runen', biome: 'mist', x: -360, z: -260, r: 72, peak: 19, danger: 2, seed: 23,
    harbor: 'Nebelsteg', landmark: 'Runentor der Ersten', landmarkType: 'runestone', enemyType: 'wolf',
    lore: 'Ein stiller Wald aus Kiefern und Moos, in dem der Nebel nie ganz weicht. Zwischen den Wurzeln schlummern Mondkristalle, und ein uraltes Runentor singt im Wind.',
    history: 'Die Ersten Seeleute errichteten das Runentor, bevor sie die Inseln kartierten. Wer die drei Mondkristalle sammelt, hört das Lied im Nebel.',
    resources: ['Mondkristall', 'Bauholz', 'Stein', 'Pilze', 'Fisch'],
    fauna: ['Waldwölfe', 'Nebelkäuze', 'Waldhirsche'],
    secret: 'Hinter dem Runentor verbirgt sich eine Kristallhöhle – sichtbar nur, wenn der Mond im Zenit steht.',
    stock: 'general', size: 0.9, key: 'mondkristall'
  },
  {
    id: 'sonnenklippe', name: 'Sonnenklippe', epithet: 'Glut der Wüste', biome: 'desert', x: 345, z: -250, r: 68, peak: 16, danger: 2, seed: 37,
    harbor: 'Sonnenhafen', landmark: 'Sonnenpyramide', landmarkType: 'pyramid', enemyType: 'scorpion',
    lore: 'Weiße Klippen fallen steil zur Küste ab, dahinter erstreckt sich eine goldene Dünenlandschaft. Die Sonnenpyramide birgt Kammern voller alter Münzen – und Skorpione, die sie bewachen.',
    history: 'Die Wüstenkönigin Nefara ließ die Pyramide als Sonnenuhr errichten. Ihr Schatten zeigt angeblich den Weg zu jedem verborgenen Schatz der Insel.',
    resources: ['Stein', 'Golderz', 'Kakteenfrüchte', 'Datteln', 'Fisch'],
    fauna: ['Wüstenskorpione', 'Wüstenfüchse', 'Geier'],
    secret: 'Die Ostseite der Pyramide öffnet sich bei Sonnenaufgang für jene, die eine Schatzkarte besitzen.',
    stock: 'general', size: 0.92
  },
  {
    id: 'fluesterwald', name: 'Flüsterwald', epithet: 'Grüner Atem', biome: 'jungle', x: -540, z: 190, r: 86, peak: 21, danger: 3, seed: 41,
    harbor: 'Blattgrund', landmark: 'Tempel der grünen Schlange', landmarkType: 'temple', enemyType: 'slime',
    lore: 'Ein dichter Dschungel, in dem die Bäume höher sind als die Masten einer Fregatte. Papageien rufen aus der Krone, und ein versunkener Schlangentempel wacht über uraltes Gold.',
    history: 'Die Priester der grünen Schlange hüteten hier das erste Seil, das je aus Pflanzenfasern gedreht wurde. Ihr Tempel versank, als sie die Flut heraufbeschworen.',
    resources: ['Bauholz', 'Seil', 'Beeren', 'Bananen', 'Heilkräuter', 'Fisch'],
    fauna: ['Moorwabbel', 'Papageien', 'Tukane', 'Jaguare'],
    secret: 'Im Tempelhof wächst eine seltene Teufelsfrucht, geschützt von zwei goldenen Truhen.',
    stock: 'general', size: 1.05
  },
  {
    id: 'frostzahn', name: 'Frostzahn', epithet: 'Atem des Eises', biome: 'frozen', x: -190, z: -720, r: 80, peak: 26, danger: 4, seed: 53,
    harbor: 'Eisklamm', landmark: 'Frostpalast', landmarkType: 'icepalace', enemyType: 'icewolf', boss: 'frostwyrm',
    lore: 'Eine Insel aus blauem Eis und schwarzem Fels. Der Frostpalast thront über der Klamme, und tief in seinem Inneren schläft der Frostwyrm auf einem Hort aus Frostkristallen.',
    history: 'Der Palast wurde aus einem einzigen Gletscher geschlagen. Wer den Wyrm besiegt, wird von den Nordmeeren als Eroberer des Winters anerkannt.',
    resources: ['Frostkristall', 'Stein', 'Eisenerz', 'Lachs', 'Robbenfell'],
    fauna: ['Eiswölfe', 'Pinguine', 'Frostwyrm'],
    secret: 'Hinter dem Palast liegt ein zugefrorener See; seine Mitte schmilzt nur für jene, die den Wyrm bezwungen haben.',
    stock: 'general', size: 1.0, boss: 'frostwyrm'
  },
  {
    id: 'isla-ceniza', name: 'Isla Ceniza', epithet: 'Die brennende Krone', biome: 'volcanic', x: 500, z: 440, r: 90, peak: 29, danger: 4, seed: 67,
    harbor: 'Aschenschlucht', landmark: 'Vulkankrater', landmarkType: 'volcano', enemyType: 'imp', boss: 'vulkan',
    lore: 'Schwarzer Sand, glühende Adern und ein Vulkan, der nie schläft. In der Aschenschlucht siedeln Schmiede, die mit Feuer aus der Tiefe arbeiten. Der Vulkan-Koloss bewacht den Krater.',
    history: 'Vor langer Zeit war Isla Ceniza ein grünes Paradies, bis der Titan Pyros im Zorn den Berg spaltete. Seither regnet es Asche auf die Dächer von Aschenschlucht.',
    resources: ['Vulkangestein', 'Eisenerz', 'Golderz', 'Kohle', 'Schwefel', 'Feuerfisch'],
    fauna: ['Glutimpen', 'Feuersalamander', 'Vulkan-Koloss'],
    secret: 'Im Krater schmiedet die Glut eine Klinge, die nur der Bezwinger des Kolosses führen kann.',
    stock: 'general', size: 1.05, boss: 'vulkan'
  },
  {
    id: 'korallenthron', name: 'Korallenthron', epithet: 'Juwel der Südsee', biome: 'tropical', x: 80, z: 490, r: 62, peak: 11, danger: 2, seed: 71,
    harbor: 'Perlensaum', landmark: 'Korallenthron', landmarkType: 'coral', enemyType: 'crab',
    lore: 'Ein flaches Atoll mit Wasser so klar wie Glas. Riesige Korallenstöcke ragen wie ein Thron aus der Lagune, und Perlentaucher finden hier die begehrtesten Perlen der Welt.',
    history: 'Die Perlenkönigin Liora soll ihren Thron aus tausend Korallen gebaut haben. Ihre Krone ging verloren, ihre Perlen nicht.',
    resources: ['Perlen', 'Kokosnüsse', 'Beeren', 'Fisch', 'Korallen'],
    fauna: ['Strandkrabben', 'Meeresschildkröten', 'Riffhaie'],
    secret: 'Bei Ebbe erscheint ein Korallentor, hinter dem eine versiegelte Schatztruhe auf seinen Kartenleser wartet.',
    stock: 'general', size: 0.86
  },
  {
    id: 'schattenmoor', name: 'Schattenmoor', epithet: 'Wo die Lichter tanzen', biome: 'swamp', x: -770, z: -190, r: 78, peak: 14, danger: 4, seed: 83,
    harbor: 'Modersteg', landmark: 'Hexenzitadelle', landmarkType: 'witchtower', enemyType: 'slime', boss: 'hexe',
    lore: 'Zwischen knorrigen Weiden und schwarzen Tümpeln steht die Hexenzitadelle. Irrlichter locken Reisende vom Weg ab, und Sumpfhexe Morwen braut Tränke aus Dingen, die besser schlafen sollten.',
    history: 'Das Moor war einst ein Königreich, bis Morwen den Fluss vergiftete, um ihre Jugend zu verlängern. Der Wald erinnert sich noch an die alten Paläste unter dem Schlamm.',
    resources: ['Sumpfkraut', 'Bauholz', 'Stein', 'Kohle', 'Heilkräuter', 'Aal'],
    fauna: ['Moorwabbel', 'Irrlichter', 'Riesenfledermäuse', 'Sumpfhexe Morwen'],
    secret: 'Der Brunnen im Zitadellenhof spendet kein Wasser, sondern Erinnerungen – und eine versiegelte Truhe.',
    stock: 'general', size: 1.0, boss: 'hexe'
  },
  {
    id: 'sturmfeste', name: 'Sturmfeste', epithet: 'Bollwerk der Meere', biome: 'storm', x: -650, z: -590, r: 74, peak: 22, danger: 4, seed: 97,
    harbor: 'Donnerbucht', landmark: 'Bastion der Stürme', landmarkType: 'fortress', enemyType: 'pirate',
    lore: 'Kahle Klippen, peitschender Regen und eine Festung, die jedem Sturm trotzt. Die Wächter der Bastion schießen zuerst und stellen Fragen später – es sei denn, man kommt mit einem Auftrag der Marine.',
    history: 'Die Bastion wurde nach dem Großen Sturm erbaut, der die halbe Flotte versenkte. Ihre Glocken läuten noch heute, kurz bevor ein Unwetter aufzieht.',
    resources: ['Stein', 'Eisenerz', 'Kohle', 'Sturmholz', 'Fisch'],
    fauna: ['Meuterer', 'Sturmvögel', 'Felsenkrabben'],
    secret: 'Im Fundament der Bastion liegt ein Pulvermagazin – und daneben eine vergessene Truhe mit Dublonen.',
    stock: 'general', size: 1.0
  },
  {
    id: 'goldkueste', name: 'Goldküste', epithet: 'Sand und Sonne', biome: 'savanna', x: 790, z: -90, r: 84, peak: 17, danger: 3, seed: 109,
    harbor: 'Goldhaven', landmark: 'Goldene Sphinx', landmarkType: 'sphinx', enemyType: 'scorpion',
    lore: 'Savannengras wechselt sich mit goldgelbem Sand ab. Die Goldene Sphinx bewacht eine Oase, an der Karawanen aus allen Winkeln der Inseln ihre Waren tauschen.',
    history: 'Goldhaven war der reichste Hafen der Südroute, bis die Handelsgilde den Zoll senkte und die Piraten den Rest stahlen. Heute blüht der Handel wieder – vorsichtiger.',
    resources: ['Golderz', 'Stein', 'Datteln', 'Baumwolle', 'Fisch'],
    fauna: ['Wüstenskorpione', 'Löwen', 'Antilopen'],
    secret: 'Die Sphinx stellt drei Rätsel; wer alle löst, findet unter ihrer Pranke eine versiegelte Schatztruhe.',
    stock: 'general', size: 1.0
  },
  {
    id: 'tortuga-nova', name: 'Tortuga Nova', epithet: 'Freiheit oder Tod', biome: 'tropical', x: 250, z: -590, r: 68, peak: 15, danger: 3, seed: 113,
    harbor: 'Freibeuterbucht', landmark: 'Totenkopf-Felsen', landmarkType: 'skullrock', enemyType: 'pirate',
    lore: 'Die Republik der Freibeuter. Hier zahlt man mit Dublonen, Fragen sind unerwünscht, und der Schwarzmarkt verkauft Dinge, die es offiziell nie gegeben hat.',
    history: 'Gegründet von der Piratenkönigin Esmeralda, die den Marineposten niederbrannte und auf die Asche eine Schenke baute. Der Totenkopf-Felsen trägt noch ihre Flagge.',
    resources: ['Rum', 'Bauholz', 'Stein', 'Kokosnüsse', 'Schwarzpulver', 'Fisch'],
    fauna: ['Meuterer', 'Strandkrabben', 'Hafenratten'],
    secret: 'Hinter dem Wasserfall der Freibeuterbucht liegt der Schwarzmarkt-Tresor – nur mit Schatzkarte zugänglich.',
    stock: 'blackmarket', size: 0.92
  },
  {
    id: 'eisenhain', name: 'Eisenhain', epithet: 'Amboss der Götter', biome: 'temperate', x: -990, z: 360, r: 88, peak: 24, danger: 3, seed: 127,
    harbor: 'Eisenschmiede', landmark: 'Erzschmiede', landmarkType: 'forge', enemyType: 'wolf',
    lore: 'Ein grüner Wald über einem Berg aus Erz. In der Erzschmiede verarbeiten die Schmiede der Gilde Eisen zu Stahl, dessen Klang durch die ganze Bucht hallt.',
    history: 'Die Erzschmiede wurde von sieben Brüdern erbaut, die einst das erste Stahlschwert der Inseln schmiedeten. Ihre Nachfahren hüten noch heute das Feuer.',
    resources: ['Eisenerz', 'Kohle', 'Stein', 'Bauholz', 'Stahlbarren', 'Fisch'],
    fauna: ['Waldwölfe', 'Wildschweine', 'Zwerghirsche'],
    secret: 'Unter dem Amboss der Erzschmiede verbirgt sich eine versiegelte Truhe voller Stahlbarren.',
    stock: 'general', size: 1.04
  },
  {
    id: 'sirenenfelsen', name: 'Sirenenfelsen', epithet: 'Lockruf der Tiefe', biome: 'rocky', x: -380, z: 700, r: 60, peak: 24, danger: 3, seed: 131,
    harbor: 'Klippensteg', landmark: 'Sirenenaltar', landmarkType: 'altar', enemyType: 'wolf',
    lore: 'Steile Klippen, schmale Pfade und ein Altar, den die Sirenen einst aus dem Fels schlugen. Wer bei Nacht dem Gesang lauscht, vergisst Zeit und Kurs.',
    history: 'Die Sirenen verschwanden, als ein blinder Kapitän ihren Gesang in den Wind segelte. Zurück blieben ihr Altar und die Schätze derer, die nicht so klug waren.',
    resources: ['Stein', 'Golderz', 'Salz', 'Möweneier', 'Fisch'],
    fauna: ['Klippenwölfe', 'Möwen', 'Felsenkrabben'],
    secret: 'Der Altar gibt eine versiegelte Truhe frei, wenn man ihm eine Perle opfert – oder eine Schatzkarte zeigt.',
    stock: 'general', size: 0.86
  },
  {
    id: 'drachenzahn', name: 'Drachenzahn', epithet: 'Schuppen und Glut', biome: 'volcanic', x: 720, z: 780, r: 76, peak: 27, danger: 4, seed: 139,
    harbor: 'Zahnbucht', landmark: 'Drachenhöhle', landmarkType: 'dragoncave', enemyType: 'imp',
    lore: 'Zwei Felszähne ragen wie Hörner aus dem Dschungel, dazwischen glüht eine Höhle. Hier nisten Feuersalamander, und alte Legenden sprechen von einem Drachen, der nie ganz verschwand.',
    history: 'Der Legende nach schlief der Urdrache unter dem Berg. Als er sich erhob, riss er die zwei Gipfel empor – seitdem heißt die Insel Drachenzahn.',
    resources: ['Drachenzahn', 'Kohle', 'Eisenerz', 'Vulkangestein', 'Bananen', 'Fisch'],
    fauna: ['Glutimpen', 'Feuersalamander', 'Dschungelratten'],
    secret: 'In der Drachenhöhle liegt ein Hort aus Gold – bewacht von einer versiegelten Truhe und glühenden Augen.',
    stock: 'general', size: 1.0
  },
  {
    id: 'kristallbucht', name: 'Kristallbucht', epithet: 'Spiegel der Ewigkeit', biome: 'crystal', x: -960, z: -590, r: 68, peak: 25, danger: 5, seed: 149,
    harbor: 'Glanzhafen', landmark: 'Kristallkrone', landmarkType: 'crystal', enemyType: 'golem', boss: 'kristallgolem',
    lore: 'Riesige Kristalle wachsen aus dem Fels und brechen das Licht in tausend Farben. Der Kristallgolem-König beschützt die Krone der Insel, und die Bucht leuchtet selbst in der dunkelsten Nacht.',
    history: 'Die Insel entstand, als ein Stern ins Meer fiel. Seine Splitter wurden zu Kristallen, sein Herz zum Golem-König, der nicht weiß, dass er längst erwacht ist.',
    resources: ['Kristall', 'Frostkristall', 'Stein', 'Golderz', 'Perlen', 'Fisch'],
    fauna: ['Kristallwächter', 'Leuchtquallen', 'Kristallgolem-König'],
    secret: 'Die Krone gewährt jenem eine versiegelte Truhe, der den Golem-König besiegt und die Splitter sammelt.',
    stock: 'general', size: 0.92, boss: 'kristallgolem'
  },
  {
    id: 'loewenherz', name: 'Löwenherz', epithet: 'Der große Kontinent', biome: 'savanna', x: 1090, z: 290, r: 112, peak: 23, danger: 4, seed: 157,
    harbor: 'Löwenhafen', landmark: 'Großer Baobab', landmarkType: 'baobab', enemyType: 'scorpion',
    lore: 'Die größte Insel im Osten: weite Savannen, Flüsse, Akazien und ein Baobab, dessen Krone Wolken berührt. Hier leben Löwen, Antilopen und Geschichtenerzähler, die jeden Kapitän willkommen heißen.',
    history: 'König Löwenherz vereinte die Stämme der Savanne und schloss Frieden mit der Marine. Sein Thron war nie aus Gold, sondern aus dem Holz des großen Baobab.',
    resources: ['Bauholz', 'Golderz', 'Baumwolle', 'Datteln', 'Stein', 'Fisch'],
    fauna: ['Wüstenskorpione', 'Löwen', 'Antilopen', 'Elefanten'],
    secret: 'Im hohlen Stamm des Baobab warten eine versiegelte Truhe und die Erinnerung an den alten König.',
    stock: 'general', size: 1.12
  },
  {
    id: 'geisterkueste', name: 'Geisterküste', epithet: 'Ufer der Vergessenen', biome: 'cursed', x: 110, z: 960, r: 84, peak: 19, danger: 5, seed: 163,
    harbor: 'Seelensteg', landmark: 'Geisterzitadelle', landmarkType: 'ghostfort', enemyType: 'skeleton', boss: 'geisterkapitaen',
    lore: 'Ein grauer Küstenstreifen, über dem immer ein kühler Dunst hängt. Die Geisterzitadelle ragt aus dem Fels, und Geisterkapitän Morvath segelt mit seiner Crew aus Knochen durch die Untiefen.',
    history: 'Morvath wurde von seiner eigenen Mannschaft verraten und ankerte hier auf ewig. Seither sucht er Seelen, die seine Crew vervollständigen – und Schätze, die seine Ruhe kaufen könnten.',
    resources: ['Geisteressenz', 'Knochen', 'Stein', 'Kohle', 'Schwarzpulver', 'Fisch'],
    fauna: ['Fluchpiraten', 'Nebelgeister', 'Geisterkapitän Morvath'],
    secret: 'Die Zitadelle öffnet ihre Krypta nur für jene, die Morvaths Flagge hissen – oder seine Schatzkarte lesen.',
    stock: 'blackmarket', size: 1.0, boss: 'geisterkapitaen'
  },
  {
    id: 'himmelsgarten', name: 'Himmelsgarten', epithet: 'Über den Wolken', biome: 'mist', x: -600, z: 990, r: 80, peak: 30, danger: 4, seed: 173,
    harbor: 'Wolkensteg', landmark: 'Hängende Gärten', landmarkType: 'gardens', enemyType: 'wolf',
    lore: 'Ein hoher, grüner Berg, dessen Gipfel oft in den Wolken verschwindet. Terrassen aus Blüten und Wasserfällen fallen bis zum Meer – die Hängenden Gärten sollen von den ersten Gärtnern der Welt angelegt worden sein.',
    history: 'Die Gärten wurden gepflanzt, um den Göttern einen Platz zum Ausruhen zu geben. Wer die oberste Terrasse erreicht, sieht angeblich bis nach Ankerbucht.',
    resources: ['Heilkräuter', 'Beeren', 'Bauholz', 'Stein', 'Mondkristall', 'Fisch'],
    fauna: ['Waldwölfe', 'Schmetterlinge', 'Bergziegen'],
    secret: 'Unter dem ältesten Baum der obersten Terrasse ruht eine versiegelte Truhe.',
    stock: 'general', size: 1.0
  },
  {
    id: 'perlenkueste', name: 'Perlenküste', epithet: 'Weißer Saum', biome: 'tropical', x: 540, z: -780, r: 64, peak: 14, danger: 3, seed: 181,
    harbor: 'Perlenbucht', landmark: 'Riesige Perle', landmarkType: 'pearl', enemyType: 'crab',
    lore: 'Ein langer weißer Sandstrand, Palmen und eine Bucht, in der Taucher eine Perle von der Größe einer Kanonenkugel fanden. Die Riesige Perle ist jetzt das Wahrzeichen der Insel.',
    history: 'Die Perlenküste war lange ein Geheimtipp unter Kapitänen. Als die Riesige Perle gefunden wurde, wollte jede Krone sie haben – die Inselbewohner vergruben sie einfach wieder im Sand.',
    resources: ['Perlen', 'Kokosnüsse', 'Beeren', 'Bauholz', 'Fisch'],
    fauna: ['Strandkrabben', 'Meeresschildkröten', 'Möwen'],
    secret: 'Neben der Riesigen Perle liegt eine versiegelte Truhe im weißen Sand.',
    stock: 'general', size: 0.9
  },
  {
    id: 'titanenkrone', name: 'Titanenkrone', epithet: 'Thron der zwanzig Inseln', biome: 'titan', x: -1310, z: -80, r: 148, peak: 36, danger: 5, seed: 191,
    harbor: 'Kronenhafen', landmark: 'Titanenthron', landmarkType: 'titan', enemyType: 'golem', boss: 'titan',
    lore: 'Die gewaltigste Landmasse des Archipels: schneebedeckte Gipfel, uralte Wälder und ein Thron aus grauem Stein, auf dem einst die Titanen über das Meer herrschten. Hier endet jede große Geschichte – oder beginnt die größte.',
    history: 'Die Titanen formten die zwanzig Inseln aus dem Meer, bevor sie im Berg von Titanenkrone erstarrten. Der letzte von ihnen, Atlas, bewacht noch heute den Thron.',
    resources: ['Titanensplitter', 'Eisenerz', 'Golderz', 'Bauholz', 'Stein', 'Kristall', 'Fisch'],
    fauna: ['Steinwächter', 'Waldwölfe', 'Titanenwächter Atlas'],
    secret: 'Hinter dem Titanenthron liegt die größte versiegelte Truhe aller zwanzig Inseln.',
    stock: 'general', size: 1.2, boss: 'titan'
  }
];

export const ISLAND_BY_ID = Object.fromEntries(ISLANDS.map(i => [i.id, i]));

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------
// type: resource | food | drink | weapon | tool | armor | hat | accessory | map | fruit | special
export const ITEMS = {
  holz: { name: 'Bauholz', icon: '🪵', type: 'resource', price: 5, desc: 'Festes Holz aus den Wäldern der Inseln. Grundstoff für Werkzeug, Schiffe und Lagerfeuer.' },
  treibholz: { name: 'Treibholz', icon: '🪵', type: 'resource', price: 2, desc: 'Vom Meer gebleichtes Holz. Kapitän Bjarne braucht es, um die Möwe wieder seetüchtig zu machen.' },
  stein: { name: 'Stein', icon: '🪨', type: 'resource', price: 4, desc: 'Glatter Küstenstein. Wird für Werkbänke, Rüstungen und Schiffsreparaturen gebraucht.' },
  eisen: { name: 'Eisenerz', icon: '⚙️', type: 'resource', price: 12, desc: 'Rohes Erz mit hohem Eisenanteil. In der Schmiede lässt es sich zu Barren schmelzen.' },
  golderz: { name: 'Golderz', icon: '🪙', type: 'resource', price: 28, desc: 'Goldhaltiges Gestein. Händler zahlen gut dafür.' },
  kohle: { name: 'Kohle', icon: '⚫', type: 'resource', price: 8, desc: 'Brennstoff für Schmiedeofen und Leuchtfeuer.' },
  eisenbarren: { name: 'Eisenbarren', icon: '🧱', type: 'resource', price: 30, desc: 'Geschmolzenes Eisen in Barrenform.' },
  stahlbarren: { name: 'Stahlbarren', icon: '🔩', type: 'resource', price: 70, desc: 'Gehärteter Stahl. Grundlage für meisterhafte Klingen und Rüstungen.' },
  seil: { name: 'Seil', icon: '🪢', type: 'resource', price: 18, desc: 'Robustes Tau aus Pflanzenfasern. Hält Schiff und Anker zusammen.' },
  stoff: { name: 'Stoff', icon: '🧵', type: 'resource', price: 16, desc: 'Segeltuch und Kleiderstoff in einem.' },
  leder: { name: 'Leder', icon: '🟫', type: 'resource', price: 20, desc: 'Gegerbte Tierhaut. Zäh und wasserabweisend.' },
  mondkristall: { name: 'Mondkristall', icon: '💎', type: 'resource', price: 45, desc: 'Ein kühler Kristall aus Nebelholm. Er summt leise, wenn der Mond aufgeht.' },
  titanensplitter: { name: 'Titanensplitter', icon: '🔱', type: 'resource', price: 150, desc: 'Ein Splitter vom Thron der Titanen. Er vibriert vor alter Macht.' },
  vulkankern: { name: 'Vulkankern', icon: '🌋', type: 'resource', price: 120, desc: 'Das noch glühende Herz des Vulkan-Kolosses.' },
  drachenzahn: { name: 'Drachenzahn', icon: '🦷', type: 'resource', price: 90, desc: 'Ein Zahn aus der Drachenhöhle. Scharf wie eine Klinge.' },
  geisteressenz: { name: 'Geisteressenz', icon: '👻', type: 'resource', price: 80, desc: 'Kalte Essenz aus der Geisterzitadelle.' },
  frostkristall: { name: 'Frostkristall', icon: '❄️', type: 'resource', price: 55, desc: 'Ewiges Eis, das in der Hand nicht schmilzt.' },
  kristall: { name: 'Kristall', icon: '🔷', type: 'resource', price: 65, desc: 'Leuchtender Kristall aus der Kristallbucht.' },
  perle: { name: 'Perle', icon: '🦪', type: 'resource', price: 60, desc: 'Eine makellose Perle aus der Südsee.' },
  schwarzpulver: { name: 'Schwarzpulver', icon: '🧨', type: 'resource', price: 25, desc: 'Scharfes Pulver für Kanonen und Donnerbüchsen.' },
  schiffsflicken: { name: 'Schiffsflicken', icon: '🩹', type: 'resource', price: 45, desc: 'Reparaturset für den Rumpf. Stellt beim Benutzen 60 Schiffs-LP wieder her.' },
  kokosnuss: { name: 'Kokosnuss', icon: '🥥', type: 'food', price: 8, effect: { hunger: 16, thirst: 22 }, desc: 'Knackig, süß und voller Flüssigkeit. Stillt Hunger und Durst.' },
  beere: { name: 'Waldbeere', icon: '🫐', type: 'food', price: 5, effect: { hunger: 7, thirst: 3, hp: 3 }, desc: 'Kleine, saftige Beere. Auch gut für Tränke.' },
  banane: { name: 'Banane', icon: '🍌', type: 'food', price: 7, effect: { hunger: 15, stamina: 8 }, desc: 'Energiereich und leicht zu verstauen.' },
  roher_fisch: { name: 'Roher Fisch', icon: '🐟', type: 'food', price: 8, effect: { hunger: 10, hp: -2 }, desc: 'Roh genießbar, aber erst gegrillt wirklich gut.' },
  gegrillter_fisch: { name: 'Gegrillter Fisch', icon: '🐠', type: 'food', price: 20, effect: { hunger: 38, hp: 10 }, desc: 'Am Lagerfeuer gegrillt. Sättigt kräftig.' },
  fleisch: { name: 'Rohes Fleisch', icon: '🥩', type: 'food', price: 10, effect: { hunger: 12 }, desc: 'Frisch vom Wild. Gehört ans Feuer.' },
  gebratenes_fleisch: { name: 'Gebratenes Fleisch', icon: '🍖', type: 'food', price: 28, effect: { hunger: 46, hp: 15, stamina: 10 }, desc: 'Saftig gebraten, gibt Kraft für lange Segeltage.' },
  fischcurry: { name: 'Fischcurry', icon: '🍛', type: 'food', price: 38, effect: { hunger: 58, hp: 24, thirst: 10 }, desc: 'Auroras Spezialität mit Kokosmilch und Beeren.' },
  feldflasche: { name: 'Feldflasche', icon: '💧', type: 'drink', price: 12, effect: { thirst: 50 }, desc: 'Frisches Quellwasser. Der wichtigste Begleiter in der Sonne.' },
  rum: { name: 'Piratenrum', icon: '🥃', type: 'drink', price: 18, effect: { thirst: 12, stamina: 35, hp: 4 }, desc: 'Branntwein aus Tortuga Nova. Wärmt und weckt die Lebensgeister.' },
  heiltrank: { name: 'Heiltrank', icon: '🧪', type: 'drink', price: 35, effect: { hp: 45 }, desc: 'Roter Sud aus Waldbeeren. Stellt 45 LP wieder her.' },
  grosser_heiltrank: { name: 'Großer Heiltrank', icon: '⚗️', type: 'drink', price: 90, effect: { hp: 100, stamina: 40 }, desc: 'Konzentrierter Trank. Stellt 100 LP und 40 Ausdauer her.' },
  eiltrank: { name: 'Eiltrank', icon: '🍶', type: 'drink', price: 45, effect: { stamina: 100 }, desc: 'Belebt sofort und füllt die Ausdauer vollständig auf.' },
  weizensamen: { name: 'Weizensamen', icon: '🌱', type: 'special', price: 6, desc: 'Mit E an einem Ackerfeld pflanzen. Der Weizen wächst innerhalb einer Minute.' },
  weizen: { name: 'Weizen', icon: '🌾', type: 'resource', price: 9, desc: 'Geerntetes Getreide von deinem eigenen Feld.' },
  schatzkarte: { name: 'Schatzkarte', icon: '🗺️', type: 'map', price: 180, desc: 'Führt dich zu einer versiegelten Schatztruhe auf einer entdeckten Insel. Benutze sie über das Inventar.' },
  teufelsfrucht: { name: 'Flammen-Teufelsfrucht', icon: '🍎', type: 'fruit', price: 0, effect: { permanentDamage: 0.25, permanentMaxHp: 25 }, desc: 'Seltene Teufelsfrucht. Verleiht dauerhaft +25 % Schaden und +25 max. LP. Nur einmal essbar.' },
  sturmfrucht: { name: 'Sturm-Teufelsfrucht', icon: '🍇', type: 'fruit', price: 0, effect: { permanentSpeed: 0.22, permanentStamina: 25 }, desc: 'Seltene Teufelsfrucht. Verleiht dauerhaft +22 % Segel- und Laufgeschwindigkeit und +25 Ausdauer.' },
  titanfrucht: { name: 'Titanen-Teufelsfrucht', icon: '🍊', type: 'fruit', price: 0, effect: { permanentMaxHp: 75, permanentDefense: 6 }, desc: 'Seltene Teufelsfrucht. Verleiht dauerhaft +75 max. LP und +6 Verteidigung.' },

  axt: { name: 'Seefahrer-Axt', icon: '🪓', type: 'tool', price: 60, stats: { toolPower: 1, damage: 4 }, tool: 'axe', desc: 'Fällt Bäume und verteidigt dich im Notfall.' },
  stahl_axt: { name: 'Stahl-Axt', icon: '🪓', type: 'tool', price: 240, stats: { toolPower: 2, damage: 8 }, tool: 'axe', desc: 'Doppelter Holzeintrag beim Fällen.' },
  spitzhacke: { name: 'Spitzhacke', icon: '⛏️', type: 'tool', price: 80, stats: { toolPower: 1, damage: 5 }, tool: 'pickaxe', desc: 'Bricht Steine und Erz aus dem Fels.' },
  meister_spitzhacke: { name: 'Meister-Spitzhacke', icon: '⛏️', type: 'tool', price: 300, stats: { toolPower: 2, damage: 9 }, tool: 'pickaxe', desc: 'Doppelter Erzertrag beim Bergbau.' },
  angel: { name: 'Angelrute', icon: '🎣', type: 'tool', price: 70, stats: { toolPower: 1 }, tool: 'rod', desc: 'Angle an der Küste mit E. Mit Glück gibt es seltene Fische.' },
  meister_angel: { name: 'Meister-Angel', icon: '🎣', type: 'tool', price: 280, stats: { toolPower: 2 }, tool: 'rod', desc: 'Hochwertige Rute: schnellere Fänge und bessere Fische.' },

  saebel: { name: 'Entermesser', icon: '⚔️', type: 'weapon', price: 90, stats: { damage: 9 }, desc: 'Solides Entermesser eines Matrosen.' },
  eisenschwert: { name: 'Eisenschwert', icon: '🗡️', type: 'weapon', price: 180, stats: { damage: 15 }, desc: 'Schwere Klinge aus geschmiedetem Eisen.' },
  krummsaebel: { name: 'Krummsäbel', icon: '🏴‍☠️', type: 'weapon', price: 420, stats: { damage: 24 }, desc: 'Gebogene Klinge der Freibeuter. Schnell und gefährlich.' },
  donnerbuechse: { name: 'Donnerbüchse', icon: '🔫', type: 'weapon', price: 560, stats: { damage: 30, ranged: true, range: 34, cooldown: 0.85 }, desc: 'Pulvergetriebene Muskete. Feuert auf das nächste Ziel in Sichtweite.' },
  flammenklinge: { name: 'Flammenklinge', icon: '🔥', type: 'weapon', price: 900, stats: { damage: 38 }, desc: 'Im Vulkankrater geschmiedet. Ihre Schneide glüht vor Hitze.' },
  titanenschwert: { name: 'Titanenschwert', icon: '⚡', type: 'weapon', price: 2000, stats: { damage: 55, defense: 4 }, desc: 'Aus Titanensplittern geschmiedet. Eine Waffe für Legenden.' },

  leinenhemd: { name: 'Leinenhemd', icon: '👕', type: 'armor', price: 70, stats: { defense: 3 }, desc: 'Leichte Kleidung aus Segeltuch.' },
  lederrruestung: { name: 'Lederrüstung', icon: '🦺', type: 'armor', price: 240, stats: { defense: 8 }, desc: 'Gegerbte Lederrüstung, flexibel und zäh.' },
  lederrüstung: { name: 'Lederrüstung', icon: '🦺', type: 'armor', price: 240, stats: { defense: 8 }, desc: 'Gegerbte Lederrüstung, flexibel und zäh.' },
  matrosenmantel: { name: 'Matrosenmantel', icon: '🧥', type: 'armor', price: 480, stats: { defense: 14 }, desc: 'Wetterfester Mantel mit eingearbeiteten Lederschultern.' },
  kapitaensmantel: { name: 'Kapitänsmantel', icon: '🥋', type: 'armor', price: 1100, stats: { defense: 22, stamina: 10 }, desc: 'Ein Mantel, der Respekt einflößt.' },
  titanenpanzer: { name: 'Titanenpanzer', icon: '🛡️', type: 'armor', price: 2500, stats: { defense: 34, maxHp: 40 }, desc: 'Rüstung aus Titanenstein. Kaum zu durchdringen.' },

  kopftuch: { name: 'Kopftuch', icon: '🧣', type: 'hat', price: 25, stats: { defense: 1 }, desc: 'Rotes Seefahrertuch gegen Sonne und Salz.' },
  tricorn: { name: 'Kapitänshut', icon: '🎩', type: 'hat', price: 140, stats: { defense: 3 }, desc: 'Dreispitz mit goldener Borte.' },
  admiralhut: { name: 'Admiralshut', icon: '🎖️', type: 'hat', price: 380, stats: { defense: 5 }, desc: 'Weißer Hut der Königlichen Marine.' },
  gluecksbringer: { name: 'Glücksbringer', icon: '🧿', type: 'accessory', price: 260, stats: { luck: 2 }, desc: 'Ein Talisman für bessere Beute und seltene Fische.' }
};

// ---------------------------------------------------------------------------
// Crafting recipes
// ---------------------------------------------------------------------------
export const RECIPES = [
  { id: 'grill_fisch', station: 'campfire', output: { id: 'gegrillter_fisch', qty: 1 }, need: [{ id: 'roher_fisch', qty: 1 }, { id: 'holz', qty: 1 }], level: 1, default: true },
  { id: 'brat_fleisch', station: 'campfire', output: { id: 'gebratener_fleisch', qty: 1 }, need: [{ id: 'fleisch', qty: 1 }, { id: 'holz', qty: 1 }], level: 1, default: true, actualOutput: 'gebratener_fleisch' },
  { id: 'fischcurry', station: 'campfire', output: { id: 'fischcurry', qty: 1 }, need: [{ id: 'gegrillter_fisch', qty: 1 }, { id: 'kokosnuss', qty: 1 }, { id: 'beere', qty: 1 }], level: 2, default: true },
  { id: 'heiltrank', station: 'campfire', output: { id: 'heiltrank', qty: 2 }, need: [{ id: 'beere', qty: 3 }, { id: 'kokosnuss', qty: 1 }], level: 1, default: true },
  { id: 'eiltrank', station: 'campfire', output: { id: 'eiltrank', qty: 1 }, need: [{ id: 'beere', qty: 2 }, { id: 'rum', qty: 1 }, { id: 'banane', qty: 1 }], level: 3, default: false, unlockKey: 'eiltrank' },
  { id: 'grosser_trank', station: 'campfire', output: { id: 'grosser_heiltrank', qty: 1 }, need: [{ id: 'heiltrank', qty: 2 }, { id: 'perle', qty: 1 }], level: 6, default: false, unlockKey: 'grosser_trank' },

  { id: 'eisenbarren', station: 'schmiede', output: { id: 'eisenbarren', qty: 1 }, need: [{ id: 'eisen', qty: 2 }, { id: 'kohle', qty: 1 }], level: 1, default: true },
  { id: 'stahlbarren', station: 'schmiede', output: { id: 'stahlbarren', qty: 1 }, need: [{ id: 'eisenbarren', qty: 2 }, { id: 'kohle', qty: 1 }], level: 3, default: true },
  { id: 'schiffsflicken', station: 'schmiede', output: { id: 'schiffsflicken', qty: 2 }, need: [{ id: 'holz', qty: 3 }, { id: 'stoff', qty: 2 }, { id: 'seil', qty: 1 }], level: 1, default: true },
  { id: 'eisenschwert', station: 'schmiede', output: { id: 'eisenschwert', qty: 1 }, need: [{ id: 'eisenbarren', qty: 3 }, { id: 'holz', qty: 1 }, { id: 'leder', qty: 1 }], level: 2, default: true },
  { id: 'krummsaebel', station: 'schmiede', output: { id: 'krummsaebel', qty: 1 }, need: [{ id: 'eisenbarren', qty: 4 }, { id: 'stahlbarren', qty: 1 }, { id: 'seil', qty: 2 }], level: 4, default: true },
  { id: 'stahl_axt', station: 'schmiede', output: { id: 'stahl_axt', qty: 1 }, need: [{ id: 'stahlbarren', qty: 2 }, { id: 'holz', qty: 2 }, { id: 'seil', qty: 1 }], level: 3, default: true },
  { id: 'meister_spitzhacke', station: 'schmiede', output: { id: 'meister_spitzhacke', qty: 1 }, need: [{ id: 'stahlbarren', qty: 3 }, { id: 'holz', qty: 2 }, { id: 'seil', qty: 1 }], level: 4, default: true },
  { id: 'meister_angel', station: 'schmiede', output: { id: 'meister_angel', qty: 1 }, need: [{ id: 'stahlbarren', qty: 2 }, { id: 'seil', qty: 3 }], level: 4, default: false, unlockKey: 'meister_angel' },
  { id: 'flammenklinge', station: 'schmiede', output: { id: 'flammenklinge', qty: 1 }, need: [{ id: 'vulkankern', qty: 1 }, { id: 'stahlbarren', qty: 4 }, { id: 'goldbarren_ersatz', qty: 0 }, { id: 'eisenbarren', qty: 4 }], level: 6, default: false, unlockKey: 'flammenklinge' },
  { id: 'titanenschwert', station: 'schmiede', output: { id: 'titanenschwert', qty: 1 }, need: [{ id: 'titanensplitter', qty: 4 }, { id: 'stahlbarren', qty: 6 }, { id: 'dublone_craft', qty: 0 }, { id: 'kristall', qty: 2 }], level: 10, default: false, unlockKey: 'titanenschwert' },

  { id: 'seil', station: 'werkbank', output: { id: 'seil', qty: 2 }, need: [{ id: 'stoff', qty: 2 }], level: 1, default: true },
  { id: 'leder', station: 'werkbank', output: { id: 'leder', qty: 1 }, need: [{ id: 'fleisch', qty: 2 }, { id: 'stein', qty: 1 }], level: 1, default: true },
  { id: 'lederrruestung_craft', station: 'werkbank', output: { id: 'lederrüstung', qty: 1 }, need: [{ id: 'leder', qty: 4 }, { id: 'seil', qty: 2 }], level: 2, default: true },
  { id: 'donnerbuechse', station: 'werkbank', output: { id: 'donnerbuechse', qty: 1 }, need: [{ id: 'stahlbarren', qty: 3 }, { id: 'holz', qty: 3 }, { id: 'schwarzpulver', qty: 2 }, { id: 'eisenbarren', qty: 2 }], level: 5, default: true },
  { id: 'feldflasche', station: 'werkbank', output: { id: 'feldflasche', qty: 2 }, need: [{ id: 'leder', qty: 1 }, { id: 'seil', qty: 1 }], level: 1, default: true },
  { id: 'schatzkarte_craft', station: 'werkbank', output: { id: 'schatzkarte', qty: 1 }, need: [{ id: 'stoff', qty: 2 }, { id: 'kohle', qty: 1 }, { id: 'perle', qty: 1 }], level: 5, default: true }
];
// Clean the data up: alias recipe with missing id / placeholder-free ingredient checks.
RECIPES.find(r => r.id === 'brat_fleisch').output.id = 'gebratenes_fleisch';
for (const r of RECIPES) {
  r.need = r.need.filter(n => n.qty > 0 && ITEMS[n.id]);
  delete r.actualOutput;
}

// ---------------------------------------------------------------------------
// Ships
// ---------------------------------------------------------------------------
export const SHIPS = {
  moewe: {
    name: 'Möwe', cls: 'Schaluppe', icon: '⛵', len: 9, speed: 25, turn: 1.15, hp: 170, cannons: 2, color: '#f3e6c8', accent: '#b53b3b',
    cost: { gold: 500, holz: 12, stoff: 5 }, level: 1, desc: 'Wendig, genügsam und schnell repariert. Dein erster eigener Kiel unter den Füßen.'
  },
  sturmvogel: {
    name: 'Sturmvogel', cls: 'Brigg', icon: '🚢', len: 14, speed: 35, turn: 0.98, hp: 270, cannons: 4, color: '#efe2c4', accent: '#2f6f8f',
    cost: { gold: 1400, holz: 25, eisen: 12, stoff: 10 }, level: 3, desc: 'Zwei Masten, vier Kanonen. Die Brigg für alle, die Inseln erobern statt nur besuchen.'
  },
  koenigin: {
    name: 'Königin der Gezeiten', cls: 'Fregatte', icon: '🛳️', len: 19, speed: 46, turn: 0.82, hp: 430, cannons: 8, color: '#f4ead4', accent: '#8a3a86',
    cost: { gold: 3200, holz: 40, eisen: 28, stoff: 20, dubloons: 8 }, level: 8, desc: 'Eine Fregatte mit acht Breitseiten-Kanonen. Schnell, stolz und in jeder Seeschlacht gefürchtet.'
  },
  koloss: {
    name: 'Koloss', cls: 'Galeone', icon: '🏴‍☠️', len: 25, speed: 56, turn: 0.66, hp: 680, cannons: 12, color: '#2b2f3a', accent: '#c9a227',
    cost: { gold: 6500, holz: 70, eisen: 50, stoff: 35, titanensplitter: 3, dubloons: 20 }, level: 15, desc: 'Die schwimmende Festung. Zwölf Kanonen, drei Decks und ein Rumpf, der Stürmen trotzt.'
  }
};

// ---------------------------------------------------------------------------
// Enemies & bosses
// ---------------------------------------------------------------------------
export const ENEMIES = {
  crab: { name: 'Strandkrabbe', icon: '🦀', model: 'crab', hp: 34, dmg: 6, speed: 2.7, xp: 20, gold: [4, 10], scale: 0.9, aggro: 11, loot: [{ id: 'fleisch', qty: 1, chance: 0.35 }] },
  wolf: { name: 'Waldwolf', icon: '🐺', model: 'wolf', hp: 58, dmg: 10, speed: 4.1, xp: 34, gold: [7, 15], scale: 1.0, aggro: 15, loot: [{ id: 'leder', qty: 1, chance: 0.5 }, { id: 'fleisch', qty: 1, chance: 0.6 }] },
  scorpion: { name: 'Wüstenskorpion', icon: '🦂', model: 'scorpion', hp: 68, dmg: 12, speed: 3.4, xp: 40, gold: [9, 18], scale: 1.0, aggro: 13, loot: [{ id: 'leder', qty: 1, chance: 0.3 }] },
  slime: { name: 'Moorwabbel', icon: '🫧', model: 'slime', hp: 78, dmg: 11, speed: 2.3, xp: 44, gold: [8, 16], scale: 1.0, aggro: 12, loot: [{ id: 'beere', qty: 2, chance: 0.5 }, { id: 'geisteressenz', qty: 1, chance: 0.15 }] },
  imp: { name: 'Glutimp', icon: '👹', model: 'imp', hp: 84, dmg: 15, speed: 4.4, xp: 58, gold: [12, 24], scale: 1.0, aggro: 16, loot: [{ id: 'kohle', qty: 2, chance: 0.55 }, { id: 'schwarzpulver', qty: 1, chance: 0.3 }] },
  icewolf: { name: 'Eiswolf', icon: '🐺', model: 'wolf', hp: 105, dmg: 18, speed: 4.5, xp: 72, gold: [15, 28], scale: 1.08, color: '#b9d9ee', aggro: 17, loot: [{ id: 'leder', qty: 2, chance: 0.5 }, { id: 'frostkristall', qty: 1, chance: 0.25 }] },
  pirate: { name: 'Meuterer', icon: '🏴‍☠️', model: 'humanoid', hp: 120, dmg: 19, speed: 3.8, xp: 80, gold: [20, 38], scale: 1.0, aggro: 17, loot: [{ id: 'rum', qty: 1, chance: 0.35 }, { id: 'schwarzpulver', qty: 1, chance: 0.3 }, { id: 'seil', qty: 1, chance: 0.3 }] },
  golem: { name: 'Steinwächter', icon: '🗿', model: 'golem', hp: 155, dmg: 24, speed: 2.6, xp: 100, gold: [25, 45], scale: 1.25, aggro: 15, loot: [{ id: 'stein', qty: 3, chance: 0.7 }, { id: 'kristall', qty: 1, chance: 0.25 }] },
  skeleton: { name: 'Fluchpirat', icon: '💀', model: 'skeleton', hp: 140, dmg: 22, speed: 3.7, xp: 96, gold: [22, 42], scale: 1.0, aggro: 18, loot: [{ id: 'knochen', qty: 0, chance: 0 }, { id: 'geisteressenz', qty: 1, chance: 0.3 }, { id: 'schwarzpulver', qty: 1, chance: 0.3 }] },
  krieger: { name: 'Steinwächter', icon: '🗿', model: 'golem', hp: 190, dmg: 28, speed: 2.8, xp: 130, gold: [30, 55], scale: 1.4, aggro: 16, loot: [{ id: 'titanensplitter', qty: 1, chance: 0.2 }, { id: 'eisen', qty: 2, chance: 0.5 }] },

  frostwyrm: { name: 'Frostwyrm', icon: '🐉', model: 'dragon', boss: true, hp: 760, dmg: 30, speed: 3.2, xp: 850, gold: [320, 480], scale: 1.65, aggro: 22, color: '#a8d8f0', loot: [{ id: 'frostkristall', qty: 4, chance: 1 }, { id: 'teufelsfrucht', qty: 1, chance: 0.55 }] },
  vulkan: { name: 'Vulkan-Koloss', icon: '🌋', model: 'golem', boss: true, hp: 980, dmg: 36, speed: 2.7, xp: 1100, gold: [450, 700], scale: 2.25, color: '#6b3020', glow: '#ff6a1a', aggro: 24, loot: [{ id: 'vulkankern', qty: 1, chance: 1 }, { id: 'teufelsfrucht', qty: 1, chance: 0.7 }, { id: 'flammenklinge', qty: 0, chance: 0 }] },
  hexe: { name: 'Sumpfhexe Morwen', icon: '🧙‍♀️', model: 'witch', boss: true, hp: 880, dmg: 32, speed: 3.3, xp: 950, gold: [380, 560], scale: 1.35, color: '#5f8f55', aggro: 22, loot: [{ id: 'geisteressenz', qty: 3, chance: 1 }, { id: 'sturmfrucht', qty: 1, chance: 0.55 }] },
  kristallgolem: { name: 'Kristallgolem-König', icon: '💎', model: 'golem', boss: true, hp: 1250, dmg: 40, speed: 2.8, xp: 1400, gold: [550, 800], scale: 2.4, color: '#6fd1ee', glow: '#9ef4ff', aggro: 24, loot: [{ id: 'kristall', qty: 6, chance: 1 }, { id: 'teufelsfrucht', qty: 1, chance: 0.65 }, { id: 'titanfrucht', qty: 1, chance: 0.3 }] },
  geisterkapitaen: { name: 'Geisterkapitän Morvath', icon: '👻', model: 'skeleton', boss: true, hp: 1500, dmg: 44, speed: 3.9, xp: 1800, gold: [700, 1000], scale: 1.85, color: '#8fd3c7', glow: '#7fffe6', aggro: 26, loot: [{ id: 'geisteressenz', qty: 5, chance: 1 }, { id: 'sturmfrucht', qty: 1, chance: 0.6 }] },
  titan: { name: 'Titanenwächter Atlas', icon: '🗿', model: 'golem', boss: true, hp: 2100, dmg: 52, speed: 2.9, xp: 3000, gold: [1200, 1800], scale: 2.9, color: '#77736b', glow: '#ffd56a', aggro: 28, loot: [{ id: 'titanensplitter', qty: 2, chance: 1 }, { id: 'titanfrucht', qty: 1, chance: 1 }] },
  rival: { name: 'Rivalin Kira', icon: '🏴‍☠️', model: 'humanoid', human: true, hp: 320, dmg: 22, speed: 4.7, xp: 350, gold: [80, 120], scale: 1.02, aggro: 40, color: '#7a2f45', duel: true, loot: [] }
};
delete ENEMIES.skeleton.loot[0];

// ---------------------------------------------------------------------------
// Factions
// ---------------------------------------------------------------------------
export const FACTIONS = {
  piraten: { name: 'Piratenbruderschaft', icon: '🏴‍☠️', color: '#d1495b', desc: 'Freiheit, Rum und schnelle Beute. Die Bruderschaft belohnt Mut und hasst Zollbeamte.' },
  marine: { name: 'Königliche Marine', icon: '⚓', color: '#4a9fe0', desc: 'Ordnung auf allen zwanzig Meeren. Matrosen der Marine erhalten in ihren Häfen bessere Preise.' },
  handel: { name: 'Handelsgilde', icon: '⚖️', color: '#e0a83c', desc: 'Kontore, Karawanen und faire Geschäfte – zumindest auf dem Papier.' }
};
export const START_REP = { piraten: 0, marine: 15, handel: 10 };

export const SKILLS = {
  kampf: { name: 'Kampf', icon: '⚔️' },
  holz: { name: 'Holzfällen', icon: '🪓' },
  bergbau: { name: 'Bergbau', icon: '⛏️' },
  angeln: { name: 'Angeln', icon: '🎣' },
  handwerk: { name: 'Handwerk', icon: '🔨' },
  seefahrt: { name: 'Seefahrt', icon: '🧭' },
  farmen: { name: 'Landwirtschaft', icon: '🌾' }
};

// ---------------------------------------------------------------------------
// Shops
// ---------------------------------------------------------------------------
export const SHOP_STOCK = {
  general: ['feldflasche', 'kokosnuss', 'beere', 'weizensamen', 'roher_fisch', 'heiltrank', 'seil', 'stoff', 'leder', 'schatzkarte', 'axt', 'angel', 'spitzhacke', 'kopftuch', 'leinenhemd', 'rum', 'eiltrank'],
  schmied: ['eisenschwert', 'krummsaebel', 'donnerbuechse', 'lederrüstung', 'matrosenmantel', 'stahl_axt', 'meister_spitzhacke', 'meister_angel', 'schiffsflicken', 'eisenbarren', 'stahlbarren', 'eisen', 'kohle'],
  taverne: ['gegrillter_fisch', 'fischcurry', 'gebratenes_fleisch', 'kokosnuss', 'banane', 'rum', 'feldflasche', 'heiltrank', 'eiltrank'],
  blackmarket: ['schatzkarte', 'teufelsfrucht', 'sturmfrucht', 'titanfrucht', 'grosser_heiltrank', 'titanenschwert', 'kapitaensmantel', 'admiralhut', 'gluecksbringer']
};
export const SHOP_TITLES = {
  general: { name: 'Handelskontor', icon: '⚖️', currency: 'gold', greet: 'Frische Ware direkt von den Handelsrouten!' },
  schmied: { name: 'Schmiede', icon: '⚒️', currency: 'gold', greet: 'Stahl, der hält. Was darf ich dir schmieden?' },
  taverne: { name: 'Taverne', icon: '🍻', currency: 'gold', greet: 'Setz dich, Kapitän. Hier gibt es Speis und Trank.' },
  blackmarket: { name: 'Schwarzmarkt', icon: '🕶️', currency: 'dubloons', greet: 'Keine Fragen, keine Namen. Nur Dublonen.' }
};

// ---------------------------------------------------------------------------
// Quests
// ---------------------------------------------------------------------------
export const QUESTS = {
  mq_signal: {
    title: 'Der Ruf des Meeres', type: 'main', giver: 'bjarne', xp: 80, gold: 0, dubloons: 0, rep: {},
    desc: 'Kapitän Bjarne wartet am Ende des Hafens von Port Aurora. Ohne Schiff kommst du hier nicht weg – und er hat Arbeit für einen fähigen Matrosen.',
    steps: [{ type: 'talk', target: 'bjarne', count: 1, label: 'Sprich mit Kapitän Bjarne am Südpier' }],
    rewards: { xp: 80 }, next: 'mq_planks'
  },
  mq_planks: {
    title: 'Planken für die Möwe', type: 'main', giver: 'bjarne', xp: 250, gold: 150, dubloons: 0, rep: { marine: 3 },
    desc: 'Die Möwe liegt leckgeschlagen am Pier. Sammle drei Stück Treibholz am Strand von Ankerbucht und bringe sie zu Bjarne.',
    steps: [
      { type: 'have', item: 'treibholz', count: 3, label: 'Treibholz am Strand sammeln' },
      { type: 'talk', target: 'bjarne', count: 1, label: 'Bring das Treibholz zu Kapitän Bjarne' }
    ],
    rewards: { xp: 250, gold: 150, items: [{ id: 'schatzkarte', qty: 1 }], ship: 'moewe' }, next: 'mq_nebelholm'
  },
  mq_nebelholm: {
    title: 'Das Lied im Nebel', type: 'main', giver: 'bjarne', xp: 450, gold: 300, dubloons: 2, rep: { marine: 5, handel: 3 },
    desc: 'Segle mit der Möwe nach Nebelholm. Das Runentor singt nur für jene, die drei Mondkristalle bei sich tragen.',
    steps: [
      { type: 'visit', target: 'nebelholm', count: 1, label: 'Segle nach Nebelholm' },
      { type: 'have', item: 'mondkristall', count: 3, label: 'Sammle 3 Mondkristalle' }
    ],
    rewards: { xp: 450, gold: 300, dubloons: 2, unlockRecipe: 'grosser_trank' }, next: 'mq_ceniza'
  },
  mq_ceniza: {
    title: 'Feuerprobe', type: 'main', giver: 'bjarne', xp: 950, gold: 650, dubloons: 4, rep: { marine: 6, handel: 4 },
    desc: 'Auf Isla Ceniza erwacht der Vulkan-Koloss. Besiege ihn im Krater und sichere seinen glühenden Kern.',
    steps: [
      { type: 'visit', target: 'isla-ceniza', count: 1, label: 'Segle nach Isla Ceniza' },
      { type: 'kill', target: 'vulkan', count: 1, label: 'Besiege den Vulkan-Koloss' },
      { type: 'have', item: 'vulkankern', count: 1, label: 'Vulkankern einsammeln' }
    ],
    rewards: { xp: 950, gold: 650, dubloons: 4, unlockRecipe: 'flammenklinge', items: [{ id: 'schiffsflicken', qty: 3 }] }, next: 'mq_titan'
  },
  mq_titan: {
    title: 'Die Titanenkrone', type: 'main', giver: 'bjarne', xp: 3000, gold: 2500, dubloons: 10, rubies: 5, rep: { marine: 15, handel: 10, piraten: 5 }, title: 'König der Meere',
    desc: 'Die letzte Krone ruht auf Titanenkrone. Sammle drei Titanensplitter, besiege Titanenwächter Atlas und kehre als Legende zu Bjarne zurück.',
    steps: [
      { type: 'visit', target: 'titanenkrone', count: 1, label: 'Finde Titanenkrone' },
      { type: 'have', item: 'titanensplitter', count: 3, label: 'Sammle 3 Titanensplitter' },
      { type: 'kill', target: 'titan', count: 1, label: 'Besiege Titanenwächter Atlas' },
      { type: 'talk', target: 'bjarne', count: 1, label: 'Kehre zu Kapitän Bjarne zurück' }
    ],
    rewards: { xp: 3000, gold: 2500, dubloons: 10, rubies: 5, unlockRecipe: 'titanenschwert', items: [{ id: 'titanfrucht', qty: 1 }] }
  },

  sq_tavern: {
    title: 'Mara’s Vorrat', type: 'side', giver: 'mara', xp: 140, gold: 90, rep: { handel: 3 }, level: 1,
    desc: 'Mara, die Wirtin der Taverne „Zum Roten Kraken“, braucht frische Kokosnüsse und Waldbeeren für ihre Küche.',
    steps: [
      { type: 'have', item: 'kokosnuss', count: 4, label: '4 Kokosnüsse sammeln' },
      { type: 'have', item: 'beere', count: 3, label: '3 Waldbeeren sammeln' },
      { type: 'talk', target: 'mara', count: 1, label: 'Belieferung zu Mara bringen' }
    ],
    rewards: { xp: 140, gold: 90, items: [{ id: 'fischcurry', qty: 2 }, { id: 'feldflasche', qty: 2 }], take: [{ id: 'kokosnuss', qty: 4 }, { id: 'beere', qty: 3 }] }
  },
  sq_smith: {
    title: 'Brunos Erz', type: 'side', giver: 'bruno', xp: 180, gold: 140, rep: { handel: 3 }, level: 1,
    desc: 'Schmied Bruno will wissen, ob du das Handwerk ernst nimmst. Schürfe fünf Eisenerz aus Felsen – am besten mit einer Spitzhacke.',
    steps: [{ type: 'gather', target: 'eisen', count: 5, label: '5 Eisenerz abbauen' }],
    rewards: { xp: 180, gold: 140, items: [{ id: 'eisenbarren', qty: 2 }, { id: 'kohle', qty: 2 }], unlockRecipe: 'eiltrank' }
  },
  sq_trade: {
    title: 'Hendriks Handelsware', type: 'side', giver: 'hendrik', xp: 120, gold: 110, rep: { handel: 4 }, level: 1,
    desc: 'Hendrik vom Handelskontor sucht vier fangfrische Fische für seine Kunden.',
    steps: [
      { type: 'have', item: 'roher_fisch', count: 4, label: '4 rohe Fische besorgen' },
      { type: 'talk', target: 'hendrik', count: 1, label: 'Ware bei Hendrik abliefern' }
    ],
    rewards: { xp: 120, gold: 110, items: [{ id: 'heiltrank', qty: 2 }, { id: 'feldflasche', qty: 2 }], take: [{ id: 'roher_fisch', qty: 4 }] }
  },
  sq_crabs: {
    title: 'Krabbenplage', type: 'side', giver: 'edda', xp: 100, gold: 80, rep: { marine: 3 }, level: 1,
    desc: 'Hafenmeisterin Edda hat genug von den Krabben, die den Pier belagern. Erlege fünf Strandkrabben.',
    steps: [{ type: 'kill', target: 'crab', count: 5, label: '5 Strandkrabben erlegen' }],
    rewards: { xp: 100, gold: 80, items: [{ id: 'seil', qty: 2 }] }
  },
  sq_ole: {
    title: 'Oles Meisterstück', type: 'side', giver: 'ole', xp: 260, gold: 240, dubloons: 1, rep: { handel: 5, marine: 2 }, level: 2,
    desc: 'Schiffbauer Ole braucht Material für die nächste Werftcharge: zehn Bauholz und acht Eisenerz.',
    steps: [
      { type: 'have', item: 'holz', count: 10, label: '10 Bauholz liefern' },
      { type: 'have', item: 'eisen', count: 8, label: '8 Eisenerz liefern' },
      { type: 'talk', target: 'ole', count: 1, label: 'Material zu Ole bringen' }
    ],
    rewards: { xp: 260, gold: 240, dubloons: 1, items: [{ id: 'schiffsflicken', qty: 2 }], take: [{ id: 'holz', qty: 10 }, { id: 'eisen', qty: 8 }], unlockRecipe: 'meister_angel' }
  },
  sq_lighthouse: {
    title: 'Licht für Aurora', type: 'side', giver: 'lukas', xp: 90, gold: 60, rep: { marine: 2 }, level: 1,
    desc: 'Leuchtturmwärter Lukas presst Kokosöl für das Ewige Licht. Bringe ihm drei Kokosnüsse.',
    steps: [
      { type: 'have', item: 'kokosnuss', count: 3, label: '3 Kokosnüsse sammeln' },
      { type: 'talk', target: 'lukas', count: 1, label: 'Lukas am Leuchtturm besuchen' }
    ],
    rewards: { xp: 90, gold: 60, items: [{ id: 'schatzkarte', qty: 1 }], take: [{ id: 'kokosnuss', qty: 3 }] }
  },
  sq_arena: {
    title: 'Duell der Kapitäne', type: 'side', giver: 'kira', xp: 300, gold: 0, dubloons: 3, rep: { piraten: 6 }, level: 2,
    desc: 'Rivalin Kira fordert dich zu einem Ehren-Duell auf dem Platz von Port Aurora. Gewinne und sichere dir Dublonen und den Respekt der Freibeuter.',
    steps: [
      { type: 'talk', target: 'kira', count: 1, label: 'Kira zum Duell herausfordern' },
      { type: 'kill', target: 'rival', count: 1, label: 'Rivalin Kira im Duell besiegen' }
    ],
    rewards: { xp: 300, dubloons: 3, rep: { piraten: 6 }, items: [{ id: 'grosser_heiltrank', qty: 1 }] }
  },
  sq_smuggler: {
    title: 'Des Schmugglers Fracht', type: 'side', giver: 'vex', xp: 320, gold: 200, rubies: 2, rep: { piraten: 5 }, level: 3,
    desc: 'Schmugglerin Vex auf Tortuga Nova zahlt in Rubinen für eine Schatzkarte – je weniger Fragen, desto besser.',
    steps: [
      { type: 'have', item: 'schatzkarte', count: 1, label: 'Eine Schatzkarte besorgen' },
      { type: 'talk', target: 'vex', count: 1, label: 'Schatzkarte zu Vex bringen' }
    ],
    rewards: { xp: 320, gold: 200, rubies: 2, items: [{ id: 'grosser_heiltrank', qty: 2 }], take: [{ id: 'schatzkarte', qty: 1 }] }
  }
};

// One harbor contract per island: hunt the local threat and report back.
for (const isl of ISLANDS) {
  const en = ENEMIES[isl.enemyType];
  const faction = ['marine', 'handel', 'piraten'][isl.seed % 3];
  const id = `contract_${isl.id}`;
  QUESTS[id] = {
    title: `Inselvertrag: ${isl.name}`, type: 'contract', giver: `harbor_${isl.id}`, island: isl.id,
    xp: 130 + isl.danger * 45, gold: 110 + isl.danger * 40, dubloons: 1, rep: { [faction]: 3 + isl.danger },
    desc: `Hafenmeister von ${isl.harbor} sucht fähige Klingen gegen die ${en.name}-Plage auf ${isl.name}. Erlege vier davon und melde dich zurück.`,
    steps: [
      { type: 'kill', target: isl.enemyType, count: 4, label: `4× ${en.name} auf ${isl.name} besiegen` },
      { type: 'talk', target: `harbor_${isl.id}`, count: 1, label: `Bei Hafenmeister ${isl.harbor} melden` }
    ],
    rewards: { xp: 130 + isl.danger * 45, gold: 110 + isl.danger * 40, dubloons: 1, items: [{ id: 'feldflasche', qty: 1 }] }
  };
}

export const DIALOGS = {
  bjarne: [
    'Ah, eine frische Landratte! Willkommen in Port Aurora. Die Möwe liegt leck am Südpier – drei Stück Treibholz und sie schwimmt wieder.',
    'Die Möwe ist dein! Sie ist klein, aber sie bringt dich auf jede der zwanzig Inseln. Als Nächstes: Nebelholm im Nordwesten. Dort wartet das Lied im Nebel.',
    'Hervorragend! Der Vulkan-Koloss ist gefallen. Die Flammenklinge wartet in der Schmiede auf dich. Nun bleibt nur noch die Titanenkrone im äußersten Westen.',
    'Du hast Atlas bezwungen? Dann bist du wahrhaftig der König der Meere. Der Ozean wird deinen Namen noch in hundert Jahren singen.'
  ],
  mara: ['Herein, Matrose! Die See macht hungrig. Ich hätte gern vier Kokosnüsse und drei Waldbeeren für meine Küche.', 'Danke! Davon koche ich dir den besten Fischcurry der sieben Meere.'],
  bruno: ['Feuer und Stahl, das ist mein Leben. Bring mir fünf Eisenerz aus den Felsen, dann zeige ich dir einen Kniff für Eiltrank.', 'Gute Arbeit! Der Eiltrank ist ab jetzt am Lagerfeuer für dich freigeschaltet.'],
  hendrik: ['Schöne Waren, faire Preise! Wenn du vier fangfrische Fische bringst, gebe ich dir Tränke und Proviant.', 'Perfekte Ware! Hier ist deine Bezahlung.'],
  ole: ['Die Möwe ist ein Anfang, aber die Sturmvogel, die Königin der Gezeiten und der Koloss sind wahre Schiffe. Bring Material, dann reden wir.', 'Das Holz riecht nach Abenteuer. Die Werft sagt danke!'],
  edda: ['Willkommen in Port Aurora. Die Krabben werden immer frecher. Fünf weniger, und ich lasse mir etwas einfallen.'],
  lukas: ['Siehst du das Licht? Es brennt seit zweihundert Jahren. Für das Öl brauche ich Kokosnüsse – drei Stück genügen.', 'Ah, das duftet! Möge dein Weg stets hell erleuchtet sein.'],
  kira: ['Du willst dich mit mir messen? Gut. Ein ehrliches Duell, Waffe gegen Waffe. Wer zuerst am Boden liegt, zahlt die Dublonen.', 'Respekt, Kapitän. Du hast dir deine Dublonen redlich verdient.'],
  vex: ['Pssst. Nicht so laut. Ich kaufe Schatzkarten – zwei Rubine das Stück. Fragen kosten Aufpreis.', 'Saubere Arbeit. Hier sind deine Rubine.']
};
