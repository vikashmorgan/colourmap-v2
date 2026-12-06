/**
 * Drive: Fiji's volcano, drawn (docs/specs/drive-fiji.md, steps 4 and 5). A hollow cone round the
 * spiral: jungle on its lower flanks, rock and ash above, the crater's rim glowing; openings in
 * its wall where the road runs in and out. It erupts: a smoke column out of the crater, lava bombs
 * arcing out over the sea and the road, glowing flows down its flanks. Where things are:
 * lib/art/fiji-volcano.ts.
 */

import * as THREE from 'three';
import {
  BOMBS,
  bombAt,
  coneRadius,
  LAP,
  lapOf,
  lapX,
  VOLCANO,
  volcanoCentre,
} from '@/lib/art/fiji-volcano';
import { FIJI_SEA, heightAt, pointAt, type Track } from '@/lib/art/track';

type V3 = [number, number, number];

const lin = (r: number, g: number, b: number): V3 => [r ** 2.2, g ** 2.2, b ** 2.2];

/** Where in the lap the volcano is drawn (m): from the island on, and just past the start line
 * (the last lap's). */
export const VOLCANO_SEEN = { FROM: 4800, AFTER: 600 };

/** Which lap's volcano to draw at s, or null when none is in view. */
export function volcanoLap(s: number): number | null {
  const x = lapX(s);
  if (x >= VOLCANO_SEEN.FROM) return lapOf(s);
  if (x < VOLCANO_SEEN.AFTER && lapOf(s) > 0) return lapOf(s) - 1;
  return null;
}

/** The cone's colour outside at h m over the sea: jungle low, rock, then ash near the glowing
 * rim. */
export function coneColour(h: number, n: number): V3 {
  const jungle = lin(0.16 + 0.05 * n, 0.34 + 0.06 * n, 0.16);
  const rock = lin(0.36 + 0.08 * n, 0.3 + 0.06 * n, 0.27 + 0.05 * n);
  const ash = lin(0.55 + 0.06 * n, 0.52 + 0.05 * n, 0.5 + 0.05 * n);
  const k1 = Math.min(1, Math.max(0, (h - 30) / 40));
  const k2 = Math.min(1, Math.max(0, (h - 110) / 50));
  const c = jungle.map((v, i) => v + (rock[i] - v) * k1 + (ash[i] - rock[i]) * k2) as V3;
  const glow = Math.max(0, (h - VOLCANO.HIGH + 20) / 20);
  return c.map((v, i) => v + [1.2, 0.35, 0.08][i] * glow * 0.6) as V3;
}

/** The cave's colour inside the cone at h m over the sea: lit red by the lava low down, dark
 * basalt above (docs/specs/drive-fiji.md, step 5). */
export function caveColour(h: number, n: number): V3 {
  const glow = Math.exp(-Math.max(0, h) / 35);
  const dark = lin(0.12 + 0.04 * n, 0.08 + 0.03 * n, 0.07 + 0.02 * n);
  return dark.map((v, i) => v + [1.1, 0.32, 0.08][i] * glow) as V3;
}

/** The cavern's light and air: the fire column's light (intensity, reach m), and the haze inside
 * (fog density, colour linear). */
export const CAVERN = {
  LIGHT: 5,
  REACH: 700,
  FOG: 0.0045,
  FOG_COL: [0.22, 0.07, 0.03] as V3,
  /** The column of fire: its radius at the lava and at the top (m), and how far over the crater
   * it shoots (m). */
  FIRE_R: 24,
  FIRE_TOP_R: 14,
  FIRE_OVER: 110,
  /** The lava pool under the lava jump (m round). */
  POOL_R: 110,
  /** Where along the lap the lava jump's middle is (m). */
  POOL_AT: 11040,
};

/** How far inside the cone a point h m over the sea, d m from its middle, is: 0 outside the wall,
 * 1 well inside (easing over the 40 m inside it). */
export function insideCone(d: number, h: number): number {
  if (h > VOLCANO.HIGH) return 0;
  const k = (coneRadius(h) - d) / 40;
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
}

export interface FijiVolcanoView {
  group: THREE.Group;
  /** The fire column's light: add it where it always stays in the scene (switching a light off
   * by hiding it recompiles every material). */
  light: THREE.PointLight;
  /** How far inside the cavern the camera is (0–1), for the engine's haze. */
  inside: number;
  update(ox: number, oy: number, s: number, t: number, camZ?: number): void;
  dispose(): void;
}

const NOISE = `
float vh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(vh(i), vh(i + vec2(1.0, 0.0)), f.x), mix(vh(i + vec2(0.0, 1.0)), vh(i + 1.0), f.x), f.y);
}
`;

