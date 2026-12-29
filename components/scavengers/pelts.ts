/**
 * Beasts the Scavengers wear on their heads (docs/specs/drive-scavengers.md). Asked 2026-12-29 by
 * Vikash: "wolf hats that feel like wolf skin on top … another one that's like a jaguar … a bit of that
 * Viking vibe and that Inca vibe." The beast's face lies on the crown, its teeth over the brow, and any
 * head of the robot pack looks out from under it. The rest of the skin lies on the shoulders.
 */

import * as THREE from 'three';
import { type Coat, furMaterial, furOn } from '@/components/dali/fur';
import {
  body,
  carve,
  egg,
  type P3,
  rod,
  type Solid,
  sheet,
  skinOf,
  smooth,
  uneven,
  V,
} from '@/components/dali/solids';
import { mix, noise } from '@/components/mothership/tailor';
import { box, mesh } from '@/components/pirates/paint';

export type PeltName = 'greyWolf' | 'blackWolf' | 'whiteWolf' | 'jaguar';

interface Beast {
  cat: boolean;
  /** Its back, its flanks, its muzzle and throat, and the ends of its longest hairs. */
  back: string;
  flank: string;
  pale: string;
  tip: string;
  root: string;
}

export const BEASTS: Record<PeltName, Beast> = {
  greyWolf: {
    cat: false,
    back: '#1f1b19',
    flank: '#57504a',
    pale: '#a39683',
    tip: '#a89c8a',
    root: '#171311',
  },
  blackWolf: {
    cat: false,
    back: '#0d0c0c',
    flank: '#171515',
    pale: '#2c2826',
    tip: '#34302e',
    root: '#080707',
  },
  whiteWolf: {
    cat: false,
    back: '#7d6d58',
    flank: '#a8987e',
    pale: '#cfc0a2',
    tip: '#d2c4a8',
    root: '#5a4a38',
  },
  jaguar: {
    cat: true,
    back: '#9c6426',
    flank: '#b5803a',
    pale: '#e2c898',
    tip: '#e0ab58',
    root: '#6e3e14',
  },
};

const both = (make: (q: number) => [Solid, number][]) => [-1, 1].flatMap(make);

/* ── The beast's head ─────────────────────────────────────── */

/** A hood round the wearer's skull, open at the face. */
const hollow = (d: number, x: number, y: number, z: number) => {
  const inner = egg([0, 0.02, -0.02], [0.112, 0.128, 0.125])(x, y, z);
  // What the wearer looks out of, wide enough for his ears.
  const face = box([0, -0.07, 0.14], [0.1, 0.152, 0.13], 0.05)(x, y, z);
  return carve(carve(d, -inner, 0.01), -face, 0.012);
};

const CAP: [Solid, number][] = [
  [egg([0, 0.03, -0.028], [0.134, 0.142, 0.142]), 0],
  [rod([-0.07, -0.1, -0.06], [0.07, -0.1, -0.06], 0.075), 0.06],
];

const WOLF: Solid = body([
  ...CAP,
  [egg([0, 0.158, 0.046], [0.074, 0.05, 0.078]), 0.04],
  // The muzzle, its lips, and the heavy brow that hides the eyes from above.
  [rod([0, 0.15, 0.1], [0, 0.144, 0.2], 0.036, 0.026), 0.024],
  ...both((q) => [
    [rod([q * 0.029, 0.13, 0.11], [q * 0.017, 0.128, 0.196], 0.023, 0.0175), 0.01],
    [rod([q * 0.014, 0.176, 0.126], [q * 0.06, 0.19, 0.082], 0.0125, 0.0155), 0.01],
    [egg([q * 0.074, 0.134, 0.052], [0.036, 0.04, 0.05]), 0.026],
  ]),
]);

