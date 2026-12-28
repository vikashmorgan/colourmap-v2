/**
 * Travellers crossing the canyon's sand on foot (docs/specs/drive-canyon-race.md, "Travellers"). Asked
 * 2026-12-28 ("Go all"): small parties with packs, who stop and turn to look as you pass. They are drawn
 * as everybody in the canyon is (canyon-crowd.ts); where each one is: lib/art/space-canyon-sights.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { PARTIES, STROLL, walkerAt } from '@/lib/art/space-canyon-sights';
import { COATS, crowdSkin, figure } from './canyon-crowd';
import { canyonLight } from './canyon-land';

export interface WalkersView {
  mesh: THREE.InstancedMesh;
  /** `you`: whom they look at, or null when nobody rides. */
  update(dt: number, you: readonly [number, number, number] | null): void;
}

const near = (from: number, to: number, k: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

export function walkersView(): WalkersView {
  const people = PARTIES.flatMap((p, k) =>
    Array.from({ length: p.many }, (_, i) => ({
      p,
      i,
      own: (k * 0.37 + i * 0.29) % 1,
      /** Seconds they have walked, and how much they are walking now. */
      gone: 20 * k,
      go: 1,
      yaw: walkerAt(p, i, 20 * k).yaw,
    })),
  );
  const geo = figure('walk');
  const mesh = new THREE.InstancedMesh(geo, crowdSkin(), people.length);
  mesh.position.y = MARS_GROUND;
  mesh.frustumCulled = false;
  mesh.name = 'travellers';
  const attr = (n: number) =>
    new THREE.InstancedBufferAttribute(new Float32Array(people.length * n), n);
  const [lit, who, coat] = [attr(3), attr(4), attr(3)];
  geo.setAttribute('aLit', lit);
  geo.setAttribute('aWho', who);
  geo.setAttribute('aCoat', coat);
  const o = new THREE.Object3D();
  const light = (n: number) => {
    const w = people[n];
    const at = walkerAt(w.p, w.i, w.gone);
    lit.array.set(canyonLight([at.x, at.y + 2, at.z], at.s, at.off, 0), n * 3);
    lit.needsUpdate = true;
  };
  people.forEach((w, n) => {
    // Hoods and wide hats, against the sun.
    who.setXYZW(n, 1 + (n % 2), 0, w.own, 1);
    coat.array.set(COATS[(n * 3 + 1) % COATS.length].toArray(), n * 3);
    light(n);
  });
  let turn = 0;
  return {
    mesh,
    update(dt, you) {
      people.forEach((w, n) => {
        const at = walkerAt(w.p, w.i, w.gone);
        const [dx, dz] = you ? [you[0] - at.x, you[2] - at.z] : [1e6, 0];
        const stop = Math.hypot(dx, dz) < STROLL.near;
        w.go += ((stop ? 0 : 1) - w.go) * Math.min(1, dt * 4);
        w.gone += dt * w.go;
        // Turned to you while you pass, then back to their way.
        w.yaw = near(w.yaw, stop ? Math.atan2(dx, dz) : at.yaw, Math.min(1, dt * (stop ? 5 : 2.4)));
        o.position.set(at.x, at.y, at.z);
        o.rotation.set(0, w.yaw, 0);
        o.scale.setScalar(0.94 + 0.14 * w.own);
        o.updateMatrix();
        mesh.setMatrixAt(n, o.matrix);
        who.setW(n, w.go);
      });
      mesh.instanceMatrix.needsUpdate = true;
      who.needsUpdate = true;
      // The light where they stand changes slowly: one of them each frame.
      turn = (turn + 1) % people.length;
      light(turn);
    },
  };
}
