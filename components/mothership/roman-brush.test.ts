import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type BrushDye, romanBrush } from './roman-brush';
import { stuffs } from './tailor';

/** A round head of 10 cm, from the brow over the top to the nape. */
const round = (t: number) =>
  new THREE.Vector3(0, 0.1 * Math.sin(t * Math.PI), 0.1 * Math.cos(t * Math.PI));

function bristles(fine: boolean, crown = round) {
  const g = romanBrush(stuffs(null), crown, fine);
  g.updateMatrixWorld(true);
  const at: THREE.Vector3[] = [];
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.part !== 'bristles') return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++)
      at.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  });
  return at;
}
const top = (of: THREE.Vector3[]) => Math.max(...of.map((v) => v.y));

describe('the Roman brush', () => {
  it('stands as high over the brow as on top of the head, and comes down at the back', () => {
    const all = bristles(true);
    expect(all.length).toBeGreaterThan(500);
    const high = top(all);
    const front = top(all.filter((v) => v.z > 0.09));
    const back = top(all.filter((v) => v.z < -0.15));
    expect(high - front).toBeLessThan(0.02);
    expect(back).toBeLessThan(high - 0.05);
  });

  it('leaves the forehead bare: nothing of it is low in front', () => {
    for (const v of bristles(true).filter((b) => b.z > 0.05)) expect(v.y).toBeGreaterThan(0.085);
  });

  it('comes in red and in the brown of the fur jackets', () => {
    const red = (dye?: BrushDye) => {
      let c = 0;
      romanBrush(stuffs(null), round, true, dye).traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.userData.part !== 'bristles') return;
        const [r, gr] = [0, 1].map((k) => {
          const a = o.geometry.attributes.color;
          let sum = 0;
          for (let i = 0; i < a.count; i++) sum += a.getComponent(i, k);
          return sum;
        });
        c = r / gr;
      });
      return c;
    };
    expect(red('red')).toBeGreaterThan(2 * red('brown'));
    // Sand unless somebody asks for another: red is for a leader.
    expect(red()).toBeCloseTo(red('sand'), 5);
    expect(red('red')).toBeGreaterThan(2 * red('sand'));
  });

  it('follows the line of whatever head it is given', () => {
    const lower = bristles(true, (t) => round(t).add(new THREE.Vector3(0, -0.05, 0)));
    expect(top(bristles(true)) - top(lower)).toBeCloseTo(0.05, 2);
  });

  it('has fewer bristles on a phone', () => {
    expect(bristles(false).length).toBeLessThan(bristles(true).length);
  });
});
