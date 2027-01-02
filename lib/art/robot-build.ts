/**
 * The robot you build (docs/specs/drive-robot-builder.md): what can be chosen, and the choice kept on
 * this device. Pure: the parts themselves are in components/robots and components/mothership, and
 * components/robot-builder/body.ts puts them together. A new part is a line here, under its own id.
 */

import { nearest } from './nearest';

interface Option {
  id: string;
  name: string;
}
const options = <const T extends readonly Option[]>(list: T) => list;

/** Who it is: a robot, or one of the blue aliens of the game (docs/specs/drive-blue-aliens.md) in the same
 * clothes. Asked 2026-12-31: "Show me robot creator. With aliens in it". */
export const KINDS = options([
  { id: 'robot', name: 'Robot' },
  { id: 'quiff', name: 'Quiff' },
  { id: 'finring', name: 'Fin ears' },
  { id: 'veil', name: 'Veils' },
  { id: 'twin', name: 'Dog ears' },
  { id: 'pine', name: 'Pineapple' },
  { id: 'roots', name: 'Roots' },
  { id: 'trio', name: 'One eye' },
  { id: 'goblin', name: 'Long ears' },
]);
export type AlienKind = Exclude<(typeof KINDS)[number]['id'], 'robot'>;
export const ALIEN_KINDS = KINDS.filter(
  (k): k is (typeof KINDS)[number] & { id: AlienKind } => k.id !== 'robot',
);
/** The colours of `SKINS` in components/aliens/looks.ts. */
export const ALIEN_SKINS = options([
  { id: 'deep', name: 'Deep blue', hex: '#2f6fc0' },
  { id: 'sky', name: 'Sky blue', hex: '#4aa0d4' },
  { id: 'royal', name: 'Royal blue', hex: '#4a6ad0' },
  { id: 'sea', name: 'Sea blue', hex: '#2a94a4' },
  { id: 'violet', name: 'Violet', hex: '#6a62cc' },
  { id: 'red', name: 'Red', hex: '#c8443c' },
  { id: 'brick', name: 'Brick red', hex: '#c0503a' },
]);
type AlienSkin = (typeof ALIEN_SKINS)[number]['id'];
/** The skin each of them has in the game. */
export const OWN_SKIN: Record<AlienKind, AlienSkin> = {
  quiff: 'deep',
  finring: 'sea',
  veil: 'red',
  twin: 'sky',
  pine: 'royal',
  roots: 'brick',
  trio: 'violet',
  goblin: 'deep',
};
export const ALIEN_SHADES = options([
  { id: 'none', name: 'No glasses' },
  { id: 'surf', name: 'Black sunglasses' },
  { id: 'speed', name: 'Speed glasses' },
  { id: 'weld', name: 'Welding goggles' },
]);

export const HEADS = options([
  { id: 'hammer', name: 'Hammer' },
  { id: 'crate', name: 'Crate' },
  { id: 'block', name: 'Block' },
  { id: 'anvil', name: 'Anvil' },
  { id: 'bell', name: 'Bell' },
  { id: 'boiler', name: 'Boiler' },
  { id: 'hound', name: 'Hound' },
  { id: 'lantern', name: 'Pan lid' },
  { id: 'cage', name: 'Birdcage' },
  { id: 'parted', name: 'Parted' },
  { id: 'mask', name: 'Mask' },
  { id: 'bulldog', name: 'Bulldog chin' },
  { id: 'dropjaw', name: 'Hanging jaw' },
  { id: 'snout', name: 'Snout' },
  { id: 'plough', name: 'Plough' },
  { id: 'tin', name: 'Opening tin' },
  { id: 'helm', name: 'Helm' },
  { id: 'rails', name: 'Rails' },
  { id: 'beamed', name: 'Beam' },
  { id: 'bulb', name: 'Light bulb' },
  { id: 'valve', name: 'Amplifier tube' },
]);
/** These heads are a mouth by their own shape, so no mouth is put on them. */
export const MOUTHED: readonly string[] = ['bulldog', 'dropjaw', 'snout', 'plough', 'tin'];
/** These heads are only a lamp, with nothing else on them. */
export const isLamp = (head: string): head is 'bulb' | 'valve' =>
  head === 'bulb' || head === 'valve';
export const SIZES = options([
  { id: 'whole', name: 'Whole head' },
  { id: 'short', name: 'Small, no lower part' },
]);
/** Left out, because Vikash does not want them: the two slanted slots, the cracked face, and the pairs of
 * eyes that look out sideways. */
