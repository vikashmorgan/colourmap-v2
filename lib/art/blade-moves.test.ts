import { describe, expect, it } from 'vitest';
import {
  arc,
  blownPose,
  CHAIN,
  CHAIN_DANCE,
  CHAIN_FLOURISH,
  CHAIN_MOON,
  CHAIN_UP,
  CHAINS,
  chainOf,
  FINISHERS,
  FLIGHT,
  FLIPS,
  FLOW_TIME,
  FOE_CHAINS,
  flown,
  flowPose,
  fromAir,
  GESTURE_COUNT,
  gesturePose,
  gestureTime,
  guardPose,
  isFinish,
  isKick,
  KEYS,
  LOCKED,
  MOVES,
  type MoveId,
  mannerPose,
  metPose,
  mix,
  movePose,
  POWER,
  type Pose,
  PUSH,
  powerPose,
  pushPose,
  READY,
  REBOUND,
  readyPose,
  reboundPose,
  settled,
  TILT,
} from './blade-moves';
import { LANCE_MOVES, LANCE_READY } from './lance-keys';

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
      }
    }
  });

  it('chain quickly, and end on one long heavy blow', () => {
    const quick = CHAIN.slice(0, 3).map((id) => MOVES[id].chain);
    for (const c of quick) {
      expect(c).toBeGreaterThan(0.3);
      expect(c).toBeLessThan(0.45);
    }
    const last = MOVES[CHAIN[3]];
    expect(last.chain).toBeGreaterThan(Math.max(...quick) * 1.5);
    expect(last.damage).toBeGreaterThan(MOVES.cut3.damage);
  });

  it('hit harder the more you turned over first', () => {
    expect(MOVES.wheel.damage).toBeGreaterThan(MOVES.fall.damage);
    expect(MOVES.comet.damage).toBeGreaterThan(MOVES.wheel.damage);
    expect(MOVES.comet.burst).toBeGreaterThan(0);
    expect(ids.filter(fromAir)).toEqual([
      'fall',
      'wheel',
      'comet',
      'back',
      'finish',
      'vault',
      'moonfall',
      'flykick',
      'pounce',
    ]);
  });

  it('take turns between six chains that begin three ways and end on a heavy one', () => {
    expect(chainOf(0)).toBe(CHAIN);
    expect(chainOf(1)).toBe(CHAIN_DANCE);
    expect(chainOf(CHAINS.length)).toBe(CHAIN);
    expect(new Set(CHAINS.map((c) => c.join())).size).toBe(6);
    expect(new Set(CHAINS.map((c) => c[0])).size).toBe(3);
    for (const c of CHAINS) {
      expect(c).toHaveLength(CHAIN.length);
      expect(MOVES[c[3]].damage).toBeGreaterThan(MOVES.cut3.damage);
    }
    // The rising cut comes from under the hands and ends over them.
    const [low, high] = [-0.08, 0.08].map((t) => movePose('rise', t).blade[1]);
    expect(low).toBeLessThan(-0.4);
    expect(high).toBeGreaterThan(0.4);
  });

  it('leave the others their four, so that they can be learned', () => {
    expect(FOE_CHAINS).toHaveLength(4);
    expect(chainOf(1, false)).toBe(CHAIN_UP);
    for (const id of FOE_CHAINS.flat())
      expect(['moulinet', 'ghost', 'crescent', 'petal', 'butterfly']).not.toContain(id);
  });

  it('join up in the new chains too, none of it too fast to see', () => {
    for (const c of [CHAIN_DANCE, CHAIN_FLOURISH, CHAIN_MOON])
      c.forEach((id, i) => {
        const m = MOVES[id];
        const before = c[i - 1];
        if (before) {
          const end = tip(movePose(before, MOVES[before].chain - MOVES[before].hit));
          expect(apart(end, tip(movePose(id, -m.hit))), `${before} ${id}`).toBeLessThan(0.25);
        }
        let last = tip(movePose(id, -m.hit));
        for (let t = 1 / 240; t < m.chain; t += 1 / 240) {
          const at = tip(movePose(id, t - m.hit));
          expect(apart(at, last) * 240, id).toBeLessThan(100);
          last = at;
        }
      });
  });

  it('are five new shapes: low, high, turned about, on one knee and lying in the air', () => {
    expect(movePose('crescent', -0.2).drop).toBeGreaterThan(0.6);
    expect(movePose('crescent', 0.12).blade[1]).toBeGreaterThan(0.9);
    // Round the other way than every other turn.
    expect(movePose('ghost', 0.05).turn).toBeCloseTo(Math.PI * 2, 1);
    expect(movePose('petal', -0.27).kick?.[3]).toBeGreaterThan(0.9);
    expect(movePose('petal', 0.3).drop).toBeGreaterThan(0.75);
    expect(movePose('butterfly', -0.2).lean).toBeGreaterThan(1);
    // The flourish comes up from under, twice, the other hand behind the back.
    for (const t of [-0.24, 0]) {
      expect(movePose('moulinet', t + 0.05).blade[1]).toBeGreaterThan(
        movePose('moulinet', t - 0.05).blade[1] + 0.8,
      );
      expect(movePose('moulinet', t).palm?.[2]).toBeLessThan(0);
    }
  });

  it('flow: one cut ends where the next begins, and the blade never stops or turns back', () => {
    const dt = 1 / 240;
    let last: number[] | null = null;
    let way: number[] | null = null;
    let still = 0;
    let turned = 0;
    let all = 0;
    CHAIN.forEach((id, i) => {
      const m = MOVES[id];
      const before = CHAIN[i - 1];
      if (before) {
        const end = tip(movePose(before, MOVES[before].chain - MOVES[before].hit));
        expect(apart(end, tip(movePose(id, -m.hit))), id).toBeLessThan(0.25);
      }
      for (let t = 0; t < m.chain; t += dt) {
        const at = tip(movePose(id, t - m.hit));
        if (last) {
          const step = at.map((v, k) => v - (last as number[])[k]);
          const speed = Math.hypot(...step) / dt;
          expect(speed, id).toBeLessThan(100);
          if (speed < 3) still++;
          const go = step.map((v) => v / (Math.hypot(...step) || 1));
          // A corner: the tip's way turned by more than a third of a right angle in one instant.
          if (way && speed > 8 && go.reduce((a, v, k) => a + v * (way as number[])[k], 0) < 0.86)
            turned++;
          way = go;
          all++;
        }
        last = at;
      }
    });
    expect(still / all).toBeLessThan(0.04);
    expect(turned).toBe(0);
  });

  it('swing on round to ready when nothing follows', () => {
    for (const id of ids) {
      expect(settled(id), id).toBeGreaterThan(MOVES[id].chain - MOVES[id].hit);
      const end = movePose(id, settled(id));
      expect(apart(end.hilt, (id in LANCE_MOVES ? LANCE_READY : READY).hilt), id).toBeLessThan(
        0.02,
      );
    }
  });

  it('turn through an eight that joins up with itself', () => {
    const [a, b] = [flowPose(0), flowPose(FLOW_TIME - 1e-6)];
    expect(apart(a.hilt, b.hilt)).toBeLessThan(0.01);
    const sides = [0.5, 1.7].map((t) => flowPose(t).hilt[0]);
    expect(sides[0]).toBeLessThan(-0.1);
    expect(sides[1]).toBeGreaterThan(0.1);
    expect(apart(readyPose(0.6).blade, readyPose(2).blade)).toBeGreaterThan(0.1);
  });

  it('put the guard across the way each blow comes', () => {
    for (const id of ids.filter((m) => m !== 'back' && !MOVES[m].point)) {
      // A thrust has no line: it comes straight at you. Seen by the one who guards, left and right change places.
      const line = [-Math.cos(TILT[id]), Math.sin(TILT[id])];
      const g = guardPose(id).blade;
      const n = Math.hypot(g[0], g[1]);
      expect(Math.abs((g[0] * line[0] + g[1] * line[1]) / n), id).toBeLessThan(0.55);
    }
    expect(guardPose(null)).toEqual(guardPose('cut2'));
  });

  it('are thrown back the way they came when a blade stops them', () => {
    const hit = metPose('cut1', 0);
    // It is stopped in the air, before it would have come down on them.
    expect(hit.blade[1]).toBeGreaterThan(movePose('cut1', 0).blade[1] + 0.2);
    expect(metPose('cut1', -0.15)).toEqual(movePose('cut1', -0.15));
    const back = reboundPose('cut1', REBOUND.time);
    reboundPose('cut1', 0).hilt.forEach((v, i) => {
      expect(v).toBeCloseTo(hit.hilt[i], 9);
    });
    // The hands go back up, the blade back over the head.
    expect(back.hilt[1]).toBeGreaterThan(hit.hilt[1]);
    expect(back.blade[2]).toBeLessThan(hit.blade[2] - 0.3);
  });

  it('throws the left hand out in a push as it lands', () => {
    const out = pushPose(PUSH.out).palm;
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

describe('last cuts', () => {
  it('are four, all of them the end of somebody, and go through any guard', () => {
    expect(new Set(FINISHERS).size).toBe(4);
    for (const id of FINISHERS) {
      expect(MOVES[id].damage).toBe(MOVES.finish.damage);
      expect(MOVES[id].breaks).toBe(true);
    }
    expect(ids.filter(isFinish).sort()).toEqual([...FINISHERS].sort());
  });
});

describe('a thrown blade', () => {
  it('is farthest as it hits, and back in the hand before the next move', () => {
    expect(flown(0)).toBe(0);
    expect(flown(MOVES.throw.hit)).toBeCloseTo(1);
    expect(flown(FLIGHT.home)).toBe(0);
    expect(FLIGHT.home).toBeLessThan(MOVES.throw.chain);
    for (let t = 0; t < 1; t += 1 / 60) {
      expect(flown(t)).toBeGreaterThanOrEqual(0);
      expect(flown(t)).toBeLessThanOrEqual(1);
    }
  });
});

describe('the gestures between the blows', () => {
  it('are each their own, move without a jump, and hold their end', () => {
    for (const who of ['you', 'boss'] as const) {
      const n = GESTURE_COUNT[who];
      expect(n).toBeGreaterThan(1);
      for (let i = 0; i < n; i++) {
        const time = gestureTime(who, i);
        expect(time).toBeGreaterThan(0.8);
        expect(time).toBeLessThan(3);
        for (let t = 1 / 60; t < time; t += 1 / 60) {
          const step = apart(tip(gesturePose(who, i, t)), tip(gesturePose(who, i, t - 1 / 60)));
          expect(step * 60, `${who} ${i}`).toBeLessThan(60);
        }
        expect(gesturePose(who, i, time + 1).hilt).toEqual(gesturePose(who, i, time).hilt);
        expect(gesturePose(who, i + n, 0.4)).toEqual(gesturePose(who, i, 0.4));
      }
      expect(apart(tip(gesturePose(who, 0, 0.7)), tip(gesturePose(who, 1, 0.7)))).toBeGreaterThan(
        0.4,
      );
    }
  });
});

describe('the held poses', () => {
  it('are each their own, and he sinks into them and breathes', () => {
    for (const who of ['you', 'rival'] as const) {
      const all = POWER[who].map((_, i) => powerPose(who, i, 0));
      all.forEach((a, i) => {
        for (const b of all.slice(i + 1)) expect(apart(tip(a), tip(b))).toBeGreaterThan(0.6);
      });
      expect(powerPose(who, 0, 3).drop).toBeGreaterThan(powerPose(who, 0, 0).drop);
      expect(powerPose(who, POWER[who].length, 0)).toEqual(powerPose(who, 0, 0));
    }
  });

  it('are thrown back from a blow in the air: arms flung, then folded, then feet out', () => {
    expect(blownPose(-0.1, true).blade[2]).toBeGreaterThan(0);
    expect(blownPose(0.1, true).lean).toBeLessThan(-0.5);
    expect(blownPose(0.5, true).tuck).toBeGreaterThan(0.8);
    expect(blownPose(0.5, false).lean).toBeLessThan(-0.5);
    expect(blownPose(0.9, true).tuck).toBeLessThan(0.5);
  });
});

describe('walking in a manner', () => {
  it('holds the blade each its own way: low like a holster, hanging loose, over the shoulder', () => {
    const at = (m: Parameters<typeof mannerPose>[0], r = 0) => mannerPose(m, r).blade;
    expect(at('cowboy')[1]).toBeLessThan(-0.4);
    expect(at('strut')[1]).toBeGreaterThan(0.4);
    expect(at('prowl')[2]).toBeLessThan(-0.5);
    // The loose one's swings with the arm.
    expect(at('loose', 0.08)[2] - at('loose', 0.58)[2]).toBeGreaterThan(0.6);
  });

  it('turns the blade once round, every other round, back to where it was', () => {
    for (const m of ['strut', 'prowl'] as const) {
      expect(apart(mannerPose(m, 1.5).blade, mannerPose(m, 0.5).blade)).toBeGreaterThan(0.8);
      expect(apart(mannerPose(m, 1.99).blade, mannerPose(m, 2).blade)).toBeLessThan(0.05);
    }
  });
});

describe('kicks', () => {
  const KICKS = ids.filter(isKick);

  it('put the foot out at the height of a chest as they land, the leg long, and down again after', () => {
    expect(KICKS).toEqual(['kick', 'roundhouse', 'axe', 'heel', 'flykick']);
    for (const id of KICKS) {
      const [right, up, ahead, on] = movePose(id, 0).kick ?? [0, 0, 0, 0];
      expect(on, id).toBe(1);
      expect(up, id).toBeGreaterThan(0.1);
      expect(Math.hypot(right, up, ahead), id).toBeGreaterThan(0.9);
      expect(movePose(id, -MOVES[id].hit).kick?.[3] ?? 0, id).toBeLessThan(0.05);
      expect(movePose(id, settled(id)).kick?.[3] ?? 0, id).toBe(0);
    }
  });

  it('go side on, the body tipped away from the leg, in the side kicks and the roundhouse', () => {
    for (const id of ['kick', 'roundhouse', 'flykick'] as const) {
      const { kick, turn, side } = movePose(id, 0);
      expect(kick?.[0], id).toBeGreaterThan(0.7);
      expect(turn, id).toBeLessThan(-1.3);
      expect(side, id).toBeLessThan(-0.6);
    }
  });

  it('stay out there for a moment, to be seen', () => {
    for (const id of ['kick', 'heel'] as const) {
      const [a, b] = [movePose(id, 0).kick, movePose(id, 0.14).kick];
      for (const n of [0, 1, 2])
        expect(Math.abs((a?.[n] ?? 9) - (b?.[n] ?? 0)), id).toBeLessThan(0.1);
    }
  });

  it('bring the axe kick down from over the head', () => {
    expect(movePose('axe', -0.1).kick?.[1]).toBeGreaterThan(0.85);
    expect(movePose('axe', 0.08).kick?.[1]).toBeLessThan(0);
  });

  it('turn the back to them first in one of them', () => {
    const { kick, turn } = movePose('heel', 0);
    expect(kick?.[2]).toBeLessThan(-0.8);
    expect(turn).toBeCloseTo(Math.PI, 0);
  });

  it('are the only moves that land with a foot', () => {
    for (const id of ids.filter((i) => !isKick(i)))
      expect(movePose(id, 0).kick?.[3] ?? 0, id).toBe(0);
  });
});

describe('the front flip', () => {
  it('is open, one leg ahead of the other, and stays open into the cut out of it', () => {
    expect(FLIPS[0].tuck).toBeLessThan(0.3);
    expect(FLIPS[0].kick?.[2]).toBeGreaterThan(0.5);
    for (let t = -MOVES.wheel.hit; t < 0; t += 0.05)
      expect(movePose('wheel', t).tuck).toBeLessThan(0.5);
    // It takes up where the flip was.
    expect(movePose('wheel', -MOVES.wheel.hit).hilt).toEqual(FLIPS[0].hilt);
  });
});
