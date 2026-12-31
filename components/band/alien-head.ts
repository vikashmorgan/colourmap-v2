/**
 * The electric guitarist's head (docs/specs/drive-band.md): a blue face without a nose, warm yellow eyes
 * under heavy lids and a low brow, a biker's moustache of soft arms, and his afro. He scowls, smirks,
 * howls, and shuts his eyes when a solo carries him away. The neck is one skin with the
 * head and bends between it and the chest.
 */

import * as THREE from 'three';
import {
  ball,
  body,
  carve,
  egg,
  melt,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
  V,
} from '@/components/dali/solids';
import { CHEST, HEAD, type TowerRobot } from '@/components/tower/robots';
import { afroShape, moustacheShape, soft } from './alien-hair';
import { flesh, SKIN, shade } from './alien-hand';
import type { BandHead } from './heads';

/** The head on its bone: how much bigger than drawn, and how high. */
const SIZE = 1.32;
const UP = 0.25;
/** His left eye, in the space of the head. */
export const EYE = { x: 0.042, y: 0.012, r: 0.0285, up: 0.62, low: 0.52, yaw: 0.27, tilt: -0.05 };
const MOUTH = { y: -0.048, w: 0.038, curve: 0.004, lip: 0.0067 };
/** Under this only the clothes and his chest are left. */
const NAPE = -0.165;

const both =
  (f: Solid): Solid =>
  (x, y, z) =>
    f(Math.abs(x), y, z);
/** Where the solid begins, coming from in front. */
function front(f: Solid, x: number, y: number) {
  let z = 0.3;
  for (let i = 0; i < 200; i++) {
    const d = f(x, y, z);
    if (d < 0.0002) break;
    z -= Math.max(0.0004, d * 0.5);
  }
  return z;
}
/** A line of rods, each point with its own thickness. */
function line(pts: P3[], r: number[]): Solid {
  const parts = pts.slice(1).map((p, i) => rod(pts[i], p, r[i], r[i + 1]));
  return (x, y, z) => {
    let d = 9;
    for (const f of parts) d = Math.min(d, f(x, y, z));
    return d;
  };
}

const skull: Solid = body([
  [egg([0, 0.038, -0.013], [0.088, 0.082, 0.092]), 0],
  [egg([0, -0.034, 0.008], [0.078, 0.053, 0.072]), 0.05],
  [
    both(
      line(
        [
          [0.078, -0.005, -0.012],
          [0.07, -0.05, 0.011],
          [0.029, -0.078, 0.047],
        ],
        [0.018, 0.018, 0.0165],
      ),
    ),
    0.03,
  ],
  [egg([0, -0.075, 0.051], [0.029, 0.018, 0.022]), 0.03],
  [egg([0, 0.036, 0.05], [0.034, 0.03, 0.0285]), 0.03],
]);

/** The left eye: its middle, and the way from the head's space into its own. */
const eye = (() => {
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, EYE.yaw, EYE.tilt, 'YXZ'));
  const ahead = V(0, 0, 1).applyQuaternion(turn);
  const at = V(EYE.x, EYE.y, front(skull, EYE.x, EYE.y)).addScaledVector(ahead, -EYE.r * 0.6);
  const back = turn.clone().invert();
  const p = V(0, 0, 0);
  const into = (x: number, y: number, z: number) =>
    p.set(Math.abs(x) - at.x, y - at.y, z - at.z).applyQuaternion(back);
  /** How far outside the opening between the lids a point in front of the eye is. */
  const open = (u: number, v: number) => {
    const high = (v > 0 ? EYE.up : EYE.low) * EYE.r;
    return (Math.hypot(u / EYE.r, v / high) - 1) * high;
  };
  return { at, turn, ahead, into, open };
})();

