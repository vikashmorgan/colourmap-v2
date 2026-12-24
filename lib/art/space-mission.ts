/**
 * Space mode mission and team radio (docs/specs/drive-space.md, "Mission" and "Team radio").
 *
 * Asked 2026-12-19: "there's like a mission, like you have to destroy the enemies, like turrets,
 * their satellites, the defense system … if you destroy the satellites around … they don't have
 * like the protection shield around the mothership … Then you have the turrets … And then you can
 * like try to destroy the core", "sometimes it says like, they're attacking our mothership, and
 * you have to go attack the guys who are like attacking … your mothership", and "a cool message
 * box where you get people speaking … Commander … one base guy that's at the station … use the
 * robots for that … with kind of like a color code".
 *
 * Then, after a play-test: "make ability to attack the turrets and the towers of the control towers
 * of the different big ships of the enemy. So you destroy them little by little … There's no need for
 * an energy field … make the main destroyers too powerful for us. And the comment from the captain
 * saying this is too powerful, you have to move back when you get too close."
 *
 * So there is no shield. Every big pirate ship carries guns (turrets) and a control tower that you
 * shoot off piece by piece. An escort cruiser falls once its guns and tower are gone (or its hull
 * gives out). The main destroyer is too strong to take head on: its guns hit hard and far, and its
 * armour holds until its escorts are gone and its own guns and towers are shot off; then its core
 * glows at the stern. Now and then a pack of gunships raids your carrier and the radio calls you
 * back. Pure rules: no three.js.
 */

import {
  add,
  type Battle,
  type BattleEvent,
  blastAround,
  type CrewId,
  dist,
  forwardOf,
  leadPoint,
  norm,
  type PartId,
  playerOf,
  RAIDER_HALF,
  scale,
  segmentHits,
  sub,
  type Vec3,
  velocityOf,
} from './space';
import {
  TRENCH_GUN_COOL,
  TRENCH_GUN_DMG,
  TRENCH_GUN_RANGE,
  TRENCH_GUNS,
  trenchGuns,
  ventOf,
} from './space-trench';

/** The three voices on the radio: Garage robots, each with its own colour. */
export const CREW: Record<CrewId, { name: string; robot: string; colour: string; role: string }> = {
  commander: {
    name: 'Commander Warden',
    robot: 'warden',
    colour: '#d8a050',
    role: 'leads the attack',
  },
  wingman: { name: 'Lumen', robot: 'lumen', colour: '#a8c8d0', role: 'flies on your wing' },
  base: {
    name: 'Orbit',
    robot: 'orbit',
    colour: '#d06a48',
    role: 'runs the battle from the station',
  },
  // The pirates' captain cuts in on your radio (asked 2026-12-21: "the enemy commander can speak on
  // the radio … trash talk you. But not too cheesy … badass").
  captain: {
    name: 'Captain Hask',
    robot: 'hask',
    colour: '#c0493c',
    role: 'commands the pirate fleet',
  },
};

export type Stage = 'escorts' | 'turrets' | 'core' | 'done';

export interface MissionTarget {
  kind: 'cruiser' | 'turret' | 'tower';
  /** The big ship it sits on: an escort's index, or -1 for the main destroyer (cruisers: own). */
  on: number;
  pos: Vec3;
  /** A cruiser's heading (its hull runs along it); turrets leave it 0. */
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  /** Seconds until a turret can fire again. */
  cool: number;
}

export interface Raid {
  /** The gunships on the raid (craft ids); empty when there is none. */
  crafts: number[];
  /** Seconds the raid has left, and seconds until the next one. */
  left: number;
  next: number;
}

export interface Mission {
  stage: Stage;
  /** The three escort cruisers. */
  cruisers: MissionTarget[];
  /** Every gun and control tower on the big ships (the escorts' and the destroyer's). */
  turrets: MissionTarget[];
  raid: Raid;
  /** Seconds before each kind of warning may be said again. */
  quiet: Record<'close' | 'hurt', number>;
  /** Whether the opening line has been said. */
  briefed: boolean;
  /** The trench's wall guns: seconds until each fires again (lib/art/space-trench.ts). */
  trenchCool: number[];
  /** Whether the commander has called the trench yet. */
  trenchSaid: boolean;
}

/* ── Numbers ───────────────────────────────────────────────── */

