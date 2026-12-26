/**
 * The robot pirates' heads (docs/specs/drive-pirates.md): Captain Hask's iron face with two slits of
 * fire, and Tamber's brass bell with a welder's window. No hair: "hair is not for robots".
 * The middle of a head is at 0, 0, 0 and it faces +z.
 */

import * as THREE from 'three';
import { body, egg, rod, type Solid, sheet, skinOf, smooth, V } from '@/components/dali/solids';
import { box, C, cut, mesh, type Paint } from './paint';

/** Hask: a heavy iron face, two slits of fire under one brow, a jaw guard, blades swept off the crown. */
export function haskHead(p: Paint) {
  const g = new THREE.Group();
  const whole = body([
    [egg([0, 0.032, -0.012], [0.08, 0.088, 0.1]), 0],
    [box([0, -0.052, 0.02], [0.058, 0.062, 0.062], 0.034), 0.04],
    [rod([-0.03, -0.104, 0.062], [0.03, -0.104, 0.062], 0.02), 0.02],
    [rod([-0.012, 0.018, 0.094], [-0.07, 0.037, 0.05], 0.0145, 0.012), 0.008],
    [rod([0.012, 0.018, 0.094], [0.07, 0.037, 0.05], 0.0145, 0.012), 0.008],
    [rod([0, 0.02, 0.092], [0, -0.03, 0.106], 0.009, 0.0125), 0.014],
    [rod([-0.034, -0.03, 0.076], [-0.074, -0.004, 0.025], 0.0135), 0.016],
    [rod([0.034, -0.03, 0.076], [0.074, -0.004, 0.025], 0.0135), 0.016],
  ]);
  const guard = (ax: number, y: number) => y + 0.047 - ax * 0.42; // under it is the jaw guard
  const eye = (x: number, y: number) => {
    const ax = Math.abs(x) - 0.038;
    const v = y - 0.002 - ax * 0.32;
    return Math.max(Math.abs(v) - 0.0062 + Math.abs(ax) * 0.06, Math.abs(ax) - 0.025);
  };
  const f: Solid = (x, y, z) => {
    const ax = Math.abs(x);
    let d = whole(x, y, z);
    const low = guard(ax, y);
    if (z > -0.01) d -= 0.0055 * smooth(0.002, -0.002, low) * smooth(-0.01, 0.01, z);
    if (z > 0.02) d = cut(d, eye(x, y), 0.014);
    if (z > 0) {
      for (const q of [0, 1, 2])
        d = cut(
          d,
          Math.max(
            Math.abs(y + 0.078 + (ax - 0.045) * 0.8 - (q - 1) * 0.0135) - 0.0022,
            Math.abs(ax - 0.04) - 0.0145,
          ),
          0.009,
        );
      if (low < -0.004) d = cut(d, ax - 0.0014, 0.003);
    }
    d = cut(d, Math.abs(z + 0.012) - 0.0016, 0.004);
    if (z < -0.012) d = cut(d, Math.abs(y + 0.02) - 0.0016, 0.004);
    return d;
  };
  const [plate, jaw, dark] = ['#7d746c', '#3b3532', '#15110f'].map(C);
  mesh(
    skinOf(f, [-0.1, -0.135, -0.125], [0.1, 0.13, 0.13], p.cell(0.0025, 1.5), (x, y, z) => {
      const ax = Math.abs(x);
      if (z > 0.02 && eye(x, y) < 0.001) return dark;
      const low = guard(ax, y);
      return z < -0.012 ? jaw : low < 0 ? jaw : plate;
    }),
    p.plates(),
    g,
  );
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: 12 }, (_, i) => {
      const x = s * (0.0155 + (i / 11) * 0.045);
      const y = 0.002 + (Math.abs(x) - 0.038) * 0.32;
      let z = 0.13;
      while (whole(x, y, z) > -0.0085) z -= 0.0005;
      return V(x, y, z);
    });
    mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0036, 10),
      p.glow('#ff3512', 3),
      g,
    );
    const e = mesh(
      new THREE.CylinderGeometry(0.026, 0.03, 0.02, 6),
      p.metal('#3b3532', 0.9, 0.35),
      g,
    );
    e.rotation.z = Math.PI / 2;
    e.position.set(s * 0.082, 0.004, -0.02);
    const r = mesh(new THREE.TorusGeometry(0.014, 0.0022, 8, 30, 4.2), p.glow('#ff3512', 2.4), g);
    r.rotation.set(0, Math.PI / 2, 0);
    r.position.set(s * 0.093, 0.004, -0.02);
  }
  // The blades: one down the middle, two on each side, longer toward the back.
  const iron = p.metal('#5b524c', 0.95, 0.28);
  for (const i of [-2, -1, 0, 1, 2]) {
    const sh = new THREE.Shape();
    const L = 1 - 0.13 * Math.abs(i);
    sh.moveTo(0.062, 0.0);
    sh.quadraticCurveTo(0.02, 0.05 * L, -0.06, 0.058 * L);
    sh.quadraticCurveTo(-0.12 * L, 0.058 * L, -0.185 * L, 0.03 * L);
    sh.quadraticCurveTo(-0.11, 0.02, -0.09, -0.035);
    sh.lineTo(0.05, -0.02);
    const b = new THREE.ExtrudeGeometry(sh, {
      depth: 0.003,
      bevelEnabled: true,
      bevelSize: 0.0022,
      bevelThickness: 0.0022,
      bevelSegments: 2,
      curveSegments: 20,
    });
    b.translate(0, 0, -0.0015);
    b.rotateY(-Math.PI / 2);
    const o = mesh(b, iron, g);
    o.rotation.z = -i * 0.34;
    o.position.set(Math.sin(i * 0.34) * 0.078, 0.032 + Math.cos(i * 0.34) * 0.078, 0.0);
  }
  return g;
}