/** Molten lava: bright orange under a slowly drifting dark crust, its cracks glowing. */
export function lavaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `
uniform float uTime;
varying vec2 vP;
${NOISE}
void main() {
  vec2 p = vP / 16.0;
  float a = vn(p + vec2(uTime * 0.05, uTime * 0.03));
  float b = vn(p * 2.3 - vec2(uTime * 0.08, 0.0));
  float crust = smoothstep(0.42, 0.62, a * 0.6 + b * 0.4);
  vec3 c = mix(vec3(2.2, 0.75, 0.12), vec3(0.12, 0.03, 0.02), crust);
  c += vec3(1.6, 0.5, 0.1) * pow(1.0 - abs(a - 0.5) * 2.0, 10.0) * 0.7;
  gl_FragColor = vec4(c, 1.0);
}`,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

/** The column of fire: flames rising up a tall open tube, hot white-gold low, red high. */
export function fireMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `
uniform float uTime;
varying vec2 vUv;
${NOISE}
void main() {
  float f = vn(vec2(vUv.x * 9.0, vUv.y * 4.0 - uTime * 1.3)) * 0.6
    + vn(vec2(vUv.x * 23.0, vUv.y * 9.0 - uTime * 2.2)) * 0.4;
  float a = smoothstep(0.22, 0.7, f) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
  vec3 c = mix(vec3(2.6, 1.5, 0.45), vec3(1.7, 0.28, 0.05), smoothstep(0.0, 0.8, vUv.y));
  gl_FragColor = vec4(c * a, a);
}`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

function smokeTexture(): THREE.DataTexture {
  const N = 64;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5) / (N / 2);
      const a = Math.max(0, 1 - d) ** 2;
      const i = (y * N + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(a * 255);
    }
  const tex = new THREE.DataTexture(data, N, N);
  tex.needsUpdate = true;
  return tex;
}

/** The road's points through lap `lap`'s volcano, for cutting the ways in and out. */
function roadThrough(track: Track, lap: number): { x: number; y: number; h: number }[] {
  const out: { x: number; y: number; h: number }[] = [];
  for (let s = lap * LAP + 10870; s <= (lap + 1) * LAP + 300; s += 6) {
    if (track.def.gap?.(s)) continue;
    const p = pointAt(track, s, 0);
    out.push({ x: p.x, y: p.y, h: heightAt(track, s, 0) - FIJI_SEA });
  }
  return out;
}

/** Whether the cone stands at (x, y) h m over the sea: not in the road's ways through it. */
export function coneSolid(
  road: readonly { x: number; y: number; h: number }[],
  x: number,
  y: number,
  h: number,
): boolean {
  for (const p of road) {
    if (h < p.h - 3 || h > p.h + VOLCANO.PORTAL_UP) continue;
    if (Math.hypot(p.x - x, p.y - y) < VOLCANO.PORTAL) return false;
  }
  return true;
}