export const EYES = options([
  { id: 'lone', name: 'One glass eye' },
  { id: 'straight', name: 'Two glass eyes' },
  { id: 'neon', name: 'Neon eye' },
  { id: 'neonDouble', name: 'Neon eye, two rings' },
  { id: 'neonPair', name: 'Two neon eyes' },
  { id: 'neonDoublePair', name: 'Two, with two rings' },
  { id: 'specs', name: 'Goggles' },
  { id: 'three', name: 'Three in a row' },
  { id: 'lozenge', name: 'Long eye' },
  { id: 'glass', name: 'Black glass' },
  { id: 'bubble', name: 'Bubble' },
  { id: 'turret', name: 'Three lenses' },
  { id: 'scope', name: 'Scope' },
  { id: 'slot', name: 'Slot' },
  { id: 'neonBar', name: 'Bar of light' },
  { id: 'lines', name: 'Two lines' },
  { id: 'shutters', name: 'Shutters' },
  { id: 'gauge', name: 'Gauge' },
  { id: 'bulbs', name: 'Bulbs' },
  { id: 'grille', name: 'Grille' },
]);
export const EARS = options([
  { id: 'shell', name: 'Shell' },
  { id: 'dome', name: 'Dome' },
  { id: 'pebble', name: 'Pebble' },
  { id: 'cushion', name: 'Cushion' },
  { id: 'cups', name: 'Headphones' },
  { id: 'speaker', name: 'Speakers' },
  { id: 'turbine', name: 'Turbines' },
  { id: 'gears', name: 'Gears' },
  { id: 'reel', name: 'Tape reels' },
  { id: 'dish', name: 'Dishes' },
  { id: 'drum', name: 'Drums' },
  { id: 'wings', name: 'Wings' },
  { id: 'exhaust', name: 'Exhausts' },
  { id: 'none', name: 'None' },
]);
export const MOUTHS = options([
  { id: 'none', name: 'None' },
  { id: 'voice', name: 'Voice lights' },
  { id: 'teeth', name: 'Square teeth' },
  { id: 'gold', name: 'Gold teeth' },
  { id: 'vents', name: 'Lorry vents' },
  { id: 'shutter', name: 'Rolled shutter' },
  { id: 'radio', name: 'Round radio' },
  { id: 'bumper', name: 'Bumper' },
  { id: 'cans', name: 'Breathing cans' },
  { id: 'pistons', name: 'Piston chin' },
  { id: 'muzzle', name: 'Muzzle' },
  { id: 'scoop', name: 'Digger jaw' },
  { id: 'organ', name: 'Organ pipes' },
  { id: 'mic', name: 'Microphone' },
  { id: 'hose', name: 'Hose' },
  { id: 'patch', name: 'Riveted plate' },
]);
export const TOPS = options([
  { id: 'none', name: 'None' },
  { id: 'antennas', name: 'Antennas' },
  { id: 'brush', name: 'Sand crest' },
  { id: 'brownBrush', name: 'Brown crest' },
  { id: 'redBrush', name: 'Red crest' },
  { id: 'mast', name: 'Mast' },
  { id: 'comb', name: 'Fins' },
  { id: 'cogs', name: 'Cogs' },
  { id: 'radar', name: 'Radar' },
  { id: 'stacks', name: 'Chimneys' },
  { id: 'jar', name: 'Glass jar' },
  { id: 'spark', name: 'Spark' },
  { id: 'bulb', name: 'Light bulb' },
  { id: 'valve', name: 'Amplifier tube' },
  { id: 'empty', name: 'Glass dome' },
  { id: 'brain', name: 'Brain in glass' },
  { id: 'frog', name: 'Frog in glass' },
]);
export const CHESTS = options([
  { id: 'crate', name: 'Square' },
  { id: 'shield', name: 'Shield' },
  { id: 'grille', name: 'Grille' },
  { id: 'bands', name: 'Bands' },
  { id: 'pistons', name: 'Pistons' },
  { id: 'plates', name: 'Plates' },
  { id: 'keel', name: 'Keel' },
  { id: 'drum', name: 'Drum' },
  { id: 'pebble', name: 'Pebble' },
  { id: 'wedge', name: 'Wedge' },
  { id: 'coin', name: 'Coin' },
  { id: 'motor', name: 'Motor' },
  { id: 'beetle', name: 'Beetle' },
  { id: 'twin', name: 'Twin' },
  { id: 'tortoise', name: 'Tortoise' },
  { id: 'lit', name: 'Chest lamp' },
]);
export const BUILDS = options([
  { id: 'slim', name: 'Slim' },
  { id: 'classic', name: 'Classic' },
  { id: 'big', name: 'Big' },
]);
export const ARMS = options([
  { id: 'pistons', name: 'Pistons' },
  { id: 'shield', name: 'Round shoulders' },
  { id: 'grille', name: 'Grille' },
  { id: 'bands', name: 'Bands' },
]);
export const FOREARMS = options([
  { id: 'paint', name: 'Painted' },
  { id: 'metal', name: 'Bare metal' },
]);
export const COATS = options([
  { id: 'none', name: 'No jacket' },
  { id: 'captain', name: 'Long coat' },
  { id: 'pilot', name: 'Pilot jacket' },
  { id: 'poncho', name: 'Poncho' },
  { id: 'rider', name: 'Rider suit' },
  { id: 'biker-road', name: 'Biker jacket' },
  { id: 'biker-racer', name: 'Racer jacket' },
  { id: 'biker-gilet', name: 'Leather gilet' },
  { id: 'biker-studded', name: 'Studded gilet' },
  { id: 'biker-denim', name: 'Denim jacket' },
  { id: 'biker-cutoff', name: 'Denim cut-off' },
  { id: 'army-greatcoat', name: 'Greatcoat' },
  { id: 'army-field', name: 'Field shirt' },
  { id: 'army-padded', name: 'Padded jacket' },
  { id: 'army-parade', name: 'Officer jacket' },
  { id: 'army-polar', name: 'Heated coat' },
  { id: 'army-orbit', name: 'Pressure suit' },
  { id: 'army-iron', name: 'Plated armour' },
  { id: 'army-redline', name: 'Red line coat' },
  { id: 'army-sheepskin', name: 'Sheepskin coat' },
  { id: 'army-bear', name: 'Bear coat' },
  { id: 'army-wolf', name: 'Wolf coat' },
  { id: 'army-icebear', name: 'Ice bear jacket' },
  { id: 'army-sable', name: 'Sable coat' },
  { id: 'army-cosmonaut', name: 'Cosmonaut suit' },
  { id: 'army-labcoat', name: 'Lab coat' },
  { id: 'army-chemist', name: 'Chemist apron' },
  { id: 'groovy-daisy', name: 'Daisy shirt' },
  { id: 'groovy-swirl', name: 'Tie-dye shirt' },
  { id: 'groovy-waves', name: 'Wave shirt' },
  { id: 'groovy-vine', name: 'Stitched shirt' },
  { id: 'groovy-suede', name: 'Fringed suede' },
  { id: 'groovy-sheepskin', name: 'Sheepskin gilet' },
]);
/** The Dust Riders' sign, on the back of a biker's jacket. */
export const SIGNS = options([
  { id: 'none', name: 'No sign' },
  { id: 'riders', name: 'Dust Riders' },
]);
/** A big red star in old paint: on the robot itself, or on the back of what it wears. */
export const STARS = options([
  { id: 'none', name: 'No star' },
  { id: 'chest', name: 'On the chest' },
  { id: 'back', name: 'On the back' },
]);
/** The sleeves of a biker's jacket or a field shirt. */
export const CUFFS = options([
  { id: 'long', name: 'Down to the hands' },
  { id: 'rolled', name: 'Rolled up' },
]);
export const DYES = options([
  { id: 'burgundy', name: 'Burgundy', hex: '#5a2a26' },
  { id: 'tan', name: 'Tan', hex: '#8a5a30' },
  { id: 'sand', name: 'Sand', hex: '#a98d68' },
  { id: 'brown', name: 'Dark brown', hex: '#4a3a2c' },
  { id: 'moss', name: 'Moss', hex: '#55583c' },
  { id: 'ochre', name: 'Ochre', hex: '#b27d22' },
]);
export const TROUSER_CUTS = options([
  { id: 'straight', name: 'Loose' },
  { id: 'boots', name: 'In boots, knee pads' },
  { id: 'biker', name: 'Tall black boots' },
  { id: 'army', name: "Soldier's boots" },
  { id: 'space', name: 'Space boots' },
  { id: 'flared', name: 'Bell bottoms' },
  { id: 'thin', name: 'Thin metal legs' },
]);
export const PADS = options([
  { id: 'none', name: 'No pads' },
  { id: 'paint', name: 'Painted ovals' },
  { id: 'leather', name: 'Leather ovals' },
]);
export const TROUSER_CLOTHS = options([
  { id: 'sand', name: 'Sand' },
  { id: 'ochre', name: 'Checked' },
  { id: 'dark', name: 'Dark brown' },
  { id: 'striped', name: 'Red stripes' },
  { id: 'leader', name: 'Burgundy' },
  { id: 'leather', name: 'Black leather' },
  { id: 'jeans', name: 'Jeans' },
  { id: 'khaki', name: 'Khaki' },
  { id: 'officer', name: 'Dark, red stripe' },
  { id: 'canvas', name: 'Pale canvas' },
  { id: 'fieldgrey', name: 'Grey-green' },
  { id: 'signal', name: 'Faded orange' },
  { id: 'tobacco', name: 'Tobacco corduroy' },
  { id: 'plum', name: 'Plum corduroy' },
]);
/** The cut of each: CAPES in components/robots/cape.ts. */
export const CAPE_KINDS = options([
  { id: 'cape', name: 'Long cape' },
  { id: 'halfcape', name: 'Short cape' },
  { id: 'sidecape', name: 'One shoulder' },
  { id: 'splitcape', name: 'Two tails' },
  { id: 'torncape', name: 'Torn cape' },
  { id: 'greatcape', name: 'Great cape' },
  { id: 'hoodcape', name: 'Cape with a hood' },
  { id: 'stripedcape', name: 'Striped cape' },
]);
/** What he carries on his back, capes left out: the bottles are the first chrome robot's (lantern-suit.ts). */
const GEAR = options([
  { id: 'none', name: 'Nothing' },
  { id: 'bottles', name: 'Oxygen bottles' },
  { id: 'slim', name: 'Two slim bottles' },
  { id: 'single', name: 'One slim bottle' },
  { id: 'small', name: 'Two small bottles' },
  { id: 'slung', name: 'Bottle across' },
  { id: 'trio', name: 'Three tanks' },
  { id: 'jets', name: 'Twin jetpack' },
  { id: 'rocket', name: 'Rocket' },
  { id: 'wings', name: 'Wing pack' },
  { id: 'bundle', name: "Traveller's bundle" },
  { id: 'rucksack', name: 'Leather rucksack' },
  { id: 'radio', name: 'Field radio' },
  { id: 'miners', name: "Miner's frame" },
  { id: 'mapcase', name: 'Map case' },
  { id: 'air', name: 'Old air bottles' },
]);
export const BACKS = options([...GEAR, ...CAPE_KINDS]);
/** The two places to choose from; a cape and a pack never go together. */
export const PACK_CHOICES = GEAR;
export const CAPE_CHOICES = options([{ id: 'none', name: 'No cape' }, ...CAPE_KINDS]);
const HATS = options([
  { id: 'goggles', name: 'Goggles hat' },
  { id: 'flat', name: 'Cowboy hat' },
  { id: 'drover', name: 'Wide canyon hat' },
  { id: 'teeth', name: 'Crocodile hat' },
  { id: 'jungle', name: 'Jungle hat' },
  { id: 'steel', name: 'Army helmet' },
  { id: 'miner', name: 'Miner helmet' },
  { id: 'peaked', name: 'Officer cap' },
  { id: 'side', name: 'Soldier cap' },
  { id: 'budenovka', name: 'Star cap' },
  { id: 'ushanka', name: 'Fur hat' },
]);
/** What he wears over his head: one thing at a time, so nothing ever goes through a hat. */
export const BUBBLES = options([
  { id: 'none', name: 'Nothing' },
  ...HATS,
  { id: 'hood', name: 'Hood' },
  { id: 'racer', name: 'Racer helmet' },
  { id: 'rider', name: 'Rider helmet' },
  { id: 'space', name: 'Space helmet' },
  { id: 'glass', name: 'Glass bubble' },
]);
/** How a hat is worn (components/robots/hats.ts has how far); left and right as you see it from in front. */
export const HAT_TILTS = options([
  { id: 'loose', name: 'Loose' },
  { id: 'left', name: 'To the left' },
  { id: 'right', name: 'To the right' },
  { id: 'back', name: 'Pushed back' },
  { id: 'straight', name: 'Straight' },
]);
export const FINISHES = options([
  { id: 'old', name: 'Old paint' },
  { id: 'bare', name: 'Bare metal' },
  { id: 'chrome', name: 'Chrome' },
]);
export const TRIMS = options([
  { id: 'copper', name: 'Copper', hex: '#a9743f' },
  { id: 'brass', name: 'Brass', hex: '#c08f3c' },
  { id: 'steel', name: 'Steel', hex: '#8a847c' },
  { id: 'iron', name: 'Black iron', hex: '#3b332d' },
]);
export const LIGHTS = options([
  { id: 'orange', name: 'Orange', hex: '#ff5a12' },
  { id: 'red', name: 'Red', hex: '#ff1c0a' },
  { id: 'gold', name: 'Gold', hex: '#ffb040' },
  { id: 'blue', name: 'Blue', hex: '#3aa0ff' },
  { id: 'off', name: 'Off', hex: null },
]);
export const PLACES = options([
  // Until 2026-12-27 a day on Mars was called 'day' and was where everybody began; whoever kept a robot
  // there begins at the drawing now.
  { id: 'drawing', name: 'Drawing' },
  { id: 'mars', name: 'Day on Mars' },
  { id: 'evening', name: 'Evening on Mars' },
  { id: 'orbit', name: 'In orbit' },
  { id: 'plain', name: 'Plain sand' },
]);

