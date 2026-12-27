import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MAIN_CAPES } from '@/lib/art/main-cape';
import { saddle } from './rebel-cape';
import { buildYou, type RebelView } from './rebels';

const cloth = (v: RebelView) => v.group.getObjectByName('cape') as THREE.Mesh | undefined;
/** The middle of its hem, in his own space. */
const hem = (v: RebelView) => {
  const at = (cloth(v) as THREE.Mesh).geometry.attributes.position;
  const sum = new THREE.Vector3();
  for (let i = at.count - 31; i < at.count; i++)
    sum.add(new THREE.Vector3().fromBufferAttribute(at, i));
  return sum.divideScalar(31);
};
/** Lets him go for a while; gives back where the hem was on the whole (z), as it never lies still. */
const go = (v: RebelView, secs: number, speed: number) => {
  let sum = 0;
  let n = 0;
  for (let t = 0; t < secs; t += 1 / 60) {
    v.group.position.z += speed / 60;
    v.update(t, speed ? 1 : 0);
    v.flow(1 / 60);
    if (t < secs / 2 || !cloth(v)) continue;
    sum += hem(v).z;
    n++;
  }
  return sum / n;
};

describe('his cape in the game', () => {
  it('can be any of them, and only the yellow robot wears one', () => {
    for (const cape of MAIN_CAPES)
      expect(!!cloth(buildYou('yellow', null, false, cape)), cape).toBe(cape !== 'none');
    expect(cloth(buildYou('lantern', null, false, 'cape'))).toBeUndefined();
  });

  it('hangs when he stands, streams when he runs, and falls again', () => {
    const v = buildYou('yellow', null, false, 'cape');
    const still = go(v, 5, 0);
    const running = go(v, 5, 7);
    expect(running).toBeLessThan(still - 0.2);
    expect(go(v, 5, 0)).toBeGreaterThan(running + 0.15);
    v.dispose();
  });

  it('lies on the back of what he rides, never through it', () => {
    const v = buildYou('yellow', null, false, 'greatcape');
    for (let i = 0; i < 150; i++) {
      v.ride({
        grip: new THREE.Vector3(0.1, 1.35, 0.75),
        yaw: 0,
        tilt: 0,
        up: 0,
        kick: 0,
        lean: 0.1,
        bank: 0,
      });
      v.flow(1 / 60, saddle);
    }
    const at = (cloth(v) as THREE.Mesh).geometry.attributes.position;
    for (let i = 0; i < at.count; i++)
      expect(at.getY(i)).toBeGreaterThan(saddle(at.getX(i)) - 0.06);
    v.dispose();
  });

  it('survives a jump to another place', () => {
    const v = buildYou('yellow', null, false, 'cape');
    go(v, 0.5, 0);
    v.group.position.set(900, 40, -300);
    v.group.rotation.y = 2;
    go(v, 1, 0);
    const top = 1.6;
    expect(hem(v).distanceTo(new THREE.Vector3(0, top, 0))).toBeLessThan(1.6);
    v.dispose();
  });
});
