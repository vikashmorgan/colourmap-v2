import { existsSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { frameOf } from '@/components/robot-builder/portrait';
import {
  SMALL_ARMS,
  SMALL_BODIES,
  SMALL_FEET,
  SMALL_HATS,
  SMALL_HEADS,
  SMALL_LEGS,
  SMALL_LIGHTS,
  SMALL_PACKS,
  SMALL_ROBOTS,
  SMALL_WALKS,
  SMALL_WEAR,
} from '@/lib/art/small-robots';
import { PICTURED, type Pictured, subjectOf } from './portrait';

const LISTS: Record<Pictured, readonly { id: string }[]> = {
  start: SMALL_ROBOTS,
  head: SMALL_HEADS,
  hat: SMALL_HATS,
  body: SMALL_BODIES,
  arms: SMALL_ARMS,
  legs: SMALL_LEGS,
  feet: SMALL_FEET,
  pack: SMALL_PACKS,
  wear: SMALL_WEAR,
  light: SMALL_LIGHTS,
  walk: SMALL_WALKS,
};

describe('what stands on the shelves of the bench', () => {
  it.each(PICTURED)('has a picture of every %s', (key) => {
    for (const { id } of LISTS[key])
      if (id !== 'none')
        expect(existsSync(`public/small-robots/${key}-${id}.webp`), `${key}-${id}`).toBe(true);
  });

  it.each(PICTURED)('shows the %s by itself, no glow round it', (key) => {
    const { id } = LISTS[key][LISTS[key].length - 1];
    const s = subjectOf(key, id, null, false);
    const { high, box } = frameOf(s);
    expect(box.isEmpty()).toBe(false);
    expect(high).toBeLessThan(1.8);
    s.what.traverse((o) => {
      if (o instanceof THREE.Mesh && o.visible)
        expect(o.material.blending).not.toBe(THREE.AdditiveBlending);
    });
  });
});
