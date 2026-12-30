/**
 * Space: the fleet battle's rules (docs/specs/drive-space.md). Asked 2026-12-19: "a sky in the
 * night with like asteroid fields, maybe 2 big motherships and different ships doing a battle".
 *
 * Plain numbers only, no three.js: the scene (components/space/scene.ts) draws what this moves.
 * World axes: x right, y up, z forward from the Ember carrier toward the Raider dreadnought.
 */

import { deepMineFloor, deepMineSolids } from './deep-mine-town';
import { DOOR_R, doorAt, doorSolids, inJungleGround, jungleHold, jungleLand } from './jungle-land';
import {
  gateCentre,
  insideSolid,
  MARS_GATES,
  type MarsGateKind,
  type MarsSolid,
  marsCitySolids,
  pushOut,
} from './mars-city';
import { trainSolidsNear } from './mars-rail';
import { raceFloor } from './race-track';
import { leanTo, swingTo } from './ship-feel';
import { mapOf } from './solid-map';
import {
  type BoltLook,
  CHAIN_HOPS,
  CHAIN_RANGE,
  DEFAULT_MODS,
  ECHO_COOL,
  ECHO_DMG,
  FREEZE_TIME,
  JAM_TIME,
  LANCE_COOL,
  LANCE_DMG,
  type ModId,
  NOVA_SHELL_BLAST,
  NOVA_SHELL_COOL,
  NOVA_SHELL_DMG,
  NOVA_SHELL_LIFE,
  NOVA_SHELL_SPEED,
  NOVA_SHELL_TURN,
  nextModOf,
  RAY_REACH,
  RAY_SPEED,
  SHIELD_MAX,
  SHIELD_REGEN,
  SHIELD_WAIT,
  SHOCK_DPS,
  SHOCK_ECHO_DELAY,
  SHOCK_ECHO_FADE,
  SHOCK_ECHO_RANGE,
  SHOCK_ECHOES,
  SHOCK_EVERY,
  SHOCK_RAY_CONE,
  SHOCK_RAY_COOL,
  SHOCK_RAY_DMG,
  SHOCK_RAY_REACH,
  SHOCK_SPUTTER,
  SHOCK_TIME,
  SONIC_AT,
  SONIC_REARM,
  STASIS_COOL,
  STASIS_DMG,
  STASIS_LIFE,
  STASIS_SPEED,
  STASIS_TURN,
  TWIN_COOL,
  TWIN_DMG,
  WAVE_DMG,
  WAVE_KILLS,
  WAVE_NEAR,
  WAVE_REACH,
  type WeaponId,
  WRECK_SLOW,
  WRECK_SPIN,
  WRECK_TIME,
} from './space-arms';
import { canyonSolids, outOfCanyon } from './space-canyon-land';
import {
  easeTurn,
  MOVE_AFTER,
  MOVE_RATE,
  MOVE_REST,
  MOVE_TIME,
  type Move,
  type MoveKind,
  moveGoal,
  pickMove,
} from './space-dogfight';
import { clearOfMeteors, meteorSolids } from './space-meteors';
import { clearOfOutposts, type OutpostChoice, outpostSolids } from './space-outposts';
import { rallyCrystalSolids } from './space-rally-crystals';
import { campSolids, rallySolids } from './space-rally-land';
import { worksSolids } from './space-rally-works';
import { inTrench, VENT_RADIUS, VENT_X, ventOf, WALL_SCRAPE, wallScrape } from './space-trench';

export type { BoltLook, ModId, WeaponId };

export type Vec3 = [number, number, number];
export type Side = 'ember' | 'raider';

/** The fighters: Ember (yours) in chrome, the pirates' gunships and Sputnik balls. */
export type CraftKind =
  | 'manta'
  | 'dart'
  | 'talon'
  | 'bracket'
  | 'cross'
  | 'saucer'
  | 'gunship'
  | 'reaver'
  | 'sputnik'
  | 'bigsputnik';

/** Your side's ships: the racing frames and the winged ones. */
export type EmberKind = Exclude<CraftKind, 'gunship' | 'reaver' | 'sputnik' | 'bigsputnik'>;
export const EMBER_KINDS: EmberKind[] = ['manta', 'dart', 'talon', 'bracket', 'cross', 'saucer'];

/** What sets your ship apart: shares of the Manta's speed, hull, bolt damage, gun and roll wait. */
export interface ShipTraits {
  speed: number;
  hull: number;
  damage: number;
  fire: number;
  roll: number;
  /** One line for the launch pod. */
  power: string;
}

export const SHIP_TRAITS: Record<EmberKind, ShipTraits> = {
  manta: { speed: 1, hull: 1, damage: 1, fire: 1, roll: 1, power: 'All-rounder' },
  dart: { speed: 1.18, hull: 0.8, damage: 1, fire: 1, roll: 1, power: 'Fastest, light hull' },
  talon: { speed: 1, hull: 1, damage: 1.3, fire: 1.12, roll: 1, power: 'Hits hardest' },
  bracket: { speed: 0.9, hull: 1.45, damage: 1, fire: 1, roll: 1.2, power: 'Heavy armour' },
  cross: { speed: 1, hull: 0.95, damage: 0.9, fire: 0.7, roll: 1, power: 'Rapid fire' },
  saucer: { speed: 0.95, hull: 1, damage: 1, fire: 1, roll: 0.45, power: 'Rolls twice as often' },
};

/** A craft's traits (enemies and the Garage ship fly as plain Mantas). */
export const traitsOf = (kind: CraftKind): ShipTraits =>
  kind in SHIP_TRAITS ? SHIP_TRAITS[kind as EmberKind] : SHIP_TRAITS.manta;

export interface Craft {
  id: number;
  side: Side;
  kind: CraftKind;
  player: boolean;
  pos: Vec3;
  /** Heading round the up axis (0 = +z) and nose pitch (positive up), radians. */
  yaw: number;
  pitch: number;
  /** Bank into turns, for the look only. */
  roll: number;
  speed: number;
  hp: number;
  maxHp: number;
  /** Seconds until the guns can fire again. */
  cool: number;
  /** Whom it is chasing (a craft id), or null. */
  target: number | null;
  alive: boolean;
  /** Seconds until a fallen AI fighter launches again from its mothership. */
  respawn: number;
  /** Seconds left of the red flash after a hit. */
  hurt: number;
  /** Seconds since the last hit (your hull mends after REGEN_AFTER). */
  calm: number;
  /** Sent to hit the other side's mothership (a raid), not to dogfight. */
  raid: boolean;
  /** Seconds left frozen or shocked by your stasis gun (it flies straight and holds fire). */
  stun: number;
  stunKind: 'freeze' | 'shock' | null;
  /** Seconds left of its fall once downed (it spins on, trailing fire, then explodes). */
  wreck: number;
  /** Your squadron's slot (0 to 2), or -1 for every other craft. */
  wing: number;
  /** Shots fired (a Sputnik's every SHOCK_EVERY-th is electric). */
  shots: number;
  /** Eased turn rates (radians a second) round the up axis and in pitch, so turns roll in and out. */
  yawRate: number;
  pitchRate: number;
  /** A pirate's evasive manoeuvre under way (lib/art/space-dogfight.ts), the heading it began on,
   * how long you have sat on its tail, and its rest before the next. */
  move: Move | null;
  moveYaw: number;
  chased: number;
  rest: number;
}

export interface Bolt {
  pos: Vec3;
  vel: Vec3;
  side: Side;
  life: number;
  dmg: number;
  /** A mothership's heavy bolt (bigger, slower). */
  heavy: boolean;
  /** Fired by you (it counts toward your kills). */
  mine: boolean;
  /** Homing on this craft id (null flies straight), turning this fast (rad/s; a ray at once). */
  seek?: number | null;
  turn?: number;
  /** Goes on through what it hits; the craft it has struck already. */
  struck?: number[];
  /** What it looks like (the view colours it by this). */
  look?: BoltLook;
  /** What a hit does besides damage: stops the target, or jams your guns. */
  effect?: 'freeze' | 'shock' | 'chain' | 'jam';
  /** A Nova shell also hurts every enemy fighter within this many metres. */
  blast?: number;
}

export interface Rock {
  pos: Vec3;
  r: number;
  /** Which of the rock shapes, and its slow tumble (radians a second round x and y). */
  shape: number;
  spin: [number, number];
}

export interface Mothership {
  side: Side;
  pos: Vec3;
  /** Which way its prow points (yaw only). */
  yaw: number;
  /** Its hull: half its length along the prow, and its radius round that line. */
  half: number;
  radius: number;
  hp: number;
  maxHp: number;
  cool: number;
}

export type BattleEvent =
  | { type: 'hit'; pos: Vec3; side: Side; look?: BoltLook }
  | { type: 'boom'; pos: Vec3; big: boolean; kind: CraftKind | 'mothership' }
  | { type: 'shot'; pos: Vec3; side: Side; player: boolean; look?: BoltLook }
  | { type: 'bump'; pos: Vec3 }
  | { type: 'warp'; from: Vec3; to: Vec3 }
  | { type: 'hoop'; pos: Vec3; index: number; gate?: MarsGateKind }
  | { type: 'mine'; pos: Vec3; you: boolean }
  | { type: 'streak'; count: number }
  | { type: 'chased'; count: number }
  | { type: 'repair' }
  | { type: 'radio'; who: CrewId; text: string }
  | { type: 'target'; pos: Vec3; what: 'cruiser' | 'turret' | 'tower' }
  | { type: 'part'; part: PartId }
  | { type: 'fixed' }
  | { type: 'nova' }
  | { type: 'travel'; to: Place }
  /** A fighter downed: it spins and burns now, and booms WRECK_TIME later. */
  | { type: 'wreck'; pos: Vec3; id: number; player: boolean }
  /** Your boost broke the sound barrier. */
  | { type: 'sonic'; pos: Vec3 }
  /** You dropped into the dreadnought's trench (on) or climbed out (off). */
  | { type: 'trench'; on: boolean }
  /** A hit on the dreadnought's vents, at the trench's end. */
  | { type: 'vent'; pos: Vec3 }
  /** Your travel drive cut in (on) or dropped out (off). */
  | { type: 'drive'; on: boolean }
  /** Stasis took hold of a craft; a chain shock jumped from one craft to another. */
  | { type: 'stun'; id: number; kind: 'freeze' | 'shock' }
  /** A pirate you were chasing throws a manoeuvre to shake you. */
  | { type: 'evade'; id: number; move: MoveKind }
  /** Your Shockwave went off round you; it is ready again. */
  | { type: 'shockwave'; pos: Vec3; struck: number[] }
  | { type: 'charged' }
  | { type: 'arc'; from: Vec3; to: Vec3; id?: number }
  /** Your Shock ray leaving the nose (hit: it struck a pirate, the craft `id`). */
  | { type: 'ray'; from: Vec3; to: Vec3; hit: boolean; id?: number }
  /** Pirate fire on your shield (broke: it just gave out). */
  | { type: 'shield'; pos: Vec3; broke: boolean }
  /** A pirate's electric bolt jammed your guns. */
  | { type: 'jammed' }
  /** Aliens of the mounds leaping at you, on your hull, or all off it (lib/art/boarders.ts);
   * `roll`: whether you still can. */
  | { type: 'boarders'; what: 'leap' | 'on' | 'off'; count: number; roll: boolean }
  /** One of them bit into a part of your ship. */
  | { type: 'bite'; id: number; part: PartId }
  /** Your squadron took off (how many). */
  | { type: 'wing'; count: number }
  /** An explosion in the war round you: a flak burst, or a far one (lib/art/space-voice.ts). */
  | { type: 'blast'; pos: Vec3; size: number; far: boolean }
  /** Something in the Mars Rally (lib/art/space-rally.ts), with a line to show or none. */
  | { type: 'rally'; what: RallyNews; text: string | null };

export type RallyNews =
  | 'count'
  | 'go'
  | 'gate'
  | 'lap'
  /** Your team calls you in after lap one (space-rally.ts, `pit`). */
  | 'pit'
  | 'finish'
  | 'lost'
  | 'land'
  /** A jump out of a crouch, a wall that throws you over, a swing off one, a pipe. */
  | 'hop'
  | 'flip'
  | 'swing'
  | 'grind'
  | 'splash'
  /** Skimming the magma, which fills the flame. */
  | 'hot'
  /** Fire: a pair of mouths going off beside the track, and an arch bursting into a wall of it. */
  | 'blast'
  | 'beat'
  | 'wall'
  /** One of the three lights over the start bangs on. */
  | 'light';

