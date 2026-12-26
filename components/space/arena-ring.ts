/**
 * The Broken Ring: a fight on the piece that broke off the fallen ring (lib/art/duel-arenas.ts). It
 * lies in the dunes like the back of a whale, its last ribs standing at both ends, and it faces the
 * ring it came from with the orange moon inside. The Force wakes the whole ring: its light runs round
 * to the break, and the moon's light falls through it on one spot.
 */

import * as THREE from 'three';
import { ARENAS, FORCE } from '@/lib/art/duel-arenas';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { FALLEN_RING, RING_GAP } from '@/lib/art/mars-ring';
import { MARS_GROUND } from '@/lib/art/space';
import {
  type ArenaView,
  BIG,
  blows,
  copperSkin,
  deckSkin,
  floorMesh,
  floorSkin,
  floorState,
  forged,
  freeAll,
  heldFor,
  NEAR,
  NEAR_GLSL,
  shrunk,
  specks,
  TAU,
  V,
} from './arena-kit';
import { type Forge, halos, type Paint, PULSE } from './copper';
import { NOISE } from './hull-skin';
import { inAir } from './mars-air';
import { SAND, SAND_GLSL } from './mars-dunes';

const m = (v: number) => v * BIG;
const plan = ARENAS.ring;

/** The piece: the ring's own bend, half as wide as it is broad, its top this far under the floor. */
const HULL = { bend: FALLEN_RING.r, wide: 59, thick: 40, under: 0.95 };
/** Its middle line lies this far under the floor. */
const MID = HULL.thick + HULL.under;
/** A place on the hull: `t` round the ring's bend, `a` round the band (0 on top, toward +z), `k` of
 * its full size. */
function onHull(t: number, a: number, k = 1): THREE.Vector3 {
  const r = HULL.bend + HULL.thick * k * Math.cos(a);
  return V(r * Math.sin(t), r * Math.cos(t) - HULL.bend - MID, HULL.wide * k * Math.sin(a));
}

/** A length of the hull from t0 to t1, from a0 to a1 round it. */
function plates(
  f: Forge,
  [t0, t1]: [number, number],
  k: number,
  paint: Paint,
  { steps = 40, round = 72, a0 = -Math.PI, a1 = Math.PI, torn = 0 } = {},
) {
  const g = new THREE.PlaneGeometry(1, 1, steps, round);
  const [p, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i) + 0.5, p.getY(i) + 0.5];
    const a = a0 + (a1 - a0) * v;
    // The two ends are torn: every strip of plate stops somewhere else.
    const rag = torn * (0.5 * Math.sin(a * 9) + 0.3 * Math.sin(a * 23 + 1) + 0.2 * Math.sin(a * 5));
    const mid = (t0 + t1) / 2;
    const t = mid + (t0 + (t1 - t0) * u - mid) * (1 + rag);
    const q = onHull(t, a, k).multiplyScalar(BIG);
    p.setXYZ(i, q.x, q.y, q.z);
    uv.setXY(i, (t * HULL.bend * BIG) / 26, (a * 50 * BIG) / 26);
  }
  // Seen from outside.
  g.index?.array.reverse();
  g.computeVertexNormals();
  f.add(g, paint);
}

/** A rib of the hull standing free: from a0 to a1 round it. */
function rib(f: Forge, t: number, a0: number, a1: number, k: number, w: number, paint: Paint) {
  const n = 9;
  f.pipe(
    Array.from({ length: n }, (_, i) => {
      const q = onHull(t, a0 + ((a1 - a0) * i) / (n - 1), k);
      return [m(q.x), m(q.y), m(q.z)] as [number, number, number];
    }),
    m(w),
    paint,
    10,
  );
}

/** The last ribs of the ring's inner frame, risen out of the deck on both sides: x, height, reach. */
const HORNS: [number, number, number][] = [
  [27, 17, 7],
  [36, 13, 9],
  [45, 9, 11],
];

/** One horn through these points: broad at its foot, thin at its tip, flat like a ship's frame. */
function horn(f: Forge, bend: THREE.Vector3[]) {
  const line = new THREE.CatmullRomCurve3(bend.map((q) => q.multiplyScalar(BIG)));
  const [n, round] = [36, 12];
  const g = new THREE.TubeGeometry(line, n, 1, round, false);
  const [p, uv] = [g.attributes.position, g.attributes.uv];
  const q = V(0, 0, 0);
  for (let i = 0; i <= n; i++) {
    const mid = line.getPointAt(i / n);
    const w = m(1.15 * (1 - i / n) ** 0.7 + 0.12);
    for (let j = 0; j <= round; j++) {
      const k = i * (round + 1) + j;
      q.fromBufferAttribute(p, k).sub(mid);
      p.setXYZ(k, mid.x + q.x * w * 0.62, mid.y + q.y * w, mid.z + q.z * w);
      uv.setXY(k, uv.getX(k) * 9, uv.getY(k) * 3);
    }
  }
  g.computeVertexNormals();
  f.add(g, 'burnt');
}

