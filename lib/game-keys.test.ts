import { describe, expect, it } from 'vitest';
import {
  alsoOf,
  assign,
  bindable,
  GAME_KEYS,
  type GameId,
  heard,
  hintLine,
  keyName,
  keySet,
  keyValue,
  parseBinds,
} from '@/lib/game-keys';

const games = Object.keys(GAME_KEYS) as GameId[];

describe('the usual keys', () => {
  it.each(games)('%s: WASD moves where you move, Space is used, no key does two things', (game) => {
    const { actions, move } = keySet(game);
    // The bikers' fight has nothing to walk with.
    if (move)
      expect(actions.slice(0, 4).map((a) => a.key)).toEqual(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
    const all = actions.flatMap((a) => [a.key, ...(a.also ?? [])]);
    expect(new Set(all).size).toBe(all.length);
    expect(all.every(bindable)).toBe(true);
    if (game !== 'town') expect(all).toContain('Space');
  });

  it('are heard as the key the game knows', () => {
    expect(heard('blade', {}, 'KeyE')).toBe('KeyJ');
    expect(heard('blade', {}, 'KeyJ')).toBe('KeyJ');
    expect(heard('blade', {}, 'ArrowUp')).toBe('ArrowUp');
    expect(heard('blade', {}, 'ShiftRight')).toBe('ShiftLeft');
    expect(heard('arena', {}, 'Digit2')).toBe('Digit2');
    expect(heard('blade', {}, 'Escape')).toBeUndefined();
  });
});

describe('assign', () => {
  it('gives a free key; the old one does nothing then', () => {
    const b = assign('space', {}, 'fire', 'KeyP');
    expect(b).toEqual({ fire: 'KeyP' });
    expect(heard('space', b, 'KeyP')).toBe('Space');
    expect(heard('space', b, 'Space')).toBeNull();
  });

  it('swaps with the action that had the key, and back again to nothing changed', () => {
    const b = assign('space', {}, 'fire', 'KeyF');
    expect(b).toEqual({ fire: 'KeyF', shockwave: 'Space' });
    expect(heard('space', b, 'Space')).toBe('KeyF');
    expect(assign('space', b, 'fire', 'Space')).toEqual({});
  });

  it('takes a second key away from the action that had it', () => {
    const b = assign('blade', {}, 'jump', 'KeyK');
    expect(heard('blade', b, 'KeyK')).toBe('Space');
    const guard = keySet('blade').actions.find((a) => a.id === 'guard');
    expect(guard && alsoOf('blade', guard, b)).toEqual([]);
  });

  it('refuses the keys of the browser, and an action that is not there', () => {
    for (const code of ['Escape', 'F5', 'ControlLeft', 'AltLeft', 'MetaLeft'])
      expect(assign('space', {}, 'fire', code)).toEqual({});
    expect(assign('space', {}, 'dance', 'KeyP')).toEqual({});
  });
});

describe('names', () => {
  it('says what is printed on the keyboard', () => {
    const french = new Map([
      ['KeyW', 'z'],
      ['KeyA', 'q'],
    ]);
    expect(keyName('KeyW', french)).toBe('Z');
    expect(keyName('KeyW')).toBe('W');
    expect(keyName('ShiftLeft', french)).toBe('Shift');
    expect(keyName('Digit1', new Map([['Digit1', '&']]))).toBe('1');
    expect(keyName('Numpad4')).toBe('Number pad 4');
    expect(hintLine('velo', {}, french)).toMatch(/^ZQSD or arrows ride · Space bell/);
  });

  it('puts the player’s keys in the line', () => {
    expect(hintLine('velo', { up: 'Space', bell: 'KeyW' })).toBe(
      'Space, A, S, D or arrows ride · W bell · E hop · Shift rockets',
    );
    expect(hintLine('velo', {}, null, ['hop'])).toBe('WASD or arrows ride · E hop');
    // Where nothing moves, no moving keys.
    expect(hintLine('rebels', {})).toBe('Space punch · S duck · E wreck him');
  });

  it('gives each key the value a keyboard event has', () => {
    expect(['Space', 'ShiftLeft', 'KeyJ', 'Digit3', 'ArrowUp', 'Tab'].map(keyValue)).toEqual([
      ' ',
      'Shift',
      'j',
      '3',
      'ArrowUp',
      'Tab',
    ]);
  });
});

describe('parseBinds', () => {
  it('reads what was saved, and nothing broken', () => {
    expect(parseBinds(null)).toEqual({});
    expect(parseBinds('{oops')).toEqual({});
    expect(parseBinds('3')).toEqual({});
    expect(
      parseBinds('{"space":{"fire":"KeyP","dance":"KeyO","boost":"F5"},"chess":{},"velo":2}'),
    ).toEqual({ space: { fire: 'KeyP' } });
  });

  it('goes back to the usual keys when two actions share one', () => {
    expect(parseBinds('{"space":{"fire":"KeyF"}}')).toEqual({});
  });
});