/** Where the fight is: out in space, low over the Mars desert (asked 2026-12-20: "a portal to
 * Mars and another space fight above Mars landscape … with those satellite fields on Mars"), or over
 * the jungle on the other side of Mars (asked 2026-12-24), through the door in the desert. */
export type Place = 'space' | 'mars' | 'jungle';

/** Your ship's parts that can break (asked 2026-12-19: "your ship can have like different parts
 * broken down, so you can slow down … or you can't roll anymore"). */
export type PartId = 'engine' | 'wings' | 'guns';
export const PARTS: PartId[] = ['engine', 'wings', 'guns'];

/** Who talks on the team radio (lib/art/space-mission.ts CREW). */
/** 'captain' is the pirates' captain, who cuts in on your radio (lib/art/space-voice.ts). */
export type CrewId = 'commander' | 'wingman' | 'base' | 'captain';

export type Phase = 'fight' | 'down' | 'won';

/** A shock echo waiting to jump (lib/art/space-arms.ts SHOCK_ECHOES). */
export interface Echo {
  from: Vec3;
  wait: number;
  hit: number[];
  hops: number;
  dmg: number;
}

export interface Battle {
  crafts: Craft[];
  bolts: Bolt[];
  rocks: Rock[];
  /** The outposts' solid balls (space only). */
  outposts: Rock[];
  /** The crystal meteorites' solid balls (space only). */
  crystals: Rock[];
  motherships: [Mothership, Mothership];
  time: number;
  /** Pirates you downed yourself. */
  kills: number;
  phase: Phase;
  /** Lock-on switched on (asked 2026-12-19: "the ability to lock on the target or not"). */
  lockOn: boolean;
  /** The pirate your lock is on, or null. */
  lock: number | null;
  events: BattleEvent[];
  /** The two linked portals (asked 2026-12-19: "flying through the portal"). */
  portals: [Portal, Portal];
  /** Seconds until you can warp again. */
  warpCool: number;
  /** The chain of hoops above the field, and how many you have flown through. */
  hoops: Hoop[];
  hoopsPassed: number;
  /** Seconds of a hoop's speed burst left. */
  burst: number;
  /** Seconds left of your barrel roll, which way it goes (+1 right) and its cool-down. */
  spin: number;
  spinDir: number;
  rollCool: number;
  mines: Mine[];
  /** Your gun (asked 2026-12-19: "different types of attacks … that I can activate"). */
  weapon: WeaponId;
  /** Pirates you downed in a row, and seconds left to down the next one and keep it going. */
  streak: number;
  streakLeft: number;
  /** Pirates down toward your Shockwave (WAVE_KILLS: ready), and one asked for this step. */
  charge: number;
  wave: boolean;
  /** Pirates on your tail now, and seconds before the warning can show again. */
  chasers: number;
  chasedQuiet: number;
  /** Whether you are inside the station's repair field. */
  repairing: boolean;
  /** What keeps your bolts off the pirate mothership: its armour (until its escorts, guns and
   * towers fall), or nothing (its core is open). Set by the mission (lib/art/space-mission.ts). */
  raiderGuard: 'armour' | null;
  /** Each part's health (0 is broken), and how many hits you have taken (spreads the damage). */
  parts: Record<PartId, number>;
  partHits: number;
  /** Whether you are docked at your carrier, being mended. */
  docked: boolean;
  /** Seconds left of the supernova's overcharge on your guns (lib/art/space-supernova.ts). */
  overcharge: number;
  /** Where the fight is, the gate to the other place, and (over Mars) the dishes you can hit. */
  place: Place;
  gate: Portal;
  /** Over Mars, the door to its other side (lib/art/jungle-land.ts). */
  door: Portal | null;
  dishes: Rock[];
  /** Over Mars, the city's towers, works, bridges, pipes, domes and bubbles (lib/art/mars-city.ts). */
  city: MarsSolid[];
  /** The world's clock (s), which the Mars trains run by; the scene keeps it. */
  clock: number;
  /** The choice inside each gun school (lib/art/space-arms.ts). */
  mods: Record<WeaponId, ModId>;
  /** Seconds your guns stay jammed by a pirate's electric bolt. */
  jam: number;
  /** Shock echoes still to jump: from where, a beat from now, to pirates not yet hit. */
  echoes: Echo[];
  /** Your shield (SHIELD_MAX full) and seconds since pirate fire last touched it. */
  shield: number;
  shieldCalm: number;
  /** Whether the next boost to top speed breaks the sound barrier (re-armed near cruise). */
  sonicArmed: boolean;
  /** Seconds until you can call the squadron again (0 = ready). */
  wingCool: number;
  /** The travel drive: on, and seconds of clear boost toward cutting it in. */
  drive: boolean;
  spool: number;
  /** You are down in the dreadnought's trench (lib/art/space-trench.ts). */
  trench: boolean;
}

/** A portal: its centre, the way its face looks (yaw, into the battle) and its opening. */
export interface Portal {
  pos: Vec3;
  yaw: number;
}

export interface Hoop {
  pos: Vec3;
  yaw: number;
  /** Seconds since you last flew through it (it glows, then fades), large when never. */
  lit: number;
  /** A great gate on Mars instead of a plain ring: its make and its opening. */
  gate?: MarsGateKind;
  r?: number;
}

export interface Mine {
  home: Vec3;
  pos: Vec3;
  alive: boolean;
  /** Seconds until a spent mine is back at its home. */
  respawn: number;
}

export interface Pad {
  /** -1..1: right is +1 (turn right), up is +1 (nose up). */
  turn: number;
  climb: number;
  fire: boolean;
  boost: boolean;
}

export const IDLE_PAD: Pad = { turn: 0, climb: 0, fire: false, boost: false };

/* ── Numbers ───────────────────────────────────────────────── */

export const CRUISE = 70;
export const BOOST = 135;
/**
 * The travel drive (round 9): hold boost with no pirate near and, after DRIVE_SPOOL seconds, the
 * drive cuts in and carries you at TRAVEL m/s. It drops out when you let go, fire, or a pirate or
 * a hull comes within DRIVE_CLEAR.
 */
export const TRAVEL = 480;
export const DRIVE_SPOOL = 1.2;
export const DRIVE_CLEAR = 500;
export const BOLT_SPEED = 420;
export const BOLT_LIFE = 1.6;
/** Your hull (raised 2026-12-21 from 100: "my life should be longer"). */
export const PLAYER_HP = 180;
/** Your hull mends REGEN a second once REGEN_AFTER seconds pass without a hit. */
export const REGEN = 4;
export const REGEN_AFTER = 3;
/** Yaw and pitch rates at full stick (radians a second). */
export const TURN_RATE = 1.5;
export const CLIMB_RATE = 1.2;
/** Pitch stops short of straight up or down. */
export const MAX_PITCH = 1.25;
export const LOCK_CONE = (35 * Math.PI) / 180;
export const LOCK_RANGE = 900;
/** Bolts bend toward a locked target this close to the nose. */
export const ASSIST_CONE = (10 * Math.PI) / 180;
export const FIGHTER_RADIUS = 4;
export const SPUTNIK_RADIUS = 3.8;
export const BIG_SPUTNIK_RADIUS = 8.6;
/** Whether a craft is one of the Sputnik balls, big or small (one gun, slow red shots). */
export const isSputnik = (kind: CraftKind) => kind === 'sputnik' || kind === 'bigsputnik';
/** How near a bolt or a rock must come to hit a craft of this kind. */
export const radiusOf = (kind: CraftKind) =>
  kind === 'sputnik' ? SPUTNIK_RADIUS : kind === 'bigsputnik' ? BIG_SPUTNIK_RADIUS : FIGHTER_RADIUS;
/** The battle stays inside this distance of the middle. */
/**
 * How far apart everything sits (round 9, asked 2026-12-21: "the distance is bigger … so you feel
 * you travel"): the whole battlefield is this many times its first size; ships keep their size.
 */
export const WORLD = 2.5;
const far = (v: Vec3): Vec3 => [v[0] * WORLD, v[1] * WORLD, v[2] * WORLD];
export const ARENA = 1800 * WORLD;
export const RESPAWN = 6;
export const MOTHERSHIP_HP = 2400;
/** The motherships' hulls, as a capsule along the prow's line: half length and radius. */
export const HULL_HALF = 400;
export const HULL_RADIUS = 72;
/** The pirates' main mothership is far bigger (asked 2026-12-19: "The main mothership has to be
 * really big … a proper entity you have to fly around"). */
export const RAIDER_HALF = 1000;
export const RAIDER_RADIUS = 167;
export const EMBER_AT: Vec3 = far([0, 0, -900]);
/** Placed further back (asked 2026-12-21: "place it further"), so the escorts and the pirates'
 * fighters meet you mid-field and the skull ship looms on the horizon first. */
export const RAIDER_AT: Vec3 = far([0, 24, 1200]);
export const ALLIES = 6;
/** Your squadron (asked 2026-12-21: "you can call the squadron … they fly ahead of you, but they
 * move with you"): three fighters in a wide V ahead of you. */
export const SQUAD = 3;
export const SQUAD_KINDS: EmberKind[] = ['dart', 'cross', 'talon'];
/** Each slot's place, in your frame: metres to your right, up, and ahead. */
/** Tight enough that all three stay in sight round your ship, even on a phone held upright
 * (asked 2026-12-21: "have my squadron w me"): the lead above and ahead, two at your wingtips. */
export const SQUAD_V: Vec3[] = [
  [0, 10, 52],
  [-11, 2, 30],
  [11, 2, 30],
];
/** After the last wingman falls, this many seconds before a fresh squadron launches to you. You
 * start with them and lose them one by one as the fight goes on (asked 2026-12-21: "squadron gets
 * taken out over time. But start with them"), so a new one is a long wait. */
export const WING_COOL = 90;
/** Wingmen fire at a pirate this near and this close to their nose. */
export const WING_RANGE = 400;
export const GUNSHIPS = 7;
export const SPUTNIKS = 8;
/** The big Sputniks, some winged, that fly with the small ones. */
export const BIG_SPUTNIKS = 4;
/** The pirates' Reavers, angular dogfighters launched with the gunships. */
export const REAVERS = 4;
/** How many pirates may chase you at once. */
export const CHASERS = 3;

/** The portals: one off to the side of the field, its twin behind the Raider dreadnought. */
export const PORTAL_A: Portal = { pos: far([900, -60, 200]), yaw: -1.1 };
export const PORTAL_B: Portal = { pos: far([0, 140, 1750]), yaw: Math.PI };
/** The portal's opening (the ring's inside) and how far past the far portal you come out. */
export const PORTAL_OPENING = 60;
/** The two sky stations that keep the warp portals, one beside each: where, and how it is turned. */
export const PORTAL_STATIONS: { pos: Vec3; yaw: number }[] = [
  { pos: [PORTAL_A.pos[0] + 60, PORTAL_A.pos[1] + 70, PORTAL_A.pos[2] + 380], yaw: -1.9 },
  { pos: [PORTAL_B.pos[0] - 390, PORTAL_B.pos[1] + 50, PORTAL_B.pos[2] + 60], yaw: 2.6 },
];
/** How far round a sky station the rocks keep clear. */
export const STATION_CLEAR = 170;
export const WARP_OUT = 40;
export const WARP_COOL = 3;

/** The Mars gate: in space it stands off the Ember side of the field. Over Mars the gate home stands
 * far out over the open west (asked 2026-12-29: "you start a bit behind, a bit more back when you
 * arrive in Mars"), so the whole city lies before you, its triumphal arch in the middle, with the
 * magma to cross on the way. Flying through swaps the place. */
export const GATE_SPACE: Portal = { pos: far([-800, 200, -150]), yaw: 1.2 };
export const GATE_MARS: Portal = { pos: [-1400, -40, -300], yaw: 1.444 };
/** Over Mars: the desert floor's height, how close above it you can fly, what a crash costs. */
export const MARS_GROUND = -320;
/** The door in the desert to the jungle side, and the door there that leads home. */
export const DOOR_MARS: Portal = doorAt('mars', MARS_GROUND);
export const GATES_AT: Record<Place, Portal> = {
  space: GATE_SPACE,
  mars: GATE_MARS,
  jungle: doorAt('jungle', MARS_GROUND),
};
const TRAVEL_NOTES: Record<Place, string> = {
  space: 'Back to space',
  mars: 'Through the gate: over Mars',
  jungle: 'Hyperspeed: the other side of Mars',
};
export const GROUND_CLEAR = 6;
export const GROUND_HIT = 10;
/** The pirates keep this far above the dishes. */
export const LOW_PASS = 70;
/** The radio-dish fields on the desert floor (rows across x, columns along z), drawn twice the
 * size of the ones on the racing map, GAP apart; each dish is a solid you can hit. */
