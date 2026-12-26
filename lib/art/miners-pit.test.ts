import { describe, expect, it } from 'vitest';
import { CAMERA_ROOM, FLOOR_R, KERB } from './duel-arenas';
import {
  BOX,
  bays,
  byBox,
  chance,
  clearOfWay,
  crowd,
  inBox,
  LOW_STEPS,
  MARKET,
  rowAt,
  SEATS,
  SHAFT,
  TUNNEL,
  WAY,
} from './miners-pit';

describe('the miners’ pit', () => {
  it('rises in rows from the ring to the market, with room for the camera in front', () => {
    for (const s of LOW_STEPS) {
      expect(s.r).toBeGreaterThan(FLOOR_R);
      expect(s.y).toBeLessThan(KERB);
    }
    expect(rowAt(0).r).toBeGreaterThan(CAMERA_ROOM.r);
    for (let k = 1; k < SEATS.rows; k++) {
      expect(rowAt(k).r).toBeGreaterThan(rowAt(k - 1).r);
      expect(rowAt(k).y).toBeGreaterThan(rowAt(k - 1).y);
    }
    expect(MARKET.r).toBeGreaterThan(rowAt(SEATS.rows - 1).r);
    expect(MARKET.back).toBeLessThan(SHAFT.r);
  });

  it('leaves a way open to the tunnel and to the slot, wide enough for both', () => {
    expect(WAY * 2).toBeGreaterThan(TUNNEL.wide);
    expect(WAY).toBeGreaterThan(SHAFT.slot);
    expect(TUNNEL.railsStop).toBeGreaterThan(FLOOR_R);
    expect(Math.sin(clearOfWay(30)) * 30).toBeCloseTo(WAY);
    expect(clearOfWay(1)).toBeCloseTo(Math.PI / 2);
    const half = (Math.PI / MARKET.bays) * MARKET.r;
    for (const b of bays()) {
      expect(Math.abs(Math.cos(b.a)) * MARKET.r).toBeGreaterThan(WAY + half * 0.9);
    }
  });

  it('has the same stalls left and right, some of cloth and some of iron', () => {
    const all = bays();
    expect(new Set(all.map((b) => b.roof)).size).toBe(2);
    const left = all.filter((b) => Math.cos(b.a) < 0);
    const right = all.filter((b) => Math.cos(b.a) > 0);
    expect(left.length).toBe(right.length);
    const kinds = (l: typeof all) =>
      l
        .sort((p, q) => Math.sin(p.a) - Math.sin(q.a))
        .map((b) => `${b.roof}${b.open}${b.up}`)
        .join();
    expect(kinds(left)).toBe(kinds(right));
  });

  it('seats a crowd that faces the fight and stays out of the ways and the camera', () => {
    const all = crowd();
    expect(all.length).toBeGreaterThan(200);
    for (const { at, yaw } of all) {
      const r = Math.hypot(at[0], at[2]);
      expect(r).toBeGreaterThan(CAMERA_ROOM.r + 0.4);
      expect(Math.abs(at[0])).toBeGreaterThan(WAY);
      expect(Math.sin(yaw) * at[0] + Math.cos(yaw) * at[2]).toBeCloseTo(-r);
    }
    expect(all.some((s) => s.lamp)).toBe(true);
    expect(crowd(0.5).length).toBeLessThan(all.length * 0.7);
  });

  it('draws the same pit every time', () => {
    expect(chance(3, 1)).toBe(chance(3, 1));
    expect(crowd()).toEqual(crowd());
  });
});

describe('the box of honour', () => {
  it('lies among the seats, clear of the ring, the camera and the way', () => {
    for (const x of [-BOX.wide / 2, BOX.wide / 2])
      for (const z of [0, BOX.deep]) {
        const [px, pz] = inBox(x, z);
        expect(Math.hypot(px, pz)).toBeGreaterThan(22);
        expect(Math.hypot(px, pz)).toBeLessThan(MARKET.r + 1.6);
        expect(Math.abs(px)).toBeGreaterThan(WAY);
      }
  });

  it('holds seven guests and nobody else', () => {
    const all = crowd();
    expect(all.filter((s) => s.guest)).toHaveLength(7);
    for (const s of all) expect(byBox(s.at[0], s.at[2])).toBe(s.guest);
  });
});
