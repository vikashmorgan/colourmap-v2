/**
 * What the small robots carry (docs/specs/drive-small-robots.md): "Different backpacks" (2026-12-28).
 * On the back at z 0, away from it is -z; y as on the body: the hips 0, the shoulders 0.225.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, bead, hang, pipe, ring, type Site, slab, turned } from '@/components/robots/kit';
import type { SmallBuild } from '@/lib/art/small-robots';
import type { Trunk } from './bodies';
import { belly, card, coil, skin, TURN, tin, UP, V } from './shapes';

/** `sway`: told how the body moves, for what hangs on it. */
export type Carried = { sway?: (t: number, go: number) => void };
type Pack = (s: Site) => Carried;

const uneven = (i: number, k = 0) => {
  const v = Math.sin(i * 127.1 + k * 311.7 + 2.3) * 43758.5453;
  return v - Math.floor(v);
};

/** Two leather straps over the shoulders, down the front, on whatever skin the body has. */
export function straps(s: Site, b: Trunk) {
  // It came with a harness of its own.
  if (!b.strap) return;
  const { p, t, g } = s;
  const leather = p.pad('#6a3f22');
  g.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  for (const side of [-1, 1]) {
    const mid = V(side * b.strap, 0.15, 0);
    const line: THREE.Vector3[] = [];
    // From low on the front, over the top, to low on the back.
    for (let i = 0; i <= 26; i++) {
      const a = -0.55 + (i / 26) * (Math.PI + 1.1);
      const way = V(0, Math.sin(a), Math.cos(a));
      ray.set(mid.clone().addScaledVector(way, 0.5), way.clone().negate());
      const hit = ray.intersectObject(g, true)[0];
      if (hit) line.push(hit.point.addScaledVector(way, 0.004));
    }
    if (line.length < 4) continue;
    const c = new THREE.CatmullRomCurve3(line);
    const m = skin(s, g, (u, v) => c.getPoint(u).add(V((v - 0.5) * 0.022, 0, 0)), [60, 2], leather);
    m.raycast = () => {};
    bead(s, g, 0.0052, line[2].clone().add(V(0, 0, 0.002)), p.worn(t.trim));
  }
}

/** Ore with some light left in it: one stuff for all of a robot's. */
const VEINS = new WeakMap<Site['p'], THREE.MeshStandardMaterial>();
function vein({ p, t }: Site) {
  const m =
    VEINS.get(p) ??
    new THREE.MeshStandardMaterial({
      color: '#8a4a1e',
      emissive: t.light ?? '#ff7a2a',
      emissiveIntensity: 0.32,
      roughness: 0.3,
      metalness: 0.2,
      envMap: p.env,
      flatShading: true,
    });
  VEINS.set(p, m);
  return m;
}

/** A lump of ore with a vein of light in it. */
function lump(s: Site, g: THREE.Object3D, at: THREE.Vector3, r: number, i: number, lit: boolean) {
  const { p } = s;
  const geo = new THREE.IcosahedronGeometry(r, 1);
  const q = geo.attributes.position;
  for (let k = 0; k < q.count; k++) {
    // The same corner is there once for each side: it must go the same way every time.
    const h = Math.sin(q.getX(k) * 911 + q.getY(k) * 577 + q.getZ(k) * 353 + i) * 0.5 + 0.5;
    const f = 0.74 + 0.4 * h;
    q.setXYZ(k, q.getX(k) * f, q.getY(k) * f * 0.86, q.getZ(k) * f);
  }
  geo.computeVertexNormals();
  const m = mesh(geo, lit ? vein(s) : p.worn(i % 3 ? '#4a3a30' : '#7a4a2a'), g);
  m.position.copy(at);
  m.rotation.set(i, i * 2.1, i * 0.7);
}