function buildCone(
  road: readonly { x: number; y: number; h: number }[],
  cx: number,
  cy: number,
): { outer: THREE.BufferGeometry; inner: THREE.BufferGeometry; flows: THREE.BufferGeometry } {
  const SEG = 120;
  const RINGS = 30;
  const pos: number[] = [];
  const col: number[] = [];
  const cave: number[] = [];
  const noise = (a: number, h: number) =>
    0.5 + 0.3 * Math.sin(a * 9 + h / 13) + 0.2 * Math.sin(a * 23 - h / 5);
  // Points relative to the centre: three's x = east, z = -north.
  const P = (a: number, h: number): V3 => {
    const r = coneRadius(h) * (1 + 0.04 * Math.sin(a * 7) + 0.02 * Math.sin(a * 17 + h / 20));
    return [Math.cos(a) * r, FIJI_SEA + h, -Math.sin(a) * r];
  };
  for (let i = 0; i < SEG; i++) {
    const a0 = (i / SEG) * Math.PI * 2;
    const a1 = ((i + 1) / SEG) * Math.PI * 2;
    for (let k = 0; k < RINGS; k++) {
      const h0 = -3 + ((VOLCANO.HIGH + 3) * k) / RINGS;
      const h1 = -3 + ((VOLCANO.HIGH + 3) * (k + 1)) / RINGS;
      const am = (a0 + a1) / 2;
      const hm = (h0 + h1) / 2;
      const rm = coneRadius(hm);
      if (!coneSolid(road, cx + Math.cos(am) * rm, cy + Math.sin(am) * rm, hm)) continue;
      const c = coneColour(hm, noise(am, hm));
      const cv = caveColour(hm, noise(am + 1, hm));
      for (const [a, h] of [
        [a0, h0],
        [a1, h0],
        [a1, h1],
        [a0, h0],
        [a1, h1],
        [a0, h1],
      ]) {
        pos.push(...P(a, h));
        col.push(...c);
        cave.push(...cv);
      }
    }
  }
  const outer = new THREE.BufferGeometry();
  outer.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  outer.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  outer.computeVertexNormals();
  // The same wall seen from inside: the cave (its faces turn outward, so the inside is the back).
  const inner = new THREE.BufferGeometry();
  inner.setAttribute('position', outer.getAttribute('position'));
  inner.setAttribute('color', new THREE.Float32BufferAttribute(cave, 3));
  // The flows: five glowing ribbons from the rim down the flanks, kept off the road's ways.
  const fp: number[] = [];
  for (let f = 0; f < 5; f++) {
    const base = (f / 5) * Math.PI * 2 + 0.4;
    const STEPS = 40;
    for (let k = 0; k < STEPS; k++) {
      const h0 = VOLCANO.HIGH - (VOLCANO.HIGH * 0.85 * k) / STEPS;
      const h1 = VOLCANO.HIGH - (VOLCANO.HIGH * 0.85 * (k + 1)) / STEPS;
      const w0 = 2 + k * 0.12;
      const w1 = 2 + (k + 1) * 0.12;
      const a0 = base + 0.08 * Math.sin(k * 0.5 + f);
      const a1 = base + 0.08 * Math.sin((k + 1) * 0.5 + f);
      const r0 = coneRadius(h0) + 0.6;
      const r1 = coneRadius(h1) + 0.6;
      if (!coneSolid(road, cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1, h1)) break;
      const side = (a: number, r: number, w: number, s: number): V3 => {
        const da = (s * w) / r;
        return [Math.cos(a + da) * r, FIJI_SEA, -Math.sin(a + da) * r];
      };
      const q = [
        side(a0, r0, w0, -1),
        side(a1, r1, w1, -1),
        side(a1, r1, w1, 1),
        side(a0, r0, w0, 1),
      ];
      q[0][1] += h0;
      q[3][1] += h0;
      q[1][1] += h1;
      q[2][1] += h1;
      for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) fp.push(...v);
    }
  }
  const flows = new THREE.BufferGeometry();
  // The lava falls inside: four ribbons down the inner wall into the lake.
  for (let f = 0; f < 4; f++) {
    const a = (f / 4) * Math.PI * 2 + 1.1;
    const STEPS = 24;
    for (let k = 0; k < STEPS; k++) {
      const h0 = VOLCANO.HIGH * 0.75 * (1 - k / STEPS);
      const h1 = VOLCANO.HIGH * 0.75 * (1 - (k + 1) / STEPS);
      const r0 = coneRadius(h0) - 0.8;
      const r1 = coneRadius(h1) - 0.8;
      if (!coneSolid(road, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, h1)) break;
      const w = 3 + k * 0.1;
      const at = (r: number, h: number, sd: number): V3 => {
        const da = (sd * w) / r;
        return [Math.cos(a + da) * r, FIJI_SEA + h, -Math.sin(a + da) * r];
      };
      const q = [at(r0, h0, -1), at(r1, h1, -1), at(r1, h1, 1), at(r0, h0, 1)];
      for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) fp.push(...v);
    }
  }
  flows.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  return { outer, inner, flows };
}

