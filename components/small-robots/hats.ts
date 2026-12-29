/** What a small robot wears on its head (docs/specs/drive-small-robots.md): it fits any of them. */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, bead, hang, pipe, ring, type Site, turned } from '@/components/robots/kit';
import type { SmallBuild } from '@/lib/art/small-robots';
import type { Crown } from './heads';
import { pot, skin, TURN, UP, V } from './shapes';

/** The lamp of the mine: where it is, so that a light can be hung there. */
export type Worn = { lamp?: THREE.Object3D; flicker?: (t: number) => void };

export const SMALL_HAT: Record<Exclude<SmallBuild['hat'], 'none'>, (s: Site, c: Crown) => Worn> = {
  /** A grown miner's steel helmet, far too big: it came down over its brow long ago. */
  helmet(s, c) {
    const { p, t, g } = s;
    const o = hang(g, V(0, c.y - 0.012, -0.006));
    o.rotation.set(-0.1, 0, 0.07);
    const [wide, deep] = [c.wide + 0.034, c.deep + 0.04];
    const high = Math.max(c.high + 0.034, 0.118);
    const shell = (u: number, v: number) => {
      const a = u * TURN;
      const [sx, cz] = [Math.sin(a), Math.cos(a)];
      const k = Math.min(1, v / 0.76);
      const brim = Math.max(0, (v - 0.76) / 0.24);
      const r = Math.sin(k * (Math.PI / 2)) ** 0.82;
      // The brim is longest before the eyes and behind the neck. Three knocks in it.
      const out = brim * (0.026 + 0.026 * cz * cz);
      const dent =
        0.013 * Math.exp(-(((a - 2.2) / 0.3) ** 2) - ((v - 0.5) / 0.13) ** 2) +
        0.009 * Math.exp(-(((a - 5.3) / 0.22) ** 2) - ((v - 0.62) / 0.1) ** 2);
      return V(
        sx * (wide * r + out - dent),
        high * Math.cos(k * (Math.PI / 2)) - 0.008 * brim - 0.004 * Math.sin(a * 3 + 1) * brim,
        cz * (deep * r + out - dent),
      );
    };
    const steel = p.worn(t.second, true);
    skin(s, o, shell, [84, 36], steel);
    pipe(
      s,
      o,
      Array.from({ length: 48 }, (_, i) => shell(i / 48, 1)),
      0.0038,
      steel,
      true,
    );
    // Three ribs over the top, as on a cap that has to stop a rock.
    for (const x of [-0.36, 0, 0.36])
      pipe(
        s,
        o,
        Array.from({ length: 15 }, (_, i) => {
          const a = -1.28 + (i / 14) * 2.56;
          const flat = Math.cos(x);
          return V(
            Math.sin(x) * wide * Math.cos(a) * 0.98,
            high * Math.cos(a) * flat + 0.002,
            -Math.sin(a) * deep * 1.005 * (0.97 + 0.03 * flat),
          );
        }),
        0.0065,
        steel,
      );
    const lampAt = hang(o, V(0, high * 0.42, deep * 0.9), V(0, 0.08, 1));
    turned(
      s,
      lampAt,
      [
        [0, -0.02],
        [0.028, -0.018],
        [0.031, 0.012],
        [0.043, 0.03],
        [0.045, 0.036],
        [0.04, 0.037],
        [0.03, 0.022],
        [0.012, 0.014],
        [0, 0.014],
      ],
      p.worn(t.trim),
      44,
    );
    const light = t.light ?? '#ffd58a';
    bead(s, lampAt, 0.013, V(0, 0, 0.022), p.glow(light, 2.8));
    const glow = mesh(
      new THREE.SphereGeometry(0.075, p.n(24), p.n(16)),
      p.aura(light, 0.3),
      lampAt,
    );
    glow.position.z = 0.03;
    glow.renderOrder = 4;
    // Its cord goes back over the brim.
    pipe(
      s,
      o,
      [
        V(0.02, high * 0.42, deep * 0.9),
        V(wide * 0.62, high * 0.42, deep * 0.66),
        V(wide * 1.03, high * 0.2, 0),
        V(wide * 0.7, high * 0.04, -deep * 0.86),
      ],
      0.0042,
      p.pad('#241b15'),
    );
    const eye = new THREE.Object3D();
    eye.position.z = 0.05;
    eye.userData.moving = true;
    lampAt.add(eye);
    return { lamp: eye };
  },

  /** A tin plate with candle ends stuck on it; one still burns. */
  candles(s, c) {
    const { p, t, g } = s;
    const o = hang(g, V(0, c.y + c.high * 0.55, 0));
    o.rotation.z = -0.05;
    const [w, d] = [c.wide + 0.022, c.deep + 0.022];
    const brim = hang(o, V(0, 0, 0));
    brim.scale.set(1, 1, d / w);
    pot(
      s,
      brim,
      [
        [w * 0.55, 0.002],
        [w, 0],
        [w + 0.004, 0.005],
        [w, 0.012],
        [w * 0.98, 0.006],
        [w * 0.62, 0.008],
        [w * 0.56, 0.038],
        [w * 0.46, 0.046],
        [0, 0.048],
      ],
      p.worn(t.second, true),
      52,
    );
    const wax = p.pad('#d9c7a0');
    const flames: THREE.Object3D[] = [];
    [
      [0, 0.05],
      [-0.72, 0.028],
      [0.8, 0.036],
      [2.6, 0.022],
    ].forEach(([a, high], i) => {
      const at = V(Math.sin(a) * w * 0.79, 0.006, Math.cos(a) * d * 0.79);
      const q = hang(o, at, UP);
      turned(
        s,
        q,
        [
          [0.019, 0],
          [0.0155, 0.006],
          [0.0125, 0.014],
          [0.0118, high],
          [0.008, high + 0.002],
          [0, high - 0.002],
        ],
        wax,
        20,
      );
      for (let k = 0; k < 3; k++)
        bead(
          s,
          q,
          0.0036,
          V(Math.sin(k * 2.2 + i) * 0.012, Math.cos(k * 2.2 + i) * 0.012, high * (0.4 + 0.2 * k)),
          wax,
        );
      bar(s, q, 0.0012, high - 0.002, high + 0.008, p.metal('#120c08', 0, 0.9), 6);
      if (i) return;
      const f = hang(q, V(0, 0, high + 0.006));
      f.userData.moving = true;
      turned(
        s,
        f,
        [
          [0, 0],
          [0.006, 0.006],
          [0.0072, 0.013],
          [0.004, 0.026],
          [0, 0.038],
        ],
        p.glow('#ffc45a', 2.4),
        14,
      );
      const halo = mesh(
        new THREE.SphereGeometry(0.055, p.n(20), p.n(14)),
        p.aura('#ff9a2e', 0.65),
        f,
      );
      halo.position.z = 0.014;
      halo.renderOrder = 4;
      flames.push(f);
    });
    return {
      lamp: flames[0],
      flicker: (time) => {
        const f = flames[0];
        f.scale.set(1, 1, 1 + 0.13 * Math.sin(time * 11) + 0.08 * Math.sin(time * 17.3 + 1));
      },
    };
  },

  /** An old flying cap, its flaps down, a strap that nobody has done up. */
  cap(s, c) {
    const { p, t, g } = s;
    const o = hang(g, V(0, c.y - 0.004, 0));
    const leather = p.pad('#6b452a');
    const [w, d, h] = [c.wide + 0.01, c.deep + 0.014, c.high + 0.016];
    // Squarer than round, so that it goes over a box as well.
    const square = (q: number) => Math.sign(q) * Math.abs(q) ** 0.62;
    skin(
      s,
      o,
      (u, v) => {
        const a = u * TURN;
        const r = Math.sin(v * (Math.PI / 2)) ** 0.5;
        const pinch = 1 - 0.02 * Math.exp(-((Math.sin(a) / 0.14) ** 2));
        return V(
          square(Math.sin(a)) * w * r,
          h * Math.cos(v * (Math.PI / 2)) ** 0.5 * pinch,
          square(Math.cos(a)) * d * r,
        );
      },
      [72, 22],
      leather,
    );
    const rim = Array.from({ length: 40 }, (_, i) =>
      V(square(Math.sin((i / 40) * TURN)) * w, 0, square(Math.cos((i / 40) * TURN)) * d),
    );
    pipe(s, o, rim, 0.0075, p.pad('#c3a677'), true);
    for (const x of [-1, 1]) {
      skin(
        s,
        o,
        (u, v) => {
          const half = 0.05 * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.55) / 0.45) ** 2));
          return V(
            x * (w + 0.004 + 0.012 * Math.sin(v * 2.4)),
            -v * 0.092,
            (u - 0.5) * 2 * half - 0.005,
          );
        },
        [14, 16],
        leather,
      );
      ring(
        s,
        hang(o, V(x * (w + 0.013), -0.062, -0.005), V(x, 0, 0)),
        0.009,
        0.0022,
        0,
        p.worn(t.trim),
      );
      pipe(
        s,
        o,
        [
          V(x * (w + 0.01), -0.088, 0),
          V(x * (w + 0.014), -0.12, 0.006),
          V(x * (w + 0.006), -0.148, 0.014),
        ],
        0.0036,
        leather,
      );
    }
    return {};
  },
};
