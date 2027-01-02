import { describe, expect, it } from 'vitest';

import { TOWNS } from './art/faction-towns';
import { FIGHTS } from './art/fights';
import { isPageZoomed, isPlayPath } from './page-zoom';

describe('isPlayPath', () => {
  it('covers the games and everything under them', () => {
    expect(isPlayPath('/space-play')).toBe(true);
    expect(isPlayPath('/story')).toBe(true);
    expect(isPlayPath('/space-robots/roam')).toBe(true);
    expect(isPlayPath('/robot-builder')).toBe(true);
    expect(isPlayPath('/small-robots')).toBe(true);
    expect(isPlayPath('/geometry-field')).toBe(true);
    expect(isPlayPath('/geometry-field/blade')).toBe(true);
    for (const f of FIGHTS) expect(isPlayPath(f.href)).toBe(true);
    for (const t of Object.values(TOWNS)) expect(isPlayPath(t.href)).toBe(true);
  });

  it('leaves the other pages alone', () => {
    expect(isPlayPath('/day')).toBe(false);
    expect(isPlayPath('/geometry-fields')).toBe(false);
    expect(isPlayPath(null)).toBe(false);
  });
});

describe('isPageZoomed', () => {
  it('is false at normal size, also with "Desktop site" on', () => {
    expect(isPageZoomed(412, 412)).toBe(false);
    expect(isPageZoomed(980, 980)).toBe(false);
    expect(isPageZoomed(979.6, 980)).toBe(false);
  });

  it('is true once part of the page is off screen', () => {
    expect(isPageZoomed(165, 412)).toBe(true);
    expect(isPageZoomed(392, 980)).toBe(true);
  });
});
