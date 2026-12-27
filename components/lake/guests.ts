/**
 * The robots among Jack's guests (docs/specs/drive-jack-lake.md): polished, in long evening coats with
 * a fur collar, a glass of his juice in one hand; and the lamp boats some of the party come in.
 */

import * as THREE from 'three';
import { body, egg, rod, type Solid, skinOf } from '@/components/dali/solids';
import { type Boat, boatAt } from '@/lib/art/jack-lake';
import { bend, hoop, Kit, place, STUFF, type Stuff, tube, V } from './kit';
import { Person } from './person';

const COATS = ['#5a1512', '#1a2438', '#7a5a24', '#2a1a30', '#24382a', '#c8b48c'];
const METALS: Stuff[] = [STUFF.silver, STUFF.brass, STUFF.black];
const GLASS: Stuff = { colour: '#ff9a2a', metal: 0, rough: 0.2, glow: 0.8 };
/** They are drawn 5.4 high, and stand 3 m tall. */
const SIZE = 0.56;

const coat = (wide: number): Solid =>
  body([
    [rod([0, 0.25, 0], [0, 2.5, 0], wide, 0.36), 0],
    [egg([0, 3.35, 0], [0.62, 0.78, 0.42]), 0.45],
    [rod([0.52, 3.75, 0], [0.86, 2.9, 0.08], 0.2, 0.17), 0.2],
    [rod([0.86, 2.9, 0.08], [0.55, 3.1, 0.75], 0.17, 0.13), 0.12],
    [rod([-0.52, 3.75, 0], [-0.84, 2.8, -0.02], 0.2, 0.17), 0.2],
    [rod([-0.84, 2.8, -0.02], [-0.55, 2.2, 0.42], 0.17, 0.12), 0.12],
  ]);
const heads: Solid[] = [
  egg([0, 0.42, 0], [0.34, 0.46, 0.38]),
  body([
    [egg([0, 0.36, 0], [0.42, 0.36, 0.4]), 0],
    [egg([0, 0.66, -0.1], [0.26, 0.2, 0.28]), 0.15],
  ]),
  body([
    [egg([0, 0.4, 0], [0.33, 0.4, 0.36]), 0],
    [rod([0, 0.75, -0.1], [0, 1.05, -0.32], 0.13, 0.05), 0.12],
  ]),
];

/** Somebody at the party, moving a little; `look` is how far round you are from where they face, or
 * null when you are far off. */
export interface Reveller {
  group: THREE.Group;
  update(t: number, look: number | null, dt: number): void;
}

export class Guest implements Reveller {
  readonly group = new THREE.Group();
  private head = new THREE.Group();

  constructor(
    private nr: number,
    skin: THREE.Material,
    fine: boolean,
  ) {
    const metal = METALS[nr % 3];
    const cloth = new THREE.Color(COATS[(nr * 5) % COATS.length]);
    const gold = new THREE.Color('#a8782c');
    // A gold hem, and a gold line down the front where the coat closes.
    const tint = (x: number, y: number, z: number) =>
      (y > 0.2 && y < 0.34) || (z > 0 && Math.abs(x) < 0.05 && y < 3.7) ? gold : cloth;
    const h = fine ? 0.075 : 0.105;
    const k = new Kit();
    k.add(
      skinOf(coat(nr % 2 ? 0.8 : 0.6), [-1.3, 0, -1], [1.3, 4.4, 1.1], h, tint),
      { colour: '#ffffff', metal: 0.05, rough: 0.62 },
      undefined,
      true,
    );
    k.add(
      new THREE.TorusGeometry(0.44, 0.2, 10, 20).rotateX(Math.PI / 2 + 0.16).scale(1.15, 1, 0.85),
      STUFF.fur,
      place(0, 4.02, 0),
    );
    k.add(tube(0.13, 0.15, 0.6, 12), metal, place(0, 4.35, 0));
    for (const at of [V(0.53, 3.14, 0.86), V(-0.53, 2.16, 0.5)])
      k.add(new THREE.SphereGeometry(0.13, 10, 8), metal, place(at.x, at.y, at.z));
    k.add(tube(0.14, 0.09, 0.26, 12), GLASS, place(0.53, 3.45, 0.9));
    k.add(tube(0.015, 0.015, 0.2, 5), STUFF.brass, place(0.53, 3.26, 0.9));
    if (nr % 3 === 0) k.add(hoop(0.4, 0.035, 24).rotateX(0.55), STUFF.brass, place(0, 3.86, 0.12));
    const face = new Kit();
    face.add(skinOf(heads[nr % 3], [-0.6, -0.2, -0.6], [0.6, 1.2, 0.6], fine ? 0.05 : 0.08), metal);
    face.add(
      new THREE.SphereGeometry(0.3, 16, 10).scale(1, 0.42, 0.5),
      metal === STUFF.black ? STUFF.brass : STUFF.black,
      place(0, 0.45, 0.24),
    );
    this.head.add(new THREE.Mesh(face.done(), skin));
    this.head.position.y = 4.53;
    this.group.add(new THREE.Mesh(k.done(), skin), this.head);
    this.group.scale.setScalar(SIZE * (0.95 + 0.04 * (nr % 3)));
  }

