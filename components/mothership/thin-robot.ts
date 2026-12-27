/**
 * What makes a robot thin below and cabled above (docs/specs/drive-mothership.md, "The bare robots"):
 * metal legs, trousers taken in, oval pads on the knees, cables at the shoulders. Asked 2026-12-27 for
 * the yellow robot: "thinner, like lower bodies, like from the inspirations", "oval pads on the knees,
 * not too low below the knees", "1 or 2 cables from his shoulders". On the bones of cowboy.ts.
 */

import * as THREE from 'three';
import { Hose, melt, type Solid, skinOf, smooth, V } from '@/components/dali/solids';
import type { Dressed } from '@/components/mothership/cowboy';
import { HIP_JOINT, type HungLimb } from '@/components/mothership/lantern-suit';
import { DARK, type Mats } from '@/components/mothership/metals';
import { FORK } from '@/components/mothership/rebel-trousers';
import { cord, ease, Piece, sheet } from '@/components/mothership/tailor';
import { box, C, cut, mesh } from '@/components/pirates/paint';
import { hang, ring, type Site, turned } from '@/components/robots/kit';

type Bones = Pick<Dressed, 'hips' | 'chest' | 'legs' | 'arms'>;
/** Hip to knee and knee to ankle: long shins, so the knees sit high ("make the lower legs a bit longer
 * to give it a bit more of a robo feel"). */
export const THIN_LEG: [number, number] = [0.45, 0.57];
/** How much wider the top of a thigh is on its outer side. */
const HIP = 0.8;
export type PadKind = 'paint' | 'leather';
export type CableKind = 'arm' | 'hose' | 'neck';

/** A painted solid on a limb. */
function solid(
  s: Site,
  on: THREE.Object3D,
  f: Solid,
  lo: THREE.Vector3,
  hi: THREE.Vector3,
  colour: (y: number, x: number, z: number) => string,
) {
  mesh(
    skinOf(f, lo.toArray(), hi.toArray(), s.p.cell(0.0042, 2.5), (x, y, z) => C(colour(y, x, z))),
    s.p.skin(s.t.painted),
    on,
  );
}

/** An oval pad on the knee itself, its middle on the joint. */
export function kneePad(s: Site, leg: HungLimb, mats: Mats, kind: PadKind, at = 0.04) {
  const [w, h, deep] = [0.058, 0.084, 0.034];
  const o = new THREE.Group();
  o.position.set(0, 0.008, at);
  o.rotation.x = -0.04;
  leg.low.add(o);
  const oval = (k: number, z: number, n = 48) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const c = [Math.cos(a) * w * k, Math.sin(a) * h * k];
      return V(c[0], c[1], z - (c[0] / w) ** 2 * 0.016);
    });
  const p = new Piece();
  const ribs = kind === 'leather' ? 0.005 : 0;
  p.add(
    kind === 'leather' ? 'soft' : 'metal',
    sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const [x, y] = [Math.cos(a) * v * w, Math.sin(a) * v * h];
        const dome = deep * Math.sqrt(Math.max(0, 1 - v ** 2.6));
        return V(
          x,
          y,
          dome - (x / w) ** 2 * 0.016 + ribs * Math.abs(Math.sin((y / h) * 9.4)) * ease(v, 1, 0.75),
        );
      },
      [48, 26],
      kind === 'leather'
        ? { base: '#6a4126', worn: '#c08d5a', deep: '#2b180d' }
        : { base: s.t.plate, worn: '#cfa45a', deep: '#5d3f17' },
      true,
    ),
  );
  p.into(o, kind === 'leather' ? mats : { ...mats, metal: s.p.skin(s.t.painted) }, 'knee pad');
  const q = new Piece();
  q.add(
    'metal',
    cord(oval(1.02, 0.002), 0.0066, true, 8, 1),
    kind === 'leather' ? '#3a2416' : DARK,
  );
  q.into(o, mats, 'knee rim');
}