function wreck(f: Forge) {
  plates(f, [-0.155, 0.155], 1, 'copper', { torn: 0.09 });
  plates(f, [-0.2, 0.2], 0.9, 'iron', { steps: 24, round: 40, torn: 0.05 });
  // Broad collars where its sections were joined, clear of the floor.
  for (const t of [0.062, 0.098, 0.134])
    for (const s of [-1, 1]) {
      plates(f, [s * t - 0.0035, s * t + 0.0035], 1.018, 'burnt', { steps: 2 });
      plates(f, [s * (t + 0.013) - 0.0009, s * (t + 0.013) + 0.0009], 1.01, 'sand', { steps: 2 });
    }
  // Bare ribs and rails run on past the tear.
  for (const s of [-1, 1]) {
    for (const t of [0.166, 0.177, 0.188, 0.199]) rib(f, s * t, -1.9, 1.9, 0.98, 0.8, 'burnt');
    for (const a of [-1.15, -0.55, 0.55, 1.15]) {
      const line = [0.12, 0.15, 0.18, 0.206].map((t) => {
        const q = onHull(s * t, a, 1.01).multiplyScalar(BIG);
        return [q.x, q.y, q.z] as [number, number, number];
      });
      f.pipe(line, m(0.7), 'sand', 8);
    }
  }
  // Its round windows, along both flanks, a few of them still warm.
  for (const side of [-1, 1])
    for (let i = -8; i <= 8; i++) {
      const [t, a] = [i * 0.0165, side * 0.98];
      const at = onHull(t, a, 1);
      const out = onHull(t, a, 1.1).sub(at).normalize();
      const face = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), out);
      f.at(m(at.x), m(at.y), m(at.z), face, () => {
        f.hoop(m(2.1), m(0.34), m(0.1), 'burnt', 0, TAU, 32);
        if (i % 3 === 0) f.shaft([m(1.9), m(1.9), m(0.1)], [0, 0, 0], 'iron', { seg: 24 });
        else f.pane(m(1.95), m(0.12), 24);
      });
      if (i % 3 !== 0)
        f.lamp(m(at.x + out.x * 2), m(at.y + out.y * 2), m(at.z + out.z * 2), m(14), 0.9, m(4));
    }
  // The horns: pairs of ribs, tall by the floor and lower going away, bent in as they rise.
  for (const [x, high, reach] of HORNS)
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const bend: [number, number, number][] = [
          [x, -3, sz * reach],
          [x + 1.5, high * 0.3, sz * (reach + 1.6)],
          [x + 1.2, high * 0.65, sz * (reach + 1.2)],
          [x - 1.4, high, sz * (reach - 1.6)],
        ];
        horn(
          f,
          bend.map(([a, b, c]) => V(sx * a, b, c)),
        );
      }
}

/** The deck laid on its back: one round drum, its edge lit from under. */
function deck(f: Forge) {
  f.shaft([m(15.2), m(14.3), m(2.4)], [0, m(-2.42), 0], 'burnt', { seg: 84, plate: 9 });
  f.hoop(m(14.25), m(0.14), m(-0.04), 'copper', 0, TAU, 110);
  f.hoop(m(14.62), m(0.05), m(-0.62), 'neon', 0, TAU, 110);
  // Low bollards round it, with nothing between them: the drop stays in sight.
  f.round(28, () => {
    f.shaft([m(0.22), m(0.15), m(0.34)], [m(14.25), 0, 0], 'sand', { seg: 12, plate: 2 });
  });
}

