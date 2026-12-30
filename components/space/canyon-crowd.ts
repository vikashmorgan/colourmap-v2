/**
 * Everybody who watches the Canyon Race (docs/specs/drive-canyon-race.md). Asked 2026-12-27:
 * "bridges above, like pirates with rifles … standing guard, they're looking at the race or cheering
 * the race"; and 2026-12-28, "can you make those heads with the robot pack we've already designed?".
 * Who they are is components/canyon/folk.ts, where they stand and what they do is `WATCHERS`; here
 * they are drawn, a few drawings for all: the nearest in full, the rest lighter.
 */

import * as THREE from 'three';
import type { FolkName } from '@/components/canyon/folk';
import {
  FOLK_POSES,
  type FolkShape,
  folkShape,
  LEVELS,
  type Level,
} from '@/components/canyon/folk-pack';
import { MARS_GROUND } from '@/lib/art/space';
import { type Mood, onCanyon, WATCHERS, type Watcher } from '@/lib/art/space-canyon-land';
import { CAMPERS } from '@/lib/art/space-canyon-sights';
import { REGULARS } from '@/lib/art/space-canyon-start';
import { TOWNSFOLK } from '@/lib/art/space-canyon-town';
import { CANYON_SUN, canyonLight } from './canyon-land';
import { inAir } from './mars-air';

/** How tall one stands (m): bigger than a man, so they read from the saddle. */
export const TALL = 3.1;
/** How tall they are in the file (folk-pack.ts, m). */
const BAKED = 2.5;
/** How much bigger than they were made (m to m). */
export const GROWN = TALL / BAKED;
/** Up to how far they are drawn at all, and in full (m), and how many at most in full. */
export const SEEN = { far: 620, near: 46, desk: 14, phone: 5 } as const;

/** Steps a second of whoever walks, and how far forward a leg goes (radians). */
const STEP = { pace: 5.2, swing: 0.5, runs: 2.4 };

/** How a crowd moves in its drawing: from `position` and `normal` to `transformed` and `turned`. */
export interface Way {
  key: string;
  pars: string;
  move: string;
  uniforms?: Record<string, THREE.IUniform>;
  /** How much of its strong colours the dust has taken, 0 to 1. */
  dust: number;
  /** How bright their paint and cloth are, of what the file says. */
  bright: number;
}
const CROWD: Way = {
  key: 'canyon-crowd',
  pars: '',
  dust: 0.5,
  bright: 1,
  move: `
        float beat = uAirT * (4.2 + 1.6 * aWho.x) + aWho.x * 40.0;
        if (abs(aHow.y - 1.0) < 0.5) {
          float up = clamp((position.y - 2.0) * 0.9, 0.0, 1.0);
          transformed.y += up * 0.16 * sin(beat);
          transformed.x += up * 0.11 * sin(beat * 0.5 + 1.0);
        }
        if (abs(aHow.y - 2.0) < 0.5) {
          float low = clamp((1.7 - position.y) / 1.2, 0.0, 1.0);
          transformed.xz += low * low * vec2(0.08, 0.06) * (sin(uAirT * 2.1 + aWho.x * 30.0 + position.x * 2.0) + 0.6);
        }
        if (abs(aHow.y - 3.0) < 0.5) {
          float a = 0.5 * sin(uAirT * 0.55 + aWho.x * 50.0);
          mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
          transformed.xz = r * transformed.xz; turned.xz = r * turned.xz;
        }
        // Whoever walks swings their legs from the hip, as hard as they walk.
        if (aHow.y > 3.5) {
          float a = (aHow.y > 4.5 ? 1.0 : -1.0) * ${STEP.swing} * max(-aWho.y, 0.0) * sin(uAirT * ${STEP.pace} * (aWho.y < -1.2 ? ${STEP.runs} : 1.0) + aWho.x * 40.0);
          float hip = 1.55;
          mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
          transformed.yz = r * (transformed.yz - vec2(hip, 0.0)) + vec2(hip, 0.0); turned.yz = r * turned.yz;
        }
        // Those who cheer or walk bounce on their feet.
        transformed.y += abs(aWho.y) * 0.07 * abs(sin(beat * 0.5)) * step(0.2, position.y);`,
};

const skins = new Map<string, THREE.MeshBasicMaterial>();
/** One skin for all of them. `aPaint` and `aHow` (shine, how it moves) are each point's own; `aLit` is
 * the canyon's light where they stand, `aWho` their own beat and how lively, `aDye` their cloth's. */