/** Thin legs of their own: a wheel at the hip, two slim shells over a dark core, an oval on the knee. */
export function thinLegs(s: Site, b: Bones) {
  const { p, t } = s;
  const dark = p.worn(t.dark);
  const trim = p.worn(t.trim);
  // A small box between the hips, hung from the rings of the waist.
  const pelvis = box([0, -0.036, 0], [0.056, 0.062, 0.062], 0.018);
  solid(
    s,
    b.hips,
    (x, y, z) => {
      const k = 1 - 0.28 * smooth(-0.02, -0.1, y);
      let d = pelvis(x / k, y, z) * 0.85;
      if (z > 0)
        for (const q of [-0.017, 0, 0.017])
          d = cut(d, Math.max(Math.abs(x - q) - 0.004, Math.abs(y + 0.03) - 0.024), 0.01);
      return d;
    },
    V(-0.08, -0.12, -0.08),
    V(0.08, 0.05, 0.08),
    (_y, x, z) => (z > 0.045 && z < 0.056 && Math.abs(x) < 0.024 ? '#1a120d' : t.second),
  );
  const waist = hang(b.hips, V(0, 0, 0), V(0, 1, 0));
  turned(
    s,
    waist,
    [
      [0.0, -0.01],
      [0.05, -0.01],
      [0.074, 0.03],
      [0.074, 0.05],
      [0, 0.05],
    ],
    dark,
  );
  b.legs.forEach((leg, i) => {
    const side = i ? -1 : 1;
    // The wheels it turns on.
    const hub = hang(leg.group, V(0, 0, 0), V(side, 0, 0));
    turned(
      s,
      hub,
      [
        [0, -0.08],
        [0.03, -0.08],
        [0.03, -0.045],
        [0.056, -0.045],
        [0.056, -0.03],
        [0.048, -0.028],
        [0.048, -0.02],
        [0.064, -0.018],
        [0.064, 0.012],
        [0.05, 0.014],
        [0.05, 0.024],
        [0.04, 0.036],
        [0, 0.038],
      ],
      dark,
    );
    ring(s, hub, 0.057, 0.0035, 0.013, trim);
    turned(
      s,
      hub,
      [
        [0.026, 0.03],
        [0.026, 0.043],
        [0.02, 0.048],
        [0, 0.048],
      ],
      p.worn(t.plate, t.painted),
      28,
    );
    const core = hang(leg.group, V(0, -THIN_LEG[0], 0), V(0, 1, 0));
    turned(
      s,
      core,
      [
        [0.03, 0],
        [0.027, 0.2],
        [0.034, 0.42],
      ],
      dark,
      24,
    );
    // Thigh: a long shell with flat sides, narrower to the knee. At the top it swells outward and runs
    // up over the wheel, so the hip has some weight ("a bit thicker on the upper and outer side").
    solid(
      s,
      leg.group,
      (x, y, z) => {
        const v = smooth(-0.08, -0.37, y);
        const k = 1 - 0.2 * v;
        const out = x * side;
        const swell = out > 0 ? HIP * THREE.MathUtils.clamp((y + 0.37) / 0.3, 0, 1) : 0;
        let d =
          box([0, -0.222, 0.004], [0.053, 0.138, 0.06], 0.02)(x / (k + swell), y, z / k) * 0.72;
        const cap = box([0.066, -0.05, 0.002], [0.027, 0.098, 0.06], 0.024)(out, y, z);
        d = melt(d, cap, 0.022);
        d = cut(d, Math.abs(y + 0.135) - 0.0018, 0.004);
        if (out > 0) d = cut(d, Math.max(Math.abs(z) - 0.004, Math.abs(y + 0.24) - 0.05), 0.006);
        return d;
      },
      V(side > 0 ? -0.075 : -0.125, -0.38, -0.085),
      V(side > 0 ? 0.125 : 0.075, 0.07, 0.09),
      () => t.plate,
    );
    // The knee: an axle, its caps outside.
    const knee = hang(leg.low, V(0, 0, 0), V(side, 0, 0));
    turned(
      s,
      knee,
      [
        [0, -0.052],
        [0.03, -0.052],
        [0.034, -0.046],
        [0.034, 0.046],
        [0.03, 0.052],
        [0, 0.052],
      ],
      dark,
      32,
    );
    for (const q of [-1, 1]) ring(s, knee, 0.021, 0.004, q * 0.052, trim);
    // Shin: a slim shell, fuller behind, open at the back of the ankle.
    solid(
      s,
      leg.low,
      (x, y, z) => {
        const v = smooth(-0.1, -0.51, y);
        const k = 1 - 0.3 * v;
        const calf = 0.016 * Math.exp(-((y + 0.2) ** 2) / 0.009);
        let d =
          box([0, -0.291, 0.002 - calf * 0.5], [0.048, 0.201, 0.052 + calf * 0.5], 0.019)(
            x / k,
            y,
            z / k,
          ) * 0.78;
        d = cut(d, Math.abs(y + 0.425) - 0.0018, 0.004);
        d = cut(
          d,
          Math.max(
            Math.abs(Math.abs(x) - 0.03 * k) - 0.0014,
            z < 0 ? 1 : -1,
            Math.abs(y + 0.25) - 0.15,
          ),
          0.003,
        );
        return d;
      },
      V(-0.07, -0.51, -0.085),
      V(0.07, -0.08, 0.08),
      (y) => (y < -0.425 ? t.second : t.plate),
    );
  });
}

