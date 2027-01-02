/**
 * The compound as it stands on Mars (docs/specs/drive-sky-compound.md): flat domes of worn copper with
 * round warm windows, as everywhere in the game, tubes between them and the game's own pulse running
 * through the glass on top, from room to room in the order of the work. The big dome is the golden one.
 * In every roof is one great round window, and in it you see the thoughts of that room shine.
 */

import * as THREE from 'three';
import { copperSkin, Forge, halos, PULSE, type Shade } from '@/components/space/copper';
import { antennaMast, pipeRun, porthole, whips, windowFloor } from '@/components/space/flat-domes';
import { goldShell } from '@/components/space/golden-city';
import { AIR, AIR_GLSL } from '@/components/space/mars-air';
import { SAND, SAND_GLSL } from '@/components/space/mars-dunes';
import { later } from '@/components/space/slices';
import { BIG, DOMES, type Dome, MUSIC, MUSIC_TO, roofEye, WAY, WAYS } from '@/lib/art/sky-compound';
import { Glass } from './glass';
import { LOOK } from './look';

/** The game's kit is made for domes of sixty metres: it is built that large and shown that much smaller. */
export const KIT = 10;
const TAU = Math.PI * 2;
/** All that stand there: the rooms, and the music room as the last. */
const ALL: readonly Dome[] = [...DOMES, MUSIC];
const MUSIC_NR = DOMES.length;
/** The music room is one piece of glass: as wide as this, from this high up, and as much higher. */
const GLASS = { r: MUSIC.r * 0.965, y: MUSIC.r * 0.25, swell: MUSIC.r * 0.56 } as const;
/** Low and golden, from the left and a little before you. */
export const SUN = new THREE.Vector3(-0.78, 0.5, 0.38).normalize();
const f1 = (n: number) => n.toFixed(2);

const tilt = (z: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), z);

/** A room: a floor of round windows, a flat shell with a ring of them, and the great one on top. */
function dome(f: Forge, nr: number) {
  const r = ALL[nr].r * KIT;
  const eye = roofEye(nr);
  const [er, ey] = [eye.r * KIT, eye.y * KIT];
  const h = r * 0.25;
  windowFloor(f, r * 0.97, h, nr === BIG ? 26 : 18);
  if (nr === BIG)
    f.gilded(() => {
      // A cap of a greater ball, in gold triangles, open where the window is.
      const R = r * 1.15;
      const down = -r * 0.365;
      f.at(0, down, 0, 0, () => goldShell(f, R, 7, h * 0.95 - down, Math.sqrt(R * R - er * er)));
    });
  else {
    const open = Math.acos(er / (r * 0.97));
    const squash = (ey - h) / (r * 0.97 * Math.sin(open));
    f.turned(Forge.curve(r * 0.97, squash, 0, open, 9), [0, h, 0], 'copper', {
      seg: 48,
      plate: r * 0.2,
    });
    f.round(14, () => f.rib(r * 0.973, r * 0.014, squash, h, 0, 'sand', open));
    f.round(
      14,
      () => {
        const a = open * 0.46;
        f.at(Math.cos(a) * r * 0.975, h + Math.sin(a) * r * 0.975 * squash, 0, tilt(0.72), () =>
          porthole(f, r * 0.06),
        );
      },
      TAU / 28,
    );
  }
  const rim = () => {
    f.turned(
      [
        [er * 1.16, ey - r * 0.05],
        [er * 1.15, ey + r * 0.015],
        [er * 1.15, ey + r * 0.015],
        [er * 1.02, ey + r * 0.04],
        [er * 1.02, ey + r * 0.04],
        [er * 0.99, ey - r * 0.02],
      ],
      [0, 0, 0],
      'sand',
      { seg: 56, plate: r * 0.12 },
    );
    f.round(18, () =>
      f.box([er * 0.13, r * 0.02, er * 0.05], [er * 1.085, ey + r * 0.02, 0], 'burnt'),
    );
  };
  if (nr === BIG) f.gilded(rim);
  else rim();
  f.hoop(er * 1.0, r * 0.012, ey + r * 0.012, 'neon', 0, TAU, 56);
  f.round(6, () => f.lamp(er * 1.1, ey, 0, r * 0.5, 0.5, 0));
}

