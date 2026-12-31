/**
 * The neon street of the main city, built from lib/art/neon-street.ts (docs/specs/drive-neon-street.md).
 * Asked 2026-12-29: "The streets of main city in neon vibes", "Mix vintage w 60s w neon". Old brick
 * and copper fronts with iron stairs, and between them the sixties: glass, cream and teal, roofs like
 * wings. Signs are bent glass, the ground is wet and mirrors them.
 */

import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CHAINS } from '@/lib/art/neon-people';
import { boundsOf, GAS, type Gas, litAt, type Stroke } from '@/lib/art/neon-signs';
import {
  COURT,
  ENDS,
  FRONTS,
  type Front,
  HALF_WAY,
  HUNG,
  type Hung,
  signOf,
  TOWER_FOOT,
} from '@/lib/art/neon-street';
import { withBake } from './copper';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { chance } from './mars-land';
import { inNeon, NEON, NEON_GLSL, placeNeon, stepNeon } from './neon-light';
import { restaurantFront } from './restaurant-front';
import { later } from './slices';
import { dinerRoom, type FoodKit, foodFront, Panes, streetFood } from './street-food';
import { HALF, sheetSkin, smokes, TAU, TownForge, V } from './town-kit';

type R = () => number;
const TONES = { sand: '#cdb893', copper: '#8a5636', burnt: '#4a2c20', iron: '#15110f' };
const LIGHTS: ConstructorParameters<typeof TownForge>[1] = {
  neon: ['#ff5a1c', 1.6],
  window: ['#ffa04a', 0.95],
  deep: ['#c8501e', 0.55],
};
/** How high the ground floor is, and each floor over it (m): the people here stand 3 m tall. */
const SHOP = 5.8;
const FLOOR = 4.4;

/** What the street is made of: worn metal, old brick, and the smooth enamel of the sixties. */
interface Kit extends FoodKit {
  brick: TownForge;
  /** The enamel of the rooms where they cook, under whiter lamps. */
  food: TownForge;
  tubes: Glass;
  r: R;
}

/* ── The walls ────────────────────────────────────────────── */

/** Dark brick, laid course on course, wet and sooty. Its plates are metres. */
function brickSkin(): THREE.MeshStandardMaterial {
  const m = withBake(
    new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.8 }),
    'street-brick',
    `
    vec2 q = vec2(vPlate.x / 0.62, vPlate.y * 0.7 / 0.21);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 w = fwidth(q); float px = 1.0 - smoothstep(0.12, 0.5, max(w.x, w.y));
    vec2 e = min(fract(q), 1.0 - fract(q)); float joint = 1.0 - smoothstep(0.04, 0.10, min(e.x * 2.6, e.y));
    float tone = cHash(vec3(floor(q), 7.0));
    float wide = cFbm(vOwn * 0.16 + 5.0); float fine = cFbm(vOwn * 3.0);
    float run = cNoise(vec3(vOwn.x * 1.6, vOwn.y * 0.1, vOwn.z * 1.6));
    vec3 base = diffuseColor.rgb * mix(1.0, 0.62 + 0.75 * tone, px) * (0.6 + 0.8 * wide);
    base = mix(base, base * vec3(0.45, 0.42, 0.45), smoothstep(0.5, 0.8, run));
    base = mix(base, vec3(0.10, 0.075, 0.06), joint * 0.7 * px);
    diffuseColor.rgb = base * (0.85 + 0.3 * fine);
    cRough = 0.8 + 0.18 * wide; cMetal = 0.0; cHigh = (0.03 * (1.0 - joint) + fine * 0.01) * px * px;`,
    '1.0, 0.55, 0.24',
  );
  return inAir(m, { key: 'street-brick', ownSand: true, flat: true });
}

/** Enamel over steel and old terrazzo: smooth, a little chipped, always wet. */
function enamelSkin(
  key = 'street-enamel',
  glow = '1.0, 0.55, 0.24',
  rich = 1,
): THREE.MeshStandardMaterial {
  const m = withBake(
    new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.3 }),
    key,
    `
    float wide = cFbm(vOwn * 0.3 + 2.0); float fine = cFbm(vOwn * 2.4);
    float run = cNoise(vec3(vOwn.x * 2.2, vOwn.y * 0.16, vOwn.z * 2.2));
    vec2 pe = min(fract(vPlate), 1.0 - fract(vPlate)); vec2 w = fwidth(vPlate); float wp = max(w.x, w.y);
    float seam = (1.0 - smoothstep(0.004, 0.004 + max(wp, 0.004) * 1.4, min(pe.x, pe.y))) * (1.0 - smoothstep(0.08, 0.4, wp));
    vec3 own = diffuseColor.rgb; own = max(vec3(0.0), mix(vec3(dot(own, vec3(0.3, 0.5, 0.2))), own, ${rich.toFixed(2)}));
    vec3 base = own * (0.8 + 0.3 * wide);
    base *= 1.0 - 0.4 * smoothstep(0.48, 0.85, run);
    float chip = smoothstep(0.70, 0.74, fine * 0.7 + wide * 0.3);
    diffuseColor.rgb = mix(base, vec3(0.13, 0.055, 0.03), chip) * (1.0 - 0.6 * seam);
    cRough = mix(0.2 + 0.2 * run, 0.8, chip); cMetal = 0.1; cHigh = -chip * 0.01;
    cGlow = diffuseColor.rgb * ${(0.3 * (rich - 1)).toFixed(2)};`,
    glow,
  );
  return inAir(m, { key, ownSand: true, flat: true });
}

/* ── The glass ────────────────────────────────────────────── */

/** Collects tubes, lit in turns: one drawing for all of them. */
class Glass {
  private geos: THREE.BufferGeometry[] = [];
  private lots: { from: number; n: number; lit: (t: number) => boolean }[] = [];
  private n = 0;
  constructor(private r = 0.075) {}

  tube(
    pts: THREE.Vector3[],
    gas: Gas,
    s: Pick<Stroke, 'closed' | 'sharp'>,
    lit?: (t: number) => boolean,
  ) {
    const line = s.sharp ? rounded(pts, !!s.closed) : pts;
    const curve = new THREE.CatmullRomCurve3(line, !!s.closed, 'centripetal');
    const steps = Math.min(220, Math.max(8, Math.round(curve.getLength() * (s.sharp ? 5 : 3.2))));
    const g = new THREE.TubeGeometry(curve, steps, this.r, 7, !!s.closed);
    const count = g.attributes.position.count;
    const c = new THREE.Color(GAS[gas]);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(count).fill(1), 1));
    if (lit) this.lots.push({ from: this.n, n: count, lit });
    this.n += count;
    this.geos.push(g);
  }

  finish(): { mesh: THREE.Mesh; tick(t: number): void } {
    const g = mergeGeometries(this.geos) as THREE.BufferGeometry;
    for (const x of this.geos) x.dispose();
    const a = g.attributes.aLit as THREE.BufferAttribute;
    a.setUsage(THREE.DynamicDrawUsage);
    const mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        vertexShader: `attribute float aLit; attribute vec3 color; varying float vL; varying vec3 vC; varying vec3 vN; varying vec3 vV;
          void main(){ vL = aLit; vC = color; vec4 q = modelViewMatrix * vec4(position, 1.0); vV = -q.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * q; }`,
        // White hot down its middle, its own colour at its edge; grey glass while it rests.
        fragmentShader: `varying float vL; varying vec3 vC; varying vec3 vN; varying vec3 vV;
          void main(){
            float k = abs(dot(normalize(vN), normalize(vV)));
            vec3 on = mix(vC * 1.15, mix(vC, vec3(1.0), 0.55) * 1.08, smoothstep(0.6, 1.0, k)); vec3 off = vC * 0.10 + 0.03 * (1.0 - k);
            gl_FragColor = vec4(mix(off, on, vL), 1.0);
            #include <colorspace_fragment>
          }`,
        toneMapped: false,
      }),
    );
    const was = this.lots.map(() => true);
    return {
      mesh,
      tick: (t) => {
        this.lots.forEach((l, i) => {
          const on = l.lit(t);
          if (on === was[i]) return;
          was[i] = on;
          (a.array as Float32Array).fill(on ? 1 : 0, l.from, l.from + l.n);
          a.needsUpdate = true;
        });
      },
    };
  }
}

