import { describe, expect, it } from 'vitest';
import {
  dutyAt,
  footAt,
  type Gait,
  girth,
  IDLE,
  idleAt,
  kneeOf,
  LEGS,
  PLAN,
  pawAt,
  REST,
  rollAt,
  smooth,
  spineAt,
  stepOf,
  strideAt,
  treadAt,
  type V3,
} from './lizard';

const run = (o: Partial<Gait> = {}): Gait => ({ ...REST, pace: 1, ...o });
const far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('the lizard’s body', () => {
  it('is one long line: head ahead and high, tail behind and low, thickest where you sit', () => {
    const [head, seat, tip] = [PLAN.neck, PLAN.seat, PLAN.tail].map((s) => spineAt(s, REST));
    expect(head[2]).toBeGreaterThan(seat[2]);
    expect(tip[2]).toBeLessThan(seat[2]);
    expect(head[1]).toBeGreaterThan(seat[1]);
    expect(tip[1]).toBeLessThan(seat[1]);
    expect(girth(PLAN.seat)[0]).toBeGreaterThan(girth(PLAN.neck)[0]);
    expect(girth(PLAN.tail)[0]).toBeLessThan(0.1);
    expect(girth(PLAN.tail + 0.5)).toEqual(girth(PLAN.tail));
  });

  it('never drags its belly or tail through level sand', () => {
    for (const pace of [0, 0.5, 1])
      for (let phase = 0; phase < 1; phase += 0.1)
        for (let s = PLAN.neck; s <= PLAN.tail; s += 0.5)
          expect(spineAt(s, run({ pace, phase }))[1]).toBeGreaterThan(girth(s)[1]);
  });

  it('hardly sways under you while the tail swings, and curves into a turn', () => {
    const reach = (s: number) => {
      const xs = Array.from({ length: 20 }, (_, i) => spineAt(s, run({ phase: i / 20 }))[0]);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(reach(PLAN.seat)).toBeLessThan(0.15);
    expect(reach(PLAN.tail)).toBeGreaterThan(1);
    const still = { ...REST, t: 0 };
    expect(spineAt(PLAN.neck, { ...still, bend: 0.08 })[0]).toBeGreaterThan(
      spineAt(PLAN.neck, still)[0],
    );
  });

  it('squats without its belly touching, and rears up with its tail still down', () => {
    const [flat, low, up] = [REST, { ...REST, crouch: 1 }, { ...REST, rear: 1 }];
    const y = (s: number, g: Gait) => spineAt(s, g)[1];
    expect(y(PLAN.seat, low)).toBeLessThan(y(PLAN.seat, flat) - 0.4);
    for (let s = PLAN.neck; s <= PLAN.tail; s += 0.5)
      expect(y(s, low)).toBeGreaterThan(girth(s)[1]);
    expect(y(PLAN.neck, up)).toBeGreaterThan(y(PLAN.neck, flat) + 2);
    expect(y(PLAN.tail, up)).toBeCloseTo(y(PLAN.tail, flat));
    const lift = LEGS.map((l) => footAt(l, up)[1] - footAt(l, flat)[1]);
    LEGS.forEach((l, i) => {
      if (l.s < 1) expect(lift[i]).toBeGreaterThan(1);
      else expect(lift[i]).toBeCloseTo(0);
    });
  });

  it('passes its time standing: looks both ways, does three push-ups, flicks its tail, dances', () => {
    const at = Array.from({ length: IDLE * 20 }, (_, i) => idleAt(i / 20));
    expect(Math.max(...at.map((i) => i.look))).toBeGreaterThan(0.6);
    expect(Math.min(...at.map((i) => i.look))).toBeLessThan(-0.6);
    const ups = at.filter((i, n) => i.crouch > 0.3 && at[n - 1].crouch <= 0.3);
    expect(ups).toHaveLength(3);
    expect(at.some((i) => Math.abs(i.tail) > 0.8)).toBe(true);
    expect(Math.max(...at.map((i) => i.dance))).toBeGreaterThan(0.8);
    expect(Math.min(...at.map((i) => i.dance))).toBeLessThan(-0.8);
    const nothing = idleAt(0);
    for (const x of [nothing.crouch, nothing.look, nothing.tail, nothing.dance])
      expect(x).toBeCloseTo(0);
  });

  it('dances on two paws that stand across from each other, then on the other two', () => {
    const up = (dance: number) =>
      LEGS.filter((l) => footAt(l, { ...REST, dance })[1] > 0.5).map((l) => l.id);
    expect(up(1)).toEqual(['frontLeft', 'backRight']);
    expect(up(-1)).toEqual(['frontRight', 'backLeft']);
  });

  it('rolls shoulders and hips opposite ways as it walks, and not at all when it stands', () => {
    const g = run({ phase: 0.25 });
    expect(rollAt(0.25, g) * rollAt(3.75, g)).toBeLessThan(0);
    expect(rollAt(0.25, REST)).toBeCloseTo(0);
    expect(rollAt(PLAN.neck, g)).toBeCloseTo(0);
  });

  it('eases between two ends either way round', () => {
    expect(smooth(0, 1, 0.5)).toBe(0.5);
    expect(smooth(0, -2, -5)).toBe(1);
    expect(smooth(0, 1, -1)).toBe(0);
  });
});

describe('how it runs', () => {
  it('keeps a foot where it landed while the body goes over it', () => {
    for (const pace of [0.4, 1]) {
      const at = (phase: number) => stepOf(0, run({ pace, phase })).z + phase * strideAt(pace);
      const end = dutyAt(pace) * 0.98;
      for (let p = 0; p < end; p += 0.05) expect(at(p)).toBeCloseTo(at(0), 6);
    }
    expect(treadAt(1)).toBeGreaterThan(treadAt(0));
  });

  it('lands feet across from each other together, and stands on all four at rest', () => {
    const [fl, fr, bl, br] = LEGS;
    expect(fl.beat).toBe(br.beat);
    expect(fr.beat).toBe(bl.beat);
    expect(fl.beat).not.toBe(fr.beat);
    for (const leg of LEGS) expect(footAt(leg, REST)[1]).toBe(0);
  });

  it('stretches out in a leap: front feet ahead, back feet behind, all off the sand', () => {
    const g = run({ air: 1 });
    for (const leg of LEGS) {
      const [at, rest] = [footAt(leg, g), footAt(leg, REST)];
      expect(at[1]).toBeGreaterThan(0.5);
      if (leg.s < 1) expect(at[2]).toBeGreaterThan(rest[2]);
      else expect(at[2]).toBeLessThan(rest[2]);
    }
  });

  it('bends the knee up and out, with bones that keep their length', () => {
    const hip: V3 = [0.86, 1.5, 0];
    const { knee, foot } = kneeOf(hip, [1.95, 0, 0.35], 1);
    expect(far(hip, knee)).toBeCloseTo(PLAN.thigh, 5);
    expect(far(knee, foot)).toBeCloseTo(PLAN.shin, 5);
    expect(knee[1]).toBeGreaterThan(hip[1]);
    expect(knee[0]).toBeGreaterThan(hip[0]);
    expect(foot[0]).toBeCloseTo(1.95, 5);
    // Out of reach: the leg goes straight and stops short.
    const long = kneeOf(hip, [0.86, -9, 0], 1);
    expect(far(hip, long.foot)).toBeCloseTo(PLAN.thigh + PLAN.shin - 0.02, 5);
  });
});

describe('stood up', () => {
  const up = (o: Partial<Gait> = {}): Gait => ({ ...REST, stand: 1, ...o });

  it('tips its back up from the hips, keeps its tail down and its spine whole', () => {
    expect(spineAt(0, up())[1]).toBeGreaterThan(spineAt(PLAN.hips, up())[1] + 2);
    expect(spineAt(PLAN.tail, up())[1]).toBeCloseTo(spineAt(PLAN.tail, REST)[1]);
    for (let s = PLAN.neck; s < PLAN.tail - 0.1; s += 0.1) {
      const [a, b] = [spineAt(s, up()), spineAt(s + 0.1, up())];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      expect(d).toBeGreaterThan(0.05);
      expect(d).toBeLessThan(0.16);
    }
  });

  it('carries its weight on its back feet and holds its paws up before its chest', () => {
    const [left, , back] = LEGS;
    expect(footAt(back, up())[1]).toBe(0);
    const paw = footAt(left, up());
    const shoulder = spineAt(left.s, up());
    expect(paw[1]).toBeGreaterThan(3);
    expect(paw[2]).toBeGreaterThan(shoulder[2] + 1);
  });

  it('swipes one paw from high and wide to low across the middle, the other stays', () => {
    const at = (k: number) => pawAt(1, up({ claw: { side: 1, k } }));
    expect(at(0.32)[1]).toBeGreaterThan(at(0)[1] + 1);
    expect(at(0.62)[0]).toBeLessThan(0);
    expect(at(0.62)[2]).toBeGreaterThan(at(0.32)[2] + 1);
    expect(far(at(1), pawAt(1, up()))).toBeCloseTo(0);
    expect(pawAt(-1, up({ claw: { side: 1, k: 0.5 } }))).toEqual(pawAt(-1, up()));
  });
});
