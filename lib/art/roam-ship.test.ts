import { describe, expect, it } from 'vitest';
import { shipCue, shipTone } from './glide-sound';
import type { Land } from './lizard-ride';
import { ROAM } from './roam-land';
import {
  HANDS_OFF,
  newShip,
  type RoamShip,
  SHIP_CEILING,
  SHIP_CRUISE,
  SHIP_KICK,
  SHIP_TOP,
  stepShip,
  TAKE_OFF,
  takeShipEvents,
} from './roam-ship';
import { openSky, type Sky } from './roam-sky';

const flat: Land = { floor: () => 0, hold: (p) => p, sand: () => true };
const sky = openSky(flat);
const run = (s: RoamShip, air: Sky, secs: number, pad = {}, each = () => {}) => {
  for (let t = 0; t < secs; t += 1 / 60) {
    stepShip(s, air, { ...HANDS_OFF, ...pad }, 1 / 60);
    each();
  }
};

describe('your ship in free roam', () => {
  it('takes off and flies by itself, and never falls', () => {
    const s = newShip(sky, [0, 0], 0);
    run(s, sky, 6);
    expect(s.speed).toBeCloseTo(SHIP_CRUISE, -1);
    expect(s.pos[1]).toBeCloseTo(TAKE_OFF, 0);
    run(s, sky, 20);
    expect(s.pos[1]).toBeCloseTo(TAKE_OFF, 0);
  });

  it('keeps the height you leave it at', () => {
    const s = newShip(sky, [0, 0], 0);
    run(s, sky, 4, { y: 1 });
    run(s, sky, 1);
    const high = s.pos[1];
    expect(high).toBeGreaterThan(200);
    run(s, sky, 15);
    expect(Math.abs(s.pos[1] - high)).toBeLessThan(8);
    run(s, sky, 1.5, { y: -1 });
    expect(s.pos[1]).toBeLessThan(high - 50);
  });

  it('goes faster for as long as you boost, with no end to it, and eases off after', () => {
    const s = newShip(sky, [0, 0], 0);
    const speeds: number[] = [];
    for (let i = 0; i < 4; i++) {
      run(s, sky, 1.5, { boost: true });
      speeds.push(s.speed);
    }
    expect(speeds[0]).toBeGreaterThan(SHIP_KICK * 0.99);
    for (let i = 1; i < 4; i++) expect(speeds[i]).toBeGreaterThan(speeds[i - 1] + 80);
    // Round and round, so that it stays on the map.
    run(s, sky, 60, { boost: true, x: 1 });
    expect(s.speed).toBeCloseTo(SHIP_TOP, 0);
    const said = takeShipEvents(s).map((e) => e.type);
    expect(said).toEqual(['boost', 'sonic']);
    run(s, sky, 8, { x: 1 });
    expect(s.speed).toBeLessThan(SHIP_CRUISE * 1.1);
  });

  it('flattens out of a dive, and stops at a ceiling', () => {
    const s = newShip(sky, [0, 0], 0);
    let least = 999;
    run(s, sky, 4, { y: 1, x: 0.5 });
    run(s, sky, 10, { y: -1, boost: true, x: 1 }, () => {
      least = Math.min(least, s.pos[1]);
    });
    expect(least).toBeGreaterThan(5);
    run(s, sky, 60, { y: 1, x: 1 });
    expect(s.pos[1]).toBeGreaterThan(SHIP_CEILING * 0.8);
    expect(s.pos[1]).toBeLessThan(SHIP_CEILING + 5);
  });

  it('goes over a hill by itself, at every speed, and comes back to its height', () => {
    const hill = openSky({
      ...flat,
      floor: (_x, z) => (z > 1500 && z < 2100 ? 220 * Math.sin(((z - 1500) / 600) * Math.PI) : 0),
    });
    for (const boost of [false, true]) {
      const s = newShip(hill, [0, 0], 0);
      let least = 999;
      run(s, hill, boost ? 6 : 26, { boost }, () => {
        least = Math.min(least, s.pos[1] - hill.land.floor(s.pos[0], s.pos[2]));
      });
      expect(s.pos[2]).toBeGreaterThan(2100);
      expect(least).toBeGreaterThan(4.9);
      run(s, hill, 6, { x: boost ? 1 : 0 });
      expect(s.pos[1]).toBeCloseTo(TAKE_OFF, -1);
    }
  });

  /** A block 100 m wide and `tall` high across the way at z = 1000. */
  const block = (tall: number): Sky => ({
    ...sky,
    hold: ([x, y, z], r) => {
      const inside = Math.abs(x) < 50 + r && Math.abs(z - 1000) < 50 + r && y < tall + r;
      return inside ? [x, y, 950 - r] : [x, Math.max(y, r), z];
    },
    top: (x, z, r) => (Math.abs(x) < 50 + r && Math.abs(z - 1000) < 50 + r ? tall : 0),
  });

  it('it goes over a building; into a tower, it is turned round it and never hangs', () => {
    const low = block(150);
    const s = newShip(low, [0, 0], 0);
    run(s, low, 4, { boost: true });
    expect(s.pos[2]).toBeGreaterThan(1100);
    expect(takeShipEvents(s).some((e) => e.type === 'bump')).toBe(false);
    // At its own pace too, unless you dived down to fly between things.
    const c = newShip(low, [0, 0], 0);
    run(c, low, 10);
    expect(c.pos[2]).toBeGreaterThan(1060);
    expect(takeShipEvents(c)).toEqual([]);
    const d = newShip(low, [0, 0], 0);
    run(d, low, 9, { y: -1 });
    expect(takeShipEvents(d).some((e) => e.type === 'bump')).toBe(true);
    const tall = block(900);
    const t = newShip(tall, [0, 700], 0);
    run(t, tall, 6);
    expect(takeShipEvents(t).some((e) => e.type === 'bump')).toBe(true);
    expect(Math.abs(t.pos[0])).toBeGreaterThan(100);
    expect(t.speed).toBeGreaterThan(SHIP_CRUISE * 0.6);
  });

  it('comes round by itself at the edge of the map, even on full boost', () => {
    const s = newShip(sky, [ROAM.x, ROAM.z], 0);
    let far = 0;
    run(s, sky, 60, { boost: true }, () => {
      far = Math.max(far, Math.hypot(s.pos[0] - ROAM.x, s.pos[2] - ROAM.z));
    });
    expect(far).toBeGreaterThan(ROAM.r);
    expect(far).toBeLessThan(ROAM.r + 1800);
  });

  it('shoots for as long as you hold it, also on boost, and its shots land', () => {
    const s = newShip(sky, [0, 0], 0);
    run(s, sky, 3);
    run(s, sky, 3, { fire: true, boost: true });
    const said = takeShipEvents(s);
    expect(said.filter((e) => e.type === 'shot').length).toBeGreaterThan(20);
    const hits = said.flatMap((e) => (e.type === 'hit' ? [e] : []));
    expect(hits.length).toBeGreaterThan(8);
    expect(hits.every((h) => h.far > 100 && h.pos[1] < 5)).toBe(true);
    run(s, sky, 4);
    expect(s.bolts).toHaveLength(0);
  });
});

it('sounds faster when it is, and far shots are not heard', () => {
  const tone = (speed: number, boosting = false) => shipTone({ speed, boosting });
  expect(tone(800).freq).toBeGreaterThan(tone(130).freq);
  expect(tone(300, true).rumble).toBeGreaterThan(tone(300).rumble);
  expect(shipCue({ type: 'shot' })?.kind).toBe('laser');
  expect(shipCue({ type: 'boost' })?.kind).toBe('sonic');
  expect(shipCue({ type: 'sonic' })?.gain).toBeGreaterThan(0.5);
  expect(shipCue({ type: 'bump', hard: 1 })?.kind).toBe('bump');
  expect(shipCue({ type: 'hit', pos: [0, 0, 0], far: 200 })?.kind).toBe('boom');
  expect(shipCue({ type: 'hit', pos: [0, 0, 0], far: 3000 })).toBeNull();
});
