import { beforeAll, describe, expect, it, vi } from 'vitest';
import { away, COMES_IN, HALL, HIS, SIZE, STANDING, TABLES } from '@/lib/art/mafia-restaurant';
import { Family, GUESTS, WATCH } from './guests';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

describe('who eats there', () => {
  it('sits on the chairs, the Boss with his back to the wall', () => {
    const boss = GUESTS.filter((g) => g.who === 'boss');
    expect(boss).toHaveLength(1);
    expect(boss[0].at[1]).toBeLessThan(HIS.z);
    const sitting = GUESTS.filter((g) => g.seat !== null);
    for (const g of sitting) {
      const d = [HIS, ...TABLES].map((t) => Math.hypot(g.at[0] - t.x, g.at[1] - t.z) - away(t));
      expect(Math.min(...d.map(Math.abs))).toBeLessThan(1e-6);
    }
    for (const g of GUESTS) {
      expect(Math.abs(g.at[0])).toBeLessThan(HALL.half);
      expect(g.at[1]).toBeGreaterThan(HALL.from);
    }
  });

  it('leaves the chair across from the Boss for you', () => {
    for (const g of GUESTS)
      expect(Math.hypot(g.at[0] - HIS.x, g.at[1] - (HIS.z + away(HIS)))).toBeGreaterThan(0.8);
  });

  it('has bodyguards on their feet, clear of the tables, one of them where you come in', () => {
    for (const w of WATCH) {
      expect(STANDING).toContain(w.at);
      for (const t of [HIS, ...TABLES])
        expect(Math.hypot(w.at[0] - t.x, w.at[1] - t.z)).toBeGreaterThan(t.r + 0.4);
    }
    const [x, z] = WATCH[0].at;
    expect(Math.hypot(x - COMES_IN.x / SIZE, z - COMES_IN.z / SIZE)).toBeLessThan(3);
    expect(WATCH[0].spare).toBeUndefined();
  });

  describe('on a phone', () => {
    let few: Family;
    beforeAll(() => {
      few = new Family(null, 0.4, 'few');
    });

    it('is a smaller company, with the Boss and the one with the gun', () => {
      expect(few.seats).toHaveLength(
        GUESTS.filter((g) => !g.spare).length + 1 + WATCH.filter((g) => !g.spare).length,
      );
      expect(few.seats.length).toBeLessThan(GUESTS.length);
    });

    it('has a bookkeeper who writes: his hand goes along the line, the pencil with it', () => {
      const nr = GUESTS.filter((g) => !g.spare).findIndex((g) => g.who === 'bookkeeper');
      const him = few.seats[nr];
      const pencil = him.children.at(-1) as (typeof him.children)[0];
      const at = (t: number) => {
        few.update(t);
        return pencil.position.clone();
      };
      const [start, end] = [at(0.1), at(2.3)];
      expect(end.x).toBeLessThan(start.x - 0.08);
      expect(end.y).toBeCloseTo(start.y, 2);
      expect(at(22.8).y).toBeGreaterThan(start.y + 0.03);
    });

    it('breathes: heads move a little and never turn far', () => {
      const turns = () => {
        const out: number[] = [];
        // The bodyguards do more than breathe: bodyguards.test.ts.
        const guests = few.seats.slice(0, -WATCH.filter((g) => !g.spare).length);
        for (const s of guests) s.traverse((o) => out.push(...o.quaternion.toArray()));
        return out;
      };
      few.update(0);
      const a = turns();
      few.update(3);
      const far = turns().map((v, i) => Math.abs(v - a[i]));
      expect(Math.max(...far)).toBeGreaterThan(0.001);
      expect(Math.max(...far)).toBeLessThan(0.3);
    });
  });
});
