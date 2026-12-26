/**
 * What a pirate stands on (docs/specs/drive-pirates.md): legs in plate or in leather, heavy boots, a
 * chest, a belt with their mark, and hands. Feet at y 0, facing +z, 1.9 m tall.
 */

import * as THREE from 'three';
import { buildHand, type HandMats, turnHand } from '@/components/blade/hands';
import {
  body,
  egg,
  Hose,
  melt,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
  V,
} from '@/components/dali/solids';
import { bend } from '@/components/mothership/lantern-suit';
import { box, C, cut, mesh, type Paint } from './paint';

/** A leg from hip to ankle: cloth or plate, and a heavy boot on the floor. */
export function leg(
  g: THREE.Group,
  p: Paint,
  s: number,
  hip: THREE.Vector3,
  ankle: THREE.Vector3,
  turn: number,
  o: { cloth: THREE.Material; plate?: [string, string]; boot: string; glow: THREE.Material },
) {
  const front = V(Math.sin(turn), 0, Math.cos(turn));
  const knee = bend(hip, ankle.clone(), 0.46, 0.46, front);
  const h = new Hose(p.fine ? 80 : 40, p.fine ? 24 : 12, (u, a) => {
    const cloth = o.plate ? 0 : 1;
    return (
      0.104 -
      0.032 * smooth(0, 0.5, u) -
      0.006 * smooth(0.55, 0.9, u) +
      (0.0035 + 0.003 * cloth) *
        Math.exp(-(((u - 0.5) / 0.1) ** 2)) *
        Math.sin(u * 100 + Math.cos(a) * 1.8) +
      0.004 * cloth * smooth(0.62, 0.75, u) * Math.sin(u * 90 + Math.sin(a) * 2)
    );
  });
  h.lay(
    [
      hip,
      hip.clone().lerp(knee, 0.5),
      hip.clone().lerp(knee, 0.88),
      knee.clone().lerp(ankle, 0.12),
      knee.clone().lerp(ankle, 0.5),
      ankle,
    ],
    front,
  );
  mesh(h.geo, o.cloth, g);
  const place = (m: THREE.Mesh, at: THREE.Vector3, top: THREE.Vector3, low: THREE.Vector3) => {
    const y = top.clone().sub(low).normalize();
    const z = front.clone().addScaledVector(y, -front.dot(y)).normalize();
    m.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(y, z), y, z),
    );
    m.position.copy(at);
  };
  if (o.plate) {
    const [a, b] = o.plate.map(C);
    const mt = p.plates();
    // The shin: a keel down its front, open behind the knee.
    const shin: Solid = (x, y, z) => {
      const t = (y + 0.2) / 0.4;
      const w = 0.056 + 0.018 * Math.sin(Math.max(0, Math.min(1, t)) * 2.6),
        e = Math.abs(x) * 0.42;
      let d = Math.max(
        (Math.hypot(x / w, (z + e * (z > 0 ? 1 : 0) - 0.004) / (w * 1.12)) - 1) * w * 0.8,
        y - 0.17 - 0.55 * z,
        -0.19 - y,
      );
      d = cut(d, Math.abs(y + 0.12 - Math.abs(x) * 0.7) - 0.0024, 0.006);
      return cut(d, Math.abs(y - 0.07 - Math.abs(x) * 0.7) - 0.0024, 0.006);
    };
    place(
      mesh(
        skinOf(shin, [-0.1, -0.21, -0.1], [0.1, 0.24, 0.11], p.cell(0.0075), (_x, y) =>
          y > 0.07 || y < -0.12 ? b : a,
        ),
        mt,
        g,
      ),
      knee.clone().lerp(ankle, 0.5),
      knee,
      ankle,
    );
    const cap: Solid = (x, y, z) =>
      Math.max(Math.hypot(x / 0.9, y / 1.15, z + Math.abs(x) * 0.35) - 0.078, 0.012 - z);
    place(
      mesh(
        skinOf(cap, [-0.09, -0.1, 0], [0.09, 0.1, 0.09], p.cell(0.0075), () => a),
        mt,
        g,
      ),
      knee,
      knee,
      ankle,
    );
    const thigh: Solid = (x, y, z) => {
      const w = 0.098 + 0.03 * y;
      const d = Math.max(
        Math.hypot(x, z + Math.abs(x) * 0.12) - w,
        0.015 + 0.3 * Math.abs(y) - z,
        Math.abs(y) - 0.13,
      );
      return cut(d, Math.abs(y - 0.04) - 0.0024, 0.006);
    };
    place(
      mesh(
        skinOf(thigh, [-0.12, -0.15, 0], [0.12, 0.15, 0.13], p.cell(0.0075), (_x, y) =>
          y > 0.04 ? b : a,
        ),
        mt,
        g,
      ),
      hip.clone().lerp(knee, 0.52),
      hip,
      knee,
    );
  }
  // The boot.
  const tall = o.plate ? 0.17 : 0.33;
  const up = knee.clone().sub(ankle);
  const lean = up.multiplyScalar((tall - ankle.y) / up.y).applyAxisAngle(V(0, 1, 0), -turn);
  const [bc, sole] = [C(o.boot), C('#0d0a09')];
  const boot: Solid = (x, y, z) => {
    let d = melt(
      egg([0, 0.062, 0.115], [0.054, 0.05, 0.1])(x, y, z),
      rod([0, 0.075, -0.005], [lean.x, tall, lean.z], 0.058, 0.072)(x, y, z) +
        0.004 * Math.sin(y * 95 + z * 20) * smooth(0.09, 0.14, y) * (o.plate ? 0 : 1),
      0.06,
    );
    d = melt(d, egg([0, 0.05, -0.03], [0.05, 0.05, 0.052])(x, y, z), 0.03);
    d = Math.max(d, y - tall, 0.02 - y);
    if (y > tall - 0.08)
      d = Math.max(d, -(Math.hypot(x - lean.x, z - lean.z) - (o.plate ? 0.062 : 0.064)));
    const s1 = Math.max(Math.hypot(x / 0.064, (z - 0.072) / 0.152) - 1, 0) * 0.064;
    const so = Math.max(
      s1 > 0 ? s1 : -0.004,
      Math.abs(y - 0.016) - 0.016,
      z < 0.055 && z > 0.02 ? 0.011 - y : -1,
    );
    return Math.min(d, so);
  };
  const b = mesh(
    skinOf(boot, [-0.09, -0.004, -0.1], [0.09, tall + 0.02, 0.26], p.cell(0.0085), (_x, y) =>
      y < 0.031 || y > tall - 0.006 ? sole : bc,
    ),
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      metalness: o.plate ? 0.7 : 0.05,
      roughness: 0.42,
      clearcoat: 0.3,
      clearcoatRoughness: 0.4,
      envMap: p.env,
    }),
    g,
  );
  b.position.set(ankle.x, 0, ankle.z);
  b.rotation.y = turn;
  for (const y of o.plate ? [0.12] : [0.13, 0.27]) {
    const r = mesh(
      new THREE.TorusGeometry(y > 0.2 ? 0.071 : 0.064, 0.007, 8, 40),
      o.plate ? o.glow : p.metal('#17100d', 0.1, 0.4),
      b,
    );
    r.rotation.x = Math.PI / 2;
    r.scale.z = o.plate ? 0.6 : 1.8;
    const q = (y - 0.07) / (tall - 0.07);
    r.position.set(lean.x * q, y, lean.z * q - 0.004 * (1 - q));
    if (!o.plate) {
      const k = mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 4), p.metal('#b9aca0', 1, 0.25), b);
      k.position.set(s * 0.066 + lean.x * q, y, lean.z * q + 0.01);
      k.rotation.y = Math.PI / 2;
    }
  }
}
/** A hand hanging at ease: wrist at the top, palm toward +z, thumb on `side`. */
function restHand(p: Paint, mat: THREE.Material, side: 1 | -1) {
  const parts: [Solid, number][] = [
    [box([0, -0.03, 0], [0.041, 0.042, 0.017], 0.016), 0],
    [rod([0, 0.0, 0], [0, 0.07, 0], 0.027, 0.03), 0.02],
  ];
  [0.044, 0.05, 0.047, 0.037].forEach((l, i) => {
    const x = (0.03 - i * 0.0205) * side;
    const a: P3 = [x, -0.068, 0.001],
      b: P3 = [x * 1.04, -0.068 - l * 0.8, 0.014],
      c: P3 = [x * 1.02, -0.07 - l * 1.25, 0.037],
      e: P3 = [x, -0.068 - l * 1.25, 0.056];
    parts.push(
      [rod(a, b, 0.0115, 0.0105), 0.006],
      [rod(b, c, 0.0105, 0.0098), 0.003],
      [rod(c, e, 0.0098, 0.0085), 0.003],
    );
  });
  parts.push(
    [rod([0.034 * side, -0.012, 0.006], [0.054 * side, -0.048, 0.022], 0.0145, 0.0125), 0.012],
    [rod([0.054 * side, -0.048, 0.022], [0.048 * side, -0.078, 0.038], 0.0122, 0.0098), 0.004],
  );
  return new THREE.Mesh(
    skinOf(body(parts), [-0.085, -0.15, -0.04], [0.085, 0.08, 0.08], p.cell(0.005)),
    mat,
  );
}

