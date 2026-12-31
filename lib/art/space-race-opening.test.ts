import { describe, expect, it } from 'vitest';
import { TRACKS } from './race-track';
import { MARS_GROUND } from './space';
import { PARADE } from './space-race-fans';
import {
  DRONE_CLEAR,
  droneAt,
  HANDOVER,
  lengthOf,
  onTrack,
  SHOTS,
  shotsFor,
} from './space-race-opening';
import { STATIONS, type TeamId } from './space-race-stations';
import { newRally, yourRacer } from './space-rally';

/** The order the film takes them in: left, right, left. */
const FILMED: TeamId[] = ['communist', 'aliens', 'miners', 'bikers', 'mafia', 'pirates'];
const inTurn = (a: TeamId, b: TeamId) => FILMED.indexOf(a) - FILMED.indexOf(b);
const IDS = ['canyon', 'rally'] as const;

describe('the film before a race on Mars', () => {
  it('starts with the race’s name from the air, shows the riders, and ends coming down behind you', () => {
    for (const id of IDS) {
      const shots = shotsFor(id, false);
      const between =
        id === 'canyon' ? [...STATIONS.map((s) => s.id).sort(inTurn), 'army', 'knee'] : ['crowd'];
      expect(shots.map((s) => s.id)).toEqual(['flight', 'above', ...between, 'riders', 'down']);
      expect(shots[0].says).toBe('race');
      expect(shots.find((s) => s.id === 'riders')?.says).toBe('riders');
      expect(lengthOf(shots)).toBeLessThan(id === 'canyon' ? 48 : 20);
    }
  });

  it('is short once you have seen it, and still shows the scene from above', () => {
    for (const id of IDS) {
      const shots = shotsFor(id, true);
      expect(shots.map((s) => s.id)).toEqual(['above', 'down']);
      expect(lengthOf(shots)).toBeLessThan(6);
    }
  });

  it('never flies into the ground, and moves smoothly within a shot', () => {
    for (const id of IDS) {
      const track = TRACKS[id];
      const shots = SHOTS[id];
      let was = droneAt(track, shots, 0);
      for (let t = 0; t < lengthOf(shots); t += 1 / 30) {
        const v = droneAt(track, shots, t);
        if (!v || !was) throw new Error(`no view at ${t}`);
        const floor = MARS_GROUND + track.floor(v.eye[0], v.eye[2]);
        expect(v.eye[1] - floor).toBeGreaterThanOrEqual(DRONE_CLEAR - 0.01);
        if (v.shot === was.shot) {
          const step = Math.hypot(...v.eye.map((n, i) => n - (was?.eye[i] ?? n)));
          expect(step).toBeLessThan(6);
        }
        was = v;
      }
    }
  });

  it('looks from high above the crowd, and does not fly through the flag bearers', () => {
    for (const id of IDS) {
      const by = Object.fromEntries(SHOTS[id].map((s) => [s.id, s]));
      for (const k of by.above.keys) expect(k.from[2]).toBeGreaterThan(80);
      for (const k of by.riders.keys)
        expect(k.from[0]).toBeLessThan(PARADE.along - PARADE.long - 2);
    }
  });

  it('keeps clear of everybody on the grid, and ends its close shot on you', () => {
    for (const id of IDS) {
      const track = TRACKS[id];
      const grid = newRally(track).racers;
      const shots = SHOTS[id].filter((s) => s.id === 'riders');
      for (let t = 0; t < lengthOf(shots); t += 0.05) {
        const eye = droneAt(track, shots, t)?.eye ?? [0, 0, 0];
        // Between them there is no room: it goes over their heads.
        for (const r of grid)
          expect(Math.hypot(...eye.map((n, i) => n - r.pos[i])), `${r.id} ${t}`).toBeGreaterThan(6);
      }
      const look = droneAt(track, shots, lengthOf(shots) - 0.01)?.look ?? [0, 0, 0];
      const you = yourRacer(newRally(track)).pos;
      expect(Math.hypot(you[0] - look[0], you[2] - look[2])).toBeLessThan(4);
    }
  });

  it('turns into the view you race with, and then is over', () => {
    const shots = SHOTS.rally;
    const end = lengthOf(shots);
    const home = (t: number) => droneAt(TRACKS.rally, shots, t)?.home;
    expect(home(1)).toBe(0);
    expect(home(end - HANDOVER - 0.1)).toBe(0);
    expect(home(end - 0.001)).toBeCloseTo(1, 3);
    expect(droneAt(TRACKS.rally, shots, end)).toBeNull();
  });

  it('counts places from the start line, left of the way', () => {
    const track = TRACKS.canyon;
    const g = track.gates[0];
    const [x, y, z] = onTrack(track, [0, 0, 5]);
    expect(Math.hypot(x - g.x, z - g.z)).toBeLessThan(1);
    expect(y).toBeCloseTo(MARS_GROUND + track.floor(x, z) + 5, 5);
    const left = onTrack(track, [0, 10, 0]);
    expect(track.on(left[0], left[2]).off).toBeCloseTo(10, 0);
  });
});
