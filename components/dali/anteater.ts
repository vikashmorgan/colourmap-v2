/**
 * Dalí's pet (docs/specs/drive-dali.md): a giant anteater, all nose and tail, that carries his two
 * chrome air bottles on a velvet saddle. +z is ahead and its feet are at 0 (m).
 */

import * as THREE from 'three';
import { bakeStill } from '@/components/space/bake';
import { furMaterial, furOn } from './fur';
import {
  body as bodyOf,
  egg,
  Hose,
  letGo,
  melt,
  type P3,
  rod,
  type Solid,
  sheet,
  skinOf,
  smooth,
  V,
} from './solids';

export interface AnteaterView {
  group: THREE.Group;
  /** Where the lead is tied, in the group's own space. */
  collar: THREE.Vector3;
  update(t: number, phase: number, walk: number): void;
  /** Lies in his arms: the legs hang, the nose droops over one side and the tail over the other. */
  lie(t: number): void;
  /** Draws only this share of its hairs, 0 to 1: they lie in no order, so it thins evenly. */
  thin(share: number): void;
  dispose(): void;
}

/** Along it, nose first: z, y, half its width, half its height. */
const ALONG: [number, number, number, number][] = [
  [1.2, 0.37, 0.021, 0.021],
  [1.12, 0.395, 0.027, 0.027],
  [1, 0.44, 0.034, 0.036],
  [0.88, 0.49, 0.046, 0.049],
  [0.78, 0.535, 0.062, 0.068],
  [0.68, 0.565, 0.07, 0.08],
  [0.57, 0.57, 0.078, 0.09],
  [0.44, 0.56, 0.11, 0.13],
  [0.28, 0.55, 0.145, 0.165],
  [0.08, 0.54, 0.155, 0.175],
  [-0.12, 0.55, 0.16, 0.17],
  [-0.32, 0.55, 0.145, 0.165],
  [-0.47, 0.53, 0.1, 0.125],
  [-0.58, 0.5, 0.055, 0.075],
];

const HIDE = {
  grey: new THREE.Color('#6d5646'),
  dark: new THREE.Color('#17100d'),
  cream: new THREE.Color('#ead6b4'),
  brown: new THREE.Color('#3b2a20'),
  nose: new THREE.Color('#5b463a'),
  plume: new THREE.Color('#31241c'),
};

/** Its coat: grey-brown, with a black sash edged in cream from its throat up over its shoulder. */
function hide(p: THREE.Vector3): THREE.Color {
  const c =
    p.z > 0.62
      ? HIDE.nose.clone().lerp(HIDE.grey, smooth(0.95, 0.65, p.z))
      : HIDE.grey.clone().lerp(HIDE.brown, smooth(0.05, -0.5, p.z) * 0.8);
  if (p.z < 0.74) {
    const wide = 0.062 + 0.05 * smooth(0.62, 0.42, p.y);
    const off = Math.abs(p.z - 0.5 + 1.15 * (p.y - 0.4) + 0.02);
    if (off < wide + 0.03) c.copy(HIDE.cream);
    if (off < wide) c.copy(HIDE.dark);
  }
  if (p.y < 0.42 && p.z < 0.3) c.lerp(HIDE.dark, 0.6);
  return c;
}

const torso: Solid = (x, y, z) => {
  let d = 9;
  for (let i = 1; i < ALONG.length; i++) {
    const [a, b] = [ALONG[i - 1], ALONG[i]];
    const at = Math.max(b[0], Math.min(a[0], z));
    const u = (a[0] - at) / (a[0] - b[0]);
    const [cy, w, h] = [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * u);
    const r = Math.min(w, h);
    d = melt(d, (Math.hypot(x / w, (y - cy) / h, (z - at) / r) - 1) * r, 0.03);
  }
  return d;
};

/** Turns its head about its neck and swings its tail, in the shader, skin and fur alike. */
const BEND = `
  uniform vec4 uBend;
  vec3 bent(vec3 p){
    float neck = smoothstep(0.45, 0.75, p.z);
    vec3 q = p;
    if (neck > 0.0) {
      vec3 o = vec3(0.0, 0.57, 0.55);
      float a = uBend.x * neck; float b = uBend.y * neck;
      q -= o;
      q.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.yz;
      q.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * q.xz;
      q += o;
    }
    float t = max(-0.5 - p.z, 0.0);
    q.xy += uBend.zw * t * t;
    return q;
  }`;