const HIP = 0.99;
export interface Look {
  plate: string;
  under: string;
  glow: string;
  feet: [P3, P3];
  turn: [number, number];
  cloth: THREE.Material;
  boot: string;
  human?: boolean;
}
/** Legs, hips and a chest: armour, or a man in a black shirt. */
export function frame(p: Paint, l: Look) {
  const legs = new THREE.Group();
  const g = new THREE.Group();
  const m = {
    plate: p.metal(l.plate, 0.95, 0.34),
    dark: p.metal('#1c1816', 0.6, 0.5),
    glow: p.glow(l.glow, 2.2),
  };
  l.feet.forEach((f, i) => {
    const s = i ? 1 : -1;
    leg(legs, p, s, V(s * 0.1, HIP - 0.04, 0), V(...f), l.turn[i], {
      cloth: l.cloth,
      plate: l.human ? undefined : [l.plate, l.under],
      boot: l.boot,
      glow: m.glow,
    });
  });
  const chest: Solid = (() => {
    const w = body([
      [egg([0, 1.42, 0], [0.2, 0.2, 0.125]), 0],
      [egg([0, 1.2, 0], [0.145, 0.24, 0.1]), 0.1],
      [egg([0, 1.0, 0], [0.165, 0.12, 0.115]), 0.08],
      [rod([-0.17, 1.52, -0.01], [0.17, 1.52, -0.01], 0.07), 0.08],
      [rod([0, 1.5, -0.012], [0, 1.72, 0.004], 0.06, 0.05), 0.05],
      ...(l.human
        ? ([
            [egg([0.08, 1.42, 0.07], [0.09, 0.07, 0.06]), 0.03],
            [egg([-0.08, 1.42, 0.07], [0.09, 0.07, 0.06]), 0.03],
          ] as [Solid, number][])
        : []),
    ]);
    if (l.human)
      return (x, y, z) =>
        w(x, y, z) +
        0.0016 *
          Math.sin(y * 70 + Math.sin(x * 14) * 2 + x * 25) *
          smooth(1.36, 1.2, y) *
          (y > 0.95 ? 1 : 0);
    return (x, y, z) => {
      const ax = Math.abs(x);
      let d = w(x, y, z);
      if (y > 1.27 && y < 1.6 && z > 0)
        d -=
          0.012 *
          smooth(1.3 + ax * 0.3, 1.305 + ax * 0.3, y) *
          smooth(1.57, 1.56, y) *
          smooth(0.0, 0.03, z);
      if (z > 0 && y > 1.29) d = cut(d, ax - 0.011, 0.02);
      if (y < 1.3)
        for (const q of [1.245, 1.185, 1.125])
          d = cut(d, Math.abs(y - q - ax * 0.3) - 0.004, 0.009);
      return d;
    };
  })();
  const [plate, dark, skin] = [C(l.plate).multiplyScalar(0.7), C('#1b1715'), C('#7e523a')];
  mesh(
    skinOf(chest, [-0.3, 0.86, -0.18], [0.3, 1.76, 0.18], p.cell(0.008), (x, y, z) =>
      l.human
        ? C('#14110f').lerp(
            skin,
            y > 1.62
              ? 1
              : z > -0.03
                ? smooth(-0.004, 0.004, y - 1.5 - Math.min(1, Math.abs(x) / 0.09) ** 2 * 0.09)
                : 0,
          )
        : z > 0 && y > 1.3 + Math.abs(x) * 0.3 && y < 1.565 && Math.abs(x) > 0.012
          ? plate
          : dark,
    ),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: l.human ? 0 : 0.88,
      roughness: l.human ? 0.66 : 0.34,
      envMap: p.env,
    }),
    g,
  );
  if (l.human) {
    const line = Array.from({ length: 41 }, (_, i) => {
      const x = (i / 20 - 1) * 0.098;
      const y = 1.5 + Math.min(1.15, (x / 0.09) ** 2) * 0.09;
      let z = 0.2;
      while (chest(x, y, z) > 0.001 && z > -0.1) z -= 0.001;
      return V(x, y, z);
    });
    mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 120, 0.0055, 8),
      new THREE.MeshStandardMaterial({ color: '#0e0b0a', roughness: 0.8, envMap: p.env }),
      g,
    );
  }
  if (!l.human) {
    const slit = mesh(new THREE.CapsuleGeometry(0.0055, 0.2, 6, 12), m.glow, g);
    slit.position.set(0, 1.44, 0.117);
    slit.rotation.x = -0.05;
  }
  const belt = mesh(new THREE.TorusGeometry(0.168, 0.024, 12, 60), p.metal('#241a14', 0.2, 0.5), g);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1, 0.73, 1.5);
  belt.position.y = 1.0;
  // The pirates' mark: a ring of light not quite closed, like their crescent ship.
  const buckle = mesh(
    new THREE.CylinderGeometry(0.034, 0.037, 0.016, 36),
    p.metal(l.plate, 1, 0.25),
    g,
  );
  buckle.rotation.x = Math.PI / 2;
  buckle.position.set(0, 1.0, 0.146);
  const dot = mesh(new THREE.TorusGeometry(0.02, 0.0034, 8, 40, 4.4), m.glow, g);
  dot.position.set(0, 1.0, 0.156);
  dot.rotation.z = 2.51;
  if (!l.human)
    for (const s of [-1, 1]) {
      const r = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 12), m.plate, g);
      r.position.set(s * 0.047, 1.655, 0.03);
      r.rotation.z = -s * 0.12;
    }
  return { legs, top: g, m };
}
export function rest(
  g: THREE.Group,
  p: Paint,
  mat: THREE.Material,
  side: 1 | -1,
  wrist: THREE.Vector3,
  elbow: THREE.Vector3,
  palm: THREE.Vector3,
) {
  const h = restHand(p, mat, side);
  const y = elbow
    .clone()
    .sub(wrist)
    .normalize()
    .lerp(V(0, 1, 0), 0.5)
    .normalize();
  const z = palm.clone().addScaledVector(y, -palm.dot(y)).normalize();
  h.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(y, z), y, z),
  );
  h.position.copy(wrist).addScaledVector(y, -0.045);
  h.scale.setScalar(1.08);
  g.add(h);
}
export function hand(
  g: THREE.Group,
  m: HandMats,
  side: 1 | -1,
  at: THREE.Vector3,
  dir: THREE.Vector3,
  wrist: THREE.Vector3,
) {
  const h = buildHand({ plate: m.plate, dark: m.dark, glow: m.glow }, side, 1.12);
  turnHand(h.group, at, dir, wrist);
  g.add(h.group);
  const t = mesh(new THREE.CapsuleGeometry(0.036, 0.09, 6, 16), m.dark, g);
  t.position.copy(at).lerp(wrist, 1.2);
  t.quaternion.setFromUnitVectors(V(0, 1, 0), wrist.clone().sub(at).normalize());
}
