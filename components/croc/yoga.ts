/**
 * Crocodile Jack at his morning yoga (docs/specs/drive-jack-yoga.md), after the comic page "Crocodile
 * Rooftop Yoga": on one bare foot, the other pulled up behind him by the hand, one arm out ahead with
 * finger and thumb together, his tongue out. He holds one pose, so he is cut as one figure in it, not
 * hung on bones: his cloth and his skin run on over the joints.
 *
 * In a man's size, standing on y 0 with his snout along +z; you see him from +x.
 */

import * as THREE from 'three';
import { body, egg, rod, type Solid, skinOf, smooth } from '@/components/dali/solids';
import { PI, Smith, V } from '@/components/tower/smith';
import { hide, jackHead, leaves, scute } from './head';
import { gold, shirt } from './jack';
import { BACK, facing, foot, GREEN, hand, moved, PALE, p3, round, within } from './paws';
import { JACK, jackSkin } from './skin';

export const YOGA_SIZE = 2.6;

/* ── Where everything is ──────────────────────────────────── */

/** His chest lies forward over the hips and is turned out to you. */
const CHEST = (() => {
  const up = V(0, 0.7, 0.714).normalize();
  const flat = new THREE.Matrix4().makeBasis(V(1, 0, 0), up, V(1, 0, 0).cross(up));
  return flat.multiply(new THREE.Matrix4().makeRotationY(0.86)).setPosition(0, 1.23, 0.09);
})();
const onChest = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(CHEST);
const NECK = onChest(0, 0.56, 0.02);
const HEAD = NECK.clone().add(V(0.01, 0.1, 0.12));

const LEG = {
  hip: V(-0.1, 1.06, -0.02),
  knee: V(-0.05, 0.6, 0.04),
  ankle: V(-0.02, 0.1, -0.02),
};
/** The one he holds up behind him. */
const HELD = {
  hip: V(0.12, 1.13, -0.12),
  knee: V(0.25, 1.25, -0.64),
  ankle: V(0.23, 1.72, -0.61),
};
/** The arm out ahead, and the one that reaches back for his foot. */
const AHEAD = { at: onChest(-0.4, 0.42, 0), elbow: V(0, 0, 0), wrist: V(-0.02, 1.4, 1.26) };
AHEAD.elbow
  .copy(AHEAD.at)
  .lerp(AHEAD.wrist, 0.5)
  .add(V(0.02, -0.1, 0));
const REACH = { at: onChest(0.4, 0.42, -0.02), elbow: V(0, 0, 0), wrist: V(0.235, 1.94, -0.42) };
REACH.elbow
  .copy(REACH.at)
  .lerp(REACH.wrist, 0.5)
  .add(V(0.03, 0.035, 0));

/* ── His clothes ──────────────────────────────────────────── */

const SEAT = body([
  [egg([0.0, 1.14, -0.03], [0.34, 0.26, 0.34]), 0],
  [egg([0.1, 1.15, -0.22], [0.24, 0.22, 0.24]), 0.12],
]);
/** Folds that hang across a leg: `along` it, and `about` it. */
const folds = (k: number) => 0.006 * Math.sin(k) + 0.004 * Math.sin(k * 1.9 + 1.3);
const LINEN: Solid = (x, y, z) => {
  const d = body([
    [SEAT, 0],
    [rod(p3(LEG.hip), p3(LEG.knee), 0.215, 0.16), 0.14],
    [rod(p3(LEG.knee), [LEG.ankle.x, 0.2, LEG.ankle.z], 0.16, 0.135), 0.1],
    [rod(p3(HELD.hip), p3(HELD.knee), 0.225, 0.155), 0.14],
    [rod(p3(HELD.knee), [HELD.ankle.x, 1.62, HELD.ankle.z], 0.152, 0.125), 0.05],
  ])(x, y, z);
  const low = y < 1;
  const k = low ? y * 34 + x * 13 + z * 9 : z * 26 + y * 22 + x * 8;
  const cut = low ? 0.165 - y : z < -0.4 ? y - 1.645 : -1;
  return Math.max(d + folds(k), cut);
};

