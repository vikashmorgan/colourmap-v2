/**
 * Two guitars (docs/specs/drive-band.md): a steel one with a cone in it that needs no current, and an
 * electric one cut out of a ship's wing. Their own space: the neck runs along +x, the strings look at
 * +z, 0, 0, 0 is the middle of the body.
 */

import * as THREE from 'three';
import { V } from '@/components/dali/solids';
import { mesh } from '@/components/pirates/paint';
import {
  bar,
  bead,
  hang,
  pierced,
  pipe,
  ring,
  type Shop,
  slab,
  turned,
} from '@/components/robots/kit';

export const NUT = 0.545;
export const BRIDGE = -0.105;
/** How far ahead of the neck's middle the strings are. */
export const STRINGS = 0.036;
/** Where fret `n` is along the neck. */
export const fret = (n: number) => NUT - (NUT - BRIDGE) * (1 - 2 ** (-n / 12));

type P2 = [number, number];
const closed = (pts: P2[]) => {
  const s = new THREE.Shape();
  // Round all the way, also where it begins.
  const all = new THREE.CatmullRomCurve3(
    pts.map(([x, y]) => V(x, y, 0)),
    true,
    'catmullrom',
    0.5,
  );
  s.setFromPoints(all.getPoints(120).map((v) => new THREE.Vector2(v.x, v.y)));
  return s;
};

export interface Guitar {
  group: THREE.Group;
  /** The six strings, the lowest first: each shakes by itself. */
  strings: THREE.Mesh[];
}

/** Everything but the body. */
function neck(
  p: Shop,
  g: THREE.Group,
  wood: THREE.Material,
  board: THREE.Material,
  metal: THREE.Material,
  head: P2[],
  from: number,
): THREE.Mesh[] {
  const s = { p };
  const long = NUT - from;
  const half = new THREE.CapsuleGeometry(0.0225, long, 8, p.n(24));
  const back = mesh(half, wood, g);
  back.rotation.z = Math.PI / 2;
  back.scale.z = 0.72;
  back.position.set(from + long / 2, 0, 0.012);
  const top = mesh(new THREE.BoxGeometry(NUT - 0.05, 0.046, 0.007), board, g);
  top.position.set((NUT + 0.05) / 2, 0, 0.027);
  for (let i = 1; i < 19; i++) {
    const f = mesh(new THREE.CapsuleGeometry(0.0012, 0.044, 3, 6), metal, g);
    f.position.set(fret(i), 0, 0.031);
    if ([3, 5, 7, 9, 12, 15].includes(i))
      bead(
        s,
        g,
        0.0042,
        V((fret(i) + fret(i - 1)) / 2, 0, 0.0295),
        p.metal('#d9cbb0', 0.1, 0.3),
      ).scale.z = 0.35;
  }
  const nut = mesh(new THREE.BoxGeometry(0.005, 0.046, 0.01), p.metal('#d9cbb0', 0, 0.4), g);
  nut.position.set(NUT, 0, 0.029);
  const plate = hang(g, V(NUT, 0, 0.006));
  plate.rotation.y = 0.16;
  slab(s, plate, closed(head), 0.013, wood, 0.002);
  const pegs = Array.from({ length: 6 }, (_, i) => {
    const up = i < 3 ? -1 : 1;
    const k = i < 3 ? i : 5 - i;
    const at = V(0.045 + k * 0.042, up * 0.022, 0.018);
    bar(s, hang(plate, at), 0.004, -0.004, 0.012, metal, 12);
    pipe(s, plate, [V(at.x, at.y, 0.004), V(at.x, up * 0.058, 0.004)], 0.0026, metal);
    const knob = bead(s, plate, 0.0095, V(at.x, up * 0.064, 0.004), metal);
    knob.scale.set(1, 0.8, 0.45);
    return plate.localToWorld(at.setZ(0.026));
  });
  return Array.from({ length: 6 }, (_, i) => {
    const y = -0.0175 + i * 0.007;
    const r = 0.0013 - i * 0.00012;
    pipe(s, g, [V(NUT, y, STRINGS - 0.002), pegs[i]], r, metal);
    const str = mesh(new THREE.CylinderGeometry(r, r, NUT - BRIDGE, 6, 1), metal, g);
    str.rotation.z = Math.PI / 2;
    str.position.set((NUT + BRIDGE) / 2, y * 1.12, STRINGS);
    return str;
  });
}

