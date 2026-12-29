import { expect, it } from 'vitest';
import { Kit, place } from '@/components/lake/kit';
import { JUKE, jukebox } from './jukebox';

it('is a jukebox as high as its plan says, with light in its glass', () => {
  const [k, glass] = [new Kit(false), new Kit(false)];
  jukebox(k, glass, place(0, 0, 0));
  const [g, light] = [k.done(), glass.done()];
  g.computeBoundingBox();
  const { min, max } = g.boundingBox as NonNullable<typeof g.boundingBox>;
  expect(min.y).toBeCloseTo(0, 1);
  expect(max.y).toBeGreaterThan(JUKE.high - 0.1);
  expect(light.attributes.position.count).toBeGreaterThan(0);
});
