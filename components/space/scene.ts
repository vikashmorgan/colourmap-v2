/**
 * The space battle's scene (docs/specs/drive-space.md): draws the battle that lib/art/space.ts
 * moves. The sky, field, satellites, station and motherships are components/space/props.ts, the
 * fighters components/space/fighters.ts. The chase camera sits behind your ship; the lock marker is
 * a DOM element this scene moves over the locked pirate.
 */

import * as THREE from 'three';
import { ARMY_FILE } from '@/components/canyon/army-pack';
import { FOLK_FILE, loadFolk } from '@/components/canyon/folk-pack';
import { glowSprite } from '@/components/drive/vehicles';
import { yourBody } from '@/components/mothership/your-robot';
import { asItCame, loadTune } from '@/lib/art/bike-tune';
import { bikeOf, raceHandling } from '@/lib/art/bikes';
import { type Boarding, newBoarding, onHull, stepBoarding } from '@/lib/art/boarders';
import {
  DEPART_TIME,
  departAt,
  EXIT_AT,
  EXIT_FLY,
  EXIT_GATE,
  EXIT_SHELL,
} from '@/lib/art/departure';
import type { ShipParts } from '@/lib/art/drive-design';
import { alongAt, shortAt, TUNNEL_SWAP, TUNNEL_TIME } from '@/lib/art/gate-tunnel';
import { JUNGLE_LIGHT, JUNGLE_SUN } from '@/lib/art/jungle-land';
import { ARRIVAL_BACK, ARRIVAL_SHOT, ARRIVAL_UP, arrivalWide } from '@/lib/art/mars-arrival';
import { MARS_GATES } from '@/lib/art/mars-city';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { teamOf } from '@/lib/art/race-teams';
import { RALLY_TRACK, type RaceTrack, TRACKS } from '@/lib/art/race-track';
import { goesLike, type RacerId } from '@/lib/art/racers';
import { tumbled } from '@/lib/art/ride-flow';
import { CAMERA_LEAN } from '@/lib/art/ship-feel';
import { dragStand, faceStand, newStand, releaseStand, stepStand } from '@/lib/art/ship-stand';
import {
  arriveAtGate,
  type Battle,
  type BattleEvent,
  type BattleSetup,
  BOOST,
  broken,
  CRUISE,
  type Craft,
  callWing,
  craftName,
  damage,
  dist,
  EMBER_AT,
  formWing,
  forwardOf,
  HULL_HALF,
  holdOff,
  IDLE_PAD,
  inWave,
  launchPoint,
  MARS_GROUND,
  MINE_SENSE,
  type ModId,
  marsFloor,
  newBattle,
  nextLock,
  nextMod,
  nextWeapon,
  PARTS,
  type Pad,
  type PartId,
  type Phase,
  type Place,
  PORTAL_A,
  PORTAL_STATIONS,
  playerOf,
  RAIDER_HALF,
  REPAIR_AT,
  REPAIR_RADIUS,
  rollTurn,
  setLockOn,
  setMod,
  shockwave,
  startRoll,
  step,
  traitsOf,
  type Vec3,
  type WeaponId,
  WORLD,
  wingSlot,
} from '@/lib/art/space';
import { SHIELD_MAX, WAVE_KILLS } from '@/lib/art/space-arms';
import { HALL, MOUTH } from '@/lib/art/space-canyon-land';
import { DRY, WATER_SHOT, waterShot } from '@/lib/art/space-canyon-shot';
import { MineSound } from '@/lib/art/space-canyon-sound';
import {
  DEFAULT_SPACE_DESIGN,
  type SpaceCategoryId,
  type SpaceDesign,
  sameButPaint,
} from '@/lib/art/space-design';
import {
  BRIDGE_UP,
  CRUISER_HALF,
  coreOf,
  DREAD_TOWER,
  type Mission,
  type MissionTarget,
  newMission,
  objectives,
  partRadius,
  type Stage,
  stepMission,
} from '@/lib/art/space-mission';
import { OUTPOSTS, outpostAxes } from '@/lib/art/space-outposts';
import { DEFAULT_SHIP_LOOK } from '@/lib/art/space-paint';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import { revAt } from '@/lib/art/space-race-launch';
import {
  type DroneShot,
  type DroneView,
  droneAt,
  HANDOVER,
  lengthOf,
  type Says,
  shotsFor,
} from '@/lib/art/space-race-opening';
import { pitSpot } from '@/lib/art/space-race-pit';
import {
  entersCanyon,
  entersRally,
  newRally,
  RACERS,
  type Rally,
  type RallyRide,
  type RallyStatus,
  rallyStatus,
  shipFollows,
  standings,
  stepRally,
  yourRacer,
} from '@/lib/art/space-rally';
import { cueFor, engineTone } from '@/lib/art/space-sound';
import { hiddenBy, sunsetAt, sunToward } from '@/lib/art/space-sunset';
import { NOVA_AT, NOVA_HEAT, type Nova, newNova, stepNova } from '@/lib/art/space-supernova';
import { newSwarm, type Swarm, stepSwarm } from '@/lib/art/space-swarm';
import { newVoice, newWar, stepVoice, stepWar, type Voice, type War } from '@/lib/art/space-voice';
import { standing } from '@/lib/art/stand-still';
import { worldTime } from '@/lib/art/super-clock';
import type { Mouth } from '@/lib/art/talk';
import { Arrival, PATIENCE, shadersMade } from './arrival';
import { type BoardersView, boardersView } from './boarders';
import { canyonRock } from './canyon-land';
import { CanyonView } from './canyon-view';
import { type CapitalView, carrier, cruiser, dreadnought } from './capital-ships';
import { crystalMeteors } from './crystal-land';
import { Blasts, Debris, Smoke, Streaks, Trails } from './effects';
import {
  Arcs,
  BOLT_COLOURS,
  BOLT_POOLS,
  type BoltPool,
  boltPool,
  boltSize,
  Dust,
  type End,
  RAY_LOOK,
  ShieldSkin,
  SonicBoom,
  StunMarks,
} from './feel';
import { buildFighter, CRUISE_POSE, type FighterView, type Pose } from './fighters';
import { FinaleShow } from './finale-show';
import { gateTunnel, type TunnelView } from './gate-tunnel';
import { Glow } from './glow';
import { GoldShot } from './gold-shot';
import { GroundLight } from './ground-light';
import type { JungleView } from './jungle';
import { type GateView, launchGate } from './launch-gate';
import { dropPictures, letGo } from './let-go';
import { AIR, setHour } from './mars-air';
import { MARS_BELOW, marsBelow } from './mars-below';
import { marsArchGate } from './mars-gates';
import { lightMars } from './mars-night';
import {
  MARS_FOG,
  MARS_SKY,
  MARS_SUNLIGHT,
  type MarsLot,
  type MarsWorldView,
  marsGate,
  marsWorld,
} from './mars-props';
import { controlTower, coreGlow, lifeBar, setLife, turretGun } from './mission-props';
import { fightHeat } from './music';
import { faceCamera, type NovaCoreView, type NovaView, novaCore, supernova } from './nova-props';
import { type OutpostsView, outposts } from './outposts';
import { type PitLook, PitView } from './pit-view';
import { Mirrors } from './place-light';
import {
  JUPITER_DIR,
  JUPITER_DISTANCE,
  JUPITER_RADIUS,
  paintPlanet,
  planet,
  sunsetPlanet,
  turnPlanet,
} from './planet';
import {
  FINISHES,
  farSun,
  mine,
  mothership,
  portal,
  SKY,
  SUN_DIR,
  satellite,
  spinHoop,
  starfield,
  station,
  turnPortal,
} from './props';
import { RallyView } from './rally';
import { RallyBike } from './rally-bike';
import { Rays } from './rays';
import { cutPortal, cutStation, hoop, PORTAL_CUTS, STATION_CUTS, type StationCut } from './rings';
import { type RockField, rockField } from './rocks';
import { weather } from './ship-paint';
import { later } from './slices';
import { SpaceSound } from './sound';
import { dropPlace } from './spare';
import { type FarClock, marsClock, spaceClock } from './super-clock';
import { type SwarmView, swarmView } from './swarm';
import { WaterTwin } from './water-twin';

export interface SpaceStatus {
  hp: number;
  /** Your shield (SHIELD_MAX full). */
  shield: number;
  kills: number;
  phase: Phase;
  lockOn: boolean;
  allies: number;
  pirates: number;
  /** The two motherships' hulls, 0..1. */
  ember: number;
  raider: number;
  /** Your gun, and how many pirates are on your tail. */
  weapon: WeaponId;
  chasers: number;
  /** The mission's step, and how many of its current targets are left. */
  stage: Stage;
  left: number;
  /** Your parts (true = working), the supernova's heat on you (0..1), seconds of overcharge,
   * and whether your carrier's crew is mending you. */
  parts: Record<PartId, boolean>;
  heat: number;
  overcharge: number;
  docked: boolean;
  /** The choice inside each gun school, the camera view, your guns jammed. */
  mods: Record<WeaponId, ModId>;
  view: ViewId;
  jammed: boolean;
  /** The travel drive carrying you. */
  drive: boolean;
  /** Your squadron: wingmen flying, and seconds before you can call them again. */
  wing: number;
  wingCool: number;
  /** Your Shockwave's charge (1: ready), and the pirates in its reach. */
  charge: number;
  inWave: number;
  /** Aliens on your hull. */
  boarders: number;
  /** Your speed, 0 at half cruise to 1 at top boost (the cockpit's dial). */
  speed: number;
  /** The Mars Rally, while you race (lib/art/space-rally.ts), or null. */
  race: RallyStatus | null;
  /** The film before the race (space-race-opening.ts): what is written over it, or null after it. */
  film: { says: Says | null } | null;
  /** After it: you roll on over the line, then the party and the cup (finale-show.ts); null before,
   * and once the result is due. */
  finale: 'line' | 'film' | null;
  /** After that: whether your team waits for you at its station (docs/specs/drive-race-pit.md), or you
   * are there. */
  pit: 'soon' | 'now' | null;
  /** Whether you are in the tunnel behind a gate. */
  falling: boolean;
  /** Whether you are on your way out of your mothership. */
  leaving: boolean;
  /** Whether you are being set down on Mars from a menu: nothing of it is on the screen yet. */
  landing: boolean;
}

/** In the story your ship takes harm, but no part of it breaks: nobody has told you yet how to have it
 * mended, and without wings you could not roll them off your hull. */
export function keepFlying(b: Pick<Battle, 'parts'>) {
  for (const p of PARTS) b.parts[p] = Math.max(1, b.parts[p]);
}

/** The pirate the story's ring shows before there is a place to fly to: the locked one, else the
 * nearest. */
export function prey(b: Pick<Battle, 'crafts' | 'lock'>): { name: string; pos: Vec3 }[] {
  const you = b.crafts.find((c) => c.player);
  const up = b.crafts.filter((c) => c.side === 'raider' && c.alive);
  if (!you || up.length === 0) return [];
  const one =
    up.find((c) => c.id === b.lock) ??
    up.reduce((a, c) => (dist(c.pos, you.pos) < dist(a.pos, you.pos) ? c : a));
  return [{ name: 'Pirate', pos: one.pos }];
}

/** The camera: behind your ship (closer than before), the old far one, or in the cockpit. */
export type ViewId = 'chase' | 'far' | 'cockpit';
export const VIEWS: ViewId[] = ['chase', 'far', 'cockpit'];

/** Where the current mission target is on screen (pinned to the edge when it is off screen). */
export interface GoalMark {
  visible: boolean;
  x: number;
  y: number;
  name: string;
  range: number;
  /** Off screen: the mark sits on the edge, pointing the way to turn. */
  edge: boolean;
}

export interface LockMark {
  visible: boolean;
  x: number;
  y: number;
  name: string;
  /** Metres to the target, and its hull 0..1. */
  range: number;
  hull: number;
  /** Which craft (-1 when none): a new one builds the ship's reticle again. */
  id: number;
  /** What your stasis has done to it (null: nothing now). */
  stun: 'freeze' | 'shock' | null;
}

/** How strong the sun is over the fight in space. */
const SPACE_SUN = 2.4;
/** Thinner haze for the bigger battlefield: the far fleet reads as a silhouette. */
export const SPACE_FOG = 0.00028 / Math.sqrt(WORLD);
/** Where the satellites drift. */
export const SATELLITES: Vec3[] = (
  [
    [420, 160, -300],
    [-520, -90, -420],
    [640, 40, 380],
    [-300, 240, 520],
    [120, -220, 60],
  ] as Vec3[]
).map(([x, y, z]) => [x * WORLD, y * WORLD, z * WORLD]);
/** The station sits in its own repair field (lib/art/space.ts REPAIR_AT). */
export const STATION_AT: Vec3 = REPAIR_AT;
const STATION_YAW = 0.9;
/** The first stations, from before the copper ones. */
type OldStation = Exclude<SpaceDesign['station'], StationCut>;
/** The Nova Core station, below and to one side of the supernova it feeds on. */
export const NOVA_CORE_AT: Vec3 = [NOVA_AT[0] + 330, NOVA_AT[1] - 180, NOVA_AT[2] - 280];
/** The portal, off to one side of the field, facing across the battle. */
export const PORTAL_AT: Vec3 = PORTAL_A.pos;
/** The Warm haze sky's colour: a deep sepia. */
export const HAZE_SKY = '#1e140c';
/** The design space's turntable for ships: above the field, clear of everything. */
export const SHOWROOM: Vec3 = [0, 820, -500];
/** A big ship's half length in weather marks: the smaller, the larger its burns and flakes. */
const MARKS = 16;

/** How much of the life of a big ship's guns and towers is gone, 0..1. */
export function gunsLost(all: MissionTarget[], on: number): number {
  const its = all.filter((t) => t.on === on && t.kind !== 'cruiser');
  const max = its.reduce((n, t) => n + t.maxHp, 0);
  return max ? 1 - its.reduce((n, t) => n + (t.alive ? Math.max(0, t.hp) : 0), 0) / max : 0;
}

/** How far under the ship the turntable's camera looks on an upright screen (metres), more on a
 * shorter one, where the menu reaches higher. */
const showLift = (aspect: number) => Math.max(2, Math.min(7.5, 3.6 + (aspect - 0.48) * 47));
/** How much lower the ship hangs while you choose its hull, clear of the menu's words (metres). */
const HULL_DROP = 1.6;
/** How far the camera turns (radians, times the screen's shape) to stand the ship in the gap between
 * the start menu's halves. */
const MENU_GAP = 0.032;
/** The turntable's camera looks along JUPITER_DIR: its right, and the yaw that shows a ship's back. */
const UP = new THREE.Vector3(0, 1, 0);
const SCREEN_RIGHT = new THREE.Vector3().crossVectors(JUPITER_DIR, UP).normalize();
const TURN = new THREE.Quaternion();
const BACK_YAW = Math.atan2(JUPITER_DIR.x, JUPITER_DIR.z) + 0.45;

