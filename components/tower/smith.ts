/**
 * What the tower's robots are made with (docs/specs/drive-radio-tower.md): thick bent plates, bars,
 * tubes and turned parts, each fixed to one bone, all drawn as one skinned mesh. Every point knows
 * how near it lies to its plate's rim, so old paint chips where hands and stones would chip it.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NOISE } from '@/components/space/hull-skin';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const PI = Math.PI;
const TAU = PI * 2;
export const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const bump = (x: number, w: number) => Math.exp(-((x / w) ** 2));

/** A point of a rounded body, `az` round it (0: ahead) and `el` up it. */
export type Form = (az: number, el: number) => THREE.Vector3;
export const form =
  (
    rx: number,
    ry: number,
    rz: number,
    sculpt?: (p: THREE.Vector3, az: number, el: number) => void,
  ): Form =>
  (az, el) => {
    const p = V(
      Math.sin(az) * Math.cos(el) * rx,
      Math.sin(el) * ry,
      Math.cos(az) * Math.cos(el) * rz,
    );
    sculpt?.(p, az, el);
    return p;
  };

/** Paint over metal: its colour, how much is paint (1), bare metal (0) or a light (2). */
export interface Coat {
  colour: string;
  paint: number;
}
export const COATS = {
  /** The tower's own cream, thirty years in the wind. */
  cream: { colour: '#a8977c', paint: 1 },
  /** The warning stripe's red, gone dull. */
  oxide: { colour: '#6b2015', paint: 1 },
  iron: { colour: '#332a26', paint: 0 },
  steel: { colour: '#8d8074', paint: 0 },
  brass: { colour: '#a87a3c', paint: 0 },
  /** Insulators: brown glazed clay. */
  glaze: { colour: '#5a2414', paint: 3 },
  rubber: { colour: '#16110f', paint: 4 },
  /** A visor's dark glass. */
  glass: { colour: '#120a08', paint: 5 },
  /** Old awning cloth. */
  cloth: { colour: '#54201a', paint: 4 },
  /** Only their bosses wear it, and they keep it polished. */
  gold: { colour: '#e0a040', paint: 6 },
  /** Heavy hoods and coats, faded by the sand. */
  hood: { colour: '#5e211b', paint: 7 },
  coat: { colour: '#3a2a22', paint: 7 },
  wrap: { colour: '#9c8465', paint: 7 },
  lamp: { colour: '#c8601c', paint: 2 },
  red: { colour: '#ff1a08', paint: 2 },
  ember: { colour: '#ff5a10', paint: 2 },
} as const satisfies Record<string, Coat>;
export type CoatName = keyof typeof COATS;

export class Smith {
  /** `fine` 1 is for a portrait; 0.5 keeps every shape with about a quarter of the triangles. */
  constructor(
    readonly fine = 1,
    /** How many bones the body has of its own. */
    private readonly own = 0,
  ) {}
  /** The bones that only cloth needs, after the body's own. */
  readonly kin: { bone: number; at: THREE.Vector3 }[] = [];
  private n(count: number, least: number) {
    return Math.max(Math.min(least, count), Math.round(count * this.fine));
  }
  private lots: THREE.BufferGeometry[] = [];
  private bone = 0;
  private here = new THREE.Matrix4();
  private seed = 0;

  /** While set, every coat is made in what this gives for it: the same cut in other cloth. */
  dye: ((coat: Coat) => Coat) | null = null;

  /** Everything `build` makes belongs to this bone. */
  on(bone: number, build: () => void) {
    this.bone = bone;
    build();
  }

  /**
   * Cloth over a joint: what `build` makes in the space of one bone goes partly with others. `pull` says
   * how much each of `ways` (see `along`) takes of a point; the rest stays with `bone`.
   */
  soft(
    bone: number,
    ways: number[],
    pull: (x: number, y: number, z: number) => number[],
    build: () => void,
  ) {
    const from = this.lots.length;
    this.on(bone, build);
    for (const g of this.lots.slice(from)) {
      const { position: p, skinIndex: si, skinWeight: sw } = g.attributes;
      for (let i = 0; i < p.count; i++) {
        const w = pull(p.getX(i), p.getY(i), p.getZ(i));
        const rest = 1 - w.reduce((a, b) => a + b, 0);
        [rest, ...w].forEach((v, k) => {
          si.setComponent(i, k, k ? ways[k - 1] : bone);
          sw.setComponent(i, k, v);
        });
      }
    }
  }
  /** Another bone that moves with `bone`, but is measured from `at` before it. */
  along(bone: number, at: THREE.Vector3): number {
    this.kin.push({ bone, at });
    return this.own + this.kin.length - 1;
  }

