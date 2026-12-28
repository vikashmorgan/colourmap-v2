import { expect, it } from 'vitest';
import { FRAME_RUNS, FRAMES, nextFrame, orderAt, underSky } from './space-canyon-frames';
import { CAVE, HALL, SKYLIGHTS } from './space-canyon-land';

it('stands frames of steel and of timber in the cave, and none in the yellow hall', () => {
  expect(new Set(FRAMES.map((f) => f.kind))).toEqual(new Set(['steel', 'timber']));
  for (const f of FRAMES) {
    expect(f.s).toBeGreaterThan(CAVE.from);
    expect(f.s).toBeLessThan(CAVE.to);
    expect(f.s < HALL.from || f.s > HALL.to).toBe(true);
    // None is straight across.
    expect(Math.abs(f.skew)).toBeGreaterThan(0.5);
  }
  const broken = FRAMES.filter((f) => f.broken).length;
  expect(broken).toBeGreaterThan(0);
  expect(broken).toBeLessThan(FRAMES.length / 8);
});

it('ties each frame to the next only where they stand close', () => {
  FRAMES.forEach((f, i) => {
    const n = nextFrame(i);
    if (n) expect(n.s - f.s).toBeLessThan(20);
  });
  expect(FRAMES.filter((_, i) => nextFrame(i)).length).toBeGreaterThan(20);
  expect(nextFrame(FRAMES.length - 1)).toBeNull();
});

it('keeps the lights in line where the frames are, and loose where they end', () => {
  const [steel, timber, few, out] = FRAME_RUNS;
  for (const s of [steel.from, 3400, (steel.to + timber.from) / 2, 3520, out.from + 20])
    expect(orderAt(s)).toBeCloseTo(1);
  expect(orderAt(timber.to + 15)).toBe(0);
  expect(orderAt(few.from + 50)).toBe(0);
  expect(orderAt((HALL.from + HALL.to) / 2)).toBe(0);
});

it('knows the holes in the roof', () => {
  const h = SKYLIGHTS[0];
  expect(underSky(h.s, h.off)).toBe(true);
  expect(underSky(3400, 0)).toBe(false);
});
