import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Kit } from './kit';
import { Coach, juiceBottle, Roach } from './yoga-coach';

const skin = new THREE.MeshStandardMaterial();
const coach = new Coach(skin, false);
const roach = new Roach(skin, false);
const boxOf = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(o, true);
};
const turns = (o: THREE.Object3D) => {
  const all: number[] = [];
  o.traverse((c) => all.push(c.rotation.x, c.rotation.y, c.rotation.z, c.scale.y));
  return all;
};
/** How far everything on them turns in two seconds. */
const stir = (o: THREE.Object3D, update: (t: number) => void) => {
  let sum = 0;
  update(0);
  let was = turns(o);
  for (let t = 0.05; t < 2; t += 0.05) {
    update(t);
    const now = turns(o);
    sum += now.reduce((n, v, i) => n + Math.abs(v - was[i]), 0);
    was = now;
  }
  return sum;
};

describe('the coach and his best pupil', () => {
  it('stand on their mats, the coach much the taller', () => {
    coach.update(0, 0);
    roach.update(0);
    const [a, b] = [boxOf(coach.group), boxOf(roach.group)];
    for (const v of [a, b]) expect(Math.abs(v.min.y)).toBeLessThan(0.12);
    expect(a.max.y).toBeGreaterThan(b.max.y * 1.4);
  });

  it('makes the coach shake his stick and his mouth while he shouts', () => {
    const calm = stir(coach.group, (t) => coach.update(t, 0));
    expect(stir(coach.group, (t) => coach.update(t, 1))).toBeGreaterThan(calm * 3);
  });

  it('never lets the cockroach stand quite still', () => {
    expect(stir(roach.group, (t) => roach.update(t))).toBeGreaterThan(0.1);
  });

  it('puts a bottle where it is told', () => {
    const k = new Kit();
    juiceBottle(k, new THREE.Matrix4().makeTranslation(3, 1, 0));
    const g = k.done();
    g.computeBoundingBox();
    const b = g.boundingBox as THREE.Box3;
    expect(b.min.y).toBeCloseTo(1, 1);
    expect((b.min.x + b.max.x) / 2).toBeCloseTo(3, 1);
  });
});