export const MARS_DISH = { scale: 2, gap: 80, hub: 16, r: 10 };
export const MARS_FIELDS: { x: number; z: number; rows: number; cols: number }[] = [
  { x: -380, z: -320, rows: 3, cols: 4 },
  { x: 320, z: 80, rows: 4, cols: 3 },
  { x: -220, z: 520, rows: 3, cols: 5 },
  { x: 520, z: -620, rows: 2, cols: 4 },
  { x: -760, z: 260, rows: 3, cols: 3 },
];

/** Every dish's foot on the desert floor. */
export function marsDishSpots(): Vec3[] {
  const out: Vec3[] = [];
  for (const f of MARS_FIELDS) {
    for (let i = 0; i < f.rows; i++) {
      for (let j = 0; j < f.cols; j++) {
        out.push([
          f.x + (i - (f.rows - 1) / 2) * MARS_DISH.gap,
          MARS_GROUND,
          f.z + (j - (f.cols - 1) / 2) * MARS_DISH.gap,
        ]);
      }
    }
  }
  return out;
}

/** The dishes as solids: a ball round each bowl, high on its stand. */
export function marsDishSolids(): Rock[] {
  const k = MARS_DISH.scale;
  return marsDishSpots().map((p) => ({
    pos: [p[0], p[1] + (MARS_DISH.hub + MARS_DISH.r * 0.5) * k, p[2]],
    r: MARS_DISH.r * k,
    shape: 0,
    spin: [0, 0],
  }));
}

/** The hoops: radius, how much hull one mends, how long and how fast its burst. */
/** Wider since the field grew (round 9): easier to thread at speed. */
export const HOOP_RADIUS = 20;
export const HOOP_MEND = 10;
export const HOOP_BURST = 2.5;
export const BURST_SPEED = 175;

/** Mines: how near they notice you, how fast they drift, when they go off, and how hard. */
export const MINE_SENSE = 170;
export const MINE_DRIFT = 18;
export const MINE_FUSE = 9;
export const MINE_DMG = 25;
export const MINE_RESPAWN = 20;
export const MINE_RADIUS = 2.2;

/** The barrel roll: how long it lasts, how fast it slides you sideways, how soon again. */
export const ROLL_TIME = 0.6;
export const ROLL_SLIDE = 26;
export const ROLL_COOL = 1.6;

/** Your three gun schools; each has three choices (lib/art/space-arms.ts MODS). */
export const WEAPONS: { id: WeaponId; name: string; cool: number }[] = [
  { id: 'lasers', name: 'Lasers', cool: 0.16 },
  { id: 'rays', name: 'Rays', cool: ECHO_COOL },
  { id: 'stasis', name: 'Stasis', cool: STASIS_COOL },
];
export const SCATTER_PELLETS = 5;
export const SCATTER_SPREAD = 0.1;
export const SCATTER_DMG = 7;
export const SCATTER_LIFE = 0.75;
export const SCATTER_COOL = 0.45;

/** Kills within this many seconds of each other make a streak. */
export const STREAK_GAP = 5;
/** The chase warning: this many pirates on your tail, within this range; quiet after it shows. */
export const CHASED_AT = 2;
export const CHASE_RANGE = 450;
export const CHASED_QUIET = 10;

/** The space station's repair field: where it is, how far it reaches, how fast it mends you. */
export const REPAIR_AT: Vec3 = far([-1050, 260, 120]);
export const REPAIR_RADIUS = 110;
export const REPAIR_RATE = 30;

/** Ship parts: each holds this much; a hit takes this share of its damage from one part. */
export const PART_HP = 40;
export const PART_SHARE = 0.8;
/** A broken engine caps your speed at this share of cruise and stops your boost. */
export const ENGINE_OUT = 0.62;
/** Broken guns fire this many times slower. */
export const GUNS_OUT = 2;
/** Within this distance of your carrier's hull, its crew mends your parts and hull. */
export const DOCK_RANGE = 70;
export const PART_MEND = 20;
/** Overcharged bolts hit this many times harder. */
export const OVERCHARGE = 1.6;

const STATS: Record<CraftKind, { hp: number; speed: number; cool: number; dmg: number }> = {
  manta: { hp: 40, speed: 72, cool: 0.5, dmg: 10 },
  dart: { hp: 34, speed: 80, cool: 0.45, dmg: 9 },
  talon: { hp: 38, speed: 78, cool: 0.45, dmg: 10 },
  bracket: { hp: 46, speed: 70, cool: 0.5, dmg: 11 },
  cross: { hp: 42, speed: 74, cool: 0.35, dmg: 8 },
  saucer: { hp: 50, speed: 66, cool: 0.55, dmg: 11 },
  // Tougher pirates (asked 2026-12-20: "enemies have a bit more life … so I have to follow them,
  // chase them"): a gunship takes about seven laser hits, a Sputnik two.
  gunship: { hp: 95, speed: 64, cool: 0.7, dmg: 6 },
  // The Reaver: a quick pirate dogfighter, between a gunship and your ships.
  reaver: { hp: 60, speed: 76, cool: 0.5, dmg: 5 },
  sputnik: { hp: 22, speed: 42, cool: 2.2, dmg: 4 },
  // The big Sputniks (asked 2026-12-21: "bigger ones, some with a bit of wings"): slow, tough,
  // a heavier red shot.
  bigsputnik: { hp: 64, speed: 46, cool: 1.5, dmg: 7 },
};

export const PLAYER_DMG = 14;
export const PLAYER_COOL = 0.16;

/** The pirates' names, for the lock marker. */
export function craftName(kind: CraftKind): string {
  if (kind === 'gunship') return 'Raider gunship';
  if (kind === 'sputnik') return 'Sputnik';
  if (kind === 'bigsputnik') return 'Big Sputnik';
  if (kind === 'reaver') return 'Reaver';
  return kind[0].toUpperCase() + kind.slice(1);
}

/* ── Vectors ───────────────────────────────────────────────── */

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a: Vec3, b: Vec3) => len(sub(a, b));
export function norm(a: Vec3): Vec3 {
  const l = len(a);
  return l > 1e-9 ? scale(a, 1 / l) : [0, 0, 1];
}

/** The nose's direction. */
export function forwardOf(yaw: number, pitch: number): Vec3 {
  const c = Math.cos(pitch);
  return [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c];
}

/** The yaw and pitch that point along a direction. */
export function aimOf(d: Vec3): { yaw: number; pitch: number } {
  const n = norm(d);
  return { yaw: Math.atan2(n[0], n[2]), pitch: Math.asin(Math.max(-1, Math.min(1, n[1]))) };
}

/** The angle between a craft's nose and a point. */
export function offNose(c: Pick<Craft, 'pos' | 'yaw' | 'pitch'>, p: Vec3): number {
  const f = forwardOf(c.yaw, c.pitch);
  const d = norm(sub(p, c.pos));
  return Math.acos(Math.max(-1, Math.min(1, dot(f, d))));
}

/** -π..π, the short way round. */
export function wrapAngle(a: number): number {
  let x = (a + Math.PI) % (Math.PI * 2);
  if (x < 0) x += Math.PI * 2;
  return x - Math.PI;
}

/** Where to aim to meet a target moving at vel, with bolts at speed s. */
export function leadPoint(from: Vec3, at: Vec3, vel: Vec3, s = BOLT_SPEED): Vec3 {
  const t = dist(from, at) / s;
  return add(at, scale(vel, t));
}

export const velocityOf = (c: Craft): Vec3 => scale(forwardOf(c.yaw, c.pitch), c.speed);

/* ── The seeded dice ───────────────────────────────────────── */

export function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ── Setting up ────────────────────────────────────────────── */

/** The asteroid field across the middle, with a clear lane round each mothership. */
export function makeRocks(seed = 11, n = 150): Rock[] {
  const r = rng(seed);
  const rocks: Rock[] = [];
  while (rocks.length < n) {
    const big = rocks.length < 8;
    const pos: Vec3 = far([(r() - 0.5) * 2200, (r() - 0.5) * 500, (r() - 0.5) * 700]);
    const rad = big ? 45 + r() * 45 : 3 + r() ** 2 * 22;
    if (Math.abs(pos[0]) < 60 && Math.abs(pos[1]) < 60) continue;
    rocks.push({
      pos,
      r: rad,
      shape: Math.floor(r() * 4),
      spin: [(r() - 0.5) * (big ? 0.04 : 0.5), (r() - 0.5) * (big ? 0.04 : 0.5)],
    });
  }
  return rocks;
}

function craft(id: number, side: Side, kind: CraftKind, pos: Vec3, yaw: number): Craft {
  const s = STATS[kind];
  return {
    id,
    side,
    kind,
    player: false,
    pos,
    yaw,
    pitch: 0,
    roll: 0,
    speed: s.speed,
    hp: s.hp,
    maxHp: s.hp,
    cool: 1 + (id % 5) * 0.3,
    target: null,
    alive: true,
    respawn: 0,
    hurt: 0,
    calm: 0,
    raid: false,
    stun: 0,
    stunKind: null,
    wreck: 0,
    wing: -1,
    shots: 0,
    yawRate: 0,
    pitchRate: 0,
    move: null,
    moveYaw: 0,
    chased: 0,
    rest: 0,
  };
}

/** Where a mothership launches its fighters: just off its prow, spread by the fighter's number. */
/** How far ahead of its carrier's prow a fighter starts: clear of the hull, so the first view is
 * open space with the carrier behind you, not a wall beside you. */
export const LAUNCH_CLEAR = 160;

export function launchPoint(m: Mothership, k: number): Vec3 {
  const f = forwardOf(m.yaw, 0);
  const across: Vec3 = [f[2], 0, -f[0]];
  const side = (k % 2 === 0 ? 1 : -1) * (20 + (k >> 1) * 18);
  return add(
    add(m.pos, scale(f, m.half + m.radius + LAUNCH_CLEAR)),
    add(scale(across, side), [0, (k % 3) * 12, 0]),
  );
}

/** The way a portal's or hoop's face looks. */
export const faceOf = (yaw: number): Vec3 => [Math.sin(yaw), 0, Math.cos(yaw)];

/**
 * Whether a move from a to b passes through a round opening (centre, facing yaw, radius): it
 * crosses the opening's plane inside the radius.
 */
export function passesThrough(a: Vec3, b: Vec3, centre: Vec3, yaw: number, r: number): boolean {
  const n = faceOf(yaw);
  const da = dot(sub(a, centre), n);
  const db = dot(sub(b, centre), n);
  if (da === db || (da > 0 && db > 0) || (da < 0 && db < 0)) return false;
  const t = da / (da - db);
  const hit = add(a, scale(sub(b, a), t));
  return dist(hit, centre) < r;
}

/** The hoops: a gently curving chain above the field, from your side toward theirs. */
export function makeHoops(n = 9): Hoop[] {
  return Array.from({ length: n }, (_, k) => {
    const u = k / (n - 1);
    const pos: Vec3 = far([
      Math.sin(u * Math.PI * 1.5) * 160,
      380 + Math.sin(u * Math.PI) * 50,
      -520 + u * 900,
    ]);
    const next: Vec3 = far([
      Math.sin(((k + 1) / (n - 1)) * Math.PI * 1.5) * 160,
      0,
      -520 + ((k + 1) / (n - 1)) * 900,
    ]);
    return { pos, yaw: Math.atan2(next[0] - pos[0], next[2] - pos[2]), lit: 99 };
  });
}

/** The great gates on Mars, flown through like hoops: hull and a burst. */
export function marsGateHoops(): Hoop[] {
  return MARS_GATES.map((g) => ({
    pos: gateCentre(g, MARS_GROUND),
    yaw: g.yaw,
    lit: 99,
    gate: g.kind,
    r: g.r,
  }));
}

/** The mines: a dozen scattered through the field, seeded. */
export function makeMines(seed = 11, n = 12): Mine[] {
  const r = rng(seed + 31);
  return Array.from({ length: n }, () => {
    const home: Vec3 = far([(r() - 0.5) * 1400, (r() - 0.5) * 300, (r() - 0.5) * 500]);
    return { home, pos: [...home], alive: true, respawn: 0 };
  });
}

/** What the design space changes in the battle (lib/art/space-design.ts). */
export interface BattleSetup {
  /** Your ship's kind (the Garage ship flies as a Manta). */
  ship: EmberKind;
  wingmen: 'mixed' | EmberKind;
  pirates: 'mixed' | 'gunships' | 'sputniks';
  rocks: 'field' | 'dense' | 'sparse';
  /** The copper mining stations on their asteroids (lib/art/space-outposts.ts). */
  mines: OutpostChoice;
  place: Place;
  /** What there is to hit in the jungle. It comes with the jungle's picture, which loads late. */
  jungle?: MarsSolid[];
  /** Your gun choices, kept on this device by the panel. */
  mods: Partial<Record<WeaponId, ModId>>;
}

