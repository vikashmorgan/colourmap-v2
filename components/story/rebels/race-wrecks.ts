/**
 * The broken iron rings and the giant's bones, drawn (docs/specs/drive-story-rebels.md). Where they
 * stand and the big bones' shapes are lib/art/race-wrecks.ts.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { inAir } from '@/components/space/mars-air';
import { later } from '@/components/space/slices';
import { onLine } from '@/lib/art/gang-race';
import type { Post } from '@/lib/art/lizard-land';
import {
  GIANT,
  HIP_BOX,
  hip,
  IRON_RINGS,
  type IronRing,
  JAW_BOX,
  JOINT_BOX,
  jaw,
  joint,
  RIBS,
  ribLine,
  SKULL_BOX,
  skull,
} from '@/lib/art/race-wrecks';
import { type Field, surfaceNet } from '@/lib/art/surface-net';

type Floor = (x: number, z: number) => number;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

/** Repeatable chance. */
const dice = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

/* ── What they are made of ─────────────────────────────────── */

const GRAIN = `
  float gHash(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float gN(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(gHash(i), gHash(i + vec3(1,0,0)), f.x), mix(gHash(i + vec3(0,1,0)), gHash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(gHash(i + vec3(0,0,1)), gHash(i + vec3(1,0,1)), f.x), mix(gHash(i + vec3(0,1,1)), gHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // How a surface leans where its grain h goes up and down, in metres.
  vec3 gBump(vec3 n, vec3 p, float h){
    vec3 a = dFdx(p); vec3 b = dFdy(p);
    vec3 r1 = cross(b, n); vec3 r2 = cross(n, a);
    float det = dot(a, r1);
    vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
    return normalize(abs(det) * n - g);
  }`;
/** Sand that has blown onto it: \`aFoot\` is how high over the sand a point is. */
const FOOT = `
  float foot = smoothstep(1.7 + 2.2 * gN(vAirP * 0.5), 0.0, vFoot);
  vec3 up = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
  float lies = smoothstep(0.55, 0.95, up.y) * (0.35 + 0.5 * gN(vAirP * 1.1));
  float sandy = clamp(max(foot, lies), 0.0, 1.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.44, 0.205, 0.092) * (0.85 + 0.3 * gN(vAirP * 2.0)), sandy);`;

function stuff(key: 'bone' | 'iron'): THREE.MeshStandardMaterial {
  const iron = key === 'iron';
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: iron ? 0.78 : 0.86,
    metalness: iron ? 0.35 : 0,
    side: iron ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aFoot; varying float vFoot;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoot = aFoot;');
  };
  m.customProgramCacheKey = () => 'race-wreck';
  return inAir(m, {
    key,
    ownSand: true,
    pars: `varying float vFoot; float grainHigh = 0.0; ${GRAIN}`,
    colour: iron
      ? `
      float blot = gN(vAirP * 0.55) * 0.55 + gN(vAirP * 2.3) * 0.3 + gN(vAirP * 9.0) * 0.15;
      // It has run down in streaks for a hundred years.
      float run = gN(vec3(vAirP.x * 3.1, vAirP.y * 0.35, vAirP.z * 3.1));
      float eaten = smoothstep(0.36, 0.60, blot + 0.22 * (run - 0.5));
      vec3 old = mix(vec3(0.20, 0.070, 0.026), vec3(0.42, 0.155, 0.045), gN(vAirP * 5.0) * 0.6 + run * 0.4);
      diffuseColor.rgb = mix(diffuseColor.rgb, old, 0.88 * eaten);
      grainHigh = 0.05 * eaten * blot + 0.02 * gN(vAirP * 14.0);
      ${FOOT}`
      : `
      float blot = gN(vAirP * 0.4) * 0.6 + gN(vAirP * 1.7) * 0.4;
      diffuseColor.rgb *= mix(vec3(0.66, 0.50, 0.37), vec3(1.10, 1.05, 0.98), smoothstep(0.3, 0.68, blot));
      // Fine cracks, as old wood has.
      float vein = abs(gN(vAirP * vec3(1.6, 0.7, 1.6) + 4.0 * blot) - 0.5);
      float crack = smoothstep(0.022, 0.0, vein) * smoothstep(0.35, 0.65, gN(vAirP * 0.9 + 9.0));
      float pits = smoothstep(0.55, 0.85, gN(vAirP * 4.0));
      diffuseColor.rgb *= 1.0 - 0.45 * crack - 0.22 * pits;
      grainHigh = 0.10 * blot + 0.02 * gN(vAirP * 5.0);
      ${FOOT}`,
    emissive: `
      float seen = smoothstep(90.0, 20.0, length(vViewPosition));
      if (seen > 0.0) normal = normalize(mix(normal, gBump(normal, -vViewPosition, grainHigh), seen * 0.9));`,
  });
}

