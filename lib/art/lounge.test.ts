import { describe, expect, it } from 'vitest';
import {
  ARCH,
  archesFar,
  LAMP,
  LAMP_MAP,
  lampPicture,
  nearestSolid,
  ROOM,
  roofAt,
  type Solid,
  SUN,
  SUN_MAP,
  sunPicture,
  TENT,
  tentAt,
  tornAt,
} from './lounge';

/** What the sun's picture says of a spot on the floor. */
const sunOn = (pic: Float32Array, x: number, z: number) => {
  const at = (v: number) => Math.floor((v / SUN_MAP.wide + 0.5) * SUN_MAP.n);
  const i = (at(z) * SUN_MAP.n + at(x)) * 2;
  return { light: pic[i], stops: pic[i + 1] };
};

describe('the lounge’s tent', () => {
  it('hangs from its ring down to the wall', () => {
    expect(tentAt(TENT.ring, 0)).toBeCloseTo(TENT.high);
    expect(tentAt(TENT.out, 0)).toBeCloseTo(TENT.low);
    for (let r = 2; r < TENT.out; r += 0.5) expect(tentAt(r, 0)).toBeLessThan(tentAt(r - 0.5, 0));
  });

  it('is torn here and there, and whole for the most part', () => {
    let [open, all] = [0, 0];
    for (let x = -11; x < 11; x += 0.1)
      for (let z = -11; z < 11; z += 0.1) {
        if (Math.hypot(x, z) > TENT.out) continue;
        all++;
        if (tornAt(x, z) > 0.5) open++;
      }
    expect(open / all).toBeGreaterThan(0.01);
    expect(open / all).toBeLessThan(0.08);
  });
});

describe('the ring of arches', () => {
  it('is open in the middle of each arch and solid between them', () => {
    const out = ARCH.r * Math.cos(Math.PI / ARCH.n);
    for (let k = 0; k < ARCH.n; k++) {
      const a = (k / ARCH.n) * Math.PI * 2;
      expect(archesFar(Math.cos(a) * out, 1.5, Math.sin(a) * out)).toBeGreaterThan(1);
      const b = a + Math.PI / ARCH.n;
      expect(archesFar(Math.cos(b) * out, 1.5, Math.sin(b) * out)).toBeLessThan(0.5);
    }
  });
});

describe('what stands in the light', () => {
  const solids: Solid[] = [
    { kind: 'post', x: 0, z: 0, r: 1, y0: 0, y1: 2 },
    { kind: 'box', at: [4, 1, 0], half: [0.5, 1, 2], turn: Math.PI / 2 },
    { kind: 'bar', a: [-3, 1, -2], b: [-3, 1, 2], r: 0.4 },
  ];
  it('is as far away as it looks', () => {
    expect(nearestSolid(solids, 0, 3, 0)).toBeCloseTo(1);
    // The box lies turned: long toward x.
    expect(nearestSolid(solids, 4, 1, 1)).toBeCloseTo(0.5);
    expect(nearestSolid(solids, -2, 1, 0)).toBeCloseTo(0.6);
  });
});

describe('the pictures of the light', () => {
  it('stop the sun at whatever lies under a tear', () => {
    const bare = sunPicture([]);
    let lit: [number, number] | null = null;
    for (let x = -3; x < 5 && !lit; x += 0.1)
      for (let z = -4; z < 4 && !lit; z += 0.1) {
        const s = sunOn(bare, x, z);
        if (s.light > 0.95 && s.stops < 0.1) lit = [x, z];
      }
    expect(lit).not.toBeNull();
    const [x, z] = lit as [number, number];
    // A table there, a metre up along the same ray.
    const table: Solid = {
      kind: 'post',
      x: x + SUN[0] / SUN[1],
      z: z + SUN[2] / SUN[1],
      r: 0.8,
      y0: 0.9,
      y1: 1,
    };
    const s = sunOn(sunPicture([table]), x, z);
    expect(s.light).toBeGreaterThan(0.95);
    expect(s.stops).toBeGreaterThan(0.9);
    expect(s.stops).toBeLessThan(1.1);
  });

  it('let the lamp reach through an arch and no farther than a column', () => {
    const pic = lampPicture([]);
    const reach = (a: number, e: number) =>
      pic[
        Math.floor((e / Math.PI + 0.5) * LAMP_MAP.h) * LAMP_MAP.w +
          Math.floor(((a + Math.PI) / (Math.PI * 2)) * LAMP_MAP.w)
      ];
    const down = Math.atan2(ARCH.mid - LAMP[1], ARCH.r);
    expect(reach(0.02, down)).toBe(LAMP_MAP.far);
    expect(reach(Math.PI / ARCH.n, down)).toBeLessThan(ARCH.r + 0.6);
  });
});

describe('how high the camera may be', () => {
  it('is under the tent everywhere in the room', () => {
    for (let a = 0; a < 6.2; a += 0.3)
      for (let r = 0; r < ROOM.r - 1.3; r += 0.5) {
        const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
        expect(roofAt(x, z)).toBeLessThan(tentAt(x, z));
        expect(roofAt(x, z)).toBeGreaterThan(3);
      }
  });

  it('is under the crown of an arch as it goes through, and under the lintel at the door', () => {
    const out = ARCH.r * Math.cos(Math.PI / ARCH.n);
    expect(roofAt(-out, 0)).toBeLessThan(ARCH.mid + ARCH.round - 0.3);
    expect(roofAt(14, 0)).toBeLessThan(ROOM.lintel);
  });

  it('is nobody’s business outside', () => {
    expect(roofAt(-20, 0)).toBe(Number.POSITIVE_INFINITY);
    expect(roofAt(14, 6)).toBe(Number.POSITIVE_INFINITY);
  });
});
