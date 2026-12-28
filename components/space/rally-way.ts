/**
 * The way the Mars Rally runs, drawn (docs/specs/drive-space.md, "Round 41: the rally in the look of
 * Mars"): a picture of the track for the sand to paint itself by, a copper arch over every gate that
 * burns gold while it is the next, small lamps along both edges, and the wells and embers of the
 * magma beside it. Where it all stands is lib/art/space-rally-land.ts.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import {
  COURSE_LENGTH,
  courseAt,
  GATES,
  gateFeet,
  HOT,
  HOT_OFF,
  HOT_WELLS,
  hotAt,
  lakeAt,
  onCourse,
  PLAIN,
  rallyFloor,
  WAY_HALF,
} from '@/lib/art/space-rally-land';
import { copperSkin, Forge, halos, PULSE } from './copper';
import { sparks, well } from './magma';
import { AIR, inAir } from './mars-air';
import { chance } from './mars-land';
import { flagCloth, flagShape } from './rally-fx';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ── The picture the sand reads ────────────────────────────── */

const MAP = { w: 280, h: 220 };
/** How many waves of light run round the loop at once. */
export const WAVES = 5;

/** For each spot of the plain: metres to the side of the track, where in a wave of light it lies
 * (as a cosine and a sine, so it blends), and metres from the magma's shore. */
export function wayPicture(): Float32Array {
  const { w, h } = MAP;
  const out = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const c = onCourse(
        PLAIN.x0 + ((i + 0.5) / w) * (PLAIN.x1 - PLAIN.x0),
        PLAIN.z0 + ((j + 0.5) / h) * (PLAIN.z1 - PLAIN.z0),
      );
      const a = (c.s / COURSE_LENGTH) * WAVES * Math.PI * 2;
      out.set(
        [Math.max(-300, Math.min(300, c.off)), Math.cos(a), Math.sin(a), hotAt(c.s, c.off)],
        (j * w + i) * 4,
      );
    }
  return out;
}

