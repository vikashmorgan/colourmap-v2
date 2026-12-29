/**
 * The head of a living lizard man (docs/specs/drive-blade.md, "The living lizard men"): a long snout
 * with real lips and teeth, amber eyes with a slit for a pupil that blink, heavy brows, horns on the
 * hunter and a sail of skin on the stalker that goes up as the mouth opens.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { horn } from '@/components/ride/forge';
import type { Head } from '@/components/ride/lizard-head';
import type { V3 } from '@/lib/art/blade-moves';
import { type Flesh, flesh, type Lump, outAt, skinAt } from '@/lib/art/flesh';
import type { ScaleKind } from './scale-skin';

/** Horn, claw and tooth: pale, never black. */
export const HORN = '#e6c79c';
const both = (f: (s: 1 | -1) => Lump[]) => [...f(1), ...f(-1)];
const rod = (a: V3, b: V3, r0: number, r1: number, soft = 0.03): Lump => ({
  bone: 0,
  a,
  b,
  r0,
  r1,
  soft,
});
const egg = (a: V3, r3: V3, soft = 0.03): Lump => ({ bone: 0, a, r0: 0, r3, soft });

export const EYE: V3 = [0.067, 0.239, 0.1];
/** Where the jaw hangs. */
const HINGE: V3 = [0, 0.155, -0.01];

/** Its shape without the jaw: what is worn on the head is laid on this. */
export function skull(kind: ScaleKind): Lump[] {
  const w = kind === 'hunter' ? 1 : 0.86;
  const long = kind === 'hunter' ? 0.27 : 0.295;
  return [
    egg([0, 0.215, 0.0], [0.092 * w, 0.078, 0.112]),
    rod([0, 0.205, 0.07], [0, 0.183, long], 0.064 * w, 0.036, 0.04),
    // The nose lifts a little at its end.
    egg([0, 0.2, long + 0.002], [0.036, 0.026, 0.032], 0.02),
    ...both((s) => [
      // Brow, cheek, the muscle that shuts the jaw, and the lip.
      rod([s * 0.06 * w, 0.28, 0.04], [s * 0.052 * w, 0.262, 0.15], 0.018, 0.011, 0.018),
      egg([s * 0.074 * w, 0.182, -0.012], [0.036, 0.056, 0.06], 0.025),
      rod([s * 0.056 * w, 0.168, 0.06], [s * 0.022, 0.166, long - 0.01], 0.017, 0.013, 0.014),
      egg([s * 0.021, 0.213, long + 0.006], [0.015, 0.012, 0.016], 0.01),
      { ...egg([s * EYE[0] * w, EYE[1], EYE[2]], [0.033, 0.03, 0.035], 0.01), hollow: true },
      { bone: 0, a: [s * 0.026, 0.217, long + 0.021], r0: 0.0065, soft: 0.006, hollow: true },
    ]),
    // Down into the neck.
    rod([0, 0.18, -0.04], [0, 0.06, -0.03], 0.082 * w, 0.082 * w, 0.05),
  ];
}
function jaw(kind: ScaleKind): Lump[] {
  const w = kind === 'hunter' ? 1 : 0.86;
  const long = kind === 'hunter' ? 0.245 : 0.27;
  return [
    ...both((s) => [
      rod([s * 0.058 * w, 0.146, 0.0], [s * 0.018, 0.134, long], 0.026, 0.017, 0.02),
    ]),
    rod([0, 0.126, 0.02], [0, 0.122, long - 0.02], 0.034, 0.018, 0.03),
    egg([0, 0.13, long], [0.026, 0.018, 0.02], 0.02),
  ];
}

/** `skin` says what it is like at a point: belly, back plates, mouth; `bone` moves it most. */
export function geometryOf(
  f: Flesh,
  skin: (p: V3, n: V3, bone: number) => V3,
): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(f.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(f.normal, 3));
  g.setIndex(new THREE.BufferAttribute(f.index, 1));
  const own = new Float32Array(f.position.length);
  for (let i = 0; i < own.length; i += 3) {
    const at = (a: Float32Array): V3 => [a[i], a[i + 1], a[i + 2]];
    own.set(skin(at(f.position), at(f.normal), f.bones[(i / 3) * 4]), i);
  }
  g.setAttribute('aSkin', new THREE.BufferAttribute(own, 3));
  return g;
}

const step = THREE.MathUtils.smoothstep;

