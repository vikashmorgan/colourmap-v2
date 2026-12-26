/**
 * What the miners' pit is built with (components/space/arena-mine.ts): stone, timber, corrugated iron
 * and patched cloth, all put into one mesh, in one light. Lamps are baked into it as it is finished.
 */

import * as THREE from 'three';
import { chance, SHAFT } from '@/lib/art/miners-pit';
import { NOISE_ONLY, TAU, V } from './arena-kit';
import { PULSE } from './copper';

export type P3 = [number, number, number];
/** Burgundy faded by the sand, old canvas, ash; rust, zinc, iron; grey timber; stone (linear). */
export const TINT = {
  burgundy: [0.112, 0.03, 0.028],
  canvas: [0.205, 0.145, 0.104],
  ash: [0.15, 0.11, 0.088],
  rust: [0.205, 0.098, 0.056],
  zinc: [0.205, 0.17, 0.145],
  iron: [0.062, 0.042, 0.033],
  timber: [0.12, 0.08, 0.055],
  stone: [0.205, 0.132, 0.092],
} satisfies Record<string, P3>;
const KIND = { tole: 0, cloth: 1, torn: 1.5, solid: 2, stone: 3 };
export type Stuff = keyof typeof KIND;

/** Where the sun comes into the shaft from: high, over your right shoulder. */
export const PIT_SUN = V(0.62, 1.55, 0.35).normalize();
const n4 = (v: number) => v.toFixed(4);
/** The sun comes down through one gap in the cloths over the pit: a broad stripe of light across the
 * ring to the box of honour. Everything beside it lies in deep shade, with only the lamps. `PIT_BEAM`:
 * the stripe's middle line on the ground, its half width, and where it starts behind the ring. */
export const PIT_BEAM = { to: [-0.5, -0.866] as [number, number], half: 5.2, from: -7.5 };
export const PIT_LIGHT = `
  const vec3 SUN = vec3(${PIT_SUN.toArray().map(n4).join()});
  float sunAt(vec3 p){
    vec2 q = p.xz - SUN.xz / SUN.y * p.y;
    float along = dot(q, vec2(${PIT_BEAM.to.map(n4).join()})); float across = dot(q, vec2(${n4(-PIT_BEAM.to[1])}, ${n4(PIT_BEAM.to[0])}));
    // The edges of the cloths: they sag, so the light's edge does too.
    float left = ${n4(PIT_BEAM.half)} + 0.9 * sin(along * 0.31 + 1.0) + 0.35 * sin(along * 1.1); float right = ${n4(PIT_BEAM.half)} + 1.1 * sin(along * 0.23) + 0.3 * sin(along * 0.9 + 2.0);
    float soft = 0.35 + 0.02 * max(p.y, 0.0);
    float gap = smoothstep(-left - soft, -left + soft, across) * smoothstep(right + soft, right - soft, across) * smoothstep(${n4(PIT_BEAM.from - 1.2)}, ${n4(PIT_BEAM.from + 1.2)}, along + 0.8 * sin(across * 0.8));
    // One rope and one torn strip still hang across it.
    gap *= 1.0 - 0.75 * smoothstep(0.55, 0.25, abs(along - 5.6 - 0.3 * across)) - 0.6 * smoothstep(0.16, 0.05, abs(across - 2.4));
    // Over the cloths, only the shaft's own mouth stands in its way.
    float t = (${n4((SHAFT.turns - 0.5) * SHAFT.pitch)} - p.y) / SUN.y; vec2 m = p.xz + SUN.xz * t;
    float mouth = smoothstep(1.2, -1.2, length(m) - ${n4(SHAFT.r + (SHAFT.turns - 1) * SHAFT.step - 9)});
    return mouth * mix(gap, 0.55, smoothstep(17.0, 24.0, p.y)); }
  // Dust hangs in the pit: what is far off sinks into it, warm where the sun is, dark where not.
  vec3 dusty(vec3 c, vec3 p, vec3 eye){
    float f = 1.0 - exp(-max(length(p - eye) - 10.0, 0.0) * 0.011); float w = smoothstep(26.0, -26.0, p.x + 0.3 * p.z);
    return mix(c, mix(vec3(0.020, 0.011, 0.009), vec3(0.105, 0.057, 0.034), w), f); }`;

