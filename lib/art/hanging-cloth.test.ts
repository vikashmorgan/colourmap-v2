import { describe, expect, it } from 'vitest';
import { carry, HangingCloth, type Limb, type Net } from './hanging-cloth';

const STILL = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** The wearer went `z` ahead: what stood still is now that much behind. */
const ahead = (z: number) => [...STILL.slice(0, 14), -z, 1];
/** A metre of cloth hanging down behind him, held at its top. */
const curtain = (o: Partial<Net> = {}): Net => {
  const [cols, rows] = [6, 11];
  const net: Net = { cols, rows, at: [], give: [], ...o };
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      // Seen from behind him it goes from his left to his right, so that it faces back.
      net.at.push(0.25 - i * 0.1, 1.5 - j * 0.1, -0.3);
      net.give.push(j ? 1 : 0);
    }
  return net;
};
const HEM = 6 * 10 + 3;
const calm = { wind: [0, 0, 0] as const, gravity: 9.8, limbs: [] as Limb[] };
const run = (c: HangingCloth, seconds: number, moved = STILL, weather = calm, dt = 1 / 60) => {
  const rest = Float32Array.from(curtain().at);
  for (let t = 0; t < seconds; t += dt) c.step(dt, rest, moved, weather);
};
const z = (c: HangingCloth) => c.at[HEM * 3 + 2];
const y = (c: HangingCloth) => c.at[HEM * 3 + 1];

describe('cloth that hangs', () => {
  it('hangs straight down in still air, held where it is sewn on, hardly longer than cut', () => {
    const c = new HangingCloth([curtain()]);
    run(c, 3);
    expect(c.at[0]).toBeCloseTo(0.25);
    expect(c.at[1]).toBeCloseTo(1.5);
    expect(z(c)).toBeCloseTo(-0.3, 1);
    expect(y(c)).toBeGreaterThan(0.4);
    expect(y(c)).toBeLessThan(0.52);
  });

  it('streams out behind when he runs, and swings back past him when he stops', () => {
    const c = new HangingCloth([curtain()]);
    run(c, 2, ahead(4 / 60));
    const streaming = z(c);
    expect(streaming).toBeLessThan(-0.6);
    let front = streaming;
    for (let i = 0; i < 60; i++) {
      run(c, 1 / 61);
      front = Math.max(front, z(c));
    }
    expect(front).toBeGreaterThan(-0.3);
    run(c, 6);
    expect(z(c)).toBeCloseTo(-0.3, 1);
  });

  it('flies further when it is light, and the wind moves it too', () => {
    const [heavy, light] = [1, 2.6].map((k) => {
      const c = new HangingCloth([curtain({ light: k })]);
      run(c, 2, STILL, { ...calm, wind: [0, 0, -3] as never });
      return z(c);
    });
    expect(heavy).toBeLessThan(-0.4);
    expect(light).toBeLessThan(heavy);
  });

  it('is pushed out by a leg and does not sink into the body', () => {
    const leg: Limb = [0, 1, -0.1, 0, 0.4, -0.28, 0.15];
    const c = new HangingCloth([curtain()]);
    run(c, 2, STILL, { ...calm, limbs: [leg] });
    expect(z(c)).toBeLessThan(-0.36);
    const kept = new HangingCloth([curtain({ inward: 0.05 })]);
    run(kept, 2, STILL, { ...calm, wind: [0, 0, 8] as never });
    expect(z(kept)).toBeLessThan(-0.24);
  });

  it('lies on the ground instead of going through it', () => {
    const c = new HangingCloth([curtain()]);
    const low = Float32Array.from(curtain().at).map((n, i) => (i % 3 === 1 ? n - 1 : n));
    for (let i = 0; i < 120; i++) c.step(1 / 60, low, STILL, calm);
    for (let i = 6; i < c.count; i++) expect(c.at[i * 3 + 1]).toBeGreaterThan(0.019);
  });

  it('is sewn together where two edges were cut along each other', () => {
    const [a, b] = [curtain(), curtain()];
    b.at = b.at.map((n, i) => (i % 3 === 0 ? n - 0.52 : n));
    const c = new HangingCloth([a, b]);
    const rest = Float32Array.from([...a.at, ...b.at]);
    for (let i = 0; i < 90; i++)
      c.step(1 / 60, rest, STILL, { ...calm, wind: [2, 0, i % 40 < 20 ? -5 : 5] });
    // The last thread of one, the first of the other, half way down.
    const [p, q] = [(5 * 6 + 5) * 3, (66 + 5 * 6) * 3];
    expect(Math.hypot(c.at[p] - c.at[q], c.at[p + 2] - c.at[q + 2])).toBeLessThan(0.08);
  });

  it('holds together through long frames and wild moves', () => {
    const c = new HangingCloth([curtain()], 3);
    for (let i = 0; i < 200; i++)
      run(c, 0.05, ahead(i % 7 < 3 ? 0.8 : -0.7), { ...calm, wind: [9, 0, -9] as never }, 0.1);
    expect(c.at.every((n) => Math.abs(n) < 4)).toBe(true);
  });

  it('tells how far each point hangs from its bones, and how its face has turned', () => {
    const c = new HangingCloth([curtain()]);
    const out = new Float32Array(c.count * 8);
    c.reset(Float32Array.from(curtain().at));
    c.write(out);
    expect([...out.slice(HEM * 8, HEM * 8 + 3)]).toEqual([0, 0, 0]);
    run(c, 2, ahead(4 / 60));
    c.write(out);
    const [dz, qx, qw] = [out[HEM * 8 + 2], out[HEM * 8 + 4], out[HEM * 8 + 7]];
    expect(dz).toBeCloseTo(z(c) + 0.3);
    // It lifts behind him: what faced back now looks up.
    expect(Math.abs(qx)).toBeGreaterThan(0.1);
    expect(Math.hypot(...out.slice(HEM * 8 + 4, HEM * 8 + 8))).toBeCloseTo(1);
    expect(qw).toBeGreaterThan(0);
  });

  it('does nothing in no time', () => {
    const c = new HangingCloth([curtain()]);
    run(c, 0.5);
    const was = [...c.at];
    c.step(0, Float32Array.from(curtain().at), ahead(1), calm);
    expect([...c.at]).toEqual(was);
  });
});

it('carries points through a matrix', () => {
  expect([...carry(Float32Array.from([1, 2, 3]), ahead(2))]).toEqual([1, 2, 1]);
});
