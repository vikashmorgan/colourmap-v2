import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HAUNTS, HERDS, LONER, WALKER, WALKERS } from '@/lib/art/dust-walkers';
import { MARS_GROUND } from '@/lib/art/space';
import { dustWalkers, legThick, openness, SHADE_LONG, walkerBody } from './dust-walkers';
import { mesas } from './mars-land';

describe('the dust walkers in the desert', () => {
  const group = dustWalkers();
  const herd = group.children.filter(
    (c): c is THREE.InstancedMesh => c instanceof THREE.InstancedMesh,
  );
  const tick = group.userData.tick as (t: number) => void;

  it('are one body, drawn as a shadow on the sand, a depth and a colour', () => {
    expect(herd).toHaveLength(3);
    for (const m of herd) {
      expect(m.count).toBe(WALKERS);
      expect(m.geometry).toBe(herd[0].geometry);
    }
    // Light enough for a phone, all of them together.
    const tris = (herd[0].geometry.index as THREE.BufferAttribute).count / 3;
    expect(tris * WALKERS).toBeLessThan(160_000);
  });

  it('stand on legs far longer than their bodies are high, and thin as reeds', () => {
    const g = walkerBody();
    g.computeBoundingBox();
    const box = g.boundingBox as THREE.Box3;
    // Without the lighthouse, which only the lone one shows.
    const kind = g.getAttribute('aBone');
    let back = 0;
    for (let i = 0; i < kind.count; i++)
      if (kind.getZ(i) < 1.5) back = Math.max(back, g.attributes.position.getY(i));
    expect(back - WALKER.hip).toBeLessThan(WALKER.hip / 2);
    expect(box.max.y).toBeGreaterThan(back + 4);
    for (let s = 0.05; s < 0.7; s += 0.05) expect(legThick(s)).toBeLessThan(WALKER.hip / 50);
  });

  it('are round, not cut out of card: the back lies open to the sky, the skin behind an ear is dark', () => {
    expect(openness([0, 9.75, 0], [0, 1, 0])).toBeGreaterThan(0.7);
    const g = walkerBody();
    const [p, n, leg, bone] = ['position', 'normal', 'aLeg', 'aBone'].map((k) => g.getAttribute(k));
    let [shut, bare] = [0, 0];
    for (let i = 0; i < p.count; i++) {
      if (bone.getX(i) > 0.5) continue;
      expect(leg.getW(i)).toBeGreaterThanOrEqual(0);
      expect(leg.getW(i)).toBeLessThanOrEqual(1);
      if (leg.getW(i) < 0.4) shut++;
      if (leg.getW(i) > 0.7 && n.getY(i) > 0.5) bare++;
    }
    expect(shut).toBeGreaterThan(50);
    expect(bare).toBeGreaterThan(50);
  });

  it('throw a shadow longer than they are tall, near enough to be seen whole', () => {
    expect(SHADE_LONG).toBeGreaterThan(1);
    for (const h of HERDS)
      for (const w of h.walkers) expect(w.size * 14 * SHADE_LONG).toBeLessThan(800);
  });

  it('walk: where they stand and the step they are in both move on', () => {
    const at = (t: number) => {
      tick(t);
      const m = new THREE.Matrix4();
      herd[2].getMatrixAt(0, m);
      const see = herd[2].geometry.getAttribute('aSee');
      return { p: new THREE.Vector3().setFromMatrixPosition(m), step: see.getZ(0) };
    };
    const a = at(20);
    const b = at(30);
    expect(a.p.y).toBe(MARS_GROUND);
    expect(a.p.distanceTo(b.p)).toBeGreaterThan(100);
    expect(b.step).toBeGreaterThan(a.step);
  });

  it('turn a beam from the lighthouse, and put it out when the lone one is gone', () => {
    let beam: THREE.Object3D | undefined;
    group.traverse((o) => {
      if (o.userData.beam) beam = o;
    });
    const lamp = beam?.parent as THREE.Object3D;
    tick(60);
    expect(lamp.visible).toBe(true);
    expect(lamp.position.y).toBeGreaterThan(MARS_GROUND + LONER.size * WALKER.hip);
    const was = (beam as THREE.Object3D).rotation.y;
    tick(62);
    expect((beam as THREE.Object3D).rotation.y).not.toBeCloseTo(was);
    tick(LONER.round - 5);
    expect(lamp.visible).toBe(false);
  });

  it('never walk through a mesa', () => {
    const rock = mesas();
    rock.updateMatrixWorld();
    const down = new THREE.Raycaster();
    for (const h of HERDS)
      for (let u = 0; u <= 1; u += 0.05) {
        const x = h.from[0] + (h.to[0] - h.from[0]) * u;
        const z = h.from[1] + (h.to[1] - h.from[1]) * u;
        down.set(new THREE.Vector3(x, 3000, z), new THREE.Vector3(0, -1, 0));
        for (const hit of down.intersectObject(rock))
          expect(hit.point.y).toBeLessThan(MARS_GROUND + 5);
      }
    for (const h of HAUNTS)
      for (let u = 0; u <= 1; u += 0.05) {
        const a = h.from + (h.to - h.from) * u;
        const at = new THREE.Vector3(h.x + Math.cos(a) * h.r, 3000, h.z + Math.sin(a) * h.r);
        down.set(at, new THREE.Vector3(0, -1, 0));
        for (const hit of down.intersectObject(rock))
          expect(hit.point.y).toBeLessThan(MARS_GROUND + 5);
      }
  });
});