/** The whole face as one solid. */
const face: Solid = (() => {
  const R = EYE.r;
  const lids: Solid = (x, y, z) => {
    let d = skull(x, y, z);
    if (z < -0.02) return d;
    const { x: u, y: v, z: w } = eye.into(x, y, z);
    if (Math.abs(u) > R * 2.6 || Math.abs(v) > R * 2.6 || w < -R) return d;
    d = melt(d, Math.hypot(u, v, w) - R * 1.11, R * 0.34);
    if (w <= 0) return d;
    // A soft fold over the eye and one under it, and the rim of the lids.
    const out = eye.open(u, v);
    const near = smooth(R * 0.5, 0, Math.abs(d));
    const bump = (at: number, wide: number) => Math.exp(-(((out - R * at) / (R * wide)) ** 2));
    d += near * R * (v > 0 ? 0.034 * bump(0.3, 0.075) : 0.02 * bump(0.36, 0.11));
    d -= near * R * 0.05 * bump(0.07, 0.08);
    return carve(d, -Math.max(out, R * 0.3 - w), R * 0.05);
  };
  const on = (f: Solid, x: number, y: number, deep: number): P3 => [
    x,
    y,
    front(f, Math.max(0, x), y) - deep,
  ];
  const high = EYE.y + R * 1.42;
  const brow = both(
    line(
      [
        on(lids, EYE.x - R * 1.05, high - 0.015, 0.0012),
        on(lids, EYE.x - R * 0.1, high - 0.003, 0.001),
        on(lids, EYE.x + R * 1.05, high - 0.004, 0.002),
      ],
      [0.0064, 0.0068, 0.003],
    ),
  );
  const browed: Solid = (x, y, z) => melt(lids(x, y, z), brow(x, y, z), 0.014);
  const cheek = both(ball(on(browed, MOUTH.w * 1.12, MOUTH.y + 0.017, 0.0115), 0.0148));
  const smiling: Solid = (x, y, z) => melt(browed(x, y, z), cheek(x, y, z), 0.018);

  const { y: my, w, curve, lip } = MOUTH;
  const pts = Array.from({ length: 11 }, (_, i) => {
    const u = i / 10;
    const y = my + curve * u * u - lip * 0.18 * Math.exp(-((u / 0.16) ** 2));
    return [u * w, y, front(smiling, u * w, y)] as P3;
  });
  const run = (dy: number, r: number, dz: number, fade: number) => {
    const t = pts.map((_, i) => Math.max(0.08, 1 - (i / 10) ** fade));
    return both(
      line(
        pts.map(([x, y, z], i): P3 => [x, y + dy * t[i], z + dz]),
        t.map((k) => r * k),
      ),
    );
  };
  const upper = run(lip * 0.62, lip * 0.7, -lip * 0.2, 1.6);
  const lower = run(-lip * 0.8, lip * 0.95, -lip * 0.2, 2.2);
  const cut = run(0, 0.0018, lip * 0.5, 8);
  const deep = run(0, 0.0026, 0, 9);
  return (x, y, z) => {
    const d = smiling(x, y, z);
    if (Math.abs(y - my) > 0.04 || z < 0) return d;
    const lips = melt(melt(d, upper(x, y, z), lip * 0.4), lower(x, y, z), lip * 0.4);
    return carve(carve(lips, -cut(x, y, z), 0.0022), -deep(x, y, z), 0.0022);
  };
})();

const neck = line(
  [
    [0, -0.03, -0.022],
    [0, -0.14, -0.03],
    [0, -0.26, -0.035],
  ],
  [0.0377, 0.0353, 0.0443],
);
const whole: Solid = (x, y, z) => {
  const d = face(x, y, z);
  return y < 0.06 ? melt(d, neck(x, y, z), 0.04) : d;
};