export function wayMap(): THREE.DataTexture {
  // Half floats: every phone can blend between them.
  const half = Uint16Array.from(wayPicture(), (v) => THREE.DataUtils.toHalfFloat(v));
  const map = new THREE.DataTexture(half, MAP.w, MAP.h, THREE.RGBAFormat, THREE.HalfFloatType);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/* ── The gates ─────────────────────────────────────────────── */

/** How high an arch stands over its feet. */
export const ARCH = 46;

/** A point of an arch from foot (-1) to foot (1): steep at the feet, flat over the track. */
const bow = (u: number, half: number, rise: number, z = 0): [number, number, number] => [
  u * half,
  rise * (1 - Math.abs(u) ** 2.6),
  z,
];

/** One gate's copper: a round base on each side, two ribs bowed over the track, ties between. */
function arch(f: Forge, half: number, feet: [number, number]) {
  const lift = Math.min(...feet);
  [-1, 1].forEach((side, i) => {
    f.at(side * half, feet[i], 0, 0, () => {
      f.turned(
        [
          [8.4, -4],
          [8, 1.2],
          [8, 1.2],
          [6.2, 4],
          [4.4, 5.4],
          [3.4, 9],
        ],
        [0, 0, 0],
        'copper',
        { seg: 28, plate: 4 },
      );
      f.hoop(8.1, 0.22, 1.5, 'sand', 0, Math.PI * 2, 28);
      f.hoop(5.5, 0.16, 4.8, 'neon', 0, Math.PI * 2, 28);
      f.lamp(0, 5.5, 0, 26, 1, 9);
    });
  });
  const us = Array.from({ length: 13 }, (_, i) => -1 + i / 6);
  f.at(0, lift, 0, 0, () => {
    for (const z of [-2.6, 2.6])
      f.pipe(
        us.map((u) => bow(u, half, ARCH, z)),
        0.95,
        'copper',
        8,
      );
    f.pipe(
      us.map((u) => bow(u, half * 0.985, ARCH + 5)),
      0.6,
      'burnt',
      6,
    );
    for (let i = 1; i < 24; i++) {
      const u = -1 + i / 12;
      const [x, y] = bow(u, half, ARCH);
      const [tx, ty] = bow(u, half * 0.985, ARCH + 5);
      f.bar(V(x, y, -2.6), V(tx, ty, 0), 0.4, 'iron');
      f.bar(V(x, y, 2.6), V(tx, ty, 0), 0.4, 'iron');
      f.bar(V(x, y, -2.6), V(x, y, 2.6), 0.5, i % 2 ? 'burnt' : 'sand');
    }
  });
}

/** The line of light under every arch, in one drawing: gold on the one you must take next. */
function lights(next: { value: number }): THREE.Mesh {
  return gateLines(
    GATES.slice(1).map((g, k) => {
      const feet = gateFeet(g);
      const half = Math.hypot(feet[1][0] - feet[0][0], feet[1][2] - feet[0][2]) / 2;
      const [c, s] = [Math.cos(g.yaw), Math.sin(g.yaw)];
      const y0 = Math.min(feet[0][1], feet[1][1]);
      return {
        gate: k + 1,
        line: Array.from({ length: 13 }, (_, i): [number, number, number] => {
          const [x, y] = bow(-0.97 + (i / 6) * 0.97, half, ARCH - 1.9);
          return [g.x + c * x, y0 + y, g.z - s * x];
        }),
      };
    }),
    next,
  );
}

/** A line of light for each gate, wherever it runs: dark embers, gold while its gate is next. */
export function gateLines(
  gates: { gate: number; line: [number, number, number][] }[],
  next: { value: number },
  thick = 0.62,
): THREE.Mesh {
  const parts = gates.map(({ gate, line }) => {
    const curve = new THREE.CatmullRomCurve3(line.map((p) => V(...p)));
    const geo = new THREE.TubeGeometry(curve, 40, thick, 5);
    geo.setAttribute(
      'aGate',
      new THREE.Float32BufferAttribute(new Array(geo.attributes.position.count).fill(gate), 1),
    );
    const uv = geo.attributes.uv;
    geo.setAttribute(
      'aRun',
      new THREE.Float32BufferAttribute(
        Array.from({ length: uv.count }, (_, i) => Math.abs(uv.getX(i) - 0.5) * 2),
        1,
      ),
    );
    return geo;
  });
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uNext = next;
    s.uniforms.uPulse = PULSE;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aGate; attribute float aRun; varying float vGate; varying float vRun;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGate = aGate; vRun = aRun;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vGate; varying float vRun; uniform float uNext; uniform float uPulse;',
      )
      .replace(
        '#include <color_fragment>',
        `float mine = step(abs(vGate - uNext), 0.5);
        // Light climbs both sides of the next one to the top.
        float climb = pow(fract(vRun * 1.5 + uPulse * 0.9), 3.0);
        diffuseColor.rgb = mix(vec3(0.42, 0.10, 0.02), vec3(1.6, 0.92, 0.32) * (0.75 + 0.9 * climb), mine);`,
      );
  };
  mat.customProgramCacheKey = () => 'rally-arch';
  const m = new THREE.Mesh(mergeGeometries(parts), inAir(mat, { key: 'rally-arch' }));
  m.userData.arches = parts.length;
  return m;
}

/** A torn red flag on each side of every gate, on the arch's shoulders and the start's towers. */
function flags(): THREE.InstancedMesh {
  const spots = GATES.flatMap((g, i) => {
    if (i === 0)
      return [-1, 1].map((side) => {
        const x = g.x + Math.cos(g.yaw) * side * g.half;
        const z = g.z - Math.sin(g.yaw) * side * g.half;
        return V(x, rallyFloor(x, z) + 13, z);
      });
    return gateFeet(g).map(([x, y, z]) => V(x, y + 13, z));
  });
  return flagsAt(spots);
}

/** Torn red flags on poles that stand here. */
export function flagsAt(spots: THREE.Vector3[], size = 11): THREE.InstancedMesh {
  const cloth = new THREE.InstancedMesh(flagShape(), flagCloth({ value: 0.35 }), spots.length);
  const o = new THREE.Object3D();
  spots.forEach((p, i) => {
    o.position.copy(p);
    o.scale.set(size, size, size * 0.8);
    // They all stream the way the wind blows.
    o.rotation.y = 2.75 + 0.3 * Math.sin(i * 2.1);
    o.updateMatrix();
    cloth.setMatrixAt(i, o.matrix);
  });
  cloth.computeBoundingSphere();
  cloth.userData.flags = spots.length;
  return cloth;
}

/* ── The lamps along the edges ─────────────────────────────── */

/** Metres from one lamp to the next: they tell you how fast you go. */
export const LAMP_EVERY = { desk: 30, phone: 45 };

