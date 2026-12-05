/**
 * Drive: Fiji's life, drawn (docs/specs/drive-fiji.md, step 6): the start's fire pots and their
 * bursts, flying fish beside the car, fish leaping over the road, birds round the islands. Where
 * things are: lib/art/fiji-life.ts.
 */

import * as THREE from 'three';
import { islandsBetween } from '@/lib/art/fiji-islands';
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
  update(ox: number, oy: number, s: number, u: number, t: number, throttle: number): void;
  /** How many pots have gone off this run (for tests and the HUD). */
  readonly fired: number;
  /** How strong the psychedelic trip is now (0–1), for the engine's pass. */
  readonly trip: number;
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
  // The rings of the trip: rainbow light, turning slowly through its hues.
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
vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
void main() {
  gl_FragColor = vec4(hue(vUv.x + uTime * 0.05) * 1.6, 1.0);
}`,
    toneMapped: false,
  });
  const ringGeo = new THREE.TorusGeometry(RINGS.R, 0.55, 10, 72);
  const rings = RINGS.AT.map(() => new THREE.Mesh(ringGeo, ringMat));
  for (const r of rings) group.add(r);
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
    update(ox, oy, s, u, t, throttle) {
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
        if (Number.isFinite(lastS) && throughRing(rs, lastS, s, u)) tripAt = t;
      });
      lastS = s;
      trip = tripAmount(t - tripAt);
    },
    dispose() {
      for (const g of [bowlGeo, flameGeo, puffGeo, fishGeo, birdGeo]) g.dispose();
      ringGeo.dispose();
      for (const m of [ringMat, glow, puffMat, bowlMat, flyMat, leapMat, birdMat]) m.dispose();
      for (const m of [bowls, flames, puffs, flyers, leapers, birds]) m.dispose();
    },
  };
  return view;
}
