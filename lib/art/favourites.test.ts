import { describe, expect, it } from 'vitest';
import {
  addTo,
  findSaved,
  keyOf,
  MOST,
  NO_FAVOURITES,
  robotName,
  robotOnly,
  shipOnly,
  shipTitle,
  takeOut,
  toFavourites,
  together,
} from './favourites';
import { DEFAULT_BUILD, turnedInto } from './robot-build';
import { DEFAULT_SPACE_DESIGN } from './space-design';

const robot = robotOnly(DEFAULT_BUILD);
const bell = { ...robot, head: 'bell' } as const;
const ship = shipOnly({ ...DEFAULT_SPACE_DESIGN, ship: 'talon', colour: 'ember' });

describe('what you saved', () => {
  it('has the newest first, and one design once', () => {
    let f = addTo(NO_FAVOURITES, 'a', robot);
    f = addTo(f, 'b', bell, ship);
    expect(f.saved.map((x) => x.id)).toEqual(['b', 'a']);
    f = addTo(f, 'c', robot);
    expect(f.saved.map((x) => x.id)).toEqual(['a', 'b']);
    // The same robot with a ship is another design.
    expect(findSaved(f, robot, ship)).toBeUndefined();
    expect(findSaved(f, bell, ship)?.id).toBe('b');
  });

  it('makes room for a new one by letting the oldest go', () => {
    let f = NO_FAVOURITES;
    for (let i = 0; i <= MOST; i++)
      f = addTo(f, `${i}`, { ...robot, main: `#0000${(i + 16).toString(16)}` });
    expect(f.saved).toHaveLength(MOST);
    expect(f.saved.at(-1)?.id).toBe('1');
  });

  it('is put together from two devices, without what either took out', () => {
    const here = addTo(addTo(NO_FAVOURITES, 'a', robot), 'b', bell);
    const there = addTo(takeOut(here, 'b'), 'c', bell, ship);
    expect(together(here, there).saved.map((x) => x.id)).toEqual(['a', 'c']);
    expect(together(there, here).saved.map((x) => x.id)).toEqual(['c', 'a']);
  });

  it('reads whatever was kept, and leaves out what is not a design', () => {
    const f = takeOut(addTo(addTo(NO_FAVOURITES, 'a', bell, ship), 'b', robot), 'b');
    expect(toFavourites(JSON.parse(JSON.stringify(f)))).toEqual(f);
    for (const junk of [null, 3, [], { saved: 'x', gone: 1 }, { saved: [null, { id: 4 }] }])
      expect(toFavourites(junk)).toEqual(NO_FAVOURITES);
    const mended = toFavourites({ saved: [{ id: 'a', robot: { head: 'nobody' } }] });
    expect(mended.saved[0].robot).toEqual(robot);
  });

  it('knows a design whatever order it was written in', () => {
    const turned = Object.fromEntries(Object.entries(ship).reverse()) as typeof ship;
    expect(keyOf(turned)).toBe(keyOf(ship));
  });

  it('has short names', () => {
    expect(robotName(turnedInto(DEFAULT_BUILD, 'finring'))).toBe('Sea blue fin ears');
    expect(robotName({ ...bell, main: '#ab7426' })).toBe('Ochre bell');
    expect(robotName({ ...bell, main: '#123456' })).toBe('Bell');
    expect(robotName({ ...robot, head: 'valve', main: '#c23a22' })).toBe('Amplifier tube');
    expect(shipTitle(ship)).toBe('Ember red talon');
    expect(shipTitle({ ...ship, ship: 'garage', colour: 'trio' })).toBe('Three metals garage ship');
  });
});
