import { afterEach, describe, expect, it, vi } from 'vitest';
import { BIKE_IDS, keepBike, OWN_COAT } from './bikes';
import {
  bikeFor,
  coatFor,
  goesLike,
  keepRacer,
  loadRacer,
  RACER_IDS,
  racerOf,
  randomRacer,
  rideName,
  rideOf,
} from './racers';

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('who you can race as', () => {
  it('begins with your robot, on the bike you chose last', () => {
    expect(RACER_IDS[0]).toBe('you');
    keepBike('nomad');
    expect(bikeFor('you')).toBe('nomad');
    expect(coatFor('you', 'nomad')).toEqual(OWN_COAT);
  });

  it('gives every other racer a name and a bike of their own, no two alike', () => {
    const others = RACER_IDS.slice(1).map(racerOf);
    const own = others.map((r) => r.own?.bike);
    expect(new Set(own).size).toBe(others.length);
    for (const b of own) expect(BIKE_IDS).toContain(b);
    expect(new Set(others.map((r) => r.name)).size).toBe(others.length);
  });

  it('keeps their paint on their bike alone, until you paint it yourself', () => {
    const skink = racerOf('skink').own;
    expect(coatFor('skink', 'bobber')).toEqual(skink?.coat);
    expect(coatFor('skink', 'racer')).toEqual(OWN_COAT);
    const mine = { ...OWN_COAT, main: '#112233' };
    expect(coatFor('skink', 'bobber', mine)).toEqual(mine);
  });

  it('puts a main racer on a machine of their own, the others on a bike of the garage', () => {
    keepBike('nomad');
    expect(rideOf('nine')).toBe('own');
    expect(rideName('nine')).toBe('the red speeder');
    expect(rideOf('skink')).toBe('bobber');
    // A machine of their own turns like the bike it is nearest to.
    expect(goesLike('nine', 'own')).toBe('speeder');
    expect(goesLike('nine', 'racer')).toBe('racer');
    expect(rideName('skink')).toBe('The Bobber');
    expect(rideOf('you')).toBe('nomad');
  });

  it('draws anybody by chance, but not you nor the one you look at', () => {
    const drawn = Array.from({ length: 100 }, (_, i) => randomRacer('nine', () => i / 100));
    expect(new Set(drawn)).toEqual(new Set(RACER_IDS.filter((r) => r !== 'you' && r !== 'nine')));
  });

  it('remembers who you were, and knows nobody it has not got', () => {
    expect(loadRacer()).toBe('you');
    keepRacer('ram');
    expect(loadRacer()).toBe('ram');
    window.localStorage.setItem('ride.racer', 'somebody');
    expect(loadRacer()).toBe('you');
  });

  it('does without storage', () => {
    const shut = () => {
      throw new Error('shut');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(shut);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(shut);
    keepRacer('ram');
    expect(loadRacer()).toBe('you');
  });
});
