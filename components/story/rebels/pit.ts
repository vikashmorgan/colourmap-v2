/**
 * The bikers' pit (docs/specs/drive-story-rebels.md): a ring of sand behind the shipwreck, walled in
 * with tires, drums and the doors of trucks. Planks go round it for whoever watches, their bikes stand
 * behind with the lamps on, and four drums burn. Metres of the place, before it is scaled.
 */

import * as THREE from 'three';
import { evening } from '@/components/biker-bar/skins';
import { beam, haze, worked } from '@/components/jazz/skins';
import { bend, Kit, place, type Stuff, skin, TAU, tube, V } from '@/components/lake/kit';
import { AIR } from '@/components/space/mars-air';
import { fires, type MarsFire } from '@/components/space/mars-fire';
import { tireShape } from '@/components/space/scrapyard';
import { painted } from '../red-lamp-road';

/** The sand, and the planks round it: how far out they go, and how high they lie. */
export const PIT = { r: 3.05, out: 5.4, plank: 0.5, wall: 0.86 } as const;
/** Where it is open: you came in there, and the camera looks in. */
const GAP = 0.42;
/** Where the drums burn, and the bikes stand, by the angle. */
const BURNS = [0.72, 2.2, 4.08, 5.56] as const;
export const BIKES = [1.25, 2.62, 3.66, 5.03] as const;

const RUBBER: Stuff = { colour: '#211b18', metal: 0, rough: 0.85, wood: -1 };
const PLANK: Stuff = { colour: '#5a3219', metal: 0, rough: 0.72, wood: 1 };
const POLE: Stuff = { colour: '#3a2418', metal: 0.3, rough: 0.8 };
const BULB: Stuff = { colour: '#ffbe5e', metal: 0, rough: 1, glow: 2.6 };
const DOORS = ['#8a2f18', '#3f5c55', '#b3873a', '#6e3a22', '#a99a78'];
const at = (a: number, r: number, y = 0, yaw = 0) =>
  place(Math.sin(a) * r, y, Math.cos(a) * r, a + yaw);

/** Raked by many feet: a ring worn in it where they go round each other, dark drops of oil. */
const sand = () =>
  worked(
    'pit-sand',
    `float broad = cFbm(vec3(w.xz * 0.5, 2.0)); float mid = cFbm(vec3(w.xz * 2.4, 5.0)); float fine = cFbm(vec3(w.xz * 26.0, 1.0)); float d = length(w.xz);
     float feet = smoothstep(0.42, 0.7, cFbm(vec3(w.xz * 5.5, 8.0))); float ring = smoothstep(1.5, 0.3, abs(d - 1.0) * 2.0);
     c = mix(vec3(0.27, 0.115, 0.05), vec3(0.44, 0.21, 0.095), mid) * (0.75 + 0.4 * broad) * (0.85 + 0.3 * fine); c *= 1.0 - 0.22 * ring * feet;
     float oil = smoothstep(0.66, 0.7, cFbm(vec3(w.xz * 2.1 + 3.0, 7.0))) * smoothstep(3.0, 1.5, d); c = mix(c, vec3(0.05, 0.025, 0.015), oil * 0.75);
     r = mix(0.95, 0.72, oil); h = mid * 0.03 - feet * 0.018 * ring + fine * 0.004;`,
  );