/** An escort cruiser: its hull's half length and radius, its hull points, its guns. */
export const CRUISER_HALF = 75;
export const CRUISER_RADIUS = 16;
export const CRUISER_HP = 600;
export const CRUISER_RANGE = 600;
export const CRUISER_COOL = 1.1;
export const TURRET_HP = 140;
export const TURRET_RADIUS = 8;
export const TURRET_RANGE = 550;
export const TURRET_COOL = 1.4;
export const TURRET_DMG = 6;
export const TURRET_BOLT = 300;
/** A control tower: bigger, tougher, slower heavy fire. */
export const TOWER_HP = 260;
export const TOWER_RADIUS = 11;
/** The destroyer's towers are bigger (the model is drawn at this scale). */
export const DREAD_TOWER = 1.8;
/** A tower's bridge stands this high over its foot (at scale 1). */
export const BRIDGE_UP = 12;
export const TOWER_COOL = 2.4;
export const TOWER_DMG = 10;
/** The main destroyer's own guns: too strong to face early. */
export const DREAD_DMG = 14;
export const DREAD_RANGE = 760;
export const DREAD_COOL = 0.8;
/** Too close to the destroyer while it is too strong: the Commander says pull back. */
export const CLOSE_WARN = RAIDER_HALF + 260;
export const QUIET = 14;
/** Raids: the first after this many seconds, then every RAID_EVERY; each lasts RAID_TIME. */
export const RAID_FIRST = 45;
export const RAID_EVERY = 75;
export const RAID_TIME = 40;
export const RAID_SIZE = 4;
/** Your hull under this share: the base tells you where to mend. */
export const HURT_WARN = 0.3;
export const BRIEF_AT = 1.5;

/** The escorts hold station further out round the giant destroyer (its first size was 420). */
const ESCORT_K = RAIDER_HALF / 420;

/** The pirate mothership's core: its vents, at the stern end of the trench. */
export function coreOf(b: Battle): Vec3 {
  // The vents at the end of the trench down its spine (round 10).
  return ventOf(b.motherships[1]);
}

/** Distance from a point to a cruiser's hull line, less its radius (negative inside). */
export function cruiserDistance(c: MissionTarget, p: Vec3): number {
  const f = forwardOf(c.yaw, 0);
  const d = sub(p, c.pos);
  const along = Math.max(-CRUISER_HALF, Math.min(CRUISER_HALF, d[0] * f[0] + d[2] * f[2]));
  return dist(p, add(c.pos, scale(f, along))) - CRUISER_RADIUS;
}

/** Starts the mission on a battle: three escort cruisers round the pirates, four turrets on top. */
export function newMission(b: Battle): Mission {
  const m = b.motherships[1];
  const f = forwardOf(m.yaw, 0);
  const across: Vec3 = norm([f[2], 0, -f[0]]);
  const target = (
    kind: MissionTarget['kind'],
    on: number,
    pos: Vec3,
    hp: number,
    yaw = 0,
  ): MissionTarget => ({
    kind,
    on,
    pos,
    yaw,
    hp,
    maxHp: hp,
    alive: true,
    cool: 0,
  });
  // The escorts hold station off the main ship's prow and flanks, all facing your carrier.
  const cruisers = (
    [
      [-560, 80, 260],
      [560, -40, 180],
      [0, 300, 480],
    ] as const
  )
    .map(([x, y, z], i) => [x * ESCORT_K, y * ESCORT_K, z * ESCORT_K] as const)
    .map(([x, y, z], i) =>
      target(
        'cruiser',
        i,
        add(add(m.pos, scale(across, x)), add([0, y, 0], scale(f, z))),
        CRUISER_HP,
        m.yaw,
      ),
    );
  const turrets: MissionTarget[] = [];
  // Each escort: two guns on its back and a control tower aft of them.
  for (const c of cruisers) {
    for (const along of [0.5, -0.05]) {
      turrets.push(
        target(
          'turret',
          c.on,
          add(c.pos, add(scale(f, along * CRUISER_HALF), [0, CRUISER_RADIUS, 0])),
          TURRET_HP,
        ),
      );
    }
    turrets.push(
      target(
        'tower',
        c.on,
        add(c.pos, add(scale(f, -0.45 * CRUISER_HALF), [0, CRUISER_RADIUS + BRIDGE_UP, 0])),
        TOWER_HP,
      ),
    );
  }
  // The destroyer: four guns, above and below, and two control towers on its spine. The ones over
  // the trench sit on its lips, clear of the channel (shares of the half length: along, up, across).
  for (const [along, up, side] of [
    [0.55, 1, 0],
    [-0.1, 1, 0.09],
    [0.3, -1, 0],
    [-0.45, -1, 0],
  ] as const) {
    turrets.push(
      target(
        'turret',
        -1,
        add(
          add(m.pos, scale(f, along * m.half)),
          add(scale(across, side * m.half), [0, up * m.radius * 0.62, 0]),
        ),
        TURRET_HP,
      ),
    );
  }
  for (const [along, side] of [
    [0.2, 0],
    [-0.3, -0.1],
  ] as const) {
    turrets.push(
      target(
        'tower',
        -1,
        add(
          add(m.pos, scale(f, along * m.half)),
          add(scale(across, side * m.half), [0, m.radius * 0.62 + BRIDGE_UP * DREAD_TOWER, 0]),
        ),
        TOWER_HP,
      ),
    );
  }
  // No shield: the destroyer's armour holds until its escorts, guns and towers are gone.
  b.raiderGuard = 'armour';
  return {
    stage: 'escorts',
    cruisers,
    turrets,
    raid: { crafts: [], left: 0, next: RAID_FIRST },
    quiet: { close: 0, hurt: 0 },
    briefed: false,
    trenchCool: Array.from({ length: TRENCH_GUNS }, (_, i) => 0.6 + i * 0.25),
    trenchSaid: false,
  };
}

