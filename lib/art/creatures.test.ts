import { describe, expect, it } from 'vitest';

import { CREATURES, CUTS, creatureById, SPIN_CUT, strikePose } from './creatures';

describe('CREATURES', () => {
  it('has three goblins and three lizardmen with unique ids', () => {
    expect(CREATURES.filter((c) => c.kind === 'goblin')).toHaveLength(3);
    expect(CREATURES.filter((c) => c.kind === 'lizard')).toHaveLength(3);
    expect(new Set(CREATURES.map((c) => c.id)).size).toBe(CREATURES.length);
  });

  it('makes lizardmen taller than goblins', () => {
    const tallestGoblin = Math.max(
      ...CREATURES.filter((c) => c.kind === 'goblin').map((c) => c.height),
    );
    for (const c of CREATURES.filter((x) => x.kind === 'lizard'))
      expect(c.height).toBeGreaterThan(tallestGoblin);
  });
});

describe('creatureById', () => {
  it('finds a creature by id', () => {
    expect(creatureById('vyss').name).toBe('Vyss');
  });

  it('falls back to the first creature for an unknown id', () => {
    expect(creatureById('nobody')).toBe(CREATURES[0]);
  });
});

describe('strikePose', () => {
  it('is at rest before and after a swing', () => {
    for (const k of ['shoulder', 'elbow', 'wrist', 'twist', 'crouch', 'lean'] as const) {
      expect(strikePose(0)[k]).toBeCloseTo(0);
      expect(strikePose(1)[k]).toBeCloseTo(0);
    }
  });

  it('raises the weapon high, then cuts forward and down, ending in front not behind', () => {
    const windUp = strikePose(0.4);
    const through = strikePose(0.8);
    expect(windUp.shoulder).toBeLessThan(-2);
    expect(windUp.lean).toBeLessThan(0);
    // Shoulder ends forward of hanging (negative) but far lower than overhead.
    expect(through.shoulder).toBeLessThan(0);
    expect(through.shoulder).toBeGreaterThan(windUp.shoulder + 1.2);
    expect(through.twist).toBeLessThan(0);
    expect(through.lean).toBeGreaterThan(0.2);
    // The blade turns from cocked back over the shoulder to in line with the reaching arm.
    expect(through.wrist).toBeGreaterThan(windUp.wrist);
  });

  it('snaps forward fast: most of the cut is done a quarter of the way through the swing', () => {
    const windUp = strikePose(0.4).shoulder;
    const through = strikePose(0.8).shoulder;
    const early = strikePose(0.5).shoulder;
    expect((early - windUp) / (through - windUp)).toBeGreaterThan(0.5);
  });

  it('never winds up again on the way back to rest', () => {
    const through = strikePose(0.8).shoulder;
    for (let s = 0.8; s <= 1; s += 0.02)
      expect(strikePose(s).shoulder).toBeGreaterThanOrEqual(through - 1e-9);
  });

  it('clamps strike outside 0..1', () => {
    expect(strikePose(-1)).toEqual(strikePose(0));
    expect(strikePose(2)).toEqual(strikePose(1));
  });
});

describe('combo cuts', () => {
  it('has five different cuts, each at rest before and after', () => {
    expect(CUTS).toHaveLength(5);
    const hits = new Set(CUTS.map((c) => JSON.stringify(c.hit)));
    expect(hits.size).toBe(5);
    for (let cut = 0; cut < 5; cut++)
      for (const k of ['shoulder', 'elbow', 'wrist', 'twist'] as const) {
        expect(strikePose(0, cut)[k]).toBeCloseTo(0);
        expect(strikePose(1, cut)[k]).toBeCloseTo(0);
      }
  });

  it('ends every cut with the blade out in front, never behind', () => {
    // Blade angle from straight ahead: shoulder + elbow + wrist over the ready stance (−1.25),
    // negative is up. Behind would be past straight up (below −π/2 − a little).
    for (let cut = 0; cut < 5; cut++) {
      const p = strikePose(0.8, cut);
      const blade = -0.35 + p.shoulder + (-0.9 + p.elbow) + p.wrist;
      expect(blade).toBeGreaterThan(-Math.PI / 2 - 0.9);
      expect(blade).toBeLessThan(1);
    }
  });

  it('finishes with a lunging thrust, the blade in line with the reaching arm', () => {
    const p = strikePose(0.8, 4);
    expect(p.lean).toBeGreaterThan(0.3);
    expect(Math.abs(-0.35 + p.shoulder + (-0.9 + p.elbow) + p.wrist)).toBeLessThan(0.6);
  });

  it('wraps the cut number and names the spinning cut', () => {
    expect(strikePose(0.6, 7)).toEqual(strikePose(0.6, 2));
    expect(strikePose(0.6, -1)).toEqual(strikePose(0.6, 4));
    expect(SPIN_CUT).toBeGreaterThan(0);
  });
});
