import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MOST_PLATES, Plates, type Shown, write } from './plates';

const plate = (o: Partial<Shown> = {}): Shown => ({
  at: [0, 1, 0],
  yaw: 0,
  w: 2,
  h: 1,
  text: 'A thought',
  round: 0,
  u: 0,
  lit: 0.9,
  seen: 1,
  ...o,
});
/** Every letter is half as wide as it is high. */
function pen() {
  const said: { text: string; size: number }[] = [];
  const size = () => Number(/(\d+)px/.exec(c.font)?.[1]);
  const c = {
    font: '',
    save() {},
    restore() {},
    translate() {},
    measureText: (t: string) => ({ width: t.length * size() * 0.5 }),
    fillText: (text: string) => said.push({ text, size: size() }),
  };
  return { c: c as unknown as CanvasRenderingContext2D, said };
}

describe('the letters on a plate', () => {
  it('say all of it, as large as they can', () => {
    const [short, long] = [pen(), pen()];
    write(short.c, 0, 0, plate({ text: 'News' }));
    const text = 'They start with who you are and we start with what you wish for';
    write(long.c, 0, 0, plate({ text, sub: 'Yours' }));
    expect(short.said[0].size).toBeGreaterThan(long.said[0].size);
    // The small word stands under the others.
    expect(long.said.pop()?.text).toBe('Yours');
    expect(long.said.map((l) => l.text).join(' ')).toBe(text);
  });
});

describe('the plates', () => {
  it('fly to where they belong', () => {
    const p = new Plates();
    p.set([plate()], true);
    p.set([plate({ at: [1, 1, 0] })]);
    p.update(0.1);
    expect(p.now[0].at[0]).toBeGreaterThan(0);
    expect(p.now[0].at[0]).toBeLessThan(1);
    for (let i = 0; i < 40; i++) p.update(0.1);
    expect(p.now[0].at[0]).toBeCloseTo(1);
    p.dispose();
  });
  it('tell which one you touch, the nearest first, and none that is not there', () => {
    const p = new Plates();
    p.set([plate(), plate({ at: [0, 1, 1] }), plate({ at: [0, 1, 2], seen: 0 })], true);
    const at = (x: number, y: number) =>
      p.hit(new THREE.Ray(new THREE.Vector3(x, y, 5), new THREE.Vector3(0, 0, -1)));
    expect(at(0, 1)).toBe(1);
    expect(at(3, 1)).toBe(-1);
    expect(at(0, 1.6)).toBe(-1);
  });
  it('are never more than there are places for', () => {
    const p = new Plates();
    p.set(Array.from({ length: 90 }, () => plate()));
    p.update(0.1);
    expect((p.mesh.children[0] as THREE.InstancedMesh).count).toBe(MOST_PLATES);
  });
});
