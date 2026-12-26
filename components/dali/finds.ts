/**
 * What comes out of Dalí's eggs (docs/specs/drive-dali.md): a soft watch, a pearl, a golden ant, a
 * swarm of butterflies, and for a riddle his own moustache in gold. Each rises out of the open
 * shell, turns there a while, and is gone.
 */

import * as THREE from 'three';
import { bakeStill } from '@/components/space/bake';
import { AIR } from '@/components/space/mars-air';
import { EGG_TIME, type Eggs, type Find, type SandEgg, sandEggAt } from '@/lib/art/dali-eggs';
import type { Land } from '@/lib/art/lizard-ride';
import { Hose, letGo, type P3, smooth, uneven, V } from './solids';

export type Shown = 'watch' | 'pearl' | 'ant' | 'riddle' | 'butterflies';
const SWARM = 46;

export interface FindsView {
  group: THREE.Group;
  update(t: number, eggs: Eggs, floor: Land['floor']): void;
  dispose(): void;
}

/** What is shown for a find; an egg or a moon that stays up is drawn with the sky's own. */
export const shownOf = (f: Find): Shown | null => {
  if (f.kind === 'riddle') return 'riddle';
  if (f.id === 'nest' || f.id === 'moon') return null;
  return f.id;
};

/** Where in its rise a find is: how far over the shell (0 to 1), and how big (0 to 1). */
export function riseOf(since: number): { up: number; size: number } {
  const { rise, gone } = EGG_TIME;
  return {
    up: smooth(0.5, 0.5 + rise, since),
    size: smooth(0.4, 1.4, since) * smooth(gone, gone - 0.8, since),
  };
}