/** The paints in the pots. Any other colour can be mixed too. */
export const PAINTS = [
  { name: 'Ochre', hex: '#ab7426' },
  { name: 'Yellow', hex: '#c79a2e' },
  { name: 'Cream', hex: '#cfc4ac' },
  { name: 'Green', hex: '#5d7a68' },
  { name: 'Oxide red', hex: '#8a3a26' },
  { name: 'Burgundy', hex: '#5e332a' },
  { name: 'Burnt orange', hex: '#b5541f' },
  { name: 'Petrol', hex: '#2f5a63' },
  { name: 'Sky', hex: '#7f9fa6' },
  { name: 'Sand', hex: '#a98a62' },
  { name: 'Brown', hex: '#4a3a2c' },
  { name: 'Soot', hex: '#2b2522' },
] as const;

/** Every choice that is one of a list. */
const LISTS = {
  kind: KINDS,
  skin: ALIEN_SKINS,
  shades: ALIEN_SHADES,
  head: HEADS,
  size: SIZES,
  eyes: EYES,
  ears: EARS,
  mouth: MOUTHS,
  top: TOPS,
  chest: CHESTS,
  build: BUILDS,
  arms: ARMS,
  forearms: FOREARMS,
  coat: COATS,
  dye: DYES,
  sign: SIGNS,
  star: STARS,
  cuffs: CUFFS,
  cut: TROUSER_CUTS,
  cloth: TROUSER_CLOTHS,
  pads: PADS,
  back: BACKS,
  capeDye: DYES,
  bubble: BUBBLES,
  tilt: HAT_TILTS,
  finish: FINISHES,
  trim: TRIMS,
  light: LIGHTS,
  place: PLACES,
} as const;
type Lists = typeof LISTS;
export type RobotBuild = { [K in keyof Lists]: Lists[K][number]['id'] } & {
  /** The paint on most of it, and on the rest of it (#rrggbb). */
  main: string;
  second: string;
};

