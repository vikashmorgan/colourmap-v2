import { describe, expect, it } from 'vitest';
import { CANYON_TRACK, RALLY_TRACK, raceFloor, TRACKS } from './race-track';
import { PASSAGE } from './space-canyon-land';
import { RACERS } from './space-rally';
import { RALLY_PACE } from './space-rally-ship';

describe('the two race tracks', () => {
  it.each(Object.values(TRACKS))('$name: gates lie on the loop, rivals are known', (t) => {
    expect(TRACKS[t.id]).toBe(t);
    expect(t.rivals).toHaveLength(t.id === 'canyon' ? 6 : 3);
    // A place on the grid for each and for you; in the canyon one stands in for whom you race as.
    expect(t.lanes).toHaveLength(t.id === 'canyon' ? 6 : 4);
    for (const id of t.rivals) expect(RACERS[id].pace).toBeGreaterThan(100);
    for (const g of t.gates) {
      const at = t.on(g.x, g.z);
      expect(Math.abs(at.off)).toBeLessThan(1);
      const p = t.at(g.s);
      expect(Math.hypot(p.x - g.x, p.z - g.z)).toBeLessThan(1);
    }
  });

  it('are far from each other, and one floor serves both', () => {
    const [r, c] = [RALLY_TRACK.gates[0], CANYON_TRACK.gates[0]];
    expect(raceFloor(r.x, r.z)).toBe(RALLY_TRACK.floor(r.x, r.z));
    expect(raceFloor(c.x, c.z)).toBe(CANYON_TRACK.floor(c.x, c.z));
    expect(CANYON_TRACK.floor(r.x, r.z)).toBe(0);
  });

  it('the canyon has walls all along, the rally only its two wrecks to go round', () => {
    const at = RALLY_TRACK.at(1500);
    expect(RALLY_TRACK.hold?.(at.x, at.z, 3, RALLY_TRACK.floor(at.x, at.z))).toBeNull();
    expect(RALLY_TRACK.line?.(1500, 12)).toBeCloseTo(12);
    // To the right of the first wreck.
    expect(RALLY_TRACK.line?.(3000, -20)).toBeGreaterThan(10);
    expect(CANYON_TRACK.line?.(2100, 0)).not.toBe(0);
    expect(RALLY_TRACK.solids(0).length).toBeGreaterThan(0);
    expect(CANYON_TRACK.solids(0)).toEqual([]);
  });
});

it('rounds the floor only in the canyon’s sandy passage, and warns of the storm in both', () => {
  expect(RALLY_TRACK.trough).toBeUndefined();
  expect(CANYON_TRACK.trough?.((PASSAGE.from + PASSAGE.to) / 2)).toBe(1);
  expect(CANYON_TRACK.trough?.(2000)).toBe(0);
  expect(RALLY_TRACK.last).toBeTruthy();
  expect(CANYON_TRACK.last).toBeTruthy();
});

it('is calmer than it was in both, and calmest between the canyon’s walls', () => {
  expect(RALLY_TRACK.pace).toBe(RALLY_PACE);
  expect(RALLY_PACE).toBeLessThan(0.9);
  expect(CANYON_TRACK.pace).toBeLessThan(RALLY_PACE);
});