  at(p: THREE.Vector3, turn: [number, number, number], build: () => void, scale = V(1, 1, 1)) {
    const back = this.here.clone();
    this.here.multiply(
      new THREE.Matrix4().compose(
        p,
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, 'YXZ')),
        scale,
      ),
    );
    build();
    this.here = back;
  }

  both(build: (side: 1 | -1) => void) {
    build(1);
    build(-1);
  }

  /** Something made elsewhere that already has its `color` and `aLook`: it goes with this bone. */
  ready(g: THREE.BufferGeometry) {
    g.applyMatrix4(this.here);
    const n = g.attributes.position.count;
    const [si, sw] = [new Uint16Array(n * 4), new Float32Array(n * 4)];
    for (let i = 0; i < n; i++) {
      si[i * 4] = this.bone;
      sw[i * 4] = 1;
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    this.lots.push(g);
  }

  /** `tint` is a colour of its own for every point, for skins that are not one colour. */
  add(
    geo: THREE.BufferGeometry,
    coat: CoatName | Coat,
    rim?: Float32Array,
    glow = 1,
    tint?: Float32Array,
  ) {
    const g = geo.index ? geo : withIndex(geo);
    g.applyMatrix4(this.here);
    if (this.here.determinant() < 0) {
      const i = g.index as THREE.BufferAttribute;
      for (let k = 0; k < i.count; k += 3) {
        const a = i.getX(k);
        i.setX(k, i.getX(k + 1));
        i.setX(k + 1, a);
      }
    }
    const n = g.attributes.position.count;
    for (const k of Object.keys(g.attributes))
      if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const own = typeof coat === 'string' ? COATS[coat] : coat;
    const { colour, paint } = this.dye ? this.dye(own) : own;
    const c = new THREE.Color(colour).multiplyScalar(glow);
    const look = new Float32Array(n * 3);
    const col = tint ?? new Float32Array(n * 3);
    const si = new Uint16Array(n * 4);
    const sw = new Float32Array(n * 4);
    this.seed = (this.seed + 0.618) % 1;
    const nr = this.seed;
    for (let i = 0; i < n; i++) {
      if (!tint) col.set([c.r, c.g, c.b], i * 3);
      look.set([paint, rim ? rim[i] : 0.35, nr], i * 3);
      si[i * 4] = this.bone;
      sw[i * 4] = 1;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aLook', new THREE.BufferAttribute(look, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    this.lots.push(g);
  }

  /** A thick bent plate with rolled rims, laid on a form between angles. */
  plate(
    f: Form,
    az: [number, number] | ((w: number) => [number, number]),
    el: [number, number] | ((u: number) => [number, number]),
    thick: number,
    coat: CoatName | Coat,
    {
      nu = 30,
      nv = 18,
      swell,
    }: { nu?: number; nv?: number; swell?: (u: number, w: number) => number } = {},
  ) {
    nu = this.n(nu, 8);
    nv = this.n(nv, 6);
    const A = typeof az === 'function' ? az : () => az;
    const E = typeof el === 'function' ? el : () => el;
    const pos: number[] = [];
    const rim: number[] = [];
    const idx: number[] = [];
    const row = nu + 1;
    // The outer face, then the inner one, joined all round.
    for (const face of [1, 0])
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          // Points gather at the rims, where the plate rolls over.
          const u = Math.sin(((i / nu) * 2 - 1) * (PI / 2));
          const w = Math.sin(((j / nv) * 2 - 1) * (PI / 2));
          const [a0, a1] = A(w);
          const [e0, e1] = E(u);
          const a = a0 + ((a1 - a0) * (u + 1)) / 2;
          const e = e0 + ((e1 - e0) * (w + 1)) / 2;
          const p = f(a, e);
          const d = 1e-3;
          const n = f(a + d, e)
            .sub(f(a - d, e))
            .cross(f(a, e + d).sub(f(a, e - d)));
          if (n.lengthSq() < 1e-14) n.copy(p);
          n.normalize();
          if (n.dot(p) < 0) n.negate();
          const whole = Math.abs(a1 - a0) > 6.2;
          const pole =
            Math.abs(e) > 1.2 && Math.max(Math.abs(e0), Math.abs(e1)) >= 1.5 && e * w > 0;
          const edge = Math.max(whole ? 0 : Math.abs(u), pole ? 0 : Math.abs(w));
          const roll = Math.sqrt(Math.max(0, 1 - edge ** 22));
          p.addScaledVector(
            n,
            face ? -thick * 0.5 + thick * roll + (swell ? swell(u, w) * roll : 0) : -thick * 0.5,
          );
          pos.push(p.x, p.y, p.z);
          rim.push(face ? ease(0.72, 1, edge) : 0.6);
        }
    const back = row * (nv + 1);
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const k = j * row + i;
        idx.push(k, k + 1, k + row, k + row, k + 1, k + row + 1);
        const b = back + k;
        idx.push(b, b + row, b + 1, b + 1, b + row, b + row + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // Forms run either way round: turn the plate so its outer face looks out.
    const mid = Math.floor(nv / 2) * row + Math.floor(nu / 2);
    const p = V().fromBufferAttribute(g.attributes.position, mid);
    const q = V().fromBufferAttribute(g.attributes.position, mid + back);
    if (V().fromBufferAttribute(g.attributes.normal, mid).dot(p.sub(q)) < 0) {
      const i = g.index as THREE.BufferAttribute;
      for (let k = 0; k < i.count; k += 3) {
        const a = i.getX(k);
        i.setX(k, i.getX(k + 1));
        i.setX(k + 1, a);
      }
      g.computeVertexNormals();
    }
    this.add(g, coat, new Float32Array(rim));
  }

  tube(
    pts: THREE.Vector3[],
    r: number,
    coat: CoatName | Coat,
    { seg = 0, sides = 9, closed = false, glow = 1 } = {},
  ) {
    const c = new THREE.CatmullRomCurve3(pts, closed);
    this.add(
      new THREE.TubeGeometry(c, this.n(seg || pts.length * 6, 5), r, this.n(sides, 5), closed),
      coat,
      undefined,
      glow,
    );
  }

  /** A round bar from a to b, tapering, with its rims broken. */
  bar(
    a: THREE.Vector3,
    b: THREE.Vector3,
    r0: number,
    r1: number,
    coat: CoatName | Coat,
    sides = 14,
  ) {
    const l = a.distanceTo(b);
    const e = Math.min(r0, r1, l / 3) * 0.3;
    const g = new THREE.LatheGeometry(
      [
        [0.0005, 0],
        [r0 - e, 0],
        [r0, e],
        [r0 + (r1 - r0) * 0.5, l / 2],
        [r1, l - e],
        [r1 - e, l],
        [0.0005, l],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      this.n(sides, 6),
    );
    g.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()),
    );
    g.translate(a.x, a.y, a.z);
    this.add(g, coat);
  }

  /** Turned on a lathe round +y, from [radius, height] points. */
  turned(pts: [number, number][], coat: CoatName | Coat, sides = 32, rim?: number) {
    const g = new THREE.LatheGeometry(
      pts.map(([r, y]) => new THREE.Vector2(r, y)),
      this.n(sides, 12),
    );
    const n = g.attributes.position.count;
    this.add(g, coat, rim === undefined ? undefined : new Float32Array(n).fill(rim));
  }

  ball(r: number, coat: CoatName | Coat, at = V(), s = V(1, 1, 1), glow = 1) {
    this.add(
      new THREE.SphereGeometry(r, this.n(r < 0.02 ? 12 : 24, 6), this.n(r < 0.02 ? 8 : 16, 4))
        .scale(s.x, s.y, s.z)
        .translate(at.x, at.y, at.z),
      coat,
      undefined,
      glow,
    );
  }

  ring(r: number, t: number, coat: CoatName | Coat, arc = TAU, glow = 1) {
    this.add(
      new THREE.TorusGeometry(
        r,
        t,
        this.n(9, 5),
        Math.max(10, this.n(Math.round(arc * 9), 14)),
        arc,
      ),
      coat,
      undefined,
      glow,
    );
  }

  /** A box with broken edges. */
  block([w, h, d]: [number, number, number], at: THREE.Vector3, coat: CoatName | Coat, cut = 0.12) {
    const e = Math.min(w, h, d) * cut;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + e, -h / 2 + e);
    s.lineTo(w / 2 - e, -h / 2 + e);
    s.lineTo(w / 2 - e, h / 2 - e);
    s.lineTo(-w / 2 + e, h / 2 - e);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: d - 2 * e,
      bevelEnabled: true,
      bevelSize: e,
      bevelThickness: e,
      bevelSegments: 2,
    });
    g.translate(at.x, at.y, at.z - d / 2 + e);
    this.add(g, coat, new Float32Array(g.attributes.position.count).fill(0.55));
  }

  /** A flat piece cut to an outline in x, y, bevelled, its middle on z 0. */
  cut(pts: [number, number][], thick: number, coat: CoatName | Coat, glow = 1) {
    const g = new THREE.ExtrudeGeometry(
      new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))),
      {
        depth: thick * 0.4,
        bevelEnabled: true,
        bevelThickness: thick * 0.3,
        bevelSize: thick * 0.45,
        bevelSegments: 2,
      },
    );
    g.translate(0, 0, -thick * 0.2);
    this.add(g, coat, new Float32Array(g.attributes.position.count).fill(0.7), glow);
  }

  /** A flat faceted plate over a form: its corners as [az, el], its face raised and bevelled. */
  facet(f: Form, corners: [number, number][], thick: number, coat: CoatName | Coat, inset = 0.14) {
    const low = corners.map(([a, e]) => f(a, e));
    const mid = low.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / low.length);
    const n = V();
    low.forEach((p, i) => {
      n.add(
        p
          .clone()
          .sub(mid)
          .cross(low[(i + 1) % low.length].clone().sub(mid)),
      );
    });
    n.normalize();
    if (n.dot(mid) < 0) n.negate();
    const top = low.map((p) => p.clone().lerp(mid, inset).addScaledVector(n, thick));
    const deep = low.map((p) => p.clone().addScaledVector(n, -thick));
    const pos: number[] = [];
    const rim: number[] = [];
    const tri = (
      a: THREE.Vector3,
      b: THREE.Vector3,
      c: THREE.Vector3,
      r: [number, number, number],
    ) => {
      const flip =
        b
          .clone()
          .sub(a)
          .cross(c.clone().sub(a))
          .dot(
            a
              .clone()
              .add(b)
              .add(c)
              .multiplyScalar(1 / 3)
              .sub(mid.clone().addScaledVector(n, -thick * 0.6)),
          ) < 0;
      for (const p of flip ? [a, c, b] : [a, b, c]) pos.push(p.x, p.y, p.z);
      rim.push(...(flip ? [r[0], r[2], r[1]] : r));
    };
    const peak = mid.clone().addScaledVector(n, thick);
    for (let i = 0; i < low.length; i++) {
      const j = (i + 1) % low.length;
      tri(peak, top[i], top[j], [0.1, 0.72, 0.72]);
      tri(top[i], low[i], low[j], [0.8, 0.9, 0.9]);
      tri(top[i], low[j], top[j], [0.8, 0.9, 0.8]);
      tri(low[i], deep[i], deep[j], [0.8, 0.5, 0.5]);
      tri(low[i], deep[j], low[j], [0.8, 0.5, 0.8]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    this.add(g, coat, new Float32Array(rim));
  }

  /** Stacked insulators along +y: the mark of everything that came off the tower. */
  insulators(n: number, r: number, step: number) {
    for (let i = 0; i < n; i++)
      this.at(V(0, i * step, 0), [0, 0, 0], () =>
        this.turned(
          [
            [r * 0.35, 0],
            [r * 0.45, step * 0.3],
            [r, step * 0.42],
            [r * 0.96, step * 0.56],
            [r * 0.5, step * 0.78],
            [r * 0.35, step],
          ],
          'glaze',
          20,
        ),
      );
  }

  /** Where a light shines: a soft halo is hung there. */
  readonly halos: { bone: number; at: THREE.Vector3; size: number; colour: string }[] = [];
  halo(at: THREE.Vector3, size: number, colour = '#ff2408') {
    this.halos.push({ bone: this.bone, at: at.clone().applyMatrix4(this.here), size, colour });
  }

  /** Clear glass is a drawing of its own, hung on its bone. */
  readonly glass: { bone: number; mesh: THREE.Mesh }[] = [];
  dome(geo: THREE.BufferGeometry, env: THREE.Texture | null, colour = '#c9b08c') {
    geo.applyMatrix4(this.here);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color: colour,
        roughness: 0.06,
        metalness: 0.1,
        envMap: env,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      }),
    );
    this.glass.push({ bone: this.bone, mesh });
  }

  /** A thick hose with ribs, along points. */
  hose(pts: THREE.Vector3[], r: number, coat: CoatName | Coat, ribs = 22) {
    const c = new THREE.CatmullRomCurve3(pts);
    const seg = ribs * this.n(6, 4);
    const sides = this.n(16, 8);
    const g = new THREE.TubeGeometry(c, seg, r, sides, false);
    const p = g.attributes.position as THREE.BufferAttribute;
    const rim = new Float32Array(p.count);
    const q = V();
    for (let i = 0; i <= seg; i++) {
      const mid = c.getPointAt(i / seg);
      const k = Math.abs(Math.sin((i / seg) * PI * ribs)) ** 0.6;
      for (let j = 0; j <= sides; j++) {
        const n = i * (sides + 1) + j;
        q.fromBufferAttribute(p, n)
          .sub(mid)
          .multiplyScalar(0.8 + 0.24 * k)
          .add(mid);
        p.setXYZ(n, q.x, q.y, q.z);
        rim[n] = 0.2 + 0.7 * k;
      }
    }
    g.computeVertexNormals();
    this.add(g, coat, rim);
  }

  /** A chain of links along a curve, every second one turned on its edge. */
  chain(pts: THREE.Vector3[], link: number, coat: CoatName | Coat, closed = false) {
    const c = new THREE.CatmullRomCurve3(pts, closed);
    const n = Math.round(c.getLength() / (link * 1.55));
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const x = c.getTangentAt(u);
      const y = V(0, 0, 1).addScaledVector(x, -x.z).normalize();
      if (i % 2) y.cross(x);
      m.makeBasis(x, y, x.clone().cross(y)).setPosition(c.getPointAt(u));
      const g = new THREE.TorusGeometry(
        link * 0.72,
        link * 0.24,
        this.n(8, 4),
        this.n(16, 8),
      ).scale(1.32, 1, 1);
      this.add(g.applyMatrix4(m), coat);
    }
  }

  finish(): THREE.BufferGeometry {
    const g = mergeGeometries(this.lots) as THREE.BufferGeometry;
    for (const l of this.lots) l.dispose();
    this.lots = [];
    return g;
  }
}

