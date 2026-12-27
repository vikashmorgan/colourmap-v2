/**
 * The red liquid in the Rebel town (docs/specs/drive-towns.md, "The red liquid"; asked 2026-12-27:
 * "glass tubes that carried the liquid … pumps that pump the liquid, that give it a bit of movement.
 * With the wind metallic tower wheel"). A ring of glass over the lane behind the first houses, fed by
 * two wind wheels: each turns, drives a rod down its tower, and the rod works a pump. The liquid and its
 * glass are the ones of the Deep Mine (deep-mine-skin.ts).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { inward, RING, ringAt } from '@/lib/art/rebel-plan';
import { glassSkin } from './deep-mine-skin';
import { inAir } from './mars-air';
import { PAINTED, STEEL } from './plane-parts';
import { HALF, type Smoke, TAU, type TownForge, V } from './town-kit';

/** The wind wheels: where, how high, how wide the wheel is. */
export const WHEELS = [
  { deg: 122, r: 64, high: 25, rad: 6 },
  { deg: 210, r: 70, high: 27, rad: 6.6 },
] as const;
/** How high the ring of glass lies, and how thick it is. */
const OVER = 12.4;
const THICK = 0.72;
/** How much faster than in the mine the liquid goes by: it is a town, not a planet. */
const RUN = 5;
/** Turns of a wheel in a second. */
const TURN = 0.16;

const over = (r: number, deg: number, y: number) => {
  const [x, z] = ringAt(r, deg);
  return V(x, y, z);
};
/** The ways the liquid takes: round the town, and up to there from either pump. */
function ways(): THREE.Vector3[][] {
  const ring: THREE.Vector3[] = [];
  for (let d = 114; d <= 330; d += 6) ring.push(over(RING.pipe, d, OVER));
  // Both its ends go down into the ground.
  const down = (deg: number) => [OVER - 3, OVER - 7, -1].map((y) => over(RING.pipe, deg, y));
  const whole = [...down(111.5).reverse(), ...ring, ...down(332.5)];
  const feeds = WHEELS.map(({ deg, r }) => {
    const side = (d: number, y: number, k = 0) => over(r + k, deg + (d / r) * (180 / Math.PI), y);
    const inner = Math.sign(RING.pipe - r);
    return [
      side(5, 3.4),
      side(5, 6),
      side(5, 10.4),
      over(r + inner * 1.8, deg + 4.6, OVER),
      over(RING.pipe - inner * 0.2, deg + 3.4, OVER),
    ];
  });
  return [whole, ...feeds];
}

/** What holds it: pylons under the ring with an iron collar and a light at each, and at the foot of each
 * wheel's tower a pump and two tanks. */
export function liquidWorks(f: TownForge, smoke: Smoke[]) {
  for (let d = 114; d <= 330; d += 12) {
    const [x, z] = ringAt(RING.pipe, d);
    f.at(x, 0, z, inward(d), () => {
      if (Math.abs(d - 180) > 9) f.truss(V(0, -0.6, 0), V(0, OVER - 1, 0), 1.5, 0.12, 'iron');
      const lie = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
      f.at(0, OVER, 0, lie, () => {
        f.dyed(PAINTED, () => f.hoop(THICK * 1.16, 0.2, 0, 'copper', 0, TAU, 22));
        for (const s of [-1, 1]) f.hoop(THICK * 1.1, 0.1, s * 0.5, 'iron', 0, TAU, 22);
      });
    });
  }
  for (const { deg, r, high } of WHEELS) {
    const [x, z] = ringAt(r, deg);
    f.at(x, 0, z, inward(deg), () => {
      f.truss(V(0, -0.5, 0), V(0, high, 0), 2, 0.14, 'iron');
      f.shaft([2.6, 2.8, 0.6], [0, 0, 0], 'burnt', { seg: 24, plate: 1.4 });
      // The pump: a cylinder the rod goes into, and the pipe to the riser.
      f.dyed(PAINTED, () => f.shaft([0.9, 1.1, 2.6], [0, 0.6, 0], 'copper', { seg: 22 }));
      for (const y of [0.8, 2, 3.1]) f.hoop(1.06, 0.1, y, 'iron', 0, TAU, 22);
      f.dyed(STEEL[1], () =>
        f.pipe(
          [
            [0, 1.6, 0.9],
            [0, 1.6, 3],
            [0, 1.7, 4.6],
            [0, 3.4, 5],
          ],
          0.5,
          'copper',
          14,
        ),
      );
      for (const s of [-1, 1])
        f.at(3.4 * s, 0, 4.2, 0, () => {
          f.shaft([1.9, 2, 0.7], [0, 0, 0], 'iron', { seg: 24 });
          f.shaft([1.7, 1.9, 0.6], [0, TANK + 0.7, 0], 'burnt', { seg: 24 });
          f.round(4, () => f.bar(V(1.72, 0.6, 0), V(1.72, TANK + 0.8, 0), 0.09, 'iron'), 0.4);
          f.lamp(0, 3, 0, 10, 1.3, 3);
        });
      smoke.push({ at: f.where(0, 3.4, 0), wide: 0.7, high: 8 });
    });
  }
}
const TANK = 5;

const alongIt = (g: THREE.BufferGeometry, from: number, long: number, tall: number) => {
  const uv = g.attributes.uv;
  const run = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) run.set([from, tall], i * 2);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * long + from, uv.getY(i));
  g.setAttribute('aRun', new THREE.BufferAttribute(run, 2));
  return g;
};