/** The rings under the square chest, taken in. */
export function thinWaist(chest: THREE.Group) {
  chest.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const at = o.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < at.count; i++) {
      if (at.getY(i) > 0.198 || Math.abs(at.getX(i)) > 0.125) continue;
      at.setX(i, at.getX(i) * 0.74);
      at.setZ(i, at.getZ(i) * 0.78);
    }
    at.needsUpdate = true;
  });
}

/** The common trousers taken in to half their width, over the same bones. */
export function takeIn(b: Bones, k = 0.6) {
  b.hips.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const part = String(o.userData.part ?? '');
    if (!/trousers|belt/.test(part)) return;
    const at = o.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      const c = Math.sign(x) * HIP_JOINT[0];
      // The middle seam stays shut down to the fork of the trousers.
      const own = Math.max(ease(Math.abs(x), 0, 0.09), ease(y, FORK[0], FORK[1] - 0.004));
      const leg = /belt/.test(part) ? 0 : ease(y, -0.06, -0.22);
      const kk = k + 0.06 * ease(y, -0.4, -0.2);
      at.setX(i, x * 0.72 * (1 - leg * own) + (c + (x - c) * kk) * leg * own);
      at.setZ(i, z * (0.76 * (1 - leg) + kk * leg));
    }
    at.needsUpdate = true;
    o.geometry.computeVertexNormals();
  });
}

/** Where one cable runs, in the chest's space; `arm` points hang on the left upper arm. */
interface Run {
  r: number;
  red?: boolean;
  ribs?: boolean;
  line: { at: THREE.Vector3; arm?: boolean }[];
}

const on = (x: number, y: number, z: number) => ({ at: V(x, y, z) });
const arm = (x: number, y: number, z: number) => ({ at: V(x, y, z), arm: true });

