import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { newDuel } from '@/lib/art/blade-duel';
import { DuelBody } from './body';
import { BONE, limbBone, livingMats, musclesOf, ScaleMan } from './scale-man';

const DT = 1 / 60;
const KINDS = ['hunter', 'stalker'] as const;

describe('a living lizard man', () => {
  it('numbers the bones of its limbs without two alike', () => {
    const all = [false, true].flatMap((leg) =>
      [0, 1].flatMap((s) => [0, 1, 2, 3].map((p) => limbBone(leg, s, p))),
    );
    expect(new Set(all).size).toBe(16);
    expect(Math.min(...all)).toBe(BONE.arm);
    expect(Math.max(...all)).toBeLessThan(BONE.tail);
  });

  it('has muscles on every bone, the hunter more than the stalker', () => {
    const thick = KINDS.map((k) => {
      const { all, trunk } = musclesOf(k);
      expect(new Set(all.map((l) => l.bone)).size).toBeGreaterThan(20);
      expect(trunk.length).toBeLessThan(all.length);
      return trunk.reduce((a, l) => a + l.r0, 0) / trunk.length;
    });
    expect(thick[0]).toBeGreaterThan(thick[1]);
  });

  it('has a racer with all its limbs, and a smooth head and neck', () => {
    expect(new Set(musclesOf('racer').all.map((l) => l.bone)).size).toBeGreaterThan(20);
    const [chest, hips] = [new THREE.Group(), new THREE.Group()];
    const corners = (kind: 'racer' | 'stalker') => {
      const man = new ScaleMan(kind, livingMats(kind, null), chest, hips, null, false);
      const horn = man.root.children.filter((m) => m instanceof THREE.SkinnedMesh)[1];
      const bone = (horn as THREE.SkinnedMesh).geometry.attributes.skinIndex;
      return Array.from({ length: bone.count }, (_, i) => bone.getX(i));
    };
    expect(corners('stalker')).toContain(BONE.neck);
    expect(corners('racer')).not.toContain(BONE.neck);
    expect(corners('racer')).not.toContain(limbBone(false, 0, 1));
  });

  it('is one skin all over', () => {
    const m = livingMats('hunter', null);
    expect(m.suit).toBe(m.plate);
    expect(m.suit.userData.living).toBe(true);
  });

  it.each(KINDS)('%s: its skin follows the bones wherever it goes', (kind) => {
    const b = new DuelBody(kind, null, undefined, false);
    const f = { ...newDuel().you, kind };
    const skins: THREE.SkinnedMesh[] = [];
    b.group.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) skins.push(o);
    });
    expect(skins.length).toBeGreaterThan(2);
    const p = new THREE.Vector3();
    const tall = () => {
      b.group.updateMatrixWorld(true);
      const [skin] = skins;
      skin.skeleton.update();
      const box = new THREE.Box3();
      for (let i = 0; i < skin.geometry.attributes.position.count; i += 7) {
        skin.getVertexPosition(i, p);
        box.expandByPoint(p.applyMatrix4(skin.matrixWorld));
      }
      return box;
    };
    for (let i = 0; i < 30; i++) b.update(f, DT, 3);
    const ready = tall();
    // On the floor, as tall as somebody, nothing torn off.
    expect(ready.min.y).toBeGreaterThan(-0.15);
    expect(ready.max.y).toBeGreaterThan(1.2);
    expect(ready.max.y).toBeLessThan(2.6);
    f.pos = [4, 0];
    b.update(f, DT, 3);
    for (let i = 0; i < 40; i++) b.update(f, DT, 3);
    expect(tall().getCenter(p).x).toBeGreaterThan(2.5);
    b.dispose();
  });
});
