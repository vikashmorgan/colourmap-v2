/**
 * The works along the Mars Rally's track, drawn (docs/specs/drive-space.md, "Round 28: the works
 * along the track"): the double pipeline with its one slow pulse of light, the slanting arches that
 * carry it over the track, three factories, nodding pumps, and pylons with hanging cables. Where it
 * all stands is lib/art/space-rally-works.ts.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { LAKE, rallyFloor } from '@/lib/art/space-rally-land';
import {
  archAt,
  EAST_END,
  FACTORIES,
  JOIN,
  type Leg,
  LINES,
  nod,
  PIPE,
  type PipePoint,
  PUMPS,
  PYLONS,
} from '@/lib/art/space-rally-works';
import { copperSkin, Forge, halos, UMBER } from './copper';
import { bandDome, cup } from './flat-domes';
import { AIR, AIR_GLSL } from './mars-air';

const V = (p: PipePoint) => new THREE.Vector3(...p);
type Three = [number, number, number];

/** The same way, moved `d` metres to its side. */
function shifted(pts: PipePoint[], d: number): PipePoint[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    return [p[0] - ((b[2] - a[2]) / l) * d, p[1], p[2] + ((b[0] - a[0]) / l) * d];
  });
}

function drawAlong(f: Forge, pts: PipePoint[]) {
  for (const d of [-PIPE.gap / 2, PIPE.gap / 2]) f.pipe(shifted(pts, d), PIPE.r, 'copper', 10);
  pts.forEach((p, i) => {
    const q = pts[Math.min(pts.length - 1, i + 1)];
    const b = pts[Math.max(0, i - 1)];
    const turn = Math.atan2(q[0] - b[0], q[2] - b[2]);
    f.at(p[0], p[1], p[2], turn, () => {
      // A stand, and the clamps that hold the pair on it.
      f.box([PIPE.gap + 6.6, 1.2, 2.4], [0, -PIPE.r - 1.1, 0], 'iron');
      for (const x of [-PIPE.gap / 2, PIPE.gap / 2]) {
        f.box([1.5, 9, 1.8], [x, -PIPE.r - 10, 0], 'burnt', { taper: 0.8 });
        const g = new THREE.TorusGeometry(PIPE.r + 0.25, 0.42, 5, 14);
        g.translate(x, 0, 0);
        f.add(g, i % 3 ? 'burnt' : 'sand');
      }
    });
  });
}

/** How far the lattice hangs under the pipes at the top of an arch: a crescent, thin at its feet. */
const CRESCENT = 11;

/** An arch over the track: the pair of pipes on a crescent of lattice, a round copper foot at each
 * end. Nothing in it is level: the ribs bow, the braces all lean the way you race. */
function drawOver(f: Forge, leg: Extract<Leg, { kind: 'over' }>) {
  const n = leg.pts.length - 1;
  const under = leg.pts.map(
    ([x, y, z], i): PipePoint => [x, y - PIPE.r - 0.6 - CRESCENT * archAt((i / n) * 2 - 1), z],
  );
  const sides = [-PIPE.gap / 2, PIPE.gap / 2].map((d) => ({
    pipe: shifted(leg.pts, d).map(V),
    rib: shifted(under, d * 0.8).map(V),
  }));
  for (const { pipe, rib } of sides) {
    f.pipe(
      pipe.map((p) => p.toArray() as Three),
      PIPE.r,
      'copper',
      10,
    );
    f.pipe(
      rib.map((p) => p.toArray() as Three),
      0.8,
      'burnt',
      6,
    );
    for (let i = 1; i < n; i++) {
      f.bar(rib[i], pipe[i], 0.55, 'burnt');
      if (i < n - 1) f.bar(rib[i], pipe[i + 1], 0.5, 'iron');
    }
  }
  const [near, far] = sides;
  for (let i = 1; i < n; i++) {
    f.bar(near.rib[i], far.rib[i], 0.5, i % 2 ? 'burnt' : 'sand');
    if (i < n - 1) f.bar(near.rib[i], far.rib[i + 1], 0.4, 'iron');
    if (i % 3 !== 2) continue;
    f.bar(
      near.rib[i].clone().setY(near.rib[i].y - 1),
      far.rib[i].clone().setY(far.rib[i].y - 1),
      0.6,
      'neon',
    );
    f.lamp(under[i][0], under[i][1] - 1.4, under[i][2], 26, 0.9, 8);
  }
  for (const [x, y, z] of leg.feet)
    f.at(x, y, z, 0, () => {
      f.turned(
        [
          [10, -4],
          [9.6, 1.4],
          [9.6, 1.4],
          [8.4, 5],
          [7.2, 9.5],
          [7.2, 9.5],
          [0.01, 10.5],
        ],
        [0, 0, 0],
        'copper',
        { seg: 28, plate: 4 },
      );
      f.hoop(9.7, 0.24, 1.7, 'sand', 0, Math.PI * 2, 28);
      f.hoop(7.9, 0.18, 7.2, 'neon', 0, Math.PI * 2, 28);
    });
}