const JAGUAR: Solid = body([
  ...CAP,
  [egg([0, 0.16, 0.05], [0.088, 0.06, 0.082]), 0.035],
  // Short and broad: the two pads of the lip, and a wide nose over them.
  [rod([0, 0.162, 0.1], [0, 0.157, 0.166], 0.041, 0.0275), 0.026],
  ...both((q) => [
    [egg([q * 0.025, 0.135, 0.152], [0.031, 0.025, 0.036]), 0.008],
    [rod([q * 0.014, 0.18, 0.128], [q * 0.066, 0.19, 0.084], 0.013, 0.018), 0.022],
    [egg([q * 0.074, 0.14, 0.072], [0.036, 0.036, 0.045]), 0.022],
  ]),
]);

const eyeOf = (cat: boolean) => (cat ? V(0.043, 0.174, 0.12) : V(0.041, 0.168, 0.118));

function face(cat: boolean): Solid {
  const whole = cat ? JAGUAR : WOLF;
  const e = eyeOf(cat);
  return (x, y, z) => {
    const a = Math.abs(x);
    let d = hollow(whole(x, y, z), x, y, z);
    // Nobody looks out of them any more: two dark slits, low on the inside, under the brow.
    d = carve(d, -egg([e.x, e.y, e.z], [0.0195, 0.0112, 0.036])(a, y - 0.32 * (a - e.x), z), 0.003);
    // The line under the nose, and the roof of the mouth.
    if (z > 0.12) d = carve(d, -(Math.max(a - 0.0012, y - 0.14, 0.13 - y - 0.03) + 0.0002), 0.004);
    const roof = cat
      ? egg([0, 0.104, 0.12], [0.034, 0.02, 0.058])
      : egg([0, 0.104, 0.14], [0.026, 0.021, 0.075]);
    return carve(d, -roof(x, y, z), 0.005);
  };
}

/** An ear: a bent leaf, hollow in front. */
function ear(cat: boolean, q: number): Solid {
  const [w, h] = cat ? [0.03, 0.036] : [0.036, 0.084];
  const o: P3 = cat ? [q * 0.076, 0.198, 0.004] : [q * 0.056, 0.19, 0.004];
  return (x, y, z) => {
    const u = (y - o[1]) / h;
    const lean = q * (cat ? 0.012 : 0.02) * u;
    const a = x - o[0] - lean;
    const wide = w * (cat ? Math.sqrt(Math.max(0.0004, 1 - u * u)) : Math.max(0.02, 1 - u) ** 0.8);
    const bend = z - o[2] + (a * a) / 0.05 + 0.008 * u;
    const leaf = Math.max(Math.abs(a) - wide, Math.abs(bend) - 0.0042, y - o[1] - h);
    return Math.max(leaf, o[1] - 0.03 - y) * 0.7;
  };
}

/* ── Its colours ──────────────────────────────────────────── */

/** 0 outside a jaguar's spots, 1 in them: broken rings, a dot in some; plain dots on face and paws. */
export function rosette(p: THREE.Vector3, size: number, dots: number): number {
  const at = [p.x / size, p.y / size, p.z / size];
  const cell = at.map(Math.floor);
  let [best, id] = [9, 0];
  let way = 0;
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (let k = -1; k <= 1; k++) {
        const c = [cell[0] + i, cell[1] + j, cell[2] + k];
        const n = c[0] * 7.3 + c[1] * 157.1 + c[2] * 31.7;
        const d = c.map((v, m) => v + 0.5 + (uneven(n, m) - 0.5) * 0.55 - at[m]);
        const r = Math.hypot(...d);
        if (r < best) {
          best = r;
          id = uneven(n, 9);
          way = Math.atan2(d[1], d[0] + d[2]);
        }
      }
  const dot = smooth(0.34, 0.26, best);
  const broken = 0.6 + 0.4 * Math.sin(way * 3 + id * 20);
  const ringed =
    smooth(0.24, 0.31, best) * smooth(0.52, 0.45, best) * smooth(0.25, 0.42, broken) +
    (id > 0.45 ? smooth(0.1, 0.06, best) : 0);
  return mix(Math.min(1, ringed), dot, dots);
}

type Paint = (p: THREE.Vector3) => THREE.Color;