/** The first one you see: Vikash's main robot, faded ochre with one glass eye and a round chest. */
export const DEFAULT_BUILD: RobotBuild = {
  kind: 'robot',
  skin: 'deep',
  shades: 'none',
  head: 'block',
  size: 'whole',
  eyes: 'lone',
  ears: 'dome',
  mouth: 'none',
  top: 'none',
  chest: 'shield',
  build: 'classic',
  arms: 'shield',
  forearms: 'paint',
  coat: 'none',
  dye: 'burgundy',
  sign: 'none',
  star: 'none',
  cuffs: 'long',
  cut: 'thin',
  cloth: 'dark',
  pads: 'paint',
  back: 'none',
  capeDye: 'burgundy',
  bubble: 'none',
  tilt: 'loose',
  finish: 'old',
  trim: 'copper',
  light: 'orange',
  place: 'drawing',
  main: '#a5772c',
  second: '#4a3a2c',
};
/** What the others share: trousers, and no pads. */
const PLAIN: RobotBuild = {
  ...DEFAULT_BUILD,
  build: 'slim',
  arms: 'pistons',
  cut: 'straight',
  pads: 'none',
};

/** Ready-made robots to start from. They keep the place you are in; an `id` never changes. */
export const STARTS: { id: string; name: string; build: Omit<RobotBuild, 'place'> }[] = [
  { id: 'ochre', name: 'Ochre', build: DEFAULT_BUILD },
  // The first main character, all chrome, on the body of today (asked 2026-12-27).
  {
    id: 'chrome',
    name: 'Chrome',
    build: {
      ...DEFAULT_BUILD,
      chest: 'lit',
      bubble: 'space',
      back: 'bottles',
      finish: 'chrome',
      trim: 'steel',
      light: 'gold',
      main: '#b9b5ae',
      second: '#2b2522',
    },
  },
  // His second choice: the yellow one in the long red coat.
  {
    id: 'red-coat',
    name: 'Red Coat',
    build: {
      ...DEFAULT_BUILD,
      head: 'crate',
      eyes: 'lines',
      ears: 'cushion',
      chest: 'crate',
      coat: 'captain',
      arms: 'pistons',
      second: '#b9aa88',
    },
  },
  {
    id: 'hammerhead',
    name: 'Hammerhead',
    build: {
      ...PLAIN,
      head: 'hammer',
      ears: 'shell',
      chest: 'crate',
      cut: 'boots',
      second: '#cfc4ac',
    },
  },
  {
    id: 'red-cap',
    name: 'Red Cap',
    build: {
      ...PLAIN,
      eyes: 'straight',
      chest: 'crate',
      build: 'classic',
      forearms: 'metal',
      coat: 'poncho',
      dye: 'sand',
      cut: 'boots',
      cloth: 'striped',
      main: '#cfc4ac',
      second: '#5e332a',
    },
  },
  {
    id: 'captain',
    name: 'Captain',
    build: {
      ...PLAIN,
      head: 'crate',
      eyes: 'lozenge',
      ears: 'dome',
      chest: 'crate',
      build: 'classic',
      forearms: 'metal',
      coat: 'captain',
      cut: 'boots',
      cloth: 'ochre',
      main: '#5d7a68',
      second: '#c79a2e',
    },
  },
  {
    id: 'pilot',
    name: 'Pilot',
    build: {
      ...PLAIN,
      head: 'bell',
      eyes: 'glass',
      ears: 'cups',
      top: 'brush',
      chest: 'bands',
      arms: 'bands',
      coat: 'pilot',
      dye: 'tan',
      cloth: 'sand',
      main: '#a98a62',
      second: '#5e332a',
    },
  },
  {
    id: 'rider',
    name: 'Rider',
    build: {
      ...PLAIN,
      build: 'classic',
      coat: 'rider',
      dye: 'ochre',
      bubble: 'rider',
      trim: 'steel',
      main: '#b87a1e',
      second: '#2b2522',
    },
  },
  {
    id: 'gunslinger',
    name: 'Gunslinger',
    build: {
      ...PLAIN,
      ears: 'cushion',
      chest: 'crate',
      forearms: 'metal',
      coat: 'poncho',
      dye: 'brown',
      cut: 'boots',
      cloth: 'striped',
      bubble: 'goggles',
      main: '#a98a62',
      second: '#5e332a',
    },
  },
  {
    id: 'soldier',
    name: 'Soldier',
    build: {
      ...PLAIN,
      head: 'crate',
      eyes: 'straight',
      ears: 'pebble',
      chest: 'plates',
      build: 'big',
      arms: 'shield',
      cut: 'boots',
      cloth: 'dark',
      bubble: 'steel',
      main: '#6b6a45',
      second: '#33291c',
    },
  },
  {
    id: 'cosmonaut',
    name: 'Cosmonaut',
    build: {
      ...PLAIN,
      head: 'bell',
      eyes: 'glass',
      build: 'classic',
      arms: 'shield',
      cut: 'boots',
      cloth: 'sand',
      back: 'bottles',
      bubble: 'glass',
      trim: 'steel',
      main: '#cfc4ac',
      second: '#b5541f',
    },
  },
  {
    id: 'bulldog',
    name: 'Bulldog',
    build: {
      ...PLAIN,
      head: 'anvil',
      ears: 'speaker',
      mouth: 'muzzle',
      build: 'big',
      arms: 'shield',
      forearms: 'metal',
      cloth: 'leader',
      back: 'jets',
      trim: 'steel',
      main: '#8a3a26',
      second: '#2b2522',
    },
  },
  {
    id: 'biker',
    name: 'Biker',
    build: {
      ...PLAIN,
      build: 'classic',
      arms: 'shield',
      coat: 'biker-road',
      sign: 'riders',
      cut: 'biker',
      cloth: 'leather',
      trim: 'steel',
    },
  },
  // A guest of the jazz bars (asked 2026-12-29).
  {
    id: 'groovy',
    name: 'Groovy',
    build: {
      ...PLAIN,
      build: 'classic',
      arms: 'shield',
      coat: 'groovy-suede',
      cut: 'flared',
      cloth: 'jeans',
      bubble: 'drover',
    },
  },
];