/** A tank: a banded drum under a shallow lid, a thin line of light round its foot. */
function tank(f: Forge, r: number, h: number) {
  f.shaft([r, r, h], [0, -3, 0], 'copper', { seg: 30, plate: 5 });
  f.turned([...Forge.curve(r * 1.02, 0.34, 0, Math.PI / 2, 6)], [0, h - 3, 0], 'sand', { seg: 30 });
  for (const u of [0.3, 0.62, 0.98]) f.hoop(r * 1.02, 0.45, h * u - 3, 'burnt', 0, Math.PI * 2, 30);
  f.hoop(r * 1.03, 0.2, h * 0.8 - 3, 'neon', 0, Math.PI * 2, 30);
}

/** Where a factory's stacks breathe, in its own frame. */
export const STACKS: Three[] = [
  [-22, 47, -9],
  [-22, 39, 6],
];

function factory(f: Forge) {
  // The hall: a long low block under a stepped roof, lit windows down its front.
  f.box([22, 17, 58], [-4, -3, 0], 'copper', { taper: 0.94 });
  f.box([15, 6, 48], [-5, 13, 0], 'burnt', { taper: 0.88 });
  for (let i = -3; i <= 3; i++) {
    f.box([1.2, 5, 4.6], [7.1, 3.5, i * 7.6], 'window');
    f.box([2, 17, 1.2], [6.6, -2, i * 7.6 + 3.8], 'iron');
  }
  f.lamp(16, 7, 0, 60, 1.5, 26);
  STACKS.forEach(([x, y, z], i) => {
    f.shaft([4.4 - i * 0.5, 2.7 - i * 0.3, y + 3], [x, -3, z], 'burnt', { seg: 18 });
    f.at(x, 0, z, 0, () => {
      for (const u of [0.55, 0.78, 0.97])
        f.hoop(
          (4.4 - i * 0.5) * (1 - u) + (2.8 - i * 0.3) * u,
          0.5,
          y * u,
          'sand',
          0,
          Math.PI * 2,
          18,
        );
      f.hoop(2.6 - i * 0.3, 0.35, y, 'deep', 0, Math.PI * 2, 18);
    });
    f.lamp(x, y + 1, z, 20, 0.8, 9, i ? 0 : 3.4);
  });
  f.at(8, 0, -42, 0, () => tank(f, 10, 19));
  f.at(-14, 0, -46, 0, () => tank(f, 8, 26));
  f.at(-2, 0, 46, 0.4, () => bandDome(f, 17));
  // Tubes from tank to hall to dome, over the roof and down.
  for (const [k, z] of [-6, 0, 6].entries())
    f.pipe(
      [
        [8 - k * 5, 12, -36],
        [6 - k * 5, 21 + k, -27],
        [2 - k * 4, 21 + k, z + 18],
        [0, 12, 33],
      ],
      0.9,
      k === 1 ? 'sand' : 'copper',
      8,
    );
  f.cable([-22, 38, 6], [-14, 24, -46], 5, 0.25);
  f.cable([-22, 38, 6], [-2, 8, 46], 6, 0.25);
}

/** The feed: from a factory's front to the pipeline. */
function feed(f: Forge, from: Three, to: PipePoint) {
  for (const d of [-2.6, 2.6]) {
    const line = shifted(
      [
        from,
        [from[0] + (to[0] - from[0]) * 0.2, to[1] + 0.5, from[2] + (to[2] - from[2]) * 0.2],
        [from[0] + (to[0] - from[0]) * 0.6, to[1], from[2] + (to[2] - from[2]) * 0.6],
        to,
      ],
      d,
    );
    f.pipe(line, 1.5, 'burnt', 8);
  }
}

/* ── Pumps ─────────────────────────────────────────────────── */

/** How high a pump's beam is hung, and how far it swings (radians). */
const BEAM = { up: 13.5, swing: 0.27 };
/** Pumps are drawn once and stood this many times life size. */
const PUMP = 1.7;

function pumpFoot(f: Forge) {
  f.box([22, 1.6, 7], [0, -0.6, 0], 'iron');
  for (const z of [-2.6, 2.6]) {
    f.bar(new THREE.Vector3(-4, 0, z), new THREE.Vector3(0, BEAM.up, z * 0.4), 0.9, 'burnt');
    f.bar(new THREE.Vector3(4, 0, z), new THREE.Vector3(0, BEAM.up, z * 0.4), 0.9, 'burnt');
  }
  f.box([6, 5, 5], [-8, 0.8, 0], 'copper', { taper: 0.9 });
  f.box([0.3, 1.4, 3], [-4.9, 2.6, 0], 'window');
  f.shaft([1.5, 1.1, 4], [11, -2, 0], 'sand', { seg: 14 });
}

