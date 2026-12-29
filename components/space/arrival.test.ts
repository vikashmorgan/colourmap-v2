import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Arrival, drawUnseen } from './arrival';
import { later } from './slices';

const camera = new THREE.PerspectiveCamera();
const mesh = (name: string) => {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
  m.name = name;
  return m;
};

/** A renderer that writes down which meshes each picture shows, and how wide it is. */
const fake = () => {
  const drawn: { wide: number; names: string[] }[] = [];
  const compiled: string[] = [];
  let wide = 400;
  const programs = [{ isReady: () => true }];
  const r = {
    info: { programs },
    getViewport: (v: THREE.Vector4) => v.set(0, 0, wide, 800),
    setViewport: (x: number | THREE.Vector4, _y?: number, w?: number) => {
      wide = typeof x === 'number' ? (w as number) : x.z;
    },
    compile: (o: THREE.Object3D) =>
      o.traverse((m) => {
        if (m instanceof THREE.Mesh) compiled.push(m.name);
      }),
    render: (scene: THREE.Scene) => {
      const names: string[] = [];
      scene.traverseVisible((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Light) names.push(o.name);
      });
      drawn.push({ wide, names });
    },
  };
  return { r: r as unknown as THREE.WebGLRenderer, drawn, compiled, programs, wide: () => wide };
};

const place = () => {
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight();
  sun.name = 'sun';
  scene.add(sun, mesh('ship'));
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  return { scene, group };
};

describe('a far place on its way', () => {
  it('builds, compiles, then draws each piece alone and unseen, a turn at a time', () => {
    const { scene, group } = place();
    const f = fake();
    const town = new THREE.Group();
    const a = new Arrival(() => {
      later(() => group.add(mesh('sand')));
      later(() => group.add(town.add(mesh('dome'), mesh('tower'))));
      return [group];
    });
    let turns = 0;
    while (!a.work(0, f.r, scene, camera) && turns < 100) turns++;
    expect(turns).toBeGreaterThan(4);
    expect(f.compiled.slice(-3)).toEqual(['sand', 'dome', 'tower']);
    expect(f.drawn).toEqual([
      { wide: 1, names: ['sun', 'sand'] },
      { wide: 1, names: ['sun', 'dome'] },
      { wide: 1, names: ['sun', 'tower'] },
    ]);
    // Everything is as it was: the place still hidden, the ship showing, the picture whole.
    expect(group.visible).toBe(false);
    expect(scene.children[1].visible).toBe(true);
    expect(f.wide()).toBe(400);
    expect(a.work(0, f.r, scene, camera)).toBe(true);
    expect(f.drawn).toHaveLength(3);
  });

  it('asks for the shaders of what is there while the rest is still built', () => {
    vi.useFakeTimers({ toFake: ['performance'] });
    try {
      const { scene, group } = place();
      const f = fake();
      const a = new Arrival(() => {
        for (const name of ['sand', 'dome', 'tower'])
          later(() => {
            vi.advanceTimersByTime(300);
            group.add(mesh(name));
          });
        return [group];
      });
      const asked: string[][] = [];
      while (group.children.length < 3) {
        a.make(0, f.r, scene, camera);
        asked.push(f.compiled.splice(0));
      }
      expect(asked).toEqual([[], ['sand'], ['dome'], ['tower']]);
      // Nothing is taken from where it stands for it, and nothing drawn before all is there.
      expect(group.children.every((c) => c.parent === group)).toBe(true);
      expect(f.drawn).toHaveLength(0);
      // Whole, all are asked for once more: some were not finished the first time.
      while (!a.make(0, f.r, scene, camera));
      expect(f.compiled).toEqual(['sand', 'dome', 'tower']);
      expect(a.draw(1000, f.r, scene, camera)).toBe(true);
      expect(f.drawn).toHaveLength(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('waits for the graphics card without stopping, but not for ever', () => {
    vi.useFakeTimers({ toFake: ['performance'] });
    try {
      const { scene, group } = place();
      const f = fake();
      f.programs[0].isReady = () => false;
      const a = new Arrival(() => [group.add(mesh('sand'))]);
      for (let i = 0; i < 20; i++) expect(a.work(0, f.r, scene, camera)).toBe(false);
      expect(f.drawn).toHaveLength(0);
      vi.advanceTimersByTime(9000);
      expect(a.work(0, f.r, scene, camera)).toBe(true);
      expect(f.drawn).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('works out where everything stands once, not again for every piece', () => {
    const { scene, group } = place();
    const f = fake();
    const placed = vi.spyOn(scene, 'updateMatrixWorld');
    const a = new Arrival(() => [group.add(mesh('sand'), mesh('dome'), mesh('tower'))]);
    while (!a.work(0, f.r, scene, camera));
    expect(f.drawn).toHaveLength(3);
    expect(placed).toHaveBeenCalledOnce();
    // The game's own pictures work it out for themselves again.
    expect(scene.matrixWorldAutoUpdate).toBe(true);
  });

  it('draws a piece that looks at everything round it last, with all of it there', () => {
    const { scene, group } = place();
    const f = fake();
    const shade = mesh('shade');
    shade.userData.wantsAll = true;
    const a = new Arrival(() => [group.add(shade, mesh('trees'), mesh('stone'))]);
    while (!a.work(0, f.r, scene, camera));
    expect(f.drawn.map((d) => d.names.slice(1))).toEqual([
      ['trees'],
      ['stone'],
      ['shade', 'trees', 'stone'],
    ]);
  });

  it('can be wanted at once', () => {
    const { group } = place();
    const a = new Arrival(() => {
      later(() => group.add(mesh('sand')));
      return [group];
    });
    a.build();
    expect(group.children).toHaveLength(1);
  });

  it('readies the near and the far way a thing is drawn, and puts them back', () => {
    const { scene } = place();
    const f = fake();
    const lod = new THREE.LOD();
    lod.addLevel(mesh('near'), 0);
    lod.addLevel(mesh('far'), 100);
    lod.levels[1].object.visible = false;
    scene.add(lod);
    drawUnseen(lod, f.r, scene, camera);
    expect(f.drawn[0].names).toEqual(['sun', 'near', 'far']);
    expect(lod.levels.map((l) => l.object.visible)).toEqual([true, false]);
    expect(lod.autoUpdate).toBe(true);
    expect(lod.levels[0].object.frustumCulled).toBe(true);
  });
});
