/**
 * Everybody who watches the Canyon Race (docs/specs/drive-canyon-race.md). Asked 2026-12-27:
 * "bridges above, like pirates with rifles … standing guard, they're looking at the race or cheering
 * the race". Space robot pirates: long open coats, black glass faces with one bar of light, rifles.
 * Where they stand and what they do is `WATCHERS`; here they are drawn, a few drawings for all.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARS_GROUND } from '@/lib/art/space';
import { CANYON_LENGTH, type Mood, onCanyon, WATCHERS } from '@/lib/art/space-canyon-land';
import { CAMPERS } from '@/lib/art/space-canyon-sights';
import { REGULARS } from '@/lib/art/space-canyon-start';
import { TOWNSFOLK } from '@/lib/art/space-canyon-town';
import { CANYON_SUN, canyonLight } from './canyon-land';
import { V } from './canyon-mine';
import { inAir } from './mars-air';

/** What a piece is made of (its place in the shader's list). */
const STUFF = { coat: 0, metal: 1, glass: 2, light: 3, leather: 4, lining: 5 } as const;
/** Which of them wear a piece: all; one kind of head; or only who is armed. */
const WHO = { all: 0, hood: 1, brim: 2, bald: 3, armed: 4, bare: 5 } as const;
/** How it moves: still, an arm that pumps, a hem in the wind, the head that follows the race, and the
 * two legs of whoever walks. */
const MOVE = { still: 0, arm: 1, hem: 2, head: 3, left: 4, right: 5 } as const;

type Stuff = keyof typeof STUFF;
interface How {
  who?: keyof typeof WHO;
  move?: keyof typeof MOVE;
}

/** How tall one stands (m): bigger than a man, so they read from the saddle. */
export const TALL = 3.1;
const SHOULDER = 1.52;

class Figure {
  parts: THREE.BufferGeometry[] = [];

  add(g: THREE.BufferGeometry, stuff: Stuff, how: How = {}) {
    const flat = g.index ? g.toNonIndexed() : g;
    const n = flat.attributes.position.count;
    const is = new Float32Array(n * 3);
    for (let i = 0; i < n; i++)
      is.set([STUFF[stuff], WHO[how.who ?? 'all'], MOVE[how.move ?? 'still']], i * 3);
    flat.setAttribute('aIs', new THREE.BufferAttribute(is, 3));
    flat.deleteAttribute('uv');
    this.parts.push(flat);
  }

  /** A limb from a to b, `r0` thick there and `r1` here. */
  limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, stuff: Stuff, how?: How) {
    const long = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r1, r0, long, 7, 1);
    const turn = new THREE.Quaternion().setFromUnitVectors(
      V(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
    g.applyQuaternion(turn);
    const mid = a.clone().lerp(b, 0.5);
    this.add(g.translate(mid.x, mid.y, mid.z), stuff, how);
  }

  box(size: [number, number, number], at: THREE.Vector3, stuff: Stuff, how?: How) {
    this.add(new THREE.BoxGeometry(...size).translate(at.x, at.y, at.z), stuff, how);
  }

  ball(r: number, squash: [number, number, number], at: THREE.Vector3, stuff: Stuff, how?: How) {
    this.add(
      new THREE.SphereGeometry(r, 12, 8).scale(...squash).translate(at.x, at.y, at.z),
      stuff,
      how,
    );
  }

  /** Cloth hung round them, open in front (+z): rings of [how wide, how high]. */
  cloth(rings: [number, number][], gap: number, folds: number, stuff: Stuff, how?: How) {
    const n = 20;
    const pos: number[] = [];
    const at = (j: number, i: number) => {
      const [r, y] = rings[j];
      const a = gap + ((Math.PI * 2 - gap * 2) * i) / n;
      const low = j / (rings.length - 1);
      const w = r * (1 + folds * low * Math.sin(i * 2.4 + 1));
      return [Math.sin(a) * w, y, Math.cos(a) * w * 0.72];
    };
    for (let j = 0; j < rings.length - 1; j++)
      for (let i = 0; i < n; i++)
        pos.push(
          ...at(j, i),
          ...at(j + 1, i),
          ...at(j, i + 1),
          ...at(j, i + 1),
          ...at(j + 1, i),
          ...at(j + 1, i + 1),
        );
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    this.add(g, stuff, how);
  }
}

