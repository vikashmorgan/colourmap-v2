import { describe, expect, it } from 'vitest';
import {
  atPush,
  awayFrom,
  NEAR,
  PUSHERS,
  type Pusher,
  pusherAt,
  ROOM,
  stepPusher,
} from './space-canyon-carts';
import { blackAt } from './space-canyon-dark';
import {
  CANYON_JUMPS,
  CANYON_LENGTH,
  CANYON_START,
  canyonHalf,
  canyonProfile,
  HALL,
  inCave,
  onCanyon,
  SPLITS,
  streamShore,
  WATER,
} from './space-canyon-land';
import { HULLS } from './space-canyon-ship';

const DT = 1 / 60;
/** You ride by at `off` beside the middle, `fast` metres a second. */
function rideBy(p: Pusher, off: number, fast: number) {
  const now = atPush(p);
  const seen: string[] = [];
  let nearest = 1e9;
  for (let ahead = NEAR.before + 40; ahead > -10; ahead -= fast * DT) {
    stepPusher(p, now, { ahead, off }, DT);
    if (seen.at(-1) !== now.does) seen.push(now.does);
    if (Math.abs(ahead) < 6) nearest = Math.min(nearest, Math.abs(now.off - off));
  }
  return { now, seen, nearest };
}

describe('robots who push carts', () => {
  it('are many, most of them in the lit mine, and none by the start or in the yellow hall', () => {
    expect(PUSHERS.length).toBeGreaterThan(28);
    const mine = PUSHERS.filter((p) => inCave(p.s) > 0);
    expect(mine.length).toBeGreaterThan(PUSHERS.length / 2);
    for (const p of PUSHERS) {
      expect(p.s).toBeGreaterThan(CANYON_START + 400);
      expect(p.s).toBeLessThan(CANYON_LENGTH - 400);
      expect(p.s < HALL.from - 25 || p.s > HALL.to + 25, `${p.s}`).toBe(true);
      expect(blackAt(p.s)).toBe(0);
    }
  });

  it('work on firm ground: clear of the rock, the ramps, the ship, the stream and the water', () => {
    for (const p of PUSHERS) {
      const now = atPush(p);
      for (let t = 0; t < 14; t += 0.5) {
        stepPusher(p, now, null, 0.5);
        const at = pusherAt(p, now);
        const { s, off } = onCanyon(at[0], at[2]);
        const where = `${p.s}: ${s.toFixed(0)}, ${off.toFixed(0)}`;
        expect(Math.abs(off), where).toBeLessThan(canyonHalf(s) - 2);
        expect(at[1], where).toBeCloseTo(canyonProfile(s, off), 0);
        if (inCave(s) > 0) expect(at[1], where).toBeGreaterThan(WATER);
        expect(streamShore(s, off), where).toBeGreaterThan(1);
        for (const c of SPLITS)
          if (s > c.from - 6 && s < c.to + 6)
            expect(Math.abs(off - c.off), where).toBeGreaterThan(c.half + 4);
        for (const j of CANYON_JUMPS)
          if (!j.side || j.side === Math.sign(off))
            expect(s < j.s - j.up || s > j.s + j.down, where).toBe(true);
        for (const h of HULLS)
          expect(s < h.from - 20 || s > h.from + h.long + 20, where).toBe(true);
      }
    }
  });

  it.each([48, 75, 118])('are out of your way in time at %i metres a second', (fast) => {
    for (const p of PUSHERS)
      for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) {
        const off = u * canyonHalf(p.s);
        const { nearest, seen } = rideBy(p, off, fast);
        expect(nearest, `${p.s} at ${off.toFixed(0)}`).toBeGreaterThan(6);
        expect(seen[0]).toBe('works');
      }
  });

  it('run to their own side and wave; in toward the middle when you ride high there', () => {
    const p = PUSHERS[0];
    const side = Math.sign(p.off);
    expect(side * awayFrom(p, 0)).toBeGreaterThan(ROOM);
    const high = side * (canyonHalf(p.s) - 8);
    expect(side * awayFrom(p, high)).toBeLessThan(canyonHalf(p.s) - 8 - ROOM + 0.01);
    expect(rideBy(p, 0, 75).seen).toEqual(['works', 'runs', 'waits']);
  });

  it('go back to work after you, and push to and fro when nobody races', () => {
    const p = PUSHERS[1];
    const { now } = rideBy(p, 0, 75);
    stepPusher(p, now, { ahead: -NEAR.after - 5, off: 0 }, DT);
    expect(now.does).toBe('returns');
    for (let t = 0; t < 8; t += DT) stepPusher(p, now, null, DT);
    expect(now).toMatchObject({ does: 'works', off: p.off });
    const from = pusherAt(p, now);
    const rolled = now.rolled;
    for (let t = 0; t < 2; t += DT) stepPusher(p, now, null, DT);
    const to = pusherAt(p, now);
    expect(Math.hypot(to[0] - from[0], to[2] - from[2])).toBeGreaterThan(0.5);
    expect(now.rolled).toBeGreaterThan(rolled + 4);
  });
});
