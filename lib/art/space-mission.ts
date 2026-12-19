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
 * The pirates' main mothership (very big) sits behind a shield held up by three escort cruisers. Once they fall its
 * armour holds until its four turrets fall; then its hull is open and its core glows at the stern. Now and then a pack
 * of gunships raids your carrier and the radio calls you back. Pure rules: no three.js.
 */

import {
  add,
  type Battle,
  type BattleEvent,
  type CrewId,
  dist,
  forwardOf,
  norm,
  type PartId,
  playerOf,
  RAIDER_HALF,
  scale,
  segmentHits,
  sub,
  type Vec3,
} from './space';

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
};

export type Stage = 'shields' | 'turrets' | 'core' | 'done';

export interface MissionTarget {
  kind: 'cruiser' | 'turret';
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
  /** The three escort cruisers that carry the shield projectors. */
  cruisers: MissionTarget[];
  turrets: MissionTarget[];
  raid: Raid;
  /** Seconds before each kind of warning may be said again. */
  quiet: Record<'close' | 'hurt', number>;
  /** Whether the opening line has been said. */
  briefed: boolean;
}

/* ── Numbers ───────────────────────────────────────────────── */

export const SHIELD_RADIUS = RAIDER_HALF + 80;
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
/** Too close to the shielded mothership: the Commander reminds you. */
export const CLOSE_WARN = SHIELD_RADIUS + 70;
export const QUIET = 14;
/** Raids: the first after this many seconds, then every RAID_EVERY; each lasts RAID_TIME. */
export const RAID_FIRST = 45;
export const RAID_EVERY = 75;
export const RAID_TIME = 40;
export const RAID_SIZE = 4;
/** Your hull under this share: the base tells you where to mend. */
export const HURT_WARN = 0.3;
export const BRIEF_AT = 1.5;

