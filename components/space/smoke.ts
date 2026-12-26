/**
 * The breath of the factories on Mars (docs/specs/drive-space.md, "Round 49"): steam from the
 * cooling towers, heavy smoke from the chimneys, thin trails and beating puffs from the small pipes.
 *
 * Every puff of every pipe is one card in a single drawing, moved on the graphics chip. What a puff
 * looks like is worked out once, into one small picture that knows which way each billow faces, so
 * the low sun lights its side, the furnace glows under it, and a phone only looks the picture up.
 */

import * as THREE from 'three';
import { MARS_WIND } from '@/lib/art/mars-light';
import type { Breath } from '@/lib/art/pulse-works';
import { AIR, AIR_GLSL } from './mars-air';
import { chance } from './mars-land';

export interface Stack {
  /** The middle of its mouth. */
  at: THREE.Vector3;
  /** How wide the mouth is (its radius, m): everything it breathes is sized by it. */
  r: number;
  breath: Breath;
}

interface Look {
  /** How many puffs are in the air at once. */
  puffs: number;
  /** How many beats they leave in (0: one steady stream). */
  beats: number;
  /** A puff's width as it leaves and as it fades, and how high it climbs, in mouths. */
  size: [number, number];
  rise: number;
  /** How far the wind carries it, by its climb. */
  lean: number;
  /** Seconds a puff lives. */
  life: number;
  /** 0 soot, 1 steam. */
  pale: number;
  thick: number;
}

export const LOOKS: Record<Breath, Look> = {
  steam: {
    puffs: 18,
    beats: 0,
    size: [2.5, 5.6],
    rise: 8.4,
    lean: 0.8,
    life: 34,
    pale: 1,
    thick: 0.72,
  },
  smoke: {
    puffs: 30,
    beats: 0,
    size: [3.6, 21],
    rise: 52,
    lean: 0.85,
    life: 30,
    pale: 0,
    thick: 0.95,
  },
  trail: {
    puffs: 14,
    beats: 0,
    size: [2.6, 13],
    rise: 34,
    lean: 1.5,
    life: 13,
    pale: 0.45,
    thick: 0.6,
  },
  puff: {
    puffs: 12,
    beats: 3,
    size: [3, 15],
    rise: 24,
    lean: 1.1,
    life: 12,
    pale: 0.9,
    thick: 0.8,
  },
};

/** The picture holds this many different puffs, two by two. */
const KINDS = 4;
const TILE = 128;

/** Cloudy noise over one tile, 0..1, from broad to fine. */
function wisps(r: () => number): (x: number, y: number) => number {
  const grid = Array.from({ length: 4096 }, r);
  const at = (x: number, y: number) => grid[((y & 63) << 6) | (x & 63)];
  const one = (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const ease = (v: number) => v * v * (3 - 2 * v);
    const [u, v] = [ease(x - i), ease(y - j)];
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * u;
    return top + (at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u - top) * v;
  };
  return (x, y) =>
    0.5 * one(x / 16, y / 16) + 0.3 * one(x / 7 + 9, y / 7) + 0.2 * one(x / 3, y / 3 + 17);
}

/**
 * Four puffs, each a heap of round billows: which way the front one faces (red, green), and how much
 * smoke lies there (alpha).
 */
