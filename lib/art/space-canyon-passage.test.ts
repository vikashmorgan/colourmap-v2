import { expect, it } from 'vitest';
import { onCanyon, PASSAGE } from './space-canyon-land';
import {
  asSeen,
  CLOSED,
  LONG,
  landsAt,
  passageAt,
  sunSide,
  WINDOW,
  WINDOW_OUT,
  WINDOWS,
} from './space-canyon-passage';

const SUN: [number, number, number] = [0.5, 0.7, 0.51];

it('has windows all along it, apart from each other and inside its ends', () => {
  expect(WINDOWS.length).toBeGreaterThan(5);
  expect(WINDOW.every).toBeGreaterThan(WINDOW.r * 2);
  expect(WINDOWS[0]).toBeGreaterThan(WINDOW.r);
  expect(WINDOWS[WINDOWS.length - 1]).toBeLessThan(LONG - WINDOW.r);
  expect(Math.hypot(WINDOW_OUT, WINDOW.up)).toBeCloseTo(PASSAGE.radius);
});

it('is closed in the middle of its outer wall only, never where the sun comes in', () => {
  expect(CLOSED.side).toBe(-1);
  expect(CLOSED.from).toBeGreaterThan(0);
  expect(CLOSED.to).toBeLessThan(WINDOWS.length - 1);
});

it('finds places along the way', () => {
  const [x, , z] = passageAt(50, 12, 0);
  const at = onCanyon(x, z);
  expect(at.s).toBeCloseTo(PASSAGE.from + 50, 0);
  expect(at.off).toBeCloseTo(12, 0);
});

it('turns a direction without changing its length or its height', () => {
  const d = asSeen(80, SUN);
  expect(Math.hypot(...d)).toBeCloseTo(Math.hypot(...SUN));
  expect(d[1]).toBe(SUN[1]);
});

it('lets the sun in on one side, down across the tunnel', () => {
  const side = sunSide(SUN);
  const high = landsAt(LONG / 2, SUN, 10);
  const low = landsAt(LONG / 2, SUN, -4);
  expect(low.far).toBeGreaterThan(high.far);
  // Further down it has come further from its own wall.
  expect(low.left * side).toBeLessThan(high.left * side);
  expect(high.left * side).toBeLessThan(WINDOW_OUT);
});
