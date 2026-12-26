import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

const around = vi.hoisted(() => ({ update: vi.fn() }));
// What lies round an arena (the jungle, the mine) has its own tests and takes long to grow.
vi.mock('@/components/space/duel-arenas', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/components/space/duel-arenas')>();
  const three = await import('three');
  return {
    ...real,
    aroundArena: () => ({
      group: new three.Group(),
      background: new three.Color('#a06030'),
      fog: null,
      update: around.update,
    }),
  };
});

import { NEAR } from '@/components/space/arena-kit';
import { ARENA_IDS, ARENAS, FORCE, VISTAS } from '@/lib/art/duel-arenas';
import { arenaPlace, arenaPower } from './arena-place';

describe('an arena as a place to fight', () => {
  it.each(ARENA_IDS)('puts the %s and its Force under the fight', (id) => {
    const p = arenaPlace(id, {} as THREE.WebGLRenderer, true);
    expect(p.stage?.position.toArray()).toEqual([...ARENAS[id].at]);
    expect(p.power).toMatchObject({ name: FORCE[id].name, over: FORCE[id].over });
    expect(p.vistas).toEqual(VISTAS[id]);
    const camera = new THREE.PerspectiveCamera();
    p.step(1, 1 / 60, [], camera);
    expect(around.update).toHaveBeenLastCalledWith(1, camera);
    p.force([0, 0], FORCE[id].wind, [0, 5]);
    p.force([0, 0], -1, [0, 5]);
    p.near?.(6);
    expect(NEAR.value).toBe(6);
    p.dispose?.();
  });

  it('gives each a different use', () => {
    expect(ARENA_IDS.map((id) => arenaPower(id).does)).toEqual([
      'hold',
      'wall',
      'strike',
      'strike',
      'strike',
      'hold',
    ]);
    expect(ARENA_IDS.filter((id) => arenaPower(id).fromCaller)).toEqual(['dome']);
    const jet = arenaPower('mine');
    expect(jet.touches([2, 0], FORCE.mine.wind + 0.3, [2, 0], { from: [0, 5], y: 0 })).toBe(true);
    expect(jet.touches([2, 0], FORCE.mine.wind + 0.3, [8, 0], { from: [0, 5], y: 0 })).toBe(false);
  });
});