const shaded = (g: THREE.Group) =>
  g.traverse((o) => {
    if (o instanceof THREE.Mesh)
      o.castShadow = o.receiveShadow = !(o.material as THREE.Material).transparent;
  });

/** Steel all over, a pierced plate over the cone. */
export function steelGuitar(p: Shop): Guitar {
  const g = new THREE.Group();
  const s = { p };
  const steel = p.worn('#a39a8c', false, 0.24);
  const old = p.worn('#6d5a45', false, 0.4);
  const brass = p.worn('#b98a52', false, 0.26);
  const dark = p.metal('#0c0908', 0.3, 0.6);
  const outline: P2[] = [
    [0.19, 0.0],
    [0.185, 0.08],
    [0.14, 0.135],
    [0.07, 0.135],
    [0.015, 0.108],
    [-0.05, 0.128],
    [-0.12, 0.185],
    [-0.21, 0.185],
    [-0.275, 0.115],
    [-0.292, 0],
    [-0.275, -0.115],
    [-0.21, -0.185],
    [-0.12, -0.185],
    [-0.05, -0.128],
    [0.015, -0.108],
    [0.07, -0.135],
    [0.14, -0.135],
    [0.185, -0.08],
  ];
  const body = closed(outline);
  const o = hang(g, V(0, 0, -0.07));
  slab(s, o, body, 0.082, steel, 0.006);
  // A rolled rim, front and back.
  for (const z of [-0.004, 0.086])
    pipe(
      s,
      o,
      new THREE.CatmullRomCurve3(
        outline.map(([x, y]) => V(x, y, z)),
        true,
      )
        .getPoints(60)
        .slice(0, -1),
      0.0045,
      brass,
      true,
    );
  const cone = hang(g, V(BRIDGE, 0, 0.018));
  bar(s, cone, 0.122, -0.002, 0.003, dark, 60);
  const holes: [number, number, number][] = [];
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * Math.PI * 2;
    for (const [r, q, d] of [
      [0.062, 0.011, 0],
      [0.09, 0.0085, 0.17],
      [0.09, 0.0085, -0.17],
      [0.099, 0.006, 0],
    ] as const)
      holes.push([Math.cos(a + d) * r, Math.sin(a + d) * r, q]);
  }
  pierced(s, hang(cone, V(0, 0, 0.004)), 0.12, holes, 0.003, steel);
  ring(s, cone, 0.122, 0.0045, 0.004, brass);
  ring(s, cone, 0.04, 0.003, 0.008, brass);
  const bridge = mesh(new THREE.BoxGeometry(0.008, 0.06, 0.012), old, g);
  bridge.position.set(BRIDGE, 0, STRINGS - 0.007);
  const tail = mesh(new THREE.BoxGeometry(0.13, 0.028, 0.004), brass, g);
  tail.position.set(-0.225, 0, 0.028);
  // Two rows of slots by the neck.
  for (const y of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const c = mesh(new THREE.CapsuleGeometry(0.0045, 0.032, 4, 8), dark, g);
      c.scale.z = 0.3;
      c.position.set(0.07 + i * 0.017, y * 0.08, 0.0185);
    }
  const wood = p.worn('#4a2210', true, 0.4);
  const strings = neck(
    p,
    g,
    wood,
    p.metal('#170d08', 0, 0.45),
    p.worn('#c9bba4', false, 0.18),
    [
      [0, -0.024],
      [0.03, -0.036],
      [0.165, -0.041],
      [0.172, 0],
      [0.165, 0.041],
      [0.03, 0.036],
      [0, 0.024],
    ],
    0.16,
  );
  shaded(g);
  return { group: g, strings };
}

