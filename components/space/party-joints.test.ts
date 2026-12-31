import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { racerBody } from '@/components/riders/cast';
import { velvet } from '@/components/riders/velvet';
import { jointed } from './party-joints';

const skinsOf = (root: THREE.Object3D) => {
  const skins: THREE.SkinnedMesh[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) skins.push(o);
  });
  return skins;
};
const hangsOn = (o: THREE.Object3D | null, joint: THREE.Object3D): boolean =>
  !!o && (o === joint || hangsOn(o.parent, joint));

describe('a racer off the bike', () => {
  it('moves by the joints everybody has, and his fingers by his hands', () => {
    const d = jointed(racerBody('nine', null));
    const joints = [
      d.hips,
      d.chest,
      d.head,
      ...[...d.arms, ...d.legs].flatMap((l) => [l.group, l.low, l.tip]),
    ];
    const skins = skinsOf(d.root);
    expect(skins.length).toBeGreaterThan(0);
    for (const s of skins)
      for (const b of s.skeleton.bones)
        expect(joints.includes(b) || d.arms.some((a) => hangsOn(b, a.tip))).toBe(true);
  }, 60_000);

  it('has trouser legs that face out all round', () => {
    const d = jointed(racerBody('nine', null));
    const [skin] = skinsOf(d.root).sort(
      (a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count,
    );
    const { position, normal, skinIndex, skinWeight } = skin.geometry.attributes;
    // His shins: every point of a leg seen from the middle of the leg.
    const low = d.legs.map((l) => l.low as THREE.Object3D);
    const [p, n] = [new THREE.Vector3(), new THREE.Vector3()];
    let [out, all] = [0, 0];
    for (let i = 0; i < position.count; i++) {
      const j = low.indexOf(skin.skeleton.bones[skinIndex.getX(i)]);
      if (j < 0 || skinWeight.getX(i) < 0.99) continue;
      p.fromBufferAttribute(position, i).applyMatrix4(skin.matrixWorld);
      n.fromBufferAttribute(normal, i).transformDirection(skin.matrixWorld);
      p.applyMatrix4(low[j].matrixWorld.clone().invert()).setY(0);
      n.transformDirection(low[j].matrixWorld.clone().invert());
      all++;
      if (p.dot(n) > 0) out++;
    }
    expect(all).toBeGreaterThan(100);
    expect(out / all).toBeGreaterThan(0.6);
  }, 60_000);

  it('keeps the head of the alien on his neck when he bends', () => {
    const d = jointed(velvet(null, false, true));
    const top = () => {
      d.root.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(d.root, true).max.y;
    };
    const before = top();
    d.head.position.y += 1;
    expect(top() - before).toBeCloseTo(1, 1);
  }, 60_000);
});