/** What holds the glass of the music room: the same floor as the others, and a ring of light. */
function glassFloor(f: Forge) {
  const [r, y] = [MUSIC.r * KIT, GLASS.y * KIT];
  windowFloor(f, r * 0.97, y, 18);
  f.hoop(GLASS.r * KIT * 1.01, r * 0.022, y, 'sand', 0, TAU, 64);
  f.hoop(GLASS.r * KIT * 1.012, r * 0.01, y + r * 0.03, 'neon', 0, TAU, 64);
}

/** Half a tube on the sand in hoops, and the pulse in its glass on top. */
function way(f: Forge, [a, b]: readonly [number, number], loop: boolean) {
  const [p, q] = [ALL[a], ALL[b]];
  const long = Math.hypot(q.x - p.x, q.z - p.z);
  const u = [(q.x - p.x) / long, (q.z - p.z) / long];
  const at = (s: number, y: number): [number, number, number] => [
    (p.x + u[0] * s) * KIT,
    y,
    (p.z + u[1] * s) * KIT,
  ];
  const [from, to] = [p.r * 0.94, long - q.r * 0.94];
  const r = (loop ? WAY.half : WAY.half * 0.72) * KIT;
  const some = (n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
  f.pipe(
    some(3).map((s) => at(s, r * 0.3)),
    r,
    'copper',
    18,
  );
  const turn = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(u[0], 0, u[1]),
  );
  for (const s of some(Math.max(3, Math.round((to - from) / 1.9))))
    f.at(...at(s, r * 0.3), turn, () => f.hoop(r * 1.02, r * 0.09, 0, 'sand', 0, TAU, 20));
  f.conduit(
    some(4).map((s) => at(s, r * 1.56)),
    loop ? 3.4 : 2.2,
    { every: 34 },
  );
}

function works(f: Forge) {
  ALL.forEach((d, nr) => {
    later(() =>
      f.at(d.x * KIT, 0, d.z * KIT, -d.out, () => (nr === MUSIC_NR ? glassFloor(f) : dome(f, nr))),
    );
  });
  later(() => {
    WAYS.forEach((w, i) => {
      way(f, w, i < 5);
    });
    for (const to of MUSIC_TO) way(f, [to, MUSIC_NR], false);
    // What listens and sends: masts, whips and pipes round the outer side of the loop.
    for (const [nr, a, h] of [
      [1, 0.75, 62],
      [2, 0.5, 84],
      [4, -0.6, 70],
      [5, -0.95, 54],
    ]) {
      const d = DOMES[nr];
      const out = d.out + a;
      f.at((d.x + Math.sin(out) * 8.6) * KIT, 0, (d.z + Math.cos(out) * 8.6) * KIT, out * 2, () =>
        antennaMast(f, h, h * 0.27),
      );
      f.at(
        (d.x + Math.sin(out + 0.5) * 7.9) * KIT,
        0,
        (d.z + Math.cos(out + 0.5) * 7.9) * KIT,
        out,
        () => whips(f, h * 0.8),
      );
    }
    for (const nr of [2, 4, 5]) {
      const d = DOMES[nr];
      f.at(d.x * KIT, 0, d.z * KIT, -d.out + Math.PI / 2 - 0.35, () =>
        pipeRun(
          f,
          [
            [d.r * 9.6, 6, 0],
            [d.r * 11.5, 5, 3],
            [d.r * 15, 3, -6],
            [d.r * 18, -5, 0],
          ],
          2,
        ),
      );
    }
  });
}

/** The sand it lies in: the game's own, with the long shadow of each dome and the warmth at its foot. */
function ground(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR, uDunes: SAND.uDunes },
    vertexShader:
      'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; ${AIR_GLSL}${SAND_GLSL}
      const vec3 TO = vec3(${SUN.toArray().map(f1).join(', ')});
      // Dark where the light has to pass a dome to come here, soft at the far end.
      float shade(vec2 c, float r){ vec2 q = vP.xz - c; vec2 away = -normalize(TO.xz); float along = dot(q, away); float side = abs(dot(q, vec2(-away.y, away.x)));
        float end = r * 1.9; float wide = r * sqrt(max(0.0, 1.0 - pow(max(along, 0.0) / end, 2.0))); return smoothstep(0.9, -0.5, side - wide) * step(0.0, along) * smoothstep(end, end * 0.55, along); }
      void main(){ vec2 gp = vP.xz * 19.0; float far = 60.0; vec3 c = marsSand(gp, far); vec3 n = marsDunes(gp, 0.82);
        float near = 99.0; float dark = 0.0; ${ALL.map((d) => `near = min(near, length(vP.xz - vec2(${f1(d.x)}, ${f1(d.z)})) - ${f1(d.r)}); dark = max(dark, shade(vec2(${f1(d.x)}, ${f1(d.z)}), ${f1(d.r)}));`).join(' ')}
        float sun = max(dot(n, TO), 0.0); vec3 light = vec3(1.0, 0.72, 0.44) * sun * 2.7 * (1.0 - 0.82 * dark) + vec3(0.42, 0.27, 0.3) * 0.75;
        c *= light; c += vec3(1.0, 0.42, 0.11) * 0.16 * exp(-max(near, 0.0) * 0.75);
        // The plain falls away into the dust.
        float out1 = length(vP.xz - vec2(0.0, 3.0)); c = mix(c, vec3(0.20, 0.085, 0.05), 0.75 * smoothstep(30.0, 78.0, out1));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(170, 48).rotateX(-Math.PI / 2), mat);
  m.position.y = -0.02;
  return m;
}