/** Corners as a glass bender makes them: tight, never broken. */
function rounded(pts: THREE.Vector3[], closed: boolean): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const n = pts.length;
  pts.forEach((p, i) => {
    const [a, b] = [pts[(i + n - 1) % n], pts[(i + 1) % n]];
    if (!closed && (i === 0 || i === n - 1)) return out.push(p);
    const cut = (q: THREE.Vector3) =>
      p.clone().lerp(q, Math.min(0.3, 0.14 / Math.max(0.01, p.distanceTo(q))));
    out.push(cut(a), p.clone().lerp(a.clone().add(b).multiplyScalar(0.5), 0.02), cut(b));
  });
  return out;
}

/** The glow round a sign's tubes, painted once for each beat it has. */
function halo(h: Hung): { mesh: THREE.Mesh; tick(t: number): void } {
  const sign = signOf(h);
  const [x0, y0, x1, y1] = boundsOf(sign);
  const pad = 3.2;
  const [w, hh] = [x1 - x0 + pad * 2, y1 - y0 + pad * 2];
  const paint = (t: number) => {
    const c = document.createElement('canvas');
    const k = 360 / Math.max(w, hh);
    [c.width, c.height] = [Math.ceil(w * k), Math.ceil(hh * k)];
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'lighter';
    g.lineCap = g.lineJoin = 'round';
    for (const s of sign.strokes) {
      if (!litAt(sign, s, t)) continue;
      const v = s.pts.map(([x, y]) => V(x, y, 0));
      const line = s.sharp
        ? [...v, ...(s.closed ? [v[0]] : [])]
        : new THREE.CatmullRomCurve3(v, !!s.closed, 'centripetal').getPoints(s.pts.length * 6);
      const path = new Path2D();
      line.forEach((p, i) => {
        const [px, py] = [(p.x - x0 + pad) * k, (y1 + pad - p.y) * k];
        if (i) path.lineTo(px, py);
        else path.moveTo(px, py);
      });
      g.strokeStyle = GAS[s.gas];
      for (const [wide, a] of [
        [3.6, 0.018],
        [2.6, 0.03],
        [1.7, 0.05],
        [1.0, 0.08],
        [0.6, 0.14],
        [0.32, 0.2],
      ]) {
        g.globalAlpha = a;
        g.lineWidth = wide * k;
        g.filter = `blur(${(wide * k * 0.22).toFixed(1)}px)`;
        g.stroke(path);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const beats = sign.beats ?? 1;
  const every = sign.every ?? 1;
  const looks = Array.from({ length: beats }, (_, i) => paint((i + 0.5) * every));
  const mat = new THREE.MeshBasicMaterial({
    map: looks[0],
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * h.size, hh * h.size), mat);
  mesh.renderOrder = 6;
  return {
    mesh,
    tick: (t) => {
      mat.map = looks[Math.floor(t / every) % beats];
    },
  };
}

/* ── The fronts ───────────────────────────────────────────── */

/** What lights the rooms upstairs: lamps, a red shade, a television. */
const ROOMS = ['#ff9a48', '#ffb878', '#ff7a34', '#e8562a', '#ffa860', '#8fc4b0'];
/** A lit room: bright (2) or nearly asleep (1). */
function room(k: Kit, shape: () => THREE.BufferGeometry, on: number) {
  const g = shape();
  const c = new THREE.Color(ROOMS[Math.floor(k.r() * ROOMS.length)]);
  const much = (on > 1 ? 0.75 : 0.22) * (0.7 + 0.5 * k.r());
  const n = g.attributes.position.count;
  k.metal.add(
    g,
    'window',
    Float32Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3] * much),
  );
}
/** A lit window with its frame and its sill, in a wall facing +x at `x`. */
function pane(
  k: Kit,
  f: TownForge,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  on: number,
) {
  f.box([0.16, h + 0.36, w + 0.36], [x - 0.02, y - 0.18, z], 'iron');
  if (on > 0) room(k, () => new THREE.BoxGeometry(0.1, h, w).translate(x + 0.08, y + h / 2, z), on);
  else
    k.metal.dyed('#191a1f', () => k.metal.box([0.1, h, w], [x + 0.08, y, z], 'sand', { plate: 9 }));
  k.metal.box([0.1, h, 0.1], [x + 0.14, y, z], 'iron');
  k.metal.box([0.1, 0.1, w], [x + 0.14, y + h * 0.56, z], 'iron');
  f.box([0.5, 0.18, w + 0.7], [x + 0.14, y - 0.34, z], 'sand');
}
const LIT = (r: R) => (r() < 0.24 ? 2 : r() < 0.3 ? 1 : 0);

/** A shop window you see into: a warm back wall, and what stands on its shelves against it. */
function shopWindow(k: Kit, z: number, w: number, h: number, y = 0.9) {
  const { metal: m, r } = k;
  m.box([0.1, h, w], [-1.5, y, z], 'window');
  m.dyed('#1a120e', () => {
    m.box([1.7, 0.2, w + 0.2], [-0.75, y - 0.2, z], 'iron');
    m.box([1.7, 0.2, w + 0.2], [-0.75, y + h, z], 'iron');
    for (const s of [-1, 1]) m.box([1.7, h, 0.16], [-0.75, y, z + (s * w) / 2], 'iron');
    const n = Math.max(2, Math.floor(w / 0.8));
    for (const [up, tall] of [
      [0, 1.3],
      [h * 0.52, 0.9],
    ]) {
      if (up) m.box([0.7, 0.08, w], [-1.1, y + up - 0.08, z], 'iron');
      for (let i = 0; i < n; i++) {
        if (r() < 0.25) continue;
        const at = z + ((i + 0.5) / n - 0.5) * w;
        const s = 0.22 + 0.2 * r();
        const t = tall * (0.5 + 0.6 * r());
        if (r() < 0.5)
          m.shaft([s, s * (0.3 + 0.7 * r()), t], [-1.1, y + up, at], 'iron', { seg: 10 });
        else m.box([s * 1.4, t, s * 2], [-1.1, y + up, at], 'iron');
      }
    }
  });
  // The panes' bars.
  const bars = Math.max(1, Math.round(w / 2.4));
  for (let i = 0; i <= bars; i++)
    m.box([0.12, h, 0.12], [0.02, y, z + (i / bars - 0.5) * w], 'copper');
  m.box([0.12, 0.12, w], [0.02, y + h * 0.74, z], 'copper');
  m.lamp(0.6, y + h * 0.5, z, 9, 1.1, 0);
}

/** Paint that has stood in the rain for sixty years. */
const deeper = (c: string) => `#${new THREE.Color(c).multiplyScalar(0.4).getHexString()}`;

function door(k: Kit, z: number, colour: string) {
  const m = k.metal;
  m.box([0.3, 4.6, 2.5], [0, 0, z], 'iron');
  k.enamel.dyed(deeper(colour), () =>
    k.enamel.box([0.14, 4.1, 2], [0.14, 0.12, z], 'sand', { plate: 5 }),
  );
  // A round window in it, as in every door of the sixties.
  m.at(0.24, 2.9, z, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF), () => {
    m.shaft([0.5, 0.5, 0.04], [0, 0, 0], 'window', { seg: 20 });
    m.hoop(0.52, 0.06, 0.03, 'copper', 0, TAU, 24);
  });
  m.bar(V(0.35, 1.3, z + 0.7), V(0.35, 2.2, z + 0.7), 0.06, 'sand', 6);
}