export const DEFAULT_SETUP: BattleSetup = {
  ship: 'manta',
  wingmen: 'mixed',
  pirates: 'mixed',
  rocks: 'field',
  mines: 'all',
  place: 'space',
  mods: {},
};

/** Rocks drawn over the count, to stand in for the ones that would block something. */
const SPARE_ROCKS = 12;
/** How many rocks each asteroid choice lays. */
export const ROCK_COUNTS: Record<BattleSetup['rocks'], number> = {
  field: 150,
  dense: 260,
  sparse: 70,
};

/** How many gunships, Reavers, Sputniks and big Sputniks each pirate choice brings. */
export function pirateCounts(p: BattleSetup['pirates']): {
  gunships: number;
  reavers: number;
  sputniks: number;
  bigSputniks: number;
} {
  if (p === 'gunships') return { gunships: 10, reavers: 3, sputniks: 0, bigSputniks: 0 };
  if (p === 'sputniks') return { gunships: 2, reavers: 0, sputniks: 14, bigSputniks: 6 };
  return { gunships: GUNSHIPS, reavers: REAVERS, sputniks: SPUTNIKS, bigSputniks: BIG_SPUTNIKS };
}

export function newBattle(seed = 11, setup: Partial<BattleSetup> = {}): Battle {
  const s = { ...DEFAULT_SETUP, ...setup };
  const counts = pirateCounts(s.pirates);
  const ember: Mothership = {
    side: 'ember',
    pos: [...EMBER_AT],
    yaw: 0,
    half: HULL_HALF,
    radius: HULL_RADIUS,
    hp: MOTHERSHIP_HP,
    maxHp: MOTHERSHIP_HP,
    cool: 2,
  };
  const raider: Mothership = {
    side: 'raider',
    pos: [...RAIDER_AT],
    yaw: Math.PI,
    half: RAIDER_HALF,
    radius: RAIDER_RADIUS,
    hp: MOTHERSHIP_HP,
    maxHp: MOTHERSHIP_HP,
    cool: 2.5,
  };
  const crafts: Craft[] = [];
  const you = craft(0, 'ember', s.ship, launchPoint(ember, 0), 0);
  you.player = true;
  you.hp = Math.round(PLAYER_HP * traitsOf(s.ship).hull);
  you.maxHp = you.hp;
  you.speed = CRUISE;
  crafts.push(you);
  for (let k = 0; k < ALLIES; k++) {
    crafts.push(
      craft(
        crafts.length,
        'ember',
        s.wingmen === 'mixed' ? EMBER_KINDS[k % EMBER_KINDS.length] : s.wingmen,
        launchPoint(ember, k + 1),
        0,
      ),
    );
  }
  for (let k = 0; k < counts.gunships; k++) {
    crafts.push(craft(crafts.length, 'raider', 'gunship', launchPoint(raider, k), Math.PI));
  }
  for (let k = 0; k < counts.reavers; k++) {
    crafts.push(
      craft(crafts.length, 'raider', 'reaver', launchPoint(raider, counts.gunships + k), Math.PI),
    );
  }
  const r = rng(seed + 7);
  // The squadron: formed up round you from the start (formWing), relaunched when it falls.
  for (let k = 0; k < SQUAD; k++) {
    const w = craft(crafts.length, 'ember', SQUAD_KINDS[k], launchPoint(ember, ALLIES + 1 + k), 0);
    w.wing = k;
    w.alive = false;
    w.respawn = Number.POSITIVE_INFINITY;
    crafts.push(w);
  }
  for (let k = 0; k < counts.sputniks; k++) {
    // In loose packs near the field's middle, one each side.
    const pack = k % 2 === 0 ? -1 : 1;
    const pos: Vec3 = far([
      pack * 140 + (r() - 0.5) * 60,
      30 + (r() - 0.5) * 60,
      -120 + (r() - 0.5) * 80,
    ]);
    crafts.push(craft(crafts.length, 'raider', 'sputnik', pos, Math.PI));
  }
  for (let k = 0; k < counts.bigSputniks; k++) {
    // The big ones hang a little higher, between the packs.
    const pos: Vec3 = far([
      (k - (counts.bigSputniks - 1) / 2) * 90,
      70 + (r() - 0.5) * 40,
      -60 + (r() - 0.5) * 80,
    ]);
    crafts.push(craft(crafts.length, 'raider', 'bigsputnik', pos, Math.PI));
  }
  const low = s.place !== 'space';
  const b: Battle = {
    crafts,
    bolts: [],
    // The portals' mouths are kept clear of rocks. A few spare ones make up for those that would
    // stand in a station, so big stations never thin the field.
    rocks: (low ? [] : makeRocks(seed, ROCK_COUNTS[s.rocks] + SPARE_ROCKS))
      .filter(
        (r) =>
          clearOfOutposts(s.mines, r.pos, r.r) &&
          clearOfMeteors(r.pos, r.r) &&
          dist(r.pos, PORTAL_A.pos) > r.r + 110 &&
          dist(r.pos, GATE_SPACE.pos) > r.r + 110 &&
          dist(r.pos, PORTAL_B.pos) > r.r + 110 &&
          PORTAL_STATIONS.every((s) => dist(r.pos, s.pos) > r.r + STATION_CLEAR) &&
          hullDistance(ember, r.pos) > r.r + 40 &&
          hullDistance(raider, r.pos) > r.r + 60,
      )
      .slice(0, ROCK_COUNTS[s.rocks]),
    outposts: low ? [] : outpostSolids(s.mines),
    crystals: low ? [] : meteorSolids(),
    motherships: [ember, raider],
    time: 0,
    kills: 0,
    phase: 'fight',
    lockOn: true,
    lock: null,
    events: [],
    portals: [PORTAL_A, PORTAL_B],
    warpCool: 0,
    hoops: s.place === 'mars' ? [...makeHoops(), ...marsGateHoops()] : makeHoops(),
    hoopsPassed: 0,
    burst: 0,
    spin: 0,
    spinDir: 1,
    rollCool: 0,
    weapon: 'lasers',
    streak: 0,
    streakLeft: 0,
    charge: 0,
    wave: false,
    chasers: 0,
    chasedQuiet: 0,
    repairing: false,
    raiderGuard: null,
    parts: { engine: PART_HP, wings: PART_HP, guns: PART_HP },
    partHits: 0,
    docked: false,
    overcharge: 0,
    mines: makeMines(seed).filter((m) => !s.jungle?.some((o) => insideSolid(o, m.home, 20))),
    place: s.place,
    gate: GATES_AT[s.place],
    door: s.place === 'mars' ? DOOR_MARS : null,
    dishes: s.place === 'mars' ? marsDishSolids() : [],
    city:
      s.place === 'mars'
        ? [
            ...marsCitySolids(MARS_GROUND),
            ...rallySolids(MARS_GROUND),
            ...campSolids(MARS_GROUND),
            ...worksSolids(MARS_GROUND),
            ...rallyCrystalSolids(MARS_GROUND),
            ...deepMineSolids(MARS_GROUND),
            ...canyonSolids(MARS_GROUND),
            ...doorSolids('mars', MARS_GROUND),
          ]
        : s.place === 'jungle'
          ? [...(s.jungle ?? []), ...doorSolids('jungle', MARS_GROUND)]
          : [],
    clock: 0,
    mods: { ...DEFAULT_MODS, ...s.mods },
    jam: 0,
    echoes: [],
    shield: SHIELD_MAX,
    shieldCalm: 0,
    sonicArmed: true,
    wingCool: 0,
    drive: false,
    spool: 0,
    trench: false,
  };
  formWing(b);
  return b;
}

/** You come out of the gate you arrived by, facing the fight: over the desert, the door if you come
 * from the jungle. */
export function arriveAtGate(b: Battle, from?: Place) {
  const you = playerOf(b);
  const gate = (from === 'jungle' && b.door) || b.gate;
  you.pos = add(gate.pos, scale(faceOf(gate.yaw), WARP_OUT));
  you.yaw = gate.yaw;
  you.pitch = 0;
  you.yawRate = 0;
  you.pitchRate = 0;
  b.warpCool = WARP_COOL;
  formWing(b);
}

/** Puts your living squadron (or all of it, at the start) in its V round you, at your speed. */
export function formWing(b: Battle) {
  const you = playerOf(b);
  for (const w of b.crafts) {
    if (w.wing < 0) continue;
    w.alive = true;
    w.hp = w.maxHp;
    w.pos = wingSlot(b, w.wing);
    w.yaw = you.yaw;
    w.pitch = you.pitch;
    w.speed = you.speed;
  }
}

export const playerOf = (b: Battle): Craft => b.crafts[0];
export const enemyOf = (s: Side): Side => (s === 'ember' ? 'raider' : 'ember');
const shipOf = (b: Battle, s: Side) => (s === 'ember' ? b.motherships[0] : b.motherships[1]);

/* ── Lock-on ───────────────────────────────────────────────── */

/** Enemies ahead of a craft, inside the lock cone and range, nearest-to-the-nose first. */
export function lockable(b: Battle, c: Craft): Craft[] {
  return b.crafts
    .filter(
      (o) =>
        o.alive &&
        o.side !== c.side &&
        dist(o.pos, c.pos) < LOCK_RANGE &&
        offNose(c, o.pos) < LOCK_CONE,
    )
    .sort((a, b2) => offNose(c, a.pos) - offNose(c, b2.pos));
}

/** Keeps the lock while its target stays lockable, else takes the best one ahead. */
export function updateLock(b: Battle) {
  const you = playerOf(b);
  if (!b.lockOn || !you.alive) {
    b.lock = null;
    return;
  }
  const ahead = lockable(b, you);
  if (b.lock !== null && ahead.some((o) => o.id === b.lock)) return;
  b.lock = ahead[0]?.id ?? null;
}

/** The next pirate ahead after the one locked (Tab). */
export function nextLock(b: Battle) {
  if (!b.lockOn) return;
  const ahead = lockable(b, playerOf(b));
  if (ahead.length === 0) {
    b.lock = null;
    return;
  }
  const i = ahead.findIndex((o) => o.id === b.lock);
  b.lock = ahead[(i + 1) % ahead.length].id;
}

export function setLockOn(b: Battle, on: boolean) {
  b.lockOn = on;
  if (!on) b.lock = null;
  else updateLock(b);
}

/* ── Moving ────────────────────────────────────────────────── */

/** Turns a craft by the stick (the player) and moves it forward. */
export function flyByPad(
  c: Craft,
  pad: Pad,
  dt: number,
  burst = false,
  engineOut = false,
  pace = 1,
  travel = false,
) {
  // Seen from behind, +x is on the left: turning right lowers the yaw.
  c.yawRate = swingTo(c.yawRate, -pad.turn * TURN_RATE, false, dt);
  c.pitchRate = swingTo(c.pitchRate, pad.climb * CLIMB_RATE, false, dt);
  c.yaw = wrapAngle(c.yaw + c.yawRate * dt);
  c.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, c.pitch + c.pitchRate * dt));
  const want = travel
    ? TRAVEL
    : pace * (engineOut ? CRUISE * ENGINE_OUT : burst ? BURST_SPEED : pad.boost ? BOOST : CRUISE);
  // The drive pulls up to speed slowly and lets go fast, so you drop out ready to fight.
  const rate = travel ? 0.9 : c.speed > BOOST * 1.2 ? 2.5 : burst ? 4 : 2;
  c.speed += (want - c.speed) * Math.min(1, dt * rate);
  c.roll = leanTo(c.roll, -c.yawRate / TURN_RATE, false, dt);
  c.pos = add(c.pos, scale(forwardOf(c.yaw, c.pitch), c.speed * dt));
}

/** Turns a craft toward a point at its own rate (the AI), and moves it forward. */
export function flyToward(c: Craft, p: Vec3, dt: number, rate = 1.1) {
  const aim = aimOf(sub(p, c.pos));
  const dy = wrapAngle(aim.yaw - c.yaw);
  const dp = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, aim.pitch)) - c.pitch;
  // Eased rates (round 11): the turn rolls in, holds, and rolls out, never snapping.
  c.yawRate = easeTurn(c.yawRate, dy, rate, dt);
  c.pitchRate = easeTurn(c.pitchRate, dp, rate, dt);
  c.yaw = wrapAngle(c.yaw + c.yawRate * dt);
  c.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, c.pitch + c.pitchRate * dt));
  c.roll += (-(c.yawRate / rate) * 0.8 - c.roll) * Math.min(1, dt * 4);
  c.pos = add(c.pos, scale(forwardOf(c.yaw, c.pitch), c.speed * dt));
}