export function puffPicture(): Uint8Array<ArrayBuffer> {
  const wide = TILE * 2;
  const out = new Uint8Array(wide * wide * 4);
  for (let k = 0; k < KINDS; k++) {
    const r = chance(71 + k * 13);
    const torn = wisps(r);
    const facing = new Float32Array(TILE * TILE * 3);
    const clear = new Float32Array(TILE * TILE).fill(1);
    for (let i = 0; i < 70; i++) {
      const size = 0.13 + 0.2 * r();
      const off = (0.9 - size) * Math.sqrt(r());
      const a = r() * Math.PI * 2;
      const [cx, cy] = [Math.cos(a) * off, Math.sin(a) * off];
      // Heaped highest in the middle.
      const cz = 0.55 * (1 - off) + 0.2 * r();
      const px = (v: number) => Math.min(TILE - 1, Math.max(0, Math.round(((v + 1) / 2) * TILE)));
      for (let y = px(cy - size); y <= px(cy + size); y++)
        for (let x = px(cx - size); x <= px(cx + size); x++) {
          const dx = ((x + 0.5) / TILE) * 2 - 1 - cx;
          const dy = ((y + 0.5) / TILE) * 2 - 1 - cy;
          const q = (dx * dx + dy * dy) / (size * size);
          if (q >= 1) continue;
          const z = Math.sqrt(1 - q);
          // The billow nearest you counts most, so each keeps its own round edge.
          const w = Math.exp((cz + z * size) * 9) * (1 - q);
          const at = y * TILE + x;
          facing[at * 3] += (dx / size) * w;
          facing[at * 3 + 1] += (dy / size) * w;
          facing[at * 3 + 2] += w;
          clear[at] *= 1 - 0.62 * (1 - q) ** 1.2;
        }
    }
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const at = y * TILE + x;
        const w = facing[at * 3 + 2] || 1;
        const [ux, uy] = [((x + 0.5) / TILE) * 2 - 1, ((y + 0.5) / TILE) * 2 - 1];
        const to = ((y + (k >> 1) * TILE) * wide + x + (k % 2) * TILE) * 4;
        // Its own billow, and the round of the whole puff.
        out[to] = 127.5 + 127 * ((facing[at * 3] / w) * 0.5 + ux * 0.4 + (torn(x, y) - 0.5) * 0.5);
        out[to + 1] =
          127.5 + 127 * ((facing[at * 3 + 1] / w) * 0.5 + uy * 0.4 + (torn(y + 61, x) - 0.5) * 0.5);
        out[to + 2] = 255;
        out[to + 3] = 255 * Math.max(0, 1 - clear[at] ** (0.45 + 1.1 * torn(x + 31, y)));
      }
  }
  return out;
}

let picture: THREE.DataTexture | null = null;
/** One picture for every factory. */
function puffs(): THREE.DataTexture {
  if (picture) return picture;
  picture = new THREE.DataTexture(puffPicture(), TILE * 2, TILE * 2);
  picture.magFilter = THREE.LinearFilter;
  picture.minFilter = THREE.LinearMipmapLinearFilter;
  picture.generateMipmaps = true;
  picture.needsUpdate = true;
  return picture;
}

/** Lays the pipes' puffs in the drawing far ones first, so near steam hides the smoke behind it. The
 * list is only written again when you have moved enough for the order to change. */
function farFirst(m: THREE.Mesh, stacks: Stack[]) {
  const lists = ['aAt', 'aLook', 'aSize', 'aTone'].map((k) => {
    const a = m.geometry.getAttribute(k) as THREE.InstancedBufferAttribute;
    // It is written again as you move, so the page has to keep it (spare.ts).
    a.setUsage(THREE.DynamicDrawUsage);
    return { a, from: a.array.slice(), n: a.itemSize };
  });
  let first = 0;
  const runs = stacks.map((s) => {
    const run = { first, n: LOOKS[s.breath].puffs, far: 0, at: s.at };
    first += run.n;
    return run;
  });
  let order = [...runs];
  const eye = new THREE.Vector3();
  m.onBeforeRender = (_renderer, _scene, camera) => {
    m.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld));
    for (const r of runs) r.far = Math.hypot(r.at.x - eye.x, r.at.z - eye.z);
    if (order.every((r, i) => !i || order[i - 1].far >= r.far)) return;
    order = [...runs].sort((p, q) => q.far - p.far);
    let to = 0;
    for (const r of order) {
      for (const { a, from, n } of lists)
        a.array.set(from.subarray(r.first * n, (r.first + r.n) * n), to * n);
      to += r.n;
    }
    for (const { a } of lists) a.needsUpdate = true;
  };
}

const n3 = (v: number) => v.toFixed(3);