/** An alien dressed: flesh needs trousers and boots, where a robot can go on thin metal legs. */
const alien = (
  kind: AlienKind,
  name: string,
  wears: Partial<RobotBuild>,
): (typeof STARTS)[number] => ({
  id: `alien-${kind}`,
  name,
  build: { ...PLAIN, build: 'classic', cut: 'boots', kind, skin: OWN_SKIN[kind], ...wears },
});
/** Ready-made aliens, dressed as the ones you meet in the game. */
export const ALIEN_STARTS = [
  alien('quiff', 'Quiff', { coat: 'pilot', dye: 'tan', cloth: 'jeans', shades: 'surf' }),
  alien('twin', 'Dog ears', { coat: 'groovy-waves', cut: 'biker', cloth: 'khaki' }),
  alien('trio', 'One eye', { coat: 'groovy-swirl', cloth: 'sand' }),
  alien('pine', 'Pineapple', { coat: 'groovy-sheepskin', cloth: 'jeans' }),
  alien('goblin', 'Long ears', {
    coat: 'biker-road',
    sign: 'riders',
    cut: 'biker',
    cloth: 'leather',
  }),
  alien('veil', 'Veils', { coat: 'captain', dye: 'brown', cloth: 'dark' }),
  alien('finring', 'Fin ears', { coat: 'rider', dye: 'ochre', shades: 'speed' }),
  alien('roots', 'Roots', { coat: 'poncho', dye: 'sand', cloth: 'dark' }),
];

