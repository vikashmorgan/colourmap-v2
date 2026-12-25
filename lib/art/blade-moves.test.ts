import { describe, expect, it } from 'vitest';
import {
  arc,
  CHAIN,
  EASY,
  fromAir,
  KEYS,
  LOCKED,
  MOVES,
  type MoveId,
  mix,
  movePose,
  type Pose,
  PUSH,
  pushPose,
  READY,
  TILT,
} from './blade-moves';

const ids = Object.keys(MOVES) as MoveId[];
const BLADE = 1.9;

/** The blade's tip round the hips, the turn of the body included. */
function tip(p: Pose): number[] {
  const n = Math.hypot(...p.blade);
  const [x, y, z] = p.hilt.map((h, i) => h + (p.blade[i] / n) * BLADE);
  const [c, s] = [Math.cos(p.turn), Math.sin(p.turn)];
  return [x * c + z * s, y, z * c - x * s];
}
const apart = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));

describe('light blade moves', () => {
  it('land before they hand over, and hand over before they end', () => {
    for (const id of ids) {
      const m = MOVES[id];
      expect(m.hit, id).toBeLessThan(m.chain);
      expect(m.chain, id).toBeLessThan(m.time);
      for (const k of KEYS[id]) {
        expect(k.at, id).toBeGreaterThanOrEqual(-m.hit);
        expect(k.at, id).toBeLessThanOrEqual(m.time - m.hit + 1e-6);
      }
    }
  });

  it('chain quickly, and end on one long heavy blow', () => {
    const quick = CHAIN.slice(0, 3).map((id) => MOVES[id].chain);
    for (const c of quick) {
      expect(c).toBeGreaterThan(0.24);
      expect(c).toBeLessThan(0.33);
    }
    const last = MOVES[CHAIN[3]];
    expect(last.chain).toBeGreaterThan(Math.max(...quick) * 1.8);
    expect(last.damage).toBeGreaterThan(MOVES.cut3.damage);
  });

  it('hit harder the more you turned over first', () => {
    expect(MOVES.wheel.damage).toBeGreaterThan(MOVES.fall.damage);
    expect(MOVES.comet.damage).toBeGreaterThan(MOVES.wheel.damage);
    expect(MOVES.comet.burst).toBeGreaterThan(0);
    expect(ids.filter(fromAir)).toEqual(['fall', 'wheel', 'comet', 'back', 'finish']);
  });

  it('flow: through the whole chain the blade never jumps and hardly ever stands still', () => {
    const dt = 1 / 240;
    let from: Pose = READY;
    let last: number[] | null = null;
    let still = 0;
    let all = 0;
    for (const id of CHAIN) {
      let p = from;
      for (let t = 0; t < MOVES[id].chain; t += dt) {
        p = movePose(id, t - MOVES[id].hit, from);
        const at = tip(p);
        if (last) {
          const speed = apart(at, last) / dt;
          expect(speed, id).toBeLessThan(110);
          if (speed < 3) still++;
          all++;
        }
        last = at;
      }
      from = p;
    }
    expect(still / all).toBeLessThan(0.06);
  });

  it('start from the pose you were in and come back to ready', () => {
    for (const id of ids) {
      const m = MOVES[id];
      const start = movePose(id, -m.hit, EASY);
      expect(apart(start.hilt, EASY.hilt), id).toBeLessThan(0.02);
      const end = movePose(id, m.time - m.hit, EASY);
      expect(apart(end.hilt, READY.hilt), id).toBeLessThan(0.02);
    }
  });

  it('throws the left hand out in a push as it lands', () => {
    const out = pushPose(PUSH.out, READY).palm;
    expect(out?.[2]).toBeGreaterThan(0.4);
    expect(PUSH.out).toBeLessThan(PUSH.time);
  });

  it('swings a direction round rather than through', () => {
    const m = arc([1, 0, 0], [0, 1, 0], 0.5);
    expect(Math.hypot(...m)).toBeCloseTo(1, 1);
    expect(m[0]).toBeCloseTo(m[1]);
  });

  it('mixes two poses, whole at each end', () => {
    expect(mix(READY, LOCKED, 0).hilt).toEqual(READY.hilt);
    expect(mix(READY, LOCKED, 1).lean).toBeCloseTo(LOCKED.lean);
  });

  it('has a tilt to cut by for every move', () => {
    for (const id of ids) expect(Number.isFinite(TILT[id])).toBe(true);
  });
});