/** The ground floor: windows, a door between them, and a canopy with a line of light under its lip. */
function shops(k: Kit, f: Front, w: number, r: R) {
  const { metal: m } = k;
  const n = Math.max(1, Math.round(w / 13));
  const each = w / n;
  for (let i = 0; i < n; i++) {
    const z = (i + 0.5) * each - w / 2;
    const side = r() < 0.5 ? 1 : -1;
    const dz = side * (each / 2 - 2.1);
    door(k, z + dz, f.trim === '#3a2a22' ? '#7a2a22' : f.trim);
    shopWindow(k, z - side * 1.6, each - 5.6, 3.3);
    k.enamel.dyed(f.kind === 'brick' ? '#2c3a36' : '#3a241a', () =>
      k.enamel.box([1.6, 0.72, each - 0.3], [-0.72, 0, z], 'sand', { plate: 1.3 }),
    );
  }
  m.box([0.5, 0.5, w], [0.1, SHOP - 0.6, 0], 'burnt');
  if (!f.line) {
    // Cloth over the windows of the old houses.
    for (let i = 0; i < n; i++) {
      const z = (i + 0.5) * each - w / 2;
      const [a, b] = [z - each / 2 + 0.6, z + each / 2 - 0.6];
      m.sail(
        [V(0.2, 5.3, a), V(0.2, 5.3, b), V(2.5, 4.25, b), V(2.5, 4.25, a)],
        0.12,
        i % 2 ? 'burgundy' : 'wine',
      );
      for (const s of [a, b]) m.bar(V(0.1, 4.2, s), V(2.5, 4.25, s), 0.05, 'iron');
    }
    return;
  }
  canopy(k, f, w);
}

/** A canopy whose ends are round: enamel above, a line of neon round its lip, and one under it. */
function canopy(k: Kit, f: Front, w: number, y = SHOP, out = 2.4) {
  const lip = (d: number, e: number): THREE.Vector3[] => {
    const q = 1.6;
    const p: THREE.Vector3[] = [V(0.1, 0, -w / 2 + e)];
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * HALF;
      p.push(V(d - q + Math.sin(a) * q, 0, -w / 2 + e + q - Math.cos(a) * q));
    }
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * HALF;
      p.push(V(d - q + Math.cos(a) * q, 0, w / 2 - e - q + Math.sin(a) * q));
    }
    p.push(V(0.1, 0, w / 2 - e));
    return p;
  };
  const shape = new THREE.Shape(lip(out, 0.4).map((p) => new THREE.Vector2(p.x, -p.z)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 0.42,
    bevelEnabled: false,
    curveSegments: 6,
  });
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.3, uv.getY(i) * 0.3);
  g.rotateX(-HALF).translate(0, y, 0);
  k.enamel.dyed(f.kind === 'drum' ? f.trim : f.kind === 'copper' ? '#3a241a' : f.trim, () =>
    k.enamel.add(g, 'sand'),
  );
  const gas = f.line as Gas;
  for (const [d, dy] of [
    [0.1, 0.32],
    [0.1, 0.08],
  ])
    k.tubes.tube(
      lip(out + d, 0.4 - d).map((p) => place(k.metal, p.setY(y + dy))),
      gas,
      {},
    );
}
/** A place in the space being built in, as the whole street counts it. */
const place = (f: TownForge, p: THREE.Vector3) => f.where(p.x, p.y, p.z);

/** Iron stairs down the front of an old house. */
function ironStairs(m: TownForge, z: number, from: number, floors: number) {
  for (let i = 0; i < floors; i++) {
    const y = from + i * FLOOR - 0.5;
    m.box([1.7, 0.1, 5.4], [0.95, y, z], 'iron');
    for (const h of [0.55, 1.1]) {
      m.bar(V(1.8, y + h, z - 2.7), V(1.8, y + h, z + 2.7), 0.05, 'iron');
      for (const s of [-1, 1])
        m.bar(V(0.1, y + h, z + s * 2.7), V(1.8, y + h, z + s * 2.7), 0.05, 'iron');
    }
    for (let j = 0; j <= 9; j++)
      m.bar(V(1.8, y, z - 2.7 + j * 0.6), V(1.8, y + 1.1, z - 2.7 + j * 0.6), 0.03, 'iron');
    for (const s of [-1, 1])
      m.bar(V(0, y - 1.2, z + s * 2.4), V(1.7, y, z + s * 2.4), 0.06, 'iron');
    if (i === floors - 1) continue;
    const s = i % 2 ? 1 : -1;
    for (const x of [0.75, 1.5])
      m.bar(V(x, y, z - s * 2), V(x, y + FLOOR, z + s * 1.6), 0.09, 'iron');
    for (let j = 1; j < 12; j++) {
      const u = j / 12;
      m.box([0.75, 0.05, 0.26], [1.12, y + u * FLOOR, z - s * 2 + s * 3.6 * u], 'iron');
    }
  }
}