  update(t: number, look: number | null, dt: number) {
    const s = t * 0.7 + this.nr * 1.9;
    this.group.rotation.z = Math.sin(s) * 0.012;
    const want = look === null ? Math.sin(s * 0.6) * 0.22 : Math.max(-1.1, Math.min(1.1, look));
    this.head.rotation.y += (want - this.head.rotation.y) * Math.min(1, dt * 2.5);
    this.head.rotation.x = 0.05 * Math.sin(s * 0.8);
  }
}

/** A long low boat, its lamp on a bent pole over the bow. */
function hull(): THREE.BufferGeometry {
  const k = new Kit();
  const line = [
    [0, -0.35],
    [1.2, -0.3],
    [1.9, 0.1],
    [2.15, 0.62],
    [2.02, 0.66],
    [1.75, 0.16],
    [1.1, -0.1],
    [0, -0.12],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  k.add(new THREE.LatheGeometry(line, 40).scale(0.62, 0.72, 1.3), STUFF.wood);
  k.add(hoop(2.1, 0.05, 50).scale(0.62, 1, 1.3), STUFF.brass, place(0, 0.47, 0));
  const pole = [V(0, 0.4, 2.4), V(0, 2, 2.75), V(0, 3.6, 2.35), V(0, 3.9, 1.6), V(0, 3.6, 1.2)];
  k.add(bend(pole, 0.05, 0.3, 6), STUFF.brass);
  k.add(new THREE.SphereGeometry(0.25, 14, 10).scale(1, 1.25, 1), STUFF.lamp, place(0, 3.2, 1.2));
  for (const y of [2.88, 3.52]) k.add(tube(0.17, 0.17, 0.07, 14), STUFF.dark, place(0, y, 1.2));
  return k.done();
}

export class Boats {
  readonly group = new THREE.Group();
  private each: { boat: Boat; group: THREE.Group; guests: Reveller[] }[];

  constructor(boats: Boat[], skin: THREE.Material, fine: boolean) {
    const geo = hull();
    let nr = 11;
    this.each = boats.map((boat) => {
      const group = new THREE.Group();
      group.add(new THREE.Mesh(geo, skin));
      const guests = boat.guests.map((who, i): Reveller => {
        const sits = who === 'robot';
        const g = sits ? new Guest(nr++, skin, fine) : new Person(who, 'drink', skin, fine);
        g.group.position.set(0, sits ? -0.1 : 0.02, boat.guests.length > 1 ? 0.6 - i * 1.5 : 0);
        if (sits) g.group.scale.y *= 0.74;
        else g.group.rotation.y = 0.7;
        group.add(g.group);
        return g;
      });
      this.group.add(group);
      return { boat, group, guests };
    });
    this.update(0, 0);
  }

  update(t: number, dt: number) {
    this.each.forEach(({ boat, group, guests }, i) => {
      const { x, z, yaw } = boatAt(boat, t);
      group.position.set(x, 0.05 * Math.sin(t * 0.9 + i), z);
      group.rotation.set(
        0.012 * Math.sin(t * 0.7 + i),
        yaw,
        0.02 * Math.sin(t * 0.8 + i * 2),
        'YXZ',
      );
      for (const g of guests) g.update(t, null, dt);
    });
  }
}