/** Small copper posts with a lit head, all along both edges, out of the lake and the magma. */
function lamps(phone: boolean): THREE.InstancedMesh {
  const every = phone ? LAMP_EVERY.phone : LAMP_EVERY.desk;
  const at: [number, number, number, number][] = [];
  for (let s = 0; s < COURSE_LENGTH - every / 2; s += every)
    for (const side of [-1, 1]) {
      const c = courseAt(s);
      const off = side * (WAY_HALF + 5);
      const [x, z] = [c.x + Math.cos(c.yaw) * off, c.z - Math.sin(c.yaw) * off];
      if (lakeAt(x, z) > 0 || hotAt(s, off) < 3) continue;
      at.push([x, rallyFloor(x, z), z, s]);
    }
  const f = new THREE.LatheGeometry(
    [
      [0.95, -0.6],
      [0.7, 0.35],
      [0.34, 0.6],
      [0.3, 2.3],
      [0.62, 2.45],
      [0.62, 3.1],
      [0.4, 3.35],
      [0, 3.45],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    8,
  );
  const mat = new THREE.MeshLambertMaterial({ color: 0x8a5632 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uPulse = PULSE;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aAlong; varying float vUp; varying float vAlong;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvUp = position.y; vAlong = aAlong;',
      );
  };
  mat.customProgramCacheKey = () => 'rally-lamp';
  const m = new THREE.InstancedMesh(
    f,
    inAir(mat, {
      key: 'rally-lamp',
      pars: 'varying float vUp; varying float vAlong; uniform float uPulse;',
      emissive: `
        float wave = fract(uPulse * 0.16 - vAlong);
        wave = pow(wave, 7.0) + 0.35 * smoothstep(0.18, 0.0, wave);
        totalEmissiveRadiance += vec3(1.0, 0.42, 0.10) * smoothstep(2.42, 2.5, vUp) * smoothstep(3.14, 3.05, vUp) * (0.8 + 2.2 * wave);`,
    }),
    at.length,
  );
  const o = new THREE.Object3D();
  at.forEach(([x, y, z], i) => {
    o.position.set(x, y, z);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  f.setAttribute(
    'aAlong',
    new THREE.InstancedBufferAttribute(
      Float32Array.from(at, (p) => (p[3] / COURSE_LENGTH) * WAVES),
      1,
    ),
  );
  m.computeBoundingSphere();
  m.userData.lamps = at.length;
  return m;
}

/* ── All of it ─────────────────────────────────────────────── */

export interface WayView {
  group: THREE.Group;
  /** Which gate is next for you, or -1. */
  update(next: number): void;
}

export function wayView(phone = false): WayView {
  const group = new THREE.Group();
  const next = { value: -1 };
  const sun = V(...MARS_LIGHT);
  const metal = inAir(copperSkin(), { key: 'cliff' });
  const spills: Forge['spills'] = [];
  const settle = (f: Forge) => {
    const made = f.finish(sun, [], f.spills, metal);
    made.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      if (!m.userData.air) inAir(m, { key: `cliff-${m.type}` });
    });
    group.add(made);
    spills.push(...f.spills);
  };
  // Three gates to a drawing: those behind you cost nothing.
  for (let k = 1; k < GATES.length; k += 3) {
    const f = new Forge();
    for (const g of GATES.slice(k, k + 3)) {
      const feet = gateFeet(g);
      const half = Math.hypot(feet[1][0] - feet[0][0], feet[1][2] - feet[0][2]) / 2;
      f.at(g.x, 0, g.z, g.yaw, () => arch(f, half, [feet[0][1], feet[1][1]]));
    }
    settle(f);
  }
  const wells = HOT_WELLS.map((w) => ({ ...w, y: rallyFloor(w.x, w.z) }));
  const f = new Forge();
  for (const w of wells) well(f, w);
  settle(f);
  // Embers drifting up off the magma.
  const r = chance(733);
  const embers: [number, number, number][] = [];
  for (const h of HOT)
    for (let s = h.from + 40; s < h.to - 40; s += phone ? 9 : 5) {
      const c = courseAt(s);
      const off = h.side * (HOT_OFF + (r() - 0.5) * 14);
      const [x, z] = [c.x + Math.cos(c.yaw) * off, c.z - Math.sin(c.yaw) * off];
      embers.push([x, rallyFloor(x, z) + 0.5, z]);
    }
  group.add(lights(next), lamps(phone), sparks(wells, [], embers), halos(spills, AIR.uAirT));
  group.position.y = MARS_GROUND;
  const cloth = flags();
  group.add(cloth);
  group.userData.way = true;
  return {
    group,
    update(n) {
      next.value = n;
    },
  };
}
