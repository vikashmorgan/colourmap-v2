/**
 * The canyon behind the lizard men's camp (docs/specs/drive-story.md, "The canyon"): the outpost's own
 * two ridges in the valley between the smooth hills, broken crags on both sides of the way to them, and
 * somebody with a hat on the highest stone, dark against the moon. Asked 2026-12-27: "proper rocky
 * mountains on both sides … And I need like a silhouette on top of that."
 */

import * as THREE from 'three';
import { bakeLight, type Spill } from '@/components/space/copper';
import { AIR } from '@/components/space/mars-air';
import { BEDDED, marsRock } from '@/components/space/mars-rock';
import { ridges } from '@/components/space/pirate-outpost';
import { CRAGS, TORCHES, WATCHER } from '@/lib/art/canyon';
import { inTown, OUTPOST } from '@/lib/art/faction-towns';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { CAMP, GAP } from '@/lib/art/story';

type Floor = (x: number, z: number) => number;

/** From the foot up: how wide it is as a share of its foot, and how high as a share of all of it. Steep
 * faces between ledges, as rock breaks. */
const SIDE: readonly (readonly [number, number])[] = [
  [1.5, -0.12],
  [1.28, 0.0],
  [1.1, 0.07],
  [1.0, 0.14],
  [0.98, 0.3],
  [0.88, 0.33],
  [0.86, 0.5],
  [0.74, 0.54],
  [0.72, 0.7],
  [0.6, 0.73],
  [0.57, 0.88],
  [0.44, 0.91],
  [0.4, 1.0],
  [0.0, 1.01],
];
const ROUND = 72;
/** A stone is about this wide and high (m). */
const STONE = { wide: 4.6, high: 3.2 };

const chance = (a: number, b: number, c: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** All the crags as one drawing, in the world. */
function crags(floor: Floor, spills: Spill[]): THREE.Mesh {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  CRAGS.forEach(({ x, z, r, high }, n) => {
    const base = MARS_GROUND;
    const rows: number[] = [];
    // About one row for every metre and a half.
    const fine = Math.max(2, Math.round(high / 14));
    for (let k = 0; k < SIDE.length - 1; k++)
      for (let i = 0; i < fine; i++) rows.push(k + i / fine);
    rows.push(SIDE.length - 1);
    const from = pos.length / 3;
    for (const u of rows) {
      const k = Math.min(SIDE.length - 2, Math.floor(u));
      const [a, b] = [SIDE[k], SIDE[k + 1]];
      const wide = a[0] + (b[0] - a[0]) * (u - k);
      const up = a[1] + (b[1] - a[1]) * (u - k);
      for (let i = 0; i <= ROUND; i++) {
        const turn = ((i % ROUND) / ROUND) * Math.PI * 2;
        // Not round: buttresses and clefts that run from foot to top.
        const plan =
          1 +
          0.16 * Math.sin(turn * 3 + n * 2.1) +
          0.1 * Math.sin(turn * 5 + n * 5.3) -
          0.13 * Math.abs(Math.sin(turn * 4.5 + n)) ** 6;
        const bed = Math.floor((up * high) / STONE.high + 0.5 * Math.sin(turn * 2 + n));
        const stone = Math.floor((turn * r) / STONE.wide + 3 * chance(bed, n, 1));
        const rock = Math.min(1, Math.max(0, up * 9)) * Math.min(1, wide * 2.5);
        const deep = rock * (2.4 * chance(stone, bed, n) ** 1.4 + 0.5 * chance(i, bed, 7));
        const out = Math.max(0, r * wide * plan - deep);
        // Whole stones are gone from the crest, but not from under his feet.
        const gone = n && up > 0.72 ? 0.16 * high * chance(stone, 3, n) * (up - 0.72) * 3.4 : 0;
        const [px, pz] = [x + Math.sin(turn) * out, z + Math.cos(turn) * out];
        // Its foot goes down into the sand, wherever that lies.
        const y = up < 0 ? Math.min(base, floor(px, pz)) - 3 : base + up * high - gone;
        pos.push(px, y, pz);
        uv.push(-(BEDDED + Math.max(0, y - base) * 3.2), Math.max(0.02, 0.9 - up * 5));
      }
    }
    const w = ROUND + 1;
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < ROUND; i++) {
        const [a, b, c, d] = [0, 1, w, w + 1].map((v) => from + j * w + i + v);
        idx.push(a, b, c, c, b, d);
      }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  bakeLight(g, new THREE.Vector3(...MARS_LIGHT), [], spills);
  const stone = marsRock();
  stone.flatShading = true;
  const m = new THREE.Mesh(g, stone);
  m.name = 'crags';
  m.receiveShadow = true;
  return m;
}

/** The outpost's ridges as far as they are seen from the sand, their feet on the valley's floor. */
const SEEN_TO = -14;
function mouth(floor: Floor, spills: Spill[]): THREE.Mesh {
  const base = floor(OUTPOST.x, OUTPOST.z);
  const [c, s] = [Math.cos(OUTPOST.yaw), Math.sin(OUTPOST.yaw)];
  const local = spills.map((l) => {
    const [dx, dz] = [l.at.x - OUTPOST.x, l.at.z - OUTPOST.z];
    return { ...l, at: new THREE.Vector3(dx * c - dz * s, l.at.y - base, dx * s + dz * c) };
  });
  const sun = new THREE.Vector3(...MARS_LIGHT).applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    -OUTPOST.yaw,
  );
  const m = ridges(sun, local, SEEN_TO);
  const p = m.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const lane = floor(...inTown(OUTPOST, p.getX(i), 0)) - base;
    p.setY(i, p.getY(i) + lane);
  }
  m.position.set(OUTPOST.x, base, OUTPOST.z);
  m.rotation.y = OUTPOST.yaw;
  m.receiveShadow = true;
  return m;
}