/** The beam that nods: a horse's head in front, a round weight behind. */
function pumpBeam(f: Forge) {
  f.box([23, 1.9, 1.7], [0, -0.9, 0], 'copper');
  const head = new THREE.CylinderGeometry(
    4.4,
    4.4,
    2,
    14,
    1,
    false,
    Math.PI * 0.22,
    Math.PI * 0.56,
  );
  head.rotateX(Math.PI / 2);
  head.translate(8.6, 0, 0);
  f.add(head, 'sand');
  f.box([4.6, 5.4, 3], [-10.6, -3.4, 0], 'burnt', { taper: 0.85 });
  f.shaft([0.9, 0.9, 4], [0, -2, 0], 'iron', { seg: 12 });
}

/* ── The pulse ─────────────────────────────────────────────── */

/** Metres between one pulse and the next, and how fast they run. */
export const FLOW = { every: 520, speed: 150 };

/** The line of light between the two pipes: dim all the way, with slow bright pulses running from
 * the lake to the factories. */
function flow(line: Leg[], time: { value: number }): THREE.Mesh {
  let way = 0;
  const geos = line.map((leg) => {
    // Over the pair, so you see it from the track on either side.
    const curve = new THREE.CatmullRomCurve3(
      leg.pts.map((p) => V([p[0], p[1] + PIPE.r - 0.5, p[2]])),
      false,
      'centripetal',
    );
    const long = curve.getLength();
    const g = new THREE.TubeGeometry(curve, leg.pts.length * 4, 0.75, 5, false);
    const uv = g.attributes.uv;
    const at = new Float32Array(uv.count);
    for (let i = 0; i < at.length; i++) at[i] = way + uv.getX(i) * long;
    g.setAttribute('aWay', new THREE.BufferAttribute(at, 1));
    way += long;
    return g;
  });
  const m = new THREE.Mesh(
    mergeGeometries(geos) as THREE.BufferGeometry,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uT: time },
      vertexShader: `attribute float aWay; uniform float uT; varying float vWay; varying vec3 vP;
        void main(){ vWay = aWay; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uT; varying float vWay; varying vec3 vP; ${AIR_GLSL}
        void main(){
          float u = fract((vWay - uT * ${FLOW.speed.toFixed(1)}) / ${FLOW.every.toFixed(1)});
          // A pulse has a sharp front and a long tail.
          float on = pow(u, 7.0) * (1.0 - smoothstep(0.985, 1.0, u));
          vec3 c = mix(vec3(0.42, 0.17, 0.05), vec3(1.0, 0.68, 0.30), on) * (0.9 + 0.4 * on);
          // Copper rings hold the glass.
          float ring = smoothstep(0.42, 0.46, abs(fract(vWay / 13.0) - 0.5));
          c = mix(c, vec3(0.50, 0.32, 0.20), ring);
          gl_FragColor = vec4(mix(marsAir(c, vP), c, 0.35 + 0.5 * on), 1.0);
        }`,
      fog: false,
      toneMapped: false,
    }),
  );
  m.userData.flow = way;
  return m;
}

/* ── All of it ─────────────────────────────────────────────── */

export interface WorksView {
  group: THREE.Group;
  /** The stacks' mouths in the world, for their smoke. */
  stacks: THREE.Vector3[];
  update(t: number): void;
}