/** How far you lean as you slide clear of the gate, and how wide your squadron flies until then. */
const LEAVE_LEAN = 0.4;
const LEAVE_APART = 3;
/** The camera behind and over your ship (metres), and how wide it sees in portrait or landscape. */
export const CHASE = { back: 11, up: 3.6, ahead: 40 };
/** The old, farther chase camera (the Far view), and where the cockpit eye sits on your ship. */
export const FAR = { back: 15, up: 4.6, ahead: 40 };
export const COCKPIT = { up: 0.9, ahead: 1.2 };
/** Behind the hover bike, which is smaller than a ship: closer. */
const BIKE_CHASE = {
  chase: { back: 6, up: 2, ahead: 34 },
  far: { back: 8.4, up: 3, ahead: 38 },
};
/** The camera on boost falls back and widens; in a turn it swings out; a hit shakes it. */
export const SPRING = {
  boostBack: 3,
  boostFov: 10,
  swing: 2.5,
  shake: 0.6,
  driveBack: 5,
  driveFov: 16,
  /** The Shockwave throws the camera back and up, so you see yourself in the middle of it. */
  waveBack: 22,
  waveUp: 9,
};
export const fovFor = (w: number, h: number) => (h > w ? 74 : 60);

const BOLT_POOL = 240;
/** Mars in lots, so that a race waits only for what it shows (docs/specs/drive-waiting.md): the ground
 * both races see, the land only one of them sees or neither, the canyon's walls, the two races, and the
 * canyon's people. */
type Lot = MarsLot | 'ground' | 'walls' | 'rally' | 'canyon' | 'folk';
interface MarsPart {
  groups: THREE.Object3D[];
  coming: Arrival;
  here: boolean;
}
const RACE_LOTS: Record<RaceTrack['id'], readonly Lot[]> = {
  rally: ['ground', 'rallyLand', 'walls', 'rally'],
  canyon: ['ground', 'canyonLand', 'walls', 'canyon', 'folk'],
};
/** All you can fly over. The canyon's people come when you are near them. */
const ALL_MARS: readonly Lot[] = [
  'ground',
  'rallyLand',
  'canyonLand',
  'walls',
  'rally',
  'canyon',
  'wide',
];
const FOLK: readonly Lot[] = ['folk'];
/** Getting a far place ready: at least one piece or this long in each frame of the menus and of the
 * tunnel (ms), which leaves the picture smooth. */
const PIECE_TIME = 10;
/** The same on your way to the gate to Mars, from how near (m), and how straight at it you must be flying. */
const AHEAD_TIME = 5;
const AHEAD_NEAR = 2600;
const AHEAD_STRAIGHT = 0.85;
/** The same while a menu or the atom covers the whole game: nearly everything the page has. */
const COVERED_TIME = 40;
/** What a frame gives the canyon's people as you come near it (ms), and how near that is (m). */
const FOLK_TIME = 5;
const FOLK_NEAR = 2500;
/** Pictures drawn under the atom before it goes: the first few take long. */
const UNSEEN = 3;

/** How hard a boost ring kicks the view wide (as a share of the warp's kick). */
export const HOOP_KICK = 0.55;

/** The camera keeps this far off the sand, and the race's start stays shut this long (seconds)
 * after you leave it. */
export const SAND_CLEAR = 1.6;
/** The light over the jungle, and out in space (sun, sky and ground colours, and how strong). */
const JUNGLE_SUNLIGHT = { sun: '#ffd9a0', power: 4.4, sky: '#aab89a', sand: '#4c3a22', fill: 1.5 };
const SPACE_SUNLIGHT = {
  sun: '#ffd8b0',
  power: SPACE_SUN,
  sky: '#4a3c30',
  sand: '#0a0806',
  fill: 0.5,
};
const JUNGLE_FOG = 0.0002;
const JUNGLE_DISC = new THREE.Vector3(...JUNGLE_SUN);
/** What the commander says as you come out in a place, and when the door will not open. */
/** How high over its floor you leave the canyon (m): over the tallest wall. */
const OVER_CANYON = 230;
const ARRIVALS: Record<Place, string> = {
  space: 'Back with the fleet. Good flying down there.',
  mars: 'Pirates over Mars. To race the desert, fly low through the start under our carrier.',
  jungle: 'The other side of Mars. The mine east of the lake is deep enough to fly into.',
};
const DOOR_SHUT = 'The door will not open without a signal. Try it again in a moment.';
export const RALLY_REST = 8;

/** Turns the world a ship mirrors, for a camera that is turned against it. */
function turnMirror(ship: THREE.Object3D, by: THREE.Quaternion) {
  ship.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of [o.material].flat())
      if (m instanceof THREE.MeshStandardMaterial) m.envMapRotation.setFromQuaternion(by);
  });
}

