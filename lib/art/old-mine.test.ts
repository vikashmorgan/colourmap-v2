import { describe, expect, it } from 'vitest';
import {
  alongPit,
  bent,
  beside,
  CART,
  cartAt,
  DRIFTS,
  floorAt,
  GALLERY,
  GAUGE,
  holdInside,
  inGallery,
  LAMPS,
  LONG,
  MOUTH,
  MOUTH_AT,
  OPENING,
  PARKED,
  PROPS,
  RUN,
  rockAt,
  roomAt,
  STOOP,
  TRACKS,
  toPit,
  wayAt,
  wayTo,
} from './old-mine';

const along = (step = 0.5) =>
  Array.from({ length: Math.floor(LONG / step) + 1 }, (_, i) => i * step);

describe('the way in', () => {
  it('starts at the mouth and runs straight there, so rails and doors meet it square', () => {
    expect(wayAt(0).map((v) => Math.abs(v))).toEqual([0, 0, 0]);
    expect(wayTo(0.2)[1]).toBeCloseTo(-1, 2);
    expect(wayAt(LONG)[0]).toBeCloseTo(0, 5);
  });

  it('bends enough that you cannot see the end from the mouth', () => {
    const xs = along().map((s) => wayAt(s)[0]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(OPENING.wide);
  });

  it('never climbs or falls too steeply for a cart', () => {
    for (const s of along()) expect(Math.abs(wayAt(s + 0.5)[1] - wayAt(s)[1])).toBeLessThan(0.05);
  });

  it('puts right on the right hand of somebody going in', () => {
    expect(beside(0, 1)[0]).toBeGreaterThan(0.9);
    expect(beside(10, 0, 2)[1] - wayAt(10)[1]).toBeCloseTo(2);
  });
});

describe('the room', () => {
  it('is a narrow tunnel that opens into a high gallery', () => {
    expect(inGallery(10)).toBe(0);
    expect(inGallery((GALLERY.from + GALLERY.to) / 2)).toBe(1);
    expect(roomAt(52).high).toBeGreaterThan(2 * roomAt(20).high);
  });

  it('always has room for a cart and somebody standing', () => {
    for (const s of along()) {
      const { half, high } = roomAt(s);
      expect(half).toBeGreaterThan(CART.wide / 2 + 0.6);
      expect(high).toBeGreaterThan(2.3);
    }
  });

  it('keeps the rock out of the way, and whole', () => {
    for (const s of along(1)) {
      const { half } = roomAt(s);
      for (const u of [0.02, 0.25, 0.5, 0.75, 0.98]) {
        const p = rockAt(s, u);
        expect(p.every(Number.isFinite)).toBe(true);
        const mid = wayAt(s);
        if (u === 0.5) expect(p[1] - mid[1]).toBeGreaterThan(2.1);
        if (u < 0.1 || u > 0.9)
          expect(Math.hypot(p[0] - mid[0], p[2] - mid[2])).toBeGreaterThan(half - 0.2);
      }
    }
  });

  it('has side cuts that go deep into the dark', () => {
    for (const d of DRIFTS) {
      const p = rockAt(d.s, d.side < 0 ? 0.1 : 0.9);
      const mid = wayAt(d.s);
      expect(Math.hypot(p[0] - mid[0], p[2] - mid[2])).toBeGreaterThan(d.deep);
    }
  });

  it('has a floor you can walk: small bumps in the middle, a little rubble at the walls', () => {
    for (const s of along()) {
      expect(Math.abs(floorAt(s, 0))).toBeLessThan(0.12);
      expect(floorAt(s, roomAt(s).half)).toBeLessThan(0.45);
    }
  });
});

describe('timber, lamps and rails', () => {
  it('holds the roof with frames wide enough for a cart, some of them cracked', () => {
    expect(PROPS.length).toBeGreaterThan(20);
    for (const p of PROPS) {
      expect(p.top - p.thick).toBeGreaterThan(CART.wide / 2 + 0.3);
      expect(p.high).toBeLessThan(roomAt(p.s).high);
      expect(p.high - 1.1 * p.thick - p.sag).toBeGreaterThan(STOOP - 0.01);
    }
    expect(PROPS.some((p) => p.broken)).toBe(true);
    expect(PROPS.every((p) => !p.broken)).toBe(false);
  });

  it('hangs its lamps inside the rock, over your head or by the wall, and a few are dead', () => {
    for (const l of LAMPS) {
      expect(Math.abs(l.across)).toBeLessThan(roomAt(l.s).half);
      expect(l.up).toBeLessThan(roomAt(l.s).high);
      expect(l.up).toBeGreaterThan(1.8);
    }
    expect(LAMPS.filter((l) => !l.on)).toHaveLength(2);
  });

  it('knocks old rails a little, never so far that a wheel falls off', () => {
    for (const s of along())
      for (const side of [-1, 1])
        for (const off of bent(s, side)) expect(Math.abs(off)).toBeLessThan(GAUGE / 8);
  });

  it('lets the siding leave the main line and stay in the gallery', () => {
    const [, siding] = TRACKS;
    expect(siding.across(siding.from)).toBe(0);
    expect(siding.from).toBeGreaterThan(GALLERY.from);
    expect(siding.to).toBeLessThan(GALLERY.to);
  });
});

describe('the carts', () => {
  it('parks them clear of each other, of the rock and of the cart that works', () => {
    PARKED.forEach((c, i) => {
      const across = TRACKS[c.track].across(c.s);
      expect(across).toBeGreaterThan(CART.wide + 0.4);
      expect(across + CART.wide / 2).toBeLessThan(roomAt(c.s).half);
      if (i) expect(c.s - PARKED[i - 1].s).toBeGreaterThan(CART.long);
    });
  });

  it('is pushed out full, tipped, and pushed back empty', () => {
    const out = (RUN.from - RUN.to) / RUN.out;
    expect(cartAt(1)).toMatchObject({ way: -1, full: 1 });
    expect(cartAt(out + 4)).toEqual({ s: RUN.to, way: 0, full: 0 });
    expect(cartAt(out + RUN.wait + 1)).toMatchObject({ way: 1, full: 0 });
  });

  it('never jumps, round after round, also before time began', () => {
    for (let t = -200; t < 400; t += 0.1)
      expect(Math.abs(cartAt(t + 0.1).s - cartAt(t).s)).toBeLessThan(0.2);
  });
});

describe('walking in it', () => {
  it('leaves you where you are when you stand on the floor', () => {
    const [x, , z] = beside(20, 0.3);
    const held = holdInside([x, z]);
    expect(held.at[0]).toBeCloseTo(x, 1);
    expect(held.at[2]).toBeCloseTo(z, 1);
    expect(held.s).toBeCloseTo(20, 1);
  });

  it.each([
    ['through a wall', 40, -20],
    ['out past the mouth', 0, 30],
    ['past the far end', 0, -400],
  ])('brings you back %s', (_, x, z) => {
    const { at, s } = holdInside([x, z]);
    const mid = wayAt(s);
    expect(s).toBeGreaterThanOrEqual(0);
    expect(s).toBeLessThanOrEqual(LONG);
    expect(Math.hypot(at[0] - mid[0], at[2] - mid[2])).toBeLessThan(roomAt(s).half);
  });
});

describe('the mouth in the pit', () => {
  it('looks from the foot of the wall to the middle of the pit', () => {
    const [ax, , az] = toPit([0, 0, 0]);
    const [bx, , bz] = toPit([0, 0, 10]);
    expect([ax, az]).toEqual([MOUTH_AT.p[0], MOUTH_AT.p[2]]);
    expect(Math.hypot(ax, az) - Math.hypot(bx, bz)).toBeCloseTo(10, 1);
  });

  it('finds the angle round the pit of a spot along the wall', () => {
    expect(alongPit(0)).toBe(MOUTH.a);
    const [x, , z] = toPit([5, 0, 0]);
    expect(Math.abs(Math.atan2(z, x) - alongPit(5))).toBeLessThan(0.02);
  });
});