/** Collects shapes, then makes one mesh of them. `fine`: how closely sheets are cut (1: full). */
export class PitKit {
  private at: number[] = [];
  private normal: number[] = [];
  private uv: number[] = [];
  private colour: number[] = [];
  /** Stuff, how open to the sky, how freely it hangs. */
  private made: number[] = [];
  readonly lamps: THREE.Vector3[] = [];
  /** Fires: they light what is near like lamps do, more strongly, but draw themselves. */
  readonly fires: THREE.Vector3[] = [];
  /** Where shapes are put: set it to a stall's own place, x along the row, z out to the wall. */
  here = new THREE.Matrix4();
  private count = 0;

  constructor(readonly fine = 1) {}

  put(shape: THREE.BufferGeometry, c: P3, stuff: Stuff, open = 1, hang?: (i: number) => number) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    const own = hang && shape.index ? Array.from(shape.index.array) : null;
    g.applyMatrix4(this.here);
    g.computeVertexNormals();
    const { position, normal, uv } = g.attributes;
    const shade = 0.86 + 0.28 * chance(this.count++, 2);
    for (let i = 0; i < position.count; i++) {
      this.at.push(position.getX(i), position.getY(i), position.getZ(i));
      this.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      this.uv.push(uv.getX(i), uv.getY(i));
      this.colour.push(c[0] * shade, c[1] * shade, c[2] * shade);
      this.made.push(KIND[stuff], open, hang?.(own ? own[i] : i) ?? 0);
    }
    g.dispose();
    shape.dispose();
  }

  lamp(x: number, y: number, z: number) {
    this.lamps.push(V(x, y, z).applyMatrix4(this.here));
  }

  /** A box standing on y. */
  box([w, h, d]: P3, [x, y, z]: P3, c: P3, { open = 1, turn = 0 } = {}) {
    const cut = (l: number) => Math.max(1, Math.ceil(l * this.fine * 0.8));
    const g = new THREE.BoxGeometry(w, h, d, cut(w), cut(h), cut(d));
    this.put(g.rotateY(turn).translate(x, y + h / 2, z), c, 'solid', open);
  }

  rod(a: P3, b: P3, r: number, c: P3 = TINT.iron, open = 1) {
    const [p, q] = [V(...a), V(...b)];
    const l = p.distanceTo(q);
    const g = new THREE.CylinderGeometry(r, r, l, 5, Math.max(1, Math.ceil(l / 2.5)), true);
    g.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()),
    );
    this.put(g.translate(...p.add(q).multiplyScalar(0.5).toArray()), c, 'solid', open);
  }

  /** A sheet between four corners (left and right in front, left and right behind), bent by `bend`. */
  sheet(
    corners: [P3, P3, P3, P3],
    [nu, nv]: [number, number],
    bend: (u: number, v: number) => P3,
    c: P3,
    stuff: Stuff,
    { open = 1, hang = () => 0 }: { open?: number; hang?: (u: number, v: number) => number } = {},
  ) {
    const g = new THREE.PlaneGeometry(1, 1, Math.ceil(nu * this.fine), Math.ceil(nv * this.fine));
    const { position: p, uv } = g.attributes;
    const [a, b, d, e] = corners.map((q) => V(...q));
    const wide = a.distanceTo(b);
    const long = a.distanceTo(d);
    const loose: number[] = [];
    const at = V(0, 0, 0);
    const far = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      const [u, v] = [uv.getX(i), uv.getY(i)];
      at.lerpVectors(a, b, u).lerp(far.lerpVectors(d, e, u), v);
      const [x, y, z] = bend(u, v);
      p.setXYZ(i, at.x + x, at.y + y, at.z + z);
      uv.setXY(i, u * wide, v * long);
      loose.push(hang(u, v));
    }
    this.put(g, c, stuff, open, (i) => loose[i]);
  }

  /** Corrugated iron: overlapping sheets, none of them quite straight. */
  tole(x0: number, x1: number, [y0, z0]: [number, number], [y1, z1]: [number, number], id: number) {
    const n = Math.max(2, Math.round((x1 - x0) / 1.5));
    for (let i = 0; i < n; i++) {
      const [a, b] = [x0 + ((x1 - x0) * i) / n - 0.08, x0 + ((x1 - x0) * (i + 1)) / n + 0.1];
      const up = 0.05 * (i % 2) + 0.12 * (chance(id, i) - 0.5);
      const out = 0.55 * (chance(id, i + 9) - 0.5);
      const skew = 0.14 * (chance(id, i + 20) - 0.5);
      this.sheet(
        [
          [a, y0 + up, z0 + out],
          [b, y0 + up + skew, z0 + out],
          [a, y1 + up, z1 + 0.3],
          [b, y1 + up + skew, z1 + 0.3],
        ],
        [54, 4],
        (u) => [0, 0.045 * Math.sin(u * TAU * 9), 0],
        chance(id, i + 3) > 0.42 ? TINT.rust : TINT.zinc,
        'tole',
      );
    }
  }

  /** A cloth roof that sags, its front edge hanging down and moving. */
  awning(
    x0: number,
    x1: number,
    [y0, z0]: [number, number],
    [y1, z1]: [number, number],
    c: P3,
    id: number,
  ) {
    const sag = 0.42;
    this.sheet(
      [
        [x0, y0, z0],
        [x1, y0, z0],
        [x0, y1, z1],
        [x1, y1, z1],
      ],
      [20, 10],
      (u, v) => [
        0,
        -sag * 4 * u * (1 - u) * (0.35 + 1.3 * 2 * v * (1 - v)) +
          0.03 * Math.sin(u * 19 + id) * Math.sin(v * 5 + id),
        0,
      ],
      c,
      'cloth',
    );
    const drop = 0.42 + 0.35 * chance(id, 5);
    this.sheet(
      [
        [x0, y0, z0 - 0.02],
        [x1, y0, z0 - 0.02],
        [x0, y0 - drop, z0 - 0.02],
        [x1, y0 - drop, z0 - 0.02],
      ],
      [26, 3],
      (u, v) => [
        0,
        -sag * 1.4 * u * (1 - u) - v * drop * 0.18 * Math.sin(u * 23 + id),
        -0.09 * v * Math.sin(u * 31 + id),
      ],
      c,
      'cloth',
      { hang: (_, v) => v * 0.09 },
    );
  }

  /** A curtain hanging in folds from `top` to `foot`. */
  curtain([x0, x1]: [number, number], [foot, top]: [number, number], z: number, c: P3, id: number) {
    this.sheet(
      [
        [x0, foot, z],
        [x1, foot, z],
        [x0, top, z],
        [x1, top, z],
      ],
      [34, 5],
      (u, v) => [0, 0, 0.1 * Math.sin(u * (x1 - x0) * 9 + id) * (1.15 - 0.6 * v)],
      c,
      'cloth',
      { open: 0.55, hang: (_, v) => (1 - v) * 0.07 },
    );
  }

  finish(): THREE.Group {
    const n = this.at.length / 3;
    const g = new THREE.BufferGeometry();
    const set = (name: string, from: number[], size: number) =>
      g.setAttribute(name, new THREE.Float32BufferAttribute(from, size));
    set('position', this.at, 3);
    set('normal', this.normal, 3);
    set('uv', this.uv, 2);
    set('aC', this.colour, 3);
    set('aMade', this.made, 3);
    g.setAttribute('aLamp', new THREE.BufferAttribute(this.bake(n), 1));
    const group = new THREE.Group();
    const all = new THREE.Mesh(g, pitSkin());
    all.name = 'pit';
    group.add(all, ...bulbs(this.lamps));
    return group;
  }

  /** The lamps' light on every corner. Lamps are kept by square, so each corner asks only the near. */
  private bake(n: number): Float32Array {
    const out = new Float32Array(n);
    const REACH = 7.5;
    const fires = new Set(this.fires);
    const squares = new Map<string, THREE.Vector3[]>();
    for (const l of [...this.lamps, ...this.fires])
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const k = `${Math.floor(l.x / REACH) + i},${Math.floor(l.z / REACH) + j}`;
          const own = squares.get(k);
          if (own) own.push(l);
          else squares.set(k, [l]);
        }
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [this.at[i * 3], this.at[i * 3 + 1], this.at[i * 3 + 2]];
      const near = squares.get(`${Math.floor(x / REACH)},${Math.floor(z / REACH)}`);
      if (!near) continue;
      const kind = this.made[i * 3];
      const through = kind >= 1 && kind < 2 ? 0.35 : 0.18;
      for (const l of near) {
        const [dx, dy, dz] = [l.x - x, l.y - y, l.z - z];
        const q = dx * dx + dy * dy + dz * dz;
        if (q > REACH * REACH) continue;
        const face =
          Math.abs(
            dx * this.normal[i * 3] + dy * this.normal[i * 3 + 1] + dz * this.normal[i * 3 + 2],
          ) / Math.sqrt(q + 1e-6);
        out[i] +=
          (fires.has(l) ? 4 : 1) *
          ((through + (1 - through) * face) / (q + 0.5)) *
          (1 - q / (REACH * REACH));
      }
    }
    return out;
  }
}

