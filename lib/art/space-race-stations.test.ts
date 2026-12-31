import { describe, expect, it } from 'vitest';
import { TRACKS } from './race-track';
import { MARS_GROUND } from './space';
import {
  besideCanyon,
  CANYON_START,
  canyonEdge,
  canyonProfile,
  inPits,
  onCanyon,
  outOfPits,
  PITS,
} from './space-canyon-land';
import { fansAt, GROUNDS } from './space-race-fans';
import { onTrack } from './space-race-opening';
import {
  BIKE,
  DECK,
  fromLine,
  groundOf,
  inStation,
  liftAt,
  PLOT,
  pitOf,
  ROUND,
  roundAt,
  STAGES,
  STATIONS,
  TALKER,
  TEAM_IDS,
  TEAM_NAMES,
} from './space-race-stations';

const far = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((v, i) => v - b[i]));

describe('the stations of the racing teams', () => {
  it('are one for each team, three on each side, with a name', () => {
    expect(STATIONS.map((s) => s.id).sort()).toEqual([...TEAM_IDS].sort());
    for (const side of [1, -1]) expect(STATIONS.filter((s) => s.side === side)).toHaveLength(3);
    expect(new Set(Object.values(TEAM_NAMES)).size).toBe(6);
  });

  it('stand beside the grid, each on its own ground', () => {
    for (const a of STATIONS) {
      expect(a.along + PLOT.wide / 2).toBeLessThan(0);
      for (const b of STATIONS)
        if (a !== b && a.side === b.side)
          expect(Math.abs(a.along - b.along)).toBeGreaterThan(PLOT.wide);
    }
  });

  it('have level ground, and nothing wild on it', () => {
    for (const { along, side } of STATIONS) {
      const at = (x: number, z: number) =>
        canyonProfile(CANYON_START + along + z, side * (PLOT.off + x));
      for (const x of [-10, 0, 10])
        for (const z of [-11, 0, 11]) {
          expect(Math.abs(at(x, z) - at(0, 0)), `${along} ${side}`).toBeLessThan(DECK.up);
          expect(inPits(CANYON_START + along + z, side * (PLOT.off + x))).toBe(true);
        }
    }
    expect(inPits(CANYON_START - 50, 10)).toBe(false);
    expect(inPits(CANYON_START + 200, 60)).toBe(false);
  });

  it('are out of reach of whoever races, who still has the whole grid', () => {
    const front = PLOT.off - PLOT.deep / 2;
    for (const { along } of STATIONS) {
      expect(canyonEdge(CANYON_START + along)).toBeCloseTo(PITS.edge, 3);
      expect(PITS.edge).toBeLessThan(front);
      expect(PITS.edge).toBeGreaterThan(Math.max(...TRACKS.canyon.lanes.map(Math.abs)) + 10);
    }
  });

  it('turn a ship that roams there, unless it is over the roofs', () => {
    const at = (off: number, up: number) => {
      const s = CANYON_START - 50;
      const [x, z] = besideCanyon(s, off);
      return outOfPits([x, canyonProfile(s, off) + up, z]);
    };
    expect(at(20, 6)).toBeNull();
    const [x, , z] = at(62, 6) ?? [0, 0, 0];
    expect(onCanyon(x, z).off).toBeLessThan(PITS.edge);
    expect(onCanyon(x, z).off).toBeGreaterThan(PITS.edge - 2);
    expect(at(62, 60)).toBeNull();
  });

  it('are never hidden behind fans at their ramp once the riders are gone', () => {
    const { doors } = GROUNDS.canyon;
    expect(doors).toHaveLength(6);
    for (const f of fansAt('canyon'))
      for (const d of doors)
        if (Math.sign(f.back[1]) === d.side)
          expect(Math.abs(f.back[0] - d.along)).toBeGreaterThanOrEqual(DECK.broad / 2 + 1);
  });

  it('tells the same place from the line as out on the planet', () => {
    for (const id of TEAM_IDS)
      for (const spot of [BIKE.at, TALKER.at]) {
        const [x, y, z] = inStation(id, spot);
        const told = onTrack(TRACKS.canyon, fromLine(id, spot));
        expect(far([x, y + MARS_GROUND, z], told), id).toBeLessThan(0.7);
      }
  });

  it('say where the bike floats and who talks to you, its nose toward the way', () => {
    for (const id of TEAM_IDS) {
      const { bike, talker } = pitOf(id);
      expect(far(bike.at, talker.at)).toBeGreaterThan(2);
      expect(far(bike.at, talker.at)).toBeLessThan(3.5);
      const [gx, , gz] = groundOf(STATIONS.find((s) => s.id === id) ?? STATIONS[0]).at;
      const nose = [bike.at[0] + 3 * Math.sin(bike.yaw), bike.at[2] + 3 * Math.cos(bike.yaw)];
      expect(far([gx, gz], nose)).toBeGreaterThan(far([gx, gz], [bike.at[0], bike.at[2]]));
    }
  });
});

describe('the round stage of the aliens', () => {
  const { wide, step } = STAGES.aliens ?? { wide: [], step: 0 };

  it('has three steps, each narrower than the one below, inside their floor', () => {
    expect(wide).toHaveLength(3);
    expect([...wide].sort((a, b) => b - a)).toEqual(wide);
    expect(wide[0]).toBeLessThan(BIKE.at[0] + PLOT.deep / 2);
  });

  it('lifts the bike and who talks to you onto its top, and nobody beside it', () => {
    const { bike, talker } = pitOf('aliens');
    for (const [now, at] of [
      [bike.at, BIKE.at],
      [talker.at, TALKER.at],
    ] as const)
      expect(now[1] - inStation('aliens', at)[1]).toBeCloseTo(3 * step);
    expect(liftAt('aliens', BIKE.at[0], wide[0] - 0.1)).toBeCloseTo(step);
    expect(liftAt('aliens', BIKE.at[0], wide[0] + 0.1)).toBe(0);
    expect(liftAt('miners', BIKE.at[0], BIKE.at[2])).toBe(0);
  });
});

describe('the round of the Professor', () => {
  const end = ROUND.times[4];

  it('begins and ends where he talks to you', () => {
    for (const t of [0, end - 0.01, end])
      expect(far(roundAt(t).at, [TALKER.at[0], TALKER.at[2]])).toBeLessThan(0.15);
  });

  it('takes him to the nose of the bike and back, at a walk, never through it', () => {
    let was = roundAt(0);
    let most = 0;
    for (let t = 0; t < end; t += 1 / 30) {
      const now = roundAt(t);
      expect(far(now.at, was.at) * 30, `${t}`).toBeLessThan(2.4);
      expect(Math.abs(Math.sin((now.yaw - was.yaw) / 2)), `${t}`).toBeLessThan(0.1);
      expect(far(now.at, [BIKE.at[0], BIKE.at[2]])).toBeGreaterThan(2.2);
      most = Math.max(most, far(now.at, roundAt(0).at));
      was = now;
    }
    expect(most).toBeGreaterThan(3);
  });

  it('looks at the bike whenever he stands', () => {
    for (const t of [0, ROUND.times[1] + 2]) {
      const { at, yaw, pace } = roundAt(t);
      expect(pace).toBe(0);
      expect(
        Math.sin(yaw) * (BIKE.at[0] - at[0]) + Math.cos(yaw) * (BIKE.at[2] - at[1]),
      ).toBeCloseTo(far(at, [BIKE.at[0], BIKE.at[2]]), 5);
    }
  });
});
