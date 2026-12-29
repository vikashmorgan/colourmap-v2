import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STRINGS } from './guitars';
import { PEARLS } from './horn';
import { MUSICIANS, type Musician, musician, type Player } from './players';

const men = Object.fromEntries(MUSICIANS.map((w) => [w, musician(w, null, 0.4)])) as Record<
  Musician,
  Player
>;
/** Where a fingertip is, in the space of the instrument. */
const tip = (man: Player, hand: 0 | 1, i: number) => man.hands[hand].tip(i);

describe('the three musicians', () => {
  it('are whole and light enough for a phone', () => {
    for (const who of MUSICIANS) {
      let n = 0;
      men[who].group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const at = o.geometry.getAttribute('position');
        n += (o.geometry.index?.count ?? at.count) / 3;
        for (let i = 0; i < at.count; i += 97)
          expect(Number.isFinite(at.getX(i) + at.getY(i) + at.getZ(i)), who).toBe(true);
      });
      expect(n, who).toBeGreaterThan(20000);
      expect(n, who).toBeLessThan(260000);
    }
  });

  it('gives the horn to one and a guitar to each of the others', () => {
    expect(men.solace.horn).not.toBeNull();
    expect(men.solace.guitar).toBeNull();
    for (const who of ['delta', 'afro'] as const) {
      expect(men[who].guitar?.strings).toHaveLength(6);
      expect(men[who].horn).toBeNull();
    }
  });

  it('keeps his fingers on the keys, however he moves', () => {
    for (const t of [0, 1.7, 4.2])
      for (const level of [0, 1]) {
        men.solace.play({ t, level, keys: [1, 1, 1, 1, 1, 1] });
        expect(tip(men.solace, 0, 1).distanceTo(PEARLS[1])).toBeLessThan(0.02);
        expect(tip(men.solace, 1, 1).distanceTo(PEARLS[4])).toBeLessThan(0.02);
      }
  });

  it('lifts only the finger whose key is up', () => {
    men.solace.play({ t: 1, keys: [1, 1, 1, 1, 1, 1] });
    const down = [0, 1, 2].map((i) => tip(men.solace, 0, i).clone());
    men.solace.play({ t: 1, keys: [1, 0, 1, 1, 1, 1] });
    const moved = [0, 1, 2].map((i) => tip(men.solace, 0, i).distanceTo(down[i]));
    expect(moved[1]).toBeGreaterThan(0.004);
    expect(moved[0]).toBeLessThan(1e-6);
    expect(moved[2]).toBeLessThan(1e-6);
  });

  it('puts the guitarists on the strings, and further along the neck for a higher fret', () => {
    for (const who of ['delta', 'afro'] as const) {
      const at = [2, 9].map((fret) => {
        men[who].play({ t: 1, fret });
        const p = tip(men[who], 0, 1).clone();
        expect(Math.abs(p.z - STRINGS), who).toBeLessThan(0.02);
        return p.x;
      });
      expect(at[0]).toBeGreaterThan(at[1] + 0.05);
    }
  });

  it('strums across the strings', () => {
    const y = [-1, 1].map((strum) => {
      men.afro.play({ t: 1, strum });
      return tip(men.afro, 1, 0).y;
    });
    expect(y[0] - y[1]).toBeGreaterThan(0.03);
  });

  it('glows in the bell when it is loud', () => {
    men.solace.play({ t: 1, level: 0.8 });
    expect(men.solace.horn?.glow.value).toBeCloseTo(0.8);
  });
});
