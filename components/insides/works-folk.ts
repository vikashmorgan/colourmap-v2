/** The shift in the factory, each at his own work (docs/specs/drive-communist-insides.md), and what
 * they make: reactors and rocket noses on the belt, exhausts and fins on hooks. */

import * as THREE from 'three';
import { ball, box, lathe } from '@/components/jazz/furniture';
import { hoop, Kit, place, skin, tube, V } from '@/components/lake/kit';
import { speeder } from '@/components/ride/bikes/speeder';
import { inFewPieces } from '@/components/space/lounge-robots';
import { later } from '@/components/space/slices';
import { OWN_COAT } from '@/lib/art/bikes';
import { Crew, crowd, type Man, OFFICERS, WORKERS } from './crew';
import { cart, lowest, type Part, racerParts } from './racer-parts';
import { type Many, type P3, PAINT } from './room';
import { BELT, LATHES, LOAD, POUR, PRESSES, RIDE } from './works';

const { wood, steel, iron, brass, cream, red } = PAINT;
const [EAST, WEST] = [Math.PI / 2, -Math.PI / 2];

/** A stick from a to b. */
const bar = (
  k: Kit,
  a: P3,
  b: P3,
  r: number,
  stuff = wood as (typeof PAINT)[keyof typeof PAINT],
) => {
  const [p, q] = [V(...a), V(...b)];
  const turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize());
  k.add(
    tube(r, r, p.distanceTo(q), 12),
    stuff,
    new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), turn, V(1, 1, 1)),
  );
};

