import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CHEST, HEAD } from '@/components/tower/robots';
import { EYE, mood } from './alien-head';
import { musician } from './players';

const man = musician('afro', null, 0.4);
const skins: THREE.SkinnedMesh[] = [];
man.robot.group.children.forEach((o) => {
  if (o instanceof THREE.SkinnedMesh && o.skeleton.bones.length === 2) skins.push(o);
});
const lids: THREE.Object3D[] = [];
man.head.group.traverse((o) => {
  if (o.name === 'lid') lids.push(o);
});

describe('the head of the alien', () => {
  it('is one skin on the head and the chest', () => {
    expect(skins).toHaveLength(1);
    expect(skins[0].skeleton.bones).toEqual([man.robot.bones[HEAD], man.robot.bones[CHEST]]);
    const w = skins[0].geometry.attributes.skinWeight;
    const y = skins[0].geometry.attributes.position;
    for (let i = 0; i < w.count; i++) {
      expect(w.getX(i) + w.getY(i)).toBeCloseTo(1, 5);
      // The face goes with the head alone.
      if (y.getY(i) > -0.07) expect(w.getX(i)).toBe(1);
    }
  });

  it('has the same face left and right, with both eyes in it', () => {
    const g = skins[0].geometry;
    g.computeBoundingBox();
    const b = g.boundingBox as THREE.Box3;
    expect(b.max.x).toBeCloseTo(-b.min.x, 2);
    expect(lids).toHaveLength(2);
    for (const [i, s] of [1, -1].entries())
      expect(lids[i].parent?.parent?.position.x).toBeCloseTo(EYE.x * s, 1);
  });

  it('keeps his eyes open while he waits, and shuts them now and then in a solo', () => {
    const shut = (lid: number) => {
      man.head.lids(lid);
      let n = 0;
      for (let t = 0; t < 40; t += 0.1) {
        man.head.shine(1, t);
        if (lids[0].rotation.x > 0.5) n++;
      }
      return n / 400;
    };
    expect(shut(0.5)).toBeLessThan(0.1);
    expect(shut(0.92)).toBeGreaterThan(0.2);
    expect(shut(0.92)).toBeLessThan(0.6);
  });

  it('has a moustache on it', () => {
    expect(man.head.group.children.some((o) => o.name === 'moustache')).toBe(true);
  });

  it('changes its expression while he plays, and only howls when it is loud', () => {
    const faces = (loud: number) => Array.from({ length: 300 }, (_, i) => mood(i * 0.1, loud));
    for (const m of [...faces(0), ...faces(1)])
      for (const k of [m.scowl, m.smirk, m.howl]) {
        expect(k).toBeGreaterThanOrEqual(0);
        expect(k).toBeLessThanOrEqual(1);
      }
    expect(Math.max(...faces(0.2).map((m) => m.howl))).toBe(0);
    expect(Math.max(...faces(1).map((m) => m.howl))).toBeGreaterThan(0.9);
    expect(Math.max(...faces(0.2).map((m) => m.smirk))).toBeGreaterThan(0.9);
    const scowl = (loud: number) => faces(loud).reduce((a, m) => a + m.scowl, 0);
    expect(scowl(1)).toBeGreaterThan(scowl(0));
  });

  it('moves only the face: a scowl pulls the brow down, a howl the chin, a smirk one side up', () => {
    const g = skins[0].geometry;
    const at = g.attributes.position;
    const [scowl, smirk, howl] = g.morphAttributes.position as THREE.BufferAttribute[];
    const most = (m: THREE.BufferAttribute, way: 1 | -1) => {
      let k = 0;
      for (let i = 0; i < m.count; i++) if (m.getY(i) * way > m.getY(k) * way) k = i;
      return [at.getX(k), at.getY(k), m.getY(k)];
    };
    expect(most(scowl, -1)[1]).toBeGreaterThan(EYE.y);
    expect(most(howl, -1)[1]).toBeLessThan(-0.045);
    expect(most(smirk, 1)[0]).toBeGreaterThan(0.02);
    for (let i = 0; i < at.count; i++)
      if (at.getZ(i) <= 0) expect([scowl.getY(i), smirk.getY(i), howl.getY(i)]).toEqual([0, 0, 0]);
  });

  it('is light enough for a phone', () => {
    let n = 0;
    for (const o of [man.head.group, skins[0]])
      o.traverse((m) => {
        if (m instanceof THREE.Mesh) n += (m.geometry.index?.count ?? 0) / 3;
      });
    expect(n).toBeLessThan(39_000);
  });
});