function wall(k: Kit, fine: boolean) {
  const tire = tireShape(fine ? 22 : 12, fine).scale(0.34, 0.34, 0.34);
  const n = 23;
  for (let i = 0; i < n; i++) {
    const a = GAP + ((i + 0.5) / n) * (TAU - GAP * 2);
    if (i % 3 === 1) {
      // A truck's door, bolted up as it came.
      const door = { colour: DOORS[i % DOORS.length], metal: 0.4, rough: 0.55 };
      k.add(new THREE.BoxGeometry(0.86, 0.82, 0.05), door, at(a, PIT.r + 0.12, 0.42));
      k.add(new THREE.BoxGeometry(0.74, 0.05, 0.03), POLE, at(a, PIT.r + 0.08, 0.7));
      k.add(new THREE.BoxGeometry(0.16, 0.05, 0.05), POLE, at(a + 0.07, PIT.r + 0.07, 0.52));
      continue;
    }
    for (let y = 0; y < 4; y++) {
      const m = at(a + 0.015 * Math.sin(i * 7 + y * 3), PIT.r + 0.25, 0.11 + y * 0.2, i + y);
      k.add(tire, RUBBER, m);
    }
  }
}
/** Planks on beams, in short lengths round the ring. */
function planks(k: Kit) {
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a = GAP + 0.08 + ((i + 0.5) / n) * (TAU - (GAP + 0.08) * 2);
    for (let j = 0; j < 4; j++) {
      const r = PIT.r + 0.62 + j * 0.52;
      const tone = 0.82 + 0.3 * Math.abs(Math.sin(i * 5.3 + j * 2.1));
      const own = {
        ...PLANK,
        colour: `#${new THREE.Color(PLANK.colour).multiplyScalar(tone).getHexString()}`,
      };
      const w = (r * (TAU - GAP * 2)) / n - 0.015;
      k.add(
        new THREE.BoxGeometry(w, 0.05, 0.49),
        own,
        at(a, r, PIT.plank - 0.025, 0.012 * Math.sin(i * 9 + j)),
      );
    }
    if (i % 2) k.add(new THREE.BoxGeometry(0.1, PIT.plank, 0.1), POLE, at(a, PIT.out - 0.1, 0.22));
  }
}
/** Poles all round, and from one to the next a wire of bulbs. */
function lights(k: Kit, fine: boolean) {
  const n = 8;
  const tops: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const a = GAP + 0.2 + (i / (n - 1)) * (TAU - (GAP + 0.2) * 2);
    const top = V(
      Math.sin(a) * (PIT.out - 0.1),
      3.5 + 0.2 * Math.sin(i * 4),
      Math.cos(a) * (PIT.out - 0.1),
    );
    k.add(tube(0.035, 0.05, top.y + 0.3, 8), POLE, place(top.x, top.y / 2, top.z));
    tops.push(top);
  }
  for (let i = 0; i < n - 1; i++) {
    const [p, q] = [tops[i], tops[i + 1]];
    const low = p
      .clone()
      .add(q)
      .multiplyScalar(0.5)
      .setY(Math.min(p.y, q.y) - 0.5);
    const wire = new THREE.QuadraticBezierCurve3(p, low, q);
    k.add(new THREE.TubeGeometry(wire, 12, 0.01, 4), POLE);
    for (let j = 1; j < 7; j++) {
      const b = wire.getPoint(j / 7);
      k.add(new THREE.SphereGeometry(0.045, fine ? 12 : 7, 8), BULB, place(b.x, b.y - 0.05, b.z));
    }
  }
}

export interface Pit {
  group: THREE.Group;
  dress(env: THREE.Texture): void;
  update(t: number): void;
}

