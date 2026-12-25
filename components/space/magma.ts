/**
 * The magma over Mars (docs/specs/drive-space.md, "Round 33"; plan: lib/art/mars-magma.ts). Fields
 * and rivers of it between burnt banks, dark crust drifting on it and cracking open; copper spouts
 * that pour it out of the cities' rock; wells that throw it up with the beat. All the magma is one
 * drawing, and so are its rocks, its copper and its sparks.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import {
  bankAt,
  MAGMA_FEEDERS,
  MAGMA_FIELDS,
  MAGMA_LEVEL,
  MAGMA_POURS,
  MAGMA_RIVERS,
  MAGMA_WELLS,
  type MagmaField,
  type MagmaPour,
  type MagmaRiver,
  type MagmaWell,
  magmaAt,
} from '@/lib/art/mars-magma';
import {
  bakeLight,
  copperSkin,
  Forge,
  halos,
  PULSE,
  rockShape,
  rockSkin,
  type Spill,
} from './copper';
import { AIR, inAir } from './mars-air';
import { chance } from './mars-land';
import { TALL, trueSize } from './true-size';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ── The surface ───────────────────────────────────────────── */

/**
 * One surface for all of it, from how far each point is from the molten edge (vMag.x, metres; under
 * 0 is molten). vMag.y fades it out over the sand, vMag.zw is where it lies along and across the
 * flow, vFlow is how fast it runs (m/s) and whether it falls through the air.
 */