const say = (b: Battle, who: CrewId, text: string) =>
  b.events.push({ type: 'radio', who, text } satisfies BattleEvent);

/** The current objectives still standing (what the goal marker points at). */
export function objectives(b: Battle, mission: Mission): { pos: Vec3; name: string }[] {
  if (mission.stage === 'escorts')
    return mission.turrets
      .filter((t) => t.alive && t.on >= 0)
      .map((t) => ({ pos: t.pos, name: t.kind === 'tower' ? 'Escort tower' : 'Escort gun' }));
  if (mission.stage === 'turrets')
    return mission.turrets
      .filter((t) => t.alive && t.on < 0)
      .map((t) => ({ pos: t.pos, name: t.kind === 'tower' ? 'Control tower' : 'Destroyer gun' }));
  if (mission.stage === 'core') return [{ pos: coreOf(b), name: 'Core' }];
  return [];
}

/** How near a bolt must pass to hit a gun or a tower's bridge (the targets sit at the bridge). */
export function partRadius(t: MissionTarget): number {
  if (t.kind !== 'tower') return TURRET_RADIUS;
  return t.on < 0 ? TOWER_RADIUS * DREAD_TOWER : TOWER_RADIUS;
}

/** Your bolts against the escort cruisers and every gun and tower, any time. */
function hitTargets(b: Battle, mission: Mission, dt: number) {
  const keep = [];
  for (const bolt of b.bolts) {
    if (bolt.side !== 'ember') {
      keep.push(bolt);
      continue;
    }
    const from = sub(bolt.pos, scale(bolt.vel, dt));
    const hit =
      mission.turrets.find((t) => t.alive && segmentHits(from, bolt.pos, t.pos, partRadius(t))) ??
      mission.cruisers.find((t) => t.alive && cruiserDistance(t, bolt.pos) < 0);
    if (!hit) {
      keep.push(bolt);
      continue;
    }
    hit.hp -= bolt.dmg;
    b.events.push({ type: 'hit', pos: [...bolt.pos], side: 'ember', look: bolt.look });
    if (bolt.blast) blastAround(b, bolt);
    if (hit.hp <= 0) knockOut(b, mission, hit);
  }
  b.bolts = keep;
}

function knockOut(b: Battle, mission: Mission, t: MissionTarget) {
  t.alive = false;
  b.events.push({ type: 'target', pos: [...t.pos], what: t.kind });
  b.events.push({
    type: 'boom',
    pos: [...t.pos],
    big: t.kind === 'cruiser',
    kind: t.kind === 'cruiser' ? 'mothership' : 'gunship',
  });
  fallen(b, mission, t);
}

const NAMES: Record<MissionTarget['kind'], string> = {
  cruiser: 'Cruiser',
  turret: 'Gun',
  tower: 'Control tower',
};

