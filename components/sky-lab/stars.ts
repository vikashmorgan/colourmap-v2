/**
 * The stars over their bench, and the great cloud over the table (docs/specs/drive-sky-lab.md): points of
 * light that are wishes, then a constellation in the sign of the theme, then a sphere of triangles.
 */

import * as THREE from 'three';
import { constellation, lot, signOf, type V3 } from '@/lib/art/sky-lab-shapes';
import type { LabLight } from './colour';
import type { Floating } from './floating';

const STAR = `float star(vec2 u){ vec2 d = abs(u * 2.0 - 1.0); float s = pow(pow(d.x, 0.55) + pow(d.y, 0.55), 1.82); return smoothstep(1.0, 0.1, s) + 0.5 * exp(-dot(d, d) * 7.0); }`;
const glowing = {
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
} as const;

export class Stars implements Floating {
  readonly group = new THREE.Group();
  way = 0;
  turn = 0;
  readonly points: THREE.Points;
  readonly lines: THREE.LineSegments;
  private faces: THREE.Mesh;
  private ball: V3[] = [];
  private edges: [number, number][] = [];
  private at: V3[] = [];
  private ways = [1, 0, 0];
  private shown = 0;
  private for = { theme: -1, sky: constellation(0) };

  constructor(light: LabLight) {
    // A sphere of triangles: each corner once, each edge once.
    const ico = new THREE.IcosahedronGeometry(0.95, 1);
    const p = ico.attributes.position;
    const same = new Map<string, number>();
    const corner = (i: number) => {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
      const known = same.get(key);
      if (known !== undefined) return known;
      this.ball.push([p.getX(i), p.getY(i), p.getZ(i)]);
      same.set(key, this.ball.length - 1);
      return this.ball.length - 1;
    };
    const tri: number[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < p.count; i += 3) {
      const abc = [corner(i), corner(i + 1), corner(i + 2)];
      tri.push(...abc);
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ]) {
        const e = [abc[a], abc[b]].sort((x, y) => x - y) as [number, number];
        if (!seen.has(e.join())) this.edges.push(e);
        seen.add(e.join());
      }
    }
    ico.dispose();
    const n = this.ball.length;
    const shared = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(
      THREE.DynamicDrawUsage,
    );

    const dots = new THREE.BufferGeometry();
    dots.setAttribute('position', shared);
    dots.setAttribute(
      'aBig',
      new THREE.Float32BufferAttribute(
        this.ball.map((_, i) => 0.6 + 0.7 * lot(i * 3)),
        1,
      ),
    );
    this.points = new THREE.Points(
      dots,
      new THREE.ShaderMaterial({
        uniforms: { ...light, uHigh: { value: 800 } },
        vertexShader: `attribute float aBig; uniform float uHigh; uniform float uT; varying float vK;
          void main(){ vec4 e = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * e; vK = 0.72 + 0.28 * sin(uT * (0.8 + aBig) + aBig * 40.0);
          gl_PointSize = 0.2 * length(modelMatrix[0].xyz) * aBig * uHigh * projectionMatrix[1][1] * 0.5 / -e.z; }`,
        fragmentShader: `uniform vec3 uA; uniform vec3 uB; varying float vK; ${STAR}
          void main(){ float s = star(gl_PointCoord) * vK; gl_FragColor = vec4(mix(mix(uB, uA, 0.5), vec3(1.0, 0.66, 0.27), 0.72) * s * 0.9, s);
          #include <colorspace_fragment>
          }`,
        ...glowing,
      }),
    );
    const size = new THREE.Vector2();
    this.points.onBeforeRender = (r) => {
      const m = this.points.material as THREE.ShaderMaterial;
      m.uniforms.uHigh.value = r.getDrawingBufferSize(size).y;
      m.uniformsNeedUpdate = true;
    };

    const line = new THREE.BufferGeometry();
    line.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(this.edges.length * 6), 3).setUsage(
        THREE.DynamicDrawUsage,
      ),
    );
    this.lines = new THREE.LineSegments(
      line,
      new THREE.LineBasicMaterial({ color: '#f0b050', opacity: 0, ...glowing }),
    );

    const faces = new THREE.BufferGeometry();
    faces.setAttribute('position', shared);
    faces.setIndex(tri);
    this.faces = new THREE.Mesh(
      faces,
      new THREE.ShaderMaterial({
        uniforms: { ...light, uK: { value: 0 } },
        vertexShader:
          'varying vec3 vP; varying vec3 vE; void main(){ vP = position; vec4 e = modelViewMatrix * vec4(position, 1.0); vE = e.xyz; gl_Position = projectionMatrix * e; }',
        fragmentShader: `uniform vec3 uA; uniform vec3 uB; uniform float uK; uniform float uT; varying vec3 vP; varying vec3 vE;
          void main(){ vec3 n = normalize(cross(dFdx(vE), dFdy(vE))); float k = pow(max(0.0, 1.0 - abs(dot(n, normalize(vE)))), 1.4); float shine = pow(max(0.0, sin(n.x * 5.0 + n.y * 4.0 + uT * 0.5)), 6.0);
          gl_FragColor = vec4(mix(uB, uA, vP.y * 0.5 + 0.5) * (0.03 + 0.15 * k + 0.12 * shine) * uK, 1.0);
          #include <colorspace_fragment>
          }`,
        side: THREE.DoubleSide,
        ...glowing,
      }),
    );
    for (const o of [this.points, this.lines, this.faces]) {
      o.frustumCulled = false;
      this.group.add(o);
    }
  }

  update(t: number, dt: number, theme: number, hand: V3 | null) {
    if (this.for.theme !== theme) this.for = { theme, sky: constellation(theme) };
    const { sky } = this.for;
    this.shown += (this.turn - this.shown) * Math.min(1, dt * 6);
    const k = this.at.length ? 1 - Math.exp(-dt * 2.6) : 1;
    const a = (-this.shown / 8) * Math.PI * 2;
    const spin = (p: V3, by: number): V3 => [
      p[0] * Math.cos(by) + p[2] * Math.sin(by),
      p[1],
      p[2] * Math.cos(by) - p[0] * Math.sin(by),
    ];
    const { position } = this.points.geometry.attributes;
    for (let i = 0; i < this.ball.length; i++) {
      const far = 0.55 + 0.6 * lot(i);
      const own = this.ball[i].map((v) => (v / 0.95) * far) as V3;
      const loose = spin(
        [own[0], own[1] + 0.07 * Math.sin(t * 0.6 + i), own[2]],
        a + t * 0.08 * (0.5 + lot(i + 9)),
      );
      let to = loose;
      if (this.way === 1)
        to =
          i < sky.at.length
            ? spin(sky.at[i], 0.45 * Math.sin(a))
            : (loose.map((v) => v * 1.12) as V3);
      if (this.way === 2) to = spin(this.ball[i], a + t * 0.1);
      if (hand) {
        const near = 0.45 * Math.exp(-3 * ((to[0] - hand[0]) ** 2 + (to[1] - hand[1]) ** 2));
        to = to.map((v, j) => v + (hand[j] - v) * near) as V3;
      }
      const was = this.at[i] ?? to;
      // Turning goes at once; only a new shape takes its time.
      this.at[i] = was.map((v, j) => v + (to[j] - v) * k) as V3;
      position.setXYZ(i, ...this.at[i]);
    }
    position.needsUpdate = true;

    this.ways = this.ways.map((v, i) => v + ((i === this.way ? 1 : 0) - v) * k);
    const joined = this.way === 2 ? this.edges : this.way === 1 ? sky.lines : [];
    const ends = this.lines.geometry.attributes.position;
    joined.forEach(([p, q], i) => {
      ends.setXYZ(i * 2, ...this.at[p]);
      ends.setXYZ(i * 2 + 1, ...this.at[q]);
    });
    ends.needsUpdate = true;
    this.lines.geometry.setDrawRange(0, joined.length * 2);
    (this.lines.material as THREE.LineBasicMaterial).opacity =
      this.way === 1 ? 0.75 * this.ways[1] ** 3 : 0.5 * this.ways[2] ** 2;
    (this.faces.material as THREE.ShaderMaterial).uniforms.uK.value = this.ways[2] ** 2;
    this.faces.visible = this.ways[2] > 0.02;
  }
}

