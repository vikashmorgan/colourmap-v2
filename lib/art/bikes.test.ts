import { existsSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BIKE_IDS, BIKES, bikeOf, keepBike, keepCoat, loadBike, loadCoat, OWN_COAT } from './bikes';

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('the nine bikes', () => {
  it('each have a name, a line and a picture', () => {
    expect(BIKES.map((b) => b.id)).toEqual([...BIKE_IDS]);
    for (const b of BIKES) {
      expect(b.line.length).toBeGreaterThan(10);
      expect(existsSync(`public${b.picture}`)).toBe(true);
    }
  });

  it('are each best at what their line says', () => {
    const best = (f: (b: (typeof BIKES)[number]) => number) =>
      [...BIKES].sort((a, b) => f(b) - f(a))[0].id;
    expect(best((b) => b.feel.boost.speed)).toBe('racer');
    expect(best((b) => -b.feel.grip)).toBe('cruiser');
    expect(best((b) => b.feel.pickUp)).toBe('vintage');
    expect(best((b) => b.feel.leap)).toBe('nomad');
    expect(best((b) => b.feel.turn)).toBe('nomad');
    expect(best((b) => b.feel.boost.time)).toBe('wanderer');
    expect(best((b) => b.feel.grip)).toBe('speeder');
    expect(best((b) => -b.feel.turn)).toBe('chopper');
    expect(bikeOf('nomad').name).toBe('The Nomad');
  });

  it('remembers your choice, and starts with the Racer without one', () => {
    expect(loadBike()).toBe('racer');
    keepBike('vintage');
    expect(loadBike()).toBe('vintage');
    window.localStorage.setItem('ride.bike', 'tricycle');
    expect(loadBike()).toBe('racer');
  });

  it('does without storage', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('shut');
    });
    expect(() => keepBike('nomad')).not.toThrow();
    expect(loadBike()).toBe('racer');
    expect(() => keepCoat('nomad', OWN_COAT)).not.toThrow();
    expect(loadCoat('nomad')).toEqual(OWN_COAT);
  });

  it('keeps the paint of each bike by itself', () => {
    const red = {
      ...OWN_COAT,
      main: '#8a3a26',
      finish: 'chrome',
      nose: 'shark',
      pipes: 'dragon',
      fork: 'short',
      prow: 'needle',
      rear: 'triple',
      core: 'embers',
      tail: 'none',
    } as const;
    keepCoat('bobber', red);
    keepCoat('nomad', { ...OWN_COAT, second: '#2b2522' });
    expect(loadCoat('bobber')).toEqual(red);
    expect(loadCoat('nomad').second).toBe('#2b2522');
    expect(loadCoat('racer')).toEqual(OWN_COAT);
  });

  it('takes nothing that is not a paint', () => {
    window.localStorage.setItem(
      'ride.bike.paint',
      JSON.stringify({
        nomad: {
          main: 'url(x)',
          second: 7,
          finish: 'glass',
          lamp: 'x',
          light: 'green',
          tank: 1,
          nose: 'y',
          pipes: 'z',
          fork: 2,
          prow: 'x',
          rear: 'ten',
          core: 'lava',
          tail: 'long',
        },
      }),
    );
    expect(loadCoat('nomad')).toEqual(OWN_COAT);
    window.localStorage.setItem('ride.bike.paint', 'not json');
    expect(loadCoat('nomad')).toEqual(OWN_COAT);
  });
});