/** The rifle along +y from its grip: stock, body, a long barrel, a sight. */
function rifle(f: Figure, grip: THREE.Vector3, way: THREE.Vector3, how: How) {
  const w = way.clone().normalize();
  const at = (k: number) => grip.clone().addScaledVector(w, k);
  f.limb(at(-0.42), at(-0.1), 0.055, 0.035, 'leather', how);
  f.limb(at(-0.1), at(0.42), 0.045, 0.04, 'metal', how);
  f.limb(at(0.42), at(1.08), 0.022, 0.018, 'metal', how);
  f.limb(at(0.98), at(1.12), 0.032, 0.032, 'metal', how);
  const up = V(0, 0, 1).cross(w).normalize().multiplyScalar(0.07);
  f.limb(at(0.05).add(up), at(0.34).add(up), 0.022, 0.022, 'metal', how);
}

/** A sleeve from the shoulder over the elbow to the wrist, a cuff and a metal hand. */
function arm(f: Figure, side: number, elbow: THREE.Vector3, hand: THREE.Vector3, how?: How) {
  const from = V(side * 0.235, SHOULDER - 0.06, 0);
  f.limb(from, elbow, 0.085, 0.07, 'coat', how);
  const wrist = elbow.clone().lerp(hand, 0.82);
  f.limb(elbow, wrist, 0.068, 0.085, 'coat', how);
  f.limb(wrist, hand, 0.035, 0.04, 'metal', how);
  f.ball(0.055, [1, 1.1, 0.8], hand, 'metal', how);
}