export function buildFinds(env: THREE.Texture | null): FindsView {
  const group = new THREE.Group();
  const mat = (color: string, metalness: number, roughness: number, more = {}) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env, ...more });
  const gold = mat('#eeb04a', 1, 0.2, { emissive: '#6a3a06', emissiveIntensity: 0.5 });
  const dark = mat('#2a1a12', 0.4, 0.4);
  const add = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, p?: P3) => {
    const o = new THREE.Mesh(g, m);
    if (p) o.position.set(...p);
    to.add(o);
    return o;
  };

  const watch = () => {
    const g = new THREE.Group();
    // Its marks and hands show on both sides, since it turns.
    // A flat round watch that runs over an edge like honey: past `x` 0 it bends down.
    const soft = (x: number, y: number, up = 0) => {
      const s = x + 0.12;
      const r = 0.26;
      const a = Math.min(Math.PI / 2, Math.max(0, s / r));
      const down = Math.max(0, s - (r * Math.PI) / 2);
      const long = down * (1 + 0.35 * down);
      return V(
        Math.min(0, s) + (r + up) * Math.sin(a),
        (r + up) * Math.cos(a) - long,
        y * (1 - 0.18 * down),
      );
    };
    const face = new THREE.RingGeometry(0, 0.8, 48, 20);
    const at = face.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < at.count; i++) at.setXYZ(i, ...soft(at.getX(i), at.getY(i)).toArray());
    face.computeVertexNormals();
    add(
      g,
      face,
      mat('#f3e4c4', 0, 0.45, {
        side: THREE.DoubleSide,
        emissive: '#7a5a30',
        emissiveIntensity: 0.3,
      }),
    );
    const line = (pts: [number, number][], r: number, m: THREE.Material, up: number) =>
      add(
        g,
        new Hose(pts.length * 2, 6, () => r).lay(
          pts.map(([x, y]) => soft(x, y, up)),
          V(0, 0, 1),
        ).geo,
        m,
      );
    const round = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
    line(
      Array.from({ length: 49 }, (_, i) => round((i / 48) * Math.PI * 2, 0.8)),
      0.062,
      gold,
      0,
    );
    const ray = (a: number, from: number, to: number, r: number) =>
      line(
        Array.from({ length: 7 }, (_, i) => round(a, from + ((to - from) * i) / 6)),
        r,
        dark,
        0,
      );
    for (let i = 0; i < 12; i++) ray((i / 12) * Math.PI * 2, 0.6, 0.69, i % 3 ? 0.02 : 0.034);
    ray(0.5, -0.08, 0.5, 0.026);
    ray(2.3, -0.08, 0.36, 0.036);
    add(g, new THREE.SphereGeometry(0.07, 14, 10), gold, [-0.98, 0.26, 0]);
    return bakeStill(g);
  };

  const pearl = () => {
    const g = new THREE.Group();
    const skin = new THREE.MeshPhysicalMaterial({
      color: '#f4e6d6',
      roughness: 0.18,
      envMap: env,
      iridescence: 1,
      iridescenceIOR: 1.6,
      emissive: '#6a4a3a',
      emissiveIntensity: 0.35,
    });
    add(g, new THREE.SphereGeometry(0.62, 40, 28), skin);
    return g;
  };

  const ant = () => {
    const g = new THREE.Group();
    const ball = (p: P3, r: P3) => add(g, new THREE.SphereGeometry(1, 24, 16).scale(...r), gold, p);
    ball([0, 0.1, -0.52], [0.27, 0.25, 0.4]);
    ball([0, 0.08, 0.05], [0.14, 0.15, 0.25]);
    ball([0, 0.14, 0.45], [0.2, 0.17, 0.2]);
    ball([0, 0.1, -0.16], [0.07, 0.09, 0.07]);
    const limb = (...pts: P3[]) =>
      add(
        g,
        new Hose(18, 6, (u) => 0.034 * (1 - 0.55 * u)).lay(
          pts.map((p) => V(...p)),
          V(0, 1, 0),
        ).geo,
        gold,
      );
    for (const s of [-1, 1]) {
      for (const [z, way] of [
        [0.2, 0.55],
        [0.05, 0.02],
        [-0.08, -0.6],
      ])
        limb(
          [s * 0.08, 0.05, z],
          [s * 0.42, 0.34, z + way * 0.45],
          [s * 0.66, -0.12, z + way * 0.85],
          [s * 0.82, -0.36, z + way],
        );
      limb([s * 0.07, 0.24, 0.58], [s * 0.2, 0.52, 0.72], [s * 0.34, 0.46, 1.02]);
    }
    return bakeStill(g);
  };

  const moustache = () => {
    const g = new THREE.Group();
    for (const s of [-1, 1])
      add(
        g,
        new Hose(40, 10, (u) => 0.13 * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.9)) ** 0.8).lay(
          [
            V(0, 0, 0),
            V(s * 0.3, 0.02, 0.05),
            V(s * 0.66, -0.12, 0.02),
            V(s * 0.95, 0.12, 0),
            V(s * 1.02, 0.52, 0),
            V(s * 0.92, 0.86, 0),
          ],
          V(0, 0, 1),
        ).geo,
        gold,
      );
    return bakeStill(g);
  };

  // Butterflies: each two wings that beat, all moved on the graphics chip.
  const swarm = () => {
    const wing = new THREE.BufferGeometry();
    const edge: [number, number][] = [
      [0, 0.12],
      [0.55, 0.62],
      [0.95, 0.5],
      [0.72, 0.02],
      [0.6, -0.42],
      [0.25, -0.5],
      [0, -0.16],
    ];
    const pos: number[] = [];
    for (const s of [-1, 1])
      for (let i = 1; i < edge.length - 1; i++)
        for (const [x, z] of [edge[0], edge[i], edge[i + 1]]) pos.push(s * x, 0, z);
    wing.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const own = Array.from({ length: SWARM }, (_, i) => [0, 1, 2, 3].map((k) => uneven(i, k)));
    wing.setAttribute('aOwn', new THREE.InstancedBufferAttribute(new Float32Array(own.flat()), 4));
    const o = new THREE.InstancedMesh(
      wing,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { uAge: { value: 0 }, uAirT: AIR.uAirT },
        vertexShader: `attribute vec4 aOwn; uniform float uAge; varying vec2 vAt; varying float vTint; varying float vLit;
          void main(){
            float t = max(0.0, uAge - 0.5 - aOwn.x * 1.6);
            float a = 6.2832 * aOwn.y + t * (0.5 + aOwn.z);
            float out_ = 1.1 * (1.0 - exp(-t)) + t * (0.35 + 0.7 * aOwn.w);
            vec3 at = vec3(sin(a) * out_, t * (0.7 + 0.8 * aOwn.z) + 0.3 * sin(t * 4.0 + 20.0 * aOwn.x), cos(a) * out_);
            float beat = 0.25 + 1.0 * abs(sin(t * (9.0 + 4.0 * aOwn.x) + 6.0 * aOwn.w));
            vec3 p = position;
            vAt = p.xz; vTint = aOwn.w;
            p = vec3(p.x * cos(beat), abs(p.x) * sin(beat), p.z);
            float h = a + 1.2; float c = cos(h); float s = sin(h);
            p.xz = vec2(c * p.x + s * p.z, -s * p.x + c * p.z);
            p *= (0.17 + 0.13 * aOwn.z) * smoothstep(0.0, 0.5, t) * smoothstep(${EGG_TIME.sink.toFixed(1)}, ${(EGG_TIME.sink - 3).toFixed(1)}, uAge);
            vLit = 0.7 + 0.3 * sin(beat);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(at + p, 1.0);
          }`,
        fragmentShader: `varying vec2 vAt; varying float vTint; varying float vLit;
          void main(){
            vec3 c = mix(vec3(0.95, 0.42, 0.10), vec3(1.0, 0.80, 0.36), vTint);
            float rim = smoothstep(0.62, 0.9, length(vAt * vec2(1.0, 1.25)));
            c = mix(c, vec3(0.16, 0.08, 0.06), rim);
            c = mix(c, vec3(0.98, 0.90, 0.72), 0.8 * smoothstep(0.13, 0.09, length(vec2(abs(vAt.x) - 0.52, vAt.y - 0.2))));
            c = mix(c, vec3(0.16, 0.08, 0.06), smoothstep(0.07, 0.04, abs(vAt.x)));
            gl_FragColor = vec4(c * vLit, 1.0);
          }`,
      }),
      SWARM,
    );
    const one = new THREE.Matrix4();
    for (let i = 0; i < SWARM; i++) o.setMatrixAt(i, one);
    o.frustumCulled = false;
    return o;
  };

  const make: Record<Shown, () => THREE.Object3D> = {
    watch,
    pearl,
    ant,
    riddle: moustache,
    butterflies: swarm,
  };
  // Each is made when it is first found.
  const made = new Map<Shown, THREE.Object3D>();
  const show = (id: Shown) => {
    let o = made.get(id);
    if (!o) {
      o = make[id]();
      made.set(id, o);
      group.add(o);
    }
    o.visible = true;
    return o;
  };

  const place = (o: THREE.Object3D, id: Shown, t: number, s: SandEgg, floor: Land['floor']) => {
    const { pos, high, half } = sandEggAt(s);
    const y = floor(...pos) + high;
    if (id === 'butterflies') {
      o.position.set(pos[0], y, pos[1]);
      const m = (o as THREE.InstancedMesh).material as THREE.ShaderMaterial;
      m.uniforms.uAge.value = s.since;
      return;
    }
    const { up, size } = riseOf(s.since);
    o.position.set(pos[0], y + up * (half + 2.7) + 0.1 * Math.sin(t * 1.6), pos[1]);
    o.rotation.y = t * 0.7;
    o.scale.setScalar(Math.max(0.001, size) * 1.4);
  };

  return {
    group,
    update(t, eggs, floor) {
      for (const o of made.values()) o.visible = false;
      for (const s of eggs.sand) {
        const id = s.state === 'open' && s.find ? shownOf(s.find) : null;
        if (!id || (id !== 'butterflies' && s.since > EGG_TIME.gone)) continue;
        place(show(id), id, t, s, floor);
      }
    },
    dispose: () => letGo(group),
  };
}