/** An eye that looks along +z: amber, darker at its rim, with a slit. */
function eyeMat(env: THREE.Texture | null) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0, envMap: env });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEye;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = normalize(position);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEye; vec3 eyeGlow;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float r = length(vEye.xy); float a = atan(vEye.y, vEye.x);
        float ray = 0.5 + 0.5 * sin(a * 23.0 + sin(a * 7.0) * 2.0);
        vec3 iris = mix(vec3(1.0, 0.62, 0.1), vec3(0.62, 0.2, 0.03), smoothstep(0.25, 0.78, r + ray * 0.12));
        float slit = 1.0 - smoothstep(0.0, 0.035, abs(vEye.x) - 0.12 * sqrt(max(0.0, 1.0 - pow(vEye.y / 0.72, 2.0))));
        slit *= step(abs(vEye.y), 0.72) * step(0.0, vEye.z);
        vec3 c = mix(iris, vec3(0.12, 0.05, 0.03), smoothstep(0.78, 0.86, r));
        c = mix(c, vec3(0.012, 0.006, 0.004), slit);
        eyeGlow = c * 0.6;
        diffuseColor.rgb = c;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += eyeGlow;',
      );
  };
  m.userData.living = true;
  m.customProgramCacheKey = () => 'living-eye';
  return m;
}

/** The sail on the stalker's head: skin between five spines. */
function sail(): { skin: THREE.BufferGeometry; spines: THREE.BufferGeometry[] } {
  const n = 5;
  const spine = (i: number, u: number): V3 => {
    const k = i / (n - 1);
    const a = 0.5 - k * 1.75;
    const long = (0.115 + 0.075 * Math.sin(Math.PI * (0.25 + k * 0.6))) * u;
    const lean = 0.03 * u * u;
    return [
      0,
      0.275 - 0.055 * k * k + Math.cos(a) * long,
      0.07 - 0.15 * k + Math.sin(a) * long - lean,
    ];
  };
  const [cols, rows] = [32, 8];
  const g = new THREE.PlaneGeometry(1, 1, cols, rows);
  const p = g.attributes.position;
  const own = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = (p.getX(i) + 0.5) * (n - 1);
    const at = Math.min(n - 2, Math.floor(k));
    const w = k - at;
    // Between two spines the edge hangs in.
    const u = (p.getY(i) + 0.5) * (1 - 0.3 * Math.sin(Math.PI * w)) * 0.95;
    const [a, b] = [spine(at, u), spine(at + 1, u)];
    p.setXYZ(i, 0, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w);
    own.set([0.3 * u, 0, 0.55 * u * Math.sin(Math.PI * w)], i * 3);
  }
  g.computeVertexNormals();
  g.setAttribute('aSkin', new THREE.BufferAttribute(own, 3));
  const spines = Array.from({ length: n }, (_, i) =>
    horn([spine(i, 0), spine(i, 0.5), spine(i, 1.06)], 0.0085, 0.0015),
  );
  return { skin: g, spines };
}

const horns = (kind: ScaleKind): THREE.BufferGeometry[] => {
  // "No horns in lizard racer" (2026-12-29): a smooth head.
  if (kind === 'racer') return [];
  const out: THREE.BufferGeometry[] = [];
  for (const s of [1, -1]) {
    if (kind === 'hunter') {
      const line: V3[] = [
        [s * 0.058, 0.265, -0.02],
        [s * 0.09, 0.318, -0.075],
        [s * 0.112, 0.352, -0.15],
        [s * 0.118, 0.4, -0.215],
      ];
      out.push(horn(line, 0.026, 0.002));
    }
    // A row of thorns down the back of the cheek.
    [0, 1, 2, 3].forEach((i) => {
      const y = 0.245 - i * 0.034;
      const x = s * (0.084 - i * 0.003) * (kind === 'hunter' ? 1 : 0.86);
      const l = 0.05 - i * 0.006;
      out.push(
        horn(
          [
            [x * 0.85, y, -0.045],
            [x * 1.12, y + 0.004, -0.045 - l * 0.6],
            [x * 1.18, y + 0.02, -0.045 - l * 1.1],
          ],
          0.011,
          0.0015,
        ),
      );
    });
  }
  return out;
};

/** Teeth along a lip: out of the skin of `lumps`, down (or up) and a little back. */
function teeth(lumps: Lump[], from: number, to: number, y: number, way: 1 | -1) {
  const out: THREE.BufferGeometry[] = [];
  const n = 11;
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      const z = from + ((to - from) * (i + (way > 0 ? 0.5 : 0))) / (n - 1);
      let x = 0.012;
      while (x < 0.09 && skinAt(lumps, x, y, z) < -0.006) x += 0.002;
      const long = (0.013 + 0.012 * (i % 3 === 0 ? 1 : 0.2)) * (i > n - 3 ? 1.25 : 1);
      out.push(
        horn(
          [
            [s * x, y, z],
            [s * x, y + way * long * 0.6, z],
            [s * (x - 0.002), y + way * long, z - 0.004],
          ],
          0.0052,
          0.0006,
        ),
      );
    }
  return out;
}

