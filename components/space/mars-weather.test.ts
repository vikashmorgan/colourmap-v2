import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STORM_EVERY, STORM_LAST } from '@/lib/art/mars-light';
import { spindrift, stormWall } from './mars-weather';

describe('weather over Mars', () => {
  it('shows the wall of dust only while a storm crosses', () => {
    const w = stormWall();
    const tick = w.userData.tick as (t: number) => void;
    tick(1);
    expect(w.visible).toBe(false);
    tick(STORM_EVERY - STORM_LAST / 2);
    expect(w.visible).toBe(true);
    tick(STORM_EVERY + 1);
    expect(w.visible).toBe(false);
  });

  it('streams sand off many crests in one drawing', () => {
    const m = spindrift(60);
    expect(m.userData.spindrift).toBe(60);
    expect((m.geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(60);
  });
});
