import { describe, expect, it } from 'vitest';
import { inTown, SHIP_HALL, TOWNS, type TownSide } from './faction-towns';
import { DOMES, RING, ringAt } from './rebel-plan';
import { DUNES_END, duneAt, levelAt, shoreAt } from './town-dunes';

const around = (side: TownSide, d: number) => {
  const { x, z } = TOWNS[side].at;
  return Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    return duneAt(side, x + Math.cos(a) * d, z + Math.sin(a) * d);
  });
};

describe('the dunes round a town', () => {
  it.each([
    ['rebel', [0, 40]],
    ['pirate', [0, 40, 90, 125]],
  ] as const)('leaves the %s town level', (side, far) => {
    for (const d of far) expect(Math.max(...around(side, d))).toBe(0);
    expect(levelAt(side, TOWNS[side].at.x, TOWNS[side].at.z)).toBe(1);
  });

  it('blows sand up against the Rebels’ wall, and in a hill under their fallen dome', () => {
    const at = (r: number, deg: number) =>
      duneAt('rebel', ...inTown(TOWNS.rebel.at, ...ringAt(r, deg)));
    expect(at(RING.wall + 5, 270)).toBeGreaterThan(1.5);
    expect(duneAt('rebel', ...inTown(TOWNS.rebel.at, ...DOMES[0].at))).toBeCloseTo(DOMES[0].hill);
  });

  it.each([
    'rebel',
    'pirate',
  ] as const)('raises them well over your head round the %s town', (side) => {
    const { r } = TOWNS[side].at;
    const all = [r + 70, r + 110, r + 160].flatMap((d) => around(side, d));
    expect(Math.max(...all)).toBeGreaterThan(9);
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
  });

  it('keeps the sand level under the hall of the Rebels’ ship, out past the town', () => {
    const [x, z] = inTown(TOWNS.rebel.at, SHIP_HALL.x + SHIP_HALL.r, SHIP_HALL.z);
    expect(levelAt('rebel', x, z)).toBe(1);
    expect(duneAt('rebel', x, z)).toBe(0);
  });

  it('dies away far out, where the sand is only painted', () => {
    expect(Math.max(...around('rebel', DUNES_END + 10))).toBe(0);
  });

  it('keeps the shore of a lake level too', () => {
    const { x, z } = TOWNS.pirate.at;
    const lake = { x: x + 600, z, r: 200 };
    expect(levelAt('pirate', x + 600, z, lake)).toBe(1);
    expect(levelAt('pirate', x + 600, z)).toBe(0);
  });

  it('treads the banks of the lake level by the town, and leaves them wild farther off', () => {
    const { x, z, r } = TOWNS.pirate.at;
    expect(shoreAt('pirate', x + 40, z, 4)).toBeCloseTo(0.25);
    expect(shoreAt('pirate', x + 40, z, 0.8)).toBeCloseTo(0.25);
    expect(shoreAt('pirate', x + r + 200, z, 4)).toBeCloseTo(4);
  });
});