const tint = (
  g: THREE.BufferGeometry,
  colour: (p: THREE.Vector3, n: THREE.Vector3) => number[],
) => {
  const { position, normal } = g.attributes;
  const c = new Float32Array(position.count * 3);
  const [p, n] = [V(), V()];
  for (let i = 0; i < position.count; i++)
    c.set(colour(p.fromBufferAttribute(position, i), n.fromBufferAttribute(normal, i)), i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
};
const plainly = (g: THREE.BufferGeometry, colour: string) => {
  const c = new THREE.Color(colour).toArray();
  return tint(g, () => c);
};
/** Makes one piece of many, standing in the world, and tells it how high over the sand each point is. */
function gathered(parts: THREE.BufferGeometry[], floor: Floor): THREE.BufferGeometry {
  for (const g of parts)
    for (const name of Object.keys(g.attributes))
      if (!['position', 'normal', 'color'].includes(name)) g.deleteAttribute(name);
  const g = mergeGeometries(parts);
  for (const q of parts) q.dispose();
  const p = g.attributes.position;
  g.setAttribute(
    'aFoot',
    new THREE.Float32BufferAttribute(
      Array.from({ length: p.count }, (_, i) => p.getY(i) - floor(p.getX(i), p.getZ(i))),
      1,
    ),
  );
  return g;
}

/* ── The rings ─────────────────────────────────────────────── */

/** A length of a ring, its section given as [out from the middle of the iron, along its axis]. */
function band(
  r: number,
  from: number,
  to: number,
  section: [number, number][],
  each: number,
  bent: (a: number) => number,
): THREE.BufferGeometry {
  const n = Math.max(1, Math.ceil((to - from) / each));
  const pos: number[] = [];
  const k = section.length;
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
    const at = (t: number, [out, deep]: [number, number]) => {
      const R = r + out + bent(t);
      return [Math.cos(t) * R, Math.sin(t) * R, deep];
    };
    for (let j = 0; j < k; j++) {
      const [p, q] = [section[j], section[(j + 1) % k]];
      const [A, B, C, D] = [at(a, p), at(b, p), at(b, q), at(a, q)];
      pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    }
  }
  // Its ends stand open no more.
  for (const [t, turned] of [
    [from, 1],
    [to, -1],
  ] as const) {
    const R = (out: number) => r + out + bent(t);
    for (let j = 1; j < k - 1; j++) {
      const three = [section[0], section[j], section[j + 1]].map(([o, d]) => [
        Math.cos(t) * R(o),
        Math.sin(t) * R(o),
        d,
      ]);
      if (turned < 0) three.reverse();
      pos.push(...three.flat());
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
const block = (out: number, deep: number, thick: number, wide: number): [number, number][] => [
  [out - thick, deep - wide],
  [out + thick, deep - wide],
  [out + thick, deep + wide],
  [out - thick, deep + wide],
];

/** How a ring stands in the world. Seen along the way, its left (angle 0) is your left. */
export function ringStands(o: IronRing, bed: (s: number) => number): THREE.Matrix4 {
  const { at, yaw } = onLine(o.s);
  const q = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(o.lean, yaw + o.turn, o.roll, 'YXZ'),
  );
  return new THREE.Matrix4().compose(V(at[0], bed(o.s) + o.up, at[1]), q, V(1, 1, 1));
}

/** One ring: two hoops with a web between them, ribs, a torn skin, and its broken ends. */
function ringShape(o: IronRing, k: number, fine: boolean): THREE.BufferGeometry[] {
  const r = dice(k * 97 + 11);
  const parts: THREE.BufferGeometry[] = [];
  const each = fine ? 0.07 : 0.13;
  const [g0, g1] = o.gap;
  // Bent outward toward the break, and a little out of round everywhere.
  const near = (a: number) => {
    const d = Math.min(
      Math.abs(Math.atan2(Math.sin(a - g0), Math.cos(a - g0))),
      Math.abs(Math.atan2(Math.sin(a - g1), Math.cos(a - g1))),
    );
    return Math.exp(-((d / 0.28) ** 2));
  };
  const bent = (a: number) =>
    0.22 * Math.sin(a * 3 + k) + 0.1 * Math.sin(a * 7 + k * 2) + 1.1 * near(a) * Math.sin(k * 2.3);
  // From the break on round under the sand and back to it; what lies deep is left out.
  const [from, to] = [g1, g0 + TAU];
  const deep = 1.08;
  const runs: [number, number][] = [
    [from, Math.PI + deep],
    [TAU - deep, to],
  ];
  const add = (g: THREE.BufferGeometry, c: string) => parts.push(plainly(g, c));
  const [IRON, DARK, PAINT] = ['#4a3226', '#2c1d16', k % 3 === 1 ? '#6f5a3a' : '#7c3a22'];
  for (const [a, b] of runs) {
    if (b - a < 0.05) continue;
    for (const side of [-1, 1]) {
      add(band(o.r, a, b, block(0, side * 1.25, 0.34, 0.2), each, bent), IRON);
      add(band(o.r + 0.42, a, b, block(0, side * 1.25, 0.09, 0.42), each, bent), DARK);
    }
    add(band(o.r + 0.1, a, b, block(0, 0, 0.07, 1.15), each, bent), DARK);
    // The ship's skin, where it has not been torn off.
    for (let t = a; t < b - 0.16; ) {
      const long = 0.16 + 0.34 * r();
      if (r() < 0.62)
        add(
          band(
            o.r + 0.56,
            t + 0.015,
            Math.min(b, t + long),
            block(0.12 * r(), 0.3 * (r() - 0.5), 0.05, 1.35 + 0.5 * r()),
            each,
            bent,
          ),
          PAINT,
        );
      t += long;
    }
    // Collars, with their bolts.
    const n = Math.max(1, Math.round((b - a) / 0.34));
    for (let i = 0; i <= n; i++) {
      const t = a + ((b - a) * i) / n;
      const w = i % 3 === 0 ? 0.035 : 0.014;
      add(band(o.r, t - w, t + w, block(0.02, 0, 0.52, 1.52), 0.1, bent), i % 3 ? DARK : IRON);
      if (!fine || i % 3) continue;
      for (const z of [-1, -0.4, 0.4, 1]) {
        const R = o.r - 0.54 + bent(t);
        const bolt = new THREE.SphereGeometry(0.1, 6, 4);
        bolt.translate(Math.cos(t) * R, Math.sin(t) * R, z);
        add(bolt.toNonIndexed(), IRON);
      }
    }
  }
  // Rods and a cable hang out of the break.
  for (const [end, way] of [
    [g1, -1],
    [g0, 1],
  ] as const)
    for (let i = 0; i < (fine ? 6 : 3); i++) {
      const R = o.r + bent(end) + (r() - 0.5) * 0.6;
      const z = (r() - 0.5) * 2.4;
      const pts = [0, 1, 2, 3].map((j) => {
        const t = end + way * j * 0.045 * (0.6 + r());
        const droop = 0.05 * j * j * (0.5 + 1.4 * r());
        return V(Math.cos(t) * (R + 0.1 * j), Math.sin(t) * R - droop, z + 0.18 * j * (r() - 0.5));
      });
      const rod = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 5, 0.05 + 0.05 * r(), 5);
      add(rod.toNonIndexed(), DARK);
    }
  const hang = (a: number, b: number, sag: number) => {
    const at = (t: number) => V(Math.cos(t) * (o.r - 0.4), Math.sin(t) * (o.r - 0.4), 0.6);
    const [p, q] = [at(a), at(b)];
    const mid = p.clone().add(q).multiplyScalar(0.5);
    mid.y -= sag;
    add(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p, mid, q]), 16, 0.07, 5).toNonIndexed(),
      DARK,
    );
  };
  if (g0 > 0.75) hang(0.25, g0 - 0.1, 1.4);
  if (g1 < 2.3) hang(g1 + 0.12, 2.85, 1.8);
  return parts;
}