export function shift(): Man[] {
  const out: Man[] = [];
  const at = (n: number) => WORKERS[n % WORKERS.length];
  // At the belt, both sides, hands on a part: a screwdriver, a lamp, a rag, two hands to lift.
  const hands: [P3, P3][] = [
    [
      [0.16, 1.16, 0.62],
      [-0.13, 1.2, 0.56],
    ],
    [
      [0.2, 1.05, 0.5],
      [-0.05, 1.32, 0.52],
    ],
    [
      [0.13, 1.12, 0.62],
      [-0.15, 1.12, 0.62],
    ],
    [
      [0.24, 1.0, 0.42],
      [-0.14, 1.24, 0.6],
    ],
  ];
  [10.9, 8.3, 5.6, 2.8, 0.1, -2.7, -5.4].forEach((z, i) => {
    for (const s of [-1, 1] as const) {
      if ((i * 2 + s) % 5 === 0) continue;
      const n = i * 2 + (s > 0 ? 1 : 0);
      out.push({
        who: i > 3 ? 'all' : [2, 5, 8].includes(n) ? 'few' : 'most',
        choice: at(n),
        at: [BELT.x + s * 1.18, 0, z + (s > 0 ? 0.7 : 0)],
        yaw: s > 0 ? WEST : EAST,
        pose: {
          seat: null,
          lean: 0.24,
          hands: hands[n % 4],
          look: [0.32, s * 0.1 * ((n % 3) - 1), 0],
        },
        held:
          n % 4 === 1
            ? (k) => {
                bar(k, [-0.05, 1.36, 0.6], [-0.02, 1.2, 0.72], 0.008, steel);
                bar(k, [-0.06, 1.42, 0.55], [-0.05, 1.36, 0.6], 0.018, red);
              }
            : undefined,
      });
    }
  });
  // At the presses: both hands on the two red knobs.
  PRESSES.forEach((z, i) => {
    if (i === 1) return;
    out.push({
      who: i ? 'all' : 'most',
      choice: at(i + 3),
      at: [-5.95, 0, z],
      yaw: WEST,
      pose: {
        seat: null,
        lean: 0.2,
        hands: [
          [0.55, 1.42, 0.42],
          [-0.55, 1.42, 0.42],
        ],
        look: [-0.1, 0, 0],
      },
    });
  });
  // At the lathes.
  LATHES.forEach((z, i) => {
    if (i === 2) return;
    out.push({
      who: (['few', 'most', 'all', 'all'] as const)[i],
      choice: at(i * 2 + 1),
      at: [6.62, 0, z + 0.05],
      yaw: EAST,
      pose: {
        seat: null,
        lean: 0.26,
        hands: [
          [0.24, 1.08, 0.4],
          [-0.12, 1.06, 0.44],
        ],
        look: [0.3, 0, 0],
      },
    });
  });
  out.push(
    // He pushes a cart of parts up the lane toward you.
    {
      choice: WORKERS[0],
      who: 'few',
      at: [-4.35, 0, 3.4],
      yaw: 0.04,
      pose: {
        seat: null,
        lean: 0.46,
        hands: [
          [0.24, 0.98, 0.58],
          [-0.24, 0.98, 0.58],
        ],
        look: [-0.12, 0.1, 0],
        feet: [
          [0.12, 0, 0.12],
          [-0.12, 0.05, -0.52],
        ],
      },
    },
    // A beam on the shoulder, one hand up to it.
    {
      choice: WORKERS[1],
      at: [-3.55, 0, -4.6],
      yaw: 0.05,
      pose: {
        seat: null,
        lean: 0.06,
        hands: [
          [0.28, 0.88, 0.1],
          [-0.32, 1.5, 0.3],
        ],
        elbows: [
          [0.5, -0.4, -0.6],
          [-0.6, -1, 0.2],
        ],
        feet: [
          [0.12, 0, 0.26],
          [-0.12, 0.03, -0.24],
        ],
      },
      held: (k) => {
        k.add(box(0.14, 0.02, 3.2), steel, place(-0.33, 1.7, 0.1));
        k.add(box(0.14, 0.02, 3.2), steel, place(-0.33, 1.56, 0.1));
        k.add(box(0.02, 0.14, 3.2), steel, place(-0.33, 1.63, 0.1));
      },
    },
    // At the fire: he leans back on the long hook that tips the pot, a hand before his face.
    {
      choice: WORKERS[3],
      at: [POUR.x + 1.9, 0, POUR.z + 1.9],
      yaw: Math.PI + 0.7,
      pose: {
        seat: null,
        lean: -0.16,
        hands: [
          [0.1, 1.24, 0.5],
          [-0.16, 1.02, 0.34],
        ],
        look: [-0.25, 0, 0],
        feet: [
          [0.14, 0, 0.34],
          [-0.14, 0, -0.3],
        ],
      },
      held: (k) => bar(k, [-0.3, 0.86, 0.2], [0.75, 2.3, 1.5], 0.02, steel),
    },
    {
      choice: WORKERS[6],
      at: [POUR.x - 2.7, 0, POUR.z + 2.3],
      yaw: Math.PI - 0.6,
      pose: {
        seat: null,
        lean: 0.1,
        hands: [
          [0.26, 0.9, 0.2],
          [-0.1, 1.64, 0.36],
        ],
        elbows: [
          [0.8, -0.4, -0.5],
          [-1, -0.2, 0.3],
        ],
        look: [0, 0, 0],
      },
    },
    // The break: one sits on a drum with his tea, one stands and laughs, his mug up.
    {
      choice: WORKERS[4],
      who: 'few',
      at: [-2.15, 0, 11.5],
      yaw: -1.0,
      pose: {
        seat: 0.5,
        lean: 0.16,
        hands: [
          [0.2, 0.78, 0.42],
          [-0.1, 1.16, 0.4],
        ],
        look: [-0.05, 0.3, 0],
      },
      held: (k) => mug(k, [-0.08, 1.22, 0.47]),
    },
    {
      choice: WORKERS[2],
      at: [-3.95, 0, 11.6],
      yaw: 0.9,
      pose: {
        seat: null,
        lean: -0.08,
        twist: 0.1,
        hands: [
          [0.3, 0.92, 0.1],
          [-0.3, 1.36, 0.42],
        ],
        look: [-0.16, 0.2, 0.08],
      },
      held: (k) => mug(k, [-0.28, 1.43, 0.5]),
    },
    // The one from headquarters, with his list.
    {
      choice: OFFICERS[1],
      who: 'few',
      at: [-1.7, 0, 6.7],
      yaw: 0.65,
      pose: {
        seat: null,
        hands: [
          [0.12, 1.16, 0.34],
          [-0.1, 1.24, 0.36],
        ],
        look: [0.26, 0.05, 0],
      },
      held: (k) => {
        const m = new THREE.Matrix4().makeRotationX(-0.9).setPosition(0.06, 1.24, 0.44);
        k.add(box(0.26, 0.36, 0.012), wood, m);
        k.add(box(0.22, 0.31, 0.006), cream, m.clone().multiply(place(0, -0.01, 0.01)));
      },
    },
  );
  return out;
}

const mug = (k: Kit, at: P3) => {
  k.add(
    lathe(
      [
        [0, 0.01],
        [0.04, 0.01],
        [0.042, 0],
        [0.044, 0.1],
        [0.04, 0.1],
      ],
      18,
    ),
    cream,
    place(...at),
  );
  k.add(
    new THREE.TorusGeometry(0.026, 0.006, 6, 16),
    cream,
    place(at[0] - 0.055, at[1] + 0.05, at[2]),
  );
};