/** Where the ring drawn in the floor is broken, as the real one is, seen from here. */
const GAP: [number, number] = [RING_GAP[0] - Math.PI, RING_GAP[1] - Math.PI];
/** Worn copper with the ring and its moon laid in it, and sand blown in over the edge. */
const LOOK = `
  float far = length(vAirP - cameraPosition);
  float wide = cFbm(vec3(vF * 0.2, 1.0)); float mid = cFbm(vec3(vF * 0.8, 5.0)); float fine = cFbm(vec3(vF * 3.0, 4.0));
  // Square plates in rows, riveted along every side, as the ring's own skin is.
  vec2 pq = vec2(vF.x + 1.25 * mod(floor(vF.y / 2.5), 2.0), vF.y) / 2.5; vec2 pe = min(fract(pq), 1.0 - fract(pq)) * 2.5; float tone = cHash(vec3(floor(pq), 3.0));
  float edge = min(pe.x, pe.y); float seam = smoothstep(0.026 + px, 0.018, edge);
  vec2 rv = abs(fract(vF / 0.3125) - 0.5) * 0.3125; float rivet = pe.x < pe.y ? length(vec2(pe.x - 0.12, rv.y)) : length(vec2(pe.y - 0.12, rv.x));
  rivet = smoothstep(0.050, 0.022, rivet) * smoothstep(0.012, 0.004, px);
  float brushed = cNoise(vec3(vF * 5.0, 2.0));
  vec3 c = mix(vec3(0.085, 0.040, 0.026), vec3(0.30, 0.138, 0.070), 0.14 + 0.36 * tone + 0.42 * wide) * (0.84 + 0.28 * brushed);
  // Rubbed bright where the plates stand proud, and the green-grey of old copper in the hollows.
  c = mix(c, vec3(0.46, 0.27, 0.15), 0.30 * smoothstep(0.16, 0.04, edge) * smoothstep(0.42, 0.62, mid)); c = mix(c, vec3(0.17, 0.125, 0.085), 0.35 * smoothstep(0.55, 0.75, mid));
  c *= 1.0 - 0.75 * seam; c *= 1.0 + 0.5 * rivet;
  fMetal = 0.84; fRough = 0.40 + 0.14 * tone + 0.2 * smoothstep(0.45, 0.75, wide); fHigh = 0.005 * rivet + 0.0015 * fine - 0.012 * seam;
  // The ring: a broad band with its collars, open where the great one broke.
  float R = 9.4; float inGap = smoothstep(0.012, -0.012, max(${GAP[0].toFixed(3)} - a, a - ${GAP[1].toFixed(3)}));
  float band = smoothstep(0.52 + px, 0.52 - px, abs(r - R)) * (1.0 - inGap);
  float collar = smoothstep(0.42, 0.36, abs(fract(a / 6.2831853 * 34.0) - 0.5)) * smoothstep(0.40, 0.36, abs(r - R));
  float lip = max(stroke(r - R - 0.52, 0.035, px), stroke(r - R + 0.52, 0.035, px)) * (1.0 - inGap);
  vec3 gold = vec3(0.86, 0.50, 0.17) * (0.8 + 0.3 * brushed);
  c = mix(c, mix(vec3(0.12, 0.05, 0.028), vec3(0.52, 0.27, 0.13), collar) * (0.8 + 0.4 * fine), band); c = mix(c, gold, lip); fMetal = mix(fMetal, 0.92, max(band, lip)); fRough = mix(fRough, 0.36, max(band, lip));
  // The moon in it: pale worn metal with its seas and craters, a little low and to one side.
  vec2 mp = vF - vec2(-0.9, 1.6); float mr = length(mp); float disc = smoothstep(4.3 + px, 4.3 - px, mr);
  float sea = cFbm(vec3(mp * 0.42, 11.0)); float pits = 0.0;
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 1.05 : 2.3; vec2 g = mp * s + 7.0 * float(i); vec2 id = floor(g); vec2 q = fract(g) - 0.5; float h = cHash(vec3(id, 4.0)); float d = length(q + (vec2(cHash(vec3(id, 6.0)), cHash(vec3(id, 9.0))) - 0.5) * 0.4) / (0.10 + 0.22 * h); pits += (smoothstep(1.2, 1.0, d) * smoothstep(0.72, 1.0, d) - 0.55 * smoothstep(0.95, 0.4, d)) * (i == 0 ? 1.0 : 0.6); }
  vec3 pale = mix(vec3(0.34, 0.195, 0.112), vec3(0.135, 0.064, 0.036), smoothstep(0.40, 0.62, sea)) * (0.85 + 0.25 * fine) * (1.0 + 0.32 * pits);
  c = mix(c, pale, disc); fMetal = mix(fMetal, 0.45, disc); fRough = mix(fRough, 0.62, disc); fHigh = mix(fHigh, 0.02 * pits, disc);
  c = mix(c, gold, stroke(mr - 4.3, 0.035, px));
  // Sand, blown in from the edge and lying in the low places.
  float drift = smoothstep(11.6, 15.4, r + 5.0 * (wide - 0.5) + 1.8 * (mid - 0.5)); drift = max(drift, 0.46 * smoothstep(0.62, 0.74, wide) * (1.0 - disc));
  float lies = smoothstep(0.35, 0.65, drift + 0.35 * (fine - 0.5));
  c = mix(c, marsSand(vAirP.xz, far) * (0.42 + 0.3 * fine), 0.9 * lies); fMetal *= 1.0 - lies; fRough = mix(fRough, 0.95, lies); fHigh = mix(fHigh, 0.02 * mid, lies);
  diffuseColor.rgb = c;
  // The pulse runs round the ring to the break, as it does in the great one; the Force hurries it.
  float s = struck(vF); float open = 1.0 - lies;
  float go = fract((a - ${GAP[1].toFixed(3)}) / 6.2831853); float hair = stroke(r - R, 0.05, px) * (1.0 - inGap);
  float slow = pow(floorBreath(go * 6.0), 2.0);
  fGlow += vec3(1.0, 0.46, 0.13) * hair * open * (0.16 + 0.5 * slow + 1.5 * s);
  fGlow += vec3(1.0, 0.50, 0.17) * s * open * (0.4 * seam + 0.25 * lip + 0.04);
  if (uForce.z >= 0.0 && uForce.z < ${FORCE.ring.over.toFixed(2)}) {
    float soon = clamp(uForce.z / ${FORCE.ring.wind.toFixed(2)}, 0.0, 1.0); float gone = smoothstep(${FORCE.ring.over.toFixed(2)}, ${FORCE.ring.land.toFixed(2)}, uForce.z);
    // Both ways round from the bottom until the light meets at the break.
    float run = smoothstep(0.02, -0.02, abs(go - 0.5) * 2.0 - soon);
    fGlow += vec3(1.0, 0.62, 0.26) * hair * run * gone * 1.5; fGlow += vec3(1.0, 0.62, 0.30) * disc * soon * gone * (0.03 + 0.05 * (1.0 + pits));
    // The spot it will fall on: a ring closing in, then a pool of light.
    float d = length(vF - uForce.xy); float landed = step(1.0, soon);
    fGlow += vec3(1.0, 0.70, 0.36) * (stroke(d - mix(4.2, ${FORCE.ring.r.toFixed(2)}, soon), 0.05, px) * soon * 1.2 + 0.22 * soon * smoothstep(${FORCE.ring.r.toFixed(2)}, 0.6, d)) * gone;
    fGlow += vec3(1.0, 0.72, 0.40) * landed * gone * (0.5 * smoothstep(${FORCE.ring.r.toFixed(2)} + 0.15, ${FORCE.ring.r.toFixed(2)} - 0.4, d) + 0.2 * exp(-max(d - ${FORCE.ring.r.toFixed(2)}, 0.0) * 0.9));
  }`;