export function bikersPit({ fine = true, few = false, size = 1 } = {}): Pit {
  const group = new THREE.Group();
  group.scale.setScalar(size);
  const clock = { value: 0 };
  const mats: THREE.MeshStandardMaterial[] = [];
  const mesh = (g: THREE.BufferGeometry, m: THREE.MeshStandardMaterial) => {
    mats.push(m);
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    group.add(o);
    return o;
  };
  mesh(new THREE.CircleGeometry(150, 48).rotateX(-Math.PI / 2), sand()).castShadow = false;
  group.add(evening());
  const k = new Kit(fine);
  wall(k, fine);
  planks(k);
  lights(k, fine);
  const burns: MarsFire[] = [];
  BURNS.forEach((a, i) => {
    const r = PIT.out + 0.45;
    k.add(
      tube(0.3, 0.3, 0.86, fine ? 24 : 12, true),
      { colour: '#7a3018', metal: 0.4, rough: 0.7 },
      at(a, r, 0.43),
    );
    for (const y of [0.3, 0.6]) k.add(tube(0.315, 0.315, 0.03, fine ? 24 : 12), POLE, at(a, r, y));
    burns.push({
      at: [Math.sin(a) * r * size, 0.84 * size, Math.cos(a) * r * size],
      r: 0.3 * size,
      high: 1.3 * size,
      lag: i * 1.7,
    });
  });
  // Two bent exhaust pipes and a board: what this is.
  for (const s of [-1, 1]) {
    const x = s * 1.7;
    k.add(
      bend(
        [V(x, 0, -6), V(x, 2.6, -6), V(x - s * 0.2, 3.5, -6), V(x + s * 0.35, 4.3, -6.1)],
        0.09,
        0.3,
        10,
      ),
      { colour: '#a89680', metal: 0.9, rough: 0.35 },
    );
  }
  mesh(k.done(), skin(null, fine));
  const board = mesh(
    new THREE.PlaneGeometry(3.3, 0.8),
    new THREE.MeshStandardMaterial({ map: painted(['THE PIT'], 1024, 248), roughness: 0.85 }),
  );
  board.position.set(0, 3.25, -5.95);

  const flames = new THREE.Group();
  // The fires know their own size: they are not scaled again.
  flames.scale.setScalar(1 / size);
  flames.add(fires(burns));
  group.add(flames);

  const spot = (c: string, power: number, from: THREE.Vector3, wide: number, shade: boolean) => {
    const s = new THREE.SpotLight(c, power * size ** 1.6, 0, wide, 0.7, 1.6);
    s.position.copy(from);
    s.target.position.set(0, 0.7, 0);
    if (shade && !few) {
      s.castShadow = true;
      s.shadow.mapSize.set(1536, 1536);
      s.shadow.bias = -0.0006;
      s.shadow.normalBias = 0.02 * size;
      s.name = 'live';
    }
    group.add(s, s.target);
  };
  // A lamp on a pole over them, the low sun from behind, and the bikes' own.
  spot('#ffdcae', 74, V(1.2, 5.4, 2.4), 0.62, true);
  spot('#ff8a3c', 170, V(-8, 2.6, 3.4), 0.42, false);
  if (!few) spot('#ffd29a', 120, V(6.4, 1.9, -5.4), 0.4, false);
  const glows = BURNS.slice(0, few ? 2 : 4).map((a) => {
    const p = new THREE.PointLight('#ff7a2c', 1, 7 * size, 1.7);
    p.position.set(Math.sin(a) * PIT.out, 1.7, Math.cos(a) * PIT.out);
    group.add(p);
    return p;
  });
  group.add(new THREE.HemisphereLight('#c08a70', '#5a3020', few ? 1.3 : 0.8));
  for (const a of BIKES) {
    const cone = beam(0.07, 0.75, 3.6, '#ffd9a0', 0.09, clock);
    cone.position.set(
      Math.sin(a) * (PIT.out + 0.5),
      PIT.plank + 0.6,
      Math.cos(a) * (PIT.out + 0.5),
    );
    cone.quaternion.setFromUnitVectors(
      V(0, -1, 0),
      V(-Math.sin(a), -0.06, -Math.cos(a)).normalize(),
    );
    group.add(cone);
  }
  group.add(
    haze(
      [
        { at: [-3, 1.2, -3], wide: 7, high: 2.6, k: 0.13 },
        { at: [3, 1.4, -3.4], wide: 7, high: 2.8, k: 0.12 },
        { at: [0, 0.5, 0], wide: 5, high: 1.2, k: 0.05 },
      ],
      '#ff9a60',
      clock,
      size,
    ),
  );
  return {
    group,
    dress(env) {
      for (const m of mats) m.envMap = env;
    },
    update(t) {
      clock.value = AIR.uAirT.value = t;
      glows.forEach((p, i) => {
        p.intensity = (15 + 4 * Math.sin(t * 9 + i * 2) + 3 * Math.sin(t * 23 + i)) * size ** 1.7;
      });
    },
  };
}
