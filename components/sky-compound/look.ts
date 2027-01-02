/**
 * How everything that shines in the compound looks (docs/specs/drive-sky-compound.md, "The visual
 * language"): bubbles and tiles as on the page that understands you. Soft colours that run into each
 * other, a lit edge, one soft reflection, a little grain, and a wide glow that melts into the next one's.
 * One set of shapes, drawn three times: its glow behind, itself, and its mirror in the floor.
 */

import * as THREE from 'three';
import type { V3 } from '@/lib/art/sky-lab-shapes';
import { CREAM, CREAM_UNDER, HUES, INK } from '@/lib/art/sky-language';

/** A colour as it is on a page: what shines here is not lit by anything, so nothing is done to it. */
const page = (hex: string) =>
  `vec3(${[1, 3, 5].map((i) => (Number.parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)).join(', ')})`;
export const LOOK = `
  vec3 hueAt(float u){ float x = fract(u) * ${HUES.length}.0; ${HUES.map(
    (h, i) =>
      `if (x < ${i + 1}.0) return mix(${page(h)}, ${page(HUES[(i + 1) % HUES.length])}, x - ${i}.0);`,
  ).join(' ')} return ${page(HUES[0])}; }
  float speck(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  vec3 grained(vec3 c, float much){ vec2 p = floor(gl_FragCoord.xy); return mix(c, vec3(step(0.5, speck(p))), speck(p + 71.0) * much); }`;

/** The sheet of letters: so many across and down, each as large as this (px). */
export const SHEET = { cols: 4, rows: 10, w: 512, h: 310 } as const;

export interface Shine {
  at: V3;
  yaw: number;
  /** Leaning back: a quarter turn lies flat and looks up. */
  lean?: number;
  roll?: number;
  w: number;
  h: number;
  /** 0 a tile, 1 a bubble. */
  round: number;
  /** Its colour, from warm (0) to cool (1). */
  u: number;
  /** About 0.13 is gone out, 0.88 as it is, 1.13 chosen. */
  lit: number;
  /** 0 is not there at all. */
  seen: number;
  /** The mark of what you chose. */
  star?: boolean;
  /** Which letters are on it, or -1. */
  cell?: number;
}

const { cols, rows, w: W, h: H } = SHEET;
const VERTEX = `attribute vec4 aSize; attribute vec4 aHow; attribute float aCell; varying vec2 vP; varying vec4 vSize; varying vec4 vHow; varying float vCell; varying float vFront; uniform float uGlow;`;
const SHAPE = `
  float shape(vec2 p){ float r = min(vSize.x, vSize.y) * mix(0.17, 0.5, vSize.z); vec2 q = abs(p) - vSize.xy * 0.5 + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  float star(vec2 p, float s){ vec2 q = sqrt(abs(p) / s); return 1.0 - q.x - q.y; }`;

const body = (map: THREE.IUniform, mirror: boolean) =>
  new THREE.ShaderMaterial({
    uniforms: { uMap: map, uGlow: { value: 0 } },
    vertexShader: `${VERTEX} void main(){ vSize = aSize; vHow = aHow; vCell = aCell; vP = position.xy * aSize.xy * 1.02; vec4 w = modelMatrix * instanceMatrix * vec4(vP, 0.0, 1.0); ${mirror ? 'w.y = -w.y;' : ''} gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vP; varying vec4 vSize; varying vec4 vHow; varying float vCell; ${LOOK} ${SHAPE}
      void main(){ float seen = vHow.y; if (seen < 0.01) discard; float d = shape(vP); float px = max(fwidth(d), 0.0005); if (d > px) discard;
        float lit = vHow.x; float out1 = lit < 0.3 ? 1.0 - lit / 0.3 : 0.0; vec2 u = vP / vSize.xy; float small = min(vSize.x, vSize.y);
        vec3 c = mix(hueAt(vSize.w + 0.07), hueAt(vSize.w), u.y + 0.5);
        vec3 hi = mix(c, vec3(1.0, 0.925, 0.81), 0.5);
        c = mix(c, hi, 0.5 * smoothstep(-0.19, 0.0, d / small));
        vec2 g = vP - vec2(-vSize.x, vSize.y) * 0.5 * mix(vec2(0.68, 0.72), vec2(0.44, 0.6), vSize.z); g = mat2(0.814, -0.581, 0.581, 0.814) * g; g.y /= 0.46;
        c = mix(c, vec3(1.0, 0.94, 0.84), 0.72 * pow(max(0.0, 1.0 - length(g) / (small * 0.2)), 1.3) * (1.0 - out1));
        c *= lit; c = mix(c, c + hueAt(vSize.w) * 0.2, out1 * smoothstep(1.5 * px + 0.012, 0.0, abs(d + 0.008)));
        c = grained(min(c, 1.0), 0.13);
        vec3 ink = mix(${page(INK)}, ${page(CREAM)}, smoothstep(${(CREAM_UNDER + 0.03).toFixed(2)}, ${(CREAM_UNDER - 0.03).toFixed(2)}, lit));
        if (vCell > -0.5) { float n = floor(vCell + 0.5); vec2 cell = vec2(mod(n, ${cols}.0), floor((n + 0.5) / ${cols}.0)); vec2 f = vec2(u.x + 0.5, 0.5 - u.y * vSize.y / vSize.x * ${(W / H).toFixed(4)});
          if (f.y > 0.01 && f.y < 0.99) c = mix(c, ink, texture2D(uMap, vec2((cell.x + f.x) / ${cols}.0, 1.0 - (cell.y + f.y) / ${rows}.0)).a); }
        if (vHow.z > 0.01) { float s = small * 0.085; vec2 at = mix(vSize.xy * 0.5 - small * 0.17, vec2(0.0, vSize.y * 0.38), vSize.z); if (vCell < -0.5) { at = vec2(0.0); s = small * 0.3; } float e = star(vP - at, s); c = mix(c, ink, smoothstep(0.0, max(fwidth(e), 0.001), e) * vHow.z); }
        gl_FragColor = vec4(c, smoothstep(px, -px * 0.2, d) * seen * ${mirror ? '0.16 * smoothstep(-0.1, 0.25, vHow.w)' : '1.0'});
      }`,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: !mirror,
  });

