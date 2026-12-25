import { describe, expect, it } from 'vitest';
import {
  BODIES,
  type Duel,
  type DuelEvent,
  type Fighter,
  type FoeKind,
  fighter,
  newDuel,
  press,
  promptOf,
  REST,
  retry,
  stepDuel,
  type Vec2,
} from './blade-duel';
import {
  BUD,
  CAVE_IN,
  deep,
  HUNT,
  keepInMound,
  LEAP,
  MOUND_FIELD,
  MOUND_HUNT,
  ROOMS,
  roomAt,
  TUNNELS,
  wayIn,
} from './mound-hunt';

const DT = 1 / 60;
const PAD = { ...REST, view: Math.PI };
function run(d: Duel, secs: number, pad = PAD): DuelEvent[] {
  const seen: DuelEvent[] = [];
  for (let t = 0; t < secs; t += DT) {
    stepDuel(d, pad, DT);
    seen.push(...d.events);
  }
  return seen;
}
const hunt = (stage = 0, rand = () => 0.5) => newDuel(stage, rand, CAVE_IN, MOUND_HUNT);
const has = (e: DuelEvent[], type: DuelEvent['type']) => e.some((x) => x.type === type);

/** You and one alien, `gap` apart, in a room where it has already come down. */
function facing(kind: FoeKind, gap: number, rand = () => 0.99): { d: Duel; f: Fighter } {
  const d = hunt(1, rand);
  run(d, 1.2);
  const [x, z] = ROOMS[1].at;
  const f = fighter(77, kind, [x, z - gap / 2], 0);
  f.wait = 99;
  d.foes = [f];
  d.you.pos = [x, z + gap / 2];
  d.you.yaw = Math.PI;
  d.turn = 0;
  return { d, f };
}

describe('the way in', () => {
  it('joins every room to the next, and keeps the rooms apart', () => {
    TUNNELS.forEach((path, i) => {
      const into = (p: Vec2, room: number) =>
        Math.hypot(p[0] - ROOMS[room].at[0], p[1] - ROOMS[room].at[1]) - ROOMS[room].r;
      expect(into(path[0], i)).toBeLessThan(0.5);
      expect(into(path.at(-1) as Vec2, i + 1)).toBeLessThan(0.5);
      const [a, b] = [ROOMS[i], ROOMS[i + 1]];
      expect(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1])).toBeGreaterThan(a.r + b.r + 8);
    });
  });

  it('holds you on the floor, and out of rooms not opened yet', () => {
    expect(keepInMound([3, 2], 0)).toEqual([3, 2]);
    const out = keepInMound([0, -40], 0);
    expect(Math.hypot(...out)).toBeCloseTo(ROOMS[0].r);
    expect(keepInMound(ROOMS[1].at, 1)).toEqual(ROOMS[1].at);
    expect(keepInMound([30, 0], 3)[0]).toBeCloseTo(ROOMS[0].r);
  });

  it('can be walked end to end by following the way', () => {
    let p: Vec2 = MOUND_HUNT.start(0);
    for (let stage = 1; stage < ROOMS.length; stage++) {
      let steps = 0;
      while (!MOUND_HUNT.arrived(p, stage) && steps++ < 2000) {
        const a = wayIn(p, stage);
        p = keepInMound([p[0] + Math.sin(a) * 0.1, p[1] + Math.cos(a) * 0.1], stage);
      }
      expect(MOUND_HUNT.arrived(p, stage)).toBe(true);
      expect(roomAt(p)).toBe(stage);
    }
  });

  it('gets darker as you go in', () => {
    expect(deep([0, 3])).toBe(0);
    expect(deep(TUNNELS[0][2])).toBeGreaterThan(0.4);
    expect(deep(ROOMS[1].at)).toBe(1);
    expect(deep(ROOMS[3].at)).toBe(1);
  });

  it('stands clear of the northern dunes', () => {
    const gap = Math.hypot(MOUND_FIELD.x + 300, MOUND_FIELD.z - 3300);
    expect(gap - MOUND_FIELD.r).toBeGreaterThan(1300);
  });
});

describe('the hunt', () => {
  it('waits for you to walk to the next room, then the next ones come', () => {
    const d = hunt();
    expect(run(d, 1.2).find((e) => e.type === 'stage')).toMatchObject({ name: HUNT[0].name });
    d.foes = [];
    const seen = run(d, 3);
    expect(seen).toContainEqual({ type: 'open', stage: 1 });
    expect(d.stage).toBe(0);
    expect(d.foes).toHaveLength(0);
    d.you.pos = [...ROOMS[1].at];
    run(d, 0.1);
    expect(d.stage).toBe(1);
    expect(d.foes).toHaveLength(HUNT[1].foes.length);
    for (const f of d.foes)
      expect(Math.hypot(f.pos[0] - ROOMS[1].at[0], f.pos[1] - ROOMS[1].at[1])).toBeLessThan(
        ROOMS[1].r,
      );
  });

  it('gets you up again in the room where you fell', () => {
    const d = hunt(2);
    run(d, 1.2);
    d.over = 'down';
    retry(d);
    run(d, 1.2);
    expect(d.stage).toBe(2);
    expect(roomAt(d.you.pos)).toBe(2);
    expect(d.quest).toBe(MOUND_HUNT);
  });

  it('ends with the queen, who takes one last cut', () => {
    const { d, f } = facing('queen', 3.4);
    d.stage = HUNT.length - 1;
    f.life = 5;
    f.phase = 3;
    press(d, 'strike');
    run(d, 0.5);
    expect(f.act).toBe('open');
    expect(promptOf(d)).toEqual({ kind: 'finish', foe: f.id });
    press(d, 'strike');
    run(d, 2);
    expect(d.over).toBe('won');
  });
});

