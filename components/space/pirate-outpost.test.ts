import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { OUTPOST } from '@/lib/art/faction-towns';
import { HEARTH, laneAt } from '@/lib/art/outpost';
import { TownMap } from '@/lib/art/town-walk';
import { pirateOutpost } from './pirate-outpost';

const town = pirateOutpost(() => 0);
const map = new TownMap(OUTPOST.r + 80, () => 0);
town.traverse((o) => {
  if (!(o instanceof THREE.Mesh) || !o.castShadow || o.userData.cloth) return;
  const { index, attributes } = o.geometry as THREE.BufferGeometry;
  if (index) map.read(attributes.position.array, index.array);
});

describe('the hidden outpost', () => {
  it('is open from the sand through the crack to the fire', () => {
    for (let x = -150; x <= HEARTH.x - 6; x += 1)
      expect(map.nearest(x, laneAt(x).mid, 2.5), `at ${x}`).not.toBeNull();
  });

  it('has rock you cannot walk through on both sides, and at the back', () => {
    for (const x of [-60, -40, 0, 25])
      for (const s of [-1, 1]) {
        const { mid, half } = laneAt(x);
        const shut = [0, 1, 2, 3, 4].some((d) => !map.free(x, mid + s * (half + d - 1)));
        expect(shut, `at ${x}, ${s}`).toBe(true);
      }
    // Walking on from the camp in any line, you come to rock.
    for (let z = -16; z <= -4; z += 2) {
      const on = Array.from({ length: 80 }, (_, i) => 50 + i * 0.5);
      expect(
        on.some((x) => !map.free(x, z)),
        `along ${z}`,
      ).toBe(true);
    }
  });

  it('is lit by its fire, which breathes', () => {
    const light = town.children.find((o) => o instanceof THREE.PointLight) as THREE.PointLight;
    const at = (t: number) => {
      (town.userData.tick as (t: number) => void)(t);
      return light.intensity;
    };
    const all = Array.from({ length: 30 }, (_, i) => at(i * 0.4));
    expect(Math.min(...all)).toBeGreaterThan(50);
    expect(Math.max(...all)).toBeGreaterThan(Math.min(...all) * 1.2);
  });
});