/** What every pipe breathes, as one drawing. */
export function plumes(stacks: Stack[]): THREE.Mesh {
  const at: number[] = [];
  const look: number[] = [];
  const size: number[] = [];
  const tone: number[] = [];
  stacks.forEach((s, i) => {
    const l = LOOKS[s.breath];
    // No two pipes keep time.
    const own = (i * 0.618) % 1;
    for (let j = 0; j < l.puffs; j++) {
      const each = l.puffs / (l.beats || 1);
      const phase = l.beats ? Math.floor(j / each) / l.beats + (j % each) * 0.022 : j / l.puffs;
      at.push(s.at.x, s.at.y, s.at.z);
      look.push(phase + own, 1 / (l.life * (0.88 + 0.24 * own)), (i * 7 + j * 3) % KINDS, s.r);
      size.push(l.size[0] * s.r, l.size[1] * s.r, l.rise * s.r, l.lean);
      tone.push(l.pale, l.thick);
    }
  });
  const quad = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.instanceCount = at.length / 3;
  for (const [name, list, n] of [
    ['aAt', at, 3],
    ['aLook', look, 4],
    ['aSize', size, 4],
    ['aTone', tone, 2],
  ] as const)
    g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list), n));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uPuffs: { value: puffs() } },
      vertexShader: `attribute vec3 aAt; attribute vec4 aLook; attribute vec4 aSize; attribute vec2 aTone;
        uniform float uAirT; uniform float uStorm;
        varying vec2 vU; varying vec2 vTurn; varying vec3 vW; varying vec4 vAge; varying vec2 vTone;
        void main(){
          float u = fract(uAirT * aLook.y + aLook.x);
          float seed = fract(aLook.x * 7.31 + aLook.z * 0.37) * 6.2832;
          // Fast out of the mouth, slower as it cools, then the wind has it.
          float up = (1.0 - pow(1.0 - u, 1.45)) * aSize.z;
          float gust = 1.0 + 0.22 * sin(uAirT * 0.23 - u * 4.0 + aAt.x * 0.01);
          float lean = pow(u, 1.7) * aSize.z * aSize.w * gust * (1.0 + uStorm);
          vec3 p = aAt + vec3(${n3(MARS_WIND[0])} * lean, up, ${n3(MARS_WIND[1])} * lean);
          float s = mix(aSize.x, aSize.y, pow(u, 0.8));
          p.xz += sin(vec2(1.0, 1.7) * seed + u * 6.0) * s * 0.16 * smoothstep(0.02, 0.3, u);
          vec4 w = modelMatrix * vec4(p, 1.0);
          vec4 v = viewMatrix * w;
          // Fly into one and it thins, so it never fills the screen.
          float close = smoothstep(0.35, 1.1, -v.z / s);
          vAge = vec4(u, up / aLook.w, smoothstep(0.0, 0.035, u) * smoothstep(1.0, 0.3, u) * close, 0.0);
          if (close <= 0.0) s = 0.0;
          float a = seed + (u - 0.5) * 1.5 * sin(seed * 3.0);
          vTurn = vec2(cos(a), sin(a));
          vec2 c = position.xy;
          v.xy += vec2(c.x * vTurn.x - c.y * vTurn.y, c.x * vTurn.y + c.y * vTurn.x) * s;
          vU = (uv + vec2(mod(aLook.z, 2.0), floor(aLook.z / 2.0))) * 0.5;
          vW = (vec4(v.xyz - viewMatrix[3].xyz, 0.0) * viewMatrix).xyz;
          vTone = aTone;
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `uniform sampler2D uPuffs;
        varying vec2 vU; varying vec2 vTurn; varying vec3 vW; varying vec4 vAge; varying vec2 vTone; ${AIR_GLSL}
        void main(){
          vec4 tx = texture2D(uPuffs, vU);
          // It is worn away from its edges in as it ages.
          float worn = vAge.x * 0.62;
          float a = smoothstep(worn, worn + 0.7, tx.a) * vAge.z * vTone.y;
          if (a < 0.004) discard;
          vec2 q = tx.xy * 2.0 - 1.0;
          vec3 n = vec3(q.x * vTurn.x - q.y * vTurn.y, q.x * vTurn.y + q.y * vTurn.x, 0.0);
          n.z = sqrt(max(1.0 - dot(n.xy, n.xy), 0.04));
          vec3 sun = (viewMatrix * vec4(uSun, 0.0)).xyz;
          vec3 above = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
          float lit = smoothstep(-0.35, 0.9, dot(n, sun)) * (1.0 - 0.6 * stormHere());
          float sky = 0.5 + 0.5 * dot(n, above);
          vec3 dark = mix(vec3(0.135, 0.075, 0.056), vec3(0.60, 0.35, 0.205), vTone.x);
          vec3 bright = mix(vec3(0.80, 0.42, 0.19), vec3(1.0, 0.82, 0.58), vTone.x);
          vec3 c = mix(dark * (0.75 + 0.6 * sky), bright, lit);
          // The sun behind it comes through where it is thin.
          float through = pow(max(dot(normalize(vW - cameraPosition), uSun), 0.0), 6.0);
          c += vec3(0.42, 0.22, 0.08) * through * (1.0 - 0.8 * tx.a);
          // The furnace below: red on the undersides, on the city's own slow beat.
          float ember = exp(-vAge.y / mix(6.0, 1.6, vTone.x)) * (1.0 - 0.75 * sky) * cityBreath(vW.xz);
          c += mix(vec3(1.25, 0.34, 0.07), vec3(0.38, 0.17, 0.05), vTone.x) * ember;
          gl_FragColor = vec4(marsAir(c, vW), a);
        }`,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  m.userData.plumes = stacks.length;
  farFirst(m, stacks);
  return m;
}