export const isAlien = (b: Pick<RobotBuild, 'kind'>): b is { kind: AlienKind } =>
  b.kind !== 'robot';
/** These have hair or ears that no glass bubble is big enough for. */
const TOO_BIG: readonly string[] = ['quiff', 'veil', 'twin', 'pine', 'goblin'];
export const fitsGlass = (kind: RobotBuild['kind']) => !TOO_BIG.includes(kind);
/** With these the feet show, and they are a robot's. */
const BAREFOOT: readonly string[] = ['thin', 'straight'];
/** The trousers there are for it. */
export const cutsFor = (b: Pick<RobotBuild, 'kind'>) =>
  TROUSER_CUTS.filter((c) => !isAlien(b) || !BAREFOOT.includes(c.id));
/** An alien never has what only a robot can wear: bare metal feet, a hat, a glass its hair sticks out of. */
export function fitting(b: RobotBuild): RobotBuild {
  if (!isAlien(b)) return b;
  const { cut, bubble, kind } = b as RobotBuild;
  return {
    ...b,
    cut: BAREFOOT.includes(cut) ? 'boots' : cut,
    bubble: bubble === 'glass' && fitsGlass(kind) ? bubble : 'none',
    star: 'none',
  };
}
/** The same one as another kind: an alien comes in its own skin. */
export const turnedInto = (b: RobotBuild, kind: RobotBuild['kind']): RobotBuild =>
  fitting({ ...b, kind, ...(kind !== 'robot' && { skin: OWN_SKIN[kind] }) });