/** The same shape at many places. */
function repeat(from: THREE.Object3D, places: THREE.Matrix4[], to: THREE.Group) {
  if (!places.length) return;
  from.updateMatrixWorld(true);
  const back = from.matrixWorld.clone().invert();
  from.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const own = back.clone().multiply(o.matrixWorld);
    const all = new THREE.InstancedMesh(o.geometry, o.material, places.length);
    places.forEach((m, i) => {
      all.setMatrixAt(i, m.clone().multiply(own));
    });
    all.castShadow = all.receiveShadow = true;
    all.frustumCulled = false;
    to.add(all);
  });
}

/** What comes down the belt, over and over; what hangs from the rail. */
const DOWN: Part[] = ['giant', 'shark', 'triple', 'drill', 'winged', 'vintage'];
const OVER: Part[] = ['fin', 'trumpets', 'prow', 'dragster'];

export function goods(env: THREE.Texture | null, fine = true, many: Many = 'all'): THREE.Group {
  const wide = many === 'few' ? 1.7 : 1;
  const group = new THREE.Group();
  const parts = racerParts(env, fine);
  const spots = new Map<Part, THREE.Matrix4[]>();
  const put = (p: Part, m: THREE.Matrix4) => spots.set(p, [...(spots.get(p) ?? []), m]);
  const foot = (p: Part) => lowest(parts[p]);
  let n = 0;
  for (let z = BELT.from - 0.7; z > BELT.to + 0.4; z -= 1.62 * wide, n++) {
    const p = DOWN[n % DOWN.length];
    put(p, place(BELT.x, BELT.high + 0.02 + foot(p), z, n % 2 ? 0.12 : Math.PI + 0.25));
  }
  // In the cart that is pushed: one drill, one reactor.
  put('giant', place(-4.33, 1.2, 4.45, Math.PI));
  put('drill', place(-4.33, 1.16, 5.15, 0.2).multiply(new THREE.Matrix4().makeRotationX(-0.35)));
  // The reactor of a whole ship under the crane.
  put('giant', place(LOAD.x, LOAD.y - 2.35, LOAD.z, 0.5, 2.7));
  n = 0;
  const k = new Kit(fine);
  for (const [side, x] of RIDE.x.entries())
    for (let z = RIDE.from - 0.6 - side * 0.9; z > RIDE.to; z -= 2.9 * wide, n++) {
      const p = OVER[n % OVER.length];
      const y = RIDE.y - 0.32;
      k.add(tube(0.045, 0.045, 0.05, 16).rotateZ(Math.PI / 2), steel, place(x, RIDE.y + 0.09, z));
      bar(k, [x, RIDE.y + 0.08, z], [x, y - 0.1, z], 0.016, iron);
      k.add(hoop(0.05, 0.011, 18).rotateZ(Math.PI / 2), steel, place(x, y - 0.12, z));
      const up = p === 'fin';
      const m = place(
        x,
        y - 0.12 - (up ? 0.85 : foot(p)),
        z,
        0.35 * Math.sin(n * 1.9) + (p === 'fin' ? 0.9 : 0),
      );
      put(p, m);
    }
  for (const [p, at] of spots) {
    inFewPieces(parts[p], []);
    repeat(parts[p], at, group);
  }
  // One is done: it stands on its blocks at the end of the belt, for the next brave one.
  const done = speeder(env, fine, { ...OWN_COAT, main: '#b5381f', second: '#d9c79c' });
  done.group.scale.setScalar(0.92);
  done.group.position.set(-3.1, 0.35, 8.2);
  done.group.rotation.y = 0.5;
  group.add(done.group);
  cart(k, place(-4.33, 0, 4.72), 1, { colour: '#8a3a1e', metal: 0.2, rough: 0.5 });
  k.add(tube(0.3, 0.3, 0.5, 28), PAINT.ochre, place(-2.15, 0.25, 11.5));
  k.add(ball(0.02, 8), brass, place(-2.15, 0.3, 11.8));
  const o = new THREE.Mesh(k.done(), skin(env, fine));
  o.castShadow = o.receiveShadow = true;
  group.add(o);
  return group;
}

export function worksFolk(env: THREE.Texture | null, fine = true, many: Many = 'all') {
  const crew = new Crew(crowd(shift(), many), env, fine);
  later(() => crew.group.add(goods(env, fine, many)));
  return crew;
}
