import { describe, expect, it } from 'vitest';
import {
  type Duel,
  type FoeKind,
  fighter,
  gapOf,
  newDuel,
  press,
  REST,
  stepDuel,
} from './blade-duel';
import { PEAK } from './radio-tower';
import {
  blowOf,
  GLAIVE,
  HAMMER,
  HATCH,
  keepAtTower,
  LAST_FIGHT,
  moodOf,
  onTop,
  RIFLE,
  SIZE,
  STORM,
  TOWER_FIGHT,
  TOWER_STAGES,
  towerFloor,
  towerShift,
  towerWon,
  VIEW,
  YARD,
} from './tower-fight';

const DT = 1 / 60;
const seeded = (seed = 7) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
/** One robot alone with you in the yard, `gap` metres off, looking at you. */
function face(kind: FoeKind, gap: number): Duel {
  const d = newDuel(1, seeded(), STORM, TOWER_FIGHT);
  d.stage = 1;
  d.wait = -1;
  const r = (YARD.in + YARD.out) / 2;
  d.you.pos = [r, 0];
  d.foes = [fighter(9, kind, [r, gap], Math.PI)];
  d.foes[0].wait = 0;
  d.turn = 0;
  return d;
}
const run = (d: Duel, s: number, each?: () => void) => {
  for (let t = 0; t < s; t += DT) {
    stepDuel(d, { ...REST }, DT);
    each?.();
  }
};

describe('the ground of the radio tower', () => {
  it('holds you on the path until the climbers are down, then opens the yard, then the gangway', () => {
    const yard: [number, number] = [0, (YARD.in + YARD.out) / 2];
    expect(keepAtTower(yard, 0)).not.toEqual(yard);
    expect(keepAtTower(yard, 1)).toEqual(yard);
    expect(Math.hypot(...keepAtTower([1, 0], 3))).toBeCloseTo(YARD.in);
    expect(keepAtTower(VIEW, 4)).not.toEqual(VIEW);
    expect(keepAtTower(VIEW, 5)).toEqual(VIEW);
  });

  it('stands the head of the tower high over the mountain, where the tower leans to', () => {
    expect(onTop(HATCH)).toBe(true);
    expect(towerFloor(HATCH)).toBeGreaterThan(PEAK.high + 75);
    expect(towerFloor(VIEW)).toBeGreaterThan(towerFloor(HATCH) + 2);
    expect(towerShift([0, 0])).toEqual([0, 0]);
    const [x, z] = towerShift(HATCH);
    expect(Math.hypot(HATCH[0] * SIZE + x, HATCH[1] * SIZE + z)).toBeLessThan(16);
  });
});

describe('the robots', () => {
  it('lets a lookout aim, then shoot a bolt that hurts, and that a step to the side avoids', () => {
    const hit = face('lookout', 9);
    const life = hit.you.life;
    run(hit, RIFLE.aim + 1.2);
    expect(hit.you.life).toBeLessThan(life);
    const miss = face('lookout', 9);
    let shot = false;
    run(miss, RIFLE.aim + 0.9, () => {
      shot ||= miss.hung.some((h) => h.by === 9);
      if (miss.foes[0].act === 'aim' && miss.foes[0].t > RIFLE.aim - 0.15) miss.you.pos[0] += 0.3;
    });
    expect(shot).toBe(true);
    expect(miss.you.life).toBe(life);
  });

  it('sends a climber through the air at you', () => {
    const d = face('climber', 6);
    let high = 0;
    run(d, 1.4, () => {
      high = Math.max(high, d.foes[0]?.y ?? 0);
    });
    expect(high).toBeGreaterThan(2);
    expect(gapOf(d.foes[0], d.you)).toBeLessThan(6);
  });

  it('keeps the furnace behind its shield, except after its hammer has come down', () => {
    const d = face('furnace', 2.5);
    d.foes[0].pushWait = 9;
    const seen = new Set<string>();
    run(d, HAMMER.time + 0.6, () => seen.add(d.foes[0].act));
    expect(seen).toContain('guard');
    expect(seen).toContain('snap');
    expect(blowOf('furnace')).toBe(HAMMER);
    expect(blowOf('operator')).toBe(GLAIVE);
  });

  it('gives the operator the storm and a climber each time it is driven back', () => {
    const d = face('operator', 6);
    d.stage = LAST_FIGHT;
    d.foes[0].phase = 2;
    d.foes[0].callWait = 0;
    let called = false;
    run(d, 1.5, () => {
      called ||= !!d.called && !d.called.mine;
    });
    expect(called).toBe(true);
    expect(d.foes.some((f) => f.kind === 'climber')).toBe(true);
  });

  it('warns before the storm strikes, and only inside the ring', () => {
    const from = { from: [0, 0] as [number, number], y: 0 };
    expect(STORM.touches([0, 0], 0.4, [0, 0], from)).toBe(false);
    expect(STORM.touches([0, 0], 0.8, [1, 0], from)).toBe(true);
    expect(STORM.touches([0, 0], 0.8, [STORM.r + 0.1, 0], from)).toBe(false);
  });
});

describe('the mission', () => {
  it.each([0, 1, 2, 3, 4, 5])('can be taken up at part %i, and walked on from there', (stage) => {
    const d = newDuel(stage, seeded(), STORM, TOWER_FIGHT);
    for (let t = 0; t < 40 && d.stage < stage; t += DT)
      stepDuel(d, { ...REST, y: 1, view: TOWER_FIGHT.way(d.you.pos, d.stage + 1) }, DT);
    expect(d.stage).toBe(stage);
  });

  it('goes from the path to the view, one fight after the other', () => {
    const d = newDuel(0, seeded(), STORM, TOWER_FIGHT);
    const names: string[] = [];
    let rose = false;
    let outWhileFighting = false;
    let beat = 0;
    for (let t = 0; t < 400 && d.over !== 'won'; t += DT) {
      d.you.life = 100;
      const foe = [...d.foes].sort((a, b) => gapOf(a, d.you) - gapOf(b, d.you))[0];
      const view = foe
        ? Math.atan2(foe.pos[0] - d.you.pos[0], foe.pos[1] - d.you.pos[1])
        : TOWER_FIGHT.way(d.you.pos, d.stage + 1);
      if (foe && gapOf(foe, d.you) < 3 && beat++ % 16 === 0) press(d, 'strike');
      stepDuel(d, { ...REST, y: foe && gapOf(foe, d.you) < 2 ? 0 : 1, view }, DT);
      for (const e of d.events) {
        if (e.type === 'stage' && e.name) names.push(e.name);
        if (e.type === 'rise') {
          rose = true;
          expect(towerWon(d)).toBe(true);
        }
      }
      const mood = moodOf(d);
      outWhileFighting ||= mood.out && mood.fighting;
    }
    expect(d.over).toBe('won');
    expect(names).toEqual(TOWER_STAGES.map((s) => s.name).filter(Boolean));
    expect(rose).toBe(true);
    expect(outWhileFighting).toBe(false);
    expect(moodOf(d)).toEqual({ fighting: false, won: true, out: true });
  });
});
