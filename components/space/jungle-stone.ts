/**
 * The old stone of the jungle side (docs/specs/drive-space.md, "The jungle side"): the clock temple,
 * the temple of blades, the shrines lost in the trees, and the rings in the lake. Asked 2026-12-24:
 * "stone temples, very inspired ancient temples … with our own twist … pyramids … and big super
 * clocks with circles inside other circles, with crystals flying above". The twist: one pyramid
 * split down its middle, a clock taller than a cathedral turning in the gap, and the red running
 * out from under it.
 */

import * as THREE from 'three';
import { CRYSTAL_LOOKS, type CrystalLook } from '@/lib/art/crystals';
import { LAKE_RINGS, SHRINES } from '@/lib/art/jungle';
import {
  BLADES,
  BLADES_YAW,
  JUNGLE_LIGHT,
  jungleLand,
  TEMPLE,
  TEMPLE_YAW,
} from '@/lib/art/jungle-land';
import { clockPose, worldTime } from '@/lib/art/super-clock';
import { copperSkin, Forge, halos, type Paint, PULSE, type Spill, type Tone } from './copper';
import { crystal } from './crystals';
import { NOISE } from './hull-skin';
import { inMist, SHADE_LAYER } from './jungle-air';
import { WET_GLSL } from './jungle-plants';
import { redGlass, type Vent } from './jungle-red';
import { greatTemple } from './jungle-temple';
import { inAir } from './mars-air';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Turns a thing built lying flat (y up) to stand and face +z. */
export const STAND = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);

/** The stone, pale to dark. */
const STONE: Record<Tone, string> = {
  sand: '#d0b68b',
  copper: '#ad926a',
  burnt: '#7f684a',
  iron: '#3c3024',
};

/** Laid blocks, worn and stained, green on every ledge; and bands of carving (uv.x from 1000). In the
 * valley's air, or in the desert's. */