/** The theme of the day as a great cloud of light under the open eye of the roof. */
export class Cloud {
  readonly points: THREE.Points;
  private from: THREE.BufferAttribute;
  private to: THREE.BufferAttribute;
  private k: THREE.IUniform<number> = { value: 1 };

  constructor(
    light: LabLight,
    private theme: number,
    private readonly many: number,
  ) {
    const g = new THREE.BufferGeometry();
    this.from = new THREE.BufferAttribute(new Float32Array(many * 3), 3);
    this.to = new THREE.BufferAttribute(new Float32Array(many * 3), 3);
    this.fill(this.to, theme);
    this.fill(this.from, theme);
    g.setAttribute('position', this.to);
    g.setAttribute('aFrom', this.from);
    g.setAttribute(
      'aLot',
      new THREE.Float32BufferAttribute(
        Array.from({ length: many }, (_, i) => lot(i * 1.37)),
        1,
      ),
    );
    this.points = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...light, uK: this.k, uHigh: { value: 800 } },
        vertexShader: `attribute vec3 aFrom; attribute float aLot; uniform float uK; uniform float uT; uniform float uHigh; varying float vL; varying float vY;
          void main(){ float k = smoothstep(0.0, 1.0, clamp(uK * 1.7 - aLot * 0.7, 0.0, 1.0)); vec3 p = mix(aFrom, position, k);
          // On the way it opens into a turning ring.
          float a = aLot * 44.0 + uT * 0.3; p = mix(p, vec3(cos(a) * 1.35, sin(aLot * 90.0) * 0.16, sin(a) * 1.35), 0.8 * sin(k * 3.1416));
          p += 0.02 * vec3(sin(uT * 0.9 + aLot * 50.0), cos(uT * 0.7 + aLot * 70.0), sin(uT * 0.6 + aLot * 30.0)); vL = aLot; vY = p.y;
          vec4 e = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * e; gl_PointSize = (0.018 + 0.03 * aLot * aLot * aLot) * length(modelMatrix[0].xyz) * uHigh * projectionMatrix[1][1] * 0.5 / -e.z; }`,
        fragmentShader: `uniform vec3 uA; uniform vec3 uB; uniform float uT; varying float vL; varying float vY;
          void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float s = smoothstep(1.0, 0.1, d) * (0.5 + 0.5 * sin(uT * (1.0 + vL * 2.0) + vL * 90.0) * 0.6 + 0.2);
          gl_FragColor = vec4(mix(mix(uB, uA, clamp(vY * 0.5 + 0.5, 0.0, 1.0)), vec3(1.0, 0.8, 0.5), 0.1 + 0.4 * vL) * s * 0.26, 1.0);
          #include <colorspace_fragment>
          }`,
        ...glowing,
      }),
    );
    this.points.frustumCulled = false;
    const size = new THREE.Vector2();
    this.points.onBeforeRender = (r) => {
      const m = this.points.material as THREE.ShaderMaterial;
      m.uniforms.uHigh.value = r.getDrawingBufferSize(size).y;
      m.uniformsNeedUpdate = true;
    };
  }

  /** Grains on and in the drops of a sign, more in the larger ones. */
  private fill(into: THREE.BufferAttribute, theme: number) {
    const drops = signOf(theme);
    const all = drops.reduce((s, d) => s + d[2] ** 2, 0);
    let i = 0;
    drops.forEach(([x, y, r], nr) => {
      const end =
        nr === drops.length - 1
          ? this.many
          : Math.min(this.many, i + Math.round((this.many * r * r) / all));
      for (; i < end; i++) {
        const up = lot(i * 2.3) * 2 - 1;
        const a = lot(i * 5.9) * Math.PI * 2;
        const far = r * (0.55 + 0.6 * Math.cbrt(lot(i * 3.1)));
        const flat = Math.sqrt(1 - up * up) * far;
        into.setXYZ(i, x + Math.cos(a) * flat, y + up * far, Math.sin(a) * flat * 1.5);
      }
    });
    into.needsUpdate = true;
  }

  show(theme: number) {
    if (theme === this.theme) return;
    this.fill(this.from, this.theme);
    this.fill(this.to, theme);
    this.theme = theme;
    this.k.value = 0;
  }
  update(t: number, dt: number) {
    this.k.value = Math.min(1, this.k.value + dt / 2.6);
    this.points.rotation.y = 0.55 * Math.sin(t * 0.16);
  }
}