/** The way the light falls: steep, from the moon's side. */
const FALL = V(-0.1, 1, -0.42).normalize();
/** The moon's light coming down on a spot: a clear shaft with a brighter heart, dust turning in it. */
function moonbeam() {
  const uOn = { value: 0 };
  const uFall = { value: 0 };
  const high = 60;
  const shaft = (r: number, strength: number) => {
    const g = new THREE.CylinderGeometry(r * 1.7, r, high, 48, 1, true).translate(0, high / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), FALL));
    const mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uOn, uFall, uT: PULSE, uNear: NEAR },
        vertexShader: `varying vec2 vU; varying vec3 vN; varying vec3 vE;
          void main(){ vU = uv; vec4 v = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vE = -v.xyz; gl_Position = projectionMatrix * v; }`,
        fragmentShader: `uniform float uOn; uniform float uFall; uniform float uT; varying vec2 vU; varying vec3 vN; varying vec3 vE; ${NOISE} ${NEAR_GLSL}
          void main(){ float e = abs(dot(normalize(vN), normalize(vE)));
            vec2 c = vec2(cos(vU.x * 6.2832), sin(vU.x * 6.2832));
            float rays = 0.55 + 0.8 * cNoise(vec3(c * 3.2, uT * 0.25)) * cNoise(vec3(c * 9.0, uT * 0.4 + 5.0)) * 2.0;
            float dust = 0.75 + 0.5 * cNoise(vec3(c * 2.0, vU.y * 26.0 + uT * 0.8));
            // It comes down from above, and thins away up there.
            float down = smoothstep(1.0 - uFall - 0.04, 1.0 - uFall + 0.04, vU.y); float up = 1.0 - smoothstep(0.25, 1.0, vU.y);
            gl_FragColor = vec4(vec3(1.0, 0.72, 0.42) * e * e * rays * dust * down * up * uOn * veil() * ${strength.toFixed(2)}, 1.0); }`,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
    );
    mesh.renderOrder = 7;
    mesh.frustumCulled = false;
    return mesh;
  };
  const { r } = FORCE.ring;
  const light = new THREE.PointLight('#ffc080', 0, 30, 1.6);
  light.position.copy(FALL).multiplyScalar(4.2);
  const group = new THREE.Group();
  group.add(shaft(r * 1.02, 0.3), shaft(r * 0.55, 0.3), light);
  group.visible = false;
  return { group, uOn, uFall, light };
}