export function buildFijiVolcanoView(track: Track): FijiVolcanoView {
  const group = new THREE.Group();
  group.visible = false;
  const coneMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.FrontSide });
  const caveMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
  const lavaMat = lavaMaterial();
  const fireMat = fireMaterial();
  const lake = new THREE.Mesh(new THREE.CircleGeometry(coneRadius(0) * 0.99, 72), lavaMat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.y = FIJI_SEA + 0.6;
  const FIRE_H = VOLCANO.HIGH + CAVERN.FIRE_OVER;
  const fire = new THREE.Mesh(
    new THREE.CylinderGeometry(CAVERN.FIRE_TOP_R, CAVERN.FIRE_R, FIRE_H, 40, 1, true),
    fireMat,
  );
  fire.position.y = FIJI_SEA + FIRE_H / 2;
  fire.renderOrder = 6;
  const pool = new THREE.Mesh(new THREE.CircleGeometry(CAVERN.POOL_R, 56), lavaMat);
  pool.rotation.x = -Math.PI / 2;
  const light = new THREE.PointLight(new THREE.Color(1, 0.45, 0.15), 0, CAVERN.REACH, 1);
  let poolAt = { x: 0, y: 0 };
  const flowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.6, 0.5, 0.08),
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2, 0.7, 0.15),
    toneMapped: false,
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(VOLCANO.TOP, 2.2, 6, 64), glowMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = FIJI_SEA + VOLCANO.HIGH;
  const bombGeo = new THREE.IcosahedronGeometry(2.6, 0);
  const bombs = new THREE.InstancedMesh(bombGeo, glowMat, BOMBS.N);
  bombs.frustumCulled = false;
  const smokeTex = smokeTexture();
  const SMOKE = 28;
  const puffs: THREE.Sprite[] = [];
  for (let i = 0; i < SMOKE; i++) {
    const m = new THREE.SpriteMaterial({
      map: smokeTex,
      color: new THREE.Color(0.42, 0.36, 0.34),
      transparent: true,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(m);
    puffs.push(sp);
  }
  const holder = new THREE.Group();
  holder.add(rim, bombs, lake, fire, ...puffs);
  group.add(holder, pool);
  let lap = Number.NaN;
  let cone: THREE.Mesh | null = null;
  let cave: THREE.Mesh | null = null;
  let flows: THREE.Mesh | null = null;
  let centre = { x: 0, y: 0 };
  const clearCone = () => {
    for (const m of [cone, cave, flows]) {
      if (!m) continue;
      holder.remove(m);
      if (m !== cave) m.geometry.dispose();
    }
    if (cave) cave.geometry.deleteAttribute('position');
    cave?.geometry.dispose();
    cone = null;
    cave = null;
    flows = null;
  };
  const setLap = (l: number) => {
    lap = l;
    clearCone();
    centre = volcanoCentre(track, l);
    const g = buildCone(roadThrough(track, l), centre.x, centre.y);
    cone = new THREE.Mesh(g.outer, coneMat);
    cave = new THREE.Mesh(g.inner, caveMat);
    flows = new THREE.Mesh(g.flows, flowMat);
    holder.add(cone, cave, flows);
    poolAt = pointAt(track, l * LAP + CAVERN.POOL_AT, 0);
  };
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pv = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const view: FijiVolcanoView = {
    group,
    light,
    inside: 0,
    update(ox, oy, s, t, camZ = 0) {
      const l = volcanoLap(s);
      group.visible = l !== null;
      if (l === null) {
        light.intensity = 0;
        view.inside = 0;
        return;
      }
      if (l !== lap) setLap(l);
      holder.position.set(centre.x - ox, 0, -(centre.y - oy));
      pool.position.set(poolAt.x - ox, FIJI_SEA + 0.4, -(poolAt.y - oy));
      // The fire column's light, from its middle, a little up; brightest as you come near.
      const d = Math.hypot(centre.x - ox, centre.y - oy);
      light.position.set(centre.x - ox, FIJI_SEA + 40, -(centre.y - oy));
      light.intensity = CAVERN.LIGHT * Math.max(0, 1 - d / (CAVERN.REACH * 1.2));
      view.inside = insideCone(d, camZ - FIJI_SEA);
      lavaMat.uniforms.uTime.value = t;
      fireMat.uniforms.uTime.value = t;
      for (let i = 0; i < BOMBS.N; i++) {
        const b = bombAt(i, t);
        pv.set(b.x, FIJI_SEA + b.z, -b.y);
        m4.compose(pv, q, one);
        bombs.setMatrixAt(i, m4);
      }
      bombs.instanceMatrix.needsUpdate = true;
      // The smoke: puffs rising out of the crater, drifting downwind, spreading and fading.
      const LIFE = 16;
      for (let i = 0; i < SMOKE; i++) {
        const k = (t / LIFE + i / SMOKE) % 1;
        const sp = puffs[i];
        const up = k * 260;
        sp.position.set(
          Math.sin(i * 1.7) * 12 + up * 0.35,
          FIJI_SEA + VOLCANO.HIGH + 6 + up,
          Math.cos(i * 2.3) * 12 - up * 0.12,
        );
        const size = 40 + k * 140;
        sp.scale.set(size, size, 1);
        (sp.material as THREE.SpriteMaterial).opacity = 0.55 * Math.min(1, k * 6) * (1 - k);
      }
    },
    dispose() {
      clearCone();
      caveMat.dispose();
      lavaMat.dispose();
      fireMat.dispose();
      lake.geometry.dispose();
      fire.geometry.dispose();
      pool.geometry.dispose();
      light.dispose();
      coneMat.dispose();
      flowMat.dispose();
      glowMat.dispose();
      rim.geometry.dispose();
      bombGeo.dispose();
      bombs.dispose();
      smokeTex.dispose();
      for (const p of puffs) p.material.dispose();
    },
  };
  return view;
}
