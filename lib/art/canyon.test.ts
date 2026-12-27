import { describe, expect, it } from 'vitest';
import { CRAGS, canyonPosts, SEEN_FROM, TORCHES, WATCHER } from './canyon';
import { inTown, OUTPOST } from './faction-towns';
import { COMES_IN } from './outpost-tale';
import { GAP, startOf } from './story';

/** How far a point is from the nearest thing you cannot walk through. */
const room = (x: number, z: number) =>
  Math.min(...canyonPosts().map((p) => Math.hypot(p.x - x, p.z - z) - p.r));

describe('the canyon', () => {
  it('has rock on both sides of the way', () => {
    const { at } = startOf('gap');
    const [dx, dz] = [GAP[0] - at[0], GAP[1] - at[1]];
    const long = Math.hypot(dx, dz);
    const beside = CRAGS.filter((c) => {
      const along = ((c.x - at[0]) * dx + (c.z - at[1]) * dz) / long;
      return along > 0 && along < long + 10;
    }).map((c) => Math.sign((c.x - at[0]) * dz - (c.z - at[1]) * dx));
    expect(beside.filter((s) => s > 0).length).toBeGreaterThan(1);
    expect(beside.filter((s) => s < 0).length).toBeGreaterThan(1);
  });

  it('leaves the way through free, from the fire to the mouth and on into the crack', () => {
    const way = [startOf('gap').at, GAP, inTown(OUTPOST, ...COMES_IN.at)];
    for (let i = 0; i < way.length - 1; i++)
      for (let u = 0; u <= 1; u += 0.02) {
        const [a, b] = [way[i], way[i + 1]];
        expect(room(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)).toBeGreaterThan(2);
      }
  });

  it('burns in the open, not inside a rock', () => {
    for (const { off, r } of TORCHES)
      expect(room(GAP[0] + off[0], GAP[1] + off[1])).toBeGreaterThan(-r);
  });

  it('has him on the top of a crag, where nothing nearer hides him from the camp', () => {
    const [x, y, z] = WATCHER;
    const [first, ...others] = CRAGS;
    expect([x, z]).toEqual([first.x, first.z]);
    const [ex, ez] = SEEN_FROM;
    const foot = y - first.high * 1.005;
    for (const c of others) {
      const long = Math.hypot(x - ex, z - ez);
      const along = ((c.x - ex) * (x - ex) + (c.z - ez) * (z - ez)) / long;
      const aside = Math.abs((c.x - ex) * (z - ez) - (c.z - ez) * (x - ex)) / long;
      if (along > 0 && along < long && aside < c.r)
        expect(foot + c.high).toBeLessThan(foot + (first.high * along) / long);
    }
  });
});