/** Tamber: a shipwright's head, one smooth brass bell with a welder's window, and two filters at the jaw. */
export function tamberHead(p: Paint) {
  const g = new THREE.Group();
  const whole = body([
    [egg([0, 0.03, -0.012], [0.086, 0.098, 0.1]), 0],
    [box([0, -0.03, 0.03], [0.07, 0.085, 0.064], 0.04), 0.05],
    [rod([-0.02, -0.108, 0.05], [0.02, -0.108, 0.05], 0.022), 0.03],
  ]);
  const win = (x: number, y: number) => {
    const a = Math.abs(x) - 0.05,
      b = Math.abs(y - 0.012) - 0.0215;
    return (
      Math.hypot(Math.max(a + 0.014, 0), Math.max(b + 0.014, 0)) +
      Math.min(0, Math.max(a, b) + 0.014) -
      0.014
    );
  };
  const f: Solid = (x, y, z) => {
    let d = whole(x, y, z);
    if (z > 0) {
      const w = win(x, y);
      d -= 0.007 * smooth(0.012, 0.008, w);
      d = cut(d, w, 0.02);
    }
    d = cut(d, Math.abs(z + 0.005) - 0.0016, 0.004);
    if (z > 0 && y > 0.05) d = cut(d, Math.abs(Math.abs(x) - 0.022) - 0.0014, 0.003);
    return d;
  };
  const [brass, dark, soot] = ['#a9743f', '#3a2a1e', '#0d0a08'].map(C);
  mesh(
    skinOf(f, [-0.105, -0.14, -0.125], [0.105, 0.14, 0.125], p.cell(0.0026, 1.5), (x, y, z) => {
      if (z > 0 && win(x, y) < 0.0005) return soot;
      if (z > 0 && win(x, y) < 0.011) return dark;
      return z < -0.005 ? dark : brass.clone().lerp(dark, 0.55 * smooth(-0.06, -0.12, y));
    }),
    p.plates(),
    g,
  );
  // The glass, and one ember moving behind it.
  const glass = sheet(
    Array.from({ length: 12 }, (_, j) =>
      Array.from({ length: 30 }, (_, i) => {
        const x = (i / 29 - 0.5) * 0.104,
          y = 0.012 + (j / 11 - 0.5) * 0.046;
        let z = 0.13;
        while (whole(x, y, z) > -0.009) z -= 0.0006;
        return V(x, y, z);
      }),
    ),
  );
  mesh(
    glass,
    new THREE.MeshPhysicalMaterial({
      color: '#1a0c04',
      roughness: 0.06,
      clearcoat: 1,
      envMap: p.env,
      emissive: '#c4500c',
      emissiveIntensity: 0.55,
      side: THREE.DoubleSide,
    }),
    g,
  );
  const big = mesh(new THREE.TorusGeometry(0.0125, 0.0026, 10, 36), p.glow('#ff9a35', 2.6), g);
  big.position.set(0.017, 0.012, 0.094);
  big.rotation.y = 0.1;
  const dot = mesh(new THREE.SphereGeometry(0.0042, 16, 12), p.glow('#ffd9a0', 2.6), g);
  dot.position.copy(big.position);
  for (const s of [-1, 1]) {
    const can = new THREE.Group();
    can.position.set(s * 0.056, -0.078, 0.066);
    can.rotation.set(Math.PI / 2 - 0.25, 0, -s * 0.75);
    g.add(can);
    const a = mesh(
      new THREE.CylinderGeometry(0.025, 0.027, 0.036, 32),
      p.metal('#4a3727', 0.8, 0.4),
      can,
    );
    a.position.y = 0.008;
    for (let i = 0; i < 3; i++) {
      const r = mesh(
        new THREE.TorusGeometry(0.0265, 0.0022, 8, 36),
        p.metal('#b98a52', 1, 0.25),
        can,
      );
      r.rotation.x = Math.PI / 2;
      r.position.y = -0.004 + i * 0.011;
    }
    const face = mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.004, 28),
      p.metal('#0d0a08', 0.3, 0.7),
      can,
    );
    face.position.y = 0.027;
    const bolt = mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.016, 24),
      p.metal('#b98a52', 1, 0.25),
      g,
    );
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(s * 0.088, 0.02, -0.005);
  }
  return g;
}