/* ── The bones ─────────────────────────────────────────────── */

const BONE = new THREE.Color('#c2a67e');
/** The skin of a shape, its hollows darker than what stands out. */
function grown(
  field: Field,
  { min, max }: { min: [number, number, number]; max: [number, number, number] },
  cell: number,
): THREE.BufferGeometry {
  const net = surfaceNet(field, min, max, cell);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(net.position, 3));
  g.setIndex(new THREE.BufferAttribute(net.index, 1));
  g.computeVertexNormals();
  return tint(g, (p, n) => {
    // How open it is: what a step out of the surface finds.
    const open = [0.35, 0.9, 1.9].reduce(
      (sum, d) =>
        sum + Math.min(1, Math.max(0, net.look(p.x + n.x * d, p.y + n.y * d, p.z + n.z * d) / d)),
      0,
    );
    const k = 0.1 + 0.9 * (open / 3) ** 1.1;
    return [BONE.r * k, BONE.g * k * (0.9 + 0.1 * k), BONE.b * k * (0.8 + 0.2 * k)];
  });
}
/** A long bone through points: how thick it is along its way, and how flat. */
function long(
  pts: THREE.Vector3[],
  thick: (u: number) => number,
  { flat = 1, across = V(0, 0, 1), n = 22, round = 10, seed = 1 } = {},
): THREE.BufferGeometry {
  const line = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const pos: number[] = [];
  const idx: number[] = [];
  const dot = V();
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const p = line.getPointAt(u);
    const way = line.getTangentAt(u);
    const a = across.clone().addScaledVector(way, -across.dot(way)).normalize();
    const b = way.clone().cross(a);
    for (let j = 0; j < round; j++) {
      const t = (j / round) * TAU;
      const lump =
        1 + 0.07 * Math.sin(u * 19 + j * 1.7 + seed) + 0.05 * Math.sin(u * 41 + j * 2.9 + seed * 3);
      const k = i === n || i === 0 ? 0.25 : 1;
      const w = thick(u) * lump * k;
      dot
        .copy(p)
        .addScaledVector(a, Math.cos(t) * w * flat)
        .addScaledVector(b, Math.sin(t) * w);
      pos.push(...dot.toArray());
      if (i === n) continue;
      const [q, e] = [i * round + j, i * round + ((j + 1) % round)];
      idx.push(q, q + round, e, e, q + round, e + round);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return tint(g, () => [BONE.r * 0.92, BONE.g * 0.9, BONE.b * 0.86]);
}

/** Where a bone's own place along the line is in the world: left of it, and over the bed. */
const spot = (s: number, off: number, y: number) => {
  const { at, yaw } = onLine(s, off);
  return { p: V(at[0], y, at[1]), yaw };
};

/** How far the skull is turned from looking straight back along the line (radians). */
const LOOK = 0.75;

function giant(floor: Floor, bed: (s: number) => number, fine: boolean) {
  const parts: THREE.BufferGeometry[] = [];
  const posts: Post[] = [];
  const stand = (g: THREE.BufferGeometry, p: THREE.Vector3, e: THREE.Euler, k: number) => {
    g.applyMatrix4(
      new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(e), V(k, k, k)),
    );
    parts.push(g);
  };
  const back = grown(joint, JOINT_BOX, fine ? 0.23 : 0.28);

  // The skull rests on the left side with its jaw in the sand, and looks at whoever comes.
  const head = spot(GIANT.skull, 26, 0);
  const K = 2.5;
  head.p.y = floor(head.p.x, head.p.z) + 0.4;
  const look = new THREE.Euler(0.2, head.yaw + Math.PI + LOOK, 0.1, 'YXZ');
  const q = new THREE.Quaternion().setFromEuler(look);
  const own = (x: number, y: number, z: number) =>
    V(x, y, z).multiplyScalar(K).applyQuaternion(q).add(head.p);
  stand(grown(skull, SKULL_BOX, fine ? 0.19 : 0.24), head.p, look, K);
  const low = grown(jaw, JAW_BOX, fine ? 0.23 : 0.28);
  low.rotateX(0.3);
  low.translate(0, 1.2, 0.3);
  stand(low, head.p, look, K);
  const r = dice(77);
  // Teeth, and here and there a hole where one was. Then the horns, and a small one on the nose.
  const tooth = (x: number, y: number, z: number, high: number, up: boolean) => {
    const way = up ? 1 : -1;
    parts.push(
      long(
        [0, 0.5, 1].map((u) =>
          own(x * (1 - 0.05 * u), y + way * high * u, z - 0.28 * u * u * high),
        ),
        (u) => K * 0.19 * (high + 0.35) * (1 - u) ** 0.75 + 0.02,
        { n: 5, round: 7, seed: z },
      ),
    );
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const u = i / 10;
      if (r() < 0.16) continue;
      tooth(side * (1.55 - 0.72 * u ** 1.4), 1.28, 3.3 + 5.35 * u, 0.55 + 0.55 * r(), false);
      if (r() < 0.3) continue;
      tooth(side * (1.42 - 0.8 * u ** 1.4), 0.1 - 1.75 * u, 3 + 4.9 * u, 0.4 + 0.4 * r(), true);
    }
    const whole = side > 0 ? 1 : 0.55;
    parts.push(
      long(
        [0, 0.35, 0.7, 1].map((u) =>
          own(
            side * (1.5 + 2.1 * u * whole),
            4.9 + 2.6 * u * whole - 0.5 * (u * whole) ** 2,
            1.1 + 1.9 * (u * whole) ** 2,
          ),
        ),
        (u) => K * 0.52 * (1 - u * whole) ** 0.8 + 0.06,
        { n: 14, seed: side + 3 },
      ),
    );
  }
  parts.push(
    long(
      [0, 0.5, 1].map((u) => own(0, 3.1 + 1.5 * u, 7.6 + 0.7 * u * u)),
      (u) => K * 0.4 * (1 - u) ** 0.8 + 0.05,
      { n: 8, seed: 8 },
    ),
  );
  posts.push({ x: head.p.x, z: head.p.z, r: 7.5 });
  const nose = own(0, 0, 6.5);
  posts.push({ x: nose.x, z: nose.z, r: 5 });

  // From behind the skull the neck comes up out of the sand to the back, which goes on over you, then
  // down on the other side into the tail.
  const top = (s: number) => {
    const [a, b] = [RIBS[0], RIBS[RIBS.length - 1]];
    const k = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) * (RIBS.length - 1);
    const i = Math.min(RIBS.length - 2, Math.floor(k));
    return RIBS[i].high + (RIBS[i + 1].high - RIBS[i].high) * (k - i);
  };
  const along: { p: THREE.Vector3; k: number }[] = [];
  const ease = (u: number) => u * u * (3 - 2 * u);
  for (let s: number = GIANT.neck - 12; s < GIANT.tail; ) {
    const neck = ease(Math.max(0, Math.min(1, (RIBS[0].s - s) / (RIBS[0].s - GIANT.neck + 12))));
    const tail = Math.max(0, (s - GIANT.hips) / (GIANT.tail - GIANT.hips));
    const off = 15.5 * neck - 27 * ease(Math.min(1, tail * 1.25));
    const { p } = spot(s, off, 0);
    const sand = floor(p.x, p.z);
    const over = bed(s) + top(s);
    const fall = ease(Math.min(1, tail * 1.7));
    p.y =
      neck > 0 ? over + (sand + 1.2 - over) * neck : over + (sand + 0.5 * (1 - tail) - over) * fall;
    const k = (neck > 0 ? 1.5 - 0.25 * neck : 1.5) * (1 - 0.72 * tail);
    along.push({ p, k });
    s += 2.35 * k;
  }
  const m = new THREE.Matrix4();
  along.forEach(({ p, k }, i) => {
    const [a, b] = [along[Math.max(0, i - 1)].p, along[Math.min(along.length - 1, i + 1)].p];
    const g = back.clone();
    const way = b.clone().sub(a).normalize();
    const side = V(0, 1, 0).cross(way).normalize();
    const up = way.clone().cross(side);
    m.makeBasis(side, up, way)
      .scale(V(k, k, k))
      .setPosition(p);
    g.applyMatrix4(m);
    parts.push(g);
  });
  back.dispose();

  // The ribs come down on both sides, and a few have snapped.
  RIBS.forEach((pair, i) => {
    const { at, yaw } = onLine(pair.s);
    const line = ribLine(pair);
    [1, -1].forEach((side, k) => {
      const left = pair.left[k];
      const n = Math.max(3, Math.ceil(line.length * left));
      const swing = 0.16 * Math.sin(i * 2.1 + k);
      const world = ([out, y]: [number, number]) => {
        const ahead = swing * (pair.high - y) * 0.35 + 0.05 * (pair.high - y);
        return V(
          at[0] + Math.cos(yaw) * out * side + Math.sin(yaw) * ahead,
          bed(pair.s) + y,
          at[1] - Math.sin(yaw) * out * side + Math.cos(yaw) * ahead,
        );
      };
      const pts = line.slice(0, n).map(world);
      parts.push(
        long(pts, (u) => 0.95 * (1 - 0.35 * u * left) * (1 + 0.5 * Math.exp(-u * 22)), {
          flat: 1.35,
          across: V(Math.sin(yaw), 0, Math.cos(yaw)),
          n: fine ? 22 : 13,
          round: fine ? 10 : 7,
          seed: i * 3 + k,
        }),
      );
      if (left < 1) return;
      // Where it goes into the sand nobody rides through.
      for (let j = 1; j < pts.length; j++) {
        const [a, b] = [pts[j - 1], pts[j]];
        if (a.y > floor(a.x, a.z) && b.y <= floor(b.x, b.z)) {
          posts.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, r: 1.1 });
          break;
        }
      }
    });
  });

  // The hips, a thigh bone against each, and a claw that still reaches out of the sand.
  for (const side of [1, -1]) {
    const h = spot(GIANT.hips, side * 5.5, bed(GIANT.hips) + top(GIANT.hips) - 2.5);
    stand(
      grown(hip, HIP_BOX, fine ? 0.18 : 0.28),
      h.p,
      new THREE.Euler(0.15, h.yaw + (side > 0 ? 0 : Math.PI), side > 0 ? 0.35 : 0.35, 'YXZ'),
      3,
    );
    const knee = spot(GIANT.hips - 9, side * 17, 0);
    knee.p.y = floor(knee.p.x, knee.p.z) - 0.6;
    parts.push(
      long(
        [
          h.p.clone().setY(h.p.y - 1),
          h.p
            .clone()
            .lerp(knee.p, 0.5)
            .add(V(0, 1.6, 0)),
          knee.p,
        ],
        (u) => 1.15 + 1.1 * Math.exp(-u * 11) + 1.2 * Math.exp(-(1 - u) * 9),
        { n: 20, round: 12, seed: side + 5 },
      ),
    );
    posts.push({ x: knee.p.x, z: knee.p.z, r: 2.2 });
  }
  for (let i = 0; i < 4; i++) {
    const s = GIANT.skull + 6 + i * 4.6;
    const root = spot(s, -19 - (i === 0 ? 3 : 0), 0).p;
    const tip = spot(s - 5, -11.5 - Math.abs(i - 1.6) * 1.1, 0).p;
    const [y, z] = [floor(root.x, root.z), floor(tip.x, tip.z)];
    const mid = root.clone().lerp(tip, 0.45);
    parts.push(
      long(
        [root.setY(y - 5), mid.setY(Math.max(y, z) + 5.5 - 0.5 * i), tip.setY(z + 1.6)],
        (u) => 1.05 * (1 - u) ** 0.7 + 0.05 + 0.3 * Math.exp(-(((u - 0.42) / 0.07) ** 2)),
        { n: 16, seed: i + 9 },
      ),
    );
    posts.push({ x: root.x, z: root.z, r: 1.4 });
  }
  return { parts, posts };
}