/** A man in a hat and a long coat the wind pulls at, as a cut-out, his feet at zero (m). */
function figure(): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const s = new THREE.Shape();
  const line: [number, number][] = [
    // Up his left side from the boot: leg, the coat's hem, arm, shoulder.
    [-0.36, 0],
    [-0.14, 0],
    [-0.12, 0.1],
    [-0.1, 0.62],
    [0.06, 0.62],
    [0.1, 0.1],
    [0.1, 0],
    [0.34, 0],
    [0.3, 0.12],
    [0.27, 0.5],
    // The coat's tail, out in the wind.
    [0.62, 0.36],
    [1.02, 0.46],
    [0.84, 0.62],
    [0.98, 0.76],
    [0.62, 0.86],
    [0.42, 1.12],
    [0.4, 1.34],
    // An elbow: the hand is in the pocket.
    [0.5, 1.4],
    [0.46, 1.72],
    [0.34, 1.98],
    // The collar stands up; the head; the hat, its brim tilted.
    [0.18, 2.06],
    [0.17, 2.16],
    [0.15, 2.26],
    [0.42, 2.27],
    [0.4, 2.33],
    [0.21, 2.37],
    [0.18, 2.55],
    [0.02, 2.52],
    [-0.13, 2.6],
    [-0.2, 2.41],
    [-0.42, 2.41],
    [-0.42, 2.35],
    [-0.16, 2.29],
    [-0.15, 2.16],
    [-0.19, 2.06],
    [-0.36, 1.98],
    [-0.48, 1.7],
    [-0.52, 1.38],
    [-0.4, 1.32],
    [-0.38, 1.1],
    [-0.46, 0.5],
    [-0.34, 0.46],
  ];
  line.forEach(([x, y], i) => {
    if (i) s.lineTo(x, y);
    else s.moveTo(x, y);
  });
  const m = new THREE.Mesh(
    new THREE.ShapeGeometry(s),
    new THREE.ShaderMaterial({
      uniforms: { uAirT: AIR.uAirT },
      vertexShader: `uniform float uAirT; void main(){ vec3 p = position;
        float tail = smoothstep(0.35, 1.0, p.x) * step(p.y, 1.2);
        p.y += tail * (0.10 * sin(uAirT * 4.1 - p.x * 4.0) + 0.05 * sin(uAirT * 7.3 + p.y * 5.0));
        p.x += tail * 0.06 * sin(uAirT * 3.3);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: 'void main(){ gl_FragColor = vec4(0.022, 0.009, 0.007, 1.0); }',
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  m.name = 'watcher';
  return m;
}
/** Taller than life, as somebody up on a rock looks. */
const TALLER = 1.75;

export class Canyon {
  readonly group = new THREE.Group();
  private rocks: THREE.Mesh[];
  private man = figure();

  /** `ridged`: with the outpost's ridges, where the outpost itself does not stand. */
  constructor(floor: Floor, ridged = true) {
    // The fires at the mouth light the stone, and the lizard men's the side that looks at them.
    const lit = (x: number, z: number, up: number, reach: number, power: number): Spill => ({
      at: new THREE.Vector3(x, floor(x, z) + up, z),
      reach,
      power,
      halo: 0,
      blink: 0,
    });
    const spills = [
      ...TORCHES.map(({ off, high }) => lit(GAP[0] + off[0], GAP[1] + off[1], high * 0.6, 42, 1.7)),
      lit(...CAMP, 6, 140, 1.6),
    ];
    this.rocks = [crags(floor, spills)];
    if (ridged) this.rocks.push(mouth(floor, spills));
    this.man.position.set(...WATCHER);
    this.man.scale.setScalar(TALLER);
    this.group.add(...this.rocks, this.man);
  }

  /** He is a cut-out: he always has his front to whoever looks. */
  update(eye: THREE.Object3D, there = true) {
    this.man.visible = there;
    const { x, z } = this.man.position;
    this.man.rotation.y = Math.atan2(eye.position.x - x, eye.position.z - z);
  }

  dispose() {
    for (const m of [...this.rocks, this.man]) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  }
}
