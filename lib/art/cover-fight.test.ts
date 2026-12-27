import { describe, expect, it } from 'vitest';
import {
  againFrom,
  alive,
  bodyAt,
  broken,
  COVER_STAGES,
  type CoverEvent,
  type CoverFight,
  type CoverPad,
  canFreeze,
  chanceOf,
  eyeOf,
  freeze,
  GUN,
  gone,
  harm,
  LONG_SECOND,
  lastsOf,
  letGo,
  lookAt,
  missOf,
  newCoverFight,
  nextSpot,
  PARTS,
  partAt,
  pick,
  type Robot,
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
/** Walks up the path to the first rock and hides behind it. */
function hidden(stage = 0, rand = seeded()): CoverFight {
  const d = newCoverFight(stage, rand);
  run(
    d,
    12,
    (o) => {
      o.you.aim.yaw = wayAt(alongAt(o.you.pos) + 2);
      return { x: 0, y: 1, fire: false };
    },
    (o) => o.you.spot !== null && o.on,
  );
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
  it('hides behind the rock you walk up to, and the gang wakes', () => {
    const d = hidden();
    expect(d.you.spot).not.toBeNull();
    expect(d.on).toBe(true);
    expect(d.you.out).toBe(0);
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
    const seen = run(d, 4, { x: 0, y: 0, fire: true }, (o) => o.you.fill > 0);
    expect(seen.filter((e) => e.type === 'shot')).toHaveLength(GUN.holds);
    expect(seen.some((e) => e.type === 'fill')).toBe(true);
    run(d, GUN.fill + 0.1);
    expect(d.you.shots).toBe(GUN.holds);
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

  it('runs to the next rock when you push ahead', () => {
    const d = hidden();
    const to = nextSpot(d);
    expect(to).not.toBeNull();
    run(d, 5, { x: 0, y: 1, fire: false }, (o) => o.you.spot === to?.id);
    expect(d.you.spot).toBe(to?.id);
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

describe('the Robot Mafia', () => {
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

  it('takes the head off a gunner with one shot: he aims wild, and nobody can hit it again', () => {
    const d = hidden();
    const r = shown(d);
    harm(d, r, 'head', GUN.damage, [0, 0, 0]);
    expect(alive(r)).toBe(true);
    expect(gone(r, 'head')).toBe(true);
    expect(chanceOf(d, r, 'head')).toBe(0);
    expect(chanceOf(d, r, 'heart')).toBeGreaterThan(0);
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
    harm(d, boss, 'heart', 120, [0, 0, 0]);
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