/** The skin's colour on the head. */
function headPaint(b: Beast): Paint {
  const [back, flank, pale] = [b.back, b.flank, b.pale].map((c) => new THREE.Color(c));
  const black = new THREE.Color('#120b07');
  const c = new THREE.Color();
  const e = eyeOf(b.cat);
  return (p) => {
    const a = Math.abs(p.x);
    const patch = 0.5 + 0.5 * noise(p.x * 14, p.y * 14, p.z * 14);
    c.copy(flank).lerp(back, smooth(0.075, 0.015, a + 0.03 * patch) * smooth(0.1, 0.17, p.y));
    // Lips, cheeks and the marks over the eyes are pale.
    const lips = smooth(0.142, 0.126, p.y) * smooth(0.06, 0.12, p.z);
    const brow =
      smooth(0.017, 0.008, Math.hypot(a - e.x + 0.002, (p.y - e.y - 0.03) * 1.6)) *
      smooth(0.06, 0.09, p.z);
    c.lerp(pale, Math.max(lips, brow * 0.6, smooth(0.09, 0.02, p.y) * 0.45 * patch));
    const near = Math.hypot(a - e.x, (p.y - e.y) * 1.25, p.z - e.z);
    c.lerp(black, smooth(0.036, 0.02, near));
    if (!b.cat) return c;
    // Small dots on the brow and lips grow into rings behind the ears.
    const small = smooth(0.0, 0.05, p.z);
    c.lerp(black, rosette(p, mix(0.05, 0.0195, small), small) * (1 - lips * 0.4) * 0.95);
    return c;
  };
}

/** The skin's colour over the shoulders. */
function bodyPaint(b: Beast): Paint {
  const [back, flank, pale] = [b.back, b.flank, b.pale].map((c) => new THREE.Color(c));
  const black = new THREE.Color('#120b07');
  const c = new THREE.Color();
  return (p) => {
    const patch = 0.5 + 0.5 * noise(p.x * 9, p.y * 9, p.z * 9);
    const spine = smooth(0.14, 0.02, Math.abs(p.x) + 0.05 * patch) * smooth(0.05, -0.05, p.z);
    c.copy(flank).lerp(back, Math.max(spine, 0.35 * patch));
    c.lerp(pale, 0.7 * smooth(0.05, 0.2, p.z) * patch);
    if (b.cat) c.lerp(black, rosette(p, 0.064, smooth(0.12, 0.2, p.z)) * 0.95);
    return c;
  };
}

/** Hair in the colours of the skin under it, dark at the root. */
function hairTint(b: Beast, skin: Paint): Coat['tint'] {
  const [root, tip] = [b.root, b.tip].map((c) => new THREE.Color(c));
  const out = new THREE.Color();
  const dark = new THREE.Color();
  return (p, u, r) => {
    dark.copy(skin(p));
    if (b.cat) return out.copy(dark).multiplyScalar(0.75 + 0.3 * u + 0.12 * (r - 0.5));
    return out
      .copy(root)
      .lerp(dark, smooth(0, 0.45, u))
      .lerp(tip, smooth(0.6, 1, u) * (0.12 + 0.4 * r) * 0.8);
  };
}

/* ── Making it ────────────────────────────────────────────── */

