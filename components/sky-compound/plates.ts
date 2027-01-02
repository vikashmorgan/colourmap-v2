/**
 * Plates of dark glass that float, with letters on them (docs/specs/drive-sky-compound.md): one mesh and
 * one sheet of letters for all. The cards on a wall are plates, and so is every model on a table.
 */

import * as THREE from 'three';
import { family, wrap } from '@/components/sky-lab/notes';
import type { V3 } from '@/lib/art/sky-lab-shapes';

/** The sheet of letters: so many across and down, each as large as this (px). */
const [COLS, ROWS, W, H] = [4, 10, 512, 310];
export const MOST_PLATES = 64;

export interface Shown {
  at: V3;
  yaw: number;
  w: number;
  h: number;
  text: string;
  /** A small word over it. */
  over?: string;
  colour: string;
  lit: number;
  /** 0 is not there at all. */
  seen: number;
}

/** As large as the words let it be, in the middle. */
export function write(c: CanvasRenderingContext2D, x: number, y: number, s: Shown) {
  // A plate that is not as high as the sheet's own shape keeps its letters round.
  const tall = Math.min(1, (s.h / s.w) * (W / H));
  const high = H * tall;
  const serif = family('--font-serif', 'Georgia, serif');
  c.save();
  c.translate(x, y + (H - high) / 2);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#ffffff';
  const head = s.over ? 44 : 0;
  if (s.over) {
    c.font = `600 26px ${serif}`;
    c.globalAlpha = 0.72;
    c.fillText(s.over, W / 2, 40);
    c.globalAlpha = 1;
  }
  let lines: string[] = [];
  let size = 92;
  for (; size > 24; size -= 4) {
    c.font = `600 ${size}px ${serif}`;
    const fits = (t: string) => c.measureText(t).width < W - 56;
    lines = wrap(s.text, fits);
    if (lines.length * size * 1.14 < high - head - 32 && lines.every(fits)) break;
  }
  const from = head + (high - head) / 2 - ((lines.length - 1) * size * 1.14) / 2;
  lines.forEach((l, i) => {
    c.fillText(l, W / 2, from + i * size * 1.14);
  });
  c.restore();
}