function withIndex(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  return g;
}

/** Their one skin. Lights are read off the same colours, so a robot is a single drawing. */
export function robotSkin(
  env: THREE.Texture | null,
  heart: { value: number },
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 1,
    roughness: 1,
    envMap: env,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uHeart = heart;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 aLook; varying vec3 vLook; varying vec3 vRest;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLook = aLook; vRest = position + aLook.z * 7.0;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vLook; varying vec3 vRest; uniform float uHeart; float rRough; float rMetal; float rHigh; float rLit; ${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float k = vLook.x; rLit = step(1.5, k) * step(k, 2.5);
          float paint = step(0.5, k) * step(k, 1.5); float glaze = step(2.5, k) * step(k, 3.5); float rubber = step(3.5, k) * step(k, 4.5); float pane = step(4.5, k) * step(k, 5.5); float gold = step(5.5, k) * step(k, 6.5); float wool = step(6.5, k);
          float px = 1.0 - smoothstep(0.02, 0.12, length(fwidth(vRest)));
          float broad = cFbm(vRest * 1.7); float mid = cFbm(vRest * 6.0 + 4.0); float fine = cFbm(vRest * 27.0);
          float run = cNoise(vec3(vRest.x * 14.0, vRest.y * 1.3, vRest.z * 14.0));
          vec3 own = diffuseColor.rgb;
          // Bare metal: dark, oiled, rust in its hollows, bright where it rubs.
          vec3 iron = vec3(0.075, 0.056, 0.047) * (0.7 + 0.8 * fine);
          vec3 rust = mix(vec3(0.16, 0.05, 0.022), vec3(0.36, 0.13, 0.045), fine);
          vec3 bare = own * (0.75 + 0.5 * mid);
          float eaten = smoothstep(0.55, 0.72, mid * 0.6 + broad * 0.45);
          bare = mix(bare, rust, eaten * 0.7);
          float rub = smoothstep(0.35, 0.9, vLook.y + (fine - 0.5) * 0.7) * (1.0 - paint);
          bare = mix(bare, vec3(0.62, 0.50, 0.40), rub * 0.45);
          // Paint: stained in runs, and chipped back to iron from its rims inward.
          float chip = smoothstep(0.55, 0.62, vLook.y * 0.62 + mid * 0.42 + (fine - 0.5) * 0.34 + (broad - 0.5) * 0.3);
          float halo = smoothstep(0.42, 0.60, vLook.y * 0.62 + mid * 0.42 + (fine - 0.5) * 0.2 + (broad - 0.5) * 0.3);
          vec3 coat = own * (0.80 + 0.34 * broad) * (0.93 + 0.14 * fine);
          coat = mix(coat, coat * vec3(0.62, 0.42, 0.30), 0.55 * smoothstep(0.5, 0.8, run));
          // Soot and hand grease, thickest low down and in the folds.
          float soot = smoothstep(0.40, 0.72, broad * 0.75 + (fine - 0.5) * 0.25 + 0.1);
          coat = mix(coat, coat * vec3(0.36, 0.28, 0.23), soot * 0.75);
          float scratch = smoothstep(0.80, 0.86, cNoise(vec3(vRest.x * 9.0 + vRest.y * 22.0, vRest.y * 170.0 - vRest.x * 90.0, vRest.z * 9.0))) * smoothstep(0.5, 0.62, mid) * px;
          coat = mix(coat, vec3(0.10, 0.07, 0.055), scratch * 0.7);
          coat = mix(coat, vec3(0.36, 0.135, 0.05), halo * 0.65);
          coat = mix(coat, mix(iron, rust, smoothstep(0.42, 0.6, fine)), chip);
          vec3 clay = own * (0.8 + 0.4 * mid);
          diffuseColor.rgb = mix(bare, coat, paint);
          diffuseColor.rgb = mix(diffuseColor.rgb, clay, glaze);
          diffuseColor.rgb = mix(diffuseColor.rgb, own * (0.8 + 0.5 * fine), rubber);
          diffuseColor.rgb = mix(diffuseColor.rgb, own * (0.86 + 0.2 * mid), gold);
          // Cloth: a coarse weave, bleached along its folds and rims, dark where grease has sat.
          float weave = 0.5 + 0.25 * (sin(vRest.x * 620.0 + vRest.z * 620.0) + sin(vRest.y * 620.0)) * px;
          vec3 cloth = own * (0.55 + 0.75 * broad) * (0.86 + 0.28 * weave) * (1.0 - 0.35 * smoothstep(0.5, 0.75, run));
          cloth = mix(cloth, vec3(0.46, 0.30, 0.19), 0.32 * smoothstep(0.72, 1.05, vLook.y + (fine - 0.5) * 0.7));
          diffuseColor.rgb = mix(diffuseColor.rgb, cloth, wool);
          // Red dust on whatever looks up.
          vec3 up = inverseTransformDirection(normalize(vNormal), viewMatrix);
          float dust = smoothstep(0.35, 0.95, up.y) * smoothstep(0.35, 0.7, broad * 0.6 + mid * 0.5) * (1.0 - rLit) * (1.0 - 0.7 * pane) * (1.0 - 0.8 * gold);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.20, 0.10), dust * 0.55);
          rRough = mix(mix(0.42 + 0.3 * eaten - 0.16 * rub, mix(0.52, 0.6, chip) + 0.12 * fine, paint), 0.18, glaze);
          rRough = mix(rRough, 0.7, rubber); rRough = mix(rRough, 0.95, dust * 0.7);
          rMetal = mix(mix(0.95 - 0.6 * eaten, 0.7 * chip * (1.0 - halo * 0.3), paint), 0.0, max(glaze, rubber)) * (1.0 - dust * 0.8);
          rHigh = ((1.0 - chip) * paint * 0.004 + fine * 0.0022 - eaten * 0.002 * (1.0 - paint)) * px;
          if (gold > 0.5) { rRough = 0.2 + 0.14 * mid; rMetal = 1.0; rHigh *= 0.3; }
          if (wool > 0.5) { rRough = 0.96; rMetal = 0.0; rHigh = (fine * 0.003 + weave * 0.0006) * px; }
          if (pane > 0.5) { diffuseColor.rgb = own; rRough = 0.09 + 0.1 * smoothstep(0.6, 0.8, mid); rMetal = 0.2; rHigh = 0.0; }
          if (rLit > 0.5) { rRough = 1.0; rMetal = 0.0; }
        }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rMetal;')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, rHigh);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `if (rLit > 0.5) { float face = abs(dot(normalize(vNormal), normalize(vViewPosition)));
          totalEmissiveRadiance += mix(vColor.rgb, vec3(1.0, 0.16, 0.03), 0.4 * face * face) * (0.75 + 0.75 * face * face) * uHeart; diffuseColor.rgb *= 0.05; }`,
      );
  };
  mat.customProgramCacheKey = () => 'tower-robot';
  return mat;
}