function bending<M extends THREE.Material>(m: M, uBend: THREE.IUniform): M {
  const own = Object.hasOwn(m, 'onBeforeCompile') ? m.onBeforeCompile : null;
  const key = own ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (s, r) => {
    own?.call(m, s, r);
    s.uniforms.uBend = uBend;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${BEND}`)
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        objectNormal = normalize(bent(position + objectNormal * 0.01) - bent(position));`,
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = bent(position);');
  };
  m.customProgramCacheKey = () => `anteater${key}`;
  return m;
}

export function buildAnteater(
  env: THREE.Texture | null,
  { fine = true, bottles = true } = {},
): AnteaterView {
  const group = new THREE.Group();
  const trunk = new THREE.Group();
  group.add(trunk);
  const uBend = { value: new THREE.Vector4() };
  const mat = (o: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ envMap: env, ...o });
  const skin = bending(mat({ vertexColors: true, roughness: 0.75 }), uBend);
  const fur = bending(furMaterial(env), uBend);
  const gold = bending(mat({ color: '#e9ae45', metalness: 1, roughness: 0.2 }), uBend);
  const plum = bending(mat({ color: '#7a1238', roughness: 0.6, side: THREE.DoubleSide }), uBend);
  const chrome = bending(mat({ color: '#d2cbc3', metalness: 1, roughness: 0.1 }), uBend);
  const black = bending(mat({ color: '#0c0706', roughness: 0.1 }), uBend);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = trunk) => {
    const o = new THREE.Mesh(g, m);
    to.add(o);
    return o;
  };

  // The furs stay their own meshes: far off, only the first of their hairs are drawn.
  const furs: THREE.BufferGeometry[] = [];
  const grow = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = trunk) => {
    furs.push(g);
    add(g, m, to).userData.moving = true;
  };

  const cell = fine ? 0.0135 : 0.022;
  const coat = skinOf(torso, [-0.22, 0.28, -0.7], [0.22, 0.82, 1.26], cell, (x, y, z) =>
    hide(V(x, y, z)),
  );
  add(coat, skin);
  const back = V(0, -0.35, -1).normalize();
  const saddle = (p: THREE.Vector3) => bottles && Math.abs(p.z + 0.04) < 0.215 && p.y > 0.5;
  grow(
    furOn(
      coat,
      {
        count: 26000,
        long: (p, r) => {
          if (saddle(p) || p.z > 1) return 0;
          if (p.z > 0.62) return (0.012 + 0.02 * smooth(0.95, 0.62, p.z)) * (0.6 + 0.7 * r);
          const crest = 0.06 * smooth(0.62, 0.72, p.y) * smooth(0.5, 0.1, p.z);
          return (0.035 + 0.075 * smooth(0.55, -0.4, p.z) + crest) * (0.6 + 0.7 * r);
        },
        tint: (p, u, r) =>
          hide(p)
            .multiplyScalar(0.5 + 0.65 * u)
            .lerp(HIDE.cream, (r > 0.72 ? 0.5 : 0.14) * u * u),
        lay: (p) => (p.y < 0.5 ? V(p.x * 2, -1, -0.6).normalize() : back),
        wide: 0.0032,
        lift: 0.5,
        seed: 11,
      },
      fine,
    ),
    fur,
  );

  // The tail: a great plume.
  const bone = new Hose(fine ? 30 : 14, fine ? 12 : 7, (u) => 0.055 * (1 - u) + 0.012);
  bone.lay(
    [V(0, 0.5, -0.52), V(0, 0.47, -0.72), V(0, 0.43, -0.95), V(0, 0.42, -1.2), V(0, 0.45, -1.45)],
    V(0, 1, 0),
  );
  const shade = new Float32Array(bone.geo.attributes.position.count * 3).fill(0.06);
  bone.geo.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  add(bone.geo, skin);
  grow(
    furOn(
      bone.geo,
      {
        count: 14000,
        long: (p, r) => {
          const u = Math.max(0, Math.min(1, (-0.5 - p.z) / 1.05));
          return (0.2 + 0.16 * Math.sin(Math.PI * u)) * (0.55 + 0.6 * r);
        },
        tint: (_p, u, r) =>
          HIDE.plume
            .clone()
            .multiplyScalar(0.5 + 0.7 * u)
            .lerp(HIDE.cream, (r > 0.7 ? 0.75 : 0.2) * u * u),
        lay: (_p, n) => V(n.x * 0.5, n.y * 0.35 - 0.75, -0.95).normalize(),
        wide: 0.0045,
        lift: 0.55,
        seed: 5,
      },
      fine,
    ),
    fur,
  );

  const ear = new THREE.Color('#4a372c');
  const spark = bending(new THREE.MeshBasicMaterial({ color: '#fff4dc' }), uBend);
  for (const s of [-1, 1]) {
    const shell = egg([0, 0, 0], [0.012, 0.04, 0.028]);
    const hollow = egg([s * 0.012, 0.004, 0], [0.009, 0.03, 0.02]);
    const lobe = skinOf(
      (x, y, z) => Math.max(shell(x, y, z), -hollow(x, y, z)),
      [-0.03, -0.06, -0.05],
      [0.03, 0.06, 0.05],
      fine ? 0.005 : 0.008,
      () => ear,
    );
    add(
      lobe
        .rotateZ(-s * 0.45)
        .rotateX(-0.3)
        .translate(s * 0.072, 0.665, 0.585),
      skin,
    );
    add(new THREE.SphereGeometry(0.0165, 14, 10).translate(s * 0.059, 0.59, 0.745), black);
    add(new THREE.SphereGeometry(0.0042, 6, 5).translate(s * 0.073, 0.597, 0.752), spark);
  }
  add(new THREE.SphereGeometry(0.0235, 14, 10).scale(1, 0.9, 0.7).translate(0, 0.368, 1.2), black);

  // The collar, with a bell; the saddle, and the two bottles on it.
  const hoop = (tube: number, x: number, y: number, z: number) =>
    new THREE.TorusGeometry(1, tube, 6, 36).scale(x, y, z).rotateX(0.35).translate(0, 0.568, 0.46);
  add(hoop(0.13, 0.128, 0.148, 0.13), plum);
  add(hoop(0.035, 0.147, 0.167, 0.15), gold);
  add(new THREE.SphereGeometry(0.022, 12, 8).translate(0, 0.4, 0.53), gold);
  if (bottles) {
    const over = (a: number, z: number, off: number) =>
      V(-Math.sin(a) * (0.205 + off), 0.545 + Math.cos(a) * (0.228 + off), z);
    const cloth = Array.from({ length: 5 }, (_, i) =>
      Array.from({ length: 25 }, (_, j) => over((j / 12 - 1) * 1.75, 0.16 - 0.1 * i, 0)),
    );
    add(sheet(cloth), plum);
    for (const z of [0.16, -0.24]) {
      const edge = Array.from({ length: 13 }, (_, j) => over((j / 6 - 1) * 1.75, z, 0.003));
      add(new Hose(26, 6, () => 0.0085).lay(edge, V(0, 0, 1)).geo, gold);
    }
    for (const s of [-1, 1]) {
      const [x, y] = [s * 0.082, 0.82];
      const tank = new THREE.CapsuleGeometry(0.066, 0.24, 8, 24).rotateX(Math.PI / 2);
      add(tank.translate(x, y, -0.04), chrome);
      for (const z of [0.06, -0.14])
        add(new THREE.TorusGeometry(0.068, 0.0075, 6, 28).translate(x, y, z), gold);
      const tap = new THREE.CylinderGeometry(0.018, 0.022, 0.05, 12).rotateX(Math.PI / 2);
      add(tap.translate(x, y, 0.17), gold);
    }
  }
  bakeStill(trunk);

  // Shaggy legs, the front ones pale with dark bracelets, the claws folded under.
  const legSkin = mat({ vertexColors: true, roughness: 0.8 });
  const legFur = furMaterial(env);
  const claw = mat({ color: '#d9c3a0', roughness: 0.3 });
  const limb = (front: boolean) => {
    const knee: P3 = [0, -0.22, front ? 0.03 : -0.03];
    const solid = bodyOf([
      [rod([0, 0.02, 0], knee, front ? 0.068 : 0.085, front ? 0.052 : 0.055), 0],
      [rod(knee, [0, -0.44, 0], 0.052, 0.046), 0.03],
      [egg([0, -0.462, front ? 0.025 : 0.04], [0.05, 0.036, 0.075]), 0.03],
    ]);
    const tone = (y: number) => {
      if (!front) return HIDE.brown.clone().lerp(HIDE.dark, smooth(-0.2, -0.42, y));
      if (Math.abs(y + 0.37) < 0.03 || y < -0.455) return HIDE.dark.clone();
      return HIDE.cream.clone().lerp(HIDE.grey, smooth(-0.1, 0.02, y) * 0.8);
    };
    const shape = skinOf(solid, [-0.12, -0.51, -0.13], [0.12, 0.12, 0.14], cell, (_x, y) =>
      tone(y),
    );
    const hair = furOn(
      shape,
      {
        count: 4600,
        long: (p, r) => (front ? 0.035 : 0.06) * (p.y < -0.44 ? 0.35 : 1) * (0.6 + 0.7 * r),
        tint: (p, u, r) =>
          tone(p.y)
            .multiplyScalar(0.55 + 0.55 * u)
            .lerp(HIDE.cream, r > 0.8 ? 0.4 * u : 0),
        lay: () => V(0, -1, -0.25),
        wide: 0.0032,
        lift: 0.45,
        seed: 7,
      },
      fine,
    );
    return { shape, hair };
  };
  const [fore, hind] = [limb(true), limb(false)];
  const nail = new Hose(8, 5, (u) => 0.009 * (1 - u) + 0.0015).lay(
    [V(0, -0.468, 0.085), V(0, -0.462, 0.118), V(0, -0.49, 0.135)],
    V(0, 1, 0),
  ).geo;
  const legs = [
    [1, 0.3],
    [-1, 0.3],
    [1, -0.33],
    [-1, -0.33],
  ].map(([s, z], i) => {
    const leg = new THREE.Group();
    leg.position.set(s * 0.095, 0.5, z);
    const { shape, hair } = i < 2 ? fore : hind;
    add(shape, legSkin, leg);
    grow(hair, legFur, leg);
    if (fine) for (const k of [-1, 0, 1]) add(nail, claw, leg).position.x = k * 0.029;
    trunk.add(leg);
    return leg;
  });

  return {
    group,
    collar: V(0, 0.73, 0.42),
    update(t, phase, walk) {
      const cycle = phase * Math.PI * 2;
      legs.forEach((leg, i) => {
        const p = phase + [0, 0.5, 0.72, 0.22][i];
        const c = p - Math.floor(p);
        const down = 0.62;
        const swing = (c - down) / (1 - down);
        leg.rotation.x =
          -walk * SWING * (c < down ? 1 - (2 * c) / down : -Math.cos(Math.PI * swing));
        leg.position.y = 0.5 + (c < down ? 0 : walk * 0.05 * Math.sin(Math.PI * swing));
      });
      trunk.position.y = walk * 0.008 * Math.sin(cycle * 2);
      trunk.rotation.z = walk * 0.025 * Math.sin(cycle);
      uBend.value.set(
        0.07 * Math.sin(cycle + 1) * walk + 0.04 * Math.sin(t * 0.8),
        0.1 * Math.sin(cycle / 2) * walk + 0.12 * Math.sin(t * 0.5),
        0.22 * Math.sin(cycle - 1) * walk + 0.1 * Math.sin(t * 0.7),
        0.1 + 0.05 * Math.sin(cycle * 2) * walk,
      );
    },
    lie(t) {
      legs.forEach((leg, i) => {
        leg.rotation.x = [-0.75, -0.95, 0.75, 0.95][i] + 0.04 * Math.sin(t + i);
      });
      uBend.value.set(0.42 + 0.05 * Math.sin(t * 0.8), -0.3 + 0.08 * Math.sin(t * 0.5), 0.1, -0.42);
    },
    thin(share) {
      for (const g of furs) g.setDrawRange(0, 3 * Math.round((share * (g.index?.count ?? 0)) / 3));
    },
    dispose: () => letGo(group),
  };
}

/** How far a leg swings each way (radians), and so how far one cycle takes it (m). */
const SWING = 0.34;
export const PET_CYCLE = 0.59;
