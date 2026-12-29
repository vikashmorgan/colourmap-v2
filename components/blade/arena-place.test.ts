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
import { type Duel, newDuel } from '@/lib/art/blade-duel';
import { ARENA_IDS, ARENAS, FORCE, VISTAS } from '@/lib/art/duel-arenas';
import { ARENA_BLASTS } from '@/lib/art/far-blast';
import { arenaPlace, arenaPower } from './arena-place';

describe('an arena as a place to fight', () => {
  const open = ARENA_IDS.filter((id) => ARENA_BLASTS[id]);
  it.each(open)('has the far explosion go off when the %s camera looks its way', (id) => {
    const p = arenaPlace(id, {} as THREE.WebGLRenderer, true);
    const camera = new THREE.PerspectiveCamera();
    p.stage?.add(camera);
    const cloud = p.group.getObjectByName('glow')?.parent as THREE.Object3D;
    const best = VISTAS[id][0] + (ARENA_BLASTS[id]?.aside ?? 0);
    const look = (way: number, secs: number) => {
      camera.position.set(0, 3, 0);
      camera.rotation.set(0, way + Math.PI, 0);
      p.group.updateMatrixWorld(true);
      for (let t = 0; t < secs; t += 0.1) {
        p.step(t, 0.1, [], camera);
        p.follow?.({ lock: null } as Duel, 0.1);
      }
    };
    look(best + Math.PI, 3);
    expect(cloud.visible).toBe(false);
    look(best, 0.3);
    expect(cloud.visible).toBe(true);
    p.dispose?.();
  });

  it('has none in the throne room, which has no sky', () => {
    const p = arenaPlace('throne', {} as THREE.WebGLRenderer, true);
    p.step(1, 0.1, [], new THREE.PerspectiveCamera());
    p.follow?.({ lock: null } as Duel, 99);
    expect(p.group.getObjectByName('glow')).toBeUndefined();
    p.dispose?.();
  });

  it('lets the mine feel who runs past its fires', () => {
    const p = arenaPlace('mine', {} as THREE.WebGLRenderer, true);
    const d = newDuel(1);
    const flames = p.group.getObjectByName('flames') as THREE.InstancedMesh;
    d.you.pos = [12.5, 0];
    d.you.vel = [0, 9];
    for (let i = 0; i < 12; i++) {
      p.follow?.(d, 1 / 60);
      p.step(i / 60, 1 / 60, []);
    }
    const blown = flames.geometry.getAttribute('aBlown').array as Float32Array;
    expect(Math.max(...blown.filter((_, i) => i % 4 === 1))).toBeGreaterThan(0.1);
    p.dispose?.();
  });

  it('has small robots on the steps of the mine, and one comes to you when you win', () => {
    const p = arenaPlace('mine', {} as THREE.WebGLRenderer, true);
    const d = newDuel(1);
    const small = p.stage?.getObjectByName('small robots') as THREE.Group;
    p.follow?.(d, 1 / 30);
    const away = () => Math.hypot(...small.children.map((o) => o.position.length()));
    const before = away();
    d.over = 'won';
    for (let i = 0; i < 300; i++) p.follow?.(d, 1 / 30);
    const [friend] = small.children;
    expect(
      Math.hypot(friend.position.x - d.you.pos[0], friend.position.z - d.you.pos[1]),
    ).toBeLessThan(3);
    expect(away()).toBeLessThan(before);
    p.dispose?.();
    const temple = arenaPlace('temple', {} as THREE.WebGLRenderer, true);
    expect(temple.stage?.getObjectByName('small robots')).toBeUndefined();
    temple.dispose?.();
  });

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
      'wall',
      'strike',
    ]);
    expect(ARENA_IDS.filter((id) => arenaPower(id).fromCaller)).toEqual(['dome']);
    const jet = arenaPower('mine');
    expect(jet.touches([2, 0], FORCE.mine.wind + 0.3, [2, 0], { from: [0, 5], y: 0 })).toBe(true);
    expect(jet.touches([2, 0], FORCE.mine.wind + 0.3, [8, 0], { from: [0, 5], y: 0 })).toBe(false);
  });
});
