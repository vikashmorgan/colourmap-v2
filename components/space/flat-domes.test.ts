import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { copperSkin, Forge } from './copper';
import {
  antennaMast,
  bandDome,
  cup,
  domeCluster,
  domeTower,
  eyeDome,
  pipeRun,
  portholeDome,
  stackDome,
  walkway,
  whips,
  windowFloor,
} from './flat-domes';

const UP = new THREE.Vector3(0, 1, 0);

function made(build: (f: Forge) => void) {
  const f = new Forge();
  build(f);
  const group = f.finish(UP, [], f.spills, copperSkin());
  const size = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());
  const light = group.children.some((c) => c.userData.light);
  return { size, light, lamps: f.spills.length };
}

describe('the flat domes', () => {
  it('are all wider than a half circle is tall, and lit', () => {
    for (const dome of [bandDome, portholeDome, eyeDome, stackDome]) {
      const { size, light, lamps } = made((f) => dome(f, 30));
      // A half circle would be half as tall as it is wide, and stand on its skirt besides.
      expect(size.y / size.x).toBeLessThan(0.48);
      expect(size.x).toBeGreaterThan(58);
      expect(light).toBe(true);
      expect(lamps).toBeGreaterThan(0);
    }
  });

  it('grow a tower out of one, and cluster round a bigger one', () => {
    const tower = made((f) => domeTower(f, 30, 90));
    expect(tower.size.y).toBeGreaterThan(90);
    expect(tower.size.x).toBeLessThan(80);
    const cluster = made((f) => domeCluster(f, 30));
    expect(cluster.size.x).toBeGreaterThan(made((f) => bandDome(f, 30)).size.x * 1.3);
  });

  it('come with cups, masts, whips, tubes and pipes', () => {
    expect(made((f) => cup(f, 10)).size.x).toBeGreaterThan(19);
    const mast = made((f) => antennaMast(f, 40, 10));
    expect(mast.size.y).toBeGreaterThan(50);
    expect(mast.lamps).toBeGreaterThan(2);
    expect(made((f) => whips(f, 30)).size.y).toBeGreaterThan(29);
    const ends: [number, number][] = [
      [0, 0],
      [40, 0],
    ];
    expect(made((f) => walkway(f, ends, 5)).size.x).toBeGreaterThan(39);
    const run = made((f) =>
      pipeRun(
        f,
        [
          [0, 0, 0],
          [30, 0, 0],
          [30, -30, 0],
        ],
        1,
      ),
    );
    expect(run.size.y).toBeGreaterThan(29);
  });
});

describe('the extra floor', () => {
  it('is as high as asked, lit, and wide enough to carry a dome', () => {
    const { size, light, lamps } = made((f) => windowFloor(f, 50, 16, 20));
    expect(size.y).toBeGreaterThan(15.5);
    expect(size.y).toBeLessThan(17);
    expect(size.x).toBeGreaterThan(100);
    expect(size.x).toBeLessThan(108);
    expect(light).toBe(true);
    expect(lamps).toBe(8);
  });
});