const glow = (mirror: boolean, before: number) =>
  new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: 1 } },
    vertexShader: `${VERTEX} varying float vFar; void main(){ vSize = aSize; vHow = aHow; vFar = 0.62 * min(aSize.x, aSize.y) + 0.24; vP = position.xy * (aSize.xy + 2.0 * vFar); vec4 w = modelMatrix * instanceMatrix * vec4(vP, 0.0, 1.0); ${mirror ? 'w.y = -w.y;' : ''} vec4 e = viewMatrix * w; gl_Position = projectionMatrix * e;
      // Light is in the air before things, so no wall cuts it off.
      vec4 near = projectionMatrix * vec4(e.xyz * max(0.1, 1.0 - ${before.toFixed(2)} / length(e.xyz)), 1.0); gl_Position.z = near.z / near.w * gl_Position.w; }`,
    fragmentShader: `uniform float uGlow; varying vec2 vP; varying vec4 vSize; varying vec4 vHow; varying float vFar; ${LOOK} ${SHAPE}
      void main(){ float d = max(shape(vP), 0.0); float k = max(0.0, 1.0 - d / vFar); k = k * k * (3.0 - 2.0 * k) * k; float a = k * ${mirror ? '0.3' : '0.42'} * pow(min(vHow.x, 1.15), 1.6) * vHow.y * uGlow; if (a < 0.003) discard;
        gl_FragColor = vec4(hueAt(vSize.w + 0.03) * a * (0.94 + 0.12 * speck(floor(gl_FragCoord.xy))), 1.0); }`,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

/** Many shapes that shine, in one drawing each for glow, body and mirror. */
export class Shining {
  readonly group = new THREE.Group();
  private size: THREE.InstancedBufferAttribute;
  private how: THREE.InstancedBufferAttribute;
  private cell: THREE.InstancedBufferAttribute;
  private meshes: THREE.InstancedMesh[] = [];
  private glows: THREE.ShaderMaterial[] = [];

  constructor(
    readonly most: number,
    map: THREE.Texture | null = null,
    mirrored = true,
    /** How far before its shape the glow lies in the air (m), so that no wall close behind cuts it off. */
    before = 2.6,
  ) {
    const g = new THREE.PlaneGeometry(1, 1);
    const many = (n: number) =>
      new THREE.InstancedBufferAttribute(new Float32Array(most * n), n).setUsage(
        THREE.DynamicDrawUsage,
      ) as THREE.InstancedBufferAttribute;
    [this.size, this.how, this.cell] = [many(4), many(4), many(1)];
    g.setAttribute('aSize', this.size);
    g.setAttribute('aHow', this.how);
    g.setAttribute('aCell', this.cell);
    const place = many(16);
    const uMap = { value: map };
    const put = (m: THREE.ShaderMaterial, order: number) => {
      const mesh = new THREE.InstancedMesh(g, m, most);
      mesh.instanceMatrix = place;
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      mesh.count = 0;
      this.meshes.push(mesh);
      this.group.add(mesh);
    };
    this.glows = mirrored ? [glow(true, before), glow(false, before)] : [glow(false, before)];
    if (mirrored) {
      put(this.glows[0], 1);
      put(body(uMap, true), 2);
    }
    put(this.glows[this.glows.length - 1], 3);
    put(body(uMap, false), 4);
  }

  /** How far all of it glows: 1 is as on the page. */
  set glow(much: number) {
    for (const m of this.glows) m.uniforms.uGlow.value = much;
  }
  get count(): number {
    return this.meshes[0].count;
  }

  draw(all: readonly Shine[]) {
    const n = Math.min(all.length, this.most);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler(0, 0, 0, 'YXZ');
    const [p, one] = [new THREE.Vector3(), new THREE.Vector3(1, 1, 1)];
    for (let i = 0; i < n; i++) {
      const s = all[i];
      q.setFromEuler(e.set(-(s.lean ?? 0), s.yaw, s.roll ?? 0));
      this.meshes[0].setMatrixAt(i, m.compose(p.set(...s.at), q, one));
      this.size.setXYZW(i, s.w, s.h, s.round, ((s.u % 1) + 1) % 1);
      this.how.setXYZW(i, s.lit, s.seen, s.star ? 1 : 0, s.at[1]);
      this.cell.setX(i, s.cell ?? -1);
    }
    for (const mesh of this.meshes) mesh.count = n;
    this.meshes[0].instanceMatrix.needsUpdate = true;
    for (const a of [this.size, this.how, this.cell]) a.needsUpdate = true;
  }
}
