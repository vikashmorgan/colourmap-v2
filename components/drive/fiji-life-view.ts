/**
 * Drive: Fiji's life, drawn (docs/specs/drive-fiji.md, step 6): the start's fire pots and their
 * bursts, flying fish beside the car, fish leaping over the road, birds round the islands. Where
 * things are: lib/art/fiji-life.ts.
 */

import * as THREE from 'three';
import { islandsBetween } from '@/lib/art/fiji-islands';
import {
  FILM,
  filmAmount,
  hitsJelly,
  JELLIES,
  JELLY,
  lapStartOf,
  shockAmount,
} from '@/lib/art/fiji-jelly';
import {
  BIRDS,
  birdAt,
  birdLift,
  FLYING,
  flameAt,
  flyingFishAt,
  GRID_POTS,
  gridFlame,
  LEAPS,
  leapAt,
  openSea,
  POTS,
  potHit,
  pots,
} from '@/lib/art/fiji-life';
import { RINGS, throughRing, tripAmount } from '@/lib/art/fiji-trip';
import { LAP, lapOf, lapX } from '@/lib/art/fiji-volcano';
import { FIJI_SEA, frameAt, heightAt, pointAt, type Track } from '@/lib/art/track';
import { fishColour, fishGeometry } from './fiji-sea-view';

export interface FijiLifeView {
  group: THREE.Group;
  /** u: the car's place across the road; throttle 0–1 (for the grid pots); racing: whether the
   * race has started (the pots wait for the car to drive through them). */
  update(
    ox: number,
    oy: number,
    s: number,
    u: number,
    t: number,
    throttle: number,
    rise?: number,
  ): void;
  /** How many pots have gone off this run (for tests and the HUD). */
  readonly fired: number;
  /** How strong the psychedelic trip is now (0–1), for the engine's pass: a pink jellyfish hit. */
  readonly trip: number;
  /** How strongly the old-film look is on (0–1): through a film ring. */
  readonly film: number;
  /** Counts that step each time: an electric jellyfish's shock, a ring of fire driven through. */
  readonly shocks: number;
  readonly surges: number;
  /** How strong the shock's crackle is now (0–1). */
  readonly shock: number;
  dispose(): void;
}

/** A flame's colour as it cools (heat 1 to 0): yellow-white, orange, dark red smoke. */
export function flameColour(heat: number, out = new THREE.Color()): THREE.Color {
  const h = Math.min(1, Math.max(0, heat));
  if (h > 0.6) {
    const k = (h - 0.6) / 0.4;
    return out.setRGB(1, 0.45 + 0.45 * k, 0.08 + 0.4 * k, THREE.SRGBColorSpace);
  }
  const k = h / 0.6;
  return out.setRGB(0.18 + 0.82 * k, 0.07 + 0.38 * k, 0.05 + 0.03 * k, THREE.SRGBColorSpace);
}

/** Birds bigger than life (m a unit), so they read against the sky from the road. */
const BIRD_SIZE = 3.5;

/** How many bursts can burn at once. */
const BURSTS = 4;