export function worksView(): WorksView {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  group.userData.works = true;
  const sun = new THREE.Vector3(...MARS_LIGHT);
  const metal = copperSkin();
  const time = { value: 0 };
  const spills: Forge['spills'] = [];
  const dark = copperSkin('umber');
  const settle = (build: (f: Forge) => void, mine = false) => {
    const f = mine ? new Forge(false, UMBER) : new Forge();
    build(f);
    group.add(f.finish(sun, [], f.spills, mine ? dark : metal));
    spills.push(...f.spills);
  };

  for (const line of LINES) {
    for (const leg of line) {
      // A long run in pieces, so what is behind you is not drawn.
      if (leg.kind === 'over') settle((f) => drawOver(f, leg));
      else
        for (let i = 0; i < leg.pts.length - 1; i += 12)
          settle((f) => drawAlong(f, leg.pts.slice(i, i + 13)));
    }
    group.add(flow(line, time));
  }
  const stacks: THREE.Vector3[] = [];
  for (const w of FACTORIES) {
    const y = rallyFloor(w.x, w.z);
    settle((f) => {
      f.at(w.x, y, w.z, w.turn, () => factory(f));
      const [c, s] = [Math.cos(w.turn), Math.sin(w.turn)];
      feed(f, [w.x + c * 7, y + 3, w.z - s * 7], w.feed);
    }, true);
    for (const [a, b, d] of STACKS)
      stacks.push(
        new THREE.Vector3(a, MARS_GROUND + y + b, d)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), w.turn)
          .add(new THREE.Vector3(w.x, 0, w.z)),
      );
  }

  settle((f) => {
    PUMPS.forEach((p, i) => {
      const y = rallyFloor(p.x, p.z);
      f.at(p.x, y, p.z, p.turn, () => {
        f.lamp(-7, 7, 0, 30, 0.9, 11);
        // A lake pump's tube goes down into the water.
        if (i < 3)
          f.pipe(
            [
              [11 * PUMP, 1, 0],
              [25, 3, 0],
              [36, 0, 0],
              [54, LAKE.level - y - 2.2, 0],
            ],
            1.1,
            'sand',
            8,
          );
      });
    });
  });
  // The two pumps by the intake send the lake into the pipeline.
  settle((f) => {
    const start = LINES[0][0].pts[0];
    for (const p of PUMPS.slice(0, 2))
      f.pipe(
        [
          [p.x, rallyFloor(p.x, p.z) + 1.5, p.z],
          [(p.x + start[0]) / 2, start[1] - 1, (p.z + start[2]) / 2],
          start,
        ],
        1.5,
        'burnt',
        8,
      );
    f.at(start[0], start[1] - PIPE.up, start[2], 0, () => tank(f, 9, 15));
  });
  // The east end: a last tank turns the pair into one wide tube.
  settle((f) => {
    const [x, y, z] = EAST_END;
    f.at(x, y - PIPE.up, z, 0, () => tank(f, 11, 21));
    f.pipe(
      [[x, y + 3, z], [x + 24, y + 4, z], [x + 62, JOIN.at[1], z], JOIN.at],
      JOIN.r,
      'copper',
      12,
    );
    f.box([4, 12, 12], [x + 62, JOIN.at[1] - JOIN.r - 12, z], 'burnt', { taper: 0.8 });
  });
  settle((f) => {
    PYLONS.forEach((p, i) => {
      f.at(p.x, p.y, p.z, p.yaw, () => {
        f.truss(new THREE.Vector3(0, -2, 0), new THREE.Vector3(0, 42, 0), 3.6, 0.36, 'burnt');
        for (const y of [31, 39]) f.box([17 - (y - 31), 0.8, 0.8], [0, y, 0], 'iron');
        if (i % 2) f.at(0, 42, 0, 0, () => cup(f, 3.2));
        f.lamp(0, 44, 0, 16, 0.6, 6, 2.6);
      });
      const q = PYLONS[i + 1];
      if (!q) return;
      const hang = (a: (typeof PYLONS)[number], x: number, y: number): Three => [
        a.x + Math.cos(a.yaw) * x,
        a.y + y,
        a.z - Math.sin(a.yaw) * x,
      ];
      for (const [x, y] of [
        [-8, 31],
        [8, 31],
        [-4, 39],
        [4, 39],
      ])
        f.cable(hang(p, x, y), hang(q, x, y), 9, 0.22);
    });
  });
  group.add(halos(spills, time));

  // The pumps: one drawing for every foot, one for every beam.
  const many = (build: (f: Forge) => void) => {
    const f = new Forge();
    build(f);
    return f.finish(sun, [], [], metal).children.map((c) => {
      const one = c as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
      const m = new THREE.InstancedMesh(one.geometry, one.material, PUMPS.length);
      m.frustumCulled = false;
      group.add(m);
      return m;
    });
  };
  const stands = many(pumpFoot);
  const [beams] = many(pumpBeam);
  beams.userData.beams = PUMPS.length;
  const o = new THREE.Object3D();
  o.rotation.order = 'YXZ';
  o.scale.setScalar(PUMP);
  const feet = PUMPS.map((p) => rallyFloor(p.x, p.z));
  PUMPS.forEach((p, i) => {
    o.position.set(p.x, feet[i], p.z);
    o.rotation.set(0, p.turn, 0);
    o.updateMatrix();
    for (const m of stands) m.setMatrixAt(i, o.matrix);
  });

  const update = (t: number) => {
    time.value = t;
    PUMPS.forEach((p, i) => {
      o.position.set(p.x, feet[i] + BEAM.up * PUMP, p.z);
      o.rotation.set(0, p.turn, BEAM.swing * nod(p, t));
      o.updateMatrix();
      beams.setMatrixAt(i, o.matrix);
    });
    beams.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { group, stacks, update };
}