/** The glass of the Deep Mine, with the red of the jungle's tubes in it (jungle-red.ts). */
function red(tank = false) {
  const m = glassSkin(tank);
  m.uniforms.uDeep = { value: new THREE.Vector3(0.04, 0.0035, 0.003) };
  m.uniforms.uBody = { value: new THREE.Vector3(0.34, 0.02, 0.01) };
  m.uniforms.uHot = { value: new THREE.Vector3(0.85, 0.07, 0.024) };
  return m;
}

/** What moves: the liquid in its glass, the two wheels and their rods. `tick` takes seconds. */
export function liquid(): THREE.Group {
  const g = new THREE.Group();
  let from = 0;
  const tubes = ways().map((pts) => {
    const line = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const l = line.getLength();
    const tube = new THREE.TubeGeometry(line, Math.round(l / 1.6), THICK, 12, false);
    from += 40;
    return alongIt(tube, from, l * RUN, 0);
  });
  const glass = new THREE.Mesh(mergeGeometries(tubes) as THREE.BufferGeometry, red());
  glass.name = 'liquid';
  const tanks: THREE.BufferGeometry[] = [];
  for (const [i, { deg, r }] of WHEELS.entries())
    for (const s of [-1, 1]) {
      const t = new THREE.CylinderGeometry(1.6, 1.6, TANK, 28, 1, true);
      const uv = t.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getY(k) * TANK, uv.getX(k));
      const run = new Float32Array(uv.count * 2);
      for (let k = 0; k < uv.count; k++) run.set([i * 2 + s, TANK], k * 2);
      t.setAttribute('aRun', new THREE.BufferAttribute(run, 2));
      const [x, z] = ringAt(r, deg);
      t.translate(3.4 * s, 0.7 + TANK / 2, 4.2)
        .rotateY(inward(deg))
        .translate(x, 0, z);
      tanks.push(t);
    }
  const tank = new THREE.Mesh(mergeGeometries(tanks) as THREE.BufferGeometry, red(true));
  tank.name = 'tanks';
  glass.renderOrder = tank.renderOrder = 4;
  g.add(glass, tank);

  const tin = new THREE.MeshStandardMaterial({
    color: STEEL[1],
    roughness: 0.5,
    metalness: 0.45,
    side: THREE.DoubleSide,
  });
  const paint = new THREE.MeshStandardMaterial({ color: PAINTED, roughness: 0.6, metalness: 0.3 });
  for (const m of [tin, paint]) inAir(m, { key: 'wind-wheel' });
  const wheels: { wheel: THREE.Group; rod: THREE.Mesh }[] = [];
  for (const { deg, r, high, rad } of WHEELS) {
    const [x, z] = ringAt(r, deg);
    const stand = new THREE.Group();
    stand.position.set(x, high, z);
    stand.rotation.y = 0.35 + Math.PI;
    const wheel = new THREE.Group();
    wheel.position.x = 1.5;
    const blades = Array.from({ length: 16 }, (_, i) =>
      new THREE.BoxGeometry(0.06, rad * 0.64, rad * 0.2)
        .rotateY(0.55)
        .translate(0, rad * 0.64, 0)
        .rotateX((i / 16) * TAU),
    );
    const rims = [0.32, 0.96].map((k) =>
      new THREE.TorusGeometry(rad * k, 0.09, 6, 48).rotateY(HALF),
    );
    const hub = new THREE.CylinderGeometry(0.5, 0.5, 0.8, 16).rotateZ(HALF);
    const spokes = [0, 1, 2, 3].map((i) =>
      new THREE.CylinderGeometry(0.06, 0.06, rad * 1.92, 6).rotateX((i / 4) * Math.PI),
    );
    wheel.add(
      new THREE.Mesh(mergeGeometries(blades) as THREE.BufferGeometry, tin),
      new THREE.Mesh(mergeGeometries([...rims, hub, ...spokes]) as THREE.BufferGeometry, paint),
    );
    const vane = new THREE.Mesh(
      mergeGeometries([
        new THREE.BoxGeometry(5.6, 0.2, 0.2).translate(-1.6, 0, 0),
        new THREE.BoxGeometry(3.2, 2.6, 0.1).translate(-5.4, 0.2, 0),
        new THREE.BoxGeometry(1.8, 1.2, 1.2),
      ]) as THREE.BufferGeometry,
      paint,
    );
    stand.add(wheel, vane);
    const rod = new THREE.Mesh(
      mergeGeometries([
        new THREE.CylinderGeometry(0.13, 0.13, high - 5, 10).translate(0, (high - 5) / 2 + 3.4, 0),
        new THREE.BoxGeometry(1.5, 0.4, 0.4).translate(0, 4.6, 0),
      ]) as THREE.BufferGeometry,
      tin,
    );
    rod.position.set(x, 0, z);
    rod.name = 'wind-rod';
    wheel.name = 'wheel';
    g.add(stand, rod);
    wheels.push({ wheel, rod });
  }
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && o !== glass && o !== tank) o.castShadow = o.receiveShadow = true;
  });
  g.userData.tick = (t: number) => {
    for (const [i, { wheel, rod }] of wheels.entries()) {
      const a = (t * TURN + i * 0.3) * TAU * (i ? 0.8 : 1);
      wheel.rotation.x = a;
      // The rod goes up once with each turn of the wheel.
      rod.position.y = 0.8 * Math.sin(a);
    }
  };
  return g;
}