/** The colour you know it by: a robot's main paint, an alien's skin. */
export const colourOf = (b: Pick<RobotBuild, 'kind' | 'skin' | 'main'>): string =>
  isAlien(b) ? hexOf(ALIEN_SKINS, b.skin) : b.main;

/** What is on top is a glass dome, in place of the top of the head. */
export const isDome = (top: RobotBuild['top']): top is 'empty' | 'brain' | 'frog' =>
  top === 'empty' || top === 'brain' || top === 'frog';
/** A hat, which sits on the head; the helmet and the bubble go round all of it. */
export const isHat = (bubble: RobotBuild['bubble']): bubble is (typeof HATS)[number]['id'] =>
  HATS.some((h) => h.id === bubble);
/** A helmet, under which nothing of the head shows. */
export const isHelmet = (bubble: RobotBuild['bubble']): bubble is 'rider' | 'racer' | 'space' =>
  bubble === 'rider' || bubble === 'racer' || bubble === 'space';
/** A hat or the hood, which lie on the head itself. */
const liesOn = (bubble: RobotBuild['bubble']) => isHat(bubble) || bubble === 'hood';
/** What can be worn over this head: a lamp takes no hat and no hood. */
export const wornOver = (head: string) => BUBBLES.filter((o) => !isLamp(head) || !liesOn(o.id));
/** These are aerials, which never go through something worn over the head (`aerial` in kit.ts). */
const AERIALS: readonly string[] = ['antennas', 'mast', 'spark'];
/** What can stand on top of the head with this over it: nothing under a hat or a hood, no aerial in the bubble. */
export const onTop = (bubble: RobotBuild['bubble']) =>
  TOPS.filter(
    (o) => o.id === 'none' || !(liesOn(bubble) || (bubble === 'glass' && AERIALS.includes(o.id))),
  );
/** Whether a mouth can go on this head: not on a small one, nor on a lamp or one that is a mouth itself. */
export const takesMouth = (b: Pick<RobotBuild, 'head' | 'size'>) =>
  b.size === 'whole' && !MOUTHED.includes(b.head) && !isLamp(b.head);
type BikerCoat = Extract<RobotBuild['coat'], `biker-${string}`>;
/** Leather or denim of its own colour, that takes no dye. */
export const isBiker = (coat: RobotBuild['coat']): coat is BikerCoat => coat.startsWith('biker-');
type ArmyCoat = Extract<RobotBuild['coat'], `army-${string}`>;
/** Russian army clothes, of their own colour too. */
export const isArmy = (coat: RobotBuild['coat']): coat is ArmyCoat => coat.startsWith('army-');
type GroovyCoat = Extract<RobotBuild['coat'], `groovy-${string}`>;
/** What the guests of the jazz bars wear, in colours of its own too. */
export const isGroovy = (coat: RobotBuild['coat']): coat is GroovyCoat =>
  coat.startsWith('groovy-');
/** Whether it has sleeves to roll up. */
export const hasSleeves = (coat: RobotBuild['coat']) =>
  coat === 'army-field' ||
  coat === 'biker-road' ||
  coat === 'biker-racer' ||
  coat === 'biker-denim';
/** The packs that are cloth. */
export const isCape = (back: RobotBuild['back']): back is (typeof CAPE_KINDS)[number]['id'] =>
  CAPE_KINDS.some((c) => c.id === back);

const HEX = /^#[0-9a-f]{6}$/i;