export function figure(mood: Mood): THREE.BufferGeometry {
  const f = new Figure();
  const lean = mood === 'lean';
  const walk = mood === 'walk';
  // Legs apart, in tall boots.
  for (const k of [-1, 1]) {
    const foot = V(k * (lean ? 0.12 : 0.17), 0, walk ? 0.02 : k * (mood === 'guard' ? 0.05 : 0.1));
    const step: How = walk ? { move: k < 0 ? 'left' : 'right' } : {};
    const knee = V(k * 0.14, 0.5, foot.z + 0.05);
    f.limb(V(k * 0.1, 0.95, 0), knee, 0.095, 0.075, 'leather', step);
    f.limb(knee, foot.clone().setY(0.06), 0.085, 0.065, 'leather', step);
    f.limb(knee.clone().setY(0.46), knee.clone().setY(0.56), 0.095, 0.095, 'metal', step);
    f.box([0.12, 0.09, 0.27], foot.clone().add(V(0, 0.045, 0.05)), 'leather', step);
  }
  // The body shows where the coat is open: ribs of metal, a small light, a belt.
  f.limb(V(0, 0.9, 0), V(0, 1.12, 0), 0.13, 0.1, 'metal');
  f.box([0.33, 0.34, 0.2], V(0, 1.32, 0), 'metal');
  for (const y of [1.22, 1.3, 1.38]) f.box([0.24, 0.035, 0.03], V(0, y, 0.115), 'leather');
  f.box([0.05, 0.05, 0.03], V(0.07, 1.45, 0.11), 'light');
  f.box([0.36, 0.07, 0.22], V(0, 0.98, 0), 'leather');
  // The long coat, open, and its lining; a wide collar and shoulders.
  const fall: [number, number][] = [
    [0.13, SHOULDER + 0.06],
    [0.265, SHOULDER],
    [0.275, 1.3],
    [0.235, 1.02],
    [0.3, 0.7],
    [0.385, 0.3],
  ];
  f.cloth(fall, 0.42, 0.13, 'coat', { move: 'hem' });
  f.cloth(fall.map(([r, y]): [number, number] => [r - 0.012, y]).reverse(), 0.42, 0.13, 'lining', {
    move: 'hem',
  });
  f.cloth(
    [
      [0.19, SHOULDER + 0.21],
      [0.15, SHOULDER + 0.05],
      [0.22, SHOULDER],
    ],
    0.75,
    0,
    'coat',
  );
  for (const k of [-1, 1]) f.ball(0.115, [1.15, 0.7, 1], V(k * 0.25, SHOULDER - 0.01, 0), 'metal');
  // A black glass face with its bar of light, and one of three ways to cover it.
  const head = V(0, SHOULDER + 0.24, 0.02);
  const h: How = { move: 'head' };
  f.limb(V(0, SHOULDER - 0.02, 0), head, 0.05, 0.05, 'metal', h);
  f.ball(0.125, [0.86, 1.12, 0.98], head, 'glass', h);
  f.box([0.15, 0.022, 0.03], head.clone().add(V(0, 0.02, 0.112)), 'light', h);
  f.box([0.13, 0.07, 0.09], head.clone().add(V(0, -0.1, 0.055)), 'metal', h);
  for (const k of [-1, 1])
    f.limb(
      head.clone().add(V(k * 0.105, -0.02, 0)),
      head.clone().add(V(k * 0.145, -0.02, 0)),
      0.045,
      0.04,
      'metal',
      h,
    );
  const hood = new THREE.SphereGeometry(0.175, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  hood.rotateX(-0.62).scale(0.95, 1.08, 1.05);
  f.add(hood.translate(head.x, head.y, head.z - 0.025), 'coat', { move: 'head', who: 'hood' });
  f.limb(head.clone().add(V(0, 0.075, 0)), head.clone().add(V(0, 0.09, 0)), 0.27, 0.25, 'leather', {
    move: 'head',
    who: 'brim',
  });
  f.limb(
    head.clone().add(V(0, 0.08, -0.01)),
    head.clone().add(V(0, 0.22, -0.02)),
    0.13,
    0.1,
    'leather',
    { move: 'head', who: 'brim' },
  );
  f.limb(
    head.clone().add(V(0.08, 0.08, -0.05)),
    head.clone().add(V(0.12, 0.42, -0.1)),
    0.012,
    0.007,
    'metal',
    { move: 'head', who: 'bald' },
  );
  f.box([0.05, 0.05, 0.2], head.clone().add(V(0, 0.14, -0.02)), 'metal', {
    move: 'head',
    who: 'bald',
  });
  // What the arms do, and the rifle.
  const pump: How = { move: 'arm' };
  if (mood === 'guard') {
    // Held across the chest, ready.
    arm(f, -1, V(-0.4, 1.2, 0.06), V(-0.14, 1.08, 0.32));
    arm(f, 1, V(0.39, 1.18, 0.14), V(0.17, 1.32, 0.36));
    rifle(f, V(-0.13, 1.09, 0.34), V(0.72, 0.62, 0.1), { who: 'armed' });
  } else if (mood === 'cheer') {
    // Rifle, or fist, up in the air.
    arm(f, 1, V(0.42, 1.72, 0.06), V(0.4, 2.02, 0.1), pump);
    rifle(f, V(0.4, 2.03, 0.1), V(-0.75, 0.62, 0.1), { who: 'armed', move: 'arm' });
    arm(f, -1, V(-0.46, 1.26, 0.02), V(-0.42, 1.5, 0.28));
  } else if (mood === 'wave') {
    arm(f, -1, V(-0.45, 1.68, 0.03), V(-0.56, 2, 0.06), pump);
    arm(f, 1, V(0.45, 1.68, 0.03), V(0.6, 1.98, 0.08), pump);
  } else if (walk) {
    // A tall staff in one hand, the other on the strap; a pack as wide as they are, a rolled blanket
    // and a pot on it.
    arm(f, 1, V(0.38, 1.22, 0.1), V(0.42, 1.24, 0.36));
    f.limb(V(0.44, 0.02, 0.42), V(0.41, 2.05, 0.34), 0.02, 0.026, 'leather');
    f.limb(V(0.41, 1.9, 0.34), V(0.41, 2.06, 0.34), 0.035, 0.03, 'light');
    arm(f, -1, V(-0.36, 1.2, 0.08), V(-0.17, 1.32, 0.2));
    f.box([0.52, 0.72, 0.32], V(0, 1.3, -0.36), 'lining');
    f.box([0.56, 0.12, 0.36], V(0, 1.6, -0.36), 'leather');
    f.limb(V(-0.42, 1.76, -0.36), V(0.42, 1.76, -0.36), 0.13, 0.13, 'coat');
    for (const k of [-1, 1]) {
      f.limb(V(k * 0.3, 1.76, -0.36), V(k * 0.24, 1.76, -0.36), 0.14, 0.14, 'leather');
      f.limb(V(k * 0.18, 1.62, -0.2), V(k * 0.17, 1.2, 0.14), 0.03, 0.03, 'leather');
      f.box([0.14, 0.3, 0.2], V(k * 0.32, 1.16, -0.36), 'leather');
    }
    f.ball(0.11, [1, 0.8, 1], V(0.12, 0.92, -0.5), 'metal');
  } else {
    // At ease: rifle over the shoulder, the other hand on the belt.
    arm(f, 1, V(0.36, 1.2, 0.08), V(0.24, 1.34, 0.34));
    rifle(f, V(0.24, 1.36, 0.3), V(0.06, 0.6, -0.75), { who: 'armed' });
    arm(f, -1, V(-0.45, 1.24, -0.04), V(-0.24, 1.02, 0.12));
  }
  const g = mergeGeometries(f.parts) as THREE.BufferGeometry;
  for (const p of f.parts) p.dispose();
  const k = TALL / 1.9;
  return g.scale(k, k, k);
}

let cloth: THREE.MeshBasicMaterial | null = null;
/** Steps a second of whoever walks, and how far forward a leg goes (radians). */
const STEP = { pace: 5.2, swing: 0.5 };
/** One skin for all of them. `aLit` is the canyon's light where they stand; `aWho` which head, whether
 * armed, their own beat, and how lively. */
export function crowdSkin(): THREE.MeshBasicMaterial {
  if (cloth) return cloth;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const pass =
    'varying vec3 vOut; varying vec3 vLit; varying vec3 vCoat; varying vec2 vIs; varying vec3 vOwn;';
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec3 aIs; attribute vec3 aLit; attribute vec4 aWho; attribute vec3 aCoat; uniform float uAirT; ${pass}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float beat = uAirT * (4.2 + 1.6 * aWho.z) + aWho.z * 40.0;
        // What this one does not wear is folded away to nothing.
        bool wears = aIs.y < 0.5 || (aIs.y < 3.5 ? abs(aIs.y - aWho.x) < 0.5 : aWho.y > 0.5);
        if (!wears) transformed = vec3(0.0, 1.0, 0.0);
        vec3 turned = normal;
        if (abs(aIs.z - 1.0) < 0.5) {
          float up = clamp((position.y - 2.2) * 0.9, 0.0, 1.0);
          transformed.y += up * 0.16 * sin(beat);
          transformed.x += up * 0.11 * sin(beat * 0.5 + 1.0);
        }
        if (abs(aIs.z - 2.0) < 0.5) {
          float low = clamp((1.7 - position.y) / 1.2, 0.0, 1.0);
          transformed.xz += low * low * vec2(0.10, 0.07) * (sin(uAirT * 2.1 + aWho.z * 30.0 + position.x * 2.0) + 0.6);
        }
        if (abs(aIs.z - 3.0) < 0.5) {
          float a = 0.5 * sin(uAirT * 0.55 + aWho.z * 50.0);
          mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
          transformed.xz = r * transformed.xz; turned.xz = r * turned.xz;
        }
        // Whoever walks swings their legs from the hip, as hard as they walk (aWho.w).
        if (aIs.z > 3.5) {
          float a = (aIs.z > 4.5 ? 1.0 : -1.0) * ${STEP.swing} * aWho.w * sin(uAirT * ${STEP.pace} + aWho.z * 40.0);
          float hip = 1.55;
          mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
          transformed.yz = r * (transformed.yz - vec2(hip, 0.0)) + vec2(hip, 0.0); turned.yz = r * turned.yz;
        }
        // Those who cheer bounce on their feet.
        transformed.y += aWho.w * 0.07 * abs(sin(beat * 0.5)) * step(0.2, position.y);
        vOut = normalize(mat3(instanceMatrix) * turned); vLit = aLit; vCoat = aCoat; vIs = aIs.xy; vOwn = position;`,
      );
  };
  mat.customProgramCacheKey = () => 'canyon-crowd';
  cloth = inAir(mat, {
    key: 'canyon-crowd',
    uniforms: { uCanyonSun: { value: CANYON_SUN } },
    pars: `${pass} uniform vec3 uCanyonSun;`,
    colour: `
      vec3 n = normalize(vOut) * (gl_FrontFacing ? 1.0 : -1.0);
      vec3 eye = normalize(cameraPosition - vAirP);
      float worn = airNoise(vOwn.xy * 5.0 + vCoat.xy * 40.0) * 0.6 + airNoise(vOwn.zy * 14.0) * 0.4;
      float dusty = smoothstep(1.5, 0.0, vOwn.y);
      vec3 c = vCoat * (0.72 + 0.55 * worn);
      float shine = 0.0;
      if (vIs.x > 4.5) c = vCoat * 0.45;
      else if (vIs.x > 3.5) c = vec3(0.075, 0.042, 0.028) * (0.7 + 0.6 * worn);
      else if (vIs.x > 1.5) { c = vec3(0.012); shine = 1.0; }
      else if (vIs.x > 0.5) { c = mix(vec3(0.075, 0.045, 0.03), vec3(0.20, 0.115, 0.065), worn); shine = 0.55; }
      c = mix(c, vec3(0.40, 0.235, 0.135), 0.3 * dusty * dusty * (1.0 - shine) * (vIs.x > 3.5 && vIs.x < 4.5 ? 0.3 : 1.0));
      float face = max(dot(n, uCanyonSun), 0.0);
      vec3 sky = mix(vec3(0.36, 0.215, 0.145), vec3(0.80, 0.575, 0.42), 0.5 + 0.5 * n.y);
      c *= marsLit(vec3(2.65, 1.98, 1.30) * face * vLit.x + sky * vLit.y * 1.25) + vec3(3.1, 1.45, 0.52) * vLit.z;
      float glance = pow(max(dot(reflect(-uCanyonSun, n), eye), 0.0), 26.0);
      c += shine * marsLit(vec3(1.5, 1.05, 0.65) * glance * vLit.x + vec3(0.34, 0.22, 0.14) * pow(1.0 - max(dot(n, eye), 0.0), 3.0) * vLit.y);
      if (vIs.x > 2.5 && vIs.x < 3.5) c = vec3(2.6, 1.15, 0.28);
      diffuseColor.rgb = c;`,
  });
  return cloth;
}

/** Their coats: old browns, bone, rust, a faded olive. */
export const COATS = [
  '#3a2519',
  '#6a4329',
  '#231c18',
  '#8a6a48',
  '#4a2519',
  '#46402f',
  '#a08a68',
].map((c) => new THREE.Color(c));

/** Stretches of the loop, each drawn on its own, so only who is near is drawn at all. */
export const SECTIONS = 8;

export function crowd(): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const lots = new Map<string, typeof WATCHERS>();
  for (const w of [...WATCHERS, ...TOWNSFOLK, ...REGULARS, ...CAMPERS]) {
    const { s } = onCanyon(w.at[0], w.at[2]);
    const key = `${w.mood} ${Math.floor((s / CANYON_LENGTH) * SECTIONS)}`;
    lots.set(key, [...(lots.get(key) ?? []), w]);
  }
  const shapes = new Map<string, THREE.BufferGeometry>();
  const o = new THREE.Object3D();
  for (const [key, list] of lots) {
    const mood = list[0].mood;
    const base = shapes.get(mood) ?? figure(mood);
    shapes.set(mood, base);
    const geo = base.clone();
    const m = new THREE.InstancedMesh(geo, crowdSkin(), list.length);
    const lit = new Float32Array(list.length * 3);
    const who = new Float32Array(list.length * 4);
    const coat = new Float32Array(list.length * 3);
    list.forEach((w, i) => {
      o.position.set(...w.at);
      o.rotation.set(0, w.yaw, 0);
      const k = 0.93 + 0.15 * ((w.look * 7.3) % 1);
      o.scale.set(k * (0.95 + 0.14 * w.beat), k, k);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const { s, off } = onCanyon(w.at[0], w.at[2]);
      lit.set(canyonLight([w.at[0], w.at[1] + 2, w.at[2]], s, off, 0), i * 3);
      const lively = mood === 'cheer' || mood === 'wave' ? 1 : 0;
      who.set([1 + Math.floor(w.look * 2.99), w.armed ? 1 : 0, w.beat, lively], i * 4);
      coat.set(COATS[Math.floor(((w.look * 17.7) % 1) * COATS.length)].toArray(), i * 3);
    });
    geo.setAttribute('aLit', new THREE.InstancedBufferAttribute(lit, 3));
    geo.setAttribute('aWho', new THREE.InstancedBufferAttribute(who, 4));
    geo.setAttribute('aCoat', new THREE.InstancedBufferAttribute(coat, 3));
    m.computeBoundingSphere();
    m.userData.crowd = key;
    group.add(m);
  }
  return group;
}