/** What a skin is made with: its stuffs, and a way to grow hair on a piece of it. */
function tanner(b: Beast, env: THREE.Texture | null, fine: boolean) {
  const wool = furMaterial(env);
  const hide = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  hide.onBeforeCompile = (sh) => {
    // Bare leather on the inside.
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.13, 0.065, 0.032);',
    );
  };
  hide.customProgramCacheKey = () => 'scavenger-hide';
  const nose = new THREE.MeshStandardMaterial({ color: '#17100d', roughness: 0.34, envMap: env });
  const ivory = new THREE.MeshStandardMaterial({ color: '#d8c39a', roughness: 0.36, envMap: env });

  /** The skin itself in its colours, and what grows on it. */
  const grow = (
    to: THREE.Object3D,
    skin: THREE.BufferGeometry,
    paint: Paint,
    coat: Omit<Coat, 'tint'>,
    under = 0.006,
  ) => {
    const at = skin.attributes.position;
    const nor = skin.attributes.normal;
    const col = new Float32Array(at.count * 3);
    const p = V(0, 0, 0);
    for (let i = 0; i < at.count; i++) {
      const c = paint(p.fromBufferAttribute(at, i));
      col.set([c.r * 0.7, c.g * 0.7, c.b * 0.7], i * 3);
    }
    skin.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // On a phone, fewer and wider still: he has a whole body to draw as well.
    const thin = fine ? {} : { count: coat.count * 0.6, wide: coat.wide * 1.3 };
    const hair = mesh(furOn(skin, { ...coat, ...thin, tint: hairTint(b, paint) }, fine), wool, to);
    hair.name = 'fur';
    // The hide lies a little under the roots.
    for (let i = 0; i < at.count; i++)
      at.setXYZ(
        i,
        at.getX(i) - nor.getX(i) * under,
        at.getY(i) - nor.getY(i) * under,
        at.getZ(i) - nor.getZ(i) * under,
      );
    mesh(skin, hide, to).name = 'hide';
  };

  return { grow, nose, ivory };
}