export class SpaceScene {
  battle!: Battle;
  pad: Pad = { ...IDLE_PAD };
  onStatus: (s: SpaceStatus) => void = () => {};
  onMark: (m: LockMark) => void = () => {};

  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.5, 12000);
  /** What shiny things mirror in each place, and the one for here. */
  private mirrors: Mirrors;
  private env: THREE.Texture | null = null;
  /** The soft light laid over the finished picture, and your shadow and engine light on the sand. */
  private glow = new Glow();
  private groundLight = new GroundLight();
  private way = new THREE.Vector3();
  private stand = newStand();
  /** The sun's light and what fills the shadows: each place sets its own (buildPlace). */
  private sun = new THREE.DirectionalLight();
  private fill = new THREE.HemisphereLight();
  /** In the story the sun is ahead of you: a little light from behind, so that your ship shows its colours. */
  private paint = new THREE.PointLight('#ffe2bd', 0, 34, 1);
  private sunDisc: THREE.Group;
  private views = new Map<number, FighterView>();
  private motherships: THREE.Group[] = [];
  private capitals: CapitalView[] = [];
  private cruisers: { view: CapitalView; hurt: (n: number) => void }[] = [];
  /** Sets each mothership's damage. */
  private hurt: ((n: number) => void)[] = [];
  private turrets: THREE.Group[] = [];
  /** A life bar over each gun and tower, shown once it is hit. */
  private bars: THREE.Group[] = [];
  private core!: THREE.Group;
  /** The mission: escorts, shield, turrets, core, raids and the radio (lib/art/space-mission.ts). */
  mission!: Mission;
  /** The supernova's hold on you (lib/art/space-supernova.ts), its picture and the Nova Core. */
  nova!: Nova;
  private novaView!: NovaView;
  private novaCore!: NovaCoreView;
  onGoal: (m: GoalMark) => void = () => {};
  private rocks!: RockField;
  /** The copper mining stations on their asteroids: built once, shown by choice. */
  private outposts: OutpostsView = outposts();
  /** The great whole crystals drifting in space. */
  private meteors = crystalMeteors(SUN_DIR);
  private sats: THREE.Group[] = [];
  /** The far sky (stars, sun, haze) rides with the camera, so the bigger field never reaches it. */
  private sky: { o: THREE.Object3D; at: THREE.Vector3 }[] = [];
  private station!: THREE.Group;
  /** The sky stations beside the warp portals. */
  private keepers: THREE.Group[] = [];
  /** The two linked portals, the hoops and the mines. */
  private portals: THREE.Group[] = [];
  private hoops: THREE.Group[] = [];
  private mines: THREE.Group[] = [];
  /** The camera's widening on a warp, easing back. */
  private warpKick = 0;
  /** Things worth a word on screen: a warp, a hoop, a mine. */
  onEvent: (e: BattleEvent) => void = () => {};
  /** Where the fight is now (lib/art/space.ts Place), the gate to the other place, Mars below,
   * and what only shows in space. */
  place: Place = 'space';
  private gate: THREE.Group | null = null;
  private mars: MarsWorldView | null = null;
  /** The far places on their way, built and made ready a little at a time (arrival.ts): the jungle, and
   * the lots of Mars, with the making of the land that not every race sees. */
  private coming: Arrival | null = null;
  private lots: Partial<Record<Lot, MarsPart>> = {};
  private makeLand: Partial<Record<MarsLot, () => THREE.Group>> = {};
  /** The lots of Mars that where you go now needs. */
  private bound: readonly Lot[] = ALL_MARS;
  /** What was replaced and is still to be thrown away (letGo). */
  private old: (() => void)[] = [];
  /** This frame spent time getting a far place ready. */
  private readying = false;
  /** The other side of Mars (jungle-side.ts): its code, which loads once you are over the desert, the
   * jungle, and the desert's door to it. */
  private side: typeof import('./jungle-side') | null = null;
  private sideLoading: Promise<void> | null = null;
  private jungle: JungleView | null = null;
  private desertDoor: { group: THREE.Group; update(t: number): void } | null = null;
  /** A menu covers the whole game, and leads to this race on Mars: nothing is drawn, and Mars is made
   * as fast as it goes. */
  private covered: RaceTrack['id'] | null = null;
  /** Straight to Mars from a menu: where you go from the moment it is there. */
  private landing: { which: RaceTrack['id'] | null; go(): void } | null = null;
  private unseen = 0;
  /** When Mars was there, while the last shaders are still being made for the first picture (ms). */
  private settledAt = 0;
  /** The Mars Rally: its ground and cars, the race you are in (null in the fight), and seconds before
   * its start can take you in again. */
  private rallyView: RallyView | null = null;
  private canyonView: CanyonView | null = null;
  /** What the old mine sounds like where you are. */
  private mineSound = new MineSound();
  rally: Rally | null = null;
  /** The film before the count: its shots and how far it is (s). Races already seen get a short one. */
  private film: { shots: DroneShot[]; t: number } | null = null;
  private filmed = new Set<RaceTrack['id']>();
  /** Which of the two races on Mars it is: the rally, or the one in the canyon. */
  private track: RaceTrack = RALLY_TRACK;
  /** What you race on, and the hover bike once you chose one. */
  private rallyRide: RallyRide = 'ship';
  private rallyAs: RacerId = 'you';
  private rallyBike: RallyBike | null = null;
  /** What comes after the line: the party, the podium and the cup. */
  private finale: FinaleShow | null = null;
  /** You on the still water of the canyon's yellow hall. */
  private twin = new WaterTwin();
  private rallyRest = 0;
  /** You at your team's station after the race, or null; and whether you have been there. */
  private pit: PitView | null = null;
  private tuned = false;
  /** Leaving your mothership: seconds since the launch tunnel showed (-1 when not), pictures still to
   * draw before it starts, who waits for that, and the gate on your carrier's prow. */
  leavingAt = -1;
  private settle = 0;
  private onOut: (() => void) | null = null;
  private exit: GateView = launchGate(EXIT_GATE, { shell: EXIT_SHELL });
  private spaceOnly: THREE.Object3D[] = [];
  /** The energy tunnel behind every gate: seconds into the ride (-1 when not riding), where it leads,
   * the metres gone while the far side was still coming, and frames the world must still be drawn. */
  private tunnel!: TunnelView;
  tunnelAt = -1;
  /** The view as you went in, held on to until the tunnel has closed round you: where the camera was,
   * how it looked, and your ship's place before it. */
  private entry = {
    at: new THREE.Vector3(),
    turn: new THREE.Quaternion(),
    ship: new THREE.Vector3(),
    lean: new THREE.Quaternion(),
  };
  private beyond = 0;
  private wake = 0;
  /** When the other place was swapped in (ms), until its shaders are made: 0 then. */
  private swappedAt = 0;
  /** The aliens that land on your ship, and their picture. */
  boarding: Boarding = newBoarding();
  private boardersPic: BoardersView;
  /** The alien swarm (space only) and its picture. */
  swarm: Swarm = newSwarm();
  private swarmPic: SwarmView = swarmView();
  private tunnelTo: Place | null = null;
  private planet!: THREE.Group;
  /** Which planet it is, and whether its clouds are painted: that takes long, so it is done once, and
   * only when it is about to be seen. */
  private planetKind: SpaceDesign['planet'] | null = null;
  private painted = false;
  /** The super clocks: open rings in space, the ring planet over Mars. Each is built when first seen. */
  private clocks: Partial<Record<Place, FarClock>> = {};
  private haze: THREE.Sprite;
  private design: SpaceDesign;
  /** The design space's category being shown (the battle waits), or null in the fight. */
  private showing: SpaceCategoryId | null = null;
  /** Nothing of the fight is made yet: you are on your way straight to Mars. */
  private unmade = false;
  private menuOpen = false;
  private bolts = {} as Record<BoltPool, THREE.InstancedMesh>;
  /** Round 8: the dust, the sound barrier, stasis marks, chain arcs, the voices and the war. */
  private dust = new Dust();
  /** The game's sound (round 13): started by SpaceFlight on your first tap or key. */
  readonly sound = new SpaceSound();
  private sonic = new SonicBoom();
  private stuns = new StunMarks();
  private arcs = new Arcs();
  private rays = new Arcs(RAY_LOOK);
  private shieldShell = new ShieldSkin();
  private low = false;
  voice: Voice = newVoice();
  war!: War;
  view: ViewId = 'chase';
  private mods: Partial<Record<WeaponId, ModId>> = {};
  /** The camera spring: how far boost has pushed it back (0..1), its swing, its shake. */
  private boostEase = 0;
  /** How far the travel drive has the camera stretched (0..1), and where you were last frame. */
  private driveEase = 0;
  private lastYou = new THREE.Vector3();
  private swing = 0;
  private shake = 0;
  readonly blasts = new Blasts();
  private trails = new Trails();
  private smoke = new Smoke();
  private debris: Debris;
  private streaks = new Streaks();
  /** Your Echo, Lance, Nova and Shockwave. */
  readonly beams = new Rays();
  /** How far the Shockwave has pushed the camera back (0..1). */
  private waveEase = 0;
  /** Seconds since you came out over Mars (-1: long ago). */
  private cameOut = -1;
  private repairGlow: THREE.Sprite;
  private raf = 0;
  /** A phone or tablet: drawn lighter. */
  readonly phone: boolean;
  /** Watches the frame rate and steps the sharpness (lib/art/space-quality.ts). */
  readonly budget: FrameBudget;
  private last = 0;
  private t = 0;
  private statusAt = 0;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private width = 1;
  private height = 1;
  private parts: Partial<ShipParts> | undefined;
  private story = false;
  /** In the story: the one place to fly to, in place of the mission's targets. */
  aim: { name: string; pos: Vec3 } | null = null;
  private shot = new GoldShot();

  constructor(
    canvas: HTMLCanvasElement,
    opts: {
      autoplay?: boolean;
      parts?: Partial<ShipParts>;
      seed?: number;
      design?: SpaceDesign;
      /** Your gun choices, kept on this device by the panel. */
      mods?: Partial<Record<WeaponId, ModId>>;
      /** The fight the story opens with (docs/specs/drive-story.md): right above Mars. */
      story?: boolean;
      /** A menu sends you straight to Mars: the fight in space is not made before you go there. */
      straight?: boolean;
    } = {},
  ) {
    // Phones draw lighter (round 14): no antialiasing, no kept frame, and sharpness that steps
    // down when frames come slow.
    this.phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.phone,
      preserveDrawingBuffer: !this.phone,
      powerPreference: 'high-performance',
    });
    this.budget = newBudget(startStep(window.devicePixelRatio || 1, this.phone));
    r.setPixelRatio(RATIO_STEPS[this.budget.step]);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    // Asking each shader for its errors makes the page wait; that is for us, not for players.
    r.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    this.renderer = r;
    canvas.addEventListener('webglcontextrestored', this.refill);
    this.parts = opts.parts;
    this.story = opts.story ?? false;
    this.design = opts.design ?? DEFAULT_SPACE_DESIGN;
    this.mirrors = new Mirrors(r);
    this.env = this.mirrors.of('space');
    this.scene.background = new THREE.Color(SKY);
    this.scene.fog = new THREE.FogExp2(SKY, SPACE_FOG);
    this.scene.environment = this.env;

    this.scene.add(this.sun, this.fill, this.groundLight.group, this.paint);
    const stars = starfield();
    const sunDisc = farSun();
    this.sunDisc = sunDisc;
    this.scene.add(stars, sunDisc);
    // A broad warm haze round the battle, stronger under the Warm haze sky.
    this.haze = glowSprite('#7a4a28', 6000, 0);
    (this.haze.material as THREE.SpriteMaterial).fog = false;
    this.haze.position.copy(SUN_DIR).multiplyScalar(3000);
    this.scene.add(this.haze);
    this.spaceOnly.push(stars, sunDisc, this.haze);
    for (const o of [stars, sunDisc, this.haze]) this.sky.push({ o, at: o.position.clone() });

    for (const at of SATELLITES) {
      const s = satellite();
      s.position.set(...at);
      s.rotation.set(at[0] * 0.01, at[1] * 0.01, 0);
      this.scene.add(s);
      this.sats.push(s);
    }
    this.mods = opts.mods ?? {};
    this.newRound(this.place, opts.seed);
    this.novaView = supernova();
    this.novaView.group.position.set(...NOVA_AT);
    this.scene.add(this.novaView.group);
    this.novaCore = novaCore(this.env);
    this.novaCore.group.position.set(...NOVA_CORE_AT);
    this.novaCore.group.lookAt(...NOVA_AT);
    this.novaCore.reach(
      new THREE.Vector3(...NOVA_CORE_AT).distanceTo(new THREE.Vector3(...NOVA_AT)) - 70,
    );
    this.scene.add(this.novaCore.group);
    this.spaceOnly.push(this.novaView.group, this.novaCore.group, ...this.sats);
    this.unmade = opts.straight ?? false;
    if (!this.unmade) this.buildProps();

    const boltGeo = new THREE.BoxGeometry(0.22, 0.22, 10);
    const boltMat = (c: string) =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(2),
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
    for (const k of BOLT_POOLS) {
      const m = new THREE.InstancedMesh(boltGeo, boltMat(BOLT_COLOURS[k]), BOLT_POOL);
      m.frustumCulled = false;
      m.count = 0;
      this.bolts[k] = m;
      this.scene.add(m);
    }
    this.scene.add(this.dust.lines, this.sonic.group, this.stuns.group, this.arcs.group);
    this.scene.add(this.rays.group, this.shieldShell.group);
    this.scene.add(this.blasts.group);

    this.debris = new Debris(this.env);
    this.boardersPic = boardersView(this.env);
    this.scene.add(this.boardersPic.group);
    this.scene.add(this.trails.group, this.smoke.group, this.debris.mesh, this.streaks.mesh);
    this.scene.add(this.beams.group, this.shot.group, this.twin.group);
    // The station's repair field: a slow warm glow you can find from afar.
    this.repairGlow = glowSprite('#ffb070', REPAIR_RADIUS * 2.2, 0.16);
    this.repairGlow.position.set(...REPAIR_AT);
    this.scene.add(this.repairGlow);

    this.tunnel = gateTunnel(this.phone);
    this.scene.add(this.exit.group);
    this.placeExit();
    this.scene.add(this.swarmPic.group, this.outposts.group, this.meteors.group);
    if (!this.unmade) this.buildFighters();
    this.snapCamera();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (opts.autoplay !== false) this.start();
  }

  private buildFighters() {
    for (const v of this.views.values()) {
      v.group.removeFromParent();
      this.old.push(() => v.dispose());
    }
    this.views.clear();
    for (const c of this.battle.crafts) this.buildFighter(c);
    this.letGo();
  }

  /** Lets go of what was built again. The new pieces take up the old ones' shaders first: thrown away
   * with the last piece that used them, they would all have to be made again on every trip. */
  private letGo() {
    // Straight to Mars there is nothing old, and what only shows in space can wait until you go there.
    const all = this.unmade ? this.scene.children.filter((o) => o.visible) : [this.scene];
    for (const o of all) this.renderer.compile(o, this.camera, this.scene);
    this.unmade = false;
    for (const drop of this.old) drop();
    this.old = [];
  }

  private buildFighter(c: Craft) {
    const garage = c.player && this.design.ship === 'garage';
    const v = buildFighter(
      c.kind,
      this.env,
      garage ? this.parts : undefined,
      c.id,
      c.player ? this.design : undefined,
      c.player ? () => yourBody(this.env, !this.phone) : undefined,
    );
    this.scene.add(v.group);
    this.views.set(c.id, v);
  }

  /** Your ship built again in the design's paint, the battle left as it is. */
  private repaint() {
    const you = playerOf(this.battle);
    const old = this.views.get(you.id);
    if (old) {
      old.group.removeFromParent();
      old.dispose();
    }
    this.buildFighter(you);
  }

  /** The props the design space changes: station, portal, planet, motherships, rocks, sky. */
  private buildProps() {
    const d = this.design;
    for (const g of [
      this.station,
      ...this.keepers,
      ...this.portals,
      ...this.motherships,
      ...this.hoops,
      ...this.mines,
      ...this.cruisers.map((c) => c.view.group),
      ...this.turrets,
      ...this.bars,
      this.core,
    ]) {
      if (g) {
        this.scene.remove(g);
        this.old.push(() => disposeTree(g));
      }
    }
    if (this.rocks) {
      const { rocks } = this;
      this.scene.remove(rocks.group);
      this.old.push(() => rocks.dispose());
    }
    this.rocks = rockField(this.battle.rocks);
    this.scene.add(this.rocks.group);
    if (this.place === 'space') this.outposts.choose(d.mines);
    // Two UFO Classic saucers docked at the station (asked 2026-12-19: "the saucer, the flying
    // UFO, as a classic one to have in the space stations").
    const home = STATION_CUTS.find((c) => c === d.station);
    this.station = home ? cutStation(home, STATION_YAW) : station(d.station as OldStation);
    for (const s of [-1, 1]) {
      const saucer = buildFighter('saucer', this.env);
      saucer.group.scale.setScalar(2.4);
      // Off the hub's two sides, like ships at a dock.
      const off = s * (this.station.userData.hub / 2 + 9);
      if (this.station.userData.dock === 'x') saucer.group.position.set(off, 0, 0);
      else {
        saucer.group.position.set(0, 0, off);
        saucer.group.rotation.x = Math.PI / 2;
      }
      this.station.add(saucer.group);
    }
    this.station.position.set(...STATION_AT);
    this.station.rotation.y = STATION_YAW;
    this.scene.add(this.station);
    // The other two sky stations keep a warp portal each, so no two are alike.
    this.keepers =
      this.battle.place === 'space'
        ? STATION_CUTS.filter((c) => c !== (home ?? 'wheel')).map((c, i) => {
            const { pos, yaw } = PORTAL_STATIONS[i];
            const g = cutStation(c, yaw);
            g.position.set(...pos);
            g.rotation.y = yaw;
            this.scene.add(g);
            return g;
          })
        : [];
    this.portals = this.battle.portals.map((p, i) => {
      const g = d.portal === 'each' ? cutPortal(PORTAL_CUTS[i % 2], p.yaw) : portal(d.portal);
      g.position.set(...p.pos);
      g.rotation.y = p.yaw;
      this.scene.add(g);
      return g;
    });
    this.hoops = this.battle.hoops.map((h, i) => {
      // The great gates on Mars fly like hoops but stand as stone, forged or steel rings.
      const plan = h.gate && MARS_GATES.find((m) => m.kind === h.gate);
      const g = plan ? marsArchGate(plan) : hoop(i);
      g.position.set(...h.pos);
      g.rotation.y = h.yaw;
      this.scene.add(g);
      return g;
    });
    this.mines = this.battle.mines.map(() => {
      const g = mine();
      this.scene.add(g);
      return g;
    });
    if (this.planetKind !== d.planet) {
      const { planet: before } = this;
      if (before) {
        this.scene.remove(before);
        this.old.push(() => disposeTree(before));
      }
      this.planet = this.story ? marsBelow() : planet(d.planet);
      this.planetKind = d.planet;
      this.painted = false;
      this.scene.add(this.planet);
    }
    this.capitals = [];
    this.hurt = [];
    this.motherships = this.battle.motherships.map((m) => {
      const colour = FINISHES[d.motherships][m.side];
      let g: THREE.Group;
      if (m.side === 'ember' && d.carrier !== 'classic') {
        const v = carrier(d.carrier, this.env, colour);
        this.capitals.push(v);
        g = v.group;
      } else if (m.side === 'raider' && d.flagship === 'skull') {
        const v = dreadnought(this.env, colour);
        this.capitals.push(v);
        g = v.group;
      } else {
        g = mothership(m.side, this.env, d.motherships);
        // The classic pirate hull grown to the main ship's size.
        if (m.side === 'raider') g.scale.setScalar(RAIDER_HALF / HULL_HALF);
      }
      this.hurt.push(weather(g, { scale: MARKS / m.half }));
      g.position.set(...m.pos);
      g.rotation.y = m.yaw;
      this.scene.add(g);
      return g;
    });
    // The mission's pieces: escorts, the guns and towers on every big ship, the core.
    const main = this.battle.motherships[1];
    this.cruisers = this.mission.cruisers.map((c) => {
      const view = cruiser(this.env, FINISHES[d.motherships].raider);
      view.group.position.set(...c.pos);
      view.group.rotation.y = c.yaw;
      this.scene.add(view.group);
      this.capitals.push(view);
      return { view, hurt: weather(view.group, { scale: MARKS / CRUISER_HALF }) };
    });
    this.turrets = this.mission.turrets.map((t) => {
      const g = t.kind === 'tower' ? controlTower(this.env) : turretGun(this.env);
      g.position.set(...t.pos);
      g.rotation.y = t.kind === 'tower' ? main.yaw : 0;
      if (t.kind === 'tower') {
        // The rules place a tower at its bridge; the model stands on its foot below it.
        const k = t.on < 0 ? DREAD_TOWER : 1;
        g.scale.setScalar(k);
        g.position.y -= BRIDGE_UP * k;
      }
      if (t.on < 0 && t.pos[1] < main.pos[1]) g.rotation.z = Math.PI;
      this.scene.add(g);
      return g;
    });
    this.bars = this.mission.turrets.map((t) => {
      const bar = lifeBar(partRadius(t) * 2.4);
      bar.visible = false;
      this.scene.add(bar);
      return bar;
    });
    this.core = coreGlow();
    this.core.position.set(...coreOf(this.battle));
    this.scene.add(this.core);
    const haze = d.sky === 'haze';
    (this.scene.fog as THREE.FogExp2).density = haze ? 0.0006 / WORLD : SPACE_FOG;
    (this.scene.fog as THREE.FogExp2).color.set(haze ? HAZE_SKY : SKY);
    (this.scene.background as THREE.Color).set(haze ? HAZE_SKY : SKY);
    (this.haze.material as THREE.SpriteMaterial).opacity = haze ? 0.5 : 0.06;
    this.buildPlace();
  }

  /** The gate to the other place, and the look of this one: space, or the Mars desert below. */
  private buildPlace() {
    if (this.gate) {
      const { gate } = this;
      this.scene.remove(gate);
      this.old.push(() => disposeTree(gate));
    }
    const b = this.battle;
    this.gate = null;
    // The jungle's own door is its gate.
    if (b.place !== 'jungle') {
      this.gate = marsGate(b.place === 'space' ? 'mars' : 'space');
      this.gate.position.set(...b.gate.pos);
      this.gate.rotation.y = b.gate.yaw;
      this.scene.add(this.gate);
    }
    const inSpace = b.place === 'space';
    const inJungle = b.place === 'jungle';
    const onMars = b.place === 'mars';
    if (onMars) {
      // No race sees the door to the jungle: it comes with the rest.
      if (this.bound === ALL_MARS) this.loadSide();
      this.buildLots(this.bound);
    }
    if (inJungle) this.jungleComing()?.build();
    if (this.mars) this.mars.group.visible = onMars;
    if (this.desertDoor) this.desertDoor.group.visible = onMars;
    if (this.jungle) this.jungle.group.visible = inJungle;
    for (const o of this.spaceOnly) o.visible = inSpace;
    this.planet.visible = inSpace;
    this.rocks.group.visible = inSpace;
    this.outposts.group.visible = inSpace;
    this.meteors.group.visible = inSpace;
    // The jungle has a ring planet of its own over the temple, so neither of these goes there.
    if (inSpace && !this.story && !this.clocks.space) {
      this.clocks.space = spaceClock(this.phone);
      this.scene.add(this.clocks.space.group);
    }
    if (this.clocks.space) this.clocks.space.group.visible = inSpace;
    if (this.clocks.mars) this.clocks.mars.group.visible = onMars;
    // Mars: a low gold sun behind the city, the shadows filled by a dusty sky. Space: a hard sun.
    const L = onMars ? MARS_SUNLIGHT : inJungle ? JUNGLE_SUNLIGHT : SPACE_SUNLIGHT;
    if (onMars) this.sun.position.set(...MARS_LIGHT).multiplyScalar(100);
    else if (inJungle) this.sun.position.set(...JUNGLE_LIGHT).multiplyScalar(100);
    else this.sun.position.copy(SUN_DIR).multiplyScalar(100);
    this.sun.color.set(L.sun);
    this.sun.intensity = L.power;
    this.fill.color.set(L.sky);
    this.fill.groundColor.set(L.sand);
    this.fill.intensity = L.fill;
    if (onMars) {
      (this.scene.fog as THREE.FogExp2).density = MARS_FOG;
      (this.scene.fog as THREE.FogExp2).color.set(MARS_SKY);
      (this.scene.background as THREE.Color).set(MARS_SKY);
    }
    if (inJungle) (this.scene.fog as THREE.FogExp2).density = JUNGLE_FOG;
  }

  /** The jungle on its way, started the first time it is asked for: not before its code has come. */
  private jungleComing(): Arrival | null {
    if (!this.side) return null;
    this.coming ??= new Arrival(this.makeJungle);
    return this.coming;
  }

  /** One lot of Mars on its way, started the first time it is asked for. */
  private lot(id: Lot): MarsPart {
    const had = this.lots[id];
    if (had) return had;
    const part: MarsPart = {
      groups: [],
      here: false,
      coming: new Arrival(() => {
        part.groups = this.makeLot[id]();
        // Nothing half made is seen.
        for (const g of part.groups) g.visible = false;
        return part.groups;
      }),
    };
    this.lots[id] = part;
    return part;
  }

  /** Whether all of these are there. */
  private has(lots: readonly Lot[]): boolean {
    return lots.every((id) => this.lots[id]?.here);
  }

  /** All of Mars that you can fly over is there. */
  private get marsReady(): boolean {
    return this.has(ALL_MARS);
  }

  /** These lots of Mars readier by up to `ms`. True once all of them are there. All are built before the
   * first is drawn: what the graphics card has to make for one, it makes while the next is built. */
  private bring(lots: readonly Lot[], ms: number): boolean {
    const until = performance.now() + ms;
    const parts = lots.map((id) => [id, this.lot(id)] as const).filter(([, p]) => !p.here);
    const { renderer, scene, camera } = this;
    for (const step of ['make', 'draw'] as const)
      for (const [id, p] of parts) {
        if (!p.coming[step](until - performance.now(), renderer, scene, camera)) return false;
        if (step === 'draw') this.arrived(id, p);
      }
    return true;
  }

  private arrived(id: Lot, part: MarsPart) {
    part.here = true;
    // The ground shows when you are on Mars, and all that stands on it with it.
    if (id !== 'ground') for (const g of part.groups) g.visible = true;
  }

  /** All of these at once, whatever is still missing. */
  private buildLots(lots: readonly Lot[]) {
    for (const id of lots) {
      const part = this.lot(id);
      if (part.here) continue;
      part.coming.build();
      this.arrived(id, part);
    }
  }

  /** How each lot of Mars is made: its groups, which stay unseen until it is ready. */
  private makeLot: Record<Lot, () => THREE.Object3D[]> = {
    ground: () => {
      const mars = marsWorld((lot, make) => {
        this.makeLand[lot] = make;
      });
      mars.group.visible = false;
      this.scene.add(mars.group);
      const clock = marsClock(this.phone);
      clock.group.visible = false;
      this.clocks.mars = clock;
      this.scene.add(clock.group);
      this.mars = mars;
      return [mars.group, clock.group];
    },
    rallyLand: () => this.landOf('rallyLand'),
    canyonLand: () => this.landOf('canyonLand'),
    wide: () => this.landOf('wide'),
    walls: () => {
      const walls = new THREE.Group();
      later(() => walls.add(canyonRock(this.phone)));
      this.mars?.group.add(walls);
      return [walls];
    },
    rally: () => {
      this.rallyView = new RallyView(this.phone);
      this.mars?.group.add(this.rallyView.group);
      return [this.rallyView.group];
    },
    canyon: () => {
      this.canyonView = new CanyonView(this.env, this.phone, false, false);
      this.mars?.group.add(this.canyonView.group);
      return [this.canyonView.group];
    },
    folk: () => this.canyonView?.makeFolk() ?? [],
  };

  private landOf(lot: MarsLot): THREE.Object3D[] {
    const make = this.makeLand[lot];
    return make ? [make()] : [];
  }

  private makeJungle = (): THREE.Object3D[] => {
    const side = this.side as typeof import('./jungle-side');
    this.jungle = side.jungle(this.phone);
    this.jungle.group.position.y = MARS_GROUND;
    this.jungle.group.visible = false;
    this.scene.add(this.jungle.group);
    return [this.jungle.group];
  };

  /** Lets a far place go altogether. It is made again, a little at a time, the next time it is asked
   * for. */
  private forget(place: 'mars' | 'jungle', drop = dropPlace) {
    if (place === 'jungle') {
      this.coming = null;
      if (this.jungle) drop(this.jungle.group);
      this.jungle = null;
      return;
    }
    if (this.mars) drop(this.mars.group);
    if (this.clocks.mars) drop(this.clocks.mars.group);
    this.mars = null;
    this.rallyView = null;
    this.canyonView = null;
    this.lots = {};
    this.makeLand = {};
    delete this.clocks.mars;
  }

  /** The phone took the graphics card away for a while (a call, another app) and gave it back empty.
   * The far places keep no copy of their shapes to fill it from, so they are made again. */
  private refill = () => {
    // The card is empty already: there is nothing on it to take off.
    const off = (group: THREE.Object3D) => group.removeFromParent();
    this.forget('mars', off);
    this.forget('jungle', off);
    this.painted = false;
    this.bound = this.rally ? RACE_LOTS[this.track.id] : ALL_MARS;
    if (this.place !== 'space') this.buildPlace();
    this.bound = ALL_MARS;
  };

  /** Gets a far place readier for up to `ms`. True once you can come out into it. */
  private prepare(place: Place, ms: number): boolean {
    if (place === 'space') return true;
    if (place === 'jungle')
      return !!this.jungleComing()?.work(ms, this.renderer, this.scene, this.camera);
    // The desert's door to the jungle comes with the desert.
    this.loadSide();
    return this.bring(ALL_MARS, ms);
  }

  /** All that this race needs of Mars, readier by up to `ms`. True once it is there. (null: all of Mars.) */
  private readyFor(which: RaceTrack['id'] | null, ms: number): boolean {
    if (!which) return this.prepare('mars', ms);
    return this.bring(RACE_LOTS[which], ms);
  }

  /** Fetches the other side of Mars, once: its door then stands in the desert. */
  private loadSide(): Promise<void> {
    this.sideLoading ??= import('./jungle-side').then(
      (side) => {
        this.side = side;
        this.desertDoor = side.desertDoor();
        this.desertDoor.group.visible = this.place === 'mars';
        this.scene.add(this.desertDoor.group);
      },
      () => {
        // No signal: the next try over the desert, or at the door, fetches it again.
        this.sideLoading = null;
      },
    );
    return this.sideLoading;
  }

  /** Out of your mothership: down the last of the launch tunnel and through the triangle gate, to where
   * the fight begins. It waits until the first pictures are drawn, then calls `out`. */
  depart(out?: () => void) {
    if (this.place !== 'space' || this.rally) return out?.();
    this.leavingAt = 0;
    this.settle = out ? 4 : 1;
    this.onOut = out ?? null;
    this.leave(0);
    this.snapCamera();
    this.sendStatus(true);
  }

  /** One step out of the mothership: you, and your squadron closing in round you. */
  private leave(dt: number) {
    if (this.settle > 0) {
      this.settle--;
      if (this.settle === 0) {
        this.onOut?.();
        this.onOut = null;
      }
    } else this.leavingAt += dt;
    const b = this.battle;
    const you = playerOf(b);
    const start = launchPoint(b.motherships[0], 0);
    const on = departAt(this.leavingAt);
    const f = forwardOf(you.yaw, 0);
    const [gate] = this.exitLine();
    // From the gate's own line to your place beside it.
    you.pos = start.map((v, i) => v + (gate[i] - v) * on.line - f[i] * on.left) as Vec3;
    you.speed = on.speed;
    you.roll = -LEAVE_LEAN * on.lean;
    for (const c of b.crafts) {
      if (c.wing < 0) continue;
      // Beside the tunnel until you are out, never ahead in its opening.
      const slot = wingSlot(b, c.wing);
      const wide = 1 + LEAVE_APART * on.apart;
      const ahead = f[0] * (slot[0] - you.pos[0]) + f[2] * (slot[2] - you.pos[2]);
      c.pos = slot.map((v, i) => {
        const on0 = you.pos[i] + f[i] * ahead;
        return on0 + (v - on0) * wide;
      }) as Vec3;
    }
    if (this.leavingAt < DEPART_TIME) return;
    this.leavingAt = -1;
    you.pos = start;
    you.speed = CRUISE;
    you.roll = 0;
    this.sendStatus(true);
  }

  /** The line you leave by, at the height you fly: where it passes your starting point, and its way. */
  private exitLine(): [Vec3, number] {
    const m = this.battle.motherships[0];
    const [x, y, z] = launchPoint(m, 0);
    const [fx, , fz] = forwardOf(m.yaw, 0);
    const along = (x - m.pos[0]) * fx + (z - m.pos[2]) * fz;
    return [[m.pos[0] + fx * along, y, m.pos[2] + fz * along], m.yaw];
  }

  /** Stands the gate on the carrier's prow, its tunnel running back into the hull. */
  private placeExit() {
    const [[x, y, z], yaw] = this.exitLine();
    const back = EXIT_AT + EXIT_GATE.long;
    const g = this.exit.group;
    g.position.set(x - Math.sin(yaw) * back, y - EXIT_FLY, z - Math.cos(yaw) * back);
    g.rotation.y = yaw;
  }

  /** Through the tunnel to a place (null: out of a portal's other end). */
  private rideTo(to: Place | null) {
    this.entry.at.copy(this.camera.position);
    this.entry.turn.copy(this.camera.quaternion);
    this.seeShip();
    this.tunnel.begin(to ?? this.place);
    this.tunnelAt = 0;
    this.beyond = 0;
    this.tunnelTo = to;
    this.sendStatus(true);
    if (to === 'jungle' && !this.side)
      this.loadSide().then(() => {
        if (this.side || this.tunnelTo !== 'jungle') return;
        this.tunnelTo = null;
        this.onEvent({ type: 'radio', who: 'commander', text: DOOR_SHUT });
      });
  }

  /** Through the gate: the fight starts over in the other place, and you come out of its gate. `quiet`:
   * on your way to a race's grid, where nobody has to tell you how to find it. */
  goTo(place: Place, quiet = false) {
    const from = this.place;
    this.place = place;
    // Before anything is built: the ships here mirror this place. Buildings keep the even light
    // (scene.environment) their golds and coppers were chosen in.
    this.env = this.mirrors.of(place);
    const lockOn = this.battle.lockOn;
    this.newRound(place);
    arriveAtGate(this.battle, from);
    this.cameOut = place === 'mars' && from !== 'jungle' && !quiet ? 0 : -1;
    setLockOn(this.battle, lockOn);
    this.buildProps();
    this.buildFighters();
    if (this.cameOut === 0) this.mars?.arrive(this.t);
    this.trails.clear();
    this.smoke.clear();
    this.debris.clear();
    this.beams.clear();
    this.snapCamera();
    this.sendStatus(true);
    if (!quiet) this.onEvent({ type: 'radio', who: 'commander', text: ARRIVALS[place] });
  }

  /** Takes a new design: the props are rebuilt and the battle starts over with it. New paint alone
   * only changes your ship. */
  setDesign(d: SpaceDesign) {
    const paintOnly = sameButPaint(d, this.design);
    this.design = d;
    if (paintOnly) {
      this.repaint();
      return;
    }
    const lockOn = this.battle.lockOn;
    this.newRound(this.place);
    setLockOn(this.battle, lockOn);
    this.buildProps();
    this.buildFighters();
    if (!this.showing) this.snapCamera();
    this.sendStatus(true);
  }

  /** Shows one category's element up close while the battle waits; null goes back to the fight.
   * `menu`: in the start menu, whose two halves leave a gap for it on a wide screen. */
  show(cat: SpaceCategoryId | null, menu = false) {
    this.showing = cat;
    this.menuOpen = menu;
    if (!cat) this.snapCamera();
  }

  /** Your finger on the start menu's ship: spins it, and tips it a little. */
  spinShip(dx: number, dy: number, dt: number) {
    dragStand(this.stand, dx, dy, dt);
  }

  letGoShip() {
    releaseStand(this.stand);
  }

  /** Turns your ship's back to you, to choose its reactors; false lets it turn on. */
  showBack(on: boolean) {
    faceStand(this.stand, on ? BACK_YAW : null);
  }

  /** Hangs it lower while you choose its hull, so that you see who sits in it. */
  showHull(on: boolean) {
    this.low = on;
  }

  /** The ships the design space shows on its turntable for a category (none for the rest). */
  showroomCrafts(cat: SpaceCategoryId): Craft[] {
    const b = this.battle;
    if (cat === 'ship' || cat in DEFAULT_SHIP_LOOK) return [playerOf(b)];
    if (cat === 'wingmen')
      return b.crafts.filter((c) => c.side === 'ember' && !c.player).slice(0, 1);
    if (cat !== 'pirates') return [];
    const g = b.crafts.find((c) => c.kind === 'gunship');
    const s = b.crafts.find((c) => c.kind === 'sputnik');
    return [g, s].filter((c): c is Craft => !!c);
  }

  /** Where the camera looks at the element shown, and how far off it circles (0: it stays put). */
  showcase(cat: SpaceCategoryId): { at: THREE.Vector3; d: number; face?: number } {
    const b = this.battle;
    const v = (p: Vec3) => new THREE.Vector3(...p);
    switch (cat) {
      case 'ship':
      case 'colour':
      case 'wear':
      case 'glass':
      case 'engine':
      case 'neon':
      case 'lines':
      case 'wingmen':
      case 'pirates':
        return { at: v(SHOWROOM), d: 0 };
      case 'motherships':
      case 'flagship':
        return { at: v(b.motherships[1].pos), d: 1150, face: Math.PI - 0.6 };
      case 'carrier':
        return { at: v(b.motherships[0].pos), d: 520, face: 0.6 };
      case 'station':
        return { at: v(STATION_AT), d: 330, face: this.station.rotation.y };
      case 'portal':
        return { at: v(PORTAL_AT), d: 250, face: PORTAL_A.yaw };
      case 'rocks': {
        const big = b.rocks.reduce((a, r) => (r.r > a.r ? r : a), b.rocks[0]);
        return { at: v(big ? big.pos : [0, 0, 0]), d: big ? big.r * 5 : 300 };
      }
      case 'mines': {
        // The chosen station from the side you come to it, or the town for all of them.
        const o = OUTPOSTS.find((x) => x.kind === this.design.mines) ?? OUTPOSTS[0];
        const [, , z] = outpostAxes(o);
        return { at: v(o.pos), d: o.reach * 1.9, face: Math.atan2(-z[0], -z[2]) };
      }
      default:
        // The planet and the sky: the whole scene from behind your carrier.
        return {
          at: this.planet.position.clone().multiplyScalar(cat === 'planet' ? 1 : 0.15),
          d: 0,
        };
    }
  }

  private showcaseCamera() {
    if (!this.showing) return;
    const { at, d, face } = this.showcase(this.showing);
    const ships = this.showroomCrafts(this.showing);
    if (ships.length > 0) {
      // A turntable above the field, Jupiter behind it.
      ships.forEach((c, i) => {
        const g = this.views.get(c.id)?.group;
        if (!g) return;
        g.visible = true;
        g.position.copy(at).add(new THREE.Vector3((i - (ships.length - 1) / 2) * 9, 0, 0));
        if (c.player) {
          // Turned on its height, then tipped toward the camera.
          g.quaternion
            .setFromAxisAngle(SCREEN_RIGHT, this.stand.pitch)
            .multiply(TURN.setFromAxisAngle(UP, this.stand.yaw));
        } else g.rotation.set(-0.1, this.t * 0.5, 0, 'YXZ');
      });
      this.camera.position
        .copy(at)
        .addScaledVector(JUPITER_DIR, -(ships.length > 1 ? 22 : this.camera.aspect < 1 ? 19 : 15))
        .add(new THREE.Vector3(0, 3.5, 0));
    } else if (d === 0) {
      this.camera.position.set(-500, 260, EMBER_AT[2] - 450);
    } else {
      // Sway round the side it faces, or circle all the way round.
      const a = face === undefined ? this.t * 0.25 : face + Math.sin(this.t * 0.3) * 0.6;
      this.camera.position.set(at.x + Math.sin(a) * d, at.y + d * 0.3, at.z + Math.cos(a) * d);
    }
    this.camera.up.set(0, 1, 0);
    // Upright on a phone the menu fills the lower half: the ship turns a little above the middle.
    if (ships.length > 0 && this.camera.aspect < 1)
      this.camera.lookAt(
        at.x,
        at.y - showLift(this.camera.aspect) + (this.low ? HULL_DROP : 0),
        at.z,
      );
    else this.camera.lookAt(at);
    // Between the menu's two halves, which are not equally wide.
    if (this.menuOpen && this.camera.aspect >= 1)
      this.camera.rotateY(-MENU_GAP * this.camera.aspect);
  }

  /**
   * Down to the sand for a race, straight there when the fight is somewhere else. `ride` is what you
   * race on, `which` the race and `as` who you are on a bike; left out, the ones you had.
   */
  startRally(
    ride: RallyRide = this.rallyRide,
    which: RaceTrack['id'] = this.track.id,
    as: RacerId = this.rallyAs,
  ) {
    if (this.tunnelAt >= 0 || this.landing || (this.rally && this.rally.phase !== 'done')) return;
    this.rallyRide = ride;
    this.rallyAs = as;
    this.track = TRACKS[which];
    this.showing = null;
    if (this.place !== 'mars' || !this.has(RACE_LOTS[which])) {
      this.land(which, () => this.toGrid(), true);
      return;
    }
    this.toGrid();
  }

  /** Straight to the fight over Mars, from a menu. */
  flyMars() {
    if (this.tunnelAt >= 0 || this.landing || this.place === 'mars') return;
    this.showing = null;
    this.land(null, () => {});
  }

  /** A menu that leads to this race covers the whole game (null: it is gone again). */
  cover(which: RaceTrack['id'] | null) {
    this.covered = which;
    if (which === 'canyon') this.callFolk();
  }

  /** The people of the canyon are files: fetched while the rest is built, not after it. */
  private callFolk() {
    // One that does not come is asked for again by whoever wants to draw it, and told of there.
    for (const file of [FOLK_FILE, ARMY_FILE]) loadFolk(file).catch(() => {});
  }

  /** Down on Mars without a gate or a tunnel: chosen in a menu, the way there is only waiting. The
   * game holds, unseen, until Mars is there. */
  private land(which: RaceTrack['id'] | null, then: () => void, quiet = false) {
    this.covered = null;
    if (which === 'canyon') this.callFolk();
    const lots = which ? RACE_LOTS[which] : ALL_MARS;
    this.landing = {
      which,
      go: () => {
        if (this.place !== 'mars') {
          this.bound = lots;
          this.swapTo('mars', quiet);
          this.bound = ALL_MARS;
        }
        then();
      },
    };
    this.sendStatus(true);
  }

  /** The other place in this one's stead. */
  private swapTo(to: Place, quiet = false) {
    const from = this.place;
    this.goTo(to, quiet);
    // The jungle is quick to make again, so it is not kept beside all of Mars.
    if (from === 'jungle') this.forget('jungle');
  }

  private toGrid() {
    this.cameOut = -1;
    if (this.battle.phase !== 'fight' || !playerOf(this.battle).alive) this.reset();
    const b = this.battle;
    b.bolts = [];
    b.lock = null;
    b.chasers = 0;
    b.repairing = false;
    if (this.rallyRide !== 'ship' && !this.rallyBike?.is(this.rallyRide, this.rallyAs)) {
      if (this.rallyBike) this.scene.remove(this.rallyBike.group);
      this.rallyBike?.dispose();
      this.rallyBike = new RallyBike(this.rallyRide, this.env, !this.phone, this.rallyAs);
      this.scene.add(this.rallyBike.group);
    }
    const as = this.rallyRide === 'ship' ? '' : this.rallyAs;
    this.rally =
      this.rallyRide === 'ship'
        ? newRally(this.track)
        : newRally(
            this.track,
            as,
            raceHandling(bikeOf(goesLike(this.rallyAs, this.rallyRide)).feel),
            this.track.id === 'canyon' ? loadTune(as) : asItCame(),
          );
    if (this.finale?.track !== this.track || this.finale.as !== as) {
      this.finale?.dispose();
      this.finale = new FinaleShow(this.track, as, this.phone, (group) => {
        // Their shaders are made while you race, not as the picture cuts to them.
        this.renderer.compileAsync(group, this.camera, this.scene).catch(() => {});
      });
      this.scene.add(this.finale.group);
    }
    this.finale.reset();
    this.tuned = false;
    shipFollows(playerOf(b), yourRacer(this.rally));
    this.trails.clear();
    this.smoke.clear();
    this.debris.clear();
    this.blasts.clear();
    this.boostEase = 0;
    this.snapCamera();
    const { id } = this.track;
    this.film = { shots: shotsFor(id, this.filmed.has(id)), t: 0 };
    this.sound.score(
      this.filmed.has(id) ? 'start-short' : id === 'canyon' ? 'start-canyon' : 'start',
    );
    this.filmed.add(id);
    this.sendStatus(true);
  }

  /** The film is over, or you have seen enough of it: the count begins. */
  endFilm() {
    if (!this.film || !this.rally) return;
    const whole = this.film.t >= lengthOf(this.film.shots);
    this.film = null;
    // Seen whole, the last beat rings into the count.
    this.sound.endScore(!whole);
    if (!whole) this.snapCamera();
    this.battle.events = this.rally.events;
    for (const e of this.rally.events) this.onEvent(e);
    this.sendStatus(true);
  }

  /** After the race you go to your team, once the party is over. Only a bike has a team, and their
   * stations stand in the canyon. */
  private get pitTime(): SpaceStatus['pit'] {
    const theirs = this.onBike() && this.track.id === 'canyon' && this.rally?.phase === 'done';
    if (!theirs || this.tuned) return null;
    return this.finale?.over ? 'now' : 'soon';
  }
  /** At your team's station, or back from it. */
  private atPit() {
    const { rally } = this;
    const here = this.pitTime === 'now';
    if (this.finale) this.finale.group.visible = !here;
    if (!here || !rally) {
      if (!this.pit) return;
      this.pit.leave();
      this.pit = null;
      if (rally) this.snapCamera();
    } else if (!this.pit) {
      const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      this.pit = new PitView(this.camera, pitSpot(teamOf(this.rallyAs)), rally, calm);
    }
  }
  /** The party after the race, while the picture is on it. */
  private get party(): FinaleShow | null {
    return this.finale?.on && !this.pit ? this.finale : null;
  }
  /** What is drawn of the race: at the station only you. */
  private get seen(): Rally | null {
    return this.pit?.race ?? this.rally;
  }
  lookPit(look: PitLook) {
    if (this.pit) this.pit.look = look;
  }
  /** Where the face of whoever speaks for your team is on the screen. */
  pitMouth(): Mouth | null {
    return this.pit?.mouth(this.width, this.height) ?? null;
  }
  /** Done at the station: the result. */
  goOn() {
    if (this.pitTime !== 'now') return;
    this.tuned = true;
    this.sendStatus(true);
  }

  /** Enough of the party: the result. */
  endFinale() {
    if (!this.finale?.film) return;
    this.finale.end();
    this.sound.endScore(true);
    this.sendStatus(true);
  }

  /** After the line: the party by itself, and what you hear of it. */
  private celebrate(rally: Rally, dt: number) {
    const show = this.finale;
    if (!show) return;
    const film = show.film;
    const cue = show.step(rally, dt);
    if (cue === 'begin') this.sound.score(standings(rally)[0] === 'you' ? 'start' : 'start-short');
    if (cue === 'five' || cue === 'applause') this.sound.hands(cue);
    if (film && !show.film) this.sound.endScore(false);
    if (cue === 'begin' || film !== show.film) this.sendStatus(true);
  }

  /** The drone round the party. */
  private filmFinale({ eye, look, lens }: DroneView) {
    this.snapCamera();
    // On a phone held upright it stands further back, or only the first step would be seen.
    const back = 1 + 0.75 * Math.max(0, Math.min(1, (1.2 - this.width / this.height) / 0.7));
    const [x, y, z] = eye.map((e, i) => look[i] + (e - look[i]) * back);
    this.camera.position.set(
      x + 0.05 * Math.sin(this.t * 1.3),
      y + 0.05 * Math.sin(this.t * 1.9 + 1),
      z,
    );
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(...look);
    this.camera.fov = lens * (fovFor(this.width, this.height) / fovFor(16, 9));
    this.camera.updateProjectionMatrix();
  }

  /** The drone's own view of the start, turning into the one you race with. */
  private drone(dt: number) {
    if (!this.film) return;
    this.film.t += dt;
    const view = droneAt(this.track, this.film.shots, this.film.t);
    if (!view) {
      this.endFilm();
      this.chase(dt);
      return;
    }
    // The chase camera waits where it will be.
    this.snapCamera();
    // Held in the wind: never quite still.
    const sway = (1 - view.home) * 0.25;
    const eye = new THREE.Vector3(...view.eye).lerp(this.camPos, view.home);
    eye.x += sway * Math.sin(this.t * 1.9);
    eye.y += sway * Math.sin(this.t * 2.7 + 1);
    this.camera.position.set(...holdOff(this.place, eye.toArray(), SAND_CLEAR));
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(new THREE.Vector3(...view.look).lerp(this.camLook, view.home));
    // On a phone held upright the lens is wider, as it is for the race.
    const own = fovFor(this.width, this.height);
    const lens = view.lens * (own / fovFor(16, 9));
    this.camera.fov = lens + (own - lens) * view.home;
    this.camera.updateProjectionMatrix();
  }

  /** Off the sand and back into the fight, climbing away with your squadron round you. */
  endRally() {
    if (!this.rally) return;
    const deep = this.rally.track.id === 'canyon';
    this.rally = null;
    this.finale?.reset();
    this.film = null;
    this.sound.score(null);
    this.rallyRest = RALLY_REST;
    const you = playerOf(this.battle);
    // Out of the canyon you are set down over its rim, with sky all round.
    const up = deep ? marsFloor(you.pos) + OVER_CANYON : you.pos[1] + 30;
    you.pos = [you.pos[0], up, you.pos[2]];
    you.pitch = 0.45;
    you.roll = 0;
    you.speed = CRUISE;
    formWing(this.battle);
    this.trails.clear();
    this.snapCamera();
    this.sendStatus(true);
  }

  /** One step of the race, your ship riding along with your racer. */
  private race(rally: Rally, dt: number) {
    const b = this.battle;
    const you = playerOf(b);
    // A faster ship is a little faster on the sand too, never so much that it decides the race.
    const quick = this.rallyRide !== 'ship' ? 1 : 1 + (traitsOf(you.kind).speed - 1) * 0.3;
    stepRally(rally, this.pad, dt, quick);
    const was = you.pos;
    shipFollows(you, yourRacer(rally));
    // Lifted back to the track: the view goes with you.
    if (Math.hypot(you.pos[0] - was[0], you.pos[2] - was[2]) > 40) {
      this.trails.clear();
      this.snapCamera();
    }
    b.events = rally.events;
  }

  /** A fresh battle in a place, with its mission, supernova, swarm, voices and war. */
  private newRound(place: Place, seed?: number) {
    this.leavingAt = -1;
    this.onOut?.();
    this.onOut = null;
    this.rally = null;
    this.finale?.reset();
    this.film = null;
    this.rallyRest = 0;
    this.battle = newBattle(seed, {
      ...setupOf(this.design),
      place,
      mods: this.mods,
      jungle: this.side?.JUNGLE_SOLIDS,
    });
    this.mission = newMission(this.battle);
    this.nova = newNova();
    this.swarm = newSwarm();
    this.boarding = newBoarding();
    this.voice = newVoice();
    this.war = newWar(this.battle);
  }

  /** Starts the battle over. */
  reset() {
    const lockOn = this.battle.lockOn;
    this.newRound(this.place);
    setLockOn(this.battle, lockOn);
    this.pad = { ...IDLE_PAD };
    this.buildFighters();
    this.trails.clear();
    this.smoke.clear();
    this.debris.clear();
    this.beams.clear();
    this.blasts.clear();
    this.snapCamera();
    this.sendStatus(true);
  }

  /** The gold shot of the story: nothing you fly stands it. */
  strike() {
    const you = playerOf(this.battle);
    if (!you.alive) return;
    this.shot.fire(new THREE.Vector3(...you.pos));
    this.battle.shield = 0;
    damage(this.battle, you, 9999);
    this.beams.bloom(you.pos, 20, 1.2);
    this.boom(you.pos, 26, 0.9);
    this.shake = 1;
    this.warpKick = 0.6;
  }

  setLockOn(on: boolean) {
    setLockOn(this.battle, on);
    this.sendStatus(true);
  }

  nextLock() {
    nextLock(this.battle);
  }

  /** A barrel roll to the right (+1) or left (-1); false while it cools down. */
  roll(dir: number): boolean {
    return startRoll(this.battle, dir);
  }

  /** Takes this gun. */
  setWeapon(id: WeaponId) {
    this.battle.weapon = id;
    this.sendStatus(true);
  }

  /** Switches to your next gun. */
  nextWeapon(): WeaponId {
    const w = nextWeapon(this.battle);
    this.sendStatus(true);
    return w;
  }

  /** Takes this attack: a gun and the choice inside it (kept for the next battles too). */
  setMod(id: WeaponId, mod: ModId) {
    setMod(this.battle, id, mod);
    this.mods = { ...this.battle.mods };
    this.sendStatus(true);
  }

  /** Your Shockwave: false until it is charged and a pirate is in its reach. */
  shockwave(): boolean {
    return !this.rally && shockwave(this.battle);
  }

  /** Changes the choice inside the gun in hand (kept for the next battles too). */
  nextMod(): ModId {
    const m = nextMod(this.battle);
    this.mods = { ...this.battle.mods };
    this.sendStatus(true);
    return m;
  }

  /** The next camera view: chase, far, cockpit. */
  nextView(): ViewId {
    this.view = VIEWS[(VIEWS.indexOf(this.view) + 1) % VIEWS.length];
    this.sendStatus(true);
    return this.view;
  }

  /** Calls your squadron out of the carrier: false while it cools down or flies. */
  callWing(): boolean {
    const ok = callWing(this.battle);
    if (ok) {
      // They come out at your carrier: start them in their slots' direction.
      this.sendStatus(true);
    }
    return ok;
  }

  resize(w: number, h: number) {
    this.width = Math.max(1, w);
    this.height = Math.max(1, h);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.fov = fovFor(this.width, this.height);
    this.camera.updateProjectionMatrix();
  }

  start() {
    // The tunnel's shaders are made ready now, not as you first fly in.
    this.renderer.compile(this.tunnel.scene, this.tunnel.camera);
    const loop = (now: number) => {
      const took = this.last ? (now - this.last) / 1000 : 1 / 60;
      this.last = now;
      // A far place being made ready costs time of its own: that says nothing about the drawing.
      const ratio = this.readying ? null : budgetFrame(this.budget, took);
      if (ratio !== null) this.sharpen(ratio);
      if (!standing()) this.frame(Math.min(0.05, took));
      // In the garage before a race: it has a picture of its own to draw beside this.
      else if (this.covered) this.readyFor(this.covered, PIECE_TIME);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Draws at a new sharpness. Going down means the device is too slow: the glow goes too, and
   * stays off so it does not come and go. */
  private sharpen(ratio: number) {
    if (ratio < this.renderer.getPixelRatio()) this.glow.on = false;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
  }

  /** One step: the rules, then the picture. */
  frame(dt: number) {
    this.t += dt;
    this.readying = false;
    // A race made only what it shows of Mars. Out of it you can fly anywhere: first the rest is made.
    if (this.place === 'mars' && !this.rally && !this.landing && !this.covered && !this.marsReady)
      this.land(null, () => {});
    const { landing } = this;
    const bound = landing?.which ?? this.covered;
    if (landing || bound) {
      this.readying = true;
      const there = this.readyFor(bound, COVERED_TIME);
      if (!landing || !there) return;
      this.landing = null;
      this.unseen = UNSEEN;
      landing.go();
      this.settledAt = performance.now();
    }
    if (this.unmade) return;
    // Drawing with a shader that is still being made would stop the page until it is.
    if (this.settledAt) {
      this.readying = true;
      if (!shadersMade(this.renderer) && performance.now() - this.settledAt < PATIENCE) return;
      this.settledAt = 0;
    }
    // The start menu and the design space are quiet: Mars comes nearer there, a piece at a time. So it
    // does on your way to its gate, so that the tunnel need not wait for it.
    if (this.tunnelAt < 0 && !this.marsReady && (this.showing || this.marsAhead())) {
      this.readying = true;
      this.prepare('mars', this.showing ? PIECE_TIME : AHEAD_TIME);
    }
    // Riding the tunnel: the fight holds; early on, the other place is swapped in behind it.
    if (this.tunnelAt >= 0) {
      this.tunnelAt += dt;
      // The far side still on its way: the ride goes on until it is here.
      if (this.tunnelTo && !this.prepare(this.tunnelTo, PIECE_TIME)) {
        this.readying = true;
        this.hold(TUNNEL_SWAP * 0.95);
      }
      if (this.tunnelTo && this.tunnelAt >= TUNNEL_SWAP) {
        const to = this.tunnelTo;
        this.tunnelTo = null;
        this.swapTo(to);
        this.swappedAt = performance.now();
      }
      if (this.swappedAt) {
        this.readying = true;
        // Drawing with a shader that is still being made would stop the page: you fly on until then.
        if (!shadersMade(this.renderer) && performance.now() - this.swappedAt < PATIENCE)
          this.hold(TUNNEL_SWAP);
        else {
          this.swappedAt = 0;
          // Drawn once out of sight, so it is ready when you come out into it.
          this.wake = 2;
        }
      }
      if (this.tunnelAt >= TUNNEL_TIME) this.tunnelAt = -1;
    }
    if (this.place === 'mars' && this.tunnelAt < 0 && !this.has(FOLK) && this.nearCanyon()) {
      this.readying = true;
      this.bring(FOLK, FOLK_TIME);
    }
    // Over the line: the rest of Mars comes nearer while you read who won.
    if (this.rally?.phase === 'done' && !this.marsReady) {
      this.readying = true;
      this.prepare('mars', FOLK_TIME);
    }
    this.rallyRest = Math.max(0, this.rallyRest - dt);
    const riding = this.tunnelAt >= 0;
    if (this.leavingAt >= 0 && !this.showing) this.leave(dt);
    if (riding || this.showing || this.leavingAt >= 0) this.battle.events = [];
    else if (this.film) this.battle.events = [];
    else if (this.rally) {
      // While they celebrate, the race stands still behind the picture.
      if (this.finale?.on) this.battle.events = [];
      else this.race(this.rally, dt);
      this.celebrate(this.rally, dt);
    } else {
      const before = playerOf(this.battle).pos;
      this.battle.clock = this.t;
      step(this.battle, this.pad, dt);
      stepMission(this.battle, this.mission, dt);
      if (this.battle.place === 'space') {
        stepNova(this.battle, this.nova, dt);
        // The ball of light and its drones would be one thing too many in the story's first minute.
        if (!this.story) stepSwarm(this.battle, this.swarm, dt);
        stepWar(this.battle, this.war, dt);
      }
      stepBoarding(this.battle, this.boarding, this.pad, dt);
      if (this.story) keepFlying(this.battle);
      stepVoice(this.battle, this.voice, dt);
      const you = playerOf(this.battle);
      if (this.place === 'mars' && you.alive && this.rallyRest <= 0) {
        if (entersRally(before, you.pos)) this.startRally(undefined, 'rally');
        else if (entersCanyon(before, you.pos)) this.startRally(undefined, 'canyon');
      }
    }
    this.hear(dt);
    for (const e of this.battle.events) {
      if (e.type === 'travel') {
        this.onEvent(e);
        // The story has its own way down to Mars.
        if (this.story) continue;
        this.rideTo(e.to);
        break;
      }
      if (e.type === 'boom') {
        // Your own ship's end is the biggest of all, and shakes the view.
        const you = playerOf(this.battle);
        const yours = !you.alive && dist(e.pos, you.pos) < 2;
        if (yours) this.shake = 1;
        this.boom(
          e.pos,
          e.big ? 220 : yours ? 60 : e.kind === 'sputnik' ? 16 : e.kind === 'bigsputnik' ? 36 : 28,
          e.big ? 3 : yours ? 2.2 : 1.3,
        );
        if (e.big) this.debris.burst(e.pos, 36, 7);
        else this.debris.burst(e.pos, e.kind === 'sputnik' ? 5 : 9);
      }
      // An Echo or a Lance lands in a bloom of its own light, not a spark.
      if (e.type === 'hit' && e.look === 'lance') this.beams.bloom(e.pos, 14);
      else if (e.type === 'hit' && e.look !== 'echo') this.boom(e.pos, 5, 0.25);
      if (e.type === 'shockwave') {
        this.beams.wave(e.pos);
        for (const id of e.struck)
          this.rays.add(() => playerOf(this.battle).pos, this.onCraft(id, e.pos));
        this.waveEase = 1;
        this.warpKick = Math.max(this.warpKick, 0.5);
        this.shake = Math.max(this.shake, 0.6);
      }
      // Downed: a wing breaks off in a burst of pieces; the fall and the boom come after.
      if (e.type === 'wreck') {
        this.views.get(e.id)?.breakWing();
        this.boom(e.pos, 10, 0.5);
        this.debris.burst(e.pos, 6, 2);
        if (e.player) this.shake = 1;
      }
      // Through a boost ring: a punch of speed you see, the view kicking wide, shock rings thrown back.
      if (e.type === 'hoop') {
        this.sonic.trigger();
        this.warpKick = Math.max(this.warpKick, HOOP_KICK);
      }
      if (e.type === 'sonic') {
        this.sonic.trigger();
        this.warpKick = Math.max(this.warpKick, 0.45);
      }
      if (e.type === 'arc') this.arcs.add(e.from, this.onCraft(e.id, e.to));
      // The Shock ray holds on: from your nose to the pirate it struck, as you both move.
      if (e.type === 'ray') this.rays.add(e.hit ? this.nose : e.from, this.onCraft(e.id, e.to));
      if (e.type === 'bite') {
        const at = this.boardersPic.where(e.id);
        if (at) this.boom(at.toArray(), 2.2, 0.22);
      }
      if (e.type === 'boarders' && e.what === 'on') this.shake = Math.max(this.shake, 0.4);
      if (e.type === 'shield') this.shieldShell.hit(e.broke);
      if (e.type === 'blast') this.boom(e.pos, e.size, e.far ? 2.6 : 1.1);
      if (e.type === 'bump' || (e.type === 'hit' && e.side === 'raider' && this.hitsYou(e.pos)))
        this.shake = Math.max(this.shake, 0.5);
      // A gun or tower blowing apart: a bigger fireball and a spray of pieces.
      if (e.type === 'target' && e.what !== 'cruiser') {
        this.boom(e.pos, e.what === 'tower' ? 90 : 55, 1.6);
        this.debris.burst(e.pos, e.what === 'tower' ? 26 : 16, 4);
      }
      if (e.type === 'rally') {
        if (e.what === 'land') this.shake = Math.max(this.shake, 0.6);
        if (e.what === 'flip') this.shake = Math.max(this.shake, 1);
        if (e.what === 'splash') this.shake = Math.max(this.shake, 0.3);
      }
      if (e.type === 'bump' && !this.rally) this.boom(e.pos, 8, 0.4);
      if (e.type === 'mine') this.boom(e.pos, 20, 0.9);
      if (e.type === 'warp') {
        // Every portal takes the tunnel, not only the gate to Mars (asked 2026-12-21). It opens in
        // the view you had; the camera waits at the other end.
        this.rideTo(null);
        this.snapCamera();
      }
      if (
        e.type === 'warp' ||
        e.type === 'hoop' ||
        e.type === 'mine' ||
        e.type === 'streak' ||
        e.type === 'chased' ||
        e.type === 'repair' ||
        e.type === 'radio' ||
        e.type === 'part' ||
        e.type === 'fixed' ||
        e.type === 'nova' ||
        e.type === 'wreck' ||
        e.type === 'jammed' ||
        e.type === 'charged' ||
        e.type === 'wing' ||
        e.type === 'boarders' ||
        e.type === 'sonic' ||
        e.type === 'rally'
      )
        this.onEvent(e);
    }
    this.draw(dt);
    this.driftWorld();
    for (const { o, at } of this.sky) o.position.copy(at).add(this.camera.position);
    this.shot.update(dt);
    this.planet.position
      .copy(this.story ? MARS_BELOW.dir : JUPITER_DIR)
      .multiplyScalar(this.story ? MARS_BELOW.far : JUPITER_DISTANCE)
      .add(this.camera.position);
    if (this.story) this.planet.userData.tick(this.t);
    else turnPlanet(this.planet, this.t);
    // The world's own time, not the game's: everybody sees the rings meet on the hour.
    this.clocks[this.battle.place]?.follow(worldTime(), this.camera);
    this.lightSky();
    if (this.place === 'space' && !this.painted) {
      paintPlanet(this.planet, this.renderer);
      this.painted = true;
    }
    this.drawTunnel();
    this.glow.draw(
      this.renderer,
      this.place,
      this.camera,
      this.tunnelAt < 0 ? this.sunWay() : null,
    );
    if (this.unseen > 0) this.sendStatus(--this.unseen === 0);
    else this.sendStatus(false);
  }

  /** Whether you are near enough to the canyon to meet its people soon. In the Mars Rally you never are. */
  private nearCanyon(): boolean {
    if (this.rally) return this.rally.track.id === 'canyon';
    const [x, , z] = playerOf(this.battle).pos;
    return x < MOUTH.x || Math.hypot(x - MOUTH.x, z - MOUTH.z) < FOLK_NEAR;
  }

  /** Whether you are flying at the gate to Mars, from near by. (The jungle waits for its tunnel: made
   * beside all of Mars for someone who then turns away, it would fill a phone.) */
  private marsAhead(): boolean {
    if (this.place !== 'space' || this.rally || this.story || this.leavingAt >= 0) return false;
    const { gate } = this.battle;
    const you = playerOf(this.battle);
    const nose = forwardOf(you.yaw, you.pitch);
    const far = dist(gate.pos, you.pos);
    const straight = gate.pos.reduce((sum, v, i) => sum + (v - you.pos[i]) * nose[i], 0);
    return far < AHEAD_NEAR && straight > AHEAD_STRAIGHT * far;
  }

  /** The way to the sun's disc from here. */
  private sunWay(): THREE.Vector3 {
    if (this.place === 'mars') return AIR.uSun.value;
    if (this.place === 'jungle') return JUNGLE_DISC;
    return this.way.copy(this.sun.position).normalize();
  }

  /** The ride waits at a moment for the far side, still flying on. */
  private hold(at: number) {
    if (this.tunnelAt <= at) return;
    this.beyond += alongAt(this.tunnelAt) - alongAt(at);
    this.tunnelAt = at;
  }

  /** Keeps your ship's place before the camera, and how it is turned there. */
  private seeShip() {
    const ship = this.views.get(playerOf(this.battle).id)?.group;
    if (!ship) return;
    this.camera.updateMatrixWorld();
    this.camera.worldToLocal(this.entry.ship.copy(ship.position));
    this.entry.lean.copy(this.camera.quaternion).invert().multiply(ship.quaternion);
  }

  /** Until the other place is there, the view you went in with; then the world comes nearer as you fly
   * out into it. */
  private driftWorld() {
    if (this.tunnelAt < 0) return;
    if (this.tunnelAt < TUNNEL_SWAP) {
      this.camera.position.copy(this.entry.at);
      this.camera.quaternion.copy(this.entry.turn);
      return;
    }
    this.seeShip();
    const short = shortAt(this.tunnelAt);
    this.camera.translateZ(short);
    // Your squadron comes out with you.
    const back = this.camera.getWorldDirection(this.way).multiplyScalar(-short);
    for (const c of this.battle.crafts)
      if (c.wing >= 0) this.views.get(c.id)?.group.position.add(back);
  }

  /** The picture: the world, and over it the tunnel you fly through, your ship always before you in it. */
  private drawTunnel() {
    const ship = this.views.get(playerOf(this.battle).id)?.group;
    if (this.tunnelAt < 0) {
      if (ship && ship.parent !== this.scene) {
        this.scene.add(ship);
        turnMirror(ship, new THREE.Quaternion());
      }
      this.renderer.render(this.scene, this.camera);
      return;
    }
    const { tunnel } = this;
    tunnel.update(this.t, this.tunnelAt, this.beyond, this.camera);
    if (ship) {
      // From where the chase camera holds it to its place in the tunnel, and back at the end.
      ship.position
        .copy(this.entry.ship)
        .lerp(tunnel.ship.pos, tunnel.ship.share)
        .applyMatrix4(tunnel.camera.matrixWorld);
      ship.quaternion
        .copy(tunnel.camera.quaternion)
        .multiply(this.entry.lean.clone().slerp(tunnel.ship.turn, tunnel.ship.share));
      tunnel.scene.add(ship);
      // Its chrome goes on mirroring what lies round you in the world: the tunnel's camera looks
      // its own way, and a mirror turned with it would go black in one frame.
      const out = this.tunnelAt < TUNNEL_SWAP ? this.entry.turn : this.camera.quaternion;
      turnMirror(ship, tunnel.camera.quaternion.clone().multiply(out.clone().invert()));
    }
    const world = tunnel.worldShows || this.wake > 0;
    this.wake = Math.max(0, this.wake - 1);
    if (world) this.renderer.render(this.scene, this.camera);
    // Over the world its colours stay, but nothing in it stands before the tunnel.
    this.renderer.autoClearColor = !tunnel.worldShows;
    this.renderer.render(tunnel.scene, tunnel.camera);
    this.renderer.autoClearColor = true;
  }

  /** The sky's own light, frame by frame: in space the sun that sets behind the planet now and then,
   * over Mars the ships' haze, which takes the sky's colour wherever you look. */
  private lightSky() {
    if (this.battle.place === 'mars') {
      lightMars(this.scene, this.sun, this.fill);
      // Neither the sun nor the sky comes far into the old mine, but its lamps burn on at night.
      const dark = this.canyonView?.dark ?? 0;
      this.sun.intensity *= 1 - 0.55 * dark;
      this.fill.intensity *= 1 + 0.5 * dark;
      this.shineShips(1 - 0.72 * AIR.uNight.value);
      this.mars?.haze(this.camera, (this.scene.fog as THREE.FogExp2).color);
      return;
    }
    // Night is the desert's own: nowhere else reads its hour.
    setHour(0);
    this.shineShips(1);
    this.scene.environmentIntensity = 1;
    if (this.battle.place === 'jungle') {
      const way = this.camera.getWorldDirection(new THREE.Vector3());
      this.jungle?.haze(way, (this.scene.fog as THREE.FogExp2).color);
      return;
    }
    if (this.story) {
      this.sun.position.copy(SUN_DIR).multiplyScalar(100);
      this.sun.intensity = SPACE_SUN;
      this.paint.intensity = 14;
      this.paint.position
        .set(0, 3, 0)
        .applyQuaternion(this.camera.quaternion)
        .add(this.camera.position);
      return;
    }
    const k = this.design.planet === 'none' ? 0 : sunsetAt(this.t);
    const dir = new THREE.Vector3(...sunToward(SUN_DIR.toArray(), JUPITER_DIR.toArray(), k));
    const gone = hiddenBy(dir.toArray(), JUPITER_DIR.toArray(), JUPITER_RADIUS / JUPITER_DISTANCE);
    this.sunDisc.quaternion.setFromUnitVectors(SUN_DIR, dir);
    sunsetPlanet(this.planet, dir, k, gone);
    this.sun.position.copy(dir).multiplyScalar(100);
    this.sun.intensity = SPACE_SUN * (1 - 0.72 * gone);
    this.clocks.space?.sunlight(dir, 1 - 0.72 * gone);
  }

  /** Ships mirror the place by day (place-light.ts): at night less of it is left on their chrome. */
  private shineShips(k: number) {
    const now = Math.round(k * 32) / 32;
    for (const { group } of this.views.values()) {
      if ((group.userData.shine ?? 1) === now) continue;
      group.userData.shine = now;
      group.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        if (!(m instanceof THREE.MeshStandardMaterial)) return;
        m.userData.shine ??= m.envMapIntensity;
        m.envMapIntensity = m.userData.shine * now;
      });
    }
  }

  private placeCraft(c: Craft, v: FighterView, dt: number) {
    // A downed fighter still shows while it spins down, burning.
    v.group.visible =
      (c.alive || c.wreck > 0) && !(c.player && this.view === 'cockpit' && !this.film);
    if (!c.alive && c.wreck <= 0) return;
    if (c.alive && c.hp === c.maxHp) v.mend();
    v.group.position.set(...c.pos);
    // Low over the sand a wide ship rises as it leans, so its lower wing never cuts into the ground.
    if (c.player && this.rally)
      v.group.position.y += Math.max(
        0,
        Math.abs(Math.sin(c.roll)) * v.half - RACERS.you.ride + 0.4,
      );
    const spin = c.player ? rollTurn(this.battle) : 0;
    const [p, r] = tumbled(c.player && this.rally ? yourRacer(this.rally).flow.tumble : null);
    v.group.rotation.set(-c.pitch - p, c.yaw, c.roll + spin + r, 'YXZ');
    const falling = c.player && this.tunnelAt >= 0;
    const speedN = falling
      ? 1
      : Math.max(0, Math.min(1, (c.speed - CRUISE * 0.5) / (BOOST - CRUISE * 0.5)));
    v.update(this.t, dt, speedN, c.alive ? this.poseOf(c) : CRUISE_POSE);
  }

  /** How a ship is flying, for its moving parts: your pad, or an AI's turn and target. */
  private poseOf(c: Craft): Pose {
    const b = this.battle;
    if (c.player) {
      const fight = this.pad.fire || b.lock !== null || b.chasers > 0 ? 1 : 0;
      const boost = this.rally ? yourRacer(this.rally).flame : this.pad.boost || b.burst > 0;
      return { turn: this.pad.turn, fight: this.rally ? 0 : fight, boost };
    }
    const near = c.target !== null && b.crafts[c.target]?.alive;
    return { turn: -c.roll / 0.6, fight: near ? 1 : 0, boost: c.speed > BOOST * 0.9 };
  }

  /** Whether a pirate's hit landed on you (for the camera's shake). */
  private hitsYou(p: Vec3): boolean {
    return dist(p, playerOf(this.battle).pos) < 8;
  }

  /** The two race grounds of Mars, each with the race when it is run there. */
  private drawRaces(dt: number) {
    const tall = this.height * RATIO_STEPS[this.budget.step];
    const party = this.party;
    const drawn = party ? null : this.seen;
    const on = (id: RaceTrack['id']) => (drawn?.track.id === id ? drawn : null);
    // At the end the crowd is as close as it was at the start.
    const seen = (id: RaceTrack['id']) => (party?.track.id === id ? party.crowd : on(id));
    // The bearers clear the way as the drone comes down behind you.
    const left = this.film ? lengthOf(this.film.shots) - this.film.t : 0;
    const film = { on: !!this.film || !!party, clear: !!this.rally && left < HANDOVER };
    this.canyonView?.fans?.update({
      rally: seen('canyon'),
      party: !!party,
      film: film.on,
      clear: film.clear,
      t: this.t,
      dt,
      camera: this.camera,
    });
    const army = this.canyonView?.army;
    army?.update({ rally: on('canyon'), film: this.film, dt, camera: this.camera });
    if (army && army.stamp > 0) this.sound.boots(army.stamp);
    this.rallyView?.fans?.update({
      rally: seen('rally'),
      party: !!party,
      film: film.on,
      clear: film.clear,
      t: this.t,
      dt,
      camera: this.camera,
    });
    const plume = this.onBike() ? (this.rallyBike?.plume ?? null) : null;
    const own = {
      plume,
      film: film.on,
      into: this.film?.t ?? null,
      team: this.pit?.spot.team ?? null,
      party: !!party,
    };
    this.canyonView?.update(on('canyon'), this.t, dt, tall, this.camera, own);
    // After it: the wind is one, and blows where you race.
    this.rallyView?.update(on('rally'), this.t, dt, tall, this.camera, own);
    // The fire of the start: a thump on each number, and at the go the view is thrown back.
    const off = this.canyonView?.launched ?? this.rallyView?.launched;
    if (!off) return;
    // Boom, boom, boom: a light comes on with each number.
    this.onEvent({ type: 'rally', what: 'light', text: null });
    if (off === 'go') this.onEvent({ type: 'rally', what: 'wall', text: null });
    this.shake = Math.max(this.shake, off === 'go' ? 1 : 0.45);
    if (off === 'go') this.warpKick = Math.max(this.warpKick, 0.7);
  }

  /** You, upside down in the still water while you ride over it. */
  private reflect(biking: boolean) {
    const s = this.rally?.track.id === 'canyon' ? this.canyonView?.along : null;
    const near = s != null && s > HALL.from - 300 && s < HALL.to + 30;
    const you = biking ? this.rallyBike?.group : this.views.get(playerOf(this.battle).id)?.group;
    // Made ready before you reach it, so that nothing stops there.
    if (near && you && this.twin.ready(you)) this.renderer.compile(this.twin.group, this.camera);
    this.twin.update(near && you && this.overWater() > 0 ? you : null, this.t);
  }

  private draw(dt: number) {
    const b = this.battle;
    this.atPit();
    // While you race, the fight waits out of sight, and your ship too when you ride the bike.
    const biking = this.onBike();
    if (this.rallyBike) this.rallyBike.rev = this.rally ? revAt(this.rally, !!this.film) : 0;
    const flying = biking || this.party ? [] : this.rally ? [playerOf(b)] : b.crafts;
    this.rallyBike?.update(
      biking && this.seen && !this.party ? yourRacer(this.seen) : null,
      this.t,
      dt,
      this.pad.turn,
      this.view === 'cockpit' && !this.film && !this.pit,
    );
    this.rallyBike?.group.scale.setScalar(this.pit?.spot.bike.scale ?? 1);
    for (const c of b.crafts) {
      const v = this.views.get(c.id);
      if (!v) continue;
      if (flying.includes(c)) this.placeCraft(c, v, dt);
      else v.group.visible = false;
      v.damage(1 - c.hp / c.maxHp);
    }
    this.reflect(biking);
    b.motherships.forEach((m, i) => {
      this.motherships[i].visible = m.hp > 0;
      // The pirates' main ship also shows the guns and towers it has lost.
      const lost = i === 1 ? gunsLost(this.mission.turrets, -1) : 0;
      this.hurt[i](Math.max(1 - m.hp / m.maxHp, lost * 0.7));
    });
    for (const c of this.capitals) c.update(this.t);
    // The gate is lit while your carrier stands. From inside its tunnel you see no hull before you.
    const leaving = this.leavingAt >= 0;
    const inside = leaving && departAt(this.leavingAt).inside;
    this.exit.group.visible = this.place === 'space' && !this.rally && b.motherships[0].hp > 0;
    this.exit.update(this.t, leaving ? 1 : 0);
    this.exit.open(leaving);
    if (inside) this.motherships[0].visible = false;
    const mission = this.mission;
    mission.cruisers.forEach((c, i) => {
      const v = this.cruisers[i];
      if (!v) return;
      v.view.group.visible = c.alive;
      v.hurt(Math.max(1 - c.hp / c.maxHp, gunsLost(mission.turrets, i)));
    });
    const youNow = playerOf(b);
    mission.turrets.forEach((t, i) => {
      const g = this.turrets[i];
      if (!g) return;
      g.visible = t.alive && (t.on >= 0 || b.motherships[1].hp > 0);
      const head = g.children.find((c) => c.userData.head);
      if (head && youNow.alive) head.lookAt(...youNow.pos);
      const lamp = g.children.find((c) => c.userData.blink);
      if (lamp) lamp.visible = Math.sin(this.t * 3 + i) > 0;
      const bar = this.bars[i];
      if (bar) {
        bar.visible = g.visible && t.hp < t.maxHp;
        if (bar.visible) {
          bar.position.set(t.pos[0], t.pos[1] + partRadius(t) * 1.6 + 4, t.pos[2]);
          bar.quaternion.copy(this.camera.quaternion);
          setLife(bar, t.hp / t.maxHp);
        }
      }
    });
    const open = mission.stage === 'core';
    this.core.visible = b.motherships[1].hp > 0;
    this.core.scale.setScalar(open ? 1.2 + 0.15 * Math.sin(this.t * 5) : 0.6);
    const halo = this.core.children.find((c) => c.userData.halo) as THREE.Sprite | undefined;
    if (halo) (halo.material as THREE.SpriteMaterial).opacity = open ? 0.8 : 0.2;
    this.rocks.update(this.t, this.camera);
    this.outposts.update(this.t, this.camera);
    this.meteors.update(this.t, this.camera);
    for (const s of this.sats) {
      s.rotation.y += dt * 0.05;
      for (const c of s.children) {
        if (c.userData.blink) c.visible = Math.sin(this.t * 2 + s.id) > 0.6;
      }
    }
    for (const g of [this.station, ...this.keepers]) {
      if (g.userData.turn) g.userData.turn(this.t);
      else g.rotation.z += dt * 0.03;
    }
    for (const p of this.portals) turnPortal(p, this.t);
    if (this.gate) {
      turnPortal(this.gate, this.t);
      (this.gate.userData.tick as (t: number) => void)(this.t);
    }
    if (this.place === 'jungle') this.jungle?.update(this.t, this.camera);
    else this.mars?.update(this.t, this.camera);
    if (this.place === 'mars') this.desertDoor?.update(this.t);
    if (this.place === 'mars') this.drawRaces(dt);
    if (this.place === 'mars')
      for (const what of this.rallyView?.heard ?? []) {
        this.onEvent({ type: 'rally', what, text: null });
        if (what === 'wall') this.shake = Math.max(this.shake, 0.35);
      }
    if (this.place === 'mars' && this.canyonView?.blast)
      this.onEvent({ type: 'rally', what: this.canyonView.blast, text: null });
    // In the race your racer has a shadow of its own; in the tunnel and on the menu's stand there is
    // no sand.
    const me = playerOf(b);
    const flyingHere = me.alive && !this.rally && !this.showing && this.tunnelAt < 0;
    const onSand = this.place === 'mars' && flyingHere;
    this.groundLight.update(onSand, me.pos, me.yaw, this.pad.boost);
    this.swarmPic.group.visible = this.battle.place === 'space' && !this.story;
    this.swarmPic.update(this.swarm, this.t);
    for (const m of this.motherships) {
      for (const c of m.children) {
        if (c.userData.blink) c.visible = Math.sin(this.t * 1.4 + c.id) > 0.4;
      }
    }
    this.battle.hoops.forEach((h, i) => {
      const g = this.hoops[i];
      if (g) spinHoop(g, this.t, h.lit);
    });
    const you = playerOf(this.battle);
    this.battle.mines.forEach((m, i) => {
      const g = this.mines[i];
      if (!g) return;
      g.visible = m.alive && !this.rally;
      g.position.set(...m.pos);
      g.rotation.y = this.t * 0.4 + i;
      // The blink quickens once the mine has noticed you.
      const near = dist(m.pos, you.pos) < MINE_SENSE;
      for (const c of g.children) {
        if (c.userData.blink) c.visible = Math.sin(this.t * (near ? 14 : 2.5) + i) > 0.2;
      }
    });
    for (const c of this.station.children) {
      if (c.userData.blink) c.visible = Math.sin(this.t * 1.6) > 0.5;
    }

    // Bolts: stretched along their flight.
    const o = new THREE.Object3D();
    const counts = Object.fromEntries(BOLT_POOLS.map((k) => [k, 0])) as Record<BoltPool, number>;
    for (const bolt of b.bolts) {
      // Your rays are drawn whole, from your nose (rays.ts).
      if (bolt.look === 'echo' || bolt.look === 'lance' || bolt.look === 'nova') continue;
      const k = boltPool(bolt);
      if (counts[k] >= BOLT_POOL) continue;
      o.position.set(...bolt.pos);
      o.lookAt(bolt.pos[0] + bolt.vel[0], bolt.pos[1] + bolt.vel[1], bolt.pos[2] + bolt.vel[2]);
      o.scale.setScalar(boltSize(bolt));
      o.updateMatrix();
      this.bolts[k].setMatrixAt(counts[k]++, o.matrix);
    }
    for (const k of BOLT_POOLS) {
      this.bolts[k].count = counts[k];
      this.bolts[k].instanceMatrix.needsUpdate = true;
    }

    // Trails, smoke, pieces and your boost streaks.
    this.trails.update(flying, this.camera.position, dt);
    this.smoke.update(flying, dt, [
      // Guns and towers past half their life smoke, and so do wrecks spinning down.
      ...this.mission.turrets.filter((t) => t.alive && t.hp < t.maxHp / 2).map((t) => t.pos),
      ...b.crafts.filter((c) => c.wreck > 0).map((c) => c.pos),
    ]);
    // Wrecks burn as they fall: a flicker of fire on each.
    for (const c of flying) if (c.wreck > 0 && Math.random() < 0.5) this.boom(c.pos, 7, 0.3);
    const youCam = playerOf(b);
    const speedNow = Math.max(0, Math.min(1, (youCam.speed - CRUISE) / (BOOST - CRUISE)));
    this.dust.update(
      this.camera.position,
      youCam,
      forwardOf(youCam.yaw, youCam.pitch),
      youCam.alive ? speedNow : 0,
    );
    // Racing, the sand you throw up says how fast you go; streaks would only be noise.
    this.dust.lines.visible = !this.rally;
    const youView = this.views.get(youCam.id);
    const hosting = !this.rally && !this.showing && this.tunnelAt < 0;
    this.boardersPic.update(hosting ? this.boarding : null, youView?.group ?? null, this.t, dt);
    if (youView) this.sonic.update(dt, youView.group.position, youView.group.quaternion);
    if (youView)
      this.shieldShell.update(dt, youView.group, youCam.alive ? b.shield / SHIELD_MAX : 0, this.t);
    this.stuns.update(flying, this.t);
    this.stuns.jam(youCam.pos, b.jam > 0 && youCam.alive);
    this.arcs.update(dt);
    this.rays.update(dt);
    this.beams.update(dt, this.t, this.camera, youCam, this.rally ? [] : b.bolts, b.crafts);
    this.debris.update(dt);
    this.streaks.update(you, dt);
    if (this.rally) this.streaks.mesh.visible = false;
    this.novaView.update(this.t, this.nova.heat / NOVA_HEAT);
    faceCamera(this.novaView, this.camera);
    this.novaCore.update(this.t);
    const pulse = 0.12 + 0.06 * Math.sin(this.t * 1.5);
    (this.repairGlow.material as THREE.SpriteMaterial).opacity = b.repairing ? 0.3 : pulse;

    this.blasts.update(dt);

    if (this.showing) {
      stepStand(this.stand, dt);
      this.showcaseCamera();
      this.onMark({ visible: false, x: 0, y: 0, name: '', range: 0, hull: 0, id: -1, stun: null });
      this.onGoal({ visible: false, x: 0, y: 0, name: '', range: 0, edge: false });
    } else {
      const party = this.rally ? this.party?.look() : null;
      if (party) this.filmFinale(party);
      else if (this.film) this.drone(dt);
      else if (this.pit) this.pit.update(dt, this.width, this.height);
      else this.chase(dt);
      this.mark();
      this.goal();
    }
  }

  /** Your nose, wherever you are now. */
  private nose = (): Vec3 => {
    const you = playerOf(this.battle);
    const f = forwardOf(you.yaw, you.pitch);
    return [you.pos[0] + f[0] * 4, you.pos[1] + f[1] * 4, you.pos[2] + f[2] * 4];
  };

  /** A point that stays on a craft as it moves (or a fixed one, with no craft). */
  private onCraft(id: number | undefined, at: Vec3): End {
    const c = id === undefined ? undefined : this.battle.crafts[id];
    return c ? () => (c.alive || c.wreck > 0 ? c.pos : at) : at;
  }

  private boom(at: Vec3, size: number, life: number) {
    this.blasts.burst(at, size, life);
  }

  /** You race, and on the hover bike. */
  private onBike(): boolean {
    return !!this.rally && this.rallyRide !== 'ship';
  }

  /** How far you are out over the still water of the canyon's yellow hall, 0 to 1. */
  private overWater(): number {
    const s = this.rally?.track.id === 'canyon' ? this.canyonView?.along : null;
    return s == null ? 0 : waterShot(s);
  }

  private target(): { pos: THREE.Vector3; look: THREE.Vector3 } {
    const you = playerOf(this.battle);
    const f = new THREE.Vector3(...forwardOf(you.yaw, you.pitch));
    const up = new THREE.Vector3(0, 1, 0);
    const p = new THREE.Vector3(...you.pos);
    if (this.view === 'cockpit') {
      const eye = p.clone().addScaledVector(f, COCKPIT.ahead).addScaledVector(up, COCKPIT.up);
      return { pos: eye, look: eye.clone().addScaledVector(f, 60) };
    }
    const c = this.onBike() ? BIKE_CHASE[this.view] : this.view === 'far' ? FAR : CHASE;
    const right = new THREE.Vector3(-Math.cos(you.yaw), 0, Math.sin(you.yaw));
    const wide = arrivalWide(this.cameOut);
    // Over the still water it falls back, low, and looks up at the crystals.
    const low = this.overWater();
    return {
      pos: p
        .clone()
        .addScaledVector(
          f,
          -(
            c.back +
            SPRING.boostBack * this.boostEase +
            SPRING.driveBack * this.driveEase +
            SPRING.waveBack * this.waveEase +
            ARRIVAL_BACK * wide +
            WATER_SHOT.back * low
          ),
        )
        .addScaledVector(
          up,
          c.up + SPRING.waveUp * this.waveEase + ARRIVAL_UP * wide + WATER_SHOT.up * low,
        )
        .addScaledVector(right, this.swing + WATER_SHOT.side * low),
      look: p
        .clone()
        .addScaledVector(f, c.ahead)
        .addScaledVector(up, WATER_SHOT.lift * low),
    };
  }

  private snapCamera() {
    const { pos, look } = this.target();
    this.camPos.copy(pos);
    this.camLook.copy(look);
    this.lastYou.set(...playerOf(this.battle).pos);
    this.camera.position.copy(pos);
    this.camera.lookAt(look);
  }

  private chase(dt: number) {
    const you0 = playerOf(this.battle);
    // The spring: boost pushes the camera back and widens it; a turn swings it out; hits shake it.
    const boosting = you0.alive && you0.speed > CRUISE * 1.25;
    this.boostEase += ((boosting ? 1 : 0) - this.boostEase) * Math.min(1, dt * 2.5);
    this.driveEase += ((this.battle.drive ? 1 : 0) - this.driveEase) * Math.min(1, dt * 1.5);
    // Turning right swings the camera out to the turn's outside, the ship's left.
    const swingTo = you0.alive ? -this.pad.turn * SPRING.swing : 0;
    this.swing += (swingTo - this.swing) * Math.min(1, dt * 2);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.warpKick = Math.max(0, this.warpKick - dt * 1.5);
    this.waveEase = Math.max(0, this.waveEase - dt * 0.8);
    this.camera.fov =
      fovFor(this.width, this.height) +
      28 * this.warpKick ** 2 +
      (this.view === 'cockpit'
        ? 0
        : SPRING.boostFov * this.boostEase + WATER_SHOT.fov * this.overWater()) +
      SPRING.driveFov * this.driveEase;
    this.camera.updateProjectionMatrix();
    if (this.cameOut >= 0 && this.tunnelAt < 0) {
      this.cameOut += dt;
      if (this.cameOut > ARRIVAL_SHOT) this.cameOut = -1;
    }
    const { pos, look } = this.target();
    const k = this.view === 'cockpit' ? 1 : 1 - Math.exp(-dt * 6);
    // The camera rides with your ship, then springs toward its spot: no lag at travel speed.
    const moved = new THREE.Vector3(...you0.pos).sub(this.lastYou);
    if (moved.lengthSq() < 200 ** 2) {
      this.camPos.add(moved);
      this.camLook.add(moved);
    }
    this.lastYou.set(...you0.pos);
    this.camPos.lerp(pos, k);
    this.camLook.lerp(look, Math.min(1, k * 1.5));
    this.camera.position.copy(this.camPos);
    this.camera.position.set(...holdOff(this.place, this.camPos.toArray(), SAND_CLEAR));
    if (this.overWater() > 0)
      this.camera.position.y = Math.max(this.camera.position.y, MARS_GROUND + DRY);
    if (this.shake > 0) {
      const a = SPRING.shake * this.shake ** 2;
      this.camera.position.add(
        new THREE.Vector3(Math.sin(this.t * 61) * a, Math.sin(this.t * 47 + 1) * a, 0),
      );
    }
    // The camera takes a share of the ship's lean, as in the Drive game.
    const you = playerOf(this.battle);
    const tilt = you.roll * CAMERA_LEAN;
    this.camera.up
      .set(-Math.cos(you.yaw), 0, Math.sin(you.yaw))
      .multiplyScalar(Math.sin(tilt))
      .add(new THREE.Vector3(0, Math.cos(tilt), 0));
    this.camera.lookAt(this.camLook);
  }

  /** Where the locked pirate is on screen, for the marker. */
  private mark() {
    const b = this.battle;
    const t = b.lock === null ? null : b.crafts[b.lock];
    if (!t?.alive || this.tunnelAt >= 0) {
      this.onMark({ visible: false, x: 0, y: 0, name: '', range: 0, hull: 0, id: -1, stun: null });
      return;
    }
    const v = new THREE.Vector3(...t.pos).project(this.camera);
    const behind = v.z > 1;
    this.onMark({
      visible: !behind,
      x: ((v.x + 1) / 2) * this.width,
      y: ((1 - v.y) / 2) * this.height,
      name: craftName(t.kind),
      range: Math.round(dist(t.pos, playerOf(b).pos)),
      hull: Math.max(0, t.hp / t.maxHp),
      id: t.id,
      stun: t.stun > 0 ? t.stunKind : null,
    });
  }

  /** What the ring points at: the mission's targets, or the next gate of the race. */
  private goals(): { name: string; pos: Vec3 }[] {
    const b = this.battle;
    // In the tunnel there is nothing to point at.
    if (this.tunnelAt >= 0) return [];
    if (this.story) return this.aim ? [this.aim] : prey(b);
    if (!this.rally) return b.phase === 'fight' ? objectives(b, this.mission) : [];
    if (this.rally.phase !== 'race') return [];
    const c = yourRacer(this.rally);
    const { gates, gate } = this.rally.track;
    const g = gates[c.next];
    const up = marsFloor([g.x, 0, g.z]) + 24;
    return [{ name: c.next === 0 ? 'Start line' : `${gate} ${c.next}`, pos: [g.x, up, g.z] }];
  }

  /** Points at the nearest target of the mission's current step, on screen or pinned to its edge. */
  private goal() {
    const b = this.battle;
    const you = playerOf(b);
    const goals = this.goals();
    if (!you.alive || goals.length === 0) {
      this.onGoal({ visible: false, x: 0, y: 0, name: '', range: 0, edge: false });
      return;
    }
    const near = goals.reduce((a, g) => (dist(g.pos, you.pos) < dist(a.pos, you.pos) ? g : a));
    const v = new THREE.Vector3(...near.pos).project(this.camera);
    const behind = v.z > 1;
    let x = v.x;
    let y = v.y;
    if (behind) {
      x = -x;
      y = -y;
    }
    const edge = behind || Math.abs(x) > 1 || Math.abs(y) > 1;
    if (edge) {
      // Pushed out to the edge along its direction from the middle.
      const k = 1 / Math.max(Math.abs(x), Math.abs(y), 1e-6);
      x *= k;
      y *= k;
    }
    this.onGoal({
      visible: true,
      x: ((x + 1) / 2) * this.width,
      y: ((1 - y) / 2) * this.height,
      name: near.name,
      range: Math.round(dist(near.pos, you.pos)),
      edge,
    });
  }

  status(): SpaceStatus {
    const b = this.battle;
    return {
      hp: Math.max(0, Math.round(playerOf(b).hp)),
      shield: Math.round(b.shield),
      kills: b.kills,
      phase: b.phase,
      lockOn: b.lockOn,
      allies: b.crafts.filter((c) => c.side === 'ember' && !c.player && c.alive).length,
      pirates: b.crafts.filter((c) => c.side === 'raider' && c.alive).length,
      ember: b.motherships[0].hp / b.motherships[0].maxHp,
      raider: b.motherships[1].hp / b.motherships[1].maxHp,
      weapon: b.weapon,
      chasers: b.chasers,
      stage: this.mission.stage,
      left: objectives(b, this.mission).length,
      parts: { engine: !broken(b, 'engine'), wings: !broken(b, 'wings'), guns: !broken(b, 'guns') },
      heat: this.nova.heat / NOVA_HEAT,
      overcharge: Math.ceil(b.overcharge),
      docked: b.docked,
      mods: { ...b.mods },
      view: this.view,
      jammed: b.jam > 0,
      drive: b.drive,
      wing: b.crafts.filter((c) => c.wing >= 0 && c.alive).length,
      wingCool: Math.ceil(b.wingCool),
      charge: b.charge / WAVE_KILLS,
      inWave: inWave(b).length,
      boarders: onHull(this.boarding).length,
      speed: Math.max(0, Math.min(1, (playerOf(b).speed - CRUISE * 0.5) / (BOOST - CRUISE * 0.5))),
      race: this.rally && rallyStatus(this.rally),
      film: this.film && {
        says: droneAt(this.track, this.film.shots, this.film.t)?.shot.says ?? null,
      },
      finale: !this.rally || !this.finale?.waiting ? null : this.finale.film ? 'film' : 'line',
      pit: this.pitTime,
      falling: this.tunnelAt >= 0,
      leaving: this.leavingAt >= 0,
      landing: this.landing !== null || this.unseen > 0,
    };
  }

  private sendStatus(now: boolean) {
    if (!now && this.t - this.statusAt < 0.15) return;
    this.statusAt = this.t;
    this.onStatus(this.status());
  }

  /** This frame's events as sound, heard from your ship, and your engine's hum. */
  private hear(dt: number) {
    const you = this.battle.crafts.find((c) => c.player);
    this.sound.music(fightHeat(this.battle.crafts, you));
    if (!this.sound.playing) return;
    if (!you) return;
    const ear = { pos: you.pos, yaw: you.yaw };
    for (const e of this.battle.events) {
      const cue = cueFor(e, ear);
      if (cue) this.sound.play(cue);
    }
    const falling = this.tunnelAt >= 0 || this.leavingAt >= 0;
    const mine = this.place === 'mars' && !falling && !this.showing ? this.canyonView : null;
    this.sound.cave(mine?.dark ?? 0);
    const fans = this.place === 'mars' && !falling && !this.showing;
    this.sound.crowd(
      fans ? Math.max(this.canyonView?.fans?.loud ?? 0, this.rallyView?.fans?.loud ?? 0) : 0,
    );
    for (const cue of this.mineSound.step(mine?.along ?? null, dt)) {
      this.sound.play(cue);
      // The blast far down the mine comes through the rock.
      if (cue.kind === 'blast') this.shake = Math.max(this.shake, 0.3);
    }
    this.sound.engine(
      engineTone(
        falling ? BOOST : this.showing || this.pit || this.finale?.on ? 0 : you.speed,
        falling ||
          (this.rally ? yourRacer(this.rally).flame : this.pad.boost || this.battle.burst > 0),
        you.alive,
      ),
    );
  }

  dispose() {
    dropPictures(this.renderer, this.scene);
    cancelAnimationFrame(this.raf);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.refill);
    this.sound.dispose();
    for (const v of this.views.values()) v.dispose();
    this.boardersPic.dispose();
    this.rocks?.dispose();
    const drop = (o: THREE.Object3D) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) m.dispose();
      }
    };
    this.scene.traverse(drop);
    this.tunnel.scene.traverse(drop);
    this.rallyBike?.dispose();
    this.twin.dispose();
    this.mirrors.dispose();
    this.glow.dispose();
    letGo(this.renderer);
  }
}

/** What the design changes in the battle's rules. */
export function setupOf(d: SpaceDesign): Partial<BattleSetup> {
  return {
    ship: d.ship === 'garage' ? 'manta' : d.ship,
    wingmen: d.wingmen,
    pirates: d.pirates,
    rocks: d.rocks,
    mines: d.mines,
  };
}

function disposeTree(g: THREE.Object3D) {
  g.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
      o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m.dispose();
    }
  });
}