function brickHouse(k: Kit, f: Front, w: number, r: R) {
  const { brick: b, metal: m } = k;
  b.dyed(f.tone, () => {
    b.box([14, f.h - SHOP, w - 0.3], [-7, SHOP, 0], 'copper', { plate: 1 });
    // The ground floor's piers, so its windows lie deep between them.
    for (const s of [-1, 1])
      b.box([1.8, SHOP, 0.9], [-0.9, 0, s * (w / 2 - 0.55)], 'copper', { plate: 1 });
    if (f.food) b.box([8, SHOP, w - 0.3], [-10, 0, 0], 'copper', { plate: 1 });
    else b.box([12, SHOP, w - 0.3], [-8, 0, 0], 'copper', { plate: 1 });
    // Pilasters up the front.
    const p = Math.round(w / 8.5);
    for (let i = 0; i <= p; i++)
      b.box([0.5, f.h - SHOP - 1.2, 0.9], [0.15, SHOP, (i / p - 0.5) * (w - 1.4)], 'copper', {
        plate: 1,
      });
  });
  if (f.restaurant) restaurantFront(m, k.enamel, w, SHOP);
  else if (f.food) {
    foodFront({ ...k, enamel: k.food }, f, w, SHOP);
    canopy(k, f, w, SHOP, 1.8);
  } else shops(k, f, w, r);
  const floors = Math.floor((f.h - SHOP - 2) / FLOOR);
  const n = Math.max(2, Math.round((w - 3) / 4.2));
  const stairs = r() < 0.5 ? -w / 4 : w / 4;
  for (let i = 0; i < floors; i++)
    for (let j = 0; j < n; j++) {
      const z = ((j + 0.5) / n - 0.5) * (w - 2.4);
      const y = SHOP + 1.2 + i * FLOOR;
      pane(k, m, 0.02, y, z, 1.7, 2.4, LIT(r));
      // A stone arch over each.
      const arch = new THREE.TorusGeometry(1.05, 0.17, 5, 10, Math.PI).rotateY(HALF);
      m.dyed('#8a6f58', () => m.add(arch.translate(0.15, y + 2.45, z), 'sand'));
    }
  ironStairs(m, stairs, SHOP + 1.2, floors);
  // The cornice, on its brackets, and a water tank on the roof.
  m.dyed('#6b4a34', () => {
    m.box([1.5, 0.45, w], [0.35, f.h - 0.4, 0], 'copper');
    m.box([1, 0.5, w], [0.15, f.h - 0.9, 0], 'copper');
    for (let j = 0; j < w / 1.6; j++)
      m.box([0.8, 0.8, 0.3], [0.5, f.h - 1.3, (j + 0.5) * 1.6 - w / 2], 'copper');
  });
  m.at(-6, f.h, w * 0.2, 0, () => {
    m.round(4, () => m.bar(V(1.8, 0, 0), V(1.5, 3, 0), 0.16, 'iron'));
    m.dyed('#4a3020', () => m.shaft([2.1, 2, 3.4], [0, 3, 0], 'copper', { seg: 16, plate: 0.8 }));
    m.shaft([2.3, 0.1, 1.5], [0, 6.4, 0], 'burnt', { seg: 16 });
  });
}

function copperHouse(k: Kit, f: Front, w: number, r: R) {
  const { metal: m } = k;
  const floors = Math.floor((f.h - SHOP - 1) / FLOOR);
  m.dyed(f.tone, () => {
    m.box([12, SHOP, w - 0.2], [-8, 0, 0], 'copper', { plate: 2.2 });
    m.box([14, f.h * 0.74 - SHOP, w - 0.2], [-7, SHOP, 0], 'copper', { plate: 2.2 });
    m.box([10, f.h * 0.18, w * 0.72], [-7.4, f.h * 0.74, 0], 'copper', { plate: 2.2 });
    m.box([6, f.h * 0.12, w * 0.4], [-7.6, f.h * 0.9, 0], 'copper', { plate: 2.2 });
  });
  shops(k, f, w, r);
  const n = Math.max(3, Math.round(w / 3.4));
  const top = f.h * 0.74;
  // Fins up all of it, taller toward the middle, as on the picture palaces.
  m.dyed(f.trim, () => {
    for (let j = 0; j <= n; j++) {
      const u = (j / n - 0.5) * 2;
      const up = top + (1 - Math.abs(u)) ** 1.5 * 6;
      m.box([0.75, up - SHOP - 0.6, 0.34], [0.3, SHOP + 0.6, (u * (w - 0.8)) / 2], 'copper', {
        plate: 2.2,
      });
    }
  });
  for (let i = 0; i < floors && SHOP + (i + 1) * FLOOR < top; i++)
    for (let j = 0; j < n; j++) {
      const z = ((j + 0.5) / n - 0.5) * (w - 0.8);
      const y = SHOP + 1.1 + i * FLOOR;
      const lit = LIT(r);
      const wide = (w - 0.8) / n - 0.9;
      if (lit)
        room(k, () => new THREE.BoxGeometry(0.1, 2.7, wide).translate(0.06, y + 1.35, z), lit);
      else m.dyed('#17181d', () => m.box([0.1, 2.7, wide], [0.06, y, z], 'sand', { plate: 9 }));
      m.box([0.14, 0.12, wide], [0.12, y + 1.6, z], 'iron');
      m.dyed('#3a2419', () =>
        m.box([0.2, 0.9, wide], [0.06, y - 1.05, z], 'copper', { plate: 2.2 }),
      );
    }
}

function drumHouse(k: Kit, f: Front, w: number, r: R) {
  const { metal: m, enamel: e } = k;
  const rad = w / 2 - 0.2;
  // A round front pushed flat, so it swells only a little into the street.
  const deep = 3.4;
  const ring = (y0: number, y1: number, grow: number): THREE.BufferGeometry => {
    const n = 30;
    const g = new THREE.PlaneGeometry(1, 1, n, 1);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const a = (uv.getX(i) - 0.5) * Math.PI;
      const y = uv.getY(i) > 0.5 ? y1 : y0;
      p.setXYZ(i, -deep + Math.cos(a) * (deep + grow), y, -Math.sin(a) * (rad + grow * 0.4));
      uv.setXY(i, a * rad * 0.3, y * 0.3);
    }
    g.computeVertexNormals();
    return g;
  };
  e.dyed(f.tone, () => e.box([11, f.h - 1, w - 0.4], [-8.9, 0, 0], 'copper', { plate: 3 }));
  shops(k, f, w, r);
  const floors = Math.floor((f.h - SHOP - 1.6) / FLOOR);
  for (let i = 0; i <= floors; i++) {
    const y = SHOP + 0.5 + i * FLOOR;
    const roof = i === floors;
    e.dyed(i % 2 ? f.tone : f.tone, () => e.add(ring(y, y + (roof ? 2.6 : 1.7), 0), 'copper'));
    e.dyed(f.trim, () => {
      e.add(ring(y + 1.55, y + 1.8, 0.22), 'sand');
      e.add(ring(y - 0.1, y + 0.12, 0.22), 'sand');
    });
    if (roof) break;
    m.dyed('#17181d', () => m.add(ring(y + 1.7, y + FLOOR, -0.3), 'sand'));
    const n = 9;
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.5) / n - 0.5) * Math.PI * 0.94;
      const lit = LIT(r);
      const at = V(-deep + Math.cos(a) * (deep - 0.18), y + 1.85, -Math.sin(a) * (rad - 0.12));
      const b = V(
        -deep + Math.cos(a + 0.15) * (deep - 0.18),
        y + 1.85,
        -Math.sin(a + 0.15) * (rad - 0.12),
      );
      const turn = Math.atan2(b.x - at.x, b.z - at.z);
      const wide = at.distanceTo(b) * 2.02;
      m.at(at.x, at.y, at.z, turn, () => {
        if (lit)
          room(k, () => new THREE.BoxGeometry(0.06, 2.4, wide * 0.94).translate(0, 1.2, 0), lit);
        m.box([0.2, 2.5, 0.12], [0.02, 0, wide / 2], 'iron');
      });
    }
  }
  // A line of light round every other floor.
  for (let i = 1; i <= floors; i += 2) {
    const y = SHOP + 0.5 + i * FLOOR + 0.85;
    k.tubes.tube(
      Array.from({ length: 19 }, (_, j) => {
        const a = (j / 18 - 0.5) * Math.PI * 0.96;
        return place(m, V(-deep + Math.cos(a) * (deep + 0.2), y, -Math.sin(a) * (rad + 0.1)));
      }),
      f.line as Gas,
      {},
    );
  }
}