export function crowdSkin(way: Way = CROWD): THREE.MeshBasicMaterial {
  const had = skins.get(way.key);
  if (had) return had;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const pass =
    'varying vec3 vOut; varying vec3 vLit; varying vec3 vPaint; varying float vShine; varying vec3 vOwn;';
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec3 aPaint; attribute vec2 aHow; attribute vec3 aLit; attribute vec2 aWho; attribute vec3 aDye; uniform float uAirT; ${pass} ${way.pars}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 turned = normal;
        ${way.move}
        vOut = normalize(mat3(instanceMatrix) * turned); vLit = aLit; vShine = aHow.x; vOwn = position;
        // Only cloth and leather are dyed; paint and metal are the robot's own.
        vPaint = aPaint * ${way.bright.toFixed(2)} * mix(aDye, vec3(1.0), step(0.12, aHow.x));`,
      );
  };
  mat.customProgramCacheKey = () => way.key;
  const skin = inAir(mat, {
    key: way.key,
    uniforms: { uCanyonSun: { value: CANYON_SUN }, ...way.uniforms },
    pars: `${pass} uniform vec3 uCanyonSun;`,
    colour: `
      vec3 n = normalize(vOut) * (gl_FrontFacing ? 1.0 : -1.0);
      vec3 eye = normalize(cameraPosition - vAirP);
      float worn = airNoise(vOwn.xy * 5.0 + vPaint.xy * 40.0) * 0.6 + airNoise(vOwn.zy * 14.0) * 0.4;
      float dusty = smoothstep(1.5, 0.0, vOwn.y);
      float metal = min(vShine, 1.0);
      // The dust takes the strong colours out of everything that has stood here for years.
      float grey = dot(vPaint, vec3(0.3, 0.55, 0.15));
      vec3 c = mix(vPaint, grey * vec3(1.25, 0.95, 0.68), ${way.dust.toFixed(2)}) * (0.8 + 0.4 * worn);
      c = mix(c, vec3(0.40, 0.235, 0.135), ${(0.6 * way.dust).toFixed(2)} * dusty * dusty);
      float face = max(dot(n, uCanyonSun), 0.0);
      vec3 sky = mix(vec3(0.36, 0.215, 0.145), vec3(0.80, 0.575, 0.42), 0.5 + 0.5 * n.y);
      c *= marsLit(vec3(2.65, 1.98, 1.30) * face * vLit.x + sky * vLit.y * 1.25) + vec3(3.1, 1.45, 0.52) * vLit.z;
      float glance = pow(max(dot(reflect(-uCanyonSun, n), eye), 0.0), 26.0);
      c += metal * marsLit(vec3(1.5, 1.05, 0.65) * 0.7 * glance * vLit.x + vec3(0.34, 0.22, 0.14) * pow(1.0 - max(dot(n, eye), 0.0), 3.0) * vLit.y);
      if (vShine > 1.5) c = vec3(1.25, 0.36, 0.05);
      diffuseColor.rgb = c;`,
  });
  skins.set(way.key, skin);
  return skin;
}

/** What the sun and the dust made of their cloth: as it was, paler, darker, greener, redder. */
export const DYES: [number, number, number][] = [
  [1, 1, 1],
  [1.35, 1.25, 1.1],
  [0.68, 0.66, 0.66],
  [0.86, 0.95, 0.74],
  [1.2, 0.88, 0.72],
];

const GUARDS: FolkName[] = ['watch', 'sentry'];
const RACERS: FolkName[] = ['ace', 'veteran', 'marshal'];
const TOWN: Partial<Record<Mood, FolkName[]>> = {
  lean: ['keeper', 'porter', 'marshal', 'pilgrim', 'drover', 'veteran', 'ace'],
  wave: ['keeper', 'marshal', 'veteran', 'ace'],
};

/** Who stands there: rifles are the guards'; the old racers and the people of the town have none. */
export function whoIs(w: Pick<Watcher, 'mood' | 'armed' | 'look'>, town = false): FolkName {
  const armed = w.armed && FOLK_POSES.watch.some((p) => p.mood === w.mood);
  const from = armed ? GUARDS : (town && TOWN[w.mood]) || RACERS;
  return from[Math.floor(((w.look * 13.7) % 1) * from.length)];
}

/** One of the crowd. Whoever moves about changes `at`, `yaw`, `lit` and `lively`. */
export interface Person {
  name: FolkName;
  mood: Mood;
  /** Over the ground of Mars. */
  at: [number, number, number];
  yaw: number;
  /** How wide and how tall, of the usual. */
  size: [number, number];
  lit: [number, number, number];
  beat: number;
  /** Leaning forward and to the side, on a slope or behind a load (radians). */
  tilt?: [number, number];
  /** What else they do in the race: `mood` may change to these. */
  also?: Mood[];
  /** Up to 1 for whoever cheers; for whoever walks, how much they do, as a number below 0: past -1.2
   * they run. */
  lively: number;
  dye: [number, number, number];
}

export const lightAt = (x: number, y: number, z: number): [number, number, number] => {
  const { s, off } = onCanyon(x, z);
  return canyonLight([x, y + 2, z], s, off, 0);
};

/** Everybody who keeps their place. */
export function watchers(): Person[] {
  const one = (w: Watcher, town: boolean): Person => {
    const tall = 0.93 + 0.15 * ((w.look * 7.3) % 1);
    return {
      name: whoIs(w, town),
      mood: w.mood,
      at: [...w.at],
      yaw: w.yaw,
      size: [tall * (0.95 + 0.14 * w.beat), tall],
      lit: lightAt(...w.at),
      beat: w.beat,
      lively: w.mood === 'cheer' || w.mood === 'wave' ? 1 : 0,
      dye: DYES[Math.floor(((w.look * 17.7) % 1) * DYES.length)],
    };
  };
  return [
    ...WATCHERS.map((w) => one(w, false)),
    ...REGULARS.map((w) => one(w, false)),
    ...[...TOWNSFOLK, ...CAMPERS].map((w) => one(w, true)),
  ];
}

interface Lot {
  level: Level;
  mesh: THREE.InstancedMesh;
  people: Person[];
}

export interface CrowdView {
  group: THREE.Group;
  /** Gives them their looks, once the file has come. */
  dress(shapes: Map<string, FolkShape>): void;
  /** Draws whoever `camera` can see, the nearest in full. */
  update(camera: THREE.Camera): void;
}

export function crowdView(people: Person[], phone = false): CrowdView {
  const group = new THREE.Group();
  group.name = 'crowd';
  group.position.y = MARS_GROUND;
  const lots = new Map<string, Lot>();
  const kind = (p: Person) => `${p.name} ${p.mood}`;
  const many = new Map<string, number>();
  for (const p of people)
    for (const mood of new Set([p.mood, ...(p.also ?? [])])) {
      const key = kind({ ...p, mood });
      many.set(key, (many.get(key) ?? 0) + 1);
    }
  const most = phone ? SEEN.phone : SEEN.desk;
  const [eye, ahead, o] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Object3D()];
  o.rotation.order = 'YXZ';

  const put = ({ mesh, people: here }: Lot) => {
    const { aLit, aWho, aDye } = mesh.geometry.attributes as Record<
      string,
      THREE.InstancedBufferAttribute
    >;
    here.forEach((p, i) => {
      o.position.set(...p.at);
      o.rotation.set(p.tilt?.[0] ?? 0, p.yaw, p.tilt?.[1] ?? 0);
      o.scale.set(p.size[0], p.size[1], p.size[1]);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      aLit.setXYZ(i, ...p.lit);
      aWho.setXY(i, p.beat, p.lively);
      aDye.setXYZ(i, ...p.dye);
    });
    mesh.count = here.length;
    mesh.visible = here.length > 0;
    if (!here.length) return;
    for (const a of [mesh.instanceMatrix, aLit, aWho, aDye]) a.needsUpdate = true;
  };

  return {
    group,
    dress(shapes) {
      for (const [key, n] of many) {
        const [name, mood] = key.split(' ') as [FolkName, Mood];
        for (const level of LEVELS) {
          const room = level === 'near' ? Math.min(n, most) : n;
          const geo = folkShape(shapes, name, mood, level, GROWN);
          for (const [a, size] of [
            ['aLit', 3],
            ['aWho', 2],
            ['aDye', 3],
          ] as const)
            geo.setAttribute(
              a,
              new THREE.InstancedBufferAttribute(new Float32Array(room * size), size),
            );
          const mesh = new THREE.InstancedMesh(geo, crowdSkin(), room);
          mesh.name = `${key} ${level}`;
          // Only who is before you is ever in it.
          mesh.frustumCulled = false;
          mesh.count = 0;
          mesh.visible = false;
          group.add(mesh);
          lots.set(mesh.name, { level, mesh, people: [] });
        }
      }
    },
    update(camera) {
      if (!lots.size) return;
      camera.getWorldPosition(eye);
      camera.getWorldDirection(ahead);
      for (const lot of lots.values()) lot.people = [];
      const seen: { p: Person; far: number }[] = [];
      for (const p of people) {
        const [x, y, z] = [p.at[0] - eye.x, p.at[1] + MARS_GROUND - eye.y, p.at[2] - eye.z];
        const far = Math.hypot(x, y, z);
        // Behind you, but for whoever is so close that an arm may still show.
        if (far > SEEN.far || x * ahead.x + y * ahead.y + z * ahead.z < -TALL) continue;
        seen.push({ p, far });
      }
      seen.sort((a, b) => a.far - b.far);
      seen.forEach(({ p, far }, i) => {
        const level = i < most && far < SEEN.near ? 'near' : 'far';
        lots.get(`${kind(p)} ${level}`)?.people.push(p);
      });
      for (const lot of lots.values()) put(lot);
    },
  };
}