export interface Wrecks {
  group: THREE.Group;
  /** What a bike runs into; filled as the parts are made. */
  posts: Post[];
}

export function raceWrecks(floor: Floor, bed: (s: number) => number, fine: boolean): Wrecks {
  const group = new THREE.Group();
  group.name = 'wrecks';
  const posts: Post[] = [];
  const [iron, bone] = [stuff('iron'), stuff('bone')];
  const show = (g: THREE.BufferGeometry, m: THREE.Material, name: string) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name;
    mesh.castShadow = fine;
    group.add(mesh);
  };
  IRON_RINGS.forEach((o, k) => {
    later(() => {
      const m = ringStands(o, bed);
      const parts = ringShape(o, k, fine);
      for (const g of parts) g.applyMatrix4(m);
      show(gathered(parts, floor), iron, 'iron-ring');
      const p = V();
      let was = 0;
      for (let a = -1; a <= Math.PI + 1; a += 0.04) {
        p.set(Math.cos(a) * o.r, Math.sin(a) * o.r, 0).applyMatrix4(m);
        const over = p.y - floor(p.x, p.z);
        if (was * over < 0) posts.push({ x: p.x, z: p.z, r: 1.3 });
        was = over;
      }
    });
  });
  later(() => {
    const { parts, posts: own } = giant(floor, bed, fine);
    posts.push(...own);
    show(gathered(parts, floor), bone, 'giant-bones');
  });
  return { group, posts };
}
