import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Kit, place } from '@/components/lake/kit';
import { hang, PHOTOS, PICTURE, photoSkin } from './photos';

describe('the photographs on the wall', () => {
  it('are one sheet of sixteen, and each frame shows its own', () => {
    expect(existsSync(`public${PICTURE}`)).toBe(true);
    expect(new Set(PHOTOS).size).toBe(PHOTOS.length);
    const g = hang(
      new Kit(false),
      place(0, 0, 0),
      PHOTOS.map((of, i) => ({ of, x: i, y: 1.5, wide: 0.6 })),
    );
    const uv = g.attributes.uv;
    const seen = new Set<string>();
    PHOTOS.forEach((_, i) => {
      const [u, v] = [0, 2].map((c) => [uv.getX(i * 4 + c), uv.getY(i * 4 + c)]);
      expect(v[0] - u[0]).toBeCloseTo(0.25);
      expect(v[1] - u[1]).toBeCloseTo(0.25);
      expect(Math.min(...u, ...v)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...u, ...v)).toBeLessThanOrEqual(1);
      seen.add(u.join());
    });
    expect(seen.size).toBe(PHOTOS.length);
  });

  it('are printed on paper that takes the light of the room', () => {
    expect(photoSkin().type).toBe('MeshStandardMaterial');
    expect(photoSkin().map).not.toBeNull();
  });
});