/** Whatever was kept, made whole: an unknown or missing choice is the first robot's. */
export function toBuild(kept: unknown): RobotBuild {
  const from = (kept && typeof kept === 'object' ? kept : {}) as Record<string, unknown>;
  const out: Record<string, string> = { ...DEFAULT_BUILD };
  for (const [key, list] of Object.entries(LISTS))
    if (list.some((o) => o.id === from[key])) out[key] = from[key] as string;
  for (const key of ['main', 'second'])
    if (typeof from[key] === 'string' && HEX.test(from[key])) out[key] = from[key].toLowerCase();
  return fitting(out as RobotBuild);
}

/** Another robot or alien by chance, in the same place. A red crest is for a leader, so it never comes by chance. */
export function shuffled(now: RobotBuild, chance: () => number = Math.random): RobotBuild {
  return other(now, chance, COATS);
}

/** The clothes that take a dye: any other has colours of its own. */
const DYED = COATS.filter(({ id }) => !isBiker(id) && !isArmy(id) && !isGroovy(id));

/** Another robot by chance in the paints of this one. Asked 2026-12-31: "randomize with same paints
 * palette". Its two paints, finish, metal, light, dyes, cloth and star stay as they are. */
export function shuffledInPaint(now: RobotBuild, chance: () => number = Math.random): RobotBuild {
  const { second, finish, trim, light, dye, capeDye, cloth, star } = now;
  const next = other(now, chance, DYED);
  // Mostly bare: the dyes are few and warm, so it is his paint that makes him go with a ship.
  const coat = chance() < 0.6 ? 'none' : next.coat;
  // From skin to paint and back: the paint he had, if that is the one this skin stands for.
  const { id: skin } = nearest(ALIEN_SKINS, now.main);
  const main = isAlien(now) && !isAlien(next) && now.skin !== skin ? colourOf(now) : now.main;
  return fitting({
    ...next,
    skin: isAlien(now) ? now.skin : skin,
    coat,
    main,
    second,
    finish,
    trim,
    light,
    dye,
    capeDye,
    cloth,
    star,
  });
}

const notArmy = ({ id }: Option) => !id.startsWith('army-');
function other(now: RobotBuild, chance: () => number, coats: readonly Option[]): RobotBuild {
  const one = <T>(list: readonly T[]): T =>
    list[Math.min(list.length - 1, Math.floor(chance() * list.length))];
  const out: Record<string, string> = { ...now };
  for (const [key, list] of Object.entries(LISTS))
    if (key !== 'place')
      out[key] = one<Option>(key === 'coat' ? coats : list.filter((o) => o.id !== 'redBrush')).id;
  // One strong idea to a head: a mouth or something on top, not both, and often neither.
  const extra = chance();
  if (extra > 0.35) out.mouth = 'none';
  if (extra < 0.65) out.top = 'none';
  out.main = one(PAINTS).hex;
  out.second = one(PAINTS.filter((p) => p.hex !== out.main)).hex;
  // Something over the head, and a small head, are for now and then.
  if (chance() > 0.35 || (isLamp(out.head) && liesOn(out.bubble as RobotBuild['bubble'])))
    out.bubble = 'none';
  out.size = chance() < 0.25 ? 'short' : 'whole';
  // Mostly painted: that is the look he loves.
  out.finish = chance() < 0.8 ? 'old' : chance() < 0.5 ? 'bare' : 'chrome';
  // Two in five are aliens, most of them in their own skin. "The Russians … are only robots."
  if (chance() < 0.6) out.kind = 'robot';
  else {
    out.kind = one(ALIEN_KINDS).id;
    if (chance() < 0.7) out.skin = OWN_SKIN[out.kind as AlienKind];
    if (chance() < 0.5) out.shades = 'none';
    if (isArmy(out.coat as RobotBuild['coat'])) out.coat = one(coats.filter(notArmy)).id;
  }
  return fitting(out as RobotBuild);
}

export const BUILD_KEY = 'robot-builder:robot';

/** The hex of a choice that is a colour. */
export const hexOf = <H extends string | null>(
  list: readonly { id: string; hex: H }[],
  id: string,
): H => (list.find((o) => o.id === id) ?? list[0]).hex;

/** The machine in his hands is in the colour he is known by. */
export const machineOf = (b: RobotBuild) => ({
  ...paintsOf(b),
  ...(isAlien(b) && { plate: colourOf(b), painted: true, chrome: false }),
});

/** The paints of a robot, as every part and the menu ask for them. */
export const paintsOf = (b: RobotBuild) => ({
  plate: b.main,
  second: b.second,
  dark: '#33271f',
  trim: hexOf(TRIMS, b.trim),
  pad: '#5a3a26',
  light: hexOf(LIGHTS, b.light),
  painted: b.finish === 'old',
  chrome: b.finish === 'chrome',
});