/** Big, round and bright, with a light in it that does not depend on the lamps. */
function iris(env: THREE.Texture | null) {
  const m = new THREE.MeshStandardMaterial({
    roughness: 0.05,
    envMap: env,
    envMapIntensity: 0.5,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = `varying vec3 vEye;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvEye = normalize(position);',
    );
    s.fragmentShader = `varying vec3 vEye;\n${s.fragmentShader}`
      .replace(
        '#include <color_fragment>',
        `vec3 q = normalize(vEye);
      float a = acos(clamp(q.z, -1., 1.)) / 1.1;
      float an = atan(q.y, q.x);
      float rays = .5 + .5 * sin(an * 23. + 2. * sin(an * 7.)) * sin(an * 41.);
      float inside = 1. - smoothstep(.93, 1.03, a);
      vec3 tone = vec3(1., .5, .045) * (.68 + .36 * rays) * (1.12 - .45 * smoothstep(.7, 1., a));
      tone *= smoothstep(.36, .42, a);
      diffuseColor.rgb = mix(vec3(.05), tone, inside);
      float spark = smoothstep(.985, .992, dot(q, normalize(vec3(-.3, .36, 1.))))
        + .4 * smoothstep(.9965, .9985, dot(q, normalize(vec3(.24, -.2, 1.))));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
      totalEmissiveRadiance += tone * inside * .55 + vec3(spark);`,
      );
  };
  m.customProgramCacheKey = () => 'alien-iris';
  return m;
}

const DARK = new THREE.Color('#0a0614');
const near = (x: number, y: number, at: [number, number], wide: number, high = wide) =>
  Math.exp(-(((x - at[0]) / wide) ** 2) - ((y - at[1]) / high) ** 2);
const BROW = EYE.y + EYE.r * 1.42;
/** Where every point of his face goes when he scowls, smirks (on his left) and howls. */
const MOVES: ((x: number, y: number) => P3)[] = [
  (x, y) => {
    const s = Math.sign(x);
    const inner = near(Math.abs(x), y, [0.02, BROW - 0.012], 0.02, 0.013);
    const mouth = near(Math.abs(x), y, [MOUTH.w, MOUTH.y], 0.014);
    return [-s * 0.004 * inner, -0.0085 * inner - 0.0045 * mouth, 0.004 * inner];
  },
  (x, y) => {
    const corner = near(x, y, [MOUTH.w, MOUTH.y + 0.003], 0.02);
    const brow = near(x, y, [EYE.x + 0.006, BROW - 0.003], 0.03, 0.014);
    return [0.005 * corner, 0.0125 * corner + 0.0085 * brow, 0.002 * corner];
  },
  (x, y) => {
    const across = Math.max(0, 1 - (x / (MOUTH.w * 0.92)) ** 2);
    const below = MOUTH.y - y;
    const chin = smooth(0, 0.0022, below) * smooth(0.055, 0.02, below);
    const lip = smooth(-0.0022, 0, below) - 1;
    const upper = -lip * smooth(-0.02, -0.004, below);
    return [0, 0.0035 * upper * across - 0.0165 * chin * across ** 0.7, -0.002 * chin * across];
  },
];

/** What is on his face, 0 to 1 each, from the time and how loud he plays. */
export function mood(t: number, loud: number) {
  const slow = 0.5 + 0.5 * Math.sin(t * 0.9);
  const howl = smooth(0.45, 0.8, loud) * smooth(0.35, 0.8, Math.sin(t * 1.15 + 1));
  const smirk = smooth(0.45, 0.85, Math.sin(t * 0.47 + 0.6)) * (1 - howl);
  return {
    howl,
    smirk,
    scowl: Math.max(0, 0.3 + 0.7 * loud * (0.55 + 0.45 * slow) - 0.35 * smirk),
  };
}

export interface AlienHead extends BandHead {
  hair: THREE.Mesh;
  moustache: THREE.Mesh;
}

/** Puts his head on the bones. `chest` is the body under his shirt, in the space of the chest. */
export function alienHead(
  robot: TowerRobot,
  chest: Solid,
  env: THREE.Texture | null,
  fine = true,
): AlienHead {
  const g = new THREE.Group();
  g.scale.setScalar(SIZE);
  g.position.set(0, UP, 0);
  robot.bones[HEAD].add(g);
  const skin = flesh(env);
  const p = V(0, 0, 0);
  const n = V(0, 0, 0);
  const paint = (
    geo: THREE.BufferGeometry,
    f: Solid,
    tone: (c: THREE.Color, x: number, y: number, z: number) => THREE.Color,
  ) => {
    const [P, N] = [geo.attributes.position, geo.attributes.normal];
    const out = new Float32Array(P.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i);
      n.fromBufferAttribute(N, i);
      tone(c.copy(SKIN.blue), p.x, p.y, p.z).multiplyScalar(shade(f, p, n));
      out.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
  };

  const geo = skinOf(
    (x, y, z) => Math.max(whole(x, y, z), NAPE - y),
    [-0.115, NAPE - 0.02, -0.125],
    [0.115, 0.14, 0.12],
    fine ? 0.003 : 0.0047,
  );
  paint(geo, whole, (c, x, y, z) => {
    c.lerp(
      SKIN.deep,
      Math.min(1, 0.85 * smooth(0.01, -0.09, z - (y - 0.03) * 0.25) + 0.45 * smooth(0.06, 0.15, y)),
    );
    const low = smooth(0, -0.06, y) * smooth(0, 0.05, z) * smooth(0.09, 0.02, Math.abs(x));
    c.lerp(SKIN.pale, 0.55 * low);
    const { x: u, y: v, z: w } = eye.into(x, y, z);
    if (w > 0) {
      const out = eye.open(u, v) / EYE.r;
      c.lerp(SKIN.pale, 0.4 * smooth(0.75, 0.25, out)).lerp(
        SKIN.deep,
        0.6 * smooth(0.1, 0.02, out),
      );
    }
    const { y: my, w: mw, curve, lip } = MOUTH;
    const lips = Math.hypot(x / (mw * 1.02), (y - my - curve * (x / mw) ** 2) / (lip * 1.45));
    if (z < 0.02) return c;
    c.lerp(SKIN.pale, 0.45 * smooth(1.05, 0.8, lips));
    // Dark where the lips meet: this is what opens when he howls.
    return c.lerp(
      DARK,
      0.92 *
        smooth(0.0034, 0.0014, Math.abs(y - my - curve * (x / mw) ** 2)) *
        smooth(mw, mw * 0.8, Math.abs(x)),
    );
  });
  // The neck stays with the body while the head moves.
  const P = geo.attributes.position;
  const [index, weight] = [new Uint16Array(P.count * 4), new Float32Array(P.count * 4)];
  for (let i = 0; i < P.count; i++) {
    const w = smooth(-0.075, -0.19, P.getY(i));
    index.set([0, 1, 0, 0], i * 4);
    weight.set([1 - w, w, 0, 0], i * 4);
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  // What his face can do, each as a way every point goes.
  geo.morphAttributes.position = MOVES.map((move) => {
    const out = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)];
      if (z > 0) out.set(move(x, y), i * 3);
    }
    return new THREE.BufferAttribute(out, 3);
  });
  geo.morphTargetsRelative = true;
  const own = new THREE.Matrix4().compose(V(0, UP, 0), new THREE.Quaternion(), V(SIZE, SIZE, SIZE));
  const head = new THREE.SkinnedMesh(geo, skin);
  const to = robot.frame.neck;
  head.bind(
    new THREE.Skeleton([robot.bones[HEAD], robot.bones[CHEST]] as unknown as THREE.Bone[], [
      own,
      new THREE.Matrix4().makeTranslation(to.x, to.y, to.z).multiply(own),
    ]),
    new THREE.Matrix4(),
  );
  head.frustumCulled = false;
  head.castShadow = head.receiveShadow = true;
  robot.group.add(head);

  // His chest in the open shirt, up into the neck.
  const place = (y: number, z: number): P3 => [0, to.y + UP + SIZE * y, to.z + SIZE * z];
  const throat = line(
    [place(-0.07, -0.024), place(-0.14, -0.03), place(-0.26, -0.035)],
    [0.048, 0.0465, 0.058],
  );
  // Lower than the shirt wherever the shirt is, and at the top inside the skin of the neck.
  const bust: Solid = (x, y, z) => {
    const shirt = smooth(0.03, 0.055, Math.abs(x) - 0.03 * smooth(0.3, 0.54, y));
    const under = 0.022 * Math.max(shirt, smooth(0.28, 0.25, y), smooth(0.03, -0.01, z));
    const d = melt(chest(x, y, z) - 0.004 + under, throat(x, y, z), 0.05);
    return d + 0.012 * smooth(0.565, 0.61, y);
  };
  const torso = skinOf(
    (x, y, z) => Math.max(bust(x, y, z), 0.24 - y, Math.abs(x) - 0.12, y - 0.615, -0.1 - z),
    [-0.14, 0.22, -0.15],
    [0.14, 0.68, 0.22],
    fine ? 0.007 : 0.0115,
  );
  paint(torso, bust, (c, x, _y, z) =>
    c
      .lerp(SKIN.deep, 0.7 * smooth(0.02, -0.08, z))
      .lerp(SKIN.pale, 0.42 * smooth(0.08, 0, Math.abs(x)) * smooth(0.03, 0.14, z)),
  );
  const breast = new THREE.Mesh(torso, skin);
  breast.castShadow = breast.receiveShadow = true;
  robot.bones[CHEST].add(breast);

  const glass = iris(env);
  const round = new THREE.SphereGeometry(EYE.r, fine ? 40 : 24, fine ? 28 : 16);
  // Half a shell: turned up and back it hides over the eye, turned down it shuts it.
  const shell = new THREE.SphereGeometry(
    EYE.r * 1.035,
    fine ? 32 : 18,
    fine ? 14 : 8,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  );
  const skinny = new THREE.MeshStandardMaterial({
    color: SKIN.blue.clone().lerp(SKIN.pale, 0.3).multiplyScalar(0.8),
    roughness: 0.5,
    side: THREE.DoubleSide,
    envMap: env,
  });
  const shut = [1, -1].map((s) => {
    const o = new THREE.Group();
    o.position.set(eye.at.x * s, eye.at.y, eye.at.z);
    g.add(o);
    const globe = new THREE.Mesh(round, glass);
    // Both look the same way, a little further ahead than the lids do.
    const way = V(eye.ahead.x * s, eye.ahead.y, eye.ahead.z)
      .multiplyScalar(0.3)
      .add(V(0, 0, 0.7));
    globe.quaternion.setFromUnitVectors(V(0, 0, 1), way.normalize());
    const turned = new THREE.Group();
    turned.rotation.set(0, EYE.yaw * s, EYE.tilt * s, 'YXZ');
    const lid = new THREE.Mesh(shell, skinny);
    lid.name = 'lid';
    // Never laid together with others (`lessPieces`): the lid blinks, and the iris needs its own middle.
    lid.userData.moves = globe.userData.moves = true;
    turned.add(lid);
    o.add(globe, turned);
    return lid;
  });
  const hair = soft(afroShape(skull, fine), 'afro', env);
  const moustache = soft(
    moustacheShape((x, y) => front(face, x, y), MOUTH.y + 0.0135, fine),
    'moustache',
    env,
  );
  g.add(hair, moustache);

  let want = 0;
  let down = 0;
  let last = 0;
  let loud = 0;
  const made: AlienHead = {
    group: g,
    hair,
    moustache,
    mouth: V(0, MOUTH.y, 0.1),
    lids: (k) => {
      want = smooth(0.52, 0.75, k);
    },
    // His face follows what he plays; now and then a solo shuts his eyes, and he blinks.
    shine: (level, t) => {
      // Slowly, over many notes: a lid does not flicker with each of them.
      const dt = t - last;
      const jump = dt < 0 || dt > 1;
      down = jump ? want : down + (want - down) * (1 - Math.exp(-dt * 2.5));
      loud = jump ? level : loud + (level - loud) * (1 - Math.exp(-dt * 3));
      last = t;
      const away = down * smooth(0.4, 0.7, Math.sin(t * 0.9));
      const blink = smooth(0.985, 0.998, Math.sin(t * 1.3 + Math.sin(t * 0.37)));
      const k = Math.max(away, blink);
      const m = mood(t, loud);
      head.morphTargetInfluences = [m.scowl, m.smirk, m.howl];
      shut.forEach((o, i) => {
        const s = i ? -1 : 1;
        // Heavy lids, lower toward the middle; the eye under the raised brow is more open.
        const rest =
          -0.5 + 0.2 * m.scowl - (s > 0 ? 0.24 * m.smirk : -0.06 * m.smirk) - 0.12 * m.howl;
        o.rotation.x = rest + (0.78 - rest) * k;
        (o.parent as THREE.Object3D).rotation.z = s * (EYE.tilt + (0.16 + 0.2 * m.scowl) * (1 - k));
      });
    },
  };
  made.lids(0.4);
  made.shine(0, 0);
  return made;
}