/** The great windows: dark glass, warm colours moving slowly behind it, one reflection. */
function eyes(uT: THREE.IUniform<number>): THREE.Group {
  const g = new THREE.Group();
  DOMES.forEach((d, nr) => {
    const eye = roofEye(nr);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT, uNr: { value: nr } },
      vertexShader:
        'varying vec2 vP; varying vec3 vN; varying vec3 vE; void main(){ vP = position.xz; vec4 e = modelViewMatrix * vec4(position, 1.0); vE = -e.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * e; }',
      fragmentShader: `uniform float uT; uniform float uNr; varying vec2 vP; varying vec3 vN; varying vec3 vE; ${LOOK}
        void main(){ float r = length(vP); float a = atan(vP.x, vP.y) / 6.2832; float big = step(${BIG - 0.5}, uNr) * step(uNr, ${BIG + 0.5});
          // Each room has a colour of its own; the big one has them all.
          float u = mix(uNr / 6.0 + 0.08 * sin(a * 6.2832 + uT * 0.12), a + uT * 0.006 + 0.15 * r, big);
          float breath = 0.85 + 0.15 * sin(uT * 0.5 + uNr * 1.3);
          vec3 c = vec3(0.059, 0.043, 0.035) + hueAt(u) * breath * (mix(0.16, 0.34, big) + 0.5 * pow(r, 5.0)) * smoothstep(0.0, 0.5, r + 0.25);
          float rim = pow(1.0 - clamp(dot(normalize(vN), normalize(vE)), 0.0, 1.0), 2.0); c += vec3(1.0, 0.8, 0.55) * rim * 0.25;
          vec2 s = vP - vec2(-0.46, -0.52); s = mat2(0.76, 0.65, -0.65, 0.76) * s; s.y *= 2.6; c += vec3(1.0, 0.9, 0.75) * 0.3 * pow(max(0.0, 1.0 - length(s) / 0.42), 1.6);
          gl_FragColor = vec4(grained(c, 0.1), 1.0); }`,
    });
    const lens = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 10, 0, TAU, 0, Math.PI / 2), mat);
    lens.scale.set(eye.r, eye.swell, eye.r);
    lens.position.set(d.x, eye.y, d.z);
    g.add(lens);
  });
  return g;
}

export interface Outside {
  group: THREE.Group;
  step(t: number): void;
  /** The dome of the music room moves with this (music.ts); null while there is no music. */
  hear(moves: readonly number[] | null, dt: number): void;
}

export function outside(uT: THREE.IUniform<number>): Outside {
  const group = new THREE.Group();
  const kit = new THREE.Group();
  kit.scale.setScalar(1 / KIT);
  const glass = new Glass(uT, {
    wide: GLASS.r,
    rise: GLASS.swell,
    spike: 2.4,
    rows: 6.5,
    sun: SUN,
  });
  glass.mesh.position.set(MUSIC.x, GLASS.y, MUSIC.z);
  group.add(ground(), eyes(uT), glass.mesh, kit);
  const f = new Forge();
  const shades = ALL.map((d): Shade => [d.x * KIT, d.r * KIT * 0.1, d.z * KIT, d.r * KIT * 0.72]);
  works(f);
  later(() => {
    const skin = copperSkin();
    skin.envMapIntensity = 1.3;
    kit.add(f.finish(SUN, shades, f.spills, skin), halos(f.spills, uT));
  });
  return {
    group,
    step(t) {
      PULSE.value = t;
      AIR.uAirT.value = t;
    },
    hear: (moves, dt) => glass.hear(moves, dt),
  };
}
