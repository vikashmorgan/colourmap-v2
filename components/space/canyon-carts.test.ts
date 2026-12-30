import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FOLK_POSES } from '@/components/canyon/folk-pack';
import { MARS_GROUND } from '@/lib/art/space';
import { atPush, PUSHERS, pusherAt } from '@/lib/art/space-canyon-carts';
import { cartsView, SHOWN } from './canyon-carts';

describe('the carts drawn', () => {
  const v = cartsView();
  const meshes = v.group.children as THREE.InstancedMesh[];
  const first = PUSHERS.findIndex((p) => p.s > 3500);
  const p = PUSHERS[first];

  it('stand on Mars in a few drawings, one robot behind each', () => {
    expect(v.group.position.y).toBe(MARS_GROUND);
    expect(meshes.length).toBeLessThan(12);
    expect(v.people).toHaveLength(PUSHERS.length);
    const at = pusherAt(PUSHERS[0], atPush(PUSHERS[0]));
    expect(v.people[0].at).toEqual(at);
    const m = new THREE.Matrix4();
    const spots = meshes
      .filter((k) => k.count > 0)
      .map((k) => {
        k.getMatrixAt(0, m);
        return new THREE.Vector3().setFromMatrixPosition(m).distanceTo(new THREE.Vector3(...at));
      });
    expect(Math.min(...spots)).toBeLessThan(0.01);
  });

  it('are pushed by robots who have the poses for it', () => {
    for (const who of v.people)
      for (const mood of [who.mood, ...(who.also ?? [])])
        expect(FOLK_POSES[who.name].map((k) => k.mood)).toContain(mood);
  });

  it('are run aside as you come, and then he lets go and waves', () => {
    v.update(0.02, { s: p.s - 90, off: 0 }, p.s - 100);
    expect(v.people[first].mood).toBe('push');
    expect(v.people[first].lively).toBeLessThan(-1.2);
    for (let i = 0; i < 90; i++) v.update(0.02, { s: p.s - 30, off: 0 }, p.s - 40);
    expect(v.people[first]).toMatchObject({ mood: 'wave', lively: 1 });
  });

  it('are drawn only near where you look from', () => {
    v.update(0.02, null, PUSHERS[0].s - SHOWN - 50);
    expect(meshes.every((k) => !k.visible)).toBe(true);
    v.update(0.02, null, p.s);
    expect(meshes.some((k) => k.visible && k.count > 0)).toBe(true);
  });
});