export function magmaSkin(): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    transparent: true,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uPulse = PULSE;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aMag; attribute vec2 aFlow; varying vec4 vMag; varying vec2 vFlow;`,
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMag = aMag; vFlow = aFlow;');
  };
  mat.customProgramCacheKey = () => 'magma';
  return inAir(mat, {
    key: 'magma',
    pars: `
      varying vec4 vMag; varying vec2 vFlow; uniform float uPulse; vec3 mGlow;
      vec2 mSeed(vec2 p){ return vec2(airHash(p), airHash(p + 37.7)); }
      // Plates of crust: how near a point is to the crack round its plate, and the plate's own chance.
      vec2 mPlate(vec2 p){
        vec2 i = floor(p); vec2 f = fract(p); float a = 9.0; float b = 9.0; float own = 0.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(float(x), float(y));
          float d = length(g + 0.14 + 0.72 * mSeed(i + g) - f);
          if (d < a) { b = a; a = d; own = airHash(i + g + 5.0); } else if (d < b) b = d;
        }
        return vec2(b - a, own);
      }`,
    colour: `
      float far = length(vAirP - cameraPosition);
      float seen = smoothstep(1300.0, 200.0, far);
      vec2 run = vMag.zw - vec2(uPulse * vFlow.x, 0.0);
      float broad = airNoise(vAirP.xz * 0.05);
      float grain = airNoise(vAirP.xz * 0.42) * 0.6 + airNoise(vAirP.xz * 1.1) * 0.4;
      float shore = vMag.x + (broad - 0.5) * 7.0 * (1.0 - vFlow.y) + (grain - 0.5) * 3.0 * seen;
      float molten = 1.0 - smoothstep(-0.8, 0.6, shore);
      float deep = smoothstep(0.0, 26.0, -shore);
      // Crust: plates pulled along by the flow, bent by it, torn open where it runs hottest.
      vec2 bend = vec2(airNoise(run * 0.03 + 3.0), airNoise(run * 0.03 + 19.0)) - 0.5;
      vec2 plate = mPlate((run + bend * 26.0) * vec2(0.052, 0.074));
      float tide = airNoise(run * 0.018 + 40.0) * 0.65 + airNoise(run * 0.05 + 9.0) * 0.35;
      float shut = smoothstep(0.66, 0.46, tide + 0.1 * deep - 0.18 * plate.y);
      shut = max(shut, 0.85 * smoothstep(5.0, 1.0, -shore) * step(0.35, plate.y));
      float crust = shut * smoothstep(0.03, 0.12 + 0.1 * plate.y, plate.x) * (1.0 - vFlow.y);
      // The beat goes through it as through the pipes and the cracks.
      float u = fract(uPulse * 0.16 - (vMag.z + 0.4 * vMag.w) / 420.0);
      float beat = exp(-u * 5.0) + smoothstep(0.94, 1.0, u);
      float silk = airNoise(run * vec2(0.035, 0.24) + bend * 3.0);
      float heat = 0.30 + 0.34 * deep + 0.75 * silk + 0.42 * beat;
      heat = mix(heat, 0.55 + 0.9 * airNoise(vec2(run.x * 0.045, vMag.w * 0.9)) + 0.3 * beat, vFlow.y);
      vec3 fire = mix(vec3(0.20, 0.014, 0.002), vec3(0.62, 0.095, 0.008), smoothstep(0.35, 0.95, heat));
      fire = mix(fire, vec3(0.95, 0.27, 0.035), smoothstep(0.95, 1.6, heat));
      vec3 plateCol = vec3(0.060, 0.030, 0.020) * (0.6 + 0.9 * grain);
      // Burnt rock by the edge, umber beyond it, thinning over the sand in tongues.
      vec3 burnt = mix(vec3(0.050, 0.026, 0.018), vec3(0.19, 0.078, 0.038), smoothstep(12.0, 70.0, shore + broad * 16.0));
      burnt *= 0.62 + 0.8 * grain;
      diffuseColor.rgb = mix(burnt, plateCol, molten);
      float rim = vMag.y + (airNoise(vAirP.xz * 0.02 + 8.0) - 0.5) * 0.4 + (broad - 0.5) * 0.18;
      diffuseColor.a = 1.0 - smoothstep(0.66, 0.92, max(rim, vMag.y * 0.93));
      mGlow = fire * (1.0 - crust) * molten;
      // The rock next to it takes its light, and fine cracks in the bank still burn.
      mGlow += (1.0 - molten) * vec3(0.34, 0.055, 0.006) * exp(-max(shore, 0.0) / 9.0) * (0.35 + 0.5 * grain + 0.3 * beat);
      mGlow += (1.0 - molten) * fire * smoothstep(0.05, 0.0, mPlate(vAirP.xz * 0.085).x) * smoothstep(34.0, 6.0, shore) * 0.8 * seen;
      mGlow += crust * molten * vec3(0.10, 0.012, 0.001) * (0.5 + beat);`,
    emissive: 'totalEmissiveRadiance += mGlow;',
  });
}

/** Points with what the surface needs of each, grown row by row into one sheet. */
class Sheet {
  pos: number[] = [];
  mag: number[] = [];
  flow: number[] = [];
  index: number[] = [];

  point(
    p: [number, number, number],
    mag: [number, number, number, number],
    flow: [number, number],
  ) {
    this.pos.push(...p);
    this.mag.push(...mag);
    this.flow.push(...flow);
    return this.pos.length / 3 - 1;
  }

  /** Joins two rows of points; `round` closes them into rings. */
  join(a: number[], b: number[], round = false) {
    const n = a.length;
    for (let j = 0; j < (round ? n : n - 1); j++) {
      const k = (j + 1) % n;
      this.index.push(a[j], a[k], b[j], a[k], b[k], b[j]);
    }
  }

  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aMag', new THREE.Float32BufferAttribute(this.mag, 4));
    g.setAttribute('aFlow', new THREE.Float32BufferAttribute(this.flow, 2));
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}

function field(s: Sheet, f: MagmaField) {
  const rings = Math.round(f.r / 6.5);
  const round = Math.round(f.r / 2.6);
  let last: number[] = [];
  for (let i = 0; i <= rings; i++) {
    const far = Math.max(0.002, i / rings);
    const row = Array.from({ length: round }, (_, j) => {
      const a = ((j + (i % 2) / 2) / round) * TAU;
      const [dx, dz] = [Math.cos(a) * far * f.r, Math.sin(a) * far * f.r];
      const p = magmaAt(f, dx, dz);
      return s.point([f.x + dx, p.y, f.z + dz], [p.shore, far, dx, dz], [2.2, 0]);
    });
    if (i) s.join(row, last, true);
    last = row;
  }
}

/** Where a river runs, smoothed through its corners. */
const course = (r: MagmaRiver) =>
  new THREE.CatmullRomCurve3(
    r.pts.map(([x, z]) => V(x, 0, z)),
    false,
    'centripetal',
  );

/** Across a river: how many of its half widths out, molten in the middle, banks beyond. */
const ACROSS = [-3.6, -2.6, -1.9, -1.45, -1.12, -0.8, 0, 0.8, 1.12, 1.45, 1.9, 2.6, 3.6];

function river(s: Sheet, r: MagmaRiver, seed: number) {
  const line = course(r);
  const l = line.getLength();
  const n = Math.max(3, Math.round(l / 7));
  const c = chance(seed);
  let last: number[] = [];
  for (let i = 0; i <= n; i++) {
    const p = line.getPointAt(i / n);
    const t = line.getTangentAt(i / n);
    const d = (i / n) * l;
    // It swells and narrows, and its two ends melt into what they meet.
    const w = r.w * (0.86 + 0.24 * Math.sin(d * 0.045 + seed) + 0.1 * (c() - 0.5));
    const end = Math.max(0, 1 - Math.min(d, l - d) / (r.w * 1.6));
    const row = ACROSS.map((k) => {
      const shore = (Math.abs(k) - 1) * w;
      const y = shore < 0 ? MAGMA_LEVEL + 0.35 : bankAt(shore, c(), 3 + r.w * 0.16) + 0.2;
      const out = Math.max(0, (Math.abs(k) - 2.2) / 1.4);
      return s.point(
        [p.x - t.z * k * w, y * (1 - out) + 0.35 * out, p.z + t.x * k * w],
        [shore, Math.max(end, Math.min(1, Math.abs(k) / 3.6) ** 1.3), d, k * w],
        [9, 0],
      );
    });
    if (i) s.join(row, last);
    last = row;
  }
}

/** The way a spout faces: from its lip to its pool, across the floor. */
function facing(p: MagmaPour): [number, number] {
  const [dx, dz] = [p.pool[0] - p.lip[0], p.pool[1] - p.lip[2]];
  const l = Math.hypot(dx, dz);
  return [dx / l, dz / l];
}

/** The stream in the trough, the falling sheet, and the pool it beats open below. */
function pour(s: Sheet, p: MagmaPour, seed: number) {
  const [ux, uz] = facing(p);
  const drop = p.lip[1] - MAGMA_LEVEL;
  const reach = Math.hypot(p.pool[0] - p.lip[0], p.pool[1] - p.lip[2]);
  const rows = 18;
  let last: number[] = [];
  for (let i = -3; i <= rows; i++) {
    const u = Math.max(0, i / rows);
    const back = i < 0 ? (-i / 3) * p.back : 0;
    const [out, y] = [reach * u - back, p.lip[1] - drop * u * u + (i < 0 ? 0.2 : 0)];
    // It draws together as it falls, then frays.
    const w = p.w * (1 - 0.35 * u + 0.5 * u ** 6);
    const row = [-1, -0.5, 0, 0.5, 1].map((k) => {
      const bow = (1 - k * k) * p.w * 0.5;
      const o = out + bow;
      return s.point(
        [p.lip[0] + ux * o - uz * k * w, y, p.lip[2] + uz * o + ux * k * w],
        [-9, 0, u * drop, k * w],
        [34 + drop * 0.1, 1],
      );
    });
    if (i > -3) s.join(row, last);
    last = row;
  }
  const c = chance(seed);
  const wob = [c() * TAU, c() * TAU];
  let ring: number[] = [];
  const rings = [0.02, 0.35, 0.62, 0.8, 0.92, 1.04, 1.2, 1.5, 2];
  for (const far of rings) {
    const row = Array.from({ length: 34 }, (_, j) => {
      const a = (j / 34) * TAU;
      const R = p.r * (0.72 + 0.09 * Math.sin(a * 3 + wob[0]) + 0.07 * Math.sin(a * 5 + wob[1]));
      const shore = (far - 0.8) * R;
      const d = far * R;
      const k = Math.max(0, (far - 1.2) / 0.8);
      const y =
        (shore < 0 ? MAGMA_LEVEL + 0.6 : bankAt(shore, c(), 2 + p.r * 0.1) + 0.3) * (1 - k) +
        0.3 * k;
      return s.point(
        [p.pool[0] + Math.cos(a) * d, y, p.pool[1] + Math.sin(a) * d],
        // It runs outward from where the sheet lands.
        [shore, far / 2, d, a * p.r * 0.5],
        [7, 0],
      );
    });
    if (ring.length) s.join(row, ring, true);
    ring = row;
  }
}

/** Every bit of magma there is. */
export function magmaGround(): THREE.BufferGeometry {
  const s = new Sheet();
  for (const f of MAGMA_FIELDS) field(s, f);
  [...MAGMA_RIVERS, ...MAGMA_FEEDERS].forEach((r, i) => {
    river(s, r, 17 + i * 5);
  });
  MAGMA_POURS.forEach((p, i) => {
    pour(s, p, 91 + i * 3);
  });
  return s.done();
}

/* ── What stands round it ──────────────────────────────────── */

// A glow's card reaches no lower than the ground, or the sand would cut it off in a straight line.

/** A copper trough out of the rock: a collar, a gutter on two brackets, a turned lip. */
function spout(f: Forge, p: MagmaPour) {
  const [ux, uz] = facing(p);
  const w = p.w * 1.25;
  // Along +x is the way it pours, from the lip.
  f.at(p.lip[0], p.lip[1], p.lip[2], Math.atan2(-uz, ux), () => {
    const l = p.back;
    f.box([l, w * 0.4, w * 2.3], [-l / 2, -w * 0.62, 0], 'burnt');
    for (const s of [-1, 1]) {
      f.box([l, w * 0.95, w * 0.28], [-l / 2, -w * 0.4, s * w * 1.08], 'copper');
      f.box([l * 0.98, w * 0.16, w * 0.4], [-l / 2, w * 0.55, s * w * 1.08], 'sand');
      f.bar(V(-w * 0.7, -w * 0.5, s * w), V(-l * 0.8, -w * 4, s * w), w * 0.32, 'burnt');
    }
    for (const x of [-w * 0.25, -l * 0.34, -l * 0.62])
      f.box([w * 0.34, w * 1.25, w * 2.8], [x, -w * 0.85, 0], 'iron');
    f.lamp(0, w * 0.4, 0, w * 9, 1.6, w * 7);
  });
  // Light up the falling sheet and from the pool.
  for (const u of [0.35, 0.7])
    f.lamp(
      p.lip[0] + (p.pool[0] - p.lip[0]) * u,
      p.lip[1] * (1 - u * u),
      p.lip[2] + (p.pool[1] - p.lip[2]) * u,
      p.r * 3,
      1,
      p.w * 8,
    );
  f.lamp(p.pool[0], p.r * 1.1, p.pool[1], p.r * 4, 2, p.r * 2.4);
}

/** A well: a ribbed copper collar round its mouth, held down by claws. */
export function well(f: Forge, w: MagmaWell) {
  const r = w.r;
  f.at(w.x, w.y ?? 0, w.z, w.x, () => {
    f.turned(
      [
        [r * 1.7, -3],
        [r * 1.42, r * 0.5],
        [r * 1.42, r * 0.5],
        [r * 1.2, r * 1.0],
        [r * 1.2, r * 1.0],
        [r * 0.86, r * 1.05],
        [r * 0.8, r * 0.2],
      ],
      [0, 0, 0],
      'copper',
      { seg: 36, plate: 5 },
    );
    f.hoop(r * 1.44, r * 0.07, r * 0.5, 'sand', 0, TAU, 36);
    f.hoop(r * 1.02, r * 0.09, r * 1.06, 'sand', 0, TAU, 36);
    f.hoop(r * 0.84, r * 0.05, r * 0.98, 'neon', 0, TAU, 36);
    f.round(6, () => {
      f.pipe(
        [
          [r * 2.2, -2, 0],
          [r * 2.05, r * 0.7, 0],
          [r * 1.6, r * 1.3, 0],
          [r * 1.15, r * 1.15, 0],
        ],
        r * 0.12,
        'burnt',
        6,
      );
      f.box([r * 0.7, r * 0.3, r * 0.6], [r * 2.2, -0.5, 0], 'iron');
    });
    f.lamp(0, r * 2.6, 0, r * 9, 2.4, r * 5);
  });
}

/** Burnt stones along the banks and in the shallows, many copies of three shapes. */
function stones(spills: Spill[]): THREE.Group {
  const r = chance(505);
  const at: THREE.Vector4[] = [];
  for (const f of MAGMA_FIELDS)
    for (let i = 0, got = 0; i < 4000 && got < f.r * 0.45; i++) {
      const a = r() * TAU;
      const far = Math.sqrt(r()) * 0.9;
      const [dx, dz] = [Math.cos(a) * far * f.r, Math.sin(a) * far * f.r];
      const p = magmaAt(f, dx, dz);
      if (p.shore < -7 || p.shore > 22) continue;
      at.push(new THREE.Vector4(f.x + dx, p.y, f.z + dz, 1.4 + 11 * r() ** 4));
      got++;
    }
  for (const q of MAGMA_RIVERS) {
    const line = course(q);
    const l = line.getLength();
    for (let d = 12; d < l - 12; d += 9 + 26 * r()) {
      const p = line.getPointAt(d / l);
      const t = line.getTangentAt(d / l);
      const k = (r() < 0.5 ? -1 : 1) * q.w * (1.35 + 0.7 * r());
      at.push(new THREE.Vector4(p.x - t.z * k, 2, p.z + t.x * k, 1.6 + q.w * 0.42 * r() ** 2));
    }
  }
  const skin = inAir(rockSkin(0x4d3122), { key: 'cliff' });
  skin.flatShading = true;
  const group = new THREE.Group();
  const m = new THREE.Matrix4();
  const lights: Spill[] = [{ at: V(3, -1.4, 0), reach: 6, power: 1.5, halo: 0, blink: 0 }];
  [0, 1, 2].forEach((k) => {
    const mine = at.filter((_, i) => i % 3 === k);
    const { geo } = rockShape(
      {
        r: 1,
        seed: 30 + k * 11,
        shape: [1.5, 0.55 + k * 0.3, 1.05],
        cuts: [
          { n: V(0.35 - k * 0.4, 0.9, 0.2).normalize(), h: 0.42, ore: false },
          { n: V(-0.9, 0.2, k * 0.5 - 0.4).normalize(), h: 0.6, ore: false },
        ],
      },
      2,
      V(0, 0, 0),
    );
    bakeLight(geo, V(...MARS_LIGHT), [], lights);
    const mesh = new THREE.InstancedMesh(geo, skin, mine.length);
    mine.forEach((p, i) => {
      const q = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(r() * 0.5, r() * TAU, r() * 0.5),
      );
      mesh.setMatrixAt(i, m.compose(V(p.x, p.y + p.w * 0.15, p.z), q, V(p.w, p.w, p.w)));
    });
    mesh.frustumCulled = false;
    mesh.userData.stones = mine.length;
    group.add(mesh);
  });
  for (const f of MAGMA_FIELDS)
    for (let i = 0, got = 0; i < 900 && got < f.r / 16; i++) {
      const [dx, dz] = [(r() * 2 - 1) * f.r * 0.8, (r() * 2 - 1) * f.r * 0.8];
      if (magmaAt(f, dx, dz).shore > -12) continue;
      spills.push({ at: V(f.x + dx, 24, f.z + dz), reach: 90, power: 1, halo: 50, blink: 0 });
      got++;
    }
  return group;
}

/** How many drops one well throws in a burst. */
const JET = 260;

/** Sparks over the fields (or from the spots in `embers`), and what the wells throw: up with the
 * beat, over, and down again. */
export function sparks(
  wells = MAGMA_WELLS,
  fields = MAGMA_FIELDS,
  embers: [number, number, number][] = [],
): THREE.Points {
  const r = chance(812);
  const at: number[] = [];
  const go: number[] = [];
  for (const w of wells)
    for (let i = 0; i < JET; i++) {
      const a = r() * TAU;
      const lean = 0.01 + 0.13 * r() ** 3;
      const up = Math.sqrt(2 * 30 * w.high) * (0.55 + 0.45 * r());
      // Fat and close together at the start of the burst, thin drops after.
      at.push(
        w.x,
        (w.y ?? 0) + w.r,
        w.z,
        i < JET * 0.6 ? w.r * (0.42 + 0.3 * r()) : 1 + w.r * 0.14 * r(),
      );
      go.push(Math.cos(a) * lean * up, up, Math.sin(a) * lean * up, i / JET);
    }
  for (const e of embers) {
    at.push(...e, 0.4 + 0.5 * r());
    go.push(r() - 0.5, 0, r() - 0.5, r());
  }
  for (const f of fields)
    for (let i = 0, got = 0; i < 5000 && got < f.r * 0.8; i++) {
      const [dx, dz] = [(r() * 2 - 1) * f.r, (r() * 2 - 1) * f.r];
      if (Math.hypot(dx, dz) > f.r || magmaAt(f, dx, dz).shore > 0) continue;
      at.push(f.x + dx, 1, f.z + dz, 0.5 + 0.7 * r());
      // No way up of its own: it drifts.
      go.push(r() - 0.5, 0, r() - 0.5, r());
      got++;
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(new Array((at.length / 4) * 3).fill(0), 3),
  );
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 4));
  g.setAttribute('aGo', new THREE.Float32BufferAttribute(go, 4));
  const p = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uPulse: PULSE },
      vertexShader: `attribute vec4 aAt; attribute vec4 aGo; uniform float uPulse; ${TALL} varying float vHot;
        void main(){
          vec3 p = aAt.xyz; float size = aAt.w;
          if (aGo.y > 0.0) {
            // A burst every 6.25 s, as the beat: all of it leaves in the first second and a half.
            float age = fract(uPulse * 0.16 + p.x * 0.013) * 6.25 - aGo.w * 1.5;
            float life = 2.0 * aGo.y / 30.0;
            float k = age / life;
            p += vec3(aGo.x, aGo.y - 15.0 * age, aGo.z) * max(age, 0.0);
            vHot = step(0.0, age) * step(k, 1.0) * (1.0 - 0.6 * k);
          } else {
            float k = fract(uPulse * 0.09 + aGo.w);
            p += vec3(aGo.x * 40.0 + sin(k * 9.0 + aGo.w * 40.0) * 5.0, k * 75.0, aGo.z * 40.0) * vec3(k, 1.0, k);
            vHot = smoothstep(0.0, 0.08, k) * (1.0 - k);
          }
          vec4 v = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * v;
          gl_PointSize = vHot > 0.0 ? clamp(size * 0.86 / max(-v.z, 1.0), 0.0018, 0.09) * uTall : 0.0;
        }`,
      fragmentShader: `varying float vHot;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = pow(max(1.0 - d, 0.0), 1.6);
          vec3 c = mix(vec3(0.62, 0.09, 0.01), vec3(1.0, 0.44, 0.10), smoothstep(0.35, 0.95, vHot * (0.6 + 0.6 * a)));
          gl_FragColor = vec4(c * a * min(1.0, vHot * 1.6), 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  p.frustumCulled = false;
  p.userData.sparks = at.length / 4;
  return trueSize(p);
}

/** All of it, standing on y = 0. */
export function magma(): THREE.Group {
  const group = new THREE.Group();
  const ground = new THREE.Mesh(magmaGround(), magmaSkin());
  // Over the sand and the sulfur, under everything else that is see-through.
  ground.renderOrder = -1;
  ground.userData.magma = MAGMA_FIELDS.length + MAGMA_RIVERS.length;
  const f = new Forge();
  for (const p of MAGMA_POURS) spout(f, p);
  for (const w of MAGMA_WELLS) well(f, w);
  for (const q of MAGMA_RIVERS) {
    const line = course(q);
    const l = line.getLength();
    for (let d = 20; d < l; d += 46) {
      const p = line.getPointAt(d / l);
      f.lamp(p.x, q.w * 1.3, p.z, 60, 1, q.w * 2.6);
    }
  }
  const copper = f.finish(V(...MARS_LIGHT), [], [], inAir(copperSkin(), { key: 'cliff' }));
  copper.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.Material;
    if (!m.userData.air) inAir(m, { key: `cliff-${m.type}` });
  });
  const rocks = stones(f.spills);
  group.add(ground, copper, rocks, sparks(), halos(f.spills, AIR.uAirT));
  return group;
}