/** One long horn and one short, a black plate; its paint is yellow unless told otherwise. */
export function electricGuitar(p: Shop, colour = '#f0a800'): Guitar {
  const g = new THREE.Group();
  const s = { p };
  const paint = p.worn(colour, true, 0.28);
  const black = p.metal('#0d0a09', 0.2, 0.22);
  const chrome = p.worn('#c9bba4', false, 0.16);
  const gold = p.worn('#c08f3c', false, 0.24);
  const body = closed([
    [0.12, 0.034],
    [0.15, 0.075],
    [0.245, 0.135],
    [0.228, 0.16],
    [0.14, 0.15],
    [0.05, 0.112],
    [-0.04, 0.115],
    [-0.15, 0.17],
    [-0.25, 0.135],
    [-0.272, 0.03],
    [-0.235, -0.09],
    [-0.31, -0.175],
    [-0.2, -0.17],
    [-0.09, -0.145],
    [0.0, -0.105],
    [0.09, -0.115],
    [0.165, -0.13],
    [0.155, -0.085],
    [0.12, -0.034],
  ]);
  slab(s, hang(g, V(0, 0, -0.022)), body, 0.032, paint, 0.007);
  const plate = closed([
    [0.105, 0.032],
    [0.13, 0.075],
    [0.06, 0.09],
    [-0.04, 0.085],
    [-0.09, 0.05],
    [-0.095, -0.05],
    [-0.15, -0.115],
    [-0.09, -0.115],
    [0, -0.082],
    [0.1, -0.09],
    [0.11, -0.034],
  ]);
  slab(s, hang(g, V(0, 0, 0.0175)), plate, 0.0018, black, 0.0008);
  // Three pickups, the bridge with its arm, three knobs.
  for (const [x, a] of [
    [0.05, 0],
    [-0.012, 0],
    [-0.07, 0.16],
  ]) {
    const o = hang(g, V(x, 0, 0.024));
    o.rotation.z = a;
    const c = mesh(new THREE.CapsuleGeometry(0.0095, 0.052, 6, 16), chrome, o);
    c.scale.z = 0.7;
    for (let i = 0; i < 6; i++) bead(s, o, 0.0022, V(0, -0.021 + i * 0.0084, 0.0062), gold);
  }
  const b = mesh(new THREE.BoxGeometry(0.03, 0.066, 0.01), chrome, g);
  b.position.set(BRIDGE - 0.006, 0, 0.025);
  for (let i = 0; i < 6; i++)
    bar(
      s,
      hang(g, V(BRIDGE - 0.018, -0.0196 + i * 0.00784, 0.033), V(1, 0, 0)),
      0.003,
      0,
      0.022,
      gold,
      10,
    );
  pipe(
    s,
    g,
    [V(BRIDGE, -0.026, 0.03), V(BRIDGE + 0.02, -0.045, 0.05), V(0.02, -0.075, 0.053)],
    0.0026,
    chrome,
  );
  for (const [x, y] of [
    [-0.12, -0.075],
    [-0.155, -0.1],
    [-0.19, -0.115],
  ])
    turned(
      s,
      hang(g, V(x, y, 0.017)),
      [
        [0.014, 0],
        [0.013, 0.006],
        [0.009, 0.009],
        [0.0085, 0.017],
        [0, 0.018],
      ],
      gold,
      24,
    );
  const strings = neck(
    p,
    g,
    p.worn('#a8692f', true, 0.35),
    p.metal('#2b140a', 0, 0.4),
    chrome,
    [
      [0, -0.024],
      [0.03, -0.034],
      [0.17, -0.045],
      [0.215, -0.02],
      [0.19, 0.012],
      [0.16, 0.038],
      [0.03, 0.034],
      [0, 0.024],
    ],
    0.1,
  );
  shaded(g);
  return { group: g, strings };
}
