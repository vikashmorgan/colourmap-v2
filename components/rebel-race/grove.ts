/**
 * The glowing mushrooms of the race (docs/specs/drive-camp-race.md): the aliens' own grown ones
 * (components/space/mushrooms.ts), as tall as houses. Each family sleeps in its violet until you come:
 * then it lights up in the colour of its place, and its light lies on the sand and hangs in the air.
 */

import * as THREE from 'three';
import { AIR, AIR_GLSL, inAir } from '@/components/space/mars-air';
import { mushroomSkin, mushrooms } from '@/components/space/mushrooms';
import { CLUMPS, type Clump, hueAt } from '@/lib/art/camp-land';
import { LOOP, onLine } from '@/lib/art/camp-race';
import { colourAt, WAKE_GLSL, type Wake } from './glow';

type Floor = (x: number, z: number) => number;

interface Lit {
  clump: Clump;
  mesh: THREE.Mesh;
  light: { value: THREE.Color };
  colour: THREE.Color;
  /** How much it glows, and how fast that changes: it overshoots as it wakes. */
  now: number;
  speed: number;
}

/** The light they throw on the sand: one soft round for each cap, along the ground. */
function pools(floor: Floor, lit: Lit[]) {
  const all = lit.flatMap((l, nr) => l.clump.caps.map((c) => ({ ...c, nr })));
  const g = new THREE.PlaneGeometry(2, 2, 6, 6).rotateX(-Math.PI / 2);
  const pos: number[] = [];
  const uv: number[] = [];
  const nr: number[] = [];
  const index: number[] = [];
  const p = g.attributes.position;
  for (const c of all) {
    const { at } = onLine(c.s, c.off);
    const r = c.wide * 2.3 + 1.5;
    const from = pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      const [x, z] = [at[0] + p.getX(i) * r, at[1] + p.getZ(i) * r];
      pos.push(x, floor(x, z) + 0.12, z);
      uv.push(p.getX(i), p.getZ(i));
      nr.push(c.nr);
    }
    for (const i of (g.index as THREE.BufferAttribute).array) index.push(from + i);
  }
  g.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aNr', new THREE.Float32BufferAttribute(nr, 1));
  geo.setIndex(index);
  const uLight = { value: lit.map(() => new THREE.Color(0)) };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR, uLight },
    vertexShader: `attribute float aNr; uniform vec3 uLight[${lit.length}]; varying vec3 vC; varying vec2 vP; varying vec3 vW;
      void main(){ vC = uLight[int(aNr + 0.5)]; vP = uv; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vC; varying vec2 vP; varying vec3 vW; ${AIR_GLSL}
      void main(){ float r = length(vP); float k = max(0.0, 1.0 - r); gl_FragColor = vec4(vC * k * k * 0.95 * (1.0 - marsHaze(vW)), 1.0); }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  return { mesh, uLight };
}

/** Spores: small lights that hang under the caps and rise when you have come by. */
function spores(floor: Floor, wake: Wake, count: number): THREE.Points {
  const [from, to] = [CLUMPS[0].s - 10, CLUMPS[CLUMPS.length - 1].s + 14];
  const pos: number[] = [];
  const own: number[] = [];
  for (let i = 0; i < count; i++) {
    const k = (i * 0.61803) % 1;
    const s = from + (to - from) * ((i + 0.5) / count);
    const off = (k * 2 - 1) * 30;
    const { at } = onLine(s, off);
    pos.push(at[0], floor(...at) + 0.5 + 9 * ((i * 0.7548) % 1) ** 1.6, at[1]);
    own.push(s, k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 2));
  const uTall = { value: 800 };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...wake.all, uTall },
    vertexShader: `attribute vec2 aOwn; uniform float uTall; varying vec3 vC; ${WAKE_GLSL}
      void main(){ float w = woken(aOwn.x); float t = uT * (0.25 + 0.5 * aOwn.y) + aOwn.y * 40.0;
        vec3 p = position + vec3(sin(t), 0.6 * sin(t * 0.7) + 1.6 * w, cos(t * 0.8)) * 0.9;
        vC = wheelAt(hueAt(aOwn.x) + 0.12 * aOwn.y) * (0.16 + 1.5 * w) * (0.55 + 0.45 * sin(t * 3.0));
        vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = -v.z < 1.5 ? 0.0 : min(22.0, (0.10 + 0.16 * aOwn.y) * projectionMatrix[1][1] * uTall * 0.5 / -v.z); }`,
    fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float k = max(0.0, 1.0 - r); gl_FragColor = vec4(vC * (k * k + 1.5 * pow(k, 6.0)), 1.0); }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const m = new THREE.Points(g, mat);
  m.renderOrder = 7;
  m.userData.tall = uTall;
  return m;
}

export class Grove {
  readonly group = new THREE.Group();
  private lit: Lit[] = [];
  private pools: ReturnType<typeof pools>;
  private spores: THREE.Points;

  constructor(floor: Floor, env: THREE.Texture | null, wake: Wake, fine: boolean) {
    for (const [nr, clump] of CLUMPS.entries()) {
      const light = { value: new THREE.Color(0) };
      const grown = (caps: Clump['caps'], close: boolean) =>
        mushrooms(
          caps.map((c, i) => {
            const { at, yaw } = onLine(c.s, c.off);
            // They lean in over the way.
            const into = Math.atan2(
              Math.sin(yaw) * Math.sign(c.off),
              -Math.cos(yaw) * Math.sign(c.off),
            );
            return {
              at: [at[0], floor(...at) - 0.1, at[1]] as const,
              high: c.high,
              wide: c.wide,
              lean: c.lean,
              way: into,
              age: c.age,
              hue: nr + i,
              seed: nr * 17 + i + 1,
              glow: 0.5,
              earth: c.high > 4,
            };
          }),
          env,
          close,
        );
      const made = [grown(clump.caps.slice(0, 1), fine), grown(clump.caps.slice(1), false)];
      const skin = inAir(mushroomSkin(env), {
        ownSand: true,
        pars: 'uniform vec3 uLight;',
        emissive:
          'totalEmissiveRadiance += uLight * (vGrow.w * 6.0 + 0.05 + 0.22 * pow(cNoise(vGrow.xyz * 2.0), 2.0));',
        uniforms: { uLight: light },
      });
      for (const m of made) {
        (m.material as THREE.Material).dispose();
        m.material = skin;
        m.castShadow = m === made[0];
        this.group.add(m);
        this.lit.push({
          clump,
          mesh: m,
          light,
          colour: colourAt(hueAt(clump.s)),
          now: 0,
          speed: 0,
        });
      }
    }
    const first = this.lit.filter((_, i) => i % 2 === 0);
    this.pools = pools(floor, first);
    this.spores = spores(floor, wake, fine ? 900 : 350);
    this.group.add(this.pools.mesh, this.spores);
  }

  /** `s`: how far along this round you are; `awake`: you have been here before; `others`: the same for
   * everybody else. */
  update(dt: number, s: number, awake: boolean, others: readonly number[], tall: number) {
    (this.spores.userData.tall as { value: number }).value = tall;
    for (const [i, l] of this.lit.entries()) {
      if (i % 2) continue;
      const d = s - l.clump.s;
      const been = d > -24 ? 0.62 + 0.55 * Math.exp(-(((d - 2) / 26) ** 2)) : 0;
      let want = Math.max(been, awake ? 0.38 : 0);
      for (const o of others) {
        const e = (((o - l.clump.s) % LOOP) + LOOP) % LOOP;
        want = Math.max(want, 0.34 * Math.exp(-(((e > LOOP / 2 ? e - LOOP : e) / 18) ** 2)));
      }
      // A spring: it flares up, and settles.
      l.speed += ((want - l.now) * 46 - l.speed * 7) * dt;
      l.now = Math.max(0, l.now + l.speed * dt);
      l.light.value.copy(l.colour).multiplyScalar(l.now);
      this.pools.uLight.value[i / 2].copy(l.light.value);
    }
  }
}
