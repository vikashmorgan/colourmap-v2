import { describe, expect, it } from 'vitest';
import { GUNS, PUNCHES } from './combat';
import {
  againFrom,
  alive,
  behindShot,
  bodyAt,
  broken,
  CHEST,
  COVER_STAGES,
  type CoverEvent,
  type CoverFight,
  type CoverPad,
  canFreeze,
  chanceOf,
  chestAt,
  crouch,
  eyeOf,
  freeze,
  gone,
  harm,
  headless,
  injured,
  inReach,
  LONG_SECOND,
  lastsOf,
  letGo,
  lookAt,
  maySlide,
  missOf,
  newCoverFight,
  PARTS,
  partAt,
  pick,
  punch,
  type Robot,
  STAYS,
  shotsReady,
  spotOf,
  stepCover,
  TRAITS,
  targets,
  turnHead,
  unpick,
  WAKES,
  YOU,
} from './cover-fight';
import {
  alongAt,
  floorAt,
  GROUND,
  hideAt,
  keepOnWay,
  onPath,
  WAY_LONG,
  wayAt,
} from './cover-ground';
import { onTop, VIEW } from './tower-fight';

const DT = 1 / 30;
const STILL: CoverPad = { x: 0, y: 0, fire: false };
const AHEAD: CoverPad = { x: 0, y: 1, fire: false };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const seeded = (n = 7) => {
  let s = n;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
/** Quick taps on Fire, one after the other. */
const tapping = () => {
  let n = 0;
  return (): CoverPad => ({ x: 0, y: 0, fire: n++ % 6 < 3 });
};
/** Runs it, and gives back everything that happened. */
function run(
  d: CoverFight,
  time: number,
  pad: CoverPad | ((d: CoverFight) => CoverPad) = STILL,
  until?: (d: CoverFight) => boolean,
): CoverEvent[] {
  const all: CoverEvent[] = [];
  for (let t = 0; t < time; t += DT) {
    stepCover(d, DT, typeof pad === 'function' ? pad(d) : pad);
    all.push(...d.events);
    if (until?.(d)) break;
  }
  return all;
}
/** Goes up the path until the gang wakes. */
function up(d: CoverFight, time: number, until: (d: CoverFight) => boolean) {
  return run(
    d,
    time,
    (o) => {
      o.you.aim.yaw = wayAt(alongAt(o.you.pos) + 2);
      return AHEAD;
    },
    until,
  );
}
/** Behind the first stone of a stretch, because you pressed for it, with the gang awake. */
function hidden(stage = 0, rand = seeded()): CoverFight {
  const d = newCoverFight(stage, rand);
  up(d, 12, (o) => o.on);
  const stone = GROUND.spots
    .filter((x) => x.yours && x.kind === 'low')
    .reduce((a, b) =>
      Math.hypot(a.at[0] - d.you.pos[0], a.at[1] - d.you.pos[1]) <
      Math.hypot(b.at[0] - d.you.pos[0], b.at[1] - d.you.pos[1])
        ? a
        : b,
    );
  d.you.pos = hideAt(stone, -1);
  d.you.aim.yaw = stone.yaw;
  d.you.low = false;
  crouch(d);
  run(d, 0.3);
  return d;
}
/** Puts a robot in the open before you, and you behind your rock looking at it. */
function shown(d: CoverFight, i = 0): Robot {
  const r = d.robots[i];
  for (const o of d.robots) if (o !== r) o.act = 'down';
  r.act = 'aim';
  r.out = 1;
  r.t = -99;
  for (let n = 0; n < 40; n++) {
    r.out = 1;
    r.t = -99;
    aim(d, r);
    stepCover(d, DT, STILL);
  }
  d.you.out = 1;
  aim(d, r);
  return r;
}
function aim(d: CoverFight, r: Robot) {
  for (let i = 0; i < 3; i++) {
    const [e, p] = [eyeOf(d), partAt(r, 'heart').at];
    const pitch = Math.atan2(p[1] - e[1], Math.hypot(p[0] - e[0], p[2] - e[2]));
    turnHead(
      d,
      wrap(Math.atan2(p[0] - e[0], p[2] - e[2]) - d.you.aim.yaw),
      pitch - d.you.aim.pitch,
    );
  }
}

describe('hiding and shooting', () => {
  it('hides behind the stone beside you when you press for it', () => {
    const d = hidden();
    expect(d.you.spot).not.toBeNull();
    expect(d.you.low).toBe(true);
    expect(d.on).toBe(true);
    expect(d.you.out).toBe(0);
    crouch(d);
    expect(d.you.low).toBe(false);
    expect(d.you.spot).toBeNull();
  });

  it('comes out only while Fire is held, and goes back', () => {
    const d = hidden();
    run(d, 0.4, { x: 0, y: 0, fire: true });
    expect(d.you.out).toBe(1);
    run(d, 1.2);
    expect(d.you.out).toBe(0);
  });

  it('fills his gun by himself after seven shots', () => {
    const d = hidden();
    for (const r of d.robots) r.act = 'wait';
    const seen = run(d, 6, tapping(), (o) => o.you.fill > 0);
    expect(seen.filter((e) => e.type === 'shot')).toHaveLength(GUNS.pistol.holds);
    expect(seen.some((e) => e.type === 'fill')).toBe(true);
    run(d, GUNS.pistol.fill + 0.1);
    expect(d.you.shots).toBe(GUNS.pistol.holds);
  });

  it('gathers a big ray while Fire is held, and sends it through all in its line', () => {
    const d = newCoverFight(0, seeded());
    const [a, b] = d.robots;
    d.robots = [a, b];
    const s = alongAt(d.you.pos);
    d.you.pos = onPath(s);
    d.you.aim = { yaw: wayAt(s), pitch: 0 };
    const [x, z] = [Math.sin(d.you.aim.yaw), Math.cos(d.you.aim.yaw)];
    // One behind the other, straight under the cross.
    const line = () => {
      const [ex, , ez] = eyeOf(d);
      [a, b].forEach((r, i) => {
        Object.assign(r, { act: 'wait', t: 0, spot: null, up: 0, life: 500, hold: 99 });
        r.pos = [ex + x * (6 + i), ez + z * (6 + i)];
      });
    };
    const shots = d.you.shots;
    d.robots = [];
    const held = run(d, 1, { x: 0, y: 0, fire: true });
    expect(held.filter((e) => e.type === 'shot')).toHaveLength(1);
    d.robots = [a, b];
    line();
    d.you.aim.pitch = Math.atan2(partAt(b, 'heart').at[1] - eyeOf(d)[1], 7);
    const [la, lb] = [a.life, b.life];
    const seen = run(d, 0.3);
    expect(seen.filter((e) => e.type === 'shot' && e.big)).toHaveLength(1);
    expect(la - a.life).toBeGreaterThan(GUNS.pistol.damage * 2);
    expect(lb - b.life).toBeGreaterThan(GUNS.pistol.damage * 2);
    // It takes nothing out of the drum.
    expect(d.you.shots).toBe(shots - 1);
  });

  it('comes out and shoots for the shortest tap', () => {
    const d = hidden();
    run(d, DT, { x: 0, y: 0, fire: true });
    const seen = run(d, 0.6);
    expect(seen.filter((e) => e.type === 'shot')).toHaveLength(1);
  });

  it('slides when you press Crouch on the run, still shooting, and runs on', () => {
    const d = newCoverFight(0, seeded());
    d.robots = [];
    const free = () => {
      d.you.aim.yaw = wayAt(alongAt(d.you.pos) + 2);
      return AHEAD;
    };
    expect(maySlide(d)).toBe(false);
    run(d, 6, free, maySlide);
    expect(maySlide(d)).toBe(true);
    crouch(d);
    const from = alongAt(d.you.pos);
    const seen = run(d, 0.4, () => ({ ...free(), fire: true }));
    expect(d.you.legs.roll).toBeTruthy();
    expect(seen.some((e) => e.type === 'shot')).toBe(true);
    run(d, 0.6, free);
    expect(alongAt(d.you.pos) - from).toBeGreaterThan(5);
    expect(d.you.low).toBe(false);
  });

  it('shoots at once when he was only topping up his gun', () => {
    const d = hidden();
    for (const r of d.robots) r.act = 'wait';
    d.you.shots = 4;
    d.you.fill = GUNS.pistol.fill;
    const seen = run(d, 0.5, { x: 0, y: 0, fire: true });
    expect(seen.filter((e) => e.type === 'shot')).toHaveLength(1);
    expect(d.you.shots).toBe(3);
  });

  it('sees a shot of the long second from one line: over your shoulder, after it, to him', () => {
    const [eye, him]: [number, number, number][] = [
      [0, 2, 0],
      [3, 1, 20],
    ];
    const far = Math.hypot(3, 1, 20);
    let last = 0;
    expect(behindShot(eye, him, -1)).toEqual(eye);
    for (let u = 0; u <= 1.5; u += 0.1) {
      const p = behindShot(eye, him, u);
      const gone = Math.hypot(p[0], p[1] - 2, p[2]);
      // Never off the line, never back, never past the bullet.
      expect(p[0] / 3).toBeCloseTo(p[2] / 20, 5);
      expect(gone).toBeGreaterThanOrEqual(last);
      expect(gone).toBeLessThanOrEqual(far * Math.max(0, Math.min(1, u)) + 1e-6);
      last = gone;
    }
    expect(last).toBeCloseTo(far - STAYS, 5);
    // Close by it stays where it is.
    expect(behindShot(eye, [0, 2, 2], 1)).toEqual(eye);
  });

  it('hits what you aim at', () => {
    const d = hidden();
    const r = shown(d);
    const was = r.life;
    const seen = run(d, 0.6, { x: 0, y: 0, fire: true }, (o) =>
      o.events.some((e) => e.type === 'shot'),
    );
    expect(seen.some((e) => e.type === 'hit')).toBe(true);
    expect(r.life).toBeLessThan(was);
  });

  it('mends you when you are left alone', () => {
    const d = hidden();
    for (const r of d.robots) r.act = 'down';
    d.you.life = 50;
    d.you.since = 0;
    run(d, YOU.rest - 0.5);
    expect(d.you.life).toBe(50);
    run(d, 6);
    expect(d.you.life).toBe(YOU.life);
  });
});

describe('free to move', () => {
  it('never hides or crouches you by itself, and nothing on the way holds you', () => {
    const d = newCoverFight(0, seeded());
    // They look on: this is about your steps.
    let least = 9;
    const seen = up(d, 60, (o) => {
      o.you.life = YOU.life;
      least = Math.min(least, Math.hypot(...o.you.vel) || 9);
      return o.stage === 2;
    });
    expect(d.stage).toBe(2);
    expect(seen.some((e) => e.type === 'cover')).toBe(false);
    expect(d.you.low).toBe(false);
    // Past everybody of the first two stretches, and all of them still on their feet.
    expect(seen.filter((e) => e.type === 'reach').length).toBeGreaterThanOrEqual(2);
    expect(seen.some((e) => e.type === 'clear')).toBe(false);
  });

  it('walks off from behind a stone with one push of the thumb, whichever way', () => {
    for (const pad of [
      { x: 0, y: 1, fire: false },
      { x: 0, y: -1, fire: false },
      { x: 1, y: 0, fire: false },
      { x: -1, y: 0, fire: false },
    ]) {
      const d = hidden();
      for (const r of d.robots) r.act = 'down';
      const from = [...d.you.pos];
      run(d, 3, pad);
      expect(d.you.spot).toBeNull();
      const went = Math.hypot(d.you.pos[0] - from[0], d.you.pos[1] - from[1]);
      expect(went, `${pad.x} ${pad.y}`).toBeGreaterThan(1.5);
    }
  });

  it('goes slower crouched, and stays down until you press again', () => {
    const d = newCoverFight(0, seeded());
    d.robots = [];
    crouch(d);
    run(d, 1.5, AHEAD);
    expect(d.you.low).toBe(true);
    expect(Math.hypot(...d.you.vel)).toBeLessThan(YOU.creep + 0.1);
    crouch(d);
    run(d, 1.5, AHEAD);
    expect(Math.hypot(...d.you.vel)).toBeGreaterThan(YOU.creep + 1);
  });
});

/** You on the open path with one of them before you, so far away. */
function facing(kind: Robot['kind'], gap: number, stage = 0) {
  const d = newCoverFight(stage, seeded());
  const r = d.robots.find((o) => o.kind === kind) as Robot;
  d.robots = [r];
  d.on = true;
  d.you.pos = onPath(22, 0);
  r.pos = onPath(22 + gap, 0);
  d.you.aim.yaw = Math.atan2(r.pos[0] - d.you.pos[0], r.pos[1] - d.you.pos[1]);
  Object.assign(r, { spot: null, up: 0, act: 'hide', t: 0, hold: 99 });
  return { d, r };
}

describe('your fists', () => {
  it('finds whoever is near, and nobody from afar', () => {
    expect(inReach(facing('mask', 2.2).d)?.kind).toBe('mask');
    expect(inReach(facing('mask', 6).d)).toBeNull();
  });

  it('steps in and lands three in a row, and the third sends him off', () => {
    const { d, r } = facing('mask', 2);
    r.life = 500;
    const seen: CoverEvent[] = [];
    for (let i = 0; i < PUNCHES.length; i++) {
      punch(d);
      seen.push(...d.events);
      d.events = [];
      const was = [...r.pos];
      seen.push(...run(d, PUNCHES[i].lasts + 0.05));
      expect(r.act).toBe('reel');
      if (i === 2) expect(Math.hypot(r.pos[0] - was[0], r.pos[1] - was[1])).toBeGreaterThan(0.6);
    }
    expect(seen.filter((e) => e.type === 'hit' && e.fist)).toHaveLength(3);
    expect(500 - r.life).toBe(PUNCHES.reduce((n, p) => n + p.damage, 0));
    // A fist takes nothing off.
    expect(broken(r, 'head')).toBe(false);
  });

  it('may swing at nothing, and a boxer hardly notices a jab', () => {
    const d = newCoverFight(0, seeded());
    punch(d);
    expect(d.you.fists.at).toBeNull();
    const { d: e, r } = facing('boxer', 2.2, 2);
    punch(e);
    run(e, 0.3);
    expect(r.life).toBeLessThan(TRAITS.boxer.life);
    expect(r.act).not.toBe('reel');
  });
});

describe('the iron chest', () => {
  it('hums as you come up, opens when you are near, and puts the ray gun in your hand', () => {
    const d = newCoverFight(1, seeded());
    d.robots = [];
    d.you.pos = onPath(CHEST.s - 12);
    expect(d.you.gun).toBe('pistol');
    const seen = up(d, 20, (o) => o.you.gun === 'laser');
    expect(d.you.gun).toBe('laser');
    expect(d.you.shots).toBe(GUNS.laser.holds);
    const order = seen.map((e) => e.type).filter((t) => ['hums', 'opens', 'armed'].includes(t));
    expect(order).toEqual(['hums', 'opens', 'armed']);
    const at = chestAt();
    expect(Math.hypot(d.you.pos[0] - at[0], d.you.pos[1] - at[1])).toBeGreaterThan(
      CHEST.wide - 0.1,
    );
  });

  it('is empty and the gun yours from the Boxer’s ledge on, and shoots many thin lines', () => {
    const d = newCoverFight(2, seeded());
    expect(d.chest.state).toBe('empty');
    d.robots = [];
    const seen = run(d, 1.2, { x: 0, y: 0, fire: true });
    expect(seen.filter((e) => e.type === 'shot').length).toBeGreaterThan(8);
  });
});

describe('the Robot Mafia', () => {
  it('stands up straight again after a hit', () => {
    const { d, r } = facing('mask', 9);
    harm(d, r, 'heart', 5, [0, 0, 0]);
    expect(r.act).toBe('reel');
    run(d, 0.7);
    expect(alive(r)).toBe(true);
    expect(r.act).not.toBe('reel');
  });

  it('has daring ones, who keep their heads out while they hide', () => {
    const d = hidden();
    const bold = d.robots.find((r) => r.bold) as Robot;
    Object.assign(bold, { act: 'hide', t: 0, hold: 5, hurt: 0 });
    run(d, 1);
    expect(bold.out).toBeGreaterThan(0.4);
  });

  it('shoots at you when you stand in the open, and its bolts hurt', () => {
    const d = newCoverFight(0, seeded());
    const s = hidden();
    d.you.pos = [...s.you.pos];
    const seen = run(d, 25, STILL, (o) => o.you.life < YOU.life);
    expect(seen.some((e) => e.type === 'bolt')).toBe(true);
    expect(seen.some((e) => e.type === 'hurt')).toBe(true);
  });

  it('gives the Mask strings of shots and the Hat a single one', () => {
    expect(TRAITS.mask.gun?.shots[0]).toBeGreaterThan(1);
    expect(TRAITS.hat.gun?.shots).toEqual([1, 1]);
    expect(TRAITS.hat.gun?.damage).toBeGreaterThan(TRAITS.mask.gun?.damage ?? 99);
  });

  it('cannot shoot any more with its gun shot away', () => {
    const d = hidden();
    const r = shown(d);
    harm(d, r, 'arm', 1, [0, 0, 0]);
    harm(d, r, 'arm', 1, [0, 0, 0]);
    expect(broken(r, 'arm')).toBe(true);
    r.t = 0;
    const seen = run(d, 6);
    expect(seen.some((e) => e.type === 'bolt')).toBe(false);
  });

  it('comes at you and strikes: the Floater and the Boxer', () => {
    for (const kind of ['bell', 'boxer'] as const) {
      const d = hidden(2);
      const r = d.robots.find((o) => o.kind === kind) as Robot;
      for (const o of d.robots) if (o !== r) o.act = 'down';
      const s = spotOf(d.you);
      if (!s) throw new Error('not hidden');
      r.pos = hideAt(s, 1);
      r.spot = null;
      r.act = 'run';
      const seen = run(d, 4, STILL, (o) => o.you.life < YOU.life);
      expect(
        seen.map((e) => e.type),
        kind,
      ).toEqual(expect.arrayContaining(['leap', 'land', 'hurt']));
      expect(d.you.spot).toBeNull();
    }
  });

  /** One in the open, his head just shot off, as the `n`th of the fight. */
  const beheaded = (n: number, how: Partial<Robot> = {}) => {
    const d = hidden();
    const r = Object.assign(shown(d), { spot: null, pos: onPath(30, 0), up: 0, ...how });
    d.heads = n;
    harm(d, r, 'head', GUNS.pistol.damage, [0, 0, 0]);
    return { d, r };
  };

  it('beats a gunner with one shot in the head, and the body wanders about before it falls', () => {
    const { d, r } = beheaded(0);
    expect(gone(r, 'head')).toBe(true);
    expect(chanceOf(d, r, 'head')).toBe(0);
    expect(alive(r)).toBe(false);
    expect(d.events.some((e) => e.type === 'fell')).toBe(true);
    const was = r.pos;
    expect(run(d, 1.5).some((e) => e.type === 'crash')).toBe(false);
    expect(headless(r)).toBe(true);
    expect(bodyAt(r)[1] - floorAt(r.pos)).toBeGreaterThan(0.7);
    expect(Math.hypot(r.pos[0] - was[0], r.pos[1] - was[1])).toBeGreaterThan(0.4);
    expect(run(d, 3).filter((e) => e.type === 'crash')).toHaveLength(1);
    const [x, y, z] = bodyAt(r);
    expect(y - floorAt([x, z])).toBeLessThan(0.4);
  });

  it('never lets two heads in a row go alike, and all of them fall in the end', () => {
    const seen = [0, 1, 2, 3, 4].map((n) => {
      const { d, r } = beheaded(n);
      const how = r.fall?.lost?.how;
      expect(run(d, 5).filter((e) => e.type === 'crash')).toHaveLength(1);
      return how;
    });
    expect(new Set(seen).size).toBe(5);
  });

  it('ends a headless one with another shot, and nobody wanders on one leg', () => {
    const { d, r } = beheaded(0);
    run(d, 0.5);
    harm(d, r, 'heart', GUNS.pistol.damage, [0, 0, 0]);
    expect(headless(r)).toBe(false);
    expect(run(d, 1).some((e) => e.type === 'crash')).toBe(true);
    const lame = beheaded(0, { hits: { head: 0, heart: 0, arm: 0, legs: 9 } });
    expect(lame.r.fall?.lost?.how).toBe('feels');
  });

  it('hurts an arm or a leg first, and takes it off with the next', () => {
    const d = hidden();
    for (const part of ['arm', 'legs'] as const) {
      const r = Object.assign(shown(d), { life: 900 });
      harm(d, r, part, 1, [0, 0, 0]);
      expect(injured(r, part)).toBe(true);
      expect(broken(r, part)).toBe(false);
      expect(r.sting).toBe(part);
      harm(d, r, part, 1, [0, 0, 0]);
      expect(injured(r, part)).toBe(false);
      expect(broken(r, part)).toBe(true);
    }
  });

  it('needs more for the Boss, and leaves the Boxer his head', () => {
    expect(lastsOf('boss', 'arm')).toBeGreaterThan(lastsOf('mask', 'arm'));
    const d = hidden(2);
    const r = d.robots.find((o) => o.kind === 'boxer') as Robot;
    r.hits.head = 9;
    expect(broken(r, 'head')).toBe(true);
    expect(gone(r, 'head')).toBe(false);
  });

  it('is lower on one leg, and is never quicker for it', () => {
    const d = hidden();
    const r = shown(d);
    const high = partAt(r, 'heart').at[1];
    r.hits.legs = 9;
    r.side = 1;
    expect(partAt(r, 'heart').at[1]).toBeLessThan(high - 0.3);
    // Behind a sill it holds itself up.
    r.side = 0;
    expect(partAt(r, 'heart').at[1]).toBeGreaterThan(high - 0.2);
  });

  it('throws the fallen away from you, and they crash to the ground once', () => {
    const d = hidden();
    const r = shown(d);
    r.spot = null;
    r.pos = onPath(30, 0);
    r.up = 0;
    const from = Math.hypot(r.pos[0] - d.you.pos[0], r.pos[1] - d.you.pos[1]);
    harm(d, r, 'heart', 999, [0, 0, 0]);
    expect(d.events.some((e) => e.type === 'crash')).toBe(false);
    const seen = run(d, 3);
    expect(seen.filter((e) => e.type === 'crash')).toHaveLength(1);
    const [x, y, z] = bodyAt(r);
    expect(Math.hypot(x - d.you.pos[0], z - d.you.pos[1])).toBeGreaterThan(from + 0.8);
    expect(y - floorAt([x, z])).toBeLessThan(0.4);
  });

  it('falls headlong off a roof and out of a window, down to the ground', () => {
    for (const kind of ['hat', 'bell'] as const) {
      const d = hidden(kind === 'hat' ? 1 : 2);
      const r = d.robots.find((o) => o.kind === kind) as Robot;
      expect(['roof', 'window', 'door']).toContain(spotOf(r)?.kind);
      if (spotOf(r)?.kind === 'door') continue;
      const top = bodyAt(r)[1];
      harm(d, r, 'heart', 999, [0, 0, 0]);
      expect(r.fall?.how).toBe('off');
      run(d, 3);
      const [x, y, z] = bodyAt(r);
      expect(y).toBeLessThan(top);
      expect(y - floorAt([x, z])).toBeLessThan(0.5);
    }
  });

  it('goes to its knees before it falls when it is big', () => {
    const d = hidden(COVER_STAGES.length - 1);
    const boss = d.robots.find((r) => r.kind === 'boss') as Robot;
    harm(d, boss, 'heart', 9999, [0, 0, 0]);
    expect(boss.fall?.how).toBe('knees');
    const high = bodyAt(boss)[1];
    run(d, (boss.fall?.time ?? 0) / 2);
    const mid = bodyAt(boss)[1];
    expect(mid).toBeLessThan(high);
    run(d, 2);
    expect(bodyAt(boss)[1]).toBeLessThan(mid);
  });

  it('opens the way when the last one is down, and wakes the next stretch', () => {
    const d = hidden();
    for (const r of d.robots) harm(d, r, 'heart', 999, [0, 0, 0]);
    expect(d.robots.some(alive)).toBe(false);
    const seen = run(d, 3);
    expect(seen.some((e) => e.type === 'clear')).toBe(true);
    expect(d.on).toBe(false);
    run(
      d,
      40,
      (o) => {
        o.you.aim.yaw = wayAt(alongAt(o.you.pos) + 2);
        return { x: 0, y: 1, fire: false };
      },
      (o) => o.stage === 1 && o.on,
    );
    expect(d.stage).toBe(1);
    expect(d.robots.some(alive)).toBe(true);
  });

  it('comes at you with bare hands once its gun is shot away', () => {
    const d = hidden(0);
    const [r, other] = d.robots;
    harm(d, other, 'heart', 999, [0, 0, 0]);
    for (let i = 0; i < 2; i++) harm(d, r, 'arm', 1, [0, 0, 0]);
    let leapt = false;
    for (let i = 0; i < 30 * 25 && !leapt; i++) {
      run(d, 1 / 30);
      leapt = r.act === 'leap';
    }
    expect(leapt).toBe(true);
  });

  it('has the Boss and his gunman wait on their feet, side by side', () => {
    const d = newCoverFight(COVER_STAGES.length - 1);
    const [boss, tommy] = (['boss', 'tommy'] as const).map((k) =>
      d.robots.find((r) => r.kind === k),
    );
    expect(boss?.out).toBe(1);
    expect(tommy?.out).toBe(1);
    expect(
      Math.hypot(...[0, 1].map((i) => (boss?.pos[i] ?? 99) - (tommy?.pos[i] ?? 0))),
    ).toBeLessThan(6);
    expect(TRAITS.tommy.life).toBeGreaterThan(TRAITS.mask.life);
    expect(TRAITS.tommy.life).toBeLessThan(TRAITS.boss.life / 2);
  });

  it('has the Boss wait on his feet, and call for more with half his life gone', () => {
    const d = hidden(COVER_STAGES.length - 1);
    const boss = d.robots.find((r) => r.kind === 'boss');
    if (!boss) throw new Error('no Boss');
    const before = d.robots.length;
    boss.act = 'aim';
    harm(d, boss, 'heart', TRAITS.boss.life * 0.55, [0, 0, 0]);
    expect(d.robots).toHaveLength(before + 2);
    harm(d, boss, 'legs', 1, [0, 0, 0]);
    expect(d.robots).toHaveLength(before + 2);
  });

  it('gives you the tower after the last stretch: up the stair, and out to the view', () => {
    const d = hidden(COVER_STAGES.length - 1);
    for (const r of d.robots) harm(d, r, 'heart', 9999, [0, 0, 0]);
    run(d, 0.1);
    expect(d.yours).toBeGreaterThanOrEqual(0);
    expect(d.over).toBe('none');
    d.you.spot = null;
    run(d, WAKES.till);
    d.you.pos = onPath(WAY_LONG - 4);
    d.you.aim.yaw = wayAt(WAY_LONG - 1);
    for (let i = 0; i < 30 * 5 && !onTop(d.you.pos); i++) stepCover(d, 1 / 30, AHEAD);
    expect(onTop(d.you.pos)).toBe(true);
    for (let i = 0; i < 30 * 30 && d.over === 'none'; i++) stepCover(d, 1 / 30, AHEAD);
    expect(d.over).toBe('won');
    expect(Math.hypot(d.you.pos[0] - VIEW[0], d.you.pos[1] - VIEW[1])).toBeLessThan(1.5);
  });

  it('can begin with the tower already yours', () => {
    const d = newCoverFight(COVER_STAGES.length);
    expect(d.robots).toEqual([]);
    expect(d.yours).toBe(0);
    run(d, WAKES.till + 1);
    expect(d.on).toBe(false);
    expect(d.over).toBe('none');
  });

  it('begins the same stretch again when you fall', () => {
    const d = againFrom({ ...hidden(1), over: 'lost' });
    expect(d.stage).toBe(1);
    expect(d.over).toBe('none');
    expect(d.you.life).toBe(YOU.life);
    expect(d.robots.every(alive)).toBe(true);
  });
});

describe('the long second', () => {
  it('does not stop time while everyone is hidden', () => {
    const d = hidden();
    for (const r of d.robots) r.act = 'down';
    expect(targets(d)).toHaveLength(0);
    expect(canFreeze(d)).toBe(false);
    expect(freeze(d)).toBe(false);
  });

  it('stands still while you choose', () => {
    const d = hidden();
    const r = shown(d);
    expect(freeze(d)).toBe(true);
    const was = [...r.pos, r.t];
    run(d, 3);
    expect([...r.pos, r.t]).toEqual(was);
    expect(d.second?.mode).toBe('choose');
  });

  it('gives fair chances: less from far away, none for what is hidden', () => {
    const d = hidden();
    const r = shown(d);
    const near = chanceOf(d, r, 'heart');
    expect(near).toBeGreaterThan(0.1);
    expect(near).toBeLessThanOrEqual(0.95);
    r.out = 0;
    r.act = 'hide';
    r.pos = hideAt(spotOf(r) as NonNullable<ReturnType<typeof spotOf>>, 1);
    for (const p of PARTS) expect(chanceOf(d, r, p)).toBeLessThanOrEqual(near);
  });

  it('takes three shots at most, gives one back, and plays them', () => {
    const d = hidden();
    const r = shown(d);
    r.life = 9999;
    freeze(d);
    expect(shotsReady(d)).toBe(LONG_SECOND.shots);
    expect(letGo(d)).toBe(false);
    for (let i = 0; i < 5; i++) pick(d, 'heart');
    expect(d.second?.picks).toHaveLength(LONG_SECOND.shots);
    unpick(d);
    expect(d.second?.picks).toHaveLength(LONG_SECOND.shots - 1);
    expect(letGo(d)).toBe(true);
    const seen = run(d, 12, STILL, (o) => o.second === null);
    expect(d.second).toBeNull();
    expect(seen.filter((e) => e.type === 'shot')).toHaveLength(LONG_SECOND.shots - 1);
    expect(d.charge).toBeLessThan(LONG_SECOND.shots);
  });

  it('stays with the one that falls until it lies there', () => {
    const d = hidden();
    const r = shown(d);
    r.life = 1;
    expect(freeze(d)).toBe(true);
    pick(d, 'heart');
    d.rand = () => 0;
    letGo(d);
    const seen = run(d, 12, STILL, (o) => o.second === null);
    expect(alive(r)).toBe(false);
    expect(seen.some((e) => e.type === 'crash')).toBe(true);
    expect(d.second).toBeNull();
  });

  it('leaves without a shot when you take back nothing', () => {
    const d = hidden();
    shown(d);
    freeze(d);
    unpick(d);
    expect(d.second).toBeNull();
    expect(d.charge).toBe(LONG_SECOND.shots);
  });

  it('looks only at robots that can be hit', () => {
    const d = hidden();
    const r = shown(d);
    freeze(d);
    lookAt(d, 1);
    expect(d.second?.mode === 'choose' && d.second.robot).toBe(r.id);
  });

  it('sends a miss past the part, not into it', () => {
    const d = hidden();
    const r = shown(d);
    freeze(d);
    pick(d, 'heart');
    const c = d.second?.picks[0];
    if (!c) throw new Error('nothing picked');
    const p = partAt(r, 'heart');
    const m = missOf({ ...c, hit: false }, p.at);
    expect(Math.hypot(...m.map((v, i) => v - p.at[i]))).toBeGreaterThan(p.r);
  });
});

describe('what you look out from', () => {
  it('is never inside a shack or a rock, wherever on the way you stand', () => {
    const d = newCoverFight(1);
    for (let s = 3; s < WAY_LONG - 1; s += 0.5)
      for (const turned of [0, 0.7, -0.7]) {
        d.you.pos = keepOnWay(onPath(s));
        d.you.aim.yaw = wayAt(s) + turned;
        const [x, y, z] = eyeOf(d);
        const inside = GROUND.boxes.some((b) => {
          const [dx, dz] = [x - b.at[0], z - b.at[1]];
          const f = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw);
          const l = dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw);
          return Math.abs(f) < b.deep && Math.abs(l) < b.half && y > b.y && y < b.top;
        });
        expect(inside, `at ${s}, turned ${turned}`).toBe(false);
      }
  });
});
