import { describe, expect, it } from 'vitest';

import { CREATURES, creatureById, strikePose } from './creatures';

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
