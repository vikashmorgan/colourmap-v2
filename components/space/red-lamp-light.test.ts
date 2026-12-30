import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LampLight, morse, RINGS } from './red-lamp-light';

const rings = (l: LampLight) => {
  const on: number[] = [];
  l.group.traverse((o) => {
    if (o.name === 'ring')
      on.push(((o as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uOn.value);
  });
  return on;
};
const run = (l: LampLight, from: number, secs: number) => {
  for (let t = from; t < from + secs; t += 0.05) l.update(t);
};

describe('the light of the Red Lamp Station', () => {
  it('blinks three short and one long', () => {
    let [long, was, n] = [0, false, 0];
    for (let t = 0; t < 5.2; t += 0.01) {
      const on = morse(t) === 1;
      if (on && !was) n++;
      if (on && n === 4) long += 0.01;
      was = on;
    }
    expect(n).toBe(4);
    expect(long).toBeGreaterThan(1);
    expect(morse(1.2 + 5.2)).toBeCloseTo(morse(1.2));
  });

  it('comes on floor by floor, and is all there by itself', () => {
    const l = new LampLight();
    run(l, 0, 1);
    expect(Math.min(...rings(l))).toBeGreaterThan(0.8);
    l.set(1);
    run(l, 1, 6);
    const [a, b, c] = rings(l);
    expect(rings(l)).toHaveLength(RINGS.length);
    expect(a).toBeGreaterThan(0.8);
    expect(b).toBeLessThan(0.05);
    expect(c).toBeLessThan(0.05);
  });

  it('is drawn light: no lamp that would have every shader made anew', () => {
    let lamps = 0;
    new LampLight().group.traverse((o) => {
      if (o instanceof THREE.Light) lamps++;
    });
    expect(lamps).toBe(0);
  });
});
