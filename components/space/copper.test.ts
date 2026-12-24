import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  bakeLight,
  COPPER,
  copperSkin,
  Forge,
  halos,
  ONE_GOLD,
  rockBody,
  rockFace,
  rockSkin,
  type Shade,
  type Spill,
} from './copper';

const UP = new THREE.Vector3(0, 1, 0);
const spill = (over: Partial<Spill> = {}): Spill => ({
  at: new THREE.Vector3(0, 5, 0),
  reach: 40,
  power: 1,
  halo: 6,
  blink: 0,
  ...over,
});

/** The worked-out light at a flat spot: [closeness, sun, warm, ore]. */
function lightAt(shades: Shade[], spills: Spill[], sun = UP) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0], 3));
  bakeLight(g, sun, shades, spills);
  return Array.from(g.attributes.aBake.array);
}

describe('the light worked out ahead', () => {
  it('leaves open ground in full sun, and shades it under a ball', () => {
    expect(lightAt([], [])).toEqual([1, 1, 0, 0]);
    const [near, sun] = lightAt([[0, 30, 0, 12]], []);
    expect(sun).toBe(0);
    expect(near).toBeLessThan(1);
    // A ball off to one side closes in a little but does not take the sun.
    expect(lightAt([[60, 10, 0, 12]], [])[1]).toBe(1);
  });

  it('never shades a thing with itself', () => {
    expect(lightAt([[0, 0, 0, 10]], [])).toEqual([1, 1, 0, 0]);
  });

  it('warms what is near a lamp, less with distance, nothing past its reach', () => {
    const warm = (y: number) => lightAt([], [spill({ at: new THREE.Vector3(0, y, 0) })])[2];
    expect(warm(5)).toBeGreaterThan(warm(20));
    expect(warm(20)).toBeGreaterThan(0);
    expect(warm(60)).toBe(0);
  });
});

describe('the forge', () => {
  it('gives back one metal, one light and one amber piece, however many went in', () => {
    const f = new Forge();
    f.round(5, () => f.box([2, 4, 2], [10, 0, 0], 'copper'));
    f.shaft([3, 2, 8], [0, 0, 0], 'burnt');
    f.hoop(6, 0.2, 3, 'neon');
    f.rib(5, 0.2, 1, 0, 0, 'sand');
    f.truss(new THREE.Vector3(), new THREE.Vector3(0, 20, 0), 3, 0.3, 'iron');
    f.turned(Forge.curve(4, 1, 0, Math.PI / 2), [0, 0, 0], 'amber');
    const g = f.finish(UP, [], f.spills, copperSkin());
    expect(g.children).toHaveLength(3);
    const metal = g.children[0] as THREE.Mesh;
    expect(metal.geometry.attributes.aBake.count).toBe(metal.geometry.attributes.position.count);
    expect(g.children[1].userData.light).toBe(true);
  });

  it('gilds only what it is told to, as one more piece', () => {
    const f = new Forge();
    f.box([2, 2, 2], [0, 0, 0], 'copper');
    f.gilded(() => f.box([2, 2, 2], [9, 0, 0], 'copper'));
    f.box([2, 2, 2], [18, 0, 0], 'copper');
    const g = f.finish(UP, [], [], copperSkin());
    expect(g.children).toHaveLength(2);
    const [metal, gold] = g.children as THREE.Mesh[];
    expect(gold.userData.gold).toBe(true);
    expect(gold.geometry.attributes.color.getX(0)).toBeCloseTo(new THREE.Color(ONE_GOLD).r);
    expect(metal.geometry.attributes.color.getX(0)).toBeCloseTo(new THREE.Color(COPPER.copper).r);
    expect(metal.geometry.attributes.position.count).toBe(
      gold.geometry.attributes.position.count * 2,
    );
  });

  it('gives a golden dome one gold all over, glass and glowing gaps too', () => {
    const f = new Forge();
    f.gilded(() => {
      for (const paint of ['sand', 'copper', 'burnt', 'amber', 'deep'] as const)
        f.box([2, 2, 2], [0, 0, 0], paint);
    });
    const g = f.finish(UP, [], [], copperSkin());
    expect(g.children).toHaveLength(1);
    const { color } = (g.children[0] as THREE.Mesh).geometry.attributes;
    const gold = new THREE.Color(ONE_GOLD);
    for (let i = 0; i < color.count; i++) {
      expect(color.getX(i)).toBeCloseTo(gold.r);
      expect(color.getY(i)).toBeCloseTo(gold.g);
      expect(color.getZ(i)).toBeCloseTo(gold.b);
    }
  });

  it('builds where it is told, turned the way it is told', () => {
    const f = new Forge();
    f.at(100, 0, 0, Math.PI / 2, () => {
      f.box([1, 1, 1], [10, 0, 0], 'copper');
      f.lamp(10, 0, 0);
    });
    const at = new THREE.Box3()
      .setFromObject(f.finish(UP, [], [], copperSkin()))
      .getCenter(new THREE.Vector3());
    expect(at.x).toBeCloseTo(100);
    expect(at.z).toBeCloseTo(-10);
    expect(f.spills[0].at.distanceTo(new THREE.Vector3(100, 0, -10))).toBeLessThan(0.01);
  });

  it('draws every halo at once, skipping lamps that only warm', () => {
    const m = halos([spill(), spill({ halo: 0 }), spill({ blink: 2 })], { value: 0 });
    expect(m.userData.halos).toBe(2);
    expect((m.material as THREE.ShaderMaterial).blending).toBe(THREE.AdditiveBlending);
  });
});

describe('the rock', () => {
  const look = { r: 100, seed: 3, cuts: [{ n: UP, h: 50 }] };

  it('is lumpy, and flat where it was cut', () => {
    const cut = rockFace(look, UP);
    expect(cut.cut).toBe(1);
    expect(cut.ore).toBe(0);
    expect(Math.abs(cut.r - 50)).toBeLessThan(2);
    const wild = [0, 1, 2, 3].map(
      (a) => rockFace(look, new THREE.Vector3(Math.cos(a), -0.4, Math.sin(a)).normalize()).r,
    );
    expect(Math.max(...wild) - Math.min(...wild)).toBeGreaterThan(3);
  });

  it('shows ore only in a cut that has it', () => {
    const open = { ...look, cuts: [{ n: UP, h: 50, ore: true }] };
    expect(rockFace(open, UP).ore).toBe(1);
    expect(rockFace(open, new THREE.Vector3(0, -1, 0)).ore).toBe(0);
    const m = rockBody(open, new THREE.Vector3(5, 0, 0), UP, [], [], rockSkin());
    const bake = m.geometry.attributes.aBake;
    let glowing = 0;
    for (let i = 0; i < bake.count; i++) if (bake.getW(i) > 0.5) glowing++;
    expect(glowing).toBeGreaterThan(0);
    expect(glowing).toBeLessThan(bake.count / 2);
  });
});