/** The head on its neck, its origin where the neck turns. */
export function livingHead(
  kind: ScaleKind,
  skin: THREE.Material,
  bone: THREE.Material,
  env: THREE.Texture | null,
  fine = true,
): Head {
  const group = new THREE.Group();
  const h = fine ? 0.0068 : 0.01;
  const w = kind === 'hunter' ? 1 : 0.86;
  const top = skull(kind);
  const low = jaw(kind);
  const mesh = (to: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    to.add(m);
    return m;
  };
  mesh(
    group,
    geometryOf(flesh(top, h), ([x, y, z], [, ny]) => {
      const palate =
        step(-ny, 0.55, 0.85) * step(z, 0.03, 0.06) * (1 - step(Math.abs(x), 0.03, 0.05));
      const throat = (1 - step(y, 0.13, 0.19)) * step(z, -0.08, 0);
      return [throat * 0.8, step(ny, 0.5, 0.95) * 0.6 * (1 - step(z, 0.12, 0.2)), palate];
    }),
    skin,
  );
  const mouth = new THREE.Group();
  mouth.position.set(...HINGE);
  const hung = new THREE.Group();
  hung.position.set(-HINGE[0], -HINGE[1], -HINGE[2]);
  mouth.add(hung);
  group.add(mouth);
  mesh(
    hung,
    geometryOf(flesh(low, h), (_, [, ny]) => [1 - step(ny, -0.35, 0.3), 0, step(ny, 0.6, 0.9)]),
    skin,
  );
  const long = kind === 'hunter' ? 0.27 : 0.295;
  mesh(group, mergeGeometries([...teeth(top, 0.075, long, 0.158, -1), ...horns(kind)]), bone);
  mesh(hung, mergeGeometries(teeth(low, 0.08, long - 0.03, 0.15, 1)), bone);
  // The tongue lies in the jaw, forked at its tip.
  const flesh1 = new THREE.MeshStandardMaterial({ color: 0x9c3a30, roughness: 0.35, envMap: env });
  const tongue = mergeGeometries([
    horn(
      [
        [0, 0.15, 0.04],
        [0, 0.158, 0.13],
        [0, 0.154, long - 0.07],
      ],
      0.017,
      0.009,
      1.3,
    ),
    ...[1, -1].map((s) =>
      horn(
        [
          [0, 0.154, long - 0.075],
          [s * 0.006, 0.157, long - 0.045],
          [s * 0.016, 0.16, long - 0.02],
        ],
        0.007,
        0.001,
      ),
    ),
  ]);
  const lick = mesh(hung, tongue, flesh1);

  let crest: THREE.Object3D | null = null;
  if (kind === 'stalker') {
    const made = sail();
    crest = new THREE.Group();
    const cloth = skin.clone();
    cloth.onBeforeCompile = skin.onBeforeCompile;
    cloth.customProgramCacheKey = skin.customProgramCacheKey;
    cloth.side = THREE.DoubleSide;
    mesh(crest, made.skin, cloth);
    mesh(crest, mergeGeometries(made.spines), bone);
    group.add(crest);
  }

  const iris = eyeMat(env);
  const lids: THREE.Object3D[][] = [[], []];
  const eyes = [1, -1].map((s) => {
    const socket = new THREE.Group();
    socket.position.set(s * EYE[0] * w, EYE[1], EYE[2]);
    const out = outAt(
      top.filter((l) => !l.hollow),
      [s * EYE[0] * w * 1.4, EYE[1], EYE[2]],
    );
    socket.lookAt(out[0] * 0.8, 0.06, out[2] * 0.4 + 0.62);
    socket.position.addScaledVector(new THREE.Vector3(...out), -0.002);
    group.add(socket);
    const ball = mesh(socket, new THREE.SphereGeometry(0.0305, 24, 18), iris);
    for (const up of [0, 1]) {
      const lid = mesh(
        socket,
        new THREE.SphereGeometry(0.0328, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        skin,
      );
      if (up === 0) lid.scale.y = -1;
      lids[up].push(lid);
    }
    return ball;
  });

  return {
    group,
    bits: [],
    pose(t, open, rest) {
      mouth.rotation.x = 0.03 + open * 0.42;
      // It blinks, both eyes, now and then twice; angry, the lids come down on the eye.
      const b = t % 4.3;
      const shut = Math.max(bump(b, 0.08), t % 12.9 > 8.6 ? bump(b, 0.34) : 0);
      const angry = Math.min(1, open * 1.2);
      for (const lid of lids[1]) lid.rotation.x = -0.3 + angry * 0.24 + shut * 1.15;
      for (const lid of lids[0]) lid.rotation.x = 0.42 - angry * 0.2 - shut * 0.75;
      const look = Math.sin(t * 0.9) * Math.sin(t * 0.37);
      for (const e of eyes) e.rotation.y = 0.22 * look * rest;
      lick.position.y = open > 0.3 ? 0.004 * Math.sin(t * 17) : 0;
      if (crest) crest.scale.y = 1 + 0.14 * open;
    },
    dispose() {},
  };
}
const bump = (t: number, at: number) => Math.max(0, 1 - Math.abs(t - at) / 0.075);
