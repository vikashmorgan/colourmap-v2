import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readDesert } from '@/components/space/mars-land';
import { START } from '@/lib/art/lizard-land';
import { NONE } from '@/lib/art/lizard-rocks';
import { MARS_GROUND } from '@/lib/art/space';
import { FAR, Ground, gullySand, TILE } from './ground';

let g: Ground;
beforeAll(() => {
  g = new Ground();
}, 30000);
afterAll(() => g.dispose());

const shown = () =>
  g.group.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.visible).slice(1);

describe('the ground under the lizard', () => {
  it('reads a grid’s height between its points as the grid is drawn', () => {
    const geo = new THREE.PlaneGeometry(2, 2, 1, 1).rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    p.setY(0, 4);
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(0.5), 3));
    const read = readDesert(new THREE.Mesh(geo));
    expect(read(-1, -1).y).toBe(4);
    expect(read(0, -1).y).toBe(2);
    expect(read(0.9, 0.9).y).toBeCloseTo(0);
    expect(read(0, 0).level).toBe(0.5);
  });

  it('draws the very ground it says is there', () => {
    g.around(...START.at, true);
    const [x, z] = START.at;
    // Four corners of a cell, on whichever tile holds them.
    const step = TILE / 30;
    const [cx, cz] = [Math.round(x / step) * step, Math.round(z / step) * step];
    let found = 0;
    for (const m of shown()) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        if (Math.hypot(p.getX(i) - cx, p.getZ(i) - cz) > 0.01) continue;
        expect(MARS_GROUND + p.getY(i)).toBeCloseTo(g.floor(cx, cz), 2);
        found++;
      }
    }
    expect(found).toBeGreaterThan(0);
  });

  it('lays the sand as it is shaped, and leaves the rest', () => {
    const own = new Ground();
    const [x, z] = START.at;
    own.shape = { high: (a, _, sand) => (a < x ? own.plain(a, z) - 20 : sand), bare: (a) => a < x };
    expect(own.floor(x - 60, z)).toBeLessThan(g.floor(x - 60, z) - 15);
    expect(own.floor(x + 60, z)).toBeCloseTo(g.floor(x + 60, z), 5);
    own.dispose();
  });

  it('gives the sand as drawn between its points, and none on rock', () => {
    const [x, z] = START.at;
    const step = TILE / 30;
    const [i, j] = [Math.floor(x / step) * step, Math.floor(z / step) * step];
    const mid = g.sand(i + step / 4, j + step / 4) as number;
    const [a, b, c] = [g.floor(i, j), g.floor(i + step, j), g.floor(i, j + step)];
    expect(mid).toBeCloseTo(a / 2 + b / 4 + c / 4, 3);
    // Somewhere within the ride a rock stands over its sand.
    let rock = 0;
    for (let k = -1000; k < 1000; k += 20)
      for (let l = -1000; l < 1000; l += 20) if (g.sand(-300 + k, 3300 + l) === null) rock++;
    expect(rock).toBeGreaterThan(0);
  });

  it('grows no moss where people have trodden it away', () => {
    const g = new Ground();
    const at: [number, number] = [-648, 2762];
    const moss = () => {
      g.around(...at, true);
      let most = 0;
      for (const o of g.group.children) {
        const { position: p, color } = (o as THREE.Mesh).geometry.attributes;
        if (!o.visible || !(o as THREE.Mesh).geometry.attributes.aLow) continue;
        for (let i = 0; i < p.count; i++)
          if (Math.hypot(p.getX(i) - at[0], p.getZ(i) - at[1]) < 18)
            most = Math.max(most, color.getX(i));
      }
      return most;
    };
    expect(moss()).toBeGreaterThan(0.5);
    g.tread(...at, 25);
    expect(moss()).toBe(0);
    g.dispose();
  });

  it('lays a few tiles a frame as you run, and takes up those left behind', () => {
    g.around(...START.at, true);
    const all = g.laid;
    expect(all).toBeGreaterThan(30);
    const there: [number, number] = [START.at[0], START.at[1] + FAR * 3];
    g.around(...there);
    expect(g.laid).toBeLessThan(6);
    for (let i = 0; i < 60; i++) g.around(...there);
    expect(g.laid).toBeGreaterThan(30);
    // The same tiles are used again.
    expect(g.group.children.length).toBeLessThan(all + 20);
  });
});

describe('the sand in the rocks’ clefts', () => {
  it('is drawn where it lies deep, faces up, and runs in under the rock at its rim', () => {
    const geo = gullySand(g.rocks.gullies);
    const { position, normal } = geo.attributes;
    expect(position.count).toBeGreaterThan(100);
    let [on, below] = [0, 0];
    for (let i = 0; i < position.count; i++) {
      const there = g.rocks.height(position.getX(i), position.getZ(i));
      // The very edge of a rock's sand is read as open desert.
      if (there === NONE) continue;
      const gap = there - position.getY(i);
      expect(gap).toBeGreaterThan(-0.01);
      if (gap < 0.3) on++;
      if (gap > 1) below++;
      expect(normal.getY(i)).toBeGreaterThan(0);
    }
    expect(on).toBeGreaterThan(20);
    expect(below).toBeGreaterThan(20);
    geo.dispose();
  });
});

describe('a lake dug into it', () => {
  it('is deep in the middle, flat and moist round it, and the dunes are as they were farther off', () => {
    const dug = new Ground();
    const [x, z, r] = [75, 2925, 48];
    const was = dug.floor(x + 400, z);
    const water = dug.sink(x, z, r);
    expect(dug.floor(x, z)).toBeLessThan(water - 1);
    const shore = Array.from({ length: 12 }, (_, i) =>
      dug.floor(x + Math.sin(i) * (r + 6), z + Math.cos(i) * (r + 6)),
    );
    for (const y of shore) expect(y).toBeGreaterThan(water - 0.2);
    expect(dug.floor(x + 400, z)).toBe(was);
    dug.dispose();
  }, 30000);
});
