import { describe, expect, it } from 'vitest';
import { OWN_COAT } from './bikes';
import { ALIEN_SKINS, DEFAULT_BUILD, toBuild, turnedInto } from './robot-build';
import {
  bikeLikeShip,
  goesWith,
  robotLikeShip,
  robotWithShip,
  shipLikeRobot,
  wearsPaintOf,
} from './robot-ship';
import { DEFAULT_SHIP_LOOK, SHIP_COLOURS, SHIP_NEONS, type ShipLook } from './space-paint';

const RED: ShipLook = { ...DEFAULT_SHIP_LOOK, colour: 'ember', wear: 'worn', neon: 'ice' };

describe('your robot in the paint of your ship', () => {
  it('takes its colour, finish and light, and keeps its own shape', () => {
    const b = robotLikeShip({ ...DEFAULT_BUILD, head: 'bell', back: 'jets' }, RED);
    expect(b).toMatchObject({ main: '#c23a22', finish: 'old', light: 'blue' });
    expect(b).toMatchObject({ head: 'bell', back: 'jets', place: DEFAULT_BUILD.place });
    expect(b.second).not.toBe(b.main);
  });

  it('is bare metal like a metal ship, polished only when the ship is clean', () => {
    const chrome = robotLikeShip(DEFAULT_BUILD, DEFAULT_SHIP_LOOK);
    expect(chrome).toMatchObject({ finish: 'chrome', trim: 'steel', light: 'orange' });
    const worn = robotLikeShip(DEFAULT_BUILD, { ...DEFAULT_SHIP_LOOK, wear: 'damaged' });
    expect(worn.finish).toBe('bare');
  });

  it('sits on a bike of the same paint, whose parts stay', () => {
    const coat = { ...OWN_COAT, nose: 'borer' as const };
    const bike = bikeLikeShip(coat, RED);
    expect(bike).toMatchObject({ main: '#c23a22', finish: 'worn', nose: 'borer', light: 'warm' });
    expect(bike.second).toBe(robotLikeShip(DEFAULT_BUILD, RED).second);
    expect(bikeLikeShip(coat, DEFAULT_SHIP_LOOK)).toMatchObject({
      finish: 'chrome',
      light: 'amber',
    });
  });

  it('wears two paints like the ship of three metals, and no light when its neon is off', () => {
    const b = robotLikeShip(DEFAULT_BUILD, { ...RED, colour: 'trio', lines: 'none' });
    expect(b).toMatchObject({ main: '#c6a26a', second: '#c98a5e', trim: 'steel', light: 'off' });
  });

  it('is a robot that can be kept, for every colour and neon', () => {
    for (const { id: colour } of SHIP_COLOURS)
      for (const { id: neon } of SHIP_NEONS) {
        const look = { ...RED, colour, neon };
        const b = robotLikeShip(DEFAULT_BUILD, look);
        expect(toBuild(b)).toEqual(b);
        expect(goesWith(b, look)).toBe(true);
      }
    expect(goesWith(DEFAULT_BUILD, RED)).toBe(false);
  });
});

describe('your ship in the paint of your robot', () => {
  it('takes the nearest colour, and keeps its reactors and windows', () => {
    const own: ShipLook = { ...DEFAULT_SHIP_LOOK, engine: 'ring', glass: 'metal' };
    const s = shipLikeRobot(own, { ...DEFAULT_BUILD, main: '#2f5a83', light: 'red' });
    expect(s).toMatchObject({ colour: 'night', wear: 'worn', neon: 'red', lines: 'edges' });
    expect(s).toMatchObject({ engine: 'ring', glass: 'metal' });
    expect(wearsPaintOf(s, { ...DEFAULT_BUILD, main: '#2f5a83', light: 'red' })).toBe(true);
    expect(wearsPaintOf(own, { ...DEFAULT_BUILD, main: '#2f5a83', light: 'red' })).toBe(false);
  });

  it('is polished metal for a chrome robot, dark without lights, and lit again with them', () => {
    const chrome = { ...DEFAULT_BUILD, finish: 'chrome', main: '#b9b5ae', light: 'off' } as const;
    const s = shipLikeRobot(RED, chrome);
    expect(s).toMatchObject({ colour: 'chrome', wear: 'clean', lines: 'none' });
    expect(shipLikeRobot(s, { ...chrome, light: 'gold' })).toMatchObject({
      neon: 'gold',
      lines: 'edges',
    });
  });

  it('leaves a pair as it is', () => {
    for (const { id: colour } of SHIP_COLOURS) {
      const look: ShipLook = { ...RED, colour, wear: 'damaged' };
      expect(shipLikeRobot(look, robotLikeShip(DEFAULT_BUILD, look))).toEqual(look);
    }
  });
});

it('opens the creator from where you are', () => {
  expect(robotWithShip('hangar')).toBe('/robot-builder?from=hangar');
});

describe('an alien and its ship', () => {
  const alien = turnedInto(DEFAULT_BUILD, 'quiff');

  it('takes the skin nearest to the ship, and nothing else of its look', () => {
    const b = robotLikeShip(alien, RED);
    expect(b).toMatchObject({ kind: 'quiff', skin: 'red', cut: 'boots' });
    expect(goesWith(b, RED)).toBe(true);
    expect(goesWith(alien, RED)).toBe(false);
    expect(robotLikeShip(DEFAULT_BUILD, RED).skin).toBe(DEFAULT_BUILD.skin);
  });

  it('gives the ship the colour of its skin, never bare metal', () => {
    const like = (skin: (typeof ALIEN_SKINS)[number]['id']) =>
      shipLikeRobot(DEFAULT_SHIP_LOOK, { ...alien, skin, finish: 'chrome' });
    expect(like('red')).toMatchObject({ colour: 'ember', wear: 'worn' });
    const metals = ['chrome', 'oldChrome', 'gold', 'bronze', 'pyrite'];
    for (const { id } of ALIEN_SKINS) expect(metals).not.toContain(like(id).colour);
  });
});