/** A warm room behind the glass, with a bar and lamps like satellites. */
function barRoom({ metal: m }: Kit, h: number, glass: number, zg: number) {
  m.box([0.1, h - 1.4, glass], [-2.5, 0.8, zg], 'window');
  m.dyed('#2a1810', () => {
    m.box([1, 1.9, glass * 0.8], [-1.7, 0.6, zg], 'copper');
    for (let i = 0; i < 6; i++)
      m.shaft([0.3, 0.42, 1.2], [-0.85, 0.6, zg + (i / 5 - 0.5) * glass * 0.7], 'iron', {
        seg: 12,
      });
  });
  for (let i = 0; i < 3; i++)
    sputnik(m, V(-0.7, h - 2.1, zg + (i - 1) * glass * 0.3), 1.15, h - 0.4);
}

/** The sixties: a glass front leaning out under a roof like a wing, a wall of pierced blocks, and a
 * tall fin through it that carries its sign. */
function sixtiesHouse(k: Kit, f: Front, w: number, r: R) {
  const { metal: m, enamel: e } = k;
  const h = f.h - 3;
  const glass = w * 0.66;
  const zg = w / 2 - glass / 2 - 0.6;
  if (f.food) {
    // Its room goes far back, and only the part behind the pierced blocks is solid.
    e.dyed(f.tone, () => {
      e.box([7.4, h - 0.4, w - 0.4], [-10.9, 0, 0], 'copper', { plate: 3 });
      e.box([4.6, h - 0.4, w - glass - 1], [-4.9, 0, (-glass - 0.6) / 2], 'copper', { plate: 3 });
    });
    dinerRoom({ ...k, enamel: k.food }, h, glass, zg);
  } else {
    e.dyed(f.tone, () => e.box([12, h - 0.4, w - 0.4], [-8.6, 0, 0], 'copper', { plate: 3 }));
    barRoom(k, h, glass, zg);
  }
  // Glass from knee to roof, leaning out.
  const knee = f.food ? 0.3 : 2.4;
  e.dyed(f.trim, () => e.box([knee, 0.8, glass + 0.4], [-knee / 2, 0, zg], 'sand', { plate: 1.4 }));
  const bays = 6;
  for (let i = 0; i <= bays; i++) {
    const z = zg + (i / bays - 0.5) * glass;
    m.bar(V(0, 0.8, z), V(1.3, h + 0.6, z), 0.1, 'copper');
  }
  for (const u of [0, 0.3, 0.72]) {
    const y = 0.8 + u * (h - 0.2);
    m.bar(V(u * 1.3, y, zg - glass / 2), V(u * 1.3, y, zg + glass / 2), 0.1, 'copper');
  }
  m.lamp(1, 3, zg, 13, 1.5, 0);
  // Pierced blocks beside it, and the door between.
  const zb = -w / 2 + (w - glass) / 2 - 0.2;
  door(k, zb + (w - glass) / 2 - 1.8, f.tone === '#cdb893' ? '#b5472e' : f.trim);
  e.dyed(f.trim, () => {
    const s = 1.05;
    const cols = Math.floor((w - glass - 4) / s);
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < Math.floor((h - 0.8) / s); j++) {
        const [y, z] = [0.4 + (j + 0.5) * s, -w / 2 + 0.8 + (i + 0.5) * s];
        const g = new THREE.TorusGeometry(s * 0.4, 0.1, 4, 12).scale(1, 1, 2.2).rotateY(HALF);
        e.add(g.translate(0.15, y, z), 'sand');
        for (const q of [-1, 1]) e.box([0.24, s, 0.07], [0.15, y - s / 2, z + (q * s) / 2], 'sand');
        e.box([0.24, 0.07, s], [0.15, y - s / 2, z], 'sand');
      }
  });
  // The roof: a wing, low at the back and flung up over the street.
  const roof: [number, number][] = [
    [-12, h - 0.4],
    [-4, h],
    [1.4, h + 0.9],
    [3.9, h + 2.2],
    [3.95, h + 2.55],
    [1.0, h + 1.75],
    [-4, h + 0.9],
    [-12, h + 0.3],
  ];
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(roof.map((p) => new THREE.Vector2(...p))), {
    depth: w + 0.8,
    bevelEnabled: false,
  });
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.2, uv.getY(i) * 0.2);
  e.dyed(f.trim, () => e.add(g.translate(0, 0, -w / 2 - 0.4), 'sand'));
  for (const [x, dy] of [
    [4.05, h + 2.36],
    [2.5, h + 1.32],
  ])
    k.tubes.tube(
      [-1, -0.5, 0, 0.5, 1].map((u) => place(m, V(x, dy, (u * w) / 2))),
      f.line as Gas,
      {},
    );
}

/** A lamp like the first satellites: a ball of light with its rays. */
function sputnik(m: TownForge, at: THREE.Vector3, s: number, hang: number) {
  m.bar(at, V(at.x, hang, at.z), 0.05, 'copper');
  m.add(new THREE.SphereGeometry(s * 0.3, 12, 8).translate(at.x, at.y, at.z), 'neon');
  for (let i = 0; i < 12; i++) {
    const y = 1 - (2 * (i + 0.5)) / 12;
    const a = i * 2.399;
    const q = Math.sqrt(1 - y * y);
    const d = V(Math.cos(a) * q, y, Math.sin(a) * q).multiplyScalar(s * (i % 2 ? 1 : 0.75));
    m.bar(at, at.clone().add(d), 0.03, 'sand');
    m.add(
      new THREE.SphereGeometry(0.07, 6, 5).translate(at.x + d.x, at.y + d.y, at.z + d.z),
      'window',
    );
  }
}

const BUILD = { brick: brickHouse, copper: copperHouse, drum: drumHouse, sixties: sixtiesHouse };

/* ── What hangs in the street ─────────────────────────────── */

function hang(k: Kit, h: Hung) {
  const sign = signOf(h);
  const [x0, y0, x1, y1] = boundsOf(sign);
  const m = k.metal;
  const along = h.faces === 'along';
  const turn = along ? 0 : -HALF;
  const s = h.size;
  m.at(h.at[0], h.at[1], h.at[2], turn, () => {
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const p = ([x, y]: readonly [number, number]) => place(m, V((cx - x) * s, (y - cy) * s, -0.12));
    for (const q of sign.strokes)
      k.tubes.tube(
        q.pts.map(p),
        q.gas,
        q,
        q.beat === undefined ? undefined : (t) => litAt(sign, q, t),
      );
    const [w, t] = [((x1 - x0) / 2) * s, ((y1 - y0) / 2) * s];
    if (h.sign === 'crocodile') {
      // It hangs over the middle of the street on two long cables.
      for (const y of [t * 0.5, -t * 0.45])
        m.bar(V(-w * 0.92, y, -0.1), V(w * 0.92, y, -0.1), 0.09, 'iron');
      for (const e of [-1, 1])
        m.pipe(
          [
            [e * w * 0.8, t * 0.5, -0.1],
            [e * (w + 0.6), t + 1.2, 0],
            [e * 9.4, t + 3.4, 0],
          ],
          0.05,
          'iron',
          5,
        );
      return;
    }
    if (!along) {
      for (const y of [-t * 0.5, t * 0.5]) m.bar(V(-w, y, -0.15), V(w, y, -0.15), 0.08, 'iron');
      return;
    }
    // Arms from its own wall, a rail behind the glass, and a stay up to the wall.
    const side = h.at[0] < 0 ? -1 : 1;
    const wall = side * HALF_WAY - h.at[0];
    for (const y of [-t * 0.55, t * 0.55]) {
      m.bar(V(-side * w * 0.8, y, 0.06), V(wall, y, 0.06), 0.11, 'iron');
      m.bar(V(-side * w * 0.8, y, 0.06), V(-side * w * 0.8, y + 0.3, 0.06), 0.11, 'iron');
    }
    m.bar(V(-side * w * 0.3, t * 0.55, 0.06), V(wall, t * 0.55 + 4, 0.06), 0.05, 'iron');
    if (h.board) {
      // An enamel board shaped like a painter's palette.
      const pts = Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * TAU;
        const q = 1 + 0.12 * Math.sin(a * 2 + 0.7) + 0.06 * Math.sin(a * 3);
        return new THREE.Vector2(Math.cos(a) * (w + 0.9) * q, Math.sin(a) * (t + 0.8) * q);
      });
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {
        depth: 0.24,
        bevelEnabled: false,
      });
      k.enamel.at(...h.at, turn, () =>
        k.enamel.dyed(h.board as string, () => k.enamel.add(g.translate(0, 0, -0.04), 'sand')),
      );
      k.tubes.tube(
        pts.map((q) => place(m, V(q.x, q.y, -0.1))),
        'amber',
        { closed: true },
      );
    }
  });
}