/** How far into the shaft's shade it is, the lamps, the sun through the cloth: one look for it all. */
function pitSkin() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uT: PULSE },
    vertexShader: `attribute vec3 aC; attribute vec3 aMade; attribute float aLamp; uniform float uT;
      varying vec3 vC; varying vec3 vMade; varying float vLamp; varying vec2 vU; varying vec3 vP; varying vec3 vN; varying vec3 vEye;
      void main(){ vC = aC; vMade = aMade; vLamp = aLamp; vU = uv; vP = position; vN = normal;
        vec3 p = position; float k = dot(p.xz, vec2(0.35, 0.27));
        p += normal * aMade.z * (sin(uT * 1.7 + k * 2.0) + 0.5 * sin(uT * 3.9 + k * 5.0 + uv.x * 3.0));
        vEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vC; varying vec3 vMade; varying float vLamp; varying vec2 vU; varying vec3 vP; varying vec3 vN; varying vec3 vEye;
      ${NOISE_ONLY} ${PIT_LIGHT}
      void main(){
        vec3 n = normalize(vN); if (dot(n, vEye - vP) < 0.0) n = -n;
        vec3 c = vC; float kind = vMade.x; float r = length(vP.xz); float far = length(vEye - vP);
        float a = cFbm(vP * 0.9); float b = cFbm(vP * 4.0 + 3.0);
        bool cloth = kind > 0.5 && kind < 1.75; bool stone = kind > 2.5;
        if (cloth) {
          // Patches sewn over patches, faded where the dust lies.
          vec2 q = vU / vec2(1.7, 1.35) + 0.02 * sin(vU.yx * 3.0); vec2 id = floor(q); vec2 f = abs(fract(q) - 0.5);
          float h = cHash(vec3(id, 3.0)); float seam = smoothstep(0.475, 0.492, max(f.x, f.y));
          c *= 0.86 + 0.16 * h; c = mix(c, vec3(0.200, 0.120, 0.085), 0.12 + 0.34 * smoothstep(0.4, 0.75, a) + (h > 0.93 ? 0.14 : 0.0));
          c *= 1.0 - 0.3 * seam; c *= 1.0 + 0.2 * (cNoise(vec3(vU * vec2(60.0, 9.0), 1.0)) - 0.5) * smoothstep(34.0, 10.0, far);
          if (kind > 1.2 && cFbm(vec3(vU * 0.8, 8.0)) > 0.76) discard;
        } else if (stone) {
          // Blocks cut by hand, hollowed where people sit and walk, sand blown into every corner.
          float ang = atan(vP.z, vP.x); float along = ang * 22.0; float row = floor(r / 0.98);
          float joint = smoothstep(0.03, 0.012, abs(fract(along / 1.9 + 0.5 * mod(row, 2.0) + 0.3 * cHash(vec3(row, 1.0, 1.0))) - 0.5) * 1.9);
          c *= 0.62 + 0.5 * a + 0.3 * (b - 0.5) + 0.16 * (cHash(vec3(floor(along / 1.9 + 0.5 * mod(row, 2.0)), row, 2.0)) - 0.5);
          c *= 1.0 - 0.45 * joint * smoothstep(40.0, 14.0, far);
          if (n.y > 0.5) c = mix(c, vec3(0.265, 0.165, 0.105), 0.25 + 0.55 * smoothstep(0.4, 0.7, a)); else c *= 0.62;
        } else if (kind < 0.5) {
          float run = cFbm(vec3(vU.x * 5.0, vU.y * 0.8, floor(vC.r * 90.0)));
          c = mix(c, vec3(0.235, 0.098, 0.045), smoothstep(0.42, 0.68, run)); c = mix(c, vec3(0.050, 0.028, 0.02), 0.65 * smoothstep(0.55, 0.75, b));
        } else c *= 0.6 + 0.8 * b;
        if (n.y > 0.5 && !stone) c = mix(c, vec3(0.29, 0.185, 0.12), 0.35 * a);
        // The sky over the mouth, then what the sunlit ring gives back, then sun and lamps.
        float up = cloth ? 0.6 : n.y * 0.5 + 0.5; float inward = max(-dot(n.xz, vP.xz) / max(r, 0.1), cloth ? 0.4 : 0.1);
        vec3 lit = vec3(0.80, 0.60, 0.50) * 0.135 * (0.35 + 0.65 * up) * vMade.y;
        lit += vec3(0.34, 0.2, 0.115) * (stone ? 0.55 : 0.42) * vMade.y * inward * exp(-vP.y * 0.09) * smoothstep(46.0, 14.0, r);
        float sun = sunAt(vP) * vMade.y; float d = abs(dot(n, SUN));
        lit += vec3(3.4, 2.2, 1.3) * sun * (cloth ? 0.42 * d + 0.12 : (stone ? 0.42 : 0.6) * d);
        lit += vec3(1.0, 0.50, 0.19) * vLamp * (cloth ? 1.9 : 2.2);
        gl_FragColor = vec4(dusty(c * lit, vP, vEye), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** The lamps themselves, and the soft light round each in the dust. */
function bulbs(at: THREE.Vector3[]): THREE.Object3D[] {
  const place = (m: THREE.InstancedMesh) => {
    const to = new THREE.Matrix4();
    at.forEach((p, i) => {
      m.setMatrixAt(i, to.makeTranslation(p));
    });
    m.frustumCulled = false;
    return m;
  };
  const glass = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.085, 1),
    new THREE.MeshBasicMaterial({ color: '#ffd59a', toneMapped: false }),
    at.length,
  );
  const halo = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.7, 1.7),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vU; void main(){ vU = uv - 0.5; vec4 v = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); v.xy += position.xy; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 vU; void main(){ float d = length(vU) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.46, 0.15) * 0.34 * pow(max(1.0 - d, 0.0), 2.4), 1.0); }`,
    }),
    at.length,
  );
  halo.renderOrder = 6;
  return [place(glass), place(halo)];
}