/** Every ball you bump into: the rocks, the outposts, the dishes over Mars. */
export function* solidsOf(b: Battle): Generator<Rock> {
  yield* b.rocks;
  yield* b.outposts;
  yield* b.crystals;
  yield* b.dishes;
}

/** A rock in the way within `ahead` metres, if any. */
export function rockAhead(b: Battle, c: Craft, ahead = 120): Rock | null {
  const f = forwardOf(c.yaw, c.pitch);
  for (const r of solidsOf(b)) {
    const d = sub(r.pos, c.pos);
    const along = dot(d, f);
    if (along < 0 || along > ahead + r.r) continue;
    const off = len(sub(d, scale(f, along)));
    if (off < r.r + 12) return r;
  }
  return null;
}

/** Picks the nearest living enemy fighter (pirates like to pick you, a few at a time). */
export function pickTarget(b: Battle, c: Craft): number | null {
  let best: Craft | null = null;
  let bestD = Number.POSITIVE_INFINITY;
  // At most CHASERS pirates on you at once, so the fight stays fun on a phone.
  const onYou = b.crafts.filter((o) => o.alive && o.id !== c.id && o.target === 0).length;
  for (const o of b.crafts) {
    if (!o.alive || o.side === c.side) continue;
    if (o.player && onYou >= CHASERS && c.target !== 0) continue;
    const d = dist(o.pos, c.pos) * (o.player ? 0.8 : 1);
    if (d < bestD) {
      bestD = d;
      best = o;
    }
  }
  return best?.id ?? null;
}

function fire(b: Battle, c: Craft, aim: Vec3 | null) {
  const f = forwardOf(c.yaw, c.pitch);
  const dir = aim ? norm(sub(aim, c.pos)) : f;
  const s = STATS[c.kind];
  const dmg = c.player ? PLAYER_DMG : s.dmg;
  const across: Vec3 = norm([f[2], 0, -f[0]]);
  const twin = isSputnik(c.kind) ? [0] : [-1.6, 1.6];
  c.shots++;
  // Pirates fire their own colours: gunships green rays, Sputniks red, and now and then electric.
  const shock = isSputnik(c.kind) && c.shots % SHOCK_EVERY === 0;
  const look: BoltLook =
    c.side === 'ember' ? 'lasers' : c.kind === 'gunship' ? 'green' : shock ? 'shock' : 'red';
  for (const k of twin) {
    b.bolts.push({
      pos: add(add(c.pos, scale(f, 4)), scale(across, k)),
      vel: add(scale(dir, isSputnik(c.kind) ? 220 : BOLT_SPEED), scale(f, c.speed)),
      side: c.side,
      life: BOLT_LIFE,
      dmg: dmg / twin.length,
      heavy: false,
      mine: c.player,
      look,
      ...(shock ? { effect: 'jam' as const } : {}),
    });
  }
  c.cool = c.player ? PLAYER_COOL : s.cool;
  b.events.push({ type: 'shot', pos: [...c.pos], side: c.side, player: c.player });
}

/** The player's aim: the locked target's lead point when it is nearly lined up, else the nose. */
export function playerAim(b: Battle): Vec3 | null {
  const you = playerOf(b);
  if (b.lock === null) return null;
  const t = b.crafts[b.lock];
  if (!t?.alive) return null;
  const p = leadPoint(you.pos, t.pos, velocityOf(t));
  return offNose(you, p) < ASSIST_CONE ? p : null;
}

function think(b: Battle, c: Craft, dt: number) {
  if (c.target === null || !b.crafts[c.target]?.alive || Math.floor(b.time * 2 + c.id) % 10 === 0) {
    c.target = pickTarget(b, c);
  }
  if (c.raid) {
    raidRun(b, c, dt);
    return;
  }
  const t = c.target === null ? null : b.crafts[c.target];
  let goal: Vec3;
  if (dist(c.pos, [0, 0, 0]) > ARENA) goal = [0, 0, 0];
  else if (t) goal = leadPoint(c.pos, t.pos, velocityOf(t));
  else goal = shipOf(b, enemyOf(c.side)).pos;
  // Too close behind its target: peel off to one side and come round again.
  if (t && dist(t.pos, c.pos) < 35 && !isSputnik(c.kind)) {
    goal = add(c.pos, add(scale(forwardOf(c.yaw + 1.2, c.pitch), 100), [0, 40, 0]));
  }
  // A gunship or Reaver with you on its tail jinks, weaving side to side and up and down, so you
  // must chase; held there a moment, it throws a real manoeuvre (round 11), then rests.
  let rate = isSputnik(c.kind) ? 0.7 : 1.1;
  if (c.kind === 'gunship' || c.kind === 'reaver') {
    const chased = onTail(b, c);
    c.chased = chased ? c.chased + dt : 0;
    c.rest = Math.max(0, c.rest - dt);
    if (!c.move && chased && c.chased > MOVE_AFTER && c.rest <= 0) {
      c.move = pickMove(c.id, b.time);
      c.moveYaw = c.yaw;
      b.events.push({ type: 'evade', id: c.id, move: c.move.kind });
    }
    if (c.move) {
      c.move.t += dt;
      goal = moveGoal(c.pos, c.yaw, c.move, c.moveYaw);
      rate *= MOVE_RATE;
      if (c.move.t >= MOVE_TIME[c.move.kind]) {
        c.move = null;
        c.rest = MOVE_REST;
        c.chased = 0;
      }
    } else if (chased) {
      goal = add(goal, [
        Math.sin(b.time * JINK_RATE + c.id) * JINK,
        Math.cos(b.time * JINK_RATE * 0.8 + c.id * 2) * JINK * 0.6,
        0,
      ]);
    }
  }
  if (b.place === 'mars') goal = [goal[0], Math.max(goal[1], MARS_GROUND + LOW_PASS), goal[2]];
  // The jungle has hills, and a mine you can hide in: they wait above the trees.
  if (b.place === 'jungle') {
    const floor = MARS_GROUND + Math.max(0, jungleLand(c.pos[0], c.pos[2]));
    goal = [goal[0], Math.max(goal[1], floor + LOW_PASS), goal[2]];
  }
  // Over Mars, a tower or works ahead: climb over it.
  if (b.city.length && mapOf(b.city).ahead(c.pos, forwardOf(c.yaw, c.pitch), 140, 14)) {
    goal = add(c.pos, add(scale(forwardOf(c.yaw, 0), 60), [0, 140, 0]));
  }
  const rock = rockAhead(b, c);
  if (rock) {
    const away = norm(sub(c.pos, rock.pos));
    goal = add(c.pos, add(scale(forwardOf(c.yaw, c.pitch), 60), scale(away, rock.r + 80)));
  }
  flyToward(c, goal, dt, rate);
  if (t && c.cool <= 0 && dist(t.pos, c.pos) < 420 && offNose(c, t.pos) < 0.14) {
    fire(b, c, leadPoint(c.pos, t.pos, velocityOf(t)));
  }
}

/** How far and how fast a chased gunship weaves. */
export const JINK = 140;
export const JINK_RATE = 1.6;
/** You count as on a craft's tail within this range, nose on it, from behind. */
export const TAIL_RANGE = 380;

/** Whether you are on this craft's tail: close, nose on it, and behind it. */
export function onTail(b: Battle, c: Craft): boolean {
  const you = playerOf(b);
  if (!you.alive || c.side === you.side) return false;
  if (dist(you.pos, c.pos) > TAIL_RANGE || offNose(you, c.pos) > 0.35) return false;
  return dot(forwardOf(c.yaw, c.pitch), sub(you.pos, c.pos)) < 0;
}

/** The top of the sand under a point: the flat desert, the rally's higher plain, or the canyon. */
export const marsFloor = (p: Vec3) =>
  MARS_GROUND + (deepMineFloor(p[0], p[2]) ?? raceFloor(p[0], p[2]));

/** Where something ends up that needs `clear` metres of air over (or, in the jungle's mine, inside)
 * the ground: the same point when it has them. */
export function holdOff(place: Place, p: Vec3, clear: number): Vec3 {
  if (place === 'space') return p;
  if (place === 'jungle') return jungleHold(p, MARS_GROUND, clear);
  const free = outOfCanyon([p[0], p[1] - MARS_GROUND, p[2]], clear);
  if (free) return [free[0], free[1] + MARS_GROUND, free[2]];
  const floor = marsFloor(p) + clear;
  return p[1] < floor ? [p[0], floor, p[2]] : p;
}

/** Whether a point is under the ground of a place. */
export const inGround = (place: Place, p: Vec3): boolean =>
  place === 'mars' ? p[1] < marsFloor(p) : place === 'jungle' && inJungleGround(p, MARS_GROUND);

/** Keeps a craft out of the ground; your hard dive into it is a crash that costs hull. */
function groundCheck(b: Battle, c: Craft) {
  const held = holdOff(b.place, c.pos, GROUND_CLEAR);
  if (held === c.pos) return;
  // Pushed up, it was the floor; pushed only sideways, the mine's wall, which is always a knock.
  const floor = held[1] > c.pos[1];
  const hard = !floor || c.pitch < -0.25;
  c.pos = held;
  if (floor) c.pitch = Math.max(c.pitch, 0.15);
  if (c.player && hard) {
    c.speed *= 0.6;
    b.events.push({ type: 'bump', pos: [...c.pos] });
    hurt(b, c, GROUND_HIT, false);
  }
}

/** A raider on a raid: straight for the other mothership, guns on its hull, round and again. */
function raidRun(b: Battle, c: Craft, dt: number) {
  const m = shipOf(b, enemyOf(c.side));
  if (m.hp <= 0) {
    c.raid = false;
    return;
  }
  // Aim at a point on the hull, off to its side so it makes passes rather than ramming.
  const side: Vec3 = [(c.id % 2 ? 1 : -1) * 60, 30, (c.id % 3) * 60 - 60];
  let goal = add(m.pos, side);
  if (hullDistance(m, c.pos) < 40)
    goal = add(c.pos, add(scale(forwardOf(c.yaw, c.pitch), 120), [0, 60, 0]));
  const rock = rockAhead(b, c);
  if (rock) {
    const away = norm(sub(c.pos, rock.pos));
    goal = add(c.pos, add(scale(forwardOf(c.yaw, c.pitch), 60), scale(away, rock.r + 80)));
  }
  flyToward(c, goal, dt, 1.1);
  if (c.cool <= 0 && hullDistance(m, c.pos) < 380 && offNose(c, m.pos) < 0.35) fire(b, c, m.pos);
}

/** A point's distance to a mothership's hull (negative inside). */
export function hullDistance(m: Mothership, p: Vec3): number {
  const f = forwardOf(m.yaw, 0);
  const d = sub(p, m.pos);
  const along = Math.max(-m.half, Math.min(m.half, dot(d, f)));
  return dist(p, add(m.pos, scale(f, along))) - m.radius;
}

function hurt(b: Battle, c: Craft, dmg: number, byPlayer: boolean) {
  c.hp -= dmg;
  c.hurt = 0.25;
  c.calm = 0;
  if (c.player && c.hp > 0) breakPart(b, dmg);
  if (c.hp > 0 || !c.alive) return;
  c.alive = false;
  if (c.wing < 0) c.respawn = RESPAWN;
  // Downed, it breaks a wing and spins on, burning, before it explodes (asked 2026-12-21: "you
  // don't necessarily explode. Maybe you break a wing, you rotate 2 or 3 times, and then boom").
  c.wreck = WRECK_TIME;
  c.stun = 0;
  c.stunKind = null;
  b.events.push({ type: 'wreck', pos: [...c.pos], id: c.id, player: c.player });
  if (c.wing >= 0 && !b.crafts.some((o) => o.wing >= 0 && o.alive)) b.wingCool = WING_COOL;
  if (byPlayer && c.side === 'raider') {
    b.kills++;
    b.streak = b.streakLeft > 0 ? b.streak + 1 : 1;
    b.streakLeft = STREAK_GAP;
    if (b.streak >= 2) b.events.push({ type: 'streak', count: b.streak });
    if (b.charge < WAVE_KILLS && ++b.charge === WAVE_KILLS) b.events.push({ type: 'charged' });
  }
  if (c.player) b.phase = 'down';
  if (b.lock === c.id) b.lock = null;
}