/** The end of the court: the tower's own foot, the mouth of the stairs, and the lift. */
function court(k: Kit) {
  const { brick: b, metal: m, enamel: e } = k;
  m.dyed('#5a3a28', () => m.box([1, 40, 40], [TOWER_FOOT + 0.4, 0, 0], 'copper', { plate: 2.6 }));
  // The side walls of the houses beside it.
  m.at(TOWER_FOOT, 0, 0, Math.PI, () => {
    // Three arches one in another, a warm throat between, and steps that go down.
    for (const [i, rad] of [3.9, 3.3, 2.7].entries()) {
      const pts = [V(0.3 + i * 0.02, 0.1, -rad)];
      for (let j = 0; j <= 12; j++) {
        const a = Math.PI - (j / 12) * Math.PI;
        pts.push(V(0.3 + (2 - i) * 0.35, 4.2 + Math.sin(a) * rad, Math.cos(a) * rad));
      }
      pts.push(V(0.3 + i * 0.02, 0.1, rad));
      pts[0].x = pts[pts.length - 1].x = 0.3 + (2 - i) * 0.35;
      k.tubes.tube(
        pts.map((p) => place(m, p)),
        (['ember', 'amber', 'ember'] as const)[i],
        {},
      );
    }
    const arch = new THREE.Shape();
    arch.absarc(0, 4.2, 2.5, 0, Math.PI, false);
    arch.lineTo(-2.5, 0);
    arch.lineTo(2.5, 0);
    m.add(new THREE.ShapeGeometry(arch, 16).rotateY(HALF).translate(0.12, 0, 0), 'deep');
    m.dyed('#0c0807', () => {
      for (let i = 0; i < 5; i++) m.box([0.2, 1.2 - i * 0.24, 5], [0.2 + i * 0.05, 0, 0], 'iron');
    });
    // Five tubes rise over it like the pipes of an organ.
    for (let i = -2; i <= 2; i++) {
      const top = 25 - Math.abs(i) * 3.4;
      k.tubes.tube(
        [V(0.35, 9.4 - Math.abs(i) * 0.9, i * 1.1), V(0.35, top, i * 1.1)].map((p) => place(m, p)),
        i % 2 ? 'amber' : 'ember',
        { sharp: true },
      );
      m.box([0.25, 17, 0.5], [0.12, 8.6 - Math.abs(i) * 0.9, i * 1.1], 'burnt');
    }
    m.lamp(1.5, 4, 0, 14, 1.8, 0);
    // The lift to the roof: a bronze cage in a lit shaft.
    m.at(0, 0, 5.2, 0, () => {
      m.box([0.2, 5.6, 2.6], [0.1, 0, 0], 'window');
      for (let i = 0; i <= 8; i++)
        m.bar(V(0.35, 0, -1.3 + i * 0.325), V(0.35, 5.6, -1.3 + i * 0.325), 0.05, 'copper');
      for (const y of [0.1, 2.8, 5.5]) m.box([0.3, 0.25, 3], [0.3, y, 0], 'copper');
    });
  });
  // Brick sides, with one lamp each.
  for (const s of [-1, 1])
    b.dyed('#4a2620', () =>
      b.box([22, 24, 1], [24, 0, s * (COURT.z1 + 0.5)], 'copper', { plate: 1 }),
    );
  e.dyed('#cdb893', () => e.box([0.2, 1, 0.2], [30, 0, 6], 'sand'));
}

/** Cables across the street, a pipe bridge, drains that steam, and rails nobody has taken up. */
function between(k: Kit) {
  const { metal: m, r } = k;
  for (let i = 0; i < 20; i++) {
    const z = ENDS[0] + 14 + i * 12.6 + r() * 6;
    const [a, b] = [11 + r() * 13, 11 + r() * 13];
    if (z > COURT.z0 - 5 && z < COURT.z1 + 2) continue;
    const low = Math.min(a, b) - 1 - r() * 1.6;
    m.pipe(
      [
        [-9, a, z],
        [-4, (a + low) / 2 - 0.4, z + 1],
        [0.5, low, z + 1.5],
        [5, (b + low) / 2 - 0.4, z + 2.4],
        [9, b, z + 3.5],
      ],
      0.045,
      'iron',
      5,
    );
  }
  // The pipe bridge, with its own line of rose under it.
  m.at(0, 21, -72, 0, () => {
    m.dyed('#6e4630', () => {
      m.pipe(
        [
          [-9.5, 0, 0],
          [9.5, 0, 0],
        ],
        0.9,
        'copper',
        14,
      );
      m.pipe(
        [
          [-9.5, 1.7, 1],
          [9.5, 1.7, 1],
        ],
        0.45,
        'copper',
        10,
      );
      for (const x of [-6, -2, 2, 6])
        m.at(x, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF), () =>
          m.hoop(0.98, 0.12, 0, 'burnt', 0, TAU, 18),
        );
    });
  });
  // Drainpipes, boxes that breathe, and aerials.
  for (const f of FRONTS) {
    const x = f.side * (HALF_WAY - 0.35);
    m.pipe(
      [
        [x, 0.2, f.z0 + 0.5],
        [x, f.h * 0.5, f.z0 + 0.5],
        [x, f.h - 1, f.z0 + 0.5],
      ],
      0.17,
      'burnt',
      7,
    );
    if (f.kind === 'sixties') continue;
    for (let i = 0; i < 4; i++) {
      const [y, z] = [
        SHOP + 1.2 + Math.floor(1 + r() * 4) * FLOOR - 1.5,
        f.z0 + 2 + r() * (f.z1 - f.z0 - 4),
      ];
      m.dyed('#7d6a58', () =>
        m.box([0.9, 0.95, 1.4], [f.side * (HALF_WAY - 0.6), y, z], 'sand', { plate: 1.6 }),
      );
    }
    for (let i = 0; i < 3; i++) {
      const [ax, z] = [f.side * (12 + r() * 8), f.z0 + r() * (f.z1 - f.z0)];
      m.bar(V(ax, f.h - 1, z), V(ax, f.h + 4 + r() * 5, z), 0.07, 'iron');
      m.bar(V(ax, f.h + 3, z - 0.9), V(ax, f.h + 3, z + 0.9), 0.05, 'iron');
    }
  }
  // Old street lamps: an iron stalk that swings out and holds a cream globe.
  for (const [side, z] of [
    [-1, -58],
    [1, -29],
    [-1, 41],
    [1, 33],
    [1, 80],
    [-1, 92],
  ] as const) {
    const x = side * 6.3;
    m.shaft([0.34, 0.2, 0.9], [x, 0, z], 'iron', { seg: 10 });
    m.pipe(
      [
        [x, 0.6, z],
        [x, 5.6, z],
        [x - side * 0.5, 6.9, z],
        [x - side * 1.5, 7.2, z],
        [x - side * 2.1, 6.7, z],
      ],
      0.1,
      'iron',
      7,
    );
    m.add(new THREE.SphereGeometry(0.46, 16, 12).translate(x - side * 2.1, 6.15, z), 'window');
    m.shaft([0.55, 0.12, 0.3], [x - side * 2.1, 6.5, z], 'copper', { seg: 16 });
    m.lamp(x - side * 2.1, 6, z, 11, 1.2, 0);
  }
  // Posts and two chains across each end: the street goes on, you do not.
  for (const z of CHAINS) {
    for (let i = 0; i <= 4; i++) {
      const x = -8 + i * 4;
      m.shaft([0.26, 0.18, 1.5], [x, 0, z], 'iron', { seg: 10 });
      m.add(new THREE.SphereGeometry(0.24, 10, 8).translate(x, 1.6, z), 'copper');
      if (i === 4) break;
      for (const y of [1.35, 0.8])
        m.pipe(
          [
            [x, y, z],
            [x + 2, y - 0.4, z],
            [x + 4, y, z],
          ],
          0.05,
          'iron',
          5,
        );
    }
  }
  // What stands on the pavement.
  for (let i = 0; i < 26; i++) {
    const side = r() < 0.5 ? -1 : 1;
    const z = ENDS[0] + 12 + r() * 240;
    if (side > 0 && z > COURT.z0 - 2 && z < COURT.z1 + 2) continue;
    // Nothing stands before a counter.
    const eats = FRONTS.some((f) => f.food && f.side === side && z > f.z0 && z < f.z1);
    const x = side * (7.7 - r() * 0.6);
    if (r() < 0.5) {
      const colour = r() < 0.4 ? '#4f7f76' : '#6b3a26';
      if (!eats)
        m.dyed(colour, () =>
          m.shaft([0.5, 0.5, 1.5], [x, 0, z], 'copper', { seg: 14, plate: 1.2 }),
        );
    } else if (!eats)
      m.dyed('#5a3b28', () => m.box([1.1, 1, 1.1], [x, 0, z], 'copper', { plate: 1.1 }));
  }
}