/** The pirate mothership's stern, where its core is. */
export function coreOf(b: Battle): Vec3 {
  const m = b.motherships[1];
  return add(m.pos, scale(forwardOf(m.yaw, 0), -(m.half - 30)));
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
  const target = (kind: MissionTarget['kind'], pos: Vec3, hp: number, yaw = 0): MissionTarget => ({
    kind,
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
  ).map(([x, y, z]) =>
    target(
      'cruiser',
      add(add(m.pos, scale(across, x)), add([0, y, 0], scale(f, z))),
      CRUISER_HP,
      m.yaw,
    ),
  );
  const turrets = (
    [
      [0.55, 1],
      [-0.1, 1],
      [0.3, -1],
      [-0.45, -1],
    ] as const
  ).map(([along, up]) =>
    target(
      'turret',
      add(add(m.pos, scale(f, along * m.half)), [0, up * m.radius * 0.62, 0]),
      TURRET_HP,
    ),
  );
  b.raiderGuard = 'shield';
  b.shieldRadius = SHIELD_RADIUS;
  return {
    stage: 'shields',
    cruisers,
    turrets,
    raid: { crafts: [], left: 0, next: RAID_FIRST },
    quiet: { close: 0, hurt: 0 },
    briefed: false,
  };
}

const say = (b: Battle, who: CrewId, text: string) =>
  b.events.push({ type: 'radio', who, text } satisfies BattleEvent);

/** The current objectives still standing (what the goal marker points at). */
export function objectives(b: Battle, mission: Mission): { pos: Vec3; name: string }[] {
  if (mission.stage === 'shields')
    return mission.cruisers
      .filter((g) => g.alive)
      .map((g) => ({ pos: g.pos, name: 'Escort cruiser' }));
  if (mission.stage === 'turrets')
    return mission.turrets.filter((t) => t.alive).map((t) => ({ pos: t.pos, name: 'Turret' }));
  if (mission.stage === 'core') return [{ pos: coreOf(b), name: 'Core' }];
  return [];
}

/** Your bolts against the escort cruisers (any time) and, once the shield is down, the turrets. */
function hitTargets(b: Battle, mission: Mission, dt: number) {
  const keep = [];
  for (const bolt of b.bolts) {
    if (bolt.side !== 'ember') {
      keep.push(bolt);
      continue;
    }
    const from = sub(bolt.pos, scale(bolt.vel, dt));
    const hit =
      mission.cruisers.find((t) => t.alive && cruiserDistance(t, bolt.pos) < 0) ??
      (mission.stage === 'turrets'
        ? mission.turrets.find((t) => t.alive && segmentHits(from, bolt.pos, t.pos, TURRET_RADIUS))
        : undefined);
    if (!hit) {
      keep.push(bolt);
      continue;
    }
    hit.hp -= bolt.dmg;
    b.events.push({ type: 'hit', pos: [...bolt.pos], side: 'ember' });
    if (hit.hp <= 0) {
      hit.alive = false;
      b.events.push({ type: 'target', pos: [...hit.pos], what: hit.kind });
      b.events.push({
        type: 'boom',
        pos: [...hit.pos],
        big: hit.kind === 'cruiser',
        kind: hit.kind === 'cruiser' ? 'mothership' : 'gunship',
      });
      fallen(b, mission, hit.kind);
    }
  }
  b.bolts = keep;
}

/** What the radio says, and what changes, when a shield station or a turret falls. */
function fallen(b: Battle, mission: Mission, kind: MissionTarget['kind']) {
  const pool = kind === 'cruiser' ? mission.cruisers : mission.turrets;
  const left = pool.filter((t) => t.alive).length;
  if (kind === 'cruiser') {
    if (mission.stage !== 'shields') return;
    if (left > 0)
      say(
        b,
        'wingman',
        left === 1 ? 'One cruiser left holding that shield!' : 'Cruiser down! Two to go.',
      );
    else {
      mission.stage = 'turrets';
      b.raiderGuard = 'armour';
      say(b, 'commander', 'Shield is down! Take out its four turrets.');
    }
  } else if (left > 0) say(b, 'wingman', `Turret down. ${left} left.`);
  else {
    mission.stage = 'core';
    b.raiderGuard = null;
    say(b, 'commander', 'Turrets are gone. Hit the core at its stern!');
  }
}

/** The turrets and the cruisers' guns fire on you when you come within range. */
function turretsFire(b: Battle, mission: Mission, dt: number) {
  const you = playerOf(b);
  if (!you.alive || b.motherships[1].hp <= 0) return;
  for (const t of [...mission.turrets, ...mission.cruisers]) {
    if (!t.alive) continue;
    t.cool -= dt;
    const range = t.kind === 'cruiser' ? CRUISER_RANGE : TURRET_RANGE;
    if (t.cool > 0 || dist(t.pos, you.pos) > range) continue;
    const dir = norm(sub(you.pos, t.pos));
    b.bolts.push({
      pos: add(t.pos, scale(dir, 6)),
      vel: scale(dir, TURRET_BOLT),
      side: 'raider',
      life: range / TURRET_BOLT + 0.3,
      dmg: TURRET_DMG,
      heavy: false,
      mine: false,
    });
    t.cool = t.kind === 'cruiser' ? CRUISER_COOL : TURRET_COOL;
  }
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
      'Pirate carrier ahead, shield is up. Its three escort cruisers hold it: take them down.',
    );
  }
  partsRadio(b);
  hitTargets(b, mission, dt);
  turretsFire(b, mission, dt);
  raids(b, mission, dt);
  mission.quiet.close = Math.max(0, mission.quiet.close - dt);
  mission.quiet.hurt = Math.max(0, mission.quiet.hurt - dt);
  const you = playerOf(b);
  if (
    you.alive &&
    mission.stage === 'shields' &&
    mission.quiet.close === 0 &&
    dist(you.pos, b.motherships[1].pos) < CLOSE_WARN
  ) {
    const left = mission.cruisers.filter((g) => g.alive).length;
    say(
      b,
      'commander',
      `Their shield is up, pilot. Take out the ${left === 1 ? 'last escort cruiser' : `${left} escort cruisers`} first.`,
    );
    mission.quiet.close = QUIET;
  }
  if (you.alive && you.hp / you.maxHp < HURT_WARN && mission.quiet.hurt === 0) {
    say(b, 'base', 'You are badly hit. Come to the station, I will patch you up.');
    mission.quiet.hurt = QUIET * 2;
  }
}