/** What the radio says, and what changes, when a gun, a tower or a whole ship falls. */
function fallen(b: Battle, mission: Mission, t: MissionTarget) {
  const cruiser = mission.cruisers[t.on];
  if (t.kind === 'cruiser') {
    // A falling escort takes its guns and tower with it.
    for (const p of mission.turrets) if (p.on === t.on) p.alive = false;
    const left = mission.cruisers.filter((c) => c.alive).length;
    if (left > 0)
      say(b, 'wingman', left === 1 ? 'Cruiser down! One escort left.' : 'Cruiser down! Two to go.');
  } else if (cruiser) {
    const parts = mission.turrets.filter((p) => p.on === t.on && p.alive).length;
    if (parts === 0 && cruiser.alive) {
      knockOut(b, mission, cruiser);
      return;
    }
    say(b, 'wingman', `${NAMES[t.kind]} down on that cruiser. ${parts} to go on it.`);
  } else {
    const left = mission.turrets.filter((p) => p.on < 0 && p.alive).length;
    if (left > 0) say(b, 'wingman', `${NAMES[t.kind]} down on the destroyer. ${left} left.`);
  }
  advance(b, mission);
}

/** Moves the mission on once each step's pieces are gone. */
function advance(b: Battle, mission: Mission) {
  const escorts = mission.cruisers.some((c) => c.alive);
  const own = mission.turrets.some((p) => p.on < 0 && p.alive);
  if (mission.stage === 'escorts' && !escorts) {
    if (own) {
      mission.stage = 'turrets';
      say(
        b,
        'commander',
        'Escorts are gone! Now strip the destroyer: shoot off its guns and towers.',
      );
    } else openCore(b, mission);
  } else if (mission.stage === 'turrets' && !own) openCore(b, mission);
}

function openCore(b: Battle, mission: Mission) {
  mission.stage = 'core';
  b.raiderGuard = null;
  say(
    b,
    'commander',
    'Its guns and towers are gone. The armour is down: drop into the trench on its spine and hit the vents at its stern!',
  );
}

/** The turrets and the cruisers' guns fire on you when you come within range. */
function turretsFire(b: Battle, mission: Mission, dt: number) {
  const you = playerOf(b);
  if (!you.alive || b.motherships[1].hp <= 0) return;
  for (const t of [...mission.turrets, ...mission.cruisers]) {
    if (!t.alive) continue;
    t.cool -= dt;
    const dread = t.on < 0;
    // Down in the trench the destroyer's own guns can't see you.
    if (dread && b.trench) continue;
    const range = t.kind === 'cruiser' ? CRUISER_RANGE : dread ? DREAD_RANGE : TURRET_RANGE;
    if (t.cool > 0 || dist(t.pos, you.pos) > range) continue;
    const dir = norm(sub(you.pos, t.pos));
    b.bolts.push({
      pos: add(t.pos, scale(dir, 6)),
      vel: scale(dir, TURRET_BOLT),
      side: 'raider',
      life: range / TURRET_BOLT + 0.3,
      dmg: t.kind === 'tower' ? TOWER_DMG : dread ? DREAD_DMG : TURRET_DMG,
      heavy: dread || t.kind === 'tower',
      mine: false,
    });
    t.cool =
      t.kind === 'cruiser'
        ? CRUISER_COOL
        : t.kind === 'tower'
          ? TOWER_COOL
          : dread
            ? DREAD_COOL
            : TURRET_COOL;
  }
}

/**
 * The trench run: the commander calls it the first time you drop in, and the wall guns snap at you
 * as you pass under them.
 */
function trenchRun(b: Battle, mission: Mission, dt: number) {
  const m = b.motherships[1];
  if (m.hp <= 0) return;
  const you = playerOf(b);
  if (b.trench && !mission.trenchSaid) {
    mission.trenchSaid = true;
    say(
      b,
      'commander',
      mission.stage === 'core'
        ? 'You are in the trench! Their big guns cannot see you down there. Ride it to the vents and fire.'
        : 'In the trench! Their big guns are blind down there. The vents at the end open once its guns and towers are down.',
    );
  }
  trenchGuns(m).forEach((at, i) => {
    mission.trenchCool[i] -= dt;
    if (!you.alive || mission.trenchCool[i] > 0) return;
    if (dist(at, you.pos) > TRENCH_GUN_RANGE) return;
    const aim = leadPoint(at, you.pos, velocityOf(you), TURRET_BOLT);
    const dir = norm(sub(aim, at));
    b.bolts.push({
      pos: add(at, scale(dir, 4)),
      vel: scale(dir, TURRET_BOLT),
      side: 'raider',
      life: TRENCH_GUN_RANGE / TURRET_BOLT + 0.2,
      dmg: TRENCH_GUN_DMG,
      heavy: false,
      mine: false,
    });
    mission.trenchCool[i] = TRENCH_GUN_COOL;
  });
}

