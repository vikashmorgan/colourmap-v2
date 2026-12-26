import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { eggShape } from '@/components/space/mars-eggs';
import { BUBBLE, hangEgg, newEggs, type SkyEgg } from '@/lib/art/dali-eggs';
import { buildBubbles } from './bubbles';
import { buildEggs } from './eggs';

const view = buildBubbles(eggShape());
afterAll(() => view.dispose());
const egg = (pop: number): SkyEgg => ({
  id: 1,
  kind: 'egg',
  pos: [0, 0],
  high: 20,
  half: 4,
  since: 30,
  pop,
});
const at = new THREE.Matrix4().makeScale(4, 4, 4).setPosition(1, 2, 3);
const look = (...pops: number[]) => {
  view.update(
    0,
    pops.map((p) => ({ egg: egg(p), at })),
  );
  return view.group.children.filter((o) => o.visible) as THREE.Group[];
};
const seen = (g: THREE.Object3D) => g.children.map((o) => o.visible);

describe('an egg that goes like a bubble', () => {
  it('loses its gold from the top, then is film alone, then drops alone', () => {
    const [g] = look(0.1);
    expect(seen(g)).toEqual([true, true, false]);
    const gold = (g.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    const whole = gold.uniforms.uDone.value;
    look(BUBBLE.drain * 0.8);
    expect(gold.uniforms.uDone.value).toBeLessThan(whole - 1);
    look((BUBBLE.drain + BUBBLE.burst) / 2);
    expect(seen(g)).toEqual([false, true, false]);
    look(BUBBLE.burst + 0.1);
    expect(seen(g)).toEqual([false, true, true]);
    look(BUBBLE.gone - 0.5);
    expect(seen(g)).toEqual([false, false, true]);
  });

  it('is where the egg was, and several go at once', () => {
    const two = look(0.5, 2);
    expect(two).toHaveLength(2);
    expect(new THREE.Vector3().setFromMatrixPosition(two[1].matrix).toArray()).toEqual([1, 2, 3]);
    expect(look()).toHaveLength(0);
  });

  it('takes the place of the golden egg only when its turn comes', () => {
    const all = buildEggs(null);
    const eggs = newEggs();
    hangEgg(eggs, 0);
    const golden = all.group.children[0] as THREE.InstancedMesh;
    eggs.sky[0].pop = -0.5;
    all.update(0, eggs, null, () => 0);
    expect(golden.count).toBe(1);
    eggs.sky[0].pop = 0.5;
    all.update(0, eggs, null, () => 0);
    expect(golden.count).toBe(0);
    all.dispose();
  });
});
