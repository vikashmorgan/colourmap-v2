import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PULSE } from './copper';
import {
  barrel,
  beating,
  bulbs,
  clothOf,
  crate,
  fireBowl,
  pools,
  sheetSkin,
  smokes,
  stall,
  TownForge,
  V,
  wallLamp,
} from './town-kit';

const forge = () =>
  new TownForge(
    { sand: '#b3a695', copper: '#241d1a', burnt: '#30231e', iron: '#171210' },
    { neon: ['#ff4020', 1], window: ['#ffb060', 1], deep: ['#8a1408', 1] },
  );
const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);

describe('a town’s forge', () => {
  it('paints metal in any colour, and only what is built inside it', () => {
    const red = (dye?: string) => {
      const f = forge();
      const build = () => f.box([1, 1, 1], [0, 0, 0], 'iron');
      if (dye) f.dyed(dye, build);
      else build();
      const g = f.finish(V(0, 1, 0), [], [], sheetSkin('test', '1.0, 0.5, 0.2'));
      let most = 0;
      g.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const c = o.geometry.attributes.color as THREE.BufferAttribute;
        most = Math.max(most, c.getX(0) / Math.max(1e-6, c.getZ(0)));
      });
      return most;
    };
    expect(red('#ff1010')).toBeGreaterThan(red() * 3);
  });

  it('cuts wavy sheets and plates to size', () => {
    const f = forge();
    f.sheet(6, 3, [0, 1, 0], 'iron');
    f.cut(
      [
        [-1, 0],
        [1, 0],
        [0, 5],
      ],
      0.2,
      4,
      'iron',
    );
    const b = box(f.finish(V(0, 1, 0), [], [], sheetSkin('test', '1.0, 0.5, 0.2')));
    expect(b.min.z).toBeCloseTo(-3);
    expect(b.max.y).toBeCloseTo(5);
    expect(b.max.x).toBeCloseTo(4.2);
  });

  it('gathers all the cloth of a town into one drawing, where it was hung', () => {
    const f = forge();
    f.at(10, 0, 0, 0, () => f.cloth(V(0, 6, -1), V(0, 6, 1), 3, 'burgundy', 4.7, 0.5));
    f.sail([V(0, 5, 0), V(4, 5, 0), V(4, 5, 4), V(0, 5, 4)], 0.5, 'linen');
    const m = clothOf(f);
    expect(m.userData.cloth).toBe(2);
    expect(m.castShadow).toBe(true);
    const b = box(m);
    expect(b.max.x).toBeGreaterThan(9.5);
    expect(b.max.y).toBeCloseTo(6, 0);
  });

  it('lights the cloth that hangs by a lamp', () => {
    const bright = (lamp: boolean) => {
      const f = forge();
      f.cloth(V(0, 6, -1), V(0, 6, 1), 3, 'burgundy');
      if (lamp) f.lamp(0, 5, 0, 12, 2, 1);
      const c = clothOf(f).geometry.attributes.color as THREE.BufferAttribute;
      return c.getX(0);
    };
    expect(bright(true)).toBeGreaterThan(bright(false) * 1.1);
  });
});

describe('the small things of a town', () => {
  it('stands them on the ground where you put them', () => {
    const f = forge();
    barrel(f, 20, 0);
    crate(f, -20, 0, 1.2, 0.3);
    const b = box(f.finish(V(0, 1, 0), [], [], sheetSkin('test', '1.0, 0.5, 0.2')));
    expect(b.max.x).toBeGreaterThan(20);
    expect(b.min.x).toBeLessThan(-20);
    expect(b.min.y).toBeGreaterThan(-0.3);
  });

  it('hangs lamps that throw light, and strings of bulbs', () => {
    const f = forge();
    wallLamp(f, 0, 3, 0);
    const one = f.spills.length;
    expect(one).toBeGreaterThan(0);
    bulbs(f, [0, 6, 0], [12, 6, 0], 1);
    expect(f.spills.length).toBeGreaterThanOrEqual(one);
  });

  it('hangs a cloth over a stall', () => {
    const f = forge();
    stall(f, 'madder', ['#c98a3a', '#7d9440'], 3);
    expect(f.lot.count).toBeGreaterThan(0);
    expect(
      box(f.finish(V(0, 1, 0), [], [], sheetSkin('test', '1.0, 0.5, 0.2'))).max.y,
    ).toBeLessThan(7);
  });
});

