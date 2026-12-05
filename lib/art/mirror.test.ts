import { describe, expect, it } from 'vitest';

import { MIRROR, mirrorRect } from '@/lib/art/mirror';

describe('the rear-view mirror (2026-12-05: "so u see behind")', () => {
  it('sits small at the top centre, in its own shape', () => {
    const r = mirrorRect(1200, 700);
    expect(r.width).toBe(Math.round(1200 * MIRROR.SHARE));
    expect(r.left + r.width / 2).toBeCloseTo(600, 0);
    expect(r.top).toBe(MIRROR.TOP);
    expect(r.width / r.height).toBeCloseTo(MIRROR.ASPECT, 1);
  });

  it('never grows past its widest on a big screen', () => {
    expect(mirrorRect(3840, 2160).width).toBe(MIRROR.MAX);
  });
});
