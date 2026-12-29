import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CANYON_TRACK } from '@/lib/art/race-track';
import { newRally } from '@/lib/art/space-rally';
import { onBike, RIDERS, type RiderId } from './canyon-riders';

describe('the riders of the Canyon Race', () => {
  it('are the rivals of its track, each on another bike', () => {
    expect(Object.keys(RIDERS).sort()).toEqual([...CANYON_TRACK.rivals].sort());
    expect(new Set(Object.values(RIDERS).map((r) => r.bike)).size).toBe(5);
  });

  it.each(Object.keys(RIDERS) as RiderId[])('%s goes where the race puts them, and leans', (id) => {
    const on = onBike(id, null, false);
    const c = newRally(CANYON_TRACK).racers.find((r) => r.id === id);
    if (!c) throw new Error('not on the grid');
    c.speed = 100;
    c.roll = 0.5;
    on.update(c, 0, 0.03, 0);
    c.yaw += 0.02;
    on.update(c, 0.03, 0.03, 0);
    expect(on.group.visible).toBe(true);
    expect(on.group.position.x).toBeCloseTo(c.pos[0]);
    expect(on.group.rotation.z).toBeCloseTo(0.5);
    // Mars keeps no copy of a shape the graphics card has, so nobody may be measured after that.
    on.group.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) expect(o.boundingSphere?.radius).toBeGreaterThan(0.1);
    });
  });
});
