import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { eggGold } from '@/components/space/mars-eggs';
import { Slices } from '@/components/space/slices';
import { CANDLES, glassWide, HOURGLASS, LAGOON, NECK, TREES } from '@/lib/art/dali-land';
import { daliCandles, waxShape } from './candles';
import { giantHourglass, sandAbove, sandBelow } from './hourglass';
import { clockLagoon } from './lagoon';
import { daliLand } from './land';
import { deadTrees, soft } from './soft-watches';

const floor = () => -40;
const at = (minute: number) => new Date(2026, 11, 26, 10, minute, 0).getTime();
const drawn = (g: THREE.Object3D, key: string) => {
  const out: THREE.InstancedMesh[] = [];
  g.traverse((o) => {
    if (o.userData[key] !== undefined) out.push(o as THREE.InstancedMesh);
  });
  return out;
};

describe("Dalí's land, all of it", () => {
  it('is built a part at a time, and is not drawn from far off', () => {
    const slices = new Slices(() => daliLand(floor));
    let n = 0;
    while (!slices.done) {
      slices.next();
      n++;
    }
    expect(n).toBeGreaterThanOrEqual(5);
    const land = slices.finish();
    expect(land.group.children).toHaveLength(4);
    expect(land.level()).toBeCloseTo(-40 + LAGOON.deep);
    land.update(1, at(10), new THREE.Vector3(LAGOON.x, 0, LAGOON.z));
    expect(land.group.visible).toBe(true);
    land.update(1, at(10), new THREE.Vector3(9000, 0, -3000));
    expect(land.group.visible).toBe(false);
  });
});

describe('the clock lagoon', () => {
  it('lies over the sand, shows the time and answers to your feet', () => {
    const l = clockLagoon(floor);
    let skin: THREE.ShaderMaterial | null = null;
    l.group.traverse((o) => {
      if (o.userData.lagoon) skin = (o as THREE.Mesh).material as THREE.ShaderMaterial;
    });
    const u = (skin as unknown as THREE.ShaderMaterial).uniforms;
    l.update(at(15), { x: LAGOON.x + 3, z: LAGOON.z, stir: 0.8 });
    expect(u.uHands.value.y).toBeCloseTo(0.25);
    expect(u.uHands.value.x).toBeCloseTo(10.25 / 12);
    expect(u.uFeet.value.z).toBe(0.8);
    l.update(at(16));
    expect(u.uFeet.value.z).toBe(0);
    expect(u.uFlames.value).toHaveLength(8);
  });
});

describe('the candles', () => {
  it('are drawn finely only near you, and each once', () => {
    const c = daliCandles(floor);
    const count = (g: THREE.Object3D) => drawn(g, 'candles').reduce((n, m) => n + m.count, 0);
    expect(count(c.group)).toBe(CANDLES.length);
    const fine = () =>
      drawn(c.group, 'candles')
        .filter((m) => m.geometry.attributes.position.count > 8000)
        .reduce((n, m) => n + m.count, 0);
    expect(fine()).toBe(0);
    c.update(1, new THREE.Vector3(CANDLES[0].x, 0, CANDLES[0].z - 40));
    expect(fine()).toBeGreaterThan(4);
    expect(count(c.group)).toBe(CANDLES.length);
    expect(drawn(c.group, 'flames')[0].count).toBe(CANDLES.length);
  });

  it('let drops of wax down while you are there to see them', () => {
    const c = daliCandles(floor);
    const drops = drawn(c.group, 'drops')[0];
    const eye = new THREE.Vector3(CANDLES[0].x, 0, CANDLES[0].z);
    const high = () => drops.instanceMatrix.array[13];
    c.update(2, eye);
    const was = high();
    c.update(12, eye);
    expect(high()).toBeLessThan(was);
    c.update(13, new THREE.Vector3(5000, 0, 5000));
    expect(drops.visible).toBe(false);
  });

  it('have faces that look outward', () => {
    const g = waxShape(1, { round: 24, up: 24 });
    const [p, n] = [g.attributes.position, g.attributes.normal];
    let out = 0;
    for (let i = 0; i < 25 * 24; i++)
      if (p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i) > -0.2) out++;
    expect(out / (25 * 24)).toBeGreaterThan(0.9);
    expect(g.boundingSphere ?? g.computeBoundingSphere()).not.toBeNull();
  });
});

describe('the giant hourglass', () => {
  it('stands in the sand, and its sand runs down with the hour', () => {
    const h = giantHourglass(floor);
    expect(h.group.scale.x).toBe(HOURGLASS.high);
    expect(h.group.position.y).toBeLessThan(-40);
    const tops = (which: string) => {
      let top = 0;
      h.group.traverse((o) => {
        if (o.userData.sand !== which) return;
        const g = (o as THREE.Mesh).geometry;
        g.computeBoundingBox();
        top = (g.boundingBox as THREE.Box3).max.y;
      });
      return top;
    };
    h.update(at(5));
    const [above, below] = [tops('above'), tops('below')];
    h.update(at(55));
    expect(tops('above')).toBeLessThan(above);
    expect(tops('below')).toBeGreaterThan(below);
  });

  it('never lets its sand through the glass', () => {
    for (const top of [0.48, 0.6, 0.89])
      for (const [x, y] of sandAbove(top)) {
        expect(x).toBeLessThanOrEqual(glassWide(y));
        expect(y).toBeGreaterThan(NECK);
      }
    for (const heap of [0.035, 0.14, 0.255])
      for (const [x, y] of sandBelow(heap)) expect(x).toBeLessThanOrEqual(glassWide(y));
  });
});

describe('the soft watches', () => {
  it('lie flat on one side of the branch and hang down on the other', () => {
    expect(soft(-0.7, 0).y).toBeGreaterThan(0.2);
    expect(soft(0.75, 0).y).toBeLessThan(-0.4);
    const trees = deadTrees(floor);
    expect(trees.children.filter((o) => o.userData.tree)).toHaveLength(TREES.length);
  });

  it('are solid gold, not lit from inside as an open egg is', () => {
    expect(eggGold().defines).toHaveProperty('SHELL');
    expect(eggGold(false, false).defines).not.toHaveProperty('SHELL');
  });
});