/** A hit on you also wears one part, in turn; the moment one breaks, say which. */
function breakPart(b: Battle, dmg: number) {
  const part = PARTS[b.partHits++ % PARTS.length];
  const was = b.parts[part];
  b.parts[part] = Math.max(0, was - dmg * PART_SHARE);
  if (was > 0 && b.parts[part] === 0) b.events.push({ type: 'part', part });
}

/** Whether a part of yours is broken. */
export const broken = (b: Battle, part: PartId) => b.parts[part] <= 0;

function relaunch(b: Battle, c: Craft) {
  const m = shipOf(b, c.side);
  if (m.hp <= 0) return;
  const k = b.crafts.filter((o) => o.side === c.side).indexOf(c);
  const fresh = craft(c.id, c.side, c.kind, launchPoint(m, k), m.yaw);
  if (isSputnik(c.kind)) fresh.pos = add(launchPoint(m, k), [0, -30, 0]);
  Object.assign(c, fresh);
}

/** One step of the battle: everyone flies, guns fire, bolts land, fallen fighters relaunch. */
export function step(b: Battle, pad: Pad, dt: number) {
  b.events = [];
  if (b.phase !== 'fight') dt *= 0.3;
  b.time += dt;
  const you = playerOf(b);
  const solids = [...solidsOf(b)];
  const city = mapOf(b.city);
  if (b.wave) goOff(b);
  echoOn(b, dt);
  if (you.alive) shieldMend(b, dt);

  for (const c of b.crafts) {
    c.hurt = Math.max(0, c.hurt - dt);
    if (!c.alive) {
      if (c.wreck > 0) fall(b, c, dt);
      if (!c.player) {
        c.respawn -= dt;
        if (c.respawn <= 0) relaunch(b, c);
      }
      continue;
    }
    c.cool -= dt;
    c.calm += dt;
    if (c.player && c.calm > REGEN_AFTER) c.hp = Math.min(c.maxHp, c.hp + REGEN * dt);
    if (c.player) {
      const before = c.pos;
      flyByPad(
        c,
        b.phase === 'fight' ? pad : IDLE_PAD,
        dt,
        b.burst > 0,
        broken(b, 'engine'),
        traitsOf(c.kind).speed,
        travelDrive(b, c, b.phase === 'fight' ? pad : IDLE_PAD, dt),
      );
      if (b.spin > 0) c.pos = add(c.pos, scale(rightOf(c.yaw), b.spinDir * ROLL_SLIDE * dt));
      flyThrough(b, c, before);
      soundBarrier(b, c);
      const down = b.motherships[1].hp > 0 && inTrench(b.motherships[1], c.pos);
      if (down !== b.trench) {
        b.trench = down;
        b.events.push({ type: 'trench', on: down });
      }
      if (b.phase === 'fight' && pad.fire && c.cool <= 0 && b.jam <= 0) firePlayer(b, c);
    } else if (c.stun > 0) {
      stunned(b, c, dt);
    } else if (c.wing >= 0) {
      flyWing(b, c, dt);
    } else {
      think(b, c, dt);
    }
    if (!c.alive) continue;
    // Rocks (and the dishes over Mars): a bump that pushes you out and costs hull.
    for (const r of solids) {
      const d = sub(c.pos, r.pos);
      const l = len(d);
      const rad = r.r + radiusOf(c.kind);
      if (l < rad) {
        c.pos = add(r.pos, scale(norm(d), rad + 0.5));
        if (c.player) {
          const a = aimOf(norm(d));
          c.yaw = wrapAngle(c.yaw + wrapAngle(a.yaw - c.yaw) * 0.5);
          c.speed *= 0.5;
          b.events.push({ type: 'bump', pos: [...c.pos] });
          hurt(b, c, 8, false);
        }
      }
    }
    // The city over Mars: towers, works, bridges, pipes and domes push you out and cost hull.
    const shove = (to: Vec3) => {
      c.pos = to;
      if (!c.player) return;
      c.speed *= 0.5;
      b.events.push({ type: 'bump', pos: [...to] });
      hurt(b, c, 8, false);
    };
    if (b.city.length) for (const to of city.pushes(c.pos, radiusOf(c.kind))) shove(to);
    if (c.player && b.place === 'mars')
      for (const car of trainSolidsNear(b.clock, c.pos, MARS_GROUND)) {
        const to = pushOut(car, c.pos, radiusOf(c.kind));
        if (to) shove(to);
      }
    // Over Mars the desert floor, or the jungle's: skim it, but a steep dive into it costs hull.
    if (b.place !== 'space') groundCheck(b, c);
    // Motherships' hulls push fighters out too, except down in the dreadnought's trench.
    for (const m of b.motherships) {
      if (m.side === 'raider' && m.hp > 0) {
        const back = wallScrape(m, c.pos);
        if (back) {
          c.pos = back;
          if (c.player) {
            hurt(b, c, WALL_SCRAPE, false);
            b.events.push({ type: 'bump', pos: [...c.pos] });
          }
        }
        if (inTrench(m, c.pos)) continue;
      }
      const h = hullDistance(m, c.pos);
      if (h < FIGHTER_RADIUS) {
        const f = forwardOf(m.yaw, 0);
        const along = Math.max(-m.half, Math.min(m.half, dot(sub(c.pos, m.pos), f)));
        const off = sub(c.pos, add(m.pos, scale(f, along)));
        // Right on the hull's line: out over the top.
        const out: Vec3 = len(off) > 1e-6 ? norm(off) : [0, 1, 0];
        c.pos = add(c.pos, scale(out, FIGHTER_RADIUS - h + 0.5));
        if (c.player) hurt(b, c, 5, false);
      }
    }
  }

  // The motherships' heavy guns: the nearest enemy fighter within 650 m.
  for (const m of b.motherships) {
    if (m.hp <= 0) continue;
    m.cool -= dt;
    if (m.cool > 0) continue;
    const near = b.crafts
      .filter(
        (o) =>
          o.alive &&
          o.side !== m.side &&
          hullDistance(m, o.pos) < 650 &&
          !(m.side === 'raider' && inTrench(m, o.pos)),
      )
      .sort((a, c) => hullDistance(m, a.pos) - hullDistance(m, c.pos))[0];
    if (!near) continue;
    const from = add(m.pos, [0, m.radius, 0]);
    const aim = leadPoint(from, near.pos, velocityOf(near), 260);
    b.bolts.push({
      pos: from,
      vel: scale(norm(sub(aim, from)), 260),
      side: m.side,
      life: 3,
      dmg: 18,
      heavy: true,
      mine: false,
    });
    m.cool = 1.6;
  }

  // Bolts.
  const keep: Bolt[] = [];
  for (const bolt of b.bolts) {
    bolt.life -= dt;
    if (bolt.seek != null) steerBolt(b, bolt, dt);
    const from = bolt.pos;
    bolt.pos = add(bolt.pos, scale(bolt.vel, dt));
    let spent = bolt.life <= 0;
    if (!spent) {
      for (const c of b.crafts) {
        if (!c.alive || c.side === bolt.side || bolt.struck?.includes(c.id)) continue;
        // Mid-roll, bolts slip past you.
        if (c.player && b.spin > 0) continue;
        const rad = radiusOf(c.kind) + (bolt.heavy ? 3 : 0);
        if (segmentHits(from, bolt.pos, c.pos, rad)) {
          b.events.push({ type: 'hit', pos: [...bolt.pos], side: bolt.side, look: bolt.look });
          const through = c.player ? shieldTakes(b, bolt.dmg, bolt.pos) : bolt.dmg;
          if (through > 0) hurt(b, c, through, bolt.mine);
          if (bolt.effect && (!c.player || through > 0)) takeEffect(b, bolt.effect, c);
          if (bolt.blast) blastAround(b, bolt, c);
          if (bolt.struck) {
            // A lance goes on, straight, through the rest of its line.
            bolt.struck.push(c.id);
            bolt.seek = null;
            continue;
          }
          spent = true;
          break;
        }
      }
    }
    if (!spent) {
      for (const m of b.motherships) {
        if (m.side === bolt.side || m.hp <= 0) continue;
        if (hullDistance(m, bolt.pos) < 0) {
          // Down the trench a bolt flies on, until the vents at its end.
          const vent = m.side === 'raider' && dist(bolt.pos, ventOf(m)) < VENT_RADIUS;
          if (m.side === 'raider' && !vent && inTrench(m, bolt.pos, 0)) continue;
          if (m.side === 'raider' && b.raiderGuard) {
            // Armour: it sparks but holds until the turrets fall.
            b.events.push({ type: 'hit', pos: [...bolt.pos], side: bolt.side, look: bolt.look });
            if (bolt.blast) blastAround(b, bolt);
            spent = true;
            break;
          }
          m.hp = Math.max(0, m.hp - bolt.dmg * (vent ? VENT_X : 1));
          b.events.push({ type: 'hit', pos: [...bolt.pos], side: bolt.side, look: bolt.look });
          if (bolt.blast) blastAround(b, bolt);
          if (vent) b.events.push({ type: 'vent', pos: [...bolt.pos] });
          if (m.hp === 0) {
            b.events.push({ type: 'boom', pos: [...m.pos], big: true, kind: 'mothership' });
            if (m.side === 'raider' && b.phase === 'fight') b.phase = 'won';
            if (m.side === 'ember' && b.phase === 'fight') b.phase = 'down';
          }
          spent = true;
          break;
        }
      }
    }
    if (!spent) {
      for (const m of b.mines) {
        if (m.alive && segmentHits(from, bolt.pos, m.pos, MINE_RADIUS + 1)) {
          blowMine(b, m, false);
          spent = true;
          break;
        }
      }
    }
    if (!spent && inGround(b.place, bolt.pos)) spent = true;
    if (!spent) {
      for (const r of solids) {
        if (dist(bolt.pos, r.pos) < r.r) {
          spent = true;
          break;
        }
      }
      if (!spent && city.at(bolt.pos)) spent = true;
    }
    if (!spent) keep.push(bolt);
  }
  b.bolts = keep;
  b.warpCool = Math.max(0, b.warpCool - dt);
  b.jam = Math.max(0, b.jam - dt);
  b.wingCool = Math.max(0, b.wingCool - dt);
  // A fresh squadron launches to you once the last one has been down a while.
  if (b.wingCool === 0 && playerOf(b).alive) callWing(b);
  b.burst = Math.max(0, b.burst - dt);
  b.spin = Math.max(0, b.spin - dt);
  b.streakLeft = Math.max(0, b.streakLeft - dt);
  if (b.streakLeft === 0) b.streak = 0;
  watchChase(b, dt);
  repairYou(b, dt);
  b.rollCool = Math.max(0, b.rollCool - dt);
  b.overcharge = Math.max(0, b.overcharge - dt);
  for (const h of b.hoops) h.lit += dt;
  stepMines(b, dt);
  if (you.alive) updateLock(b);
  else b.lock = null;
}

/** Your gun fires: lasers, a ray, or a stasis pulse. */
function firePlayer(b: Battle, c: Craft) {
  const first = b.bolts.length;
  shoot(b, c);
  const t = traitsOf(c.kind);
  // The supernova's fire, once you hold it, makes every bolt hit harder.
  const k = t.damage * (b.overcharge > 0 ? OVERCHARGE : 1);
  for (const x of b.bolts.slice(first)) x.dmg *= k;
  c.cool *= t.fire;
  if (broken(b, 'guns')) c.cool *= GUNS_OUT;
}

