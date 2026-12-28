import { expect, it } from 'vitest';
import { bikeCue, bikeTone } from './bike-sound';
import { bikeOf } from './bikes';

it('has a cue for everything that happens, louder the harder', () => {
  expect(bikeCue({ type: 'boost' }).kind).toBe('sonic');
  expect(bikeCue({ type: 'leap' }).kind).toBe('sonic');
  const touch = (hard: number) => bikeCue({ type: 'touch', pos: [0, 0, 0], hard }).gain;
  expect(touch(1)).toBeGreaterThan(touch(0.1));
  expect(bikeCue({ type: 'bump', hard: 1 }).gain).toBeLessThanOrEqual(1);
});

it('sings higher with speed, roars on boost, and each bike in its own voice', () => {
  const tone = (speed: number, boost = 0, id: 'racer' | 'cruiser' = 'racer') =>
    bikeTone({ speed, boost, feel: bikeOf(id).feel }, 0);
  expect(tone(40).freq).toBeGreaterThan(tone(0).freq);
  expect(tone(40, 1).rumble).toBeGreaterThan(tone(40).rumble);
  expect(tone(0, 0, 'cruiser').freq).toBeLessThan(tone(0).freq);
});