/** The runs of each kind; over a coat (`h` 1) they lie on its shoulder. */
function runs(kind: CableKind, coat: boolean): Run[] {
  const h = coat ? 1 : 0;
  if (kind === 'arm') {
    // Two, out of the back of the collar, over the left shoulder and into the arm.
    const end = coat ? 0.108 : 0.062;
    const low = coat ? -0.12 : -0.135;
    return [
      {
        r: 0.0105,
        line: [
          on(0.075, 0.575, -0.075),
          on(0.13, 0.632 + h * 0.03, -0.065),
          on(0.215, 0.622 + h * 0.022, -0.02),
          arm(0.098 + h * 0.022, 0.035, 0.035),
          arm(end + 0.045, -0.05, 0.05),
          arm(end, low, 0.04),
        ],
      },
      {
        r: 0.0085,
        red: true,
        line: [
          on(0.06, 0.575, -0.095),
          on(0.125, 0.655 + h * 0.03, -0.1),
          on(0.225, 0.645 + h * 0.022, -0.075),
          arm(0.108 + h * 0.022, 0.03, -0.03),
          arm(end + 0.05, -0.05, -0.02),
          arm(end, low, -0.012),
        ],
      },
    ];
  }
  if (kind === 'hose') {
    // One thick ribbed hose from the pack behind, or from inside the collar, to the front.
    const from = coat
      ? [on(-0.055, 0.575, -0.06), on(-0.085, 0.63, -0.06), on(-0.115, 0.66, -0.01)]
      : [on(-0.1, 0.47, -0.18), on(-0.125, 0.575, -0.165), on(-0.135, 0.64, -0.06)];
    const over = on(-0.135, 0.632 + h * 0.012, 0.07);
    const down = [on(-0.115, 0.56, 0.17), on(-0.095, 0.475, 0.175), on(-0.085, 0.44, 0.13)];
    return [{ r: 0.0155, ribs: true, line: [...from, over, ...down] }];
  }
  // One down each side of the neck into the chest.
  return [1, -1].map((q) => ({
    r: 0.0095,
    red: q < 0,
    line: [
      on(q * 0.05, 0.7, -0.03),
      on(q * 0.095, 0.7, 0.02),
      on(q * 0.115, 0.645, 0.09),
      on(q * 0.105, 0.56, 0.17),
      on(q * 0.085, 0.5, 0.15),
    ],
  }));
}

const FRONT = V(0.3, 0.2, 1).normalize();

/** Cables at the shoulders. Gives back what lays them again once the arm has moved. */
export function shoulderCables(s: Site, b: Bones, kind: CableKind, coat = false): () => void {
  const { p, t } = s;
  const upper = b.arms[0].group;
  const g = new THREE.Group();
  g.name = 'cables';
  b.chest.add(g);
  const all = runs(kind, coat).map((run) => {
    const m = p.pad(run.red ? '#6b2a20' : '#241a15');
    const n = p.fine ? 48 : 22;
    const wave = (u: number) => (run.ribs ? 1 + 0.17 * Math.sin(u * Math.PI * 2 * 24) : 1);
    const hose = new Hose(run.ribs ? n * 4 : n, p.n(14), (u) => run.r * wave(u));
    const o = mesh(hose.geo, m, g);
    o.frustumCulled = false;
    const plugs = [0, 1].map(() => {
      const plug = new THREE.Group();
      const { r } = run;
      turned(
        s,
        plug,
        [
          [0, -0.012],
          [r * 1.75, -0.012],
          [r * 1.75, 0.012],
          [r * 1.3, 0.018],
          [r * 1.3, 0.03],
          [r, 0.032],
        ],
        p.worn(t.trim),
        20,
      );
      g.add(plug);
      return plug;
    });
    return { run, hose, plugs };
  });
  const lay = () => {
    upper.updateMatrix();
    for (const { run, hose, plugs } of all) {
      const line = run.line.map(({ at, arm }) =>
        arm ? at.clone().applyMatrix4(upper.matrix) : at.clone(),
      );
      hose.lay(line, FRONT);
      plugs.forEach((plug, e) => {
        const [a, c] = e ? [line[line.length - 1], line[line.length - 2]] : [line[0], line[1]];
        plug.position.copy(a);
        plug.quaternion.setFromUnitVectors(V(0, 0, 1), c.clone().sub(a).normalize());
      });
    }
  };
  lay();
  return lay;
}
