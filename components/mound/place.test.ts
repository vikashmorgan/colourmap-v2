import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Place } from '@/components/blade/place';
import { newDuel } from '@/lib/art/blade-duel';
import { CAVE_IN, MOUND_HUNT, ROOMS } from '@/lib/art/mound-hunt';
import { inside } from '@/lib/art/mound-shape';
import { DEEP } from './earth';
import { moundPlace } from './place';

describe('the mound as a place to fight', () => {
  // Skinning it takes seconds here, so every test looks at the same one.
  let p: Place;
  const hunt = (stage = 0) => newDuel(stage, () => 0.5, CAVE_IN, MOUND_HUNT);
  const step = (d: ReturnType<typeof hunt>, secs: number) => {
    for (let t = 0; t < secs; t += 0.1) {
      p.follow?.(d, 0.1);
      p.step(t, 0.1, []);
    }
  };
  beforeAll(() => {
    p = moundPlace(true);
  }, 60_000);

  it('brings its own rules, its own beasts and its own power', () => {
    expect(p.quest).toBe(MOUND_HUNT);
    expect(p.power).toBe(CAVE_IN);
    expect(p.beasts?.cast.map(([k]) => k)).toEqual(['mason', 'warden', 'queen']);
    expect(p.beasts?.build('mason', null, 0).kind).toBe('mason');
  });

  it('is day at the foot and its own light inside', () => {
    step(hunt(), 1);
    expect(DEEP.value).toBeLessThan(0.05);
    const d = hunt(2);
    d.you.pos = [...ROOMS[2].at];
    step(d, 3);
    expect(DEEP.value).toBeGreaterThan(0.95);
  });

  it('keeps a way shut until its room is won, then lets the earth fall', () => {
    const doors = () => {
      let shut = 0;
      p.stage?.traverse((o) => {
        if (o.name === 'plug' && o.visible) shut++;
      });
      return shut;
    };
    const d = hunt();
    step(d, 0.2);
    expect(doors()).toBe(3);
    d.stage = 0;
    d.wait = 1;
    step(d, 0.2);
    expect(doors()).toBe(2);
  });

  it('raises a bud where a mason builds, and lets it crumble', () => {
    const shown = () => {
      let n = 0;
      p.stage?.traverse((o) => {
        if (o.name === 'bud' && o.visible) n++;
      });
      return n;
    };
    const d = hunt();
    d.buds.push({ id: 4, pos: [3, 2], grown: 0.6 } as (typeof d.buds)[number]);
    step(d, 0.3);
    expect(shown()).toBe(1);
    d.buds.length = 0;
    step(d, 1);
    expect(shown()).toBe(0);
  });

  it('keeps the camera in the hollow with you', () => {
    const d = hunt(1);
    d.you.pos = [ROOMS[1].at[0], ROOMS[1].at[1] - ROOMS[1].r + 1];
    step(d, 0.2);
    const eye = new THREE.Vector3(d.you.pos[0], 3, d.you.pos[1] - 12);
    p.eye?.(eye);
    expect(inside(eye.x, eye.y, eye.z)).toBeLessThan(0);
  });

  it('brings the roof down where the Force calls it', () => {
    expect(() => {
      for (let age = 0; age < CAVE_IN.over + 0.2; age += 0.1) p.force?.([1, 1], age, [0, 7]);
      p.near?.(6);
    }).not.toThrow();
  });
});