/** For the head's group: metres, the wearer's skull in the middle. */
export function hoodOf(name: PeltName, env: THREE.Texture | null, fine = true): THREE.Group {
  const b = BEASTS[name];
  const { cat } = b;
  const { grow, nose, ivory } = tanner(b, env, fine);
  const top = new THREE.Group();
  const f = face(cat);
  const paint = headPaint(b);
  const lay = (p: THREE.Vector3) => {
    // Back from the nose; on the sides, down.
    const down = smooth(0.13, 0.04, p.y);
    return V(
      THREE.MathUtils.clamp(p.x / 0.05, -1, 1) * (0.25 + 0.3 * smooth(0.12, 0.05, p.z)) +
        0.35 * noise(p.y * 20, p.z * 20, 1),
      -0.1 - 1.2 * down + 0.3 * noise(p.x * 20, p.z * 20, 4),
      -1 + 0.75 * down,
    );
  };
  grow(top, skinOf(f, [-0.17, -0.2, -0.2], [0.17, 0.25, 0.26], fine ? 0.0042 : 0.016), paint, {
    count: cat ? 38000 : 32000,
    wide: cat ? 0.0014 : 0.0019,
    lift: cat ? 0.16 : 0.36,
    seed: 11,
    long: (p, r) => {
      // Nothing grows inside the hood, on the lips' edge or in the eyes.
      if (egg([0, 0.02, -0.02], [0.118, 0.134, 0.131])(p.x, p.y, p.z) < 0) return 0;
      const e = eyeOf(cat);
      const eye = Math.hypot(Math.abs(p.x) - e.x, p.y - e.y, p.z - e.z);
      if (eye < 0.024) return 0;
      const short = smooth(0.03, 0.13, p.z) * smooth(0.09, 0.12, p.y);
      const long = cat
        ? mix(0.013, 0.007, short) + 0.012 * smooth(0.02, -0.12, p.y)
        : mix(0.042 + 0.034 * smooth(0.13, 0, p.y), 0.008, short);
      // In locks, some hanging out further than others.
      const lock = 1 + (cat ? 0.1 : 0.45) * noise(p.x * 38, p.y * 22, p.z * 38);
      return long * lock * (0.6 + 0.75 * r);
    },
    lay,
  });
  for (const q of [-1, 1]) {
    const inner = new THREE.Color(cat ? '#d8b88a' : b.pale).multiplyScalar(0.55);
    const skin = skinOf(
      ear(cat, q),
      [q * 0.07 - 0.055, 0.155, -0.045],
      [q * 0.07 + 0.055, 0.285, 0.05],
      fine ? 0.0026 : 0.009,
    );
    const z0 = cat ? 0.012 : 0.004;
    const front = (p: THREE.Vector3) => p.z - z0 + (p.x - q * 0.06) ** 2 / 0.05 > 0;
    const rim = new THREE.Color(cat ? '#160d08' : b.back);
    grow(
      top,
      skin,
      (p) => (front(p) ? inner : rim),
      {
        count: cat ? 3500 : 3000,
        wide: 0.0011,
        lift: 0.2,
        seed: 31 + q,
        long: (p, r) => (front(p) ? 0.012 : 0.008) * (0.6 + 0.7 * r),
        lay: (p) => V(q * 0.3 * (front(p) ? -1 : 1), 1, 0),
      },
      0.001,
    );
  }
  const tip = cat
    ? body([
        [rod([-0.014, 0.164, 0.19], [0.014, 0.164, 0.19], 0.009), 0],
        [rod([0, 0.157, 0.192], [0, 0.146, 0.19], 0.008, 0.003), 0.01],
      ])
    : body([
        [rod([-0.008, 0.155, 0.222], [0.008, 0.155, 0.222], 0.0125), 0],
        [rod([0, 0.149, 0.223], [0, 0.138, 0.219], 0.0075, 0.003), 0.01],
      ]);
  mesh(
    skinOf(
      tip,
      [-0.03, 0.12, cat ? 0.17 : 0.198],
      [0.03, 0.18, cat ? 0.212 : 0.246],
      fine ? 0.0016 : 0.0042,
    ),
    nose,
    top,
  );
  // The upper teeth, over the wearer's brow.
  const tooth = (x: number, y: number, z: number, r: number, long: number, lean = 0) => {
    const line = [
      V(x, y, z),
      V(x, y - long * 0.55, z + 0.002),
      V(x * 0.94, y - long, z - long * 0.2),
    ];
    const curve = new THREE.CatmullRomCurve3(line);
    const [n, m] = fine ? [10, 10] : [4, 5];
    const geo = new THREE.TubeGeometry(curve, n, r, m);
    const at = geo.attributes.position;
    for (let i = 0; i <= n; i++) {
      const c = curve.getPointAt(i / n);
      const k = Math.sqrt(Math.max(0, 1 - (i / n) ** 1.6));
      for (let j = 0; j <= m; j++) {
        const o = i * (m + 1) + j;
        at.setXYZ(
          o,
          c.x + (at.getX(o) - c.x) * k + lean * (i / n),
          c.y + (at.getY(o) - c.y) * k,
          c.z + (at.getZ(o) - c.z) * k,
        );
      }
    }
    geo.computeVertexNormals();
    mesh(geo, ivory, top);
  };
  for (const q of [-1, 1]) {
    if (cat) {
      tooth(q * 0.0275, 0.124, 0.165, 0.0074, 0.05);
      for (const [x, z] of [
        [0.0055, 0.177],
        [0.0155, 0.174],
      ])
        tooth(q * x, 0.12, z, 0.0038, 0.015);
      for (let i = 0; i < 3; i++) tooth(q * 0.04, 0.122, 0.136 - i * 0.018, 0.006, 0.019);
    } else {
      tooth(q * 0.0235, 0.12, 0.193, 0.0064, 0.044);
      for (const [x, z] of [
        [0.0045, 0.209],
        [0.0132, 0.206],
      ])
        tooth(q * x, 0.119, z, 0.0036, 0.0145);
      for (let i = 0; i < 5; i++)
        tooth(q * (0.027 + i * 0.003), 0.117, 0.172 - i * 0.016, 0.0054, 0.0155 + i * 0.001);
    }
  }

  return top;
}