function shoot(b: Battle, c: Craft) {
  const w = WEAPONS.find((x) => x.id === b.weapon) ?? WEAPONS[0];
  const mod = b.mods[w.id];
  const f = forwardOf(c.yaw, c.pitch);
  const across: Vec3 = norm([f[2], 0, -f[0]]);
  const nose = add(c.pos, scale(f, 4));
  const bolt = (dir: Vec3, speed: number, x: Partial<Bolt>): Bolt => ({
    pos: nose,
    vel: add(scale(dir, speed), scale(f, c.speed)),
    side: c.side,
    life: BOLT_LIFE,
    dmg: PLAYER_DMG,
    heavy: false,
    mine: true,
    ...x,
  });
  if (mod === 'rapid') {
    fire(b, c, playerAim(b));
    return;
  }
  // Rays and stasis go to your lock wherever the diamond holds it; with no lock, straight ahead.
  const seek = b.lockOn ? b.lock : null;
  const held = seek === null ? null : b.crafts[seek];
  let cool = w.cool;
  if (mod === 'twin') {
    const aim = playerAim(b);
    const dir = aim ? norm(sub(aim, c.pos)) : f;
    for (const k of [-2.2, 2.2])
      b.bolts.push({
        ...bolt(dir, BOLT_SPEED, { dmg: PLAYER_DMG * TWIN_DMG, look: 'twin' }),
        pos: add(nose, scale(across, k)),
      });
    cool = TWIN_COOL;
  } else if (mod === 'spread') {
    for (let i = 0; i < SCATTER_PELLETS; i++) {
      const k = (i / (SCATTER_PELLETS - 1) - 0.5) * 2 * SCATTER_SPREAD;
      const up = i % 2 ? 0.03 : -0.03;
      const dir = norm(add(add(f, scale(across, k)), [0, up, 0]));
      b.bolts.push(bolt(dir, BOLT_SPEED, { life: SCATTER_LIFE, dmg: SCATTER_DMG, look: 'spread' }));
    }
    cool = SCATTER_COOL;
  } else if (mod === 'echo' || mod === 'lance') {
    const dir = held?.alive ? norm(sub(held.pos, nose)) : f;
    b.bolts.push({
      ...bolt(dir, RAY_SPEED, {
        life: RAY_REACH / RAY_SPEED,
        dmg: mod === 'echo' ? ECHO_DMG : LANCE_DMG,
        look: mod,
        seek,
        turn: Number.POSITIVE_INFINITY,
        ...(mod === 'lance' ? { struck: [] } : {}),
      }),
      vel: scale(dir, RAY_SPEED),
    });
    if (mod === 'lance') cool = LANCE_COOL;
  } else if (mod === 'nova') {
    b.bolts.push(
      bolt(f, NOVA_SHELL_SPEED, {
        life: NOVA_SHELL_LIFE,
        dmg: NOVA_SHELL_DMG,
        look: 'nova',
        seek,
        turn: NOVA_SHELL_TURN,
        blast: NOVA_SHELL_BLAST,
      }),
    );
    cool = NOVA_SHELL_COOL;
  } else if (mod === 'shock') {
    shockRay(b, c, nose, f);
    cool = SHOCK_RAY_COOL;
  } else {
    // Stasis: a slow pulse that stops what it hits.
    const aim = playerAim(b);
    const dir = aim ? norm(sub(aim, c.pos)) : f;
    b.bolts.push(
      bolt(dir, STASIS_SPEED, {
        seek,
        turn: STASIS_TURN,
        life: STASIS_LIFE,
        dmg: STASIS_DMG,
        look: 'stasis',
        effect: mod === 'freeze' ? 'freeze' : 'chain',
      }),
    );
  }
  c.cool = cool;
  const look = mod === 'shock' ? 'shock' : b.bolts.at(-1)?.look;
  b.events.push({ type: 'shot', pos: [...c.pos], side: c.side, player: true, look });
}

/** What a bolt's effect does to what it hit. */
function takeEffect(b: Battle, effect: NonNullable<Bolt['effect']>, c: Craft) {
  if (effect === 'jam') {
    if (!c.player || !c.alive) return;
    b.jam = JAM_TIME;
    b.events.push({ type: 'jammed' });
    return;
  }
  if (!c.alive || c.player) return;
  const kind = effect === 'freeze' ? 'freeze' : 'shock';
  stun(b, c, kind);
  if (effect !== 'chain') return;
  // The shock jumps on to the nearest pirates, one after another.
  const hit = new Set([c.id]);
  let from = c;
  for (let k = 0; k < CHAIN_HOPS; k++) {
    const next = b.crafts
      .filter(
        (o) =>
          o.alive && o.side === c.side && !hit.has(o.id) && dist(o.pos, from.pos) < CHAIN_RANGE,
      )
      .sort((x, y) => dist(x.pos, from.pos) - dist(y.pos, from.pos))[0];
    if (!next) break;
    hit.add(next.id);
    b.events.push({ type: 'arc', from: [...from.pos], to: [...next.pos], id: next.id });
    hurt(b, next, STASIS_DMG, true);
    if (next.alive) stun(b, next, 'shock');
    from = next;
  }
}

function stun(b: Battle, c: Craft, kind: 'freeze' | 'shock') {
  c.stun = kind === 'freeze' ? FREEZE_TIME : SHOCK_TIME;
  c.stunKind = kind;
  b.events.push({ type: 'stun', id: c.id, kind });
}

/** The Shock ray: straight to your lock, or else to the pirate nearest your nose, then echoes on. */
function shockRay(b: Battle, c: Craft, nose: Vec3, f: Vec3) {
  const lock = b.lock === null ? null : b.crafts[b.lock];
  const near = (o: Craft) =>
    o.alive &&
    o.side !== c.side &&
    dist(o.pos, c.pos) < SHOCK_RAY_REACH &&
    offNose(c, o.pos) < SHOCK_RAY_CONE;
  // What the red diamond holds is what the ray strikes, wherever in the lock's cone it is.
  const t =
    b.lockOn && lock?.alive
      ? lock
      : b.crafts.filter(near).sort((x, y) => offNose(c, x.pos) - offNose(c, y.pos))[0];
  if (!t) {
    b.events.push({
      type: 'ray',
      from: [...nose],
      to: add(nose, scale(f, SHOCK_SPUTTER)),
      hit: false,
    });
    return;
  }
  b.events.push({ type: 'ray', from: [...nose], to: [...t.pos], hit: true, id: t.id });
  zap(b, t, SHOCK_RAY_DMG);
  b.echoes.push({
    from: [...t.pos],
    wait: SHOCK_ECHO_DELAY,
    hit: [t.id],
    hops: SHOCK_ECHOES,
    dmg: SHOCK_RAY_DMG * SHOCK_ECHO_FADE,
  });
}

function zap(b: Battle, t: Craft, dmg: number) {
  hurt(b, t, dmg, true);
  if (t.alive) stun(b, t, 'shock');
}

/** Shock echoes whose beat has come jump to the nearest pirate not yet hit. */
function echoOn(b: Battle, dt: number) {
  const left: Echo[] = [];
  for (const e of b.echoes) {
    e.wait -= dt;
    if (e.wait > 0) {
      left.push(e);
      continue;
    }
    const next = b.crafts
      .filter(
        (o) =>
          o.alive &&
          o.side === 'raider' &&
          !e.hit.includes(o.id) &&
          dist(o.pos, e.from) < SHOCK_ECHO_RANGE,
      )
      .sort((x, y) => dist(x.pos, e.from) - dist(y.pos, e.from))[0];
    if (!next) continue;
    b.events.push({ type: 'arc', from: e.from, to: [...next.pos], id: next.id });
    zap(b, next, e.dmg);
    if (e.hops > 1)
      left.push({
        from: [...next.pos],
        wait: SHOCK_ECHO_DELAY,
        hit: [...e.hit, next.id],
        hops: e.hops - 1,
        dmg: e.dmg * SHOCK_ECHO_FADE,
      });
  }
  b.echoes = left;
}

/** The pirates your Shockwave would reach from where you are. */
export const inWave = (b: Battle): Craft[] =>
  b.crafts.filter(
    (o) => o.alive && o.side === 'raider' && dist(o.pos, playerOf(b).pos) < WAVE_REACH,
  );

/** Sets off your Shockwave: false (and nothing spent) until it is charged and a pirate is near. */
export function shockwave(b: Battle): boolean {
  if (b.charge < WAVE_KILLS || b.phase !== 'fight' || !playerOf(b).alive) return false;
  if (inWave(b).length === 0) return false;
  b.wave = true;
  return true;
}

/** The wave itself: near pirates are destroyed, the rest in its reach shocked. */
function goOff(b: Battle) {
  b.wave = false;
  const at = playerOf(b).pos;
  const struck = inWave(b);
  b.events.push({ type: 'shockwave', pos: [...at], struck: struck.map((o) => o.id) });
  for (const o of struck) {
    if (dist(o.pos, at) < WAVE_NEAR) hurt(b, o, WAVE_DMG, true);
    if (o.alive) stun(b, o, 'shock');
  }
  // Its own kills do not fill the next one.
  b.charge = 0;
  b.events = b.events.filter((e) => e.type !== 'charged');
}

/** Pirate fire on you: the shield takes what it can; returns what gets through to the hull. */
function shieldTakes(b: Battle, dmg: number, pos: Vec3): number {
  b.shieldCalm = 0;
  if (b.shield <= 0) return dmg;
  const took = Math.min(b.shield, dmg);
  b.shield -= took;
  b.events.push({ type: 'shield', pos: [...pos], broke: b.shield <= 0 });
  return dmg - took;
}

/** Left alone a while, your shield fills again. */
function shieldMend(b: Battle, dt: number) {
  b.shieldCalm += dt;
  if (b.shieldCalm > SHIELD_WAIT) b.shield = Math.min(SHIELD_MAX, b.shield + SHIELD_REGEN * dt);
}

/** A Nova shell's burst hurts every other enemy fighter near where it hit. */
export function blastAround(b: Battle, bolt: Bolt, hit?: Craft) {
  const r = bolt.blast ?? 0;
  b.events.push({ type: 'blast', pos: [...bolt.pos], size: r, far: false });
  for (const o of b.crafts) {
    if (o === hit || !o.alive || o.side === bolt.side) continue;
    const d = dist(o.pos, bolt.pos);
    if (d < r) hurt(b, o, bolt.dmg * (1 - d / r) * 0.6, bolt.mine);
  }
}

/** A frozen craft drifts straight and holds fire; a shocked one tumbles on and burns. */
function stunned(b: Battle, c: Craft, dt: number) {
  c.stun = Math.max(0, c.stun - dt);
  if (c.stunKind === 'shock') {
    c.roll += dt * 7;
    hurt(b, c, SHOCK_DPS * dt, true);
  }
  c.pos = add(c.pos, scale(forwardOf(c.yaw, c.pitch), c.speed * dt));
  if (c.stun === 0) c.stunKind = null;
}

/** Hull lost to something that is not a pirate's gun (flak, a rock): may down you. */
export const damage = (b: Battle, c: Craft, dmg: number) => hurt(b, c, dmg, false);

/** A downed fighter's fall: it spins, slows, noses down, and explodes at the end. */
function fall(b: Battle, c: Craft, dt: number) {
  c.wreck = Math.max(0, c.wreck - dt);
  c.roll += WRECK_SPIN * dt;
  c.pitch = Math.max(-MAX_PITCH, c.pitch - 0.45 * dt);
  c.speed *= 1 - (1 - WRECK_SLOW) * Math.min(1, dt / WRECK_TIME) * 2;
  c.pos = add(c.pos, scale(forwardOf(c.yaw, c.pitch), c.speed * dt));
  c.pos = [...holdOff(b.place, c.pos, 2)];
  if (c.wreck === 0) b.events.push({ type: 'boom', pos: [...c.pos], big: false, kind: c.kind });
}

/** Your boost reaching top speed breaks the sound barrier, once, until you slow near cruise. */
function soundBarrier(b: Battle, c: Craft) {
  const pace = traitsOf(c.kind).speed;
  if (b.sonicArmed && c.speed >= BOOST * pace * SONIC_AT) {
    b.sonicArmed = false;
    b.events.push({ type: 'sonic', pos: [...c.pos] });
  } else if (!b.sonicArmed && c.speed < CRUISE * pace * SONIC_REARM) b.sonicArmed = true;
}

/** Whether anything that should pull you out of the drive is near: a pirate or a hull. */
export function driveBlocked(b: Battle, c: Craft): boolean {
  if (b.place !== 'space') return true;
  if (b.crafts.some((o) => o.alive && o.side !== c.side && dist(o.pos, c.pos) < DRIVE_CLEAR)) {
    return true;
  }
  return b.motherships.some((m) => m.hp > 0 && hullDistance(m, c.pos) < DRIVE_CLEAR * 0.5);
}

/** Steps the travel drive for you; true while it carries you. */
export function travelDrive(b: Battle, c: Craft, pad: Pad, dt: number): boolean {
  const clear =
    pad.boost && !pad.fire && !broken(b, 'engine') && b.burst <= 0 && !driveBlocked(b, c);
  if (!clear) {
    b.spool = 0;
    if (b.drive) {
      b.drive = false;
      b.events.push({ type: 'drive', on: false });
    }
    return false;
  }
  b.spool += dt;
  if (!b.drive && b.spool >= DRIVE_SPOOL) {
    b.drive = true;
    b.events.push({ type: 'drive', on: true });
  }
  return b.drive;
}