describe('light and smoke', () => {
  it('lays each pool of light on the ground as it lies', () => {
    const m = pools([{ x: 5, z: 0, r: 3, power: 1 }], (x) => x * 0.1, '#ff9a48');
    const b = box(m);
    expect(b.max.x).toBeCloseTo(8, 0);
    expect(b.min.y).toBeGreaterThan(0.1);
    expect(b.max.y).toBeLessThan(1.5);
  });

  it('draws all the smoke at once', () => {
    const m = smokes([{ at: V(0, 10, 0), wide: 4, high: 60 }], '#1a1211', '#a82a14');
    expect(m).toBeInstanceOf(THREE.Mesh);
    expect((m.material as THREE.Material).transparent).toBe(true);
  });

  it('burns where it was put, whichever way its corner is turned, and lights what is round it', () => {
    const f = forge();
    f.at(10, 0, 0, Math.PI / 2, () => {
      fireBowl(f, 3, 0, 0, 1, { r: 1, rim: 1.25 });
      fireBowl(f, -3, 0);
    });
    const [low, bowl] = f.burning;
    expect(low.at[0]).toBeCloseTo(10);
    expect(low.at[2]).toBeCloseTo(-3);
    expect(low.lag).toBe(1);
    expect(bowl.at[2]).toBeCloseTo(3);
    expect(f.spills).toHaveLength(2);
  });

  it('beats every bowl out differently, with its fire down inside the lip', () => {
    const solid = (n: number) => {
      const f = forge();
      for (let i = 0; i <= n; i++) fireBowl(f, 0, 0, 0, 0, { r: 1, rim: 1.5 });
      const g = f.finish(V(0, 1, 0), [], [], sheetSkin('test', '1.0, 0.5, 0.2'));
      return { f, b: box(g) };
    };
    const { f, b } = solid(0);
    expect(b.max.y).toBeGreaterThan(1.45);
    expect(b.max.y).toBeLessThan(1.65);
    expect(b.min.y).toBeLessThan(0);
    expect(b.max.x).toBeLessThan(1.2);
    const [fire] = f.burning;
    expect(fire.at[1]).toBeLessThan(1.5);
    expect(fire.bed).toBeLessThan(1);
    expect(solid(1).b.max.x).not.toBeCloseTo(b.max.x, 4);
  });

  it('stands without legs on whatever is under it', () => {
    const f = forge();
    fireBowl(f, 0, 0, 6, 0, { r: 1, rim: 0.7, legs: false });
    expect(
      box(f.finish(V(0, 1, 0), [], [], sheetSkin('test', '1.0, 0.5, 0.2'))).min.y,
    ).toBeGreaterThan(5.9);
  });

  it('knows where it stands, for what brings its own drawing', () => {
    const f = forge();
    expect(f.alive).toEqual([]);
    let place = new THREE.Matrix4();
    f.at(4, 1, 0, 0, () => {
      place = f.place;
    });
    expect(new THREE.Vector3().setFromMatrixPosition(place).toArray()).toEqual([4, 1, 0]);
    // Yours to keep: the forge has moved on.
    expect(new THREE.Vector3().setFromMatrixPosition(f.place).x).toBe(0);
  });

  it('keeps every lamp of a town on one beat', () => {
    const mat = new THREE.ShaderMaterial({ uniforms: { uBeat: { value: 1 } } });
    const g = new THREE.Group().add(new THREE.Mesh(new THREE.BufferGeometry(), mat));
    beating(g, (t) => t * 2);
    (g.userData.tick as (t: number) => void)(3);
    expect(mat.uniforms.uBeat.value).toBe(6);
    // The flames move on the planet's clock.
    expect(PULSE.value).toBe(3);
  });

  it('makes sheet metal of its own for each side', () => {
    const [a, b] = ['one', 'two'].map((k) => sheetSkin(k, '1.0, 0.5, 0.2'));
    expect(a.customProgramCacheKey()).not.toBe(b.customProgramCacheKey());
  });
});
