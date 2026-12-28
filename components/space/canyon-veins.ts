/**
 * Veins of ore in the mine's rock that flare up as you pass (docs/specs/drive-canyon-race.md, "What
 * you feel in the mine"). They are most of what you see in the dark passage. Where they run and how
 * they glow is lib/art/space-canyon-dark.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { VEINS, type Vein } from '@/lib/art/space-canyon-dark';
import { besideCanyon, canyonProfile, inCave, SPLITS } from '@/lib/art/space-canyon-land';
import { vaultAt } from './canyon-land';
import { AIR, AIR_GLSL } from './mars-air';
import { chance } from './mars-land';

const V3 = THREE.Vector3;
/** How far before the rock it lies, so no corner of the wall covers it (m). */
const OUT = 1.3;
const lerp = THREE.MathUtils.lerp;

interface Dot {
  p: THREE.Vector3;
  /** Into the cave, away from the rock. */
  n: THREE.Vector3;
  s: number;
}

/** A jagged line up the wall, with its forks. */
function lines(v: Vein): { dots: Dot[]; wide: number }[] {
  const r = chance(6000 + v.seed);
  const on = (s: number, u: number): Dot => {
    const p = new V3(...vaultAt(s, v.side * u));
    const [x, z] = besideCanyon(s, 0);
    const n = new V3(x - p.x, canyonProfile(s, 0) + 14 - p.y, z - p.z).normalize();
    return { p: p.addScaledVector(n, OUT), n, s };
  };
  const path = (s0: number, u0: number, s1: number, u1: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const k = i / steps;
      const jag = i && i < steps ? 1 : 0;
      return on(
        lerp(s0, s1, k) + jag * 5 * (r() - 0.5),
        Math.max(0.02, Math.min(0.97, lerp(u0, u1, k) + jag * 0.07 * (r() - 0.5))),
      );
    });
  const main = path(v.s, v.low, v.s + v.long, v.high, 9);
  const out = [{ dots: main, wide: v.wide }];
  for (let i = 0; i < 3; i++) {
    const k = 0.2 + 0.25 * i + 0.1 * r();
    const [s, u] = [v.s + v.long * k, lerp(v.low, v.high, k)];
    const way = i % 2 ? 1 : -1;
    out.push({
      dots: path(s, u, s + 7 + 9 * r(), u + way * (0.1 + 0.12 * r()), 4),
      wide: v.wide * 0.6,
    });
  }
  return out;
}

/** The pillars that stand in the dark have one running round them. */
function rings(): { dots: Dot[]; wide: number }[] {
  return SPLITS.filter((p) => p.from > 4400 && inCave(p.from) > 0).flatMap((p) =>
    [0, 1, 2].map((k) => ({
      wide: 1.3,
      dots: Array.from({ length: 13 }, (_, i): Dot => {
        const a = Math.PI * (0.6 + (i / 12) * 1.7) + k * 0.6;
        const s = (p.from + p.to) / 2;
        const far = p.half + 1.6;
        const [x, z] = besideCanyon(s + Math.cos(a) * far, p.off + Math.sin(a) * far);
        const [mx, mz] = besideCanyon(s, p.off);
        const n = new V3(x - mx, 0, z - mz).normalize();
        return { p: new V3(x, canyonProfile(s, p.off) + 3 + 7 * k + i * 0.85, z), n, s };
      }),
    })),
  );
}

export interface VeinsView {
  mesh: THREE.Mesh;
  /** `you` is how far along the loop you are. */
  update(you: number): void;
}

export function veinsView(): VeinsView {
  const pos: number[] = [];
  const look: number[] = [];
  const index: number[] = [];
  const add = ({ dots, wide }: { dots: Dot[]; wide: number }, seed: number) => {
    const from = pos.length / 3;
    dots.forEach((d, i) => {
      const [a, b] = [dots[Math.max(0, i - 1)], dots[Math.min(dots.length - 1, i + 1)]];
      const k = i / (dots.length - 1);
      const side = b.p.clone().sub(a.p).cross(d.n).normalize();
      // Its light falls on the rock beside it, so the band is much wider than the ore.
      const w = 2.6 * wide * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, k * 0.9 + 0.1)));
      for (const e of [-1, 1]) {
        const p = d.p.clone().addScaledVector(side, e * w);
        pos.push(p.x, p.y, p.z);
        look.push(e, k, d.s, seed);
      }
      if (i) index.push(...[-2, -1, 0, -1, 1, 0].map((q) => from + i * 2 + q));
    });
  };
  VEINS.forEach((v) => {
    for (const l of lines(v)) add(l, (v.seed * 0.618) % 1);
  });
  rings().forEach((l, i) => {
    add(l, i / 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aLook', new THREE.Float32BufferAttribute(look, 4));
  g.setIndex(index);
  const you = { value: 0 };
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uYou: you },
      vertexShader:
        'attribute vec4 aLook; varying vec4 vL; varying vec3 vP; void main(){ vL = aLook; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec4 vL; varying vec3 vP; uniform float uYou; ${AIR_GLSL}
        void main(){
          float x = abs(vL.x + 0.35 * (airNoise(vP.xz * 0.9 + vP.y) - 0.5));
          float ahead = vL.z - uYou;
          // The same as veinGlow in lib/art/space-canyon-dark.ts.
          float q = (ahead - 22.0) / (ahead > 22.0 ? 46.0 : 30.0);
          float on = 0.1 + 0.9 * exp(-q * q);
          // Sparks of light run up it.
          float run = pow(0.5 + 0.5 * sin(vL.y * 9.0 - uAirT * 3.2 + vL.w * 6.28), 4.0);
          float grain = 0.45 + 0.9 * airNoise(vP.xz * 1.7 + vP.y * 1.3);
          float core = smoothstep(0.20, 0.03, x) * grain;
          float glow = pow(max(0.0, 1.0 - x), 3.0) * 0.30;
          float ends = smoothstep(0.0, 0.06, vL.y) * smoothstep(1.0, 0.86, vL.y);
          vec3 c = mix(vec3(1.0, 0.36, 0.07), vec3(1.0, 0.80, 0.38), core * on);
          float a = (core * (0.75 + 0.7 * run) + glow) * on * ends * smoothstep(420.0, 220.0, distance(vP, cameraPosition));
          gl_FragColor = vec4(c * a * 1.25, 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  mesh.position.y = MARS_GROUND;
  mesh.renderOrder = 5;
  mesh.userData.veins = VEINS.length;
  return {
    mesh,
    update(s) {
      you.value = s;
    },
  };
}