export function stoneSkin(where: 'jungle' | 'desert' = 'jungle'): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0,
  });
  const look = {
    key: 'stone',
    attributes: 'attribute vec4 aBake; varying vec4 vBake; varying vec2 vPlate;',
    vertex: 'vBake = aBake; vPlate = uv;',
    pars: `varying vec4 vBake; varying vec2 vPlate; float gHigh; float gGlow; ${NOISE}${WET_GLSL}`,
    colour: `
        vec3 up = normalize(cross(dFdx(vAirP), dFdy(vAirP))); up *= sign(dot(up, cameraPosition - vAirP));
        float dist = length(vAirP - cameraPosition);
        float wide = cFbm(vAirP * 0.03); float fine = cFbm(vAirP * 0.33 + 3.0);
        vec3 c = diffuseColor.rgb; gHigh = 0.0; gGlow = 0.0; float joint = 0.0;
        if (vPlate.x > 1500.0) {
          // The flower of circles, cut deep, old gold laid in the cuts.
          vec2 q = vec2(vPlate.x - 2000.0, vPlate.y); float px = max(fwidth(q.x), fwidth(q.y)); float l = 9.0;
          for (int i = 0; i < 19; i++) { float k = float(i); float a = (i < 7 ? k : k * 0.5) * 1.0471976; float d = i < 1 ? 0.0 : i < 7 ? 0.27 : mod(k, 2.0) < 0.5 ? 0.54 : 0.4677;
            l = min(l, abs(length(q - d * vec2(cos(a), sin(a))) - 0.27)); }
          float r = length(q); l = max(l, r - 0.82); l = min(l, min(abs(r - 0.83), abs(r - 0.94)));
          float teeth = abs(fract(atan(q.y, q.x) * 36.0 / 6.2831853) - 0.5); if (r > 0.86 && r < 0.92) l = min(l, (teeth - 0.12) * 0.1);
          float cut = smoothstep(0.012 + px, 0.012 - px * 0.3, l) * (1.0 - 0.6 * smoothstep(0.03, 0.12, px));
          c *= mix(1.1, 0.45, cut); gHigh -= cut * 1.2; gGlow = cut * (0.5 + 0.7 * fine);
        } else if (vPlate.x > 500.0) {
          // Carving: circles inside circles, and stepped keys between them.
          vec2 q = vec2(vPlate.x - 1000.0, vPlate.y); float cell = floor(q.x); vec2 o = vec2(fract(q.x) - 0.5, q.y - 0.5);
          float r = length(o); float px = fwidth(q.y) * 1.2; float kind = mod(cell, 3.0);
          float cut;
          if (kind < 0.5) { cut = smoothstep(px, 0.0, abs(r - 0.37) - 0.03); cut = max(cut, smoothstep(px, 0.0, abs(r - 0.24) - 0.026)); cut = max(cut, smoothstep(px, 0.0, r - 0.10)); }
          else { vec2 k = abs(o); float sq = max(k.x, k.y); float open = step(0.0, o.x * (kind < 1.5 ? 1.0 : -1.0)) * step(abs(o.y), 0.07);
            cut = smoothstep(px, 0.0, abs(sq - 0.36) - 0.03); cut = max(cut, smoothstep(px, 0.0, abs(sq - 0.21) - 0.03) * (1.0 - open)); cut = max(cut, open * step(sq, 0.36)); }
          cut = max(cut, smoothstep(px, 0.0, abs(abs(o.y) - 0.46) - 0.018));
          cut *= 1.0 - smoothstep(0.12, 0.5, fwidth(q.y)); cut *= 0.65 + 0.35 * smoothstep(0.3, 0.5, fine);
          c *= mix(1.12, 0.30, cut); gHigh -= cut * 1.1; gGlow = cut * 0.45;
        } else {
          vec2 pl = vPlate * vec2(0.5, 1.0); float row = floor(pl.y); pl.x += 0.5 * mod(row, 2.0) + 0.23 * cHash(vec3(row, 1.0, 2.0));
          vec2 pw = fwidth(pl); float w = max(pw.x, pw.y); float near = 1.0 - smoothstep(0.12, 0.6, w);
          vec2 e = min(fract(pl), 1.0 - fract(pl)) * vec2(2.0, 1.0);
          float edge = min(e.x, e.y) + 0.035 * (fine - 0.5);
          joint = (1.0 - smoothstep(0.022, 0.05 + w, edge)) * near; float tone = cHash(vec3(floor(pl), 7.0));
          c *= mix(1.0, 0.76 + 0.46 * tone, near); c *= 1.0 - 0.62 * joint; gHigh -= joint * 0.55; gHigh += 0.25 * tone * near;
        }
        c = mix(c, c * vec3(1.13, 0.80, 0.60), 0.5 * smoothstep(0.5, 0.75, wide));
        // Long dark tears where the rain has run for an age.
        float tear = smoothstep(0.50, 0.78, cNoise(vec3(vAirP.x * 0.30, vAirP.y * 0.013, vAirP.z * 0.30)) * 0.7 + wide * 0.35) * (1.0 - smoothstep(0.4, 0.8, up.y));
        c *= 1.0 - 0.52 * tear; c *= 0.68 + 0.62 * fine;
        float green = grownOn(vAirP, up, max(0.0, vAirP.y - (-320.0) - 8.0)) * 0.9;
        green = max(green, 0.8 * joint * smoothstep(0.42, 0.6, wide));
        c = mix(c, mossOf(vAirP) * 1.1, green * (1.0 - smoothstep(0.35, 1.2, vBake.z) * 0.6));
        gHigh += fine * 0.6 + green * 0.5; diffuseColor.rgb = c;`,
    emissive: `
        normal = bumped(normal, -vViewPosition, gHigh * (1.0 - smoothstep(250.0, 900.0, dist)));
        totalEmissiveRadiance += diffuseColor.rgb * vBake.z * vec3(1.0, 0.40, 0.13);
        totalEmissiveRadiance += vec3(1.0, 0.56, 0.17) * gGlow * (0.30 + 1.5 * pow(0.5 + 0.5 * sin(uAirT * 1.0053 - vAirP.y * 0.022), 3.0));`,
    rim: 0.35,
  };
  if (where === 'jungle') return inMist(mat, look);
  mat.customProgramCacheKey = () => 'laid';
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${look.attributes}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${look.vertex}`);
  };
  return inAir(mat, {
    key: 'stone',
    pars: look.pars,
    colour: look.colour,
    emissive: look.emissive,
  });
}

/** Puts a Forge's finished pieces in the valley's air, and in its shade. */
export function dress(g: THREE.Group): THREE.Group {
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.layers.enable(SHADE_LAYER);
    const m = o.material as THREE.Material;
    if (!m.userData.mist && !(m instanceof THREE.ShaderMaterial))
      inMist(m, { key: 'forged', rim: 0.8, metal: true });
  });
  return g;
}

let stone: THREE.Material | null = null;
let copper: THREE.Material | null = null;
/** Everything built in the valley shares one stone and one copper. */
export function skins(): { stone: THREE.Material; copper: THREE.Material } {
  stone ??= stoneSkin();
  copper ??= inMist(copperSkin(), { key: 'copper', rim: 0.8, metal: true });
  return { stone, copper };
}

/** Two forges that work side by side: one lays stone, one beats copper. */
export class Yard {
  stone: Forge;
  copper: Forge;
  vents: Vent[] = [];
  constructor(coarse = false) {
    this.stone = new Forge(coarse, STONE);
    this.copper = new Forge(coarse);
  }
  at(x: number, y: number, z: number, turn: number | THREE.Quaternion, build: () => void) {
    this.stone.at(x, y, z, turn, () => this.copper.at(x, y, z, turn, build));
  }
  finish(): { group: THREE.Group; spills: Spill[] } {
    const spills = [...this.stone.spills, ...this.copper.spills];
    const sun = V(...JUNGLE_LIGHT);
    const s = skins();
    const group = new THREE.Group();
    group.add(
      dress(this.stone.finish(sun, [], spills, s.stone)),
      dress(this.copper.finish(sun, [], spills, s.copper)),
    );
    return { group, spills };
  }
}

/** Something that moves, and how. */
export interface Mover {
  g: THREE.Group;
  move(g: THREE.Group, t: number): void;
}

/** One moving piece of copper, on its own so it can turn. */
export function moving(build: (f: Forge) => void, move: Mover['move']): Mover {
  const f = new Forge();
  build(f);
  const g = new THREE.Group();
  g.add(dress(f.finish(V(...JUNGLE_LIGHT), [], f.spills, skins().copper)));
  return { g, move };
}

/** A band of carving round a square block. */
export function carved(
  f: Forge,
  [w, h, d]: [number, number, number],
  [x, y, z]: [number, number, number],
  paint: Paint = 'sand',
) {
  const g = new THREE.BoxGeometry(w, h, d);
  const [p, n, uv] = [g.attributes.position, g.attributes.normal, g.attributes.uv];
  const round = (l: number) => l / Math.max(1, Math.round(l / h));
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(n.getY(i)) > 0.5) {
      uv.setXY(i, p.getX(i) / 6, p.getZ(i) / 4);
      continue;
    }
    const side = Math.abs(n.getX(i)) > 0.5;
    const l = side ? d : w;
    uv.setXY(i, 1000 + ((side ? p.getZ(i) : p.getX(i)) + l / 2) / round(l), p.getY(i) / h + 0.5);
  }
  g.translate(x, y + h / 2, z);
  f.add(g, paint);
}

/** A standing or lying ring of laid blocks, carved on both faces. Lies flat; turn it to stand. */
export function stoneRing(
  f: Forge,
  r: number,
  wide: number,
  deep: number,
  n: number,
  paint: Paint = 'copper',
) {
  f.round(n, (i) => {
    const w = (TAU * (r + wide / 2)) / n;
    const g = new THREE.BoxGeometry(wide, deep * (i % 2 ? 1 : 0.94), w * 0.985, 1, 1, 1);
    const [p, nn, uv] = [g.attributes.position, g.attributes.normal, g.attributes.uv];
    for (let k = 0; k < p.count; k++) {
      // A wedge: narrower toward the ring's middle.
      p.setZ(k, p.getZ(k) * (p.getX(k) < 0 ? (r - wide / 2) / (r + wide / 2) : 1));
      if (Math.abs(nn.getY(k)) > 0.5)
        uv.setXY(k, 1000 + (i % 3) + p.getZ(k) / w + 0.5, p.getX(k) / wide + 0.5);
      else uv.setXY(k, p.getZ(k) / 8 + i * 3, p.getY(k) / 6);
    }
    g.translate(r, 0, 0);
    f.add(g, i % 2 ? paint : 'sand');
  });
}

/** A round window in a face that looks along +z: a frame of stone, a pane of old light. */
export function eye(y: Yard, x: number, h: number, z: number, r: number) {
  y.at(x, h, z, STAND, () => {
    stoneRing(y.stone, r * 1.2, r * 0.42, r * 0.5, 14);
    y.copper.pane(r, r * 0.06, 24);
    y.copper.hoop(r * 0.98, r * 0.07, r * 0.12, 'copper');
    y.copper.hoop(r * 0.55, r * 0.045, r * 0.12, 'copper');
    y.copper.round(6, () =>
      y.copper.bar(V(r * 0.55, r * 0.12, 0), V(r, r * 0.12, 0), r * 0.05, 'copper'),
    );
    y.copper.lamp(0, r * 0.9, 0, r * 5, 1.3, r * 2.6);
  });
}

/* ── The clock temple ─────────────────────────────────────── */

/** How high over its floor the clock's middle stands. */
export const CLOCK_UP = 128;

function clockTemple(y: Yard) {
  const s = y.stone;
  // One broad step under all of it.
  s.box([392, 8, 262], [0, -4, 0], 'burnt', { taper: 0.98, plate: 9 });
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const [w, d, h] = [150 - 19 * k, 218 - 27 * k, 28];
      const x = side * (36 + 2 * k + w / 2);
      const y0 = 4 + k * h;
      s.box([w, h - 5, d], [x, y0, 0], k % 2 ? 'copper' : 'sand', { taper: 0.955, plate: 8 });
      carved(s, [w * 0.985, 5.6, d * 0.985], [x, y0 + h - 6.2, 0], k % 2 ? 'sand' : 'copper');
      s.box([w * 1.0, 1.8, d * 1.0], [x, y0 + h - 1.2, 0], 'burnt', { plate: 9 });
      // Fins up each front, as if the tiers were held by fingers.
      if (k < 5)
        for (const u of k < 2 ? [-0.36, 0.36] : [0.3])
          for (const f of [-1, 1])
            s.box([7, h + 5, 9], [x + side * u * w, y0, (f * d) / 2 - f * 1.5], 'burnt', {
              taper: 0.72,
              plate: 5,
            });
      if (k === 1 || k === 3) eye(y, x, y0 + h * 0.46, d / 2 - 0.5, 8.6 - k * 0.7);
    }
    // A gold dome on each half, on a ring of columns.
    const top = 4 + 6 * 28;
    const x = side * (48 + 27);
    y.at(x, top, 0, 0, () => {
      s.shaft([23, 22, 4], [0, 0, 0], 'burnt');
      s.round(10, () => s.shaft([2.2, 1.7, 15], [17.5, 4, 0], 'sand', { seg: 8, plate: 3 }));
      y.copper.shaft([12, 12, 15], [0, 4, 0], 'window', { seg: 20 });
      y.copper.lamp(0, 12, 0, 60, 1.6, 46);
      s.shaft([22, 21, 3.4], [0, 19, 0], 'copper');
      y.copper.gilded(() => {
        y.copper.turned(Forge.curve(19, 0.9, 0, Math.PI / 2), [0, 22, 0], 'copper', { seg: 40 });
        for (let i = 0; i < 12; i++) y.copper.rib(19.2, 0.5, 0.9, 22, (i / 12) * TAU, 'sand');
        y.copper.shaft([2.2, 0.3, 17], [0, 38, 0], 'copper', { seg: 8 });
      });
    });
  }
  // The great ring in the gap that holds the clock, and what holds the ring.
  y.at(0, CLOCK_UP, 8, STAND, () => stoneRing(s, 103, 17, 24, 44));
  for (const side of [-1, 1])
    s.box([30, 66, 40], [side * 40, 4, 8], 'burnt', { taper: 0.8, plate: 8 });
  s.box([72, 30, 120], [0, 4, -34], 'burnt', { plate: 8 });
  carved(s, [72.6, 7, 120.6], [0, 27, -34]);
  // The claw that holds the crystal, on a stone of its own.
  s.box([26, 9, 28], [0, CLOCK_UP + 108, 8], 'burnt', { taper: 0.8, plate: 5 });
  y.at(0, CLOCK_UP + 117, 8, 0, () =>
    y.copper.gilded(() => {
      y.copper.turned(Forge.curve(7, 0.5, 0, Math.PI / 2), [0, -1, 0], 'copper', { seg: 24 });
      y.copper.round(6, () => {
        y.copper.bar(V(6, 0, 0), V(8.4, 7, 0), 0.8, 'copper');
        y.copper.bar(V(8.4, 7, 0), V(5.4, 14, 0), 0.6, 'copper');
      });
    }),
  );
  // The stairs, either side of the gold.
  for (let i = 0; i < 26; i++)
    for (const side of [-1, 1])
      s.box([23, 52 - i * 2, 3.8], [side * 26.5, 0, 29 + i * 3.7], i % 2 ? 'copper' : 'sand', {
        plate: 6,
      });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      s.box([6, 56 - i * 12, 25], [side * 41, 0, 41 + i * 25], 'burnt', { plate: 6 });
  }
}

/* ── The clock ────────────────────────────────────────────── */

interface Wheel {
  g: THREE.Group;
  /** Turns round its own middle, and tumbles about an axis in its plane (radians a second). */
  spin: number;
  roll: number;
  axis: THREE.Vector3;
}

/** Circles inside circles: six wheels, a ring of the red, two hands, and a heart. */
export function superClock(): { group: THREE.Group; spills: Spill[]; update(t: number): void } {
  const group = new THREE.Group();
  const wheels: Wheel[] = [];
  const { copper: skin } = skins();
  const make = (build: (f: Forge) => void, spin: number, roll = 0, axis = V(1, 0, 0)) => {
    const f = new Forge();
    build(f);
    const lying = dress(f.finish(V(...JUNGLE_LIGHT), [], f.spills, skin));
    lying.quaternion.copy(STAND);
    const g = new THREE.Group();
    g.add(lying);
    group.add(g);
    wheels.push({ g, spin, roll, axis: axis.normalize() });
  };
  const band = (f: Forge, r: number, w: number, d: number, paint: Paint = 'copper') =>
    f.turned(
      [
        [r - w / 2, -d / 2],
        [r + w / 2, -d / 2],
        [r + w / 2, -d / 2],
        [r + w / 2, d / 2],
        [r + w / 2, d / 2],
        [r - w / 2, d / 2],
        [r - w / 2, d / 2],
        [r - w / 2, -d / 2],
      ],
      [0, 0, 0],
      paint,
      { seg: 96, plate: 5 },
    );
  // The hours: a broad dial of ticks, every sixth a gold blade.
  make((f) => {
    band(f, 88, 7, 5);
    f.round(72, (i) => {
      const long = i % 6 === 0;
      if (long) f.gilded(() => f.box([13, 3, 2.6], [82, 1.6, 0], 'copper'));
      else f.box([5, 2, 1], [84.5, 2, 0], 'iron');
    });
    f.round(12, () => {
      f.at(88, 2.6, 0, 0, () => {
        f.pane(2.1, 0.4);
        f.lamp(0, 2, 0, 24, 1, 9);
      });
    });
  }, 0.018);
  // A toothed wheel the other way.
  make((f) => {
    band(f, 71, 5, 7, 'burnt');
    f.round(60, () => f.box([4, 5, 3.4], [75, -2.5, 0], 'burnt'));
    f.round(6, () => f.bar(V(52, 0, 0), V(70, 0, 0), 2.4, 'burnt'));
    band(f, 52, 3, 5, 'copper');
  }, -0.05);
  // The three innermost rings of the super clock, each carrying a small world. They keep the world's
  // own time, like the ring planet over the temple, so on every full hour they lie in one circle.
  const held = [
    [26, 2.6, 'sand'],
    [36, 3, 'copper'],
    [46, 3.6, 'sand'],
  ] as const;
  const kept = held.map(([r, w, paint]) => {
    make((f) => {
      f.gilded(() => band(f, r, w, 3));
      f.at(r, 0, 0, 0, () => {
        f.turned([...Forge.curve(r * 0.095, 1, -Math.PI / 2, Math.PI / 2)], [0, 0, 0], paint, {
          seg: 20,
        });
      });
      f.round(24, () => f.box([w * 0.7, 0.8, 0.7], [r, 1.5, 0], 'iron'));
    }, 0);
    return wheels.pop() as Wheel;
  });
  // The hands: long and thin, counterweighted with rings.
  for (const [l, spin] of [
    [82, -0.105],
    [58, -0.0175],
  ])
    make((f) => {
      f.gilded(() => {
        f.bar(V(10, 7, 0), V(l, 7, 0), 1.5, 'copper');
        f.at(l * 0.72, 7, 0, 0, () => f.hoop(4.6, 0.8, 0, 'copper'));
        f.bar(V(-10, 7, 0), V(-l * 0.3, 7, 0), 1.9, 'copper');
        f.at(-l * 0.36, 7, 0, 0, () => f.hoop(5.6, 1.1, 0, 'copper'));
      });
    }, spin);
  // The red goes round once before it is sent on.
  const ring = new THREE.TorusGeometry(61.5, 3.7, 14, 120);
  const uv = ring.attributes.uv;
  const run = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) run.set([uv.getX(i) * 420, uv.getY(i)], i * 2);
  ring.setAttribute('aRun', new THREE.BufferAttribute(run, 2));
  const glass = new THREE.Mesh(ring, redGlass());
  glass.position.z = 2;
  group.add(glass);
  // The heart: the red held in a cage, beating.
  const heart = new THREE.Mesh(
    new THREE.SphereGeometry(9.5, 40, 28),
    inMist(new THREE.MeshLambertMaterial({ color: '#3a0805' }), {
      key: 'heart',
      pars: NOISE,
      emissive: `float u = fract(uAirT * 0.15); float beat = exp(-u * 4.5) + smoothstep(0.95, 1.0, u);
        float silk = cFbm(normalize(vAirP - vec3(0.0)) * 0.0 + vAirP * 0.32 + vec3(0.0, uAirT * 0.5, 0.0));
        totalEmissiveRadiance += mix(vec3(0.35, 0.02, 0.008), vec3(1.5, 0.42, 0.10), smoothstep(0.38, 0.72, silk)) * (0.75 + 0.7 * beat);`,
      rim: 1,
    }),
  );
  heart.userData.heart = true;
  group.add(heart);
  const spills: Spill[] = [{ at: V(0, 0, 6), reach: 90, power: 2.2, halo: 74, blink: 0 }];
  group.userData.wheels = wheels.length + kept.length;
  return {
    group,
    spills,
    update(t) {
      for (const w of wheels) {
        w.g.quaternion.setFromAxisAngle(w.axis, w.roll * t);
        w.g.rotateZ(w.spin * t);
      }
      const pose = clockPose(worldTime());
      kept.forEach((w, i) => {
        w.g.quaternion.fromArray(pose[i]);
      });
    },
  };
}

/* ── Floating crystal ─────────────────────────────────────── */

const look = (o: Partial<CrystalLook>): CrystalLook => ({ ...CRYSTAL_LOOKS[0], ...o });
/** Old rose and honey: clear stone with the red deep in it. */
export const ROSE = look({
  name: 'rose',
  root: '#8c2014',
  tip: '#f3cf9a',
  rock: '#5a4630',
  glow: '#ff6a34',
  clear: true,
  rough: 0.12,
  lines: 0.25,
  crust: 0,
  patina: 0,
  film: 0,
  milk: 0.28,
  power: 0.42,
});

/** A great crystal hanging in the air, with small ones going round it. */
export function hangingCrystal(
  size: number,
  small: number,
): { group: THREE.Group; update(t: number): void } {
  const group = new THREE.Group();
  const big = crystal('point', ROSE).mesh;
  big.scale.setScalar(size);
  group.add(big);
  const minis = Array.from({ length: small }, (_, i) => {
    const m = i ? minis0.clone() : minis0;
    m.scale.setScalar(size * (0.13 + 0.05 * Math.sin(i * 5)));
    group.add(m);
    return m;
  });
  return {
    group,
    update(t) {
      big.rotation.y = t * 0.1;
      big.position.y = Math.sin(t * 0.4) * size * 0.05;
      minis.forEach((m, i) => {
        const a = (i / small) * TAU + t * 0.13;
        const r = size * (0.95 + 0.2 * Math.sin(i * 3));
        m.position.set(
          Math.cos(a) * r,
          Math.sin(t * 0.5 + i * 2) * size * 0.12 - size * 0.1,
          Math.sin(a) * r,
        );
        m.rotation.set(0.2 * Math.sin(i), t * 0.3 + i, 0.25 * Math.cos(i * 2));
      });
    },
  };
}
const minis0 = crystal('point', ROSE).mesh;

/* ── The temple of blades ─────────────────────────────────── */

function bladesTemple(y: Yard) {
  const s = y.stone;
  [
    [206, 12],
    [172, 14],
    [134, 18],
  ].reduce((h, [w, up], i) => {
    s.box([w, up, w], [0, h, 0], i % 2 ? 'copper' : 'sand', { taper: 0.94, plate: 8 });
    carved(s, [w * 0.95, 4, w * 0.95], [0, h + up - 4, 0]);
    return h + up;
  }, -2);
  const top = 42;
  // Four blades leaning in, and one that stands.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const lean = new THREE.Quaternion()
      .setFromAxisAngle(V(0, 1, 0), -a)
      .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.085));
    y.at(Math.cos(a) * 62, top - 8, Math.sin(a) * 62, lean, () => {
      s.box([32, 156, 17], [0, 0, 0], 'sand', { taper: 0.3, plate: 8 });
      s.box([10, 172, 21], [6, 0, 0], 'burnt', { taper: 0.32, plate: 6 });
      carved(s, [31, 6, 19], [-0.5, 22, 0]);
      y.copper.gilded(() => y.copper.box([4.4, 13, 7], [1.7, 171, 0], 'copper', { taper: 0.04 }));
      for (let k = 0; k < 7; k++)
        y.copper.box([0.8, 9, 2.2], [-13.8 + k * 0.92, 34 + k * 15, 0], 'window');
      y.copper.lamp(-18, 60, 0, 45, 0.9, 14);
    });
  }
  s.box([52, 26, 52], [0, top, 0], 'copper', { taper: 0.86, plate: 8 });
  carved(s, [45, 6, 45], [0, top + 20, 0]);
  s.box([34, 158, 34], [0, top + 26, 0], 'sand', { taper: 0.42, plate: 8 });
  for (let k = 0; k < 4; k++)
    s.at(0, 0, 0, (k / 4) * TAU, () =>
      s.box([9, 172, 9], [16, top + 14, 0], 'burnt', { taper: 0.4, plate: 6 }),
    );
  y.copper.round(4, () => {
    for (let k = 0; k < 8; k++)
      y.copper.box([0.8, 9, 2.6], [16.6 - k * 1.15, top + 40 + k * 15, 0], 'window');
    y.copper.lamp(24, top + 70, 0, 46, 1, 16);
  });
  y.copper.gilded(() => y.copper.box([13, 30, 13], [0, top + 184, 0], 'copper', { taper: 0.05 }));
  // Its door, with stairs up to it.
  eye(y, 0, 25, 85, 9);
  for (let i = 0; i < 9; i++)
    s.box([34, 24 - i * 2.6, 5], [0, -1, 88 + i * 5], i % 2 ? 'sand' : 'copper');
}

/* ── Shrines and lake rings ───────────────────────────────── */

function shrine(y: Yard, p: (typeof SHRINES)[number]) {
  const s = y.stone;
  const h0 = jungleLand(p.x, p.z) - 3;
  const k = p.s;
  y.at(p.x, h0, p.z, Math.atan2(-p.x, -p.z), () => {
    if (p.kind === 'steps') {
      for (let i = 0; i < 6; i++) {
        const w = (64 - i * 9) * k;
        s.box([w, 9 * k, w], [0, i * 10.4 * k, 0], i % 2 ? 'copper' : 'sand', {
          taper: 0.95,
          plate: 6,
        });
        carved(s, [w * 0.97, 2 * k, w * 0.97], [0, (i * 10.4 + 8.6) * k, 0], 'burnt');
      }
      for (let i = 0; i < 14; i++)
        s.box([13 * k, (62 - i * 4.4) * k, 3.4 * k], [0, 0, (10 + i * 3.1) * k], 'burnt');
      y.at(0, 82 * k, 0, STAND, () => stoneRing(s, 14 * k, 5 * k, 6 * k, 18));
      y.copper.lamp(0, 70 * k, 12 * k, 50, 1.4, 22);
    } else {
      s.box([62 * k, 9 * k, 40 * k], [0, 0, 0], 'burnt', { taper: 0.95 });
      s.box([46 * k, 8 * k, 28 * k], [0, 9 * k, 0], 'sand', { taper: 0.95 });
      y.at(0, 41 * k, 0, STAND, () => {
        stoneRing(s, 25 * k, 9 * k, 11 * k, 26);
        y.copper.hoop(20 * k, 0.8 * k, 0, 'copper');
        y.copper.hoop(19 * k, 0.25 * k, 0, 'neon');
      });
      y.copper.lamp(0, 24 * k, 9 * k, 60, 1.5, 24);
    }
  });
}

/** Low stone rings in the lake, one inside the other, each open somewhere. */
function lakeRings(y: Yard) {
  for (const { r, w, open } of LAKE_RINGS) {
    const [from, arc] = [open + 0.24, TAU - 0.48];
    const q = w / 2;
    y.stone.turned(
      [
        [r + q + 1.4, -9],
        [r + q, 3],
        [r + q, 3],
        [r + q, 5.4],
        [r + q, 5.4],
        [r - q, 5.4],
        [r - q, 5.4],
        [r - q, 3],
        [r - q, 3],
        [r - q - 1.4, -9],
      ],
      [0, 0, 0],
      'copper',
      { seg: 120, plate: 6, from, arc },
    );
    const n = Math.round(r / 7);
    for (let i = 0; i <= n; i++) {
      // The lathe turns the other way round from `at`.
      const a = from + (arc * i) / n;
      y.at(Math.sin(a) * r, 5.4, Math.cos(a) * r, a, () => {
        const end = i === 0 || i === n;
        y.stone.box(
          [end ? w * 1.2 : 2.8, end ? 13 : 6.5, end ? w * 1.2 : 2.8],
          [0, end ? -4 : 0, 0],
          end ? 'burnt' : 'sand',
          { taper: 0.8, plate: 4 },
        );
        y.copper.lamp(0, end ? 11 : 7.4, 0, 22, 1.1, end ? 12 : 7);
        if (end)
          y.copper.gilded(() =>
            y.copper.turned(Forge.curve(w * 0.42, 1, 0, Math.PI / 2), [0, 9, 0], 'copper', {
              seg: 20,
            }),
          );
      });
    }
  }
}

export interface Stonework {
  group: THREE.Group;
  spills: Spill[];
  update(t: number): void;
}

/** All the old stone, and what turns and floats in it. */
export function jungleStone(): Stonework {
  const group = new THREE.Group();
  const y = new Yard();
  y.at(TEMPLE.x, TEMPLE.y, TEMPLE.z, TEMPLE_YAW, () => clockTemple(y));
  for (const e of [-1, 1])
    y.at(e * BLADES.x, BLADES.y, BLADES.z, e * BLADES_YAW, () => bladesTemple(y));
  for (const p of SHRINES) shrine(y, p);
  lakeRings(y);
  const great = greatTemple(y);
  const frame = new THREE.Matrix4().compose(
    V(TEMPLE.x, TEMPLE.y, TEMPLE.z),
    new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), TEMPLE_YAW),
    V(1, 1, 1),
  );
  const clock = superClock();
  for (const s of clock.spills)
    y.copper.spills.push({
      ...s,
      at: s.at
        .clone()
        .add(V(0, CLOCK_UP, 8))
        .applyMatrix4(frame),
    });
  const { group: built, spills } = y.finish();
  group.add(built);
  const temple = new THREE.Group();
  temple.applyMatrix4(frame);
  clock.group.position.set(0, CLOCK_UP, 8);
  temple.add(clock.group);
  group.add(temple, great.group);
  // A small one, held in a gold claw on the crown of the ring.
  const crown = hangingCrystal(13, 0);
  crown.group.position.copy(V(0, CLOCK_UP + 130, 8).applyMatrix4(frame));
  const pair = [-1, 1].map((e) => {
    const c = hangingCrystal(17, 4);
    c.group.position.set(e * BLADES.x, BLADES.y + 296, BLADES.z);
    return c;
  });
  group.add(crown.group, ...pair.map((c) => c.group));
  const eyes = SHRINES.filter((p) => p.kind === 'eye').map((p) => {
    const c = hangingCrystal(8 * p.s, 0);
    c.group.position.set(p.x, jungleLand(p.x, p.z) - 3 + 41 * p.s, p.z);
    group.add(c.group);
    return c;
  });
  return {
    group,
    spills,
    update(t) {
      clock.update(t);
      for (const c of [great, crown, ...pair, ...eyes]) c.update(t);
    },
  };
}
export const lampHalos = (spills: Spill[]) => halos(spills, PULSE);
