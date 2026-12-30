import { describe, expect, it } from 'vitest';
import { DUNE_CACTI } from './mars-cacti';
import { FILM_TIME, type Film, WRECK } from './story';
import { CRASH, clearOf, from, HITS, shipAt, shotOf, wreckAt } from './story-film';

const floor = (x: number, z: number) => Math.sin(x / 90) * 6 + Math.cos(z / 70) * 5;
const seen = { you: [0, floor(0, 0), 0] as [number, number, number], yaw: 0.4, floor };

describe('the ship coming down', () => {
  it('ends where the wreck lies, and lies still', () => {
    const { pos, slide } = wreckAt(floor);
    expect(Math.hypot(pos[0] - WRECK.at[0], pos[2] - WRECK.at[1])).toBeLessThan(0.5);
    expect(slide).toBe(0);
    expect(shipAt(CRASH.still + 5, floor).pos).toEqual(pos);
  });

  it('never goes under the sand', () => {
    for (let t = 0; t < FILM_TIME.crash; t += 0.05) {
      const { pos } = shipAt(t, floor);
      expect(pos[1]).toBeGreaterThan(floor(pos[0], pos[2]));
    }
  });

  it('slows down as it slides', () => {
    const at = (t: number) => shipAt(t, floor).slide;
    expect(at(HITS[2] + 0.2)).toBeGreaterThan(at(CRASH.along + 0.5));
    expect(at(CRASH.along + 0.5)).toBeGreaterThan(at(CRASH.along + 2));
  });
});

describe('the crash', () => {
  const high = (t: number) => {
    const { pos } = shipAt(t, floor);
    return pos[1] - floor(pos[0], pos[2]);
  };
  it('comes down nose first, is thrown up again, and hits a second time', () => {
    expect(shipAt(CRASH.hit - 0.05, floor).pitch).toBeLessThan(-0.3);
    expect(high(CRASH.hit - 0.05)).toBeLessThan(4);
    expect(high((CRASH.hit + HITS[2]) / 2)).toBeGreaterThan(6);
    expect(high(HITS[2] + 0.01)).toBeLessThan(2);
  });

  it('is thrown right over by the rock', () => {
    const roll = (t: number) => shipAt(t, floor).roll;
    expect(roll(HITS[0]) - roll(CRASH.ground - 0.05)).toBeGreaterThan(5);
  });

  it('ends with its nose dug in, on its side', () => {
    const { pitch, roll, yaw } = wreckAt(floor);
    expect(pitch).toBeLessThan(-0.2);
    expect(roll).toBeGreaterThan(0.3);
    expect(yaw).not.toBeCloseTo(WRECK.yaw, 1);
  });

  it('takes its blows in order, before it lies still', () => {
    expect([...HITS].sort((a, b) => a - b)).toEqual(HITS);
    expect(HITS.at(-1)).toBeLessThan(CRASH.still);
  });
});

describe('the camera', () => {
  it('stands over the sand in every moment of every film, and looks somewhere else', () => {
    for (const [film, time] of Object.entries(FILM_TIME) as [Film, number][]) {
      for (const chief of [null, [2, floor(2, 3), 3] as [number, number, number]])
        for (let t = 0; t < Math.min(time, 30); t += 0.25) {
          const s = shotOf(film, t, { ...seen, chief });
          expect(s.at[1], `${film} at ${t}`).toBeGreaterThan(floor(s.at[0], s.at[2]) + 0.3);
          expect(Math.hypot(...s.at.map((v, i) => v - s.look[i]))).toBeGreaterThan(0.5);
          expect(s.fov).toBeGreaterThan(15);
          expect(s.fov).toBeLessThan(80);
        }
    }
  });
});

it('steps aside for a cactus right before the camera', () => {
  const [c] = DUNE_CACTI;
  // You stand so that the camera would be inside it.
  const [x, z] = from([c.x, c.z], 0.5, -19);
  const by = clearOf([x, z], 0.5);
  expect(by).not.toBe(0);
  const eye = from([x, z], 0.5 + by, 19);
  expect(Math.hypot(eye[0] - c.x, eye[1] - c.z)).toBeGreaterThan(3);
});

it('finds a place ahead of another and to its left', () => {
  expect(from([1, 2], 0, 5)).toEqual([1, 7]);
  const [x, z] = from([0, 0], 0, 0, 3);
  expect([x, Math.abs(z)]).toEqual([3, 0]);
});