/** Raids on your carrier: a pack of gunships leaves the fight to hit it, and the base calls you. */
function raids(b: Battle, mission: Mission, dt: number) {
  const r = mission.raid;
  const raiders = () => r.crafts.map((id) => b.crafts[id]).filter((c) => c?.alive && c.raid);
  if (r.crafts.length) {
    r.left -= dt;
    const alive = raiders();
    if (alive.length === 0) {
      say(b, 'base', 'Carrier is clear. Good work. Back to the attack.');
      r.crafts = [];
      r.next = RAID_EVERY;
    } else if (r.left <= 0) {
      for (const c of alive) c.raid = false;
      r.crafts = [];
      r.next = RAID_EVERY;
    }
    return;
  }
  r.next -= dt;
  if (r.next > 0 || b.motherships[0].hp <= 0) return;
  const pack = b.crafts
    .filter((c) => c.alive && c.side === 'raider' && c.kind === 'gunship' && !c.raid)
    .slice(0, RAID_SIZE);
  if (pack.length === 0) {
    r.next = 10;
    return;
  }
  for (const c of pack) {
    c.raid = true;
    c.target = null;
  }
  r.crafts = pack.map((c) => c.id);
  r.left = RAID_TIME;
  say(b, 'base', `${pack.length} gunships are hitting our carrier! Get back and cover it!`);
}

/** What the Commander says when one of your parts breaks, and the carrier when all are mended. */
export const PART_LINES: Record<PartId, string> = {
  engine: 'Your engine is hit, pilot! You are losing speed. Get back to the carrier.',
  wings: 'Wing damaged: you cannot roll. Fly home to the carrier for repairs.',
  guns: 'Your guns are hit, they fire slow. Head to the carrier to fix them.',
};

function partsRadio(b: Battle) {
  for (const e of [...b.events]) {
    if (e.type === 'part') say(b, 'commander', PART_LINES[e.part]);
    if (e.type === 'fixed')
      say(b, 'base', 'Crew has patched you up. All systems back. Go get them.');
  }
}

/** One step of the mission, after the battle's own step. */
export function stepMission(b: Battle, mission: Mission, dt: number) {
  if (b.phase !== 'fight') {
    if (b.phase === 'won' && mission.stage !== 'done') {
      mission.stage = 'done';
      say(b, 'base', 'Their carrier is gone. Bring it home, pilot.');
    }
    return;
  }
  if (!mission.briefed && b.time >= BRIEF_AT) {
    mission.briefed = true;
    say(
      b,
      'commander',
      'Pirate destroyer ahead: too strong to take head on. Shoot the guns and towers off its three escorts first.',
    );
  }
  partsRadio(b);
  hitTargets(b, mission, dt);
  turretsFire(b, mission, dt);
  trenchRun(b, mission, dt);
  raids(b, mission, dt);
  mission.quiet.close = Math.max(0, mission.quiet.close - dt);
  mission.quiet.hurt = Math.max(0, mission.quiet.hurt - dt);
  const you = playerOf(b);
  if (
    you.alive &&
    mission.stage !== 'core' &&
    mission.quiet.close === 0 &&
    b.motherships[1].hp > 0 &&
    dist(you.pos, b.motherships[1].pos) < CLOSE_WARN
  ) {
    const left = mission.cruisers.filter((g) => g.alive).length;
    say(
      b,
      'commander',
      left > 0
        ? `That destroyer is too powerful for us, pilot! Pull back. Take down ${left === 1 ? 'the last escort' : `its ${left} escorts`} first.`
        : 'Too powerful up close! Pull back and pick off its guns and towers one by one.',
    );
    mission.quiet.close = QUIET;
  }
  if (you.alive && you.hp / you.maxHp < HURT_WARN && mission.quiet.hurt === 0) {
    say(b, 'base', 'You are badly hit. Come to the station, I will patch you up.');
    mission.quiet.hurt = QUIET * 2;
  }
}