const skin = (map: THREE.Texture) =>
  new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map } },
    vertexShader: `attribute vec2 aSize; attribute vec3 aColour; attribute vec3 aHow; varying vec2 vP; varying vec2 vSize; varying vec3 vC; varying vec3 vHow; varying vec2 vU;
      void main(){ vSize = aSize; vC = aColour; vHow = aHow; vU = position.xy; vec3 p = vec3(position.xy * aSize, 0.0); vP = p.xy; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vP; varying vec2 vSize; varying vec3 vC; varying vec3 vHow; varying vec2 vU;
      void main(){ if (vHow.y < 0.01) discard; float r = min(0.11, 0.3 * min(vSize.x, vSize.y)); vec2 q = abs(vP) - vSize * 0.5 + r; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
        float px = fwidth(d); if (d > px) discard; float line = smoothstep(0.011 + px, 0.011, abs(d + 0.012)); float in1 = smoothstep(px, 0.0, d);
        vec3 c = mix(vec3(0.012, 0.008, 0.016), vC * vC, vHow.x * (0.75 + 0.5 * vU.y)); c += vC * vC * exp(d * 16.0) * 0.16;
        float a = 0.86;
        if (vHow.z > -0.5) { float n = floor(vHow.z + 0.5); vec2 cell = vec2(mod(n, ${COLS}.0), floor((n + 0.5) / ${COLS}.0)); vec2 f = vec2(vU.x + 0.5, 0.5 - vU.y * min(1.0, vSize.y / vSize.x * ${(W / H).toFixed(4)}));
          float ink = texture2D(uMap, vec2((cell.x + f.x) / ${COLS}.0, 1.0 - (cell.y + f.y) / ${ROWS}.0)).a; c = mix(c, mix(vec3(1.0, 0.9, 0.74), vC, 0.16), ink); }
        c = mix(c, vC, line * 0.85); gl_FragColor = vec4(c, max(a, line) * in1 * vHow.y);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    side: THREE.DoubleSide,
  });

export class Plates {
  readonly mesh: THREE.InstancedMesh;
  /** What is where, as last drawn. */
  now: Shown[] = [];
  private to: Shown[] = [];
  private sheet = document.createElement('canvas');
  private map: THREE.CanvasTexture;
  private cells: string[] = [];
  private size: THREE.InstancedBufferAttribute;
  private colour: THREE.InstancedBufferAttribute;
  private how: THREE.InstancedBufferAttribute;

  constructor() {
    [this.sheet.width, this.sheet.height] = [COLS * W, ROWS * H];
    this.map = new THREE.CanvasTexture(this.sheet);
    this.map.anisotropy = 4;
    const g = new THREE.PlaneGeometry(1, 1);
    const many = (n: number) =>
      new THREE.InstancedBufferAttribute(new Float32Array(MOST_PLATES * n), n).setUsage(
        THREE.DynamicDrawUsage,
      ) as THREE.InstancedBufferAttribute;
    [this.size, this.colour, this.how] = [many(2), many(3), many(3)];
    g.setAttribute('aSize', this.size);
    g.setAttribute('aColour', this.colour);
    g.setAttribute('aHow', this.how);
    this.mesh = new THREE.InstancedMesh(g, skin(this.map), MOST_PLATES);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    const letters = family('--font-serif', 'serif');
    const again = () => {
      this.cells = [];
      this.set(this.to);
    };
    void document.fonts?.load(`600 40px ${letters}`).then(again, again);
  }

  /** What should be where. `at once` without flying there: for something that is new. */
  set(to: Shown[], atOnce = false) {
    this.to = to.slice(0, MOST_PLATES);
    if (atOnce) this.now = this.to.map((s) => ({ ...s, at: [...s.at] }));
    const c = this.sheet.getContext('2d');
    let changed = false;
    this.to
      .filter((s) => s.text)
      .slice(0, COLS * ROWS)
      .forEach((s, i) => {
        const key = `${s.text}|${s.over}|${(s.h / s.w).toFixed(2)}`;
        if (this.cells[i] === key) return;
        this.cells[i] = key;
        changed = true;
        if (!c) return;
        const [x, y] = [(i % COLS) * W, Math.floor(i / COLS) * H];
        c.clearRect(x, y, W, H);
        write(c, x, y, s);
      });
    if (changed) this.map.needsUpdate = true;
  }

  update(dt: number) {
    const k = 1 - Math.exp(-dt * 7);
    const go = (a: number, b: number) => a + (b - a) * k;
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    let cell = 0;
    this.now = this.to.map((to, i) => {
      const was = this.now[i] ?? { ...to, seen: 0 };
      // What was nowhere comes up where it belongs.
      const at = was.seen < 0.02 ? to.at : (was.at.map((v, j) => go(v, to.at[j])) as V3);
      const turn = Math.atan2(Math.sin(to.yaw - was.yaw), Math.cos(to.yaw - was.yaw));
      const n = {
        ...to,
        at,
        yaw: was.yaw + turn * k,
        w: go(was.w, to.w),
        h: go(was.h, to.h),
        lit: go(was.lit, to.lit),
        seen: go(was.seen, to.seen),
      };
      this.mesh.setMatrixAt(i, m.makeRotationY(n.yaw).setPosition(...n.at));
      this.size.setXY(i, n.w, n.h);
      c.set(n.colour);
      this.colour.setXYZ(i, c.r, c.g, c.b);
      this.how.setXYZ(i, n.lit, n.seen, n.text && cell < COLS * ROWS ? cell++ : -1);
      return n;
    });
    this.mesh.count = this.now.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    for (const a of [this.size, this.colour, this.how]) a.needsUpdate = true;
  }

  /** The nearest plate on this line of sight, or -1. */
  hit(ray: THREE.Ray): number {
    let [best, far] = [-1, Number.POSITIVE_INFINITY];
    this.now.forEach((s, i) => {
      if (s.seen < 0.3) return;
      const back = new THREE.Matrix4()
        .makeRotationY(s.yaw)
        .setPosition(...s.at)
        .invert();
      const o = ray.origin.clone().applyMatrix4(back);
      const d = ray.direction.clone().transformDirection(back);
      const t = -o.z / d.z;
      if (!(t > 0) || t > far) return;
      if (Math.abs(o.x + d.x * t) > s.w / 2 || Math.abs(o.y + d.y * t) > s.h / 2) return;
      [best, far] = [i, t];
    });
    return best;
  }

  dispose() {
    this.map.dispose();
  }
}