export const SMALL_PACK: Record<Exclude<SmallBuild['pack'], 'none'>, Pack> = {
  /** A plumber's toolbox with a round lid; two wrenches never fitted in. */
  toolbox(s) {
    const { p, t, g } = s;
    const paint = p.worn(t.plate, true);
    const o = hang(g, V(0, 0.09, -0.088));
    tin(s, o, V(0, 0.045, 0), [0.232, 0.11, 0.164], 0.006, paint, 0.004);
    const lid = new THREE.Shape();
    lid.moveTo(-0.084, 0);
    lid.lineTo(0.084, 0);
    lid.lineTo(0.084, 0.022);
    lid.absellipse(0, 0.022, 0.084, 0.064, 0, Math.PI, false, 0);
    lid.lineTo(-0.084, 0);
    const top = hang(o, V(-0.117, 0.103, 0), V(1, 0, 0));
    slab(s, top, lid, 0.23, paint, 0.002).position.z = 0.002;
    for (const x of [-0.07, 0.07]) {
      slab(
        s,
        hang(o, V(x, 0.098, -0.084), V(0, 0, -1)),
        card(0.02, 0.036, 0.003),
        0.005,
        p.worn(t.trim),
        0.001,
      );
      bead(s, o, 0.004, V(x, 0.09, -0.092), p.worn(t.dark));
    }
    pipe(
      s,
      o,
      [V(-0.06, 0.182, 0), V(-0.045, 0.21, 0), V(0.045, 0.21, 0), V(0.06, 0.182, 0)],
      0.0068,
      p.pad('#6a3f22'),
    );
    // Two pipes stand up at its side.
    for (const [z, h] of [
      [-0.03, 0.15],
      [0.012, 0.1],
    ]) {
      const q = hang(o, V(0.129, 0.03, z), UP);
      turned(
        s,
        q,
        [
          [0.0125, 0],
          [0.0125, h * 0.4],
          [0.017, h * 0.42],
          [0.017, h * 0.55],
          [0.0105, h * 0.57],
          [0.0105, h],
          [0.007, h],
          [0.007, h * 0.9],
        ],
        p.worn(t.trim),
        22,
      );
      ring(s, q, 0.014, 0.0036, h * 0.16, p.worn(t.dark));
    }
    return {};
  },

  /** A miner's back basket, heaped with ore that still glows a little. */
  ore(s) {
    const { p, g } = s;
    const o = hang(g, V(0, 0.015, -0.1));
    const wide = (k: number): [number, number] => [0.082 + 0.05 * k, 0.062 + 0.034 * k];
    const at = (a: number, k: number, r = 0) =>
      V(Math.sin(a) * (wide(k)[0] + r), k * 0.23, Math.cos(a) * (wide(k)[1] + r));
    const cane = p.pad('#8a6a3e');
    const dark = p.pad('#5c4326');
    // Woven: every band goes before one stake and behind the next.
    const stakes = p.fine ? 18 : 14;
    for (let i = 0; i < stakes; i++) {
      const a = (i / stakes) * TURN;
      pipe(s, o, [at(a, 0), at(a, 0.5), at(a, 1.02)], 0.0042, dark);
    }
    const rows = p.fine ? 13 : 8;
    for (let j = 0; j < rows; j++) {
      const k = 0.04 + (j / rows) * 0.92;
      const line = Array.from({ length: stakes * 2 }, (_, i) =>
        at((i / (stakes * 2)) * TURN, k, i % 2 ? 0 : (((i / 2 + j) % 2) * 2 - 1) * 0.0065),
      );
      const c = new THREE.CatmullRomCurve3(line, true);
      const high = 0.115 / rows;
      skin(
        s,
        o,
        (u, v) => c.getPoint(u % 1).add(V(0, (v - 0.5) * high * 1.7, 0)),
        [stakes * 4, 1],
        cane,
      );
    }
    pipe(
      s,
      o,
      Array.from({ length: 40 }, (_, i) => at((i / 40) * TURN, 1.02)),
      0.0085,
      dark,
      true,
    );
    bar(s, hang(o, V(0, 0.002, 0), UP), 0.074, 0, 0.006, dark, 28);
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4;
      const r = Math.sqrt(uneven(i)) * 0.8;
      const up = 0.215 + 0.055 * (1 - r) + 0.012 * uneven(i, 2);
      lump(
        s,
        o,
        V(Math.sin(a) * r * 0.122, up, Math.cos(a) * r * 0.088),
        0.026 + 0.013 * uneven(i, 3),
        i,
        i % 6 === 2,
      );
    }
    return {};
  },

  /** A rolled blanket, and under it the pan and the cup it eats from. */
  bedroll(s) {
    const { p, t, g } = s;
    const o = hang(g, V(-0.15, 0.225, -0.058), V(1, 0, 0));
    const wool = p.pad('#8b6a45');
    const roll = (u: number, v: number) => {
      const a = u * TURN;
      const r =
        0.053 *
          (1 -
            0.1 * Math.exp(-(((v - 0.27) / 0.04) ** 2)) -
            0.1 * Math.exp(-(((v - 0.73) / 0.04) ** 2))) +
        0.0016 * Math.sin(a * 5 + v * 7);
      return V(Math.cos(a) * r, Math.sin(a) * r, v * 0.3);
    };
    skin(s, o, roll, [48, 34], wool);
    for (const z of [0.0, 0.3]) {
      // The end of the roll: a spiral of cloth.
      const line = Array.from({ length: 60 }, (_, i) =>
        V(Math.cos(i * 0.36) * (0.004 + i * 0.0008), Math.sin(i * 0.36) * (0.004 + i * 0.0008), z),
      );
      pipe(s, o, line, 0.0036, p.pad('#a5835a'));
      bar(s, o, 0.05, z - 0.0005, z + 0.0005, p.pad('#4d3822'), 28);
    }
    for (const z of [0.081, 0.219]) {
      ring(s, o, 0.0495, 0.0048, z, p.pad('#4d2f1d'));
      bead(s, o, 0.006, V(0.05, 0.006, z), p.worn(t.trim));
    }
    const swing = hang(g, V(-0.055, 0.17, -0.06));
    swing.userData.moving = true;
    const pan = hang(swing, V(0, -0.075, -0.004), V(0, 0, -1));
    turned(
      s,
      pan,
      [
        [0, 0.012],
        [0.05, 0.012],
        [0.058, 0],
        [0.061, -0.001],
        [0.053, 0.016],
        [0, 0.017],
      ],
      p.worn('#4a4039'),
      40,
    );
    pipe(s, swing, [V(0, -0.02, -0.008), V(0, 0.018, -0.004)], 0.0062, p.worn('#4a4039'));
    const cup = hang(g, V(0.062, 0.17, -0.052));
    cup.userData.moving = true;
    const tinCup = hang(cup, V(0, -0.066, 0), UP);
    turned(
      s,
      tinCup,
      [
        [0, 0.002],
        [0.024, 0],
        [0.028, 0.044],
        [0.0295, 0.046],
        [0.027, 0.043],
        [0.023, 0.004],
      ],
      p.worn(t.second, true),
      30,
    );
    pipe(
      s,
      cup,
      [V(0, -0.022, -0.026), V(0, -0.02, -0.045), V(0, -0.046, -0.045), V(0, -0.052, -0.024)],
      0.003,
      p.worn(t.second, true),
    );
    pipe(s, cup, [V(0, 0, 0), V(0, -0.02, -0.024)], 0.0022, p.pad('#4d2f1d'));
    return {
      sway: (time, go) => {
        swing.rotation.z = (0.04 + 0.2 * go) * Math.sin(time * 6.1);
        cup.rotation.z = (0.05 + 0.26 * go) * Math.sin(time * 7.3 + 1);
      },
    };
  },

  /** A tank with a hand wheel on its side, and the hose it once put out fires with. */
  tank(s) {
    const { p, t, g } = s;
    const o = hang(g, V(0, 0.035, -0.078), UP);
    turned(
      s,
      o,
      [
        ...belly(
          [
            [0, 0],
            [0.04, 0.005],
            [0.066, 0.03],
            [0.07, 0.06],
          ],
          10,
        ),
        [0.07, 0.19],
        ...belly(
          [
            [0.07, 0.2],
            [0.064, 0.232],
            [0.04, 0.255],
            [0.02, 0.26],
          ],
          10,
        ),
        [0.02, 0.285],
        [0, 0.286],
      ],
      p.worn(t.second, true),
      48,
    );
    for (const z of [0.07, 0.18]) ring(s, o, 0.0705, 0.0055, z, p.worn(t.dark));
    bar(s, o, 0.026, 0.268, 0.28, p.worn(t.trim), 6);
    // The wheel: five petals of cast iron.
    const w = hang(g, V(-0.085, 0.175, -0.082), V(-1, 0, 0));
    bar(s, w, 0.009, -0.02, 0.026, p.worn(t.dark), 16);
    const red = p.worn('#8a2a1e', true);
    pipe(
      s,
      hang(w, V(0, 0, 0.022)),
      Array.from({ length: 50 }, (_, i) => {
        const a = (i / 50) * TURN;
        const r = 0.04 + 0.006 * Math.cos(a * 5);
        return V(Math.cos(a) * r, Math.sin(a) * r, 0);
      }),
      0.0062,
      red,
      true,
    );
    for (let i = 0; i < 5; i++) {
      const a = ((i + 0.5) / 5) * TURN;
      pipe(s, w, [V(0, 0, 0.022), V(Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0.022)], 0.0048, red);
    }
    const hose = p.pad('#2b211b');
    pipe(
      s,
      g,
      [
        V(0.03, 0.315, -0.078),
        V(0.09, 0.325, -0.075),
        V(0.115, 0.27, -0.082),
        V(0.09, 0.19, -0.1),
        V(0.1, 0.09, -0.11),
        V(0.07, 0.03, -0.1),
        V(0.03, 0.045, -0.07),
      ],
      0.0105,
      hose,
    );
    return {};
  },

  /** A pole that bends over its head, and a lantern hanging before it. */
  lantern(s) {
    const { p, t, g } = s;
    tin(s, g, V(0, 0.15, -0.026), [0.108, 0.14, 0.046], 0.012, p.pad('#6a3f22'), 0.006);
    const wood = p.pad('#6b4a2c');
    const tip = V(0.09, 0.67, 0.165);
    pipe(
      s,
      g,
      [
        V(0.03, 0.05, -0.052),
        V(0.034, 0.3, -0.064),
        V(0.045, 0.52, -0.066),
        V(0.066, 0.655, -0.015),
        V(0.082, 0.69, 0.085),
        tip,
      ],
      0.0082,
      wood,
    );
    for (const y of [0.11, 0.2])
      ring(s, hang(g, V(0.032, y, -0.054), UP), 0.0115, 0.0044, 0, p.worn(t.dark));
    const swing = hang(g, tip);
    swing.userData.moving = true;
    ring(s, hang(swing, V(0, -0.008, 0), V(1, 0, 0)), 0.0085, 0.0024, 0, p.worn(t.trim));
    const o = hang(swing, V(0, -0.115, 0), UP);
    const iron = p.worn(t.dark);
    turned(
      s,
      o,
      [
        [0, 0],
        [0.03, 0],
        [0.034, 0.006],
        [0.03, 0.016],
        [0.024, 0.02],
      ],
      iron,
      28,
    );
    turned(
      s,
      o,
      [
        [0.024, 0.072],
        [0.036, 0.073],
        [0.032, 0.08],
        [0.015, 0.092],
        [0.01, 0.1],
        [0, 0.101],
      ],
      iron,
      28,
    );
    for (let i = 0; i < 4; i++) {
      const a = ((i + 0.5) / 4) * TURN;
      pipe(
        s,
        o,
        [
          V(Math.cos(a) * 0.028, Math.sin(a) * 0.028, 0.014),
          V(Math.cos(a) * 0.031, Math.sin(a) * 0.031, 0.044),
          V(Math.cos(a) * 0.029, Math.sin(a) * 0.029, 0.074),
        ],
        0.0022,
        iron,
      );
    }
    const light = t.light ?? '#ffb65a';
    turned(
      s,
      o,
      [
        [0.021, 0.02],
        [0.0255, 0.045],
        [0.021, 0.072],
      ],
      p.shine(),
      24,
    ).renderOrder = 3;
    const flame = mesh(new THREE.SphereGeometry(0.011, p.n(16), p.n(12)), p.glow(light, 2.6), o);
    flame.position.z = 0.044;
    flame.scale.z = 1.7;
    const halo = mesh(new THREE.SphereGeometry(0.1, p.n(24), p.n(16)), p.aura(light, 0.32), o);
    halo.position.z = 0.045;
    halo.renderOrder = 4;
    return {
      sway: (time, go) => {
        swing.rotation.x = (0.05 + 0.2 * go) * Math.sin(time * 4.3);
        swing.rotation.z = (0.04 + 0.12 * go) * Math.sin(time * 3.1 + 1);
      },
    };
  },

  /** A pickaxe as long as itself across its back, and a coil of rope. */
  pick(s) {
    const { p, t, g } = s;
    const rope = p.pad('#a5835a');
    const o = hang(g, V(0.012, 0.13, -0.022), V(0, 0, -1));
    for (let i = 0; i < 5; i++) {
      const q = ring(s, o, 0.066 + 0.005 * Math.sin(i * 2), 0.0075, i * 0.0085, rope);
      q.scale.y = 1.16;
    }
    for (const a of [0.6, 3.6]) {
      const b = hang(
        o,
        V(Math.cos(a) * 0.067, Math.sin(a) * 0.076, 0.017),
        V(-Math.sin(a), Math.cos(a), 0),
      );
      coil(s, hang(b, V(0, 0, -0.016)), 0.0245, 0.0052, 0.032, 3.4, rope);
    }
    const way = V(0.62, 0.78, 0).normalize();
    const h = hang(g, V(-0.17, -0.06, -0.072), way);
    turned(
      s,
      h,
      [
        [0, 0],
        [0.0115, 0.002],
        [0.0125, 0.02],
        [0.0088, 0.08],
        [0.0085, 0.34],
        [0.0115, 0.47],
        [0, 0.474],
      ],
      p.pad('#6b4a2c'),
      18,
    );
    const iron = p.worn('#6d6359');
    const head = hang(h, V(0, 0, 0.445));
    bar(s, head, 0.018, -0.02, 0.022, p.worn(t.dark), 18);
    for (const x of [-1, 1])
      skin(
        s,
        head,
        (u, v) => {
          const a = u * TURN;
          const d = v * 0.165;
          const r = 0.016 * (1 - 0.88 * v ** 1.2);
          return V(Math.cos(a) * r - 0, x * (0.006 + d), Math.sin(a) * r - 1.9 * d * d);
        },
        [12, 18],
        iron,
      );
    return {};
  },

  /** A mast with two signal arms, and a lamp that blinks for somebody. */
  signal(s) {
    const { p, t, g } = s;
    tin(s, g, V(0, 0.14, -0.034), [0.13, 0.16, 0.062], 0.012, p.worn(t.plate, true), 0.007);
    for (let i = 0; i < 4; i++)
      slab(
        s,
        hang(g, V(0, 0.102 + i * 0.019, -0.066), V(0, 0, -1)),
        card(0.08, 0.007, 0.003),
        0.002,
        p.worn(t.dark),
        0.0006,
      );
    const m = hang(g, V(0.03, 0.2, -0.04), UP);
    for (const [r, z0, z1] of [
      [0.0085, 0, 0.17],
      [0.0062, 0.16, 0.32],
      [0.004, 0.31, 0.43],
    ])
      bar(s, m, r, z0, z1, p.worn(t.trim), 14);
    const arms = [0.2, 0.3].map((z, i) => {
      const a = hang(g, V(0.03, 0.2 + z, -0.03));
      a.userData.moving = true;
      const flag = new THREE.Shape();
      flag.moveTo(0, -0.008);
      flag.lineTo(0.075, -0.015);
      flag.lineTo(0.064, 0);
      flag.lineTo(0.075, 0.015);
      flag.lineTo(0, 0.008);
      const f = hang(a, V(0, 0, 0));
      if (i) f.rotation.y = Math.PI;
      slab(s, f, flag, 0.0028, p.worn(i ? t.second : '#8a2a1e', true), 0.0008);
      bar(s, a, 0.0085, -0.006, 0.008, p.worn(t.dark), 16);
      return a;
    });
    const lit = hang(g, V(0.03, 0.638, -0.04));
    lit.userData.moving = true;
    bead(s, lit, 0.013, V(0, 0, 0), p.glow(t.light ?? '#ff5a1c', 2.2));
    const halo = mesh(
      new THREE.SphereGeometry(0.05, p.n(20), p.n(14)),
      p.aura(t.light ?? '#ff5a1c', 0.6),
      lit,
    );
    halo.renderOrder = 4;
    return {
      sway: (time) => {
        // Letters nobody reads: an arm goes up, waits, and falls.
        arms.forEach((a, i) => {
          const n = Math.floor(time * 0.8 + i * 0.5);
          const k = Math.min(1, (time * 0.8 + i * 0.5 - n) * 5);
          const to = (q: number) => (Math.floor(uneven(q, i) * 5) - 2) * 0.42;
          a.rotation.z = to(n - 1) + (to(n) - to(n - 1)) * k * k * (3 - 2 * k);
        });
        lit.scale.setScalar(Math.sin(time * 4.2) > 0.2 ? 1 : 0.45);
      },
    };
  },
};