/** For the chest: from under the hood over the shoulders, longest behind, open in front. */
export function mantleOf(name: PeltName, env: THREE.Texture | null, fine = true): THREE.Group {
  const b = BEASTS[name];
  const { cat } = b;
  const { grow, nose } = tanner(b, env, fine);
  const low = new THREE.Group();
  const [rows, cols] = fine ? [26, 72] : [13, 34];
  const lines = Array.from({ length: cols + 1 }, (_, j) => {
    // From his left breast, round the back, to his right.
    const a = ((j / cols) * 2 - 1) * 2.72;
    const behind = 0.5 + 0.5 * Math.cos(a);
    const ragged = 0.03 * noise(j * 0.35, 3, 1) + 0.02 * noise(j * 1.1, 8, 1);
    const drop = mix(0.2, 0.62, behind ** 1.6) + ragged;
    return Array.from({ length: rows + 1 }, (_, i) => {
      const u = i / rows;
      const out = Math.sin(Math.min(1, u * (1.6 + behind)) * Math.PI * 0.5);
      const wide = mix(0.115, 0.36, out);
      const deep = mix(0.12, 0.23, out);
      const fall = drop * u ** 1.25;
      const wave = 0.012 * Math.sin(a * 9 + 2 * noise(a * 2, 1, 1)) * u;
      return V(
        Math.sin(a) * (wide + wave),
        0.665 - fall - 0.05 * out,
        -Math.cos(a) * (deep + wave) + 0.01,
      );
    });
  });
  const cloth = sheet(lines);
  // It must face out: hair grows that way.
  const n = V(0, 0, 0).fromBufferAttribute(
    cloth.attributes.normal as THREE.BufferAttribute,
    Math.floor(cols / 2) * (rows + 1) + rows - 2,
  );
  if (n.z > 0) {
    const ix = cloth.index as THREE.BufferAttribute;
    for (let i = 0; i < ix.count; i += 3) {
      const t = ix.getX(i);
      ix.setX(i, ix.getX(i + 1));
      ix.setX(i + 1, t);
    }
    cloth.computeVertexNormals();
  }
  const over = bodyPaint(b);
  const falls: Coat['lay'] = (p, m) =>
    V(
      m.x * 0.3 + 0.55 * noise(p.x * 15, p.y * 9, p.z * 15),
      -1,
      m.z * 0.3 + 0.55 * noise(p.z * 15, p.y * 9 + 5, p.x * 15),
    );
  grow(low, cloth, over, {
    count: cat ? 34000 : 28000,
    wide: cat ? 0.0024 : 0.0034,
    lift: cat ? 0.2 : 0.42,
    seed: 77,
    long: (p, r) =>
      (cat ? 0.018 : 0.052 + 0.035 * smooth(0.45, 0.62, p.y)) *
      (0.65 + 0.7 * r) *
      (p.y < 0.15 ? 1.3 : 1),
    lay: falls,
  });
  // Its two front legs hang down his chest.
  for (const q of [-1, 1]) {
    const end: P3 = [q * 0.105, q > 0 ? 0.17 : 0.215, 0.262];
    const leg = body([
      [rod([q * 0.17, 0.52, 0.155], [q * 0.135, 0.36, 0.236], 0.046, 0.031), 0],
      [rod([q * 0.135, 0.36, 0.236], [end[0], end[1] + 0.03, end[2]], 0.031, 0.027), 0.02],
      [egg([end[0], end[1], end[2] + 0.004], [cat ? 0.043 : 0.036, 0.034, 0.027]), 0.02],
      ...[-1.5, -0.5, 0.5, 1.5].map((i): [Solid, number] => [
        egg([end[0] + i * 0.0165, end[1] - 0.026, end[2] + 0.008], [0.0105, 0.017, 0.014]),
        0.006,
      ]),
    ]);
    grow(
      low,
      skinOf(
        leg,
        [q * 0.15 - 0.1, end[1] - 0.06, 0.09],
        [q * 0.15 + 0.1, 0.59, 0.31],
        fine ? 0.0042 : 0.016,
      ),
      over,
      {
        count: 5500,
        wide: 0.002,
        lift: 0.25,
        seed: 91 + q,
        long: (p, r) =>
          mix(cat ? 0.01 : 0.01, cat ? 0.014 : 0.036, smooth(end[1], 0.42, p.y)) * (0.65 + 0.7 * r),
        lay: falls,
      },
    );
    for (const i of [-1.5, -0.5, 0.5, 1.5]) {
      const claw = mesh(new THREE.ConeGeometry(0.0046, 0.024, fine ? 10 : 5), nose, low);
      claw.position.set(end[0] + i * 0.0165, end[1] - 0.05, end[2] + 0.014);
      claw.rotation.x = Math.PI + 0.25;
    }
  }
  return low;
}