/** The great ring waking: a line of light round its inner edge, from its foot up to the break. */
function wakingRing() {
  const uGo = { value: 0 };
  const uOn = { value: 0 };
  const from = RING_GAP[1];
  const arc = TAU - (RING_GAP[1] - RING_GAP[0]);
  const group = new THREE.Group();
  const { x, y, z, r, thick, yaw } = FALLEN_RING;
  for (const [t, k] of [
    [7, 0.95],
    [30, 0.22],
  ]) {
    const g = new THREE.TorusGeometry(r - thick * 1.04, t, 8, 160, arc).rotateZ(from);
    const mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uGo, uOn },
        vertexShader: `varying vec2 vU; varying vec3 vN; varying vec3 vE;
          void main(){ vU = uv; vec4 v = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vE = -v.xyz; gl_Position = projectionMatrix * v; }`,
        fragmentShader: `uniform float uGo; uniform float uOn; varying vec2 vU; varying vec3 vN; varying vec3 vE;
          void main(){ float e = abs(dot(normalize(vN), normalize(vE))); float d = abs(vU.x - 0.56) * 2.0;
            float lit = smoothstep(uGo + 0.02, uGo - 0.05, d); float head = exp(-pow((d - uGo) * 16.0, 2.0));
            gl_FragColor = vec4(vec3(1.0, 0.56, 0.20) * (lit * 0.75 + head) * pow(e, 1.6) * uOn * ${k.toFixed(2)}, 1.0); }`,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    mesh.renderOrder = 4;
    group.add(mesh);
  }
  group.position.set(x, y + MARS_GROUND, z);
  group.rotation.y = yaw;
  group.visible = false;
  return { group, uGo, uOn };
}

export function ringArena(): ArenaView {
  const group = new THREE.Group();
  const stage = new THREE.Group();
  stage.position.set(...plan.at);
  stage.rotation.y = plan.yaw;
  group.add(stage);
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -plan.yaw);
  const dress = (x: THREE.Material) => {
    if (!x.userData.air) inAir(x, { key: `ring-${x.type}` });
  };
  const still = forged(wreck, { sun, metal: copperSkin(), dress });
  const round = forged(deck, { sun, metal: deckSkin(), dress });
  stage.add(still.group, round.group, shrunk(halos(still.spills, PULSE)));

  const state = floorState();
  const floor = floorMesh(
    inAir(floorSkin('ring', state, LOOK, SAND_GLSL), {
      key: 'duel-ring',
      ownSand: true,
      flat: true,
      uniforms: { uDunes: SAND.uDunes },
    }),
    14.2,
  );
  const beam = moonbeam();
  const great = wakingRing();
  group.add(great.group);
  stage.add(floor, beam.group, specks(420, { r: 30, high: 13, colour: '#ffb870', rise: 0.05 }));
  const { wind, land, over } = FORCE.ring;
  return {
    id: 'ring',
    group,
    stage,
    step: blows(state),
    force(at, age) {
      state.uForce.value.set(at[0], at[1], age);
      const on = age >= 0 && age < over;
      great.group.visible = on;
      great.uGo.value = Math.min(1, Math.max(0, age / wind)) * 1.15;
      great.uOn.value = heldFor(age, 0.15, land, over);
      // It is on the floor the moment it lands.
      const lit =
        age < wind * 0.8 || !on
          ? 0
          : heldFor(age - wind * 0.8, 0.1, land - wind * 0.8, over - wind * 0.8);
      beam.group.visible = lit > 0;
      beam.group.position.set(at[0], 0, at[1]);
      beam.uFall.value = Math.min(1, Math.max(0, (age - wind * 0.8) / (wind * 0.2)));
      beam.uOn.value = lit;
      beam.light.intensity = 170 * lit;
    },
    dispose: () => freeAll(group),
  };
}
