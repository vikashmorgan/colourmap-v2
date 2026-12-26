import { describe, expect, it } from 'vitest';
import { insideSolid } from './mars-city';
import { BEAT, beatAt, DUNE_KETTLES, eaglesAt, paceOf, SKY_KETTLES } from './mars-eagles';
import { newBattle } from './space';

const all = [...DUNE_KETTLES, ...SKY_KETTLES];

describe('the eagles over Mars', () => {
  it('go round in circles, always the way their beak points', () => {
    const [a, b] = [eaglesAt(all, 20), eaglesAt(all, 20.05)];
    const flat = all.flatMap((k) => k.eagles);
    a.forEach((e, i) => {
      const [dx, dz] = [b[i].x - e.x, b[i].z - e.z];
      const pace = Math.hypot(dx, dz) / 0.05;
      expect(Math.abs(pace - paceOf(flat[i].r))).toBeLessThan(1);
      expect((dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) / 0.05 / pace).toBeGreaterThan(0.99);
      // It leans in: with its left wing down it turns left, toward a larger angle.
      expect(Math.sign(e.bank)).toBe(Math.sign(b[i].yaw - e.yaw));
    });
  });

  it('come round to where they were, high over the sand', () => {
    const k = DUNE_KETTLES[0];
    const r = k.eagles[0].r;
    const round = (2 * Math.PI * r) / paceOf(r);
    const [a, b] = [eaglesAt([k], 0)[0], eaglesAt([k], round)[0]];
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(25);
    for (let t = 0; t < 120; t += 7)
      for (const e of eaglesAt(all, t)) expect(e.y - e.span / 2).toBeGreaterThan(35);
  });

  it('hold their wings still most of the time, with a few smooth beats now and then', () => {
    expect(beatAt(BEAT.last + 1)).toBe(0);
    expect(beatAt(-1)).toBe(0);
    let [high, low, jump, still] = [0, 0, 0, 0];
    for (let t = 0; t < BEAT.every; t += 0.02) {
      const w = beatAt(t);
      high = Math.max(high, w);
      low = Math.min(low, w);
      jump = Math.max(jump, Math.abs(beatAt(t + 0.02) - w));
      if (w === 0) still += 0.02;
    }
    expect(high).toBeGreaterThan(0.8);
    expect(low).toBeLessThan(-0.8);
    expect(jump).toBeLessThan(0.2);
    expect(still / BEAT.every).toBeGreaterThan(0.75);
  });

  it('never meet each other, or anything that stands on Mars', () => {
    const { city } = newBattle(1, { place: 'mars' });
    for (let t = 0; t < 90; t += 3) {
      const es = eaglesAt(all, t);
      es.forEach((e, i) => {
        const hit = city.filter((s) => insideSolid(s, [e.x, -320 + e.y, e.z], e.span / 2));
        expect(hit.map((s) => `${s.tag} at ${Math.round(e.x)}, ${Math.round(e.z)}`)).toEqual([]);
        for (const o of es.slice(i + 1))
          expect(Math.hypot(e.x - o.x, e.y - o.y, e.z - o.z)).toBeGreaterThan(12);
      });
    }
  });
});