describe('the aliens', () => {
  it('spring at you from a distance, and a guard stops them', () => {
    const { d, f } = facing('mason', 6);
    f.wait = 0;
    const seen = run(d, 0.6);
    expect(has(seen, 'tell')).toBe(true);
    expect(f.act).toBe('leap');
    expect(f.y).toBeGreaterThan(0.5);
    expect(promptOf(d)?.kind).toBe('guard');
    const life = d.you.life;
    const held = run(d, LEAP.time + 0.2, { ...PAD, guard: true });
    expect(has(held, 'clash')).toBe(true);
    expect(d.you.life).toBe(life);
  });

  it('hurt you when a spring lands, and miss when you jump', () => {
    const hit = facing('mason', 6);
    hit.f.wait = 0;
    run(hit.d, 1.2);
    expect(hit.d.you.life).toBeLessThan(BODIES.you.life);
    const miss = facing('mason', 6);
    miss.f.wait = 0;
    run(miss.d, LEAP.wind + LEAP.time - 0.35);
    press(miss.d, 'jump');
    const seen = run(miss.d, 0.45);
    expect(has(seen, 'dodge')).toBe(true);
    expect(miss.d.you.life).toBe(BODIES.you.life);
  });

  it('bite when they are close', () => {
    const { d } = facing('mason', 2.2);
    run(d, 0.7);
    expect(d.you.life).toBeLessThan(BODIES.you.life);
  });

  it('fall to two light cuts, and a warden guards against them', () => {
    const small = facing('mason', 2.2);
    small.d.turn = 99;
    press(small.d, 'strike');
    run(small.d, 0.4);
    press(small.d, 'strike');
    expect(has(run(small.d, 0.7), 'slice')).toBe(true);
    const big = facing('warden', 2.4, () => 0.1);
    big.d.turn = 99;
    press(big.d, 'strike');
    expect(has(run(big.d, 0.5), 'clash')).toBe(true);
    expect(big.f.life).toBe(BODIES.warden.life);
  });

  it('build when left alone, and another comes out of what they built', () => {
    const { d, f } = facing('mason', 3.4);
    d.turn = 99;
    f.wait = 0;
    run(d, 0.3);
    expect(d.buds).toHaveLength(1);
    expect(f.act).toBe('build');
    const seen = run(d, BUD.time + 4);
    expect(has(seen, 'hatch')).toBe(true);
    expect(d.foes).toHaveLength(2);
    expect(d.hatched).toBe(1);
  });

  it('lose a bud you cut down', () => {
    const { d } = facing('mason', 9);
    d.turn = 99;
    d.buds = [{ id: 500, pos: [d.you.pos[0], d.you.pos[1] - 2], grown: 0.4 }];
    press(d, 'strike');
    expect(has(run(d, 0.5), 'crumble')).toBe(true);
    expect(d.buds).toHaveLength(0);
  });

  it('the queen slams the floor, and a jump clears it', () => {
    const { d, f } = facing('queen', 6);
    run(d, 0.2);
    expect(f.act).toBe('push');
    expect(promptOf(d)).toEqual({ kind: 'jump', foe: f.id });
    press(d, 'jump');
    const seen = run(d, 0.9);
    expect(has(seen, 'push')).toBe(true);
    expect(d.you.life).toBe(BODIES.you.life);
  });

  it('are crushed when the roof comes down on them', () => {
    const { d, f } = facing('mason', 6);
    d.turn = 99;
    d.charge = 1;
    press(d, 'push');
    const seen = run(d, 2.2);
    expect(seen).toContainEqual(expect.objectContaining({ type: 'power', name: 'Cave-in' }));
    expect(f.life).toBeLessThan(BODIES.mason.life);
  });
});

describe('the whole of it', () => {
  it('can be won by someone who presses about four times a second', () => {
    let seed = 5;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    let won = 0;
    const times: number[] = [];
    for (let game = 0; game < 6; game++) {
      const d = hunt(0, rand);
      let t = 0;
      let next = 0;
      let falls = 0;
      for (; t < 400 && d.over !== 'won'; t += DT) {
        if (d.over === 'down') {
          falls++;
          retry(d);
        }
        const asked = promptOf(d);
        const going = d.foes.length === 0;
        const f = d.foes.find((o) => o.id === d.target);
        const view = going
          ? wayIn(d.you.pos, d.stage + 1)
          : f
            ? Math.atan2(f.pos[0] - d.you.pos[0], f.pos[1] - d.you.pos[1])
            : Math.PI;
        if (t > next) {
          next = t + 0.2 + rand() * 0.15;
          if (!going)
            press(d, asked?.kind === 'jump' ? 'jump' : asked?.kind === 'push' ? 'push' : 'strike');
        }
        const far = f ? Math.hypot(f.pos[0] - d.you.pos[0], f.pos[1] - d.you.pos[1]) : 9;
        stepDuel(
          d,
          {
            x: 0,
            y: going || far > 2.6 ? 1 : 0,
            view,
            guard: asked?.kind === 'guard' && rand() < 0.7,
          },
          DT,
        );
      }
      if (d.over === 'won') won++;
      times.push(t);
      expect(falls).toBeLessThan(8);
    }
    expect(won).toBe(6);
    expect(Math.max(...times)).toBeLessThan(240);
    expect(Math.min(...times)).toBeGreaterThan(30);
  });
});