/** A band of embroidery lying on `f`: from points inside it, out along the way given at each. */
function band(m: Smith, f: Solid, line: { p: THREE.Vector3; out: THREE.Vector3 }[], wide: number) {
  const pts = line.map(({ p, out }) => leaves(f, p, out, 0.6).addScaledVector(out, 0.004));
  const at: number[] = [];
  const tint: number[] = [];
  const along: number[] = [];
  const index: number[] = [];
  let far = 0;
  const across = 4;
  pts.forEach((q, i) => {
    if (i) far += q.distanceTo(pts[i - 1]);
    const way = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(0, i - 1)]);
    const out = line[i].out.clone().normalize();
    const side = way.normalize().clone().cross(out).normalize();
    for (let j = 0; j <= across; j++) {
      const u = j / across;
      const from = line[i].p.clone().addScaledVector(side, (u - 0.5) * wide);
      const on = leaves(f, from, out, 0.6).addScaledVector(out, 0.006);
      at.push(on.x, on.y, on.z);
      tint.push(u, 0, 0);
      along.push(far);
      if (i && j) {
        const a = i * (across + 1) + j;
        index.push(a - across - 2, a - across - 1, a - 1, a - across - 1, a, a - 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  m.add(g, JACK.trim, new Float32Array(along), 1, new Float32Array(tint));
}
/** Right round a leg at `at`, whose line there goes `way`. */
function cuff(m: Smith, at: THREE.Vector3, way: THREE.Vector3, wide: number) {
  const side = V(1, 0, 0).addScaledVector(way, -way.x).normalize();
  const on = way.clone().cross(side);
  const n = 40;
  band(
    m,
    LINEN,
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * PI * 2;
      const out = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(on, Math.sin(a));
      return { p: at, out };
    }),
    wide,
  );
}

function trousers(m: Smith, h: number) {
  m.add(skinOf(LINEN, [-0.46, 0.12, -0.92], [0.54, 1.68, 0.4], h * 1.25), JACK.linen);
  cuff(m, V(LEG.ankle.x, 0.2, LEG.ankle.z), V(0, 1, 0), 0.055);
  cuff(m, V(HELD.ankle.x, 1.612, HELD.ankle.z), V(0, 1, 0), 0.055);
  // Down the outside of the leg he holds, as you see it.
  const line = new THREE.CatmullRomCurve3([
    V(0.13, 1.2, 0.02),
    HELD.hip.clone().add(V(0, 0.02, -0.12)),
    HELD.knee.clone().add(V(0, -0.01, 0.08)),
    HELD.knee.clone().add(V(0, 0.05, -0.02)),
    HELD.knee.clone().add(V(0, 0.18, 0)),
    V(HELD.ankle.x, 1.59, HELD.ankle.z),
  ]);
  band(
    m,
    LINEN,
    line.getSpacedPoints(46).map((p) => ({ p, out: V(1, 0.0, 0) })),
    0.062,
  );
}

function top(m: Smith, h: number) {
  within(m, CHEST, () => {
    shirt(m, h, JACK.print);
    gold(m);
  });
  // The rest of the shirt: loose over the hips, and two short wide sleeves.
  const [a, r] = [AHEAD, REACH];
  const end = (l: typeof a, k: number) => l.at.clone().lerp(l.elbow, k);
  const sleeve = (l: typeof a): Solid => {
    const way = l.elbow.clone().sub(l.at).normalize();
    const cut = end(l, 0.8);
    const f = body([
      [rod(p3(l.at.clone().addScaledVector(way, -0.05)), p3(end(l, 0.86)), 0.158, 0.15), 0],
    ]);
    return (x, y, z) =>
      Math.max(
        f(x, y, z) + folds((x + y * 1.4 + z) * 30) * 0.8,
        (x - cut.x) * way.x + (y - cut.y) * way.y + (z - cut.z) * way.z,
      );
  };
  const tail = moved(
    body([
      [egg([0, -0.06, 0.06], [0.46, 0.32, 0.45]), 0],
      [egg([0, -0.26, -0.02], [0.41, 0.26, 0.41]), 0.12],
    ]),
    CHEST,
  );
  const inv = CHEST.clone().invert();
  const q = V();
  const hem: Solid = (x, y, z) => {
    q.set(x, y, z).applyMatrix4(inv);
    const about = Math.atan2(q.x, q.z);
    return Math.max(
      tail(x, y, z) + 0.008 * Math.sin(about * 9 + 1) * smooth(-0.05, -0.32, q.y),
      -0.33 - 0.03 * Math.sin(about * 2) - q.y,
      q.y - 0.06,
    );
  };
  m.add(skinOf(hem, [-0.62, 0.5, -0.6], [0.72, 1.7, 0.75], h * 1.3), JACK.print);
  for (const l of [a, r])
    m.add(skinOf(sleeve(l), ...round([l.at, l.elbow], 0.24), h * 1.1), JACK.print);
  // The cord of his trousers hangs out from under it.
  const tie = V(0.3, 1.0, 0.17);
  for (const [dx, long] of [
    [0, 0.2],
    [0.035, 0.15],
  ])
    m.tube(
      [
        tie.clone().add(V(-0.05, 0.06, 0)),
        tie.clone().add(V(0.03, 0.02, dx)),
        tie.clone().add(V(0.035, -long * 0.5, dx * 1.6)),
        tie.clone().add(V(0.025, -long, dx * 1.4)),
      ],
      0.0085,
      JACK.leaf,
      { sides: 6 },
    );
  m.ball(0.02, JACK.leaf, tie.clone().add(V(0.03, 0.01, 0.015)));
}

/* ── His skin ─────────────────────────────────────────────── */

const under = (lift: number) =>
  GREEN.clone()
    .lerp(BACK, 0.55 * smooth(0.0, 0.07, lift))
    .lerp(PALE, 0.6 * smooth(0.0, -0.07, lift));

function arm(m: Smith, l: typeof AHEAD, h: number) {
  const from = l.at.clone().lerp(l.elbow, 0.55);
  const f = body([
    [rod(p3(from), p3(l.elbow), 0.115, 0.1), 0],
    [rod(p3(l.elbow), p3(l.wrist), 0.105, 0.064), 0.06],
    [egg(p3(l.elbow.clone().lerp(l.wrist, 0.3)), [0.1, 0.1, 0.12]), 0.08],
  ]);
  const mid = (z: number) => {
    const [p, q] = z > l.elbow.z === l.wrist.z > l.elbow.z ? [l.elbow, l.wrist] : [from, l.elbow];
    return p.y + ((q.y - p.y) * (z - p.z)) / (q.z - p.z);
  };
  hide(
    m,
    f,
    ...round([from, l.elbow, l.wrist], 0.16),
    h,
    (_, y, z) => under(y - mid(z)),
    () => 0.3,
  );
}
function ahead(m: Smith, h: number) {
  arm(m, AHEAD, h);
  const way = AHEAD.wrist.clone().sub(AHEAD.elbow).normalize();
  // Ahead: the palm turned out to you, fingers up. Behind: round the toes of his foot.
  const open = facing(
    AHEAD.wrist.clone().addScaledVector(way, 0.05),
    V(0.9, 0.1, -0.35),
    V(0, 0.86, 0.5),
  );
  within(m, open, () => hand(m, 1, 'ring', h));
  // Gold on the wrist that is out ahead.
  within(m, facing(AHEAD.elbow.clone().lerp(AHEAD.wrist, 0.84), way, V(0, 1, 0)), () => {
    const loop = Array.from({ length: 14 }, (_, k) =>
      V(Math.cos((k / 14) * PI * 2) * 0.086, Math.sin((k / 14) * PI * 2) * 0.086, 0),
    );
    m.chain(loop, 0.024, JACK.gold, true);
  });
}
function behind(m: Smith, h: number) {
  arm(m, REACH, h);
  const back = REACH.wrist.clone().sub(REACH.elbow).normalize();
  within(
    m,
    facing(REACH.wrist.clone().addScaledVector(back, 0.05), V(0.1, -0.8, -0.35), back),
    () => hand(m, -1, 'hold', h),
  );
}
/** Thick, from his chest up into his jaw. */
function neck(m: Smith, h: number) {
  const [a, b] = [onChest(0, 0.42, 0.1), HEAD.clone().add(V(0, 0.02, -0.03))];
  const f = body([
    [rod(p3(a), p3(b), 0.21, 0.205), 0],
    [
      egg(
        p3(
          a
            .clone()
            .lerp(b, 0.5)
            .add(V(0.02, -0.05, 0.05)),
        ),
        [0.22, 0.17, 0.21],
      ),
      0.08,
    ],
  ]);
  hide(
    m,
    f,
    ...round([a, b], 0.32),
    h * 1.2,
    (_, y, z) => GREEN.clone().lerp(PALE, 0.75 * smooth(-0.05, 0.12, z - b.z - (y - b.y) * 0.4)),
    () => 0.5,
  );
}

function legs(m: Smith, h: number) {
  within(m, facing(LEG.ankle, V(0.12, 0, 1), V(0, 1, 0)), () => foot(m, -1, h));
  // The held one points up, its sole away behind him.
  within(m, facing(HELD.ankle, V(0, 0.96, 0.24), V(0, -0.24, 0.96)), () => foot(m, 1, h, 1));
}

const TAIL = new THREE.CatmullRomCurve3([
  V(-0.02, 1.12, -0.18),
  V(-0.04, 0.88, -0.44),
  V(-0.05, 0.7, -0.68),
  V(-0.04, 0.64, -0.94),
  V(-0.02, 0.73, -1.16),
  V(0, 0.91, -1.25),
  V(0.01, 1.06, -1.2),
]);
function tail(m: Smith, h: number) {
  const n = 18;
  const thick = (u: number) => 0.165 * (1 - u) ** 0.75 + 0.014;
  const pts = TAIL.getSpacedPoints(n);
  const parts = pts
    .slice(1)
    .map((q, i): [Solid, number] => [
      rod(p3(pts[i]), p3(q), thick(i / n), thick((i + 1) / n)),
      0.03,
    ]);
  hide(
    m,
    body(parts),
    ...round(pts, 0.2),
    h * 1.3,
    (_, __, z) => GREEN.clone().lerp(BACK, 0.25 + 0.4 * smooth(-0.2, -1.1, z)),
    () => 0.5,
  );
  for (let i = 4; i < 26; i++) {
    const u = i / 27;
    const p = TAIL.getPointAt(u);
    const way = TAIL.getTangentAt(u);
    // The side that was up, and stays outward where it turns.
    const out = V(0, -way.z, way.y).normalize();
    const side = way.clone().cross(out);
    for (const q of u < 0.6 ? [-0.5, 0.5] : [0]) {
      const o = out.clone().addScaledVector(side, q).normalize();
      scute(m, p.clone().addScaledVector(o, thick(u) * 0.97), o, way, 0.022 + thick(u) * 0.24);
    }
  }
}

/* ── All of him ───────────────────────────────────────────── */

/** How he moves: the whole of him over the foot he stands on, his breath, his head, the arm he holds out
 * and his tail, which keeps him up. */
export class YogaJack {
  readonly group = new THREE.Group();
  readonly head = new THREE.Group();
  private skin: THREE.Material;
  private whole = new THREE.Group();
  private chest = new THREE.Group();
  private arm = new THREE.Group();
  private tail = new THREE.Group();

  /** `fine`: for a computer. */
  constructor(env: THREE.Texture | null, fine: boolean) {
    this.skin = jackSkin(env, { value: 1 });
    const h = fine ? 0.0135 : 0.026;
    const piece = (on: THREE.Group, at: THREE.Vector3, build: (m: Smith) => void) => {
      const m = new Smith(fine ? 0.8 : 0.45);
      build(m);
      const g = m.finish().translate(-at.x, -at.y, -at.z);
      const mesh = new THREE.Mesh(g, this.skin);
      mesh.castShadow = mesh.receiveShadow = true;
      on.add(mesh);
      on.position.copy(at);
      this.whole.add(on);
    };
    piece(new THREE.Group(), V(), (m) => {
      trousers(m, h);
      behind(m, h);
      neck(m, h);
      legs(m, h);
    });
    piece(this.chest, V().setFromMatrixPosition(CHEST), (m) => top(m, h));
    piece(this.arm, AHEAD.at, (m) => ahead(m, h));
    piece(this.tail, TAIL.getPoint(0), (m) => tail(m, h));
    piece(this.head, V(), (m) => jackHead(m, fine ? 0.0105 : 0.021, true));
    this.head.position.copy(HEAD);
    this.group.add(this.whole);
    this.group.scale.setScalar(YOGA_SIZE);
    this.update(0, 0);
  }

  get triangles(): number {
    let n = 0;
    this.whole.traverse((o) => {
      if (o instanceof THREE.Mesh) n += (o.geometry.index as THREE.BufferAttribute).count / 3;
    });
    return n;
  }

  /** `shake`: 0 while he has it, 1 when he nearly loses it; `fall`: 1 when he lies on his back. */
  update(t: number, shake: number, fall = 0) {
    const slow = Math.sin(t * 0.9);
    const quick = Math.sin(t * 7.3) * 0.6 + Math.sin(t * 11.1) * 0.4;
    this.whole.rotation.set(
      0.012 * slow + 0.022 * shake * quick - 1.02 * fall,
      0,
      0.014 * Math.sin(t * 0.63 + 1) + 0.05 * shake * Math.sin(t * 4.1),
    );
    this.head.rotation.set(
      -0.1 + 0.02 * Math.sin(t * 0.9 + 0.8) + 0.03 * shake * quick,
      0.22 + 0.05 * Math.sin(t * 0.31),
      0.04 - this.whole.rotation.z * 0.8,
      'YXZ',
    );
    this.chest.scale.setScalar(1.008 + 0.012 * Math.sin(t * 1.5));
    this.arm.rotation.set(
      0.05 * Math.sin(t * 0.8) - 0.22 * shake * Math.sin(t * 5.3),
      0.05 * Math.sin(t * 0.55) + 0.1 * shake * quick,
      0.05 * shake * Math.sin(t * 6.1),
    );
    this.tail.rotation.set(
      0.05 * Math.sin(t * 0.7),
      0.12 * Math.sin(t * 0.9) - 0.4 * shake * Math.sin(t * 4.1),
      0,
    );
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    this.skin.dispose();
  }
}
