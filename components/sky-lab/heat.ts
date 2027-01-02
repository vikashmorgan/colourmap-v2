/**
 * Ink and bodies of heat in the air (docs/specs/drive-sky-lab.md): rounded limbs that melt into each
 * other, cool at the rim and warm inside. Worked out at each point of the picture, within a box, so
 * it costs nothing where it is not.
 */

import * as THREE from 'three';
import { bodies, ink, LIMBS, type Limb, type V3 } from '@/lib/art/sky-lab-shapes';
import { HEAT, type LabLight } from './colour';
import type { Floating } from './floating';

const MOST = { ink: 20, bodies: 3 * LIMBS } as const;
const BOX: V3 = [1.3, 1.2, 0.75];
/** How softly two of them melt into one (m). */
const MELT = { ink: 0.055, bodies: 0.032 } as const;

const skin = (kind: 'ink' | 'bodies', light: LabLight, steps: number) =>
  new THREE.ShaderMaterial({
    uniforms: {
      ...light,
      uFrom: { value: Array.from({ length: MOST[kind] }, () => new THREE.Vector4()) },
      uTo: { value: Array.from({ length: MOST[kind] }, () => new THREE.Vector4()) },
      uEye: { value: new THREE.Vector3() },
    },
    vertexShader:
      'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec4 uFrom[${MOST[kind]}]; uniform vec4 uTo[${MOST[kind]}]; uniform vec3 uEye; uniform vec3 uA; uniform vec3 uB; uniform float uT; varying vec3 vP;
      ${HEAT}
      float warm; vec3 way;
      // How far the nearest of them is, and on the way how warm it is there and which way is out.
      float field(vec3 p){ float f = 0.0; warm = 0.0; way = vec3(0.0);
        for (int i = 0; i < ${MOST[kind]}; i++) { if (uFrom[i].w < 0.001) continue;
          vec3 a = uFrom[i].xyz; vec3 ba = uTo[i].xyz - a; vec3 pa = p - a; float h = clamp(dot(pa, ba) / (dot(ba, ba) + 0.00001), 0.0, 1.0);
          vec3 d = pa - ba * h; float l = length(d); float w = exp(-(l - uFrom[i].w) / ${MELT[kind]}); f += w; warm += w * uTo[i].w; way += w * d / (l + 0.0001); }
        warm /= max(f, 0.000001); return -${MELT[kind]} * log(max(f, 0.000001)); }
      void main(){ vec3 ray = normalize(vP - uEye); vec3 inv = 1.0 / ray; vec3 box = vec3(${BOX.join(', ')});
        vec3 t1 = (-box - uEye) * inv; vec3 t2 = (box - uEye) * inv; vec3 lo = min(t1, t2);
        float t = max(max(lo.x, max(lo.y, lo.z)), 0.0); float end = length(vP - uEye); float least = 9.0; float hot = 0.0; bool hit = false;
        for (int i = 0; i < ${steps}; i++) { float d = field(uEye + ray * t); if (d < least) { least = d; hot = warm; } if (d < 0.004) { hit = true; break; } t += d * 0.95; if (t > end) break; }
        // The air round them carries their warmth.
        float aura = exp(-max(least, 0.0) * 10.0) * 0.2; vec3 air = mix(heat(hot), uB, 0.5) * aura;
        vec3 edge = (box - abs(vP)) / 0.2; air *= hit ? 1.0 : smoothstep(0.0, 1.0, least < 0.3 ? 1.0 : 0.0);
        vec3 c = air; float a = 0.0;
        if (hit) { vec3 n = normalize(way); float face = clamp(dot(n, -ray), 0.0, 1.0); float x = mix(0.16, warm, smoothstep(0.12, 0.85, face)) + 0.1 * (n.y * 0.6 + n.x * 0.35);
          // Lumps of heat rise through it all the time.
          vec3 p = uEye + ray * t; x += 0.15 * face * sin(p.y * 10.0 - uT * 1.5 + 1.6 * sin(p.x * 8.0 + uT * 0.3)) * sin(p.x * 9.0 + p.z * 6.0 + 1.0);
          c = heat(clamp(x, 0.0, 1.0)); c = c * (0.62 + 0.5 * face) + vec3(0.5, 0.62, 1.0) * pow(1.0 - face, 3.0) * 0.35; a = 1.0; }
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });

export class Heat implements Floating {
  readonly group = new THREE.Group();
  readonly mesh: THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>;
  way = 0;
  turn = 0;
  limbs: Limb[] = [];
  private shown = 0;
  private warm = 0;
  private touch = 0;
  private hand: V3 = [0, 0, 0];

  constructor(
    private readonly kind: 'ink' | 'bodies',
    light: LabLight,
    fine: boolean,
  ) {
    const box = new THREE.BoxGeometry(...(BOX.map((v) => v * 2) as V3));
    this.mesh = new THREE.Mesh(box, skin(kind, light, fine ? 34 : 22));
    const eye = new THREE.Vector3();
    this.mesh.onBeforeRender = (_r, _s, camera) => {
      eye.setFromMatrixPosition(camera.matrixWorld);
      this.mesh.worldToLocal(eye);
      this.mesh.material.uniforms.uEye.value.copy(eye);
      this.mesh.material.uniformsNeedUpdate = true;
    };
    this.group.add(this.mesh);
  }

  update(t: number, dt: number, theme: number, hand: V3 | null) {
    this.shown += (this.turn - this.shown) * Math.min(1, dt * 6);
    // It sways with your push and comes back: a blot has one front.
    const a = 0.5 * Math.sin((this.shown / 8) * Math.PI * 2);
    this.warm += ((hand ? 1 : 0) - this.warm) * Math.min(1, dt * (hand ? 1.6 : 0.3));
    this.touch += ((hand ? 1 : 0) - this.touch) * Math.min(1, dt * 5);
    if (hand) this.hand = hand;
    const all = (reach: V3 | null) =>
      this.kind === 'ink'
        ? ink(this.way, theme, t, this.warm, reach)
        : bodies(this.way, theme, t, 0.9 + 0.1 * this.warm, reach);
    const want = all(null);
    const held = this.touch > 0.01 ? all(this.hand) : want;
    const k = this.limbs.length ? 1 - Math.exp(-dt * 7) : 1;
    const { uFrom, uTo } = this.mesh.material.uniforms;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    for (let i = 0; i < MOST[this.kind]; i++) {
      const w = want[i];
      const h = held[i];
      const was = this.limbs[i];
      // One more than before grows out of the one before it.
      const from = was ?? { ...(w ?? { a: [0, 0, 0], b: [0, 0, 0], warm: 0 }), r: 0 };
      const go = (x: number, y: number, z: number) => x + (y + (z - y) * this.touch - x) * k;
      const n: Limb = w
        ? {
            a: from.a.map((v, j) => go(v, w.a[j], h.a[j])) as V3,
            b: from.b.map((v, j) => go(v, w.b[j], h.b[j])) as V3,
            r: go(from.r, w.r, h.r),
            warm: go(from.warm, w.warm, h.warm),
          }
        : { ...(from as Limb), r: from.r * (1 - k) };
      this.limbs[i] = n;
      (uFrom.value[i] as THREE.Vector4).set(
        n.a[0] * c + n.a[2] * s,
        n.a[1],
        n.a[2] * c - n.a[0] * s,
        n.r,
      );
      (uTo.value[i] as THREE.Vector4).set(
        n.b[0] * c + n.b[2] * s,
        n.b[1],
        n.b[2] * c - n.b[0] * s,
        n.warm,
      );
    }
  }
}
