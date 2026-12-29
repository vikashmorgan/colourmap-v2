import { describe, expect, it } from 'vitest';
import { Kit, place } from '@/components/lake/kit';
import { lit, NEON, neon, neonSkin, wide } from './neon';

describe('neon letters', () => {
  it('bends a word out of glass, in the middle and as high as asked, on rails behind it', () => {
    const [glass, k] = [new Kit(false), new Kit(false)];
    neon(glass, k, 'SUMP', 0.5, place(0, 2, 0), lit(NEON.red), lit(NEON.teal));
    const [g, back] = [glass.done(), k.done()];
    g.computeBoundingBox();
    back.computeBoundingBox();
    const b = g.boundingBox as NonNullable<typeof g.boundingBox>;
    expect(b.max.y - b.min.y).toBeCloseTo(0.5, 0);
    expect(Math.abs(b.max.x + b.min.x)).toBeLessThan(0.15);
    expect(b.max.x - b.min.x).toBeLessThan(wide('SUMP') * 0.5 + 0.1);
    expect(back.boundingBox?.max.z).toBeLessThan(b.min.z);
  });

  it('shines in its own colour, whatever the light', () => {
    expect(neonSkin().type).toBe('MeshBasicMaterial');
    expect(wide('SU')).toBeGreaterThan(wide('S'));
  });
});
