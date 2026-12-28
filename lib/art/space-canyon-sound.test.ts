import { describe, expect, it } from 'vitest';
import { CAVE, HALL } from './space-canyon-land';
import { ALARM, MineSound } from './space-canyon-sound';

/** Rides from one place to another and gives everything heard, with when. */
function ride(m: MineSound, from: number, to: number, speed = 90) {
  const out: { kind: string; t: number; s: number; gain?: number }[] = [];
  const dt = 1 / 30;
  for (let t = 0; from + t * speed < to; t += dt) {
    const s = from + t * speed;
    for (const c of m.step(s, dt)) out.push({ kind: c.kind, t, s, gain: c.gain });
  }
  return out;
}
const chances = () => {
  let i = 0;
  return () => (++i * 0.618) % 1;
};

describe('what you hear in the mine', () => {
  it('is silent out in the canyon and everywhere else', () => {
    const m = new MineSound(chances());
    expect(ride(m, 200, CAVE.from - 20)).toEqual([]);
    for (let i = 0; i < 200; i++) expect(m.step(null, 0.1)).toEqual([]);
  });

  it('drips, creaks under the frames, rattles under the buckets and picks near the miners', () => {
    const all = ride(new MineSound(chances()), CAVE.from, CAVE.to, 40);
    const kinds = new Set(all.map((c) => c.kind));
    expect(kinds).toEqual(new Set(['drip', 'creak', 'chain', 'pick', 'siren', 'blast']));
    for (const c of all) expect(c.gain).toBeLessThan(0.8);
    const hall = all.filter((c) => c.s > HALL.from + 90 && c.s < HALL.to - 90);
    expect(new Set(hall.map((c) => c.kind))).toEqual(new Set(['drip']));
  });

  it('sounds the siren once each time through, and then the blast', () => {
    const m = new MineSound(chances());
    for (let lap = 0; lap < 2; lap++) {
      const all = ride(m, CAVE.from - 100, CAVE.to);
      const [siren, ...more] = all.filter((c) => c.kind === 'siren');
      const [blast, ...others] = all.filter((c) => c.kind === 'blast');
      expect([more.length, others.length]).toEqual([0, 0]);
      expect(siren.s).toBeGreaterThanOrEqual(ALARM.s);
      expect(blast.t - siren.t).toBeCloseTo(ALARM.blast, 0);
    }
  });

  it('holds the blast back when you have left meanwhile', () => {
    const m = new MineSound(chances());
    ride(m, ALARM.s - 30, ALARM.s + 10);
    const heard = Array.from({ length: 100 }, () => m.step(null, 0.1)).flat();
    expect(heard).toEqual([]);
  });

  it('sounds no siren when you are only set down past it', () => {
    const m = new MineSound(chances());
    m.step(CAVE.from, 0.03);
    const kinds = m.step(ALARM.s + 200, 0.03).map((c) => c.kind);
    expect(kinds).not.toContain('siren');
  });
});