/** Calls your squadron out of the carrier: true when they took off. */
export function callWing(b: Battle): boolean {
  if (b.phase !== 'fight' || b.wingCool > 0) return false;
  if (b.crafts.some((c) => c.wing >= 0 && c.alive)) return false;
  const m = b.motherships[0];
  if (m.hp <= 0) return false;
  const wings = b.crafts.filter((c) => c.wing >= 0);
  for (const w of wings) {
    const fresh = craft(w.id, 'ember', w.kind, launchPoint(m, ALLIES + 1 + w.wing), m.yaw);
    fresh.wing = w.wing;
    fresh.respawn = Number.POSITIVE_INFINITY;
    fresh.speed = BOOST;
    Object.assign(w, fresh);
  }
  b.events.push({ type: 'wing', count: wings.length });
  return true;
}

/** Where a wingman's slot is now: ahead of you in the V, turning with you. */
export function wingSlot(b: Battle, slot: number): Vec3 {
  const you = playerOf(b);
  const f = forwardOf(you.yaw, 0);
  const right = rightOf(you.yaw);
  const [x, y, z] = SQUAD_V[slot % SQUAD_V.length];
  return add(add(add(you.pos, scale(right, x)), [0, y, 0]), scale(f, z));
}

/** A wingman holds its slot (faster when far behind it) and shoots a pirate ahead. */
function flyWing(b: Battle, c: Craft, dt: number) {
  const you = playerOf(b);
  if (!you.alive) {
    think(b, c, dt);
    return;
  }
  const slot = wingSlot(b, c.wing);
  const gap = dist(slot, c.pos);
  // Aim at a point a little past the slot along your heading, so it settles in front of you.
  const goal = add(slot, scale(forwardOf(you.yaw, you.pitch), 30));
  // Faster while the slot is ahead, slower once it has overshot it.
  const along = dot(sub(slot, c.pos), forwardOf(you.yaw, you.pitch));
  const want = Math.max(20, Math.min(BURST_SPEED, you.speed + Math.max(-40, Math.min(90, along))));
  c.speed += (want - c.speed) * Math.min(1, dt * 2.5);
  flyToward(c, goal, dt, gap > 120 ? 1.4 : 2.2);
  if (gap < 6) c.pos = add(c.pos, scale(sub(slot, c.pos), Math.min(1, dt * 2)));
  const t = b.crafts
    .filter(
      (o) =>
        o.alive &&
        o.side === 'raider' &&
        dist(o.pos, c.pos) < WING_RANGE &&
        offNose(c, o.pos) < 0.2,
    )
    .sort((x, y) => dist(x.pos, c.pos) - dist(y.pos, c.pos))[0];
  if (t && c.cool <= 0) fire(b, c, leadPoint(c.pos, t.pos, velocityOf(t)));
}

/** A homing shot turns toward its target at its own rate; a lost target leaves it flying straight. */
function steerBolt(b: Battle, bolt: Bolt, dt: number) {
  const t = bolt.seek == null ? undefined : b.crafts[bolt.seek];
  if (!t?.alive) {
    bolt.seek = null;
    return;
  }
  const speed = len(bolt.vel);
  const have = norm(bolt.vel);
  const want = norm(sub(t.pos, bolt.pos));
  const ang = Math.acos(Math.max(-1, Math.min(1, dot(have, want))));
  const k = ang > 1e-6 ? Math.min(1, ((bolt.turn ?? 0) * dt) / ang) : 1;
  bolt.vel = scale(norm(add(scale(have, 1 - k), scale(want, k))), speed);
}

/** Switches to the next gun, or to a named one. */
export function nextWeapon(b: Battle): WeaponId {
  const i = WEAPONS.findIndex((w) => w.id === b.weapon);
  b.weapon = WEAPONS[(i + 1) % WEAPONS.length].id;
  return b.weapon;
}

/** Takes this attack: its gun, and the choice inside it. */
export function setMod(b: Battle, w: WeaponId, m: ModId) {
  b.weapon = w;
  b.mods[w] = m;
}

/** Changes the choice inside the gun in hand (Rapid, Twin, Spread …). */
export function nextMod(b: Battle): ModId {
  b.mods[b.weapon] = nextModOf(b.weapon, b.mods[b.weapon]);
  return b.mods[b.weapon];
}

export const weaponName = (id: WeaponId) => WEAPONS.find((w) => w.id === id)?.name ?? id;

/** Counts the pirates on your tail and warns once when a pack forms. */
function watchChase(b: Battle, dt: number) {
  const you = playerOf(b);
  b.chasedQuiet = Math.max(0, b.chasedQuiet - dt);
  const before = b.chasers;
  b.chasers = you.alive
    ? b.crafts.filter(
        (c) =>
          c.alive &&
          c.side === 'raider' &&
          c.target === you.id &&
          dist(c.pos, you.pos) < CHASE_RANGE,
      ).length
    : 0;
  if (b.phase === 'fight' && before < CHASED_AT && b.chasers >= CHASED_AT && b.chasedQuiet === 0) {
    b.events.push({ type: 'chased', count: b.chasers });
    b.chasedQuiet = CHASED_QUIET;
  }
}

/** Inside the station's repair field your hull mends fast. */
function repairYou(b: Battle, dt: number) {
  const you = playerOf(b);
  const inside = you.alive && b.phase === 'fight' && dist(you.pos, REPAIR_AT) < REPAIR_RADIUS;
  if (inside) you.hp = Math.min(you.maxHp, you.hp + REPAIR_RATE * dt);
  if (inside && !b.repairing && you.hp < you.maxHp) b.events.push({ type: 'repair' });
  b.repairing = inside;
  // Close to your carrier its crew mends you: parts first, hull with them.
  const home = b.motherships[0];
  const dock =
    you.alive && b.phase === 'fight' && home.hp > 0 && hullDistance(home, you.pos) < DOCK_RANGE;
  if (dock) {
    const hurtBefore = PARTS.some((p) => b.parts[p] < PART_HP);
    for (const p of PARTS) b.parts[p] = Math.min(PART_HP, b.parts[p] + PART_MEND * dt);
    you.hp = Math.min(you.maxHp, you.hp + REPAIR_RATE * dt);
    if (hurtBefore && PARTS.every((p) => b.parts[p] >= PART_HP)) b.events.push({ type: 'fixed' });
  }
  b.docked = dock;
}

/** Your right hand, flat (seen from behind, +x is on the left). */
export const rightOf = (yaw: number): Vec3 => [-Math.cos(yaw), 0, Math.sin(yaw)];

/** Starts a barrel roll to the right (+1) or left (-1): you slide aside and bolts miss you. */
export function startRoll(b: Battle, dir: number): boolean {
  const you = playerOf(b);
  if (!you.alive || b.phase !== 'fight' || b.rollCool > 0 || broken(b, 'wings')) return false;
  b.spinDir = dir < 0 ? -1 : 1;
  b.spin = ROLL_TIME;
  b.rollCool = ROLL_COOL * traitsOf(you.kind).roll;
  return true;
}

/** How far round your roll is, as an extra bank angle (a full turn over ROLL_TIME). */
export function rollTurn(b: Battle): number {
  if (b.spin <= 0) return 0;
  const u = 1 - b.spin / ROLL_TIME;
  // Eased: quick in the middle, soft at both ends.
  return b.spinDir * Math.PI * 2 * (u * u * (3 - 2 * u));
}

/** Whether a segment passes within r of a point. */
export function segmentHits(a: Vec3, b: Vec3, p: Vec3, r: number): boolean {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  const t = l2 > 0 ? Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2)) : 0;
  return dist(add(a, scale(ab, t)), p) < r;
}

/** The short line the panel shows when something happens to you, or null. */
/** What the note says when the pirate you chase throws a manoeuvre. */
export const EVADE_NOTES: Record<MoveKind, string> = {
  break: 'Bandit breaks hard',
  loop: 'Bandit loops over the top',
  scissors: 'Scissors: stay on him',
  split: 'Bandit dives away',
};

/** What the great gates are called when you fly through them. */
export const GATE_NAMES: Record<MarsGateKind, string> = {
  stone: 'Stone gate',
  forged: 'Forged gate',
  metal: 'Steel gate',
};

export function eventNote(e: BattleEvent): string | null {
  if (e.type === 'rally') return e.text;
  if (e.type === 'warp') return 'Through the portal';
  if (e.type === 'drive') return e.on ? 'Travel drive' : null;
  if (e.type === 'trench') return e.on ? 'In the trench' : null;
  if (e.type === 'vent') return 'Vent hit: triple damage';
  if (e.type === 'travel') return TRAVEL_NOTES[e.to];
  if (e.type === 'hoop' && e.gate) return `${GATE_NAMES[e.gate]}: +${HOOP_MEND} hull, burst`;
  if (e.type === 'hoop') return `Hoop ${e.index + 1}: +${HOOP_MEND} hull, burst`;
  if (e.type === 'mine') return e.you ? `Mine hit: -${MINE_DMG} hull` : 'Mine cleared';
  if (e.type === 'streak') return `${e.count} in a row`;
  if (e.type === 'chased') return `${e.count} on your tail`;
  if (e.type === 'repair') return 'Repairing at the station';
  if (e.type === 'fixed') return 'Carrier crew: all parts mended';
  if (e.type === 'nova') return 'Supernova held: guns overcharged';
  if (e.type === 'charged') return 'Shockwave ready: get in close';
  if (e.type === 'jammed') return 'Guns jammed!';
  if (e.type === 'wing') return 'Squadron launched';
  if (e.type === 'boarders') {
    if (e.what === 'off') return 'Hull clear';
    if (e.what === 'leap') return 'Spiders leaping at you';
    return e.roll ? 'On your hull: roll them off' : 'On your hull: boost and turn hard';
  }
  if (e.type === 'evade') return EVADE_NOTES[e.move];
  if (e.type === 'part')
    return e.part === 'engine'
      ? 'Engine hit: slower'
      : e.part === 'wings'
        ? 'Wing hit: no roll'
        : 'Guns hit: slow fire';
  return null;
}

/** You through a portal (out of its twin, facing the battle) or a hoop (hull and a burst). */
function flyThrough(b: Battle, c: Craft, before: Vec3) {
  if (b.warpCool <= 0 && passesThrough(before, c.pos, b.gate.pos, b.gate.yaw, PORTAL_OPENING)) {
    // The gate leads to space from the desert, and to the desert from space and from the jungle.
    b.events.push({ type: 'travel', to: b.place === 'mars' ? 'space' : 'mars' });
    b.warpCool = WARP_COOL;
  }
  if (b.warpCool <= 0 && b.door && passesThrough(before, c.pos, b.door.pos, b.door.yaw, DOOR_R)) {
    b.events.push({ type: 'travel', to: 'jungle' });
    b.warpCool = WARP_COOL;
  }
  if (b.warpCool <= 0) {
    for (let i = 0; i < 2; i++) {
      const p = b.portals[i];
      if (!passesThrough(before, c.pos, p.pos, p.yaw, PORTAL_OPENING)) continue;
      const out = b.portals[1 - i];
      const to = add(out.pos, scale(faceOf(out.yaw), WARP_OUT));
      b.events.push({ type: 'warp', from: [...c.pos], to });
      c.pos = to;
      c.yaw = out.yaw;
      c.pitch = 0;
      b.warpCool = WARP_COOL;
      break;
    }
  }
  b.hoops.forEach((h, index) => {
    if (!passesThrough(before, c.pos, h.pos, h.yaw, h.r ?? HOOP_RADIUS)) return;
    h.lit = 0;
    b.hoopsPassed++;
    b.burst = HOOP_BURST;
    c.hp = Math.min(c.maxHp, c.hp + HOOP_MEND);
    b.events.push(
      h.gate
        ? { type: 'hoop', pos: [...h.pos], index, gate: h.gate }
        : { type: 'hoop', pos: [...h.pos], index },
    );
  });
}

function blowMine(b: Battle, m: Mine, hurtsYou: boolean) {
  m.alive = false;
  m.respawn = MINE_RESPAWN;
  b.events.push({ type: 'mine', pos: [...m.pos], you: hurtsYou });
  const you = playerOf(b);
  if (hurtsYou && you.alive) hurt(b, you, MINE_DMG, false);
}

/** Mines drift toward you once you come near, and go off when they reach you. */
function stepMines(b: Battle, dt: number) {
  const you = playerOf(b);
  for (const m of b.mines) {
    if (!m.alive) {
      m.respawn -= dt;
      if (m.respawn <= 0) {
        m.alive = true;
        m.pos = [...m.home];
      }
      continue;
    }
    if (!you.alive || b.phase !== 'fight') continue;
    const d = dist(m.pos, you.pos);
    if (d < MINE_FUSE) blowMine(b, m, true);
    else if (d < MINE_SENSE) m.pos = add(m.pos, scale(norm(sub(you.pos, m.pos)), MINE_DRIFT * dt));
  }
}