function birdGeometry(): THREE.BufferGeometry {
  // Two wings off a body along +x, in the flat (y up is three's y): flapped by scaling y.
  const p = [0.5, 0, 0, -0.4, 0, 0, -0.1, 0.25, 1.1, 0.5, 0, 0, -0.1, 0.25, -1.1, -0.4, 0, 0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return g;
}

export function buildFijiLifeView(track: Track): FijiLifeView {
  const group = new THREE.Group();
  const allPots = pots();
  const glow = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.4, 1.1, 0.3),
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const bowlMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(0.25, 0.2, 0.18) });
  const bowlGeo = new THREE.CylinderGeometry(0.9, 0.5, 0.9, 10);
  const flameGeo = new THREE.ConeGeometry(0.55, 1, 8, 1, true);
  flameGeo.translate(0, 0.5, 0);
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const potN = allPots.length + 2;
  const bowls = new THREE.InstancedMesh(bowlGeo, bowlMat, potN);
  const flames = new THREE.InstancedMesh(flameGeo, glow, potN);
  // Normal blending: over the bright sunset an additive fire would sum to white.
  const puffMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const puffs = new THREE.InstancedMesh(puffGeo, puffMat, BURSTS * POTS.N);
  puffs.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(BURSTS * POTS.N * 3),
    3,
  );
  const fishGeo = fishGeometry();
  const flyMat = new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide,
    color: new THREE.Color(0.6, 0.78, 0.95),
  });
  const leapMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const flyers = new THREE.InstancedMesh(fishGeo, flyMat, FLYING.N);
  const leapN = LEAPS.AT.length * 5;
  const leapers = new THREE.InstancedMesh(fishGeo, leapMat, leapN);
  {
    const c = new THREE.Color();
    for (let i = 0; i < leapN; i++) {
      const col = fishColour((i * 0.137) % 1);
      leapers.setColorAt(i, c.setRGB(col[0], col[1], col[2]));
    }
  }
  const birdGeo = birdGeometry();
  const birdMat = new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide,
    color: new THREE.Color(0.95, 0.93, 0.9),
  });
  const BIRD_MAX = BIRDS.N * 6;
  const birds = new THREE.InstancedMesh(birdGeo, birdMat, BIRD_MAX);
  for (const m of [bowls, flames, puffs, flyers, leapers, birds]) {
    m.frustumCulled = false;
    group.add(m);
  }
  // Each pot's place, by lap: worked out once a lap.
  let potLap = Number.NaN;
  let potAt: { x: number; y: number; z: number; u: number; s: number }[] = [];
  const setPotLap = (l: number) => {
    potLap = l;
    const at = (s: number, side: 1 | -1) => {
      const u = side * (track.def.half(s) - POTS.IN);
      const p = pointAt(track, s, u);
      return { x: p.x, y: p.y, z: heightAt(track, s, u), u, s };
    };
    potAt = [
      ...allPots.map((p) => at(l * LAP + p.s, p.side)),
      at(l * LAP + GRID_POTS.AT, 1),
      at(l * LAP + GRID_POTS.AT, -1),
    ];
  };
  /** Bursts burning: which pot, and when it went off. Pots that have gone off this lap. */
  const bursts: { pot: number; at: number }[] = [];
  const spent = new Set<string>();
  let fired = 0;
  // The rings of fire (2026-12-06: "the rainbow circles, make them circles of fire"): flames
  // licking round the ring, white-hot at their roots, red at their tips; through one, a surge.
  const ringMat = new THREE.ShaderMaterial({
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
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  float n = vn(vec2(vUv.x * 60.0, vUv.y * 3.0 - uTime * 4.0)) * 0.6
    + vn(vec2(vUv.x * 140.0 + 7.0, vUv.y * 6.0 - uTime * 7.0)) * 0.4;
  float flame = clamp(n * 1.3 - 0.15, 0.0, 1.0);
  vec3 col = mix(vec3(0.55, 0.04, 0.0), vec3(1.0, 0.55, 0.08), flame);
  col = mix(col, vec3(1.0, 0.95, 0.7), flame * flame * flame);
  gl_FragColor = vec4(col * (1.3 + 1.6 * flame), 1.0);
}`,
    toneMapped: false,
  });
  // Their halo: a fatter, fainter torus of flame, flickering.
  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1, 0.38, 0.06),
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const ringGeo = new THREE.TorusGeometry(RINGS.R, 0.55, 10, 72);
  const haloGeo = new THREE.TorusGeometry(RINGS.R, 1.25, 10, 72);
  const rings = RINGS.AT.map(() => {
    const m = new THREE.Mesh(ringGeo, ringMat);
    m.add(new THREE.Mesh(haloGeo, haloMat));
    return m;
  });
  for (const r of rings) group.add(r);
  // The old-film rings (2026-12-06: "circles that get you into sepia, black and white, with darker
  // edges"): a strip of film bent round, sepia with its sprocket holes, a little flicker.
  const filmMat = new THREE.ShaderMaterial({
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
void main() {
  float holes = step(0.55, fract(vUv.x * 120.0)) * step(0.35, abs(fract(vUv.y * 2.0) - 0.5));
  vec3 base = mix(vec3(0.78, 0.64, 0.44), vec3(0.95, 0.9, 0.8), 0.5 + 0.5 * sin(vUv.x * 600.0));
  float flick = 0.9 + 0.1 * sin(uTime * 23.0) * sin(uTime * 7.0);
  gl_FragColor = vec4(mix(base, vec3(0.08, 0.06, 0.05), holes) * 1.35 * flick, 1.0);
}`,
    toneMapped: false,
  });
  const filmGeo = new THREE.TorusGeometry(RINGS.R, 0.7, 4, 96);
  filmGeo.scale(1, 1, 1.6);
  const films = FILM.AT.map(() => new THREE.Mesh(filmGeo, filmMat));
  for (const r of films) group.add(r);
  // The jellyfish over the road: a glowing bell, a bright heart, trailing threads; pink ones start
  // the trip, electric blue ones crackle and shock.
  // Bodies and threads solid enough to read against the bright sunset; the hearts and the
  // crackle glow.
  const jellyMat = (opacity: number, glowing = false) =>
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity,
      blending: glowing ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
  const jBellGeo = new THREE.SphereGeometry(JELLY.R, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const jDotGeo = new THREE.SphereGeometry(1, 10, 8);
  const jThreadGeo = new THREE.CylinderGeometry(0.05, 0.015, 1, 4, 1, true);
  jThreadGeo.translate(0, -0.5, 0);
  const jMats = [jellyMat(0.72), jellyMat(1, true), jellyMat(0.7), jellyMat(0.95, true)];
  const J_THREADS = 7;
  const J_ARCS = 6;
  const jBells = new THREE.InstancedMesh(jBellGeo, jMats[0], JELLIES.length);
  const jHearts = new THREE.InstancedMesh(jDotGeo, jMats[1], JELLIES.length);
  const jThreads = new THREE.InstancedMesh(jThreadGeo, jMats[2], JELLIES.length * J_THREADS);
  const jArcs = new THREE.InstancedMesh(jThreadGeo, jMats[3], JELLIES.length * J_ARCS);
  for (const [m, n] of [
    [jBells, JELLIES.length],
    [jHearts, JELLIES.length],
    [jThreads, JELLIES.length * J_THREADS],
    [jArcs, JELLIES.length * J_ARCS],
  ] as const) {
    m.frustumCulled = false;
    m.count = 0;
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    group.add(m);
  }
  const PINK = new THREE.Color(1, 0.22, 0.62);
  const PINK_HEART = new THREE.Color(1, 0.8, 0.95);
  const VOLT = new THREE.Color(0.12, 0.55, 1);
  const VOLT_HEART = new THREE.Color(0.85, 0.97, 1);
  /** Jellyfish hit this run, by lap and index: gone for that lap. */
  const popped = new Set<string>();
  let filmAt = Number.NEGATIVE_INFINITY;
  let shockAt = Number.NEGATIVE_INFINITY;
  let film = 0;
  let shock = 0;
  let shocks = 0;
  let surges = 0;
  let tripAt = Number.NEGATIVE_INFINITY;
  let lastS = Number.NaN;
  let trip = 0;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pv = new THREE.Vector3();
  const sv = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const c = new THREE.Color();
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  const put = (x: number, y: number, z: number, ox: number, oy: number) =>
    pv.set(x - ox, z, -(y - oy));

  const view: FijiLifeView = {
    group,
    get trip() {
      return trip;
    },
    get fired() {
      return fired;
    },
    get film() {
      return film;
    },
    get shocks() {
      return shocks;
    },
    get surges() {
      return surges;
    },
    get shock() {
      return shock;
    },
    update(ox, oy, s, u, t, throttle, rise = 0) {
      const lap = lapOf(s);
      const x = lapX(s);
      // The pots: shown round the start only.
      const near = x < POTS.TO + 300 || x > LAP - 400;
      bowls.visible = flames.visible = near;
      if (near) {
        const l = x > LAP - 400 ? lap + 1 : lap;
        if (l !== potLap) setPotLap(l);
        potAt.forEach((p, i) => {
          const key = `${l}:${i}`;
          const grid = i >= allPots.length;
          if (!grid && !spent.has(key) && potHit(p.u, u, s - p.s)) {
            spent.add(key);
            fired++;
            bursts.push({ pot: i, at: t });
            if (bursts.length > BURSTS) bursts.shift();
          }
          put(p.x, p.y, p.z + 0.45, ox, oy);
          m4.compose(pv, q.identity(), sv.set(1, 1, 1));
          bowls.setMatrixAt(i, m4);
          // A spent pot smoulders; a live one burns; the grid pots answer the throttle.
          const h = grid
            ? gridFlame(throttle)
            : spent.has(key)
              ? 0.35
              : 1.3 + 0.25 * Math.sin(t * 9 + i);
          put(p.x, p.y, p.z + 0.85, ox, oy);
          m4.compose(pv, q.identity(), sv.set(1, h, 1));
          flames.setMatrixAt(i, m4);
        });
        bowls.instanceMatrix.needsUpdate = true;
        flames.instanceMatrix.needsUpdate = true;
      }
      // The bursts.
      let np = 0;
      for (const b of bursts) {
        const p = potAt[b.pot];
        if (!p) continue;
        const fr = frameAt(track, p.s);
        const ch = Math.cos(fr.h);
        const sh = Math.sin(fr.h);
        for (let j = 0; j < POTS.N; j++) {
          const f = flameAt(j, t - b.at);
          const idx = np++;
          if (!f) {
            puffs.setMatrixAt(idx, hide);
            continue;
          }
          put(p.x + ch * f.a - sh * f.c, p.y + sh * f.a + ch * f.c, p.z + 1 + f.z, ox, oy);
          m4.compose(pv, q.identity(), sv.setScalar(f.size));
          puffs.setMatrixAt(idx, m4);
          // Yellow-white at the heart, orange, then dark red smoke as it burns out.
          puffs.setColorAt(idx, flameColour(f.heat, c));
        }
      }
      puffs.count = np;
      puffs.instanceMatrix.needsUpdate = true;
      if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
      // Flying fish keep pace beside the car over the open sea.
      const over = heightAt(track, s, 0) - FIJI_SEA;
      const sea = openSea(s, over);
      flyers.visible = sea;
      if (sea) {
        for (let i = 0; i < FLYING.N; i++) {
          const f = flyingFishAt(i, t);
          if (f.k < 0) {
            flyers.setMatrixAt(i, hide);
            continue;
          }
          const fs = s + f.along;
          const side = Math.sign(f.across);
          const p = pointAt(track, fs, side * track.def.half(fs) + f.across);
          const h = frameAt(track, fs).h;
          put(p.x, p.y, FIJI_SEA + f.z, ox, oy);
          q.setFromAxisAngle(up, h);
          // Wings spread: wide across, a little pitch up out of the water and down into it.
          m4.compose(pv, q, sv.setScalar(2.4));
          flyers.setMatrixAt(i, m4);
        }
        flyers.instanceMatrix.needsUpdate = true;
      }
      // Fish leaping over the road, at their spots ahead.
      let nl = 0;
      LEAPS.AT.forEach((at, spot) => {
        const ls = lap * LAP + at;
        const ahead = ls - s;
        for (let n = 0; n < 5; n++) {
          const idx = spot * 5 + n;
          if (ahead < -60 || ahead > 700) {
            leapers.setMatrixAt(idx, hide);
            continue;
          }
          const f = leapAt(spot, n, t);
          if (!f.out) {
            leapers.setMatrixAt(idx, hide);
            continue;
          }
          const fs = ls + f.along;
          const reach = track.def.half(fs) + 7;
          const p = pointAt(track, fs, f.u * reach);
          const deck = heightAt(track, fs, 0);
          const top = Math.max(deck + LEAPS.CLEAR + 2, FIJI_SEA + 6);
          const z = FIJI_SEA + (top - FIJI_SEA) * f.up;
          const h = frameAt(track, fs).h + (Math.PI / 2) * (f.u < 0 ? 1 : -1);
          put(p.x, p.y, z, ox, oy);
          q.setFromAxisAngle(up, h);
          m4.compose(pv, q, sv.setScalar(1.6));
          leapers.setMatrixAt(idx, m4);
          nl++;
        }
      });
      leapers.visible = nl > 0;
      leapers.instanceMatrix.needsUpdate = true;
      // Birds over the islands near the car, lifting as it comes.
      const isles = islandsBetween(track, Math.max(0, s - 300), s + 900).slice(0, 6);
      let nb = 0;
      const me = pointAt(track, s, u);
      for (const isle of isles) {
        const lift = birdLift(Math.hypot(isle.x - me.x, isle.y - me.y));
        for (let i = 0; i < BIRDS.N && nb < BIRD_MAX; i++) {
          const b = birdAt(i + isle.seed * 3, t, lift);
          put(isle.x + b.x, isle.y + b.y, FIJI_SEA + isle.peak + b.z, ox, oy);
          q.setFromAxisAngle(up, b.h);
          m4.compose(pv, q, sv.set(BIRD_SIZE, BIRD_SIZE * (0.25 + 0.75 * b.flap), BIRD_SIZE));
          birds.setMatrixAt(nb++, m4);
        }
      }
      birds.count = nb;
      birds.instanceMatrix.needsUpdate = true;
      // The rings: stand each over the road, facing along it; through one, the trip begins.
      ringMat.uniforms.uTime.value = t;
      RINGS.AT.forEach((at, i) => {
        const rs = lap * LAP + at;
        const r = rings[i];
        r.visible = rs - s > -40 && rs - s < 1500;
        if (!r.visible) return;
        const p = pointAt(track, rs, 0);
        put(p.x, p.y, heightAt(track, rs, 0) + RINGS.UP, ox, oy);
        r.position.copy(pv);
        r.rotation.set(0, frameAt(track, rs).h + Math.PI / 2, 0);
        const halo = r.children[0] as THREE.Mesh;
        halo.scale.setScalar(1 + 0.04 * Math.sin(t * 9 + i) + 0.03 * Math.sin(t * 23));
        // A ring of fire: through it, a surge (no longer the trip: that's the jellyfish's now).
        if (Number.isFinite(lastS) && throughRing(rs, lastS, s, u)) surges++;
      });
      haloMat.opacity = 0.3 + 0.08 * Math.sin(t * 13) * Math.sin(t * 5.3);
      // The film rings.
      filmMat.uniforms.uTime.value = t;
      FILM.AT.forEach((at, i) => {
        const rs = lap * LAP + at;
        const r = films[i];
        r.visible = rs - s > -40 && rs - s < 1500;
        if (!r.visible) return;
        const p = pointAt(track, rs, 0);
        put(p.x, p.y, heightAt(track, rs, 0) + RINGS.UP, ox, oy);
        r.position.copy(pv);
        r.rotation.set(0, frameAt(track, rs).h + Math.PI / 2, t * 0.4);
        if (Number.isFinite(lastS) && throughRing(rs, lastS, s, u)) filmAt = t;
      });
      // The jellyfish: bob and pulse over the road; drive into one and it bursts.
      const l0 = lapStartOf(s);
      let jb = 0;
      let jt = 0;
      let ja = 0;
      JELLIES.forEach((j, i) => {
        const js = l0 + j.s;
        const key = `${Math.round(l0)}:${i}`;
        if (popped.has(key) || js - s < -30 || js - s > 900) return;
        if (Number.isFinite(lastS) && hitsJelly(j, l0, s, u, rise)) {
          popped.add(key);
          if (j.kind === 'trip') tripAt = t;
          else {
            shockAt = t;
            shocks++;
          }
          return;
        }
        const p = pointAt(track, js, j.u);
        const pulse = Math.sin(t * 2.4 + i * 1.3);
        const bob = 0.35 * Math.sin(t * 1.1 + i);
        put(p.x, p.y, heightAt(track, js, j.u) + JELLY.UP + bob, ox, oy);
        const bx = pv.x;
        const by = pv.y;
        const bz = pv.z;
        const volt = j.kind === 'shock';
        q.identity();
        m4.compose(pv, q, sv.set(1 + 0.15 * pulse, 0.85 - 0.15 * pulse, 1 + 0.15 * pulse));
        jBells.setMatrixAt(jb, m4);
        jBells.setColorAt(jb, volt ? VOLT : PINK);
        m4.compose(pv.set(bx, by + 0.25, bz), q, sv.setScalar(0.38));
        jHearts.setMatrixAt(jb, m4);
        jHearts.setColorAt(jb, volt ? VOLT_HEART : PINK_HEART);
        jb++;
        for (let k = 0; k < J_THREADS; k++) {
          const a = (k / J_THREADS) * Math.PI * 2;
          const len = 1.3 + 0.35 * Math.sin(t * 1.6 + k + i);
          q.setFromAxisAngle(sv.set(Math.cos(a), 0, Math.sin(a)), 0.15 * Math.sin(t * 2 + k));
          m4.compose(
            pv.set(bx + Math.cos(a) * 0.8, by, bz + Math.sin(a) * 0.8),
            q,
            sv.set(1, len, 1),
          );
          jThreads.setMatrixAt(jt, m4);
          jThreads.setColorAt(jt++, volt ? VOLT : PINK);
        }
        // The electric kind crackles: short bolts flicking out from it at random.
        if (volt)
          for (let k = 0; k < J_ARCS; k++) {
            const seed = Math.floor(t * 14) + k * 31 + i * 7;
            const r1 = Math.sin(seed * 12.9898) * 43758.5453;
            const r2 = Math.sin(seed * 78.233) * 12345.678;
            const fa = r1 - Math.floor(r1);
            const fb = r2 - Math.floor(r2);
            q.setFromEuler(new THREE.Euler(fa * Math.PI * 2, fb * Math.PI * 2, (fa + fb) * 3));
            m4.compose(pv.set(bx, by, bz), q, sv.set(0.6, 1.2 + fa * 1.6, 0.6));
            jArcs.setMatrixAt(ja, m4);
            jArcs.setColorAt(ja++, VOLT_HEART);
          }
      });
      for (const [m, n] of [
        [jBells, jb],
        [jHearts, jb],
        [jThreads, jt],
        [jArcs, ja],
      ] as const) {
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
      lastS = s;
      trip = tripAmount(t - tripAt);
      film = filmAmount(t - filmAt);
      shock = shockAmount(t - shockAt);
    },
    dispose() {
      for (const g of [bowlGeo, flameGeo, puffGeo, fishGeo, birdGeo]) g.dispose();
      ringGeo.dispose();
      for (const g of [haloGeo, filmGeo, jBellGeo, jDotGeo, jThreadGeo]) g.dispose();
      for (const m of [haloMat, filmMat, ...jMats]) m.dispose();
      for (const m of [jBells, jHearts, jThreads, jArcs]) m.dispose();
      for (const m of [ringMat, glow, puffMat, bowlMat, flyMat, leapMat, birdMat]) m.dispose();
      for (const m of [bowls, flames, puffs, flyers, leapers, birds]) m.dispose();
    },
  };
  return view;
}