/* ── The ground ───────────────────────────────────────────── */

/** The layer of whatever is drawn, but not in the puddles. */
export const DRY = 1;

/** Wet setts with two old rails down them. What stands over it is drawn again upside down, blurred
 * where the stone is rough and clear where the water stands. */
export function wetGround(width: number, long: number, sharp: number): Reflector {
  const g = new THREE.PlaneGeometry(width, long).rotateX(-HALF);
  // A Reflector looks along +z of its own.
  g.rotateX(HALF);
  const m = new Reflector(g, {
    textureWidth: sharp,
    textureHeight: sharp,
    clipBias: 0.002,
    multisample: 0,
    shader: {
      name: 'WetStreet',
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
      },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vM; varying vec3 vW;
        void main(){ vM = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uMid; varying vec4 vM; varying vec3 vW; ${AIR_GLSL} ${NEON_GLSL}
        vec3 shown(vec3 c){ c = c / (1.0 + 0.35 * c); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 1.9)); }
        void main(){
          vec2 q = vW.xz - uMid;
          vec3 v = normalize(vW - cameraPosition); float far = distance(vW, cameraPosition);
          float px = 1.0 - smoothstep(10.0, 46.0, far);
          // Setts in fans of courses, a gutter down each side, and big flags on the pavements.
          float walk = smoothstep(5.55, 5.65, abs(q.x));
          vec2 s = mix(vec2(q.x, q.y + 0.35 * sin(abs(fract(q.x / 2.6) - 0.5) * 3.1416)) / vec2(0.34, 0.24), q / vec2(1.7, 2.1), walk); s.x += 0.5 * mod(floor(s.y), 2.0);
          vec2 e = min(fract(s), 1.0 - fract(s)); vec2 w = fwidth(s) ;
          float joint = (1.0 - smoothstep(0.03, 0.09 + max(w.x, w.y), min(e.x, e.y))) * px;
          float tone = airNoise(floor(s) * 7.31);
          float wide = airNoise(q * 0.16 + 3.0) * 0.6 + airNoise(q * 0.47) * 0.4; float fine = airNoise(q * 5.0);
          float gutter = smoothstep(0.55, 0.1, abs(abs(q.x) - 5.3));
          float pool = smoothstep(0.48, 0.58, wide + 0.16 * gutter - 0.12 * walk + 0.05 * (fine - 0.5));
          float sand = smoothstep(0.55, 0.8, airNoise(q * 0.3 + 40.0) * 0.6 + 0.5 * smoothstep(6.5, 9.0, abs(q.x))) * (1.0 - pool) * 0.5;
          vec3 stone = mix(vec3(0.038, 0.032, 0.034), vec3(0.06, 0.044, 0.04), walk) * (0.65 + 0.7 * tone) * (1.0 - 0.5 * joint);
          stone = mix(stone, vec3(0.20, 0.10, 0.055), sand);
          // The rails.
          float rail = smoothstep(0.10, 0.07, abs(abs(q.x) - 1.55)); float slot = smoothstep(0.2, 0.17, abs(abs(q.x) - 1.55)) - rail;
          stone *= 1.0 - 0.7 * max(slot, 0.0);
          float rough = mix(mix(0.7, 0.42, tone), 0.05, pool); rough = mix(rough, 0.16, rail); rough = mix(rough, 1.0, sand);
          // Rings where the rain falls.
          vec2 cell = floor(q * 1.4); vec2 f = fract(q * 1.4) - 0.5; float seed = airNoise(cell * 9.7);
          float age = fract(uAirT * 0.9 + seed * 7.0); float ring = sin((length(f) - age * 0.5) * 60.0) * smoothstep(0.08, 0.0, abs(length(f) - age * 0.5)) * (1.0 - age) * step(0.5, seed);
          vec2 bump = (vec2(airNoise(q * 3.0), airNoise(q * 3.0 + 9.0)) - 0.5) * (0.012 + 0.03 * rough) + ring * normalize(f + 0.001) * 0.012 * pool * px;
          vec2 uv = vM.xy / vM.w + bump;
          float drop = (0.004 + 0.075 * rough); vec3 mir = vec3(0.0); float sum = 0.0;
          float dith = airNoise(gl_FragCoord.xy * 0.73);
          for (int i = 0; i < 11; i++) {
            float k = (float(i) + dith - 5.5) / 5.5; float a = exp(-k * k * 2.2);
            mir += min(texture2D(tDiffuse, uv + vec2((dith - 0.5) * rough * 0.012, k * drop)).rgb, vec3(3.0)) * a; sum += a;
          }
          mir /= sum;
          float up = max(0.0, -v.y); float fres = 0.035 + 0.965 * pow(1.0 - up, 5.0);
          float give = mix(0.30, 1.0, 1.0 - rough) * (fres * 0.9 + 0.24 * (1.0 - rough)); give = mix(give, 0.5, rail) * (1.0 - 0.6 * joint * (1.0 - pool)) * (1.0 - 0.9 * sand);
          vec3 n = normalize(vec3((fine - 0.5) * 0.2, 1.0, (tone - 0.5) * 0.2));
          vec3 c = stone * (neonLit(vW, n) * 1.9 + vec3(0.10, 0.075, 0.10)) + mir * give * 2.25;
          vec3 o = marsAir(shown(c), vW);
          o += neonMist(cameraPosition, vW) * (1.0 - o * 0.6);
          gl_FragColor = vec4(o, 1.0);
        }`,
    },
  });
  const mat = m.material as THREE.ShaderMaterial;
  Object.assign(mat.uniforms, AIR, NEON, { uMid: { value: new THREE.Vector2() } });
  mat.toneMapped = false;
  m.rotation.x = -HALF;
  // The mirror looks through a copy of your camera, made the first time: it never sees what is DRY.
  const mirror = m.onBeforeRender;
  m.onBeforeRender = (renderer, scene, camera, ...rest) => {
    const { mask } = camera.layers;
    camera.layers.disable(DRY);
    mirror.call(m, renderer, scene, camera, ...rest);
    camera.layers.mask = mask;
  };
  return m;
}

/** Fine warm rain out of the cooling towers' steam, seen only where a sign lights it. */
function rain(n: number): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  const r = chance(77);
  g.setAttribute(
    'aAt',
    new THREE.InstancedBufferAttribute(
      Float32Array.from({ length: n * 4 }, () => r()),
      4,
    ),
  );
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, ...NEON },
      vertexShader: `attribute vec4 aAt; uniform float uAirT; varying vec3 vL; varying vec2 vU; ${NEON_GLSL}
        void main(){
          vec3 box = vec3(36.0, 24.0, 36.0);
          vec3 p = aAt.xyz * box; p.y -= uAirT * (13.0 + 4.0 * aAt.w); p.x += uAirT * 0.6;
          vec3 c = cameraPosition; p = c + mod(p - c, box) - box * 0.5;
          vL = neonLit(p, vec3(0.0, 1.0, 0.0)); vU = position.xy + 0.5;
          vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), p - c));
          p += side * position.x * 0.012 + vec3(0.03, 1.0, 0.0) * position.y * 0.62;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `varying vec3 vL; varying vec2 vU;
        void main(){ gl_FragColor = vec4((vL * 0.5 + 0.03) * smoothstep(0.0, 0.4, vU.y) * smoothstep(1.0, 0.7, vU.y) * 0.5, 1.0); }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 8;
  return m;
}

export interface NeonStreet {
  group: THREE.Group;
  update(t: number): void;
}

/** Behind every lit pane: a lamp somewhere in the room, a blind half down, a shade drawn across. */
const BEHIND_GLASS = `
  {
    vec3 q = vAirP; float along = q.z + q.x * 0.7;
    float home = airNoise(vec2(floor(along / 2.1) * 3.7, floor(q.y / 4.4) * 5.1));
    float lamp = airNoise(vec2(along * 0.75, q.y * 0.9) + home * 40.0);
    float slat = 0.62 + 0.38 * smoothstep(0.25, 0.5, abs(fract(q.y * 6.0) - 0.5) * 2.0);
    float close = 1.0 - smoothstep(20.0, 60.0, distance(q, cameraPosition));
    diffuseColor.rgb *= (0.38 + 1.05 * lamp) * mix(1.0, slat, step(0.55, home) * close) * mix(1.0, 0.72 + 0.4 * airNoise(vec2(along * 3.0, 2.0)), close);
  }`;

/** The whole street, its middle at the group's origin. Its slow parts go through `later`. */
export function neonStreet({ sharp = 1024, drops = 2600 } = {}): NeonStreet {
  const group = new THREE.Group();
  const make = () => new TownForge(TONES, LIGHTS);
  const k: Kit = {
    metal: make(),
    brick: make(),
    enamel: make(),
    food: make(),
    tubes: new Glass(),
    panes: new Panes(),
    r: chance(41),
  };
  const all = [k.metal, k.brick, k.enamel, k.food];
  FRONTS.forEach((f, i) => {
    const w = f.z1 - f.z0;
    const at = [f.side * HALF_WAY, 0, (f.z0 + f.z1) / 2] as const;
    const stand = (left: TownForge[]) => {
      const [first, ...rest] = left;
      if (!first) return BUILD[f.kind](k, f, w, chance(100 + i * 7));
      first.at(...at, f.side > 0 ? Math.PI : 0, () => stand(rest));
    };
    later(() => stand(all));
  });
  later(() => {
    court(k);
    between(k);
    for (const h of HUNG) hang(k, h);
  });

  let tick: (t: number) => void = () => {};
  later(() => {
    const spills = k.metal.spills;
    const sun = V(0.3, 0.8, 0.2);
    const skins = [
      sheetSkin('neon-street', '1.0, 0.5, 0.2'),
      brickSkin(),
      enamelSkin(),
      enamelSkin('street-food', '0.8, 0.62, 0.44', 1.8),
    ];
    all.forEach((f, i) => {
      const g = f.finish(sun, [], spills, skins[i]);
      g.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const m = o.material as THREE.Material;
        if (!m.userData.air) inAir(m, { key: 'street-light', colour: BEHIND_GLASS });
        inNeon(m, [0.5, 0.18, 0.9, 0.25][i]);
      });
      group.add(g);
    });
    const cloth = k.metal.lot.finish();
    if (!(cloth.material as THREE.Material).userData.air) inAir(cloth.material as THREE.Material);
    inNeon(cloth.material as THREE.Material, 0.1);
    group.add(cloth);
    const glass = k.tubes.finish();
    const food = streetFood();
    group.add(k.panes.finish(), ...food.meshes);
    const glows = HUNG.map((h) => {
      const g = halo(h);
      g.mesh.position.set(...h.at);
      if (h.faces === 'along') g.mesh.position.z -= 0.16;
      g.mesh.rotation.y = h.faces === 'across' ? HALF : Math.PI;
      return g;
    });
    const steam = [
      { at: V(-4.8, 0, -20), wide: 0.8, high: 9 },
      { at: V(5.2, 0, 24), wide: 0.9, high: 11 },
      { at: V(-5.4, 0, 64), wide: 1, high: 12 },
      { at: V(3, 0, -88), wide: 1, high: 12 },
    ];
    const ground = wetGround(18.4, ENDS[1] - ENDS[0] + 500, sharp);
    ground.position.y = 0;
    const yard = wetGround(27, 14.2, sharp / 2);
    yard.position.set(9.2 + 13.5, 0, 0);
    group.add(glass.mesh, ...glows.map((g) => g.mesh), ground, yard);
    group.add(smokes(steam, '#5a3a40', '#c8603a', 0.3), rain(drops));
    tick = (t) => {
      placeNeon(group);
      const mid = group.getWorldPosition(new THREE.Vector3());
      for (const g of [ground, yard])
        ((g.material as THREE.ShaderMaterial).uniforms.uMid.value as THREE.Vector2).set(
          mid.x,
          mid.z,
        );
      stepNeon(t);
      glass.tick(t);
      food.tick(t);
      for (const g of glows) g.tick(t);
    };
  });
  return { group, update: (t) => tick(t) };
}
