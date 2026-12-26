/**
 * The Red Lake: a fight on an iron floor held over the liquid at the bottom of the Deep Mine
 * (lib/art/duel-arenas.ts). The floor is six-sided plates with the lake's light in the gaps. It
 * rides on great springs; six legs stand round it and carry a toothed ring that turns overhead. The
 * Force opens a plate and the lake shoots up through it.
 */

import * as THREE from 'three';
import { mineAt, MINE as PIT } from '@/lib/art/deep-mine';
import { ARENAS, FLOOR_R, FORCE } from '@/lib/art/duel-arenas';
import { breath } from '@/lib/art/mars-breath';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import {
  type ArenaView,
  BIG,
  blows,
  copperSkin,
  floorMesh,
  floorSkin,
  floorState,
  forged,
  freeAll,
  heldFor,
  NEAR,
  NEAR_GLSL,
  NOISE_ONLY,
  shrunk,
  specks,
  TAU,
  V,
} from './arena-kit';
import { type Forge, halos, PULSE } from './copper';
import { inPit, LIQUID } from './deep-mine-skin';
import { NOISE } from './hull-skin';
import { inAir } from './mars-air';
import { fires } from './mars-fire';
import {
  BOWL,
  burner,
  COIL,
  chimney,
  coil,
  drive,
  gear,
  ramAt,
  ramFrame,
  ramHead,
  ramSpring,
} from './spring-works';
import { TALL, trueSize } from './true-size';

/** Metres into the forge's own size. */
const m = (v: number) => v * BIG;
const plan = ARENAS.mine;
/** The lake's face, seen from the floor (m). */
const LAKE_Y = -17;
/** The six legs: how far out they stand, how high the ring they carry hangs. */
const LEG = { r: 24.5, up: 19 };
const legAt = (i: number) => ((i + 0.5) / 6) * TAU;

/** How far behind the floor the pit's wall is at the floor's own height, so the bridge meets rock. */
export const BRIDGE_END = (() => {
  const a = Math.atan2(plan.at[2] - PIT.z, plan.at[0] - PIT.x);
  const mid = Math.hypot(plan.at[2] - PIT.z, plan.at[0] - PIT.x);
  const level = plan.at[1] - MARS_GROUND;
  const turn = a < 0 ? a + TAU : a;
  let r: number = PIT.r;
  // Down the wall until it is lower than the floor: there the rock reaches in under it.
  for (let q = 0; q <= PIT.turns + 1; q += 0.01) {
    const { p } = mineAt(turn, q);
    r = Math.hypot(p[0], p[2]);
    if (p[1] <= level) break;
  }
  return r - mid;
})();

/** Everything that stands still. */
function works(f: Forge) {
  // The deck under the plates, its rim, and low posts with a chain between them.
  f.shaft([m(13.9), m(14.3), m(0.7)], [0, m(-0.78), 0], 'burnt', { seg: 72, plate: 9 });
  f.hoop(m(13.95), m(0.16), m(-0.04), 'copper', 0, TAU, 96);
  f.hoop(m(14.36), m(0.05), m(-0.45), 'neon', 0, TAU, 96);
  const posts = 24;
  f.round(posts, (i) => {
    // Open at the back, where the bridge comes in.
    if (i === 6) return;
    f.shaft([m(0.13), m(0.1), m(0.5)], [m(13.95), 0, 0], 'burnt', { seg: 10, plate: 2 });
    f.shaft([m(0.16), m(0.12), m(0.1)], [m(13.95), m(0.5), 0], 'sand', { seg: 10, plate: 2 });
  });
  for (let i = 0; i < posts; i++) {
    if (i === 5 || i === 6) continue;
    const at = (k: number): [number, number, number] => {
      const a = (k / posts) * TAU;
      return [Math.cos(a) * m(13.95), m(0.48), Math.sin(a) * m(13.95)];
    };
    f.cable(at(i), at(i + 1), m(0.16), 0.16);
  }
  // Beams under it, and four great springs that carry it out of the lake.
  f.round(6, () => f.box([m(26), m(0.9), m(0.7)], [0, m(-1.7), 0], 'iron', { plate: 8 }));
  f.shaft([m(3.4), m(2.6), m(15.6)], [0, m(LAKE_Y - 1), 0], 'burnt', { seg: 30, plate: 10 });
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * TAU;
    f.at(Math.cos(a) * m(9.6), 0, Math.sin(a) * m(9.6), 0, () => {
      f.shaft([m(3.1), m(2.8), m(3.4)], [0, m(LAKE_Y - 1), 0], 'burnt', { seg: 26, plate: 8 });
      f.hoop(m(2.9), m(0.09), m(LAKE_Y + 2.2), 'neon', 0, TAU, 40);
      f.at(0, m(LAKE_Y + 2.4), 0, 0, () => coil(f, m(1.9), m(12.3), 5, m(0.3), 'sand'));
      f.shaft([m(2.5), m(2.5), m(0.5)], [0, m(-2.3), 0], 'copper', { seg: 26 });
    });
  }
  // Six legs out of the lake, bent in over the floor to hold the ring.
  for (let i = 0; i < 6; i++) {
    const a = legAt(i);
    f.at(0, 0, 0, -a, () => {
      const r = LEG.r;
      f.shaft([m(2.4), m(1.9), m(5)], [m(r), m(LAKE_Y - 1), 0], 'burnt', { seg: 22, plate: 8 });
      const bend: [number, number, number][] = [
        [m(r), m(LAKE_Y + 3), 0],
        [m(r + 0.6), m(-4), 0],
        [m(r + 0.4), m(7), 0],
        [m(r - 1.2), m(14.5), 0],
        [m(r - 4.6), m(LEG.up), 0],
      ];
      f.pipe(bend, m(0.62), 'copper', 14);
      for (const [x, y] of [
        [r + 0.6, -4],
        [r + 0.55, 2],
        [r + 0.4, 7],
        [r - 0.6, 12],
      ])
        f.shaft([m(0.95), m(0.95), m(0.5)], [m(x), m(y), 0], 'sand', { seg: 20 });
      // The lake's own light runs up beside each leg.
      f.conduit(
        bend.map(([x, y, z]): [number, number, number] => [x + m(0.2), y, z + m(1.15)]),
        m(0.2),
        { every: m(3) },
      );
      f.bar(V(m(r + 0.4), m(8.6), 0), V(m(r + 4.4), m(9.6), 0), m(0.36), 'burnt');
      f.at(m(r + 4.4), m(9.7), 0, 0, () => burner(f, m(1.15)));
    });
  }
  // The ring they carry: two rails with the toothed wheel riding between them.
  for (const [r, y] of [
    [20.2, LEG.up],
    [16.6, LEG.up + 0.3],
  ])
    f.hoop(m(r), m(0.42), m(y), 'copper', 0, TAU, 96);
  f.round(12, () => f.bar(V(m(16.6), m(19.3), 0), V(m(20.2), m(19), 0), m(0.3), 'burnt'));
  // The bridge to the rock behind.
  const [z0, z1] = [m(13.8), m(BRIDGE_END + 3)];
  const long = z1 - z0;
  f.box([m(3.4), m(0.35), long], [0, m(-0.42), z0 + long / 2], 'copper', { plate: 7 });
  for (const s of [-1, 1]) {
    f.truss(V(s * m(1.6), m(-1.7), z0), V(s * m(1.6), m(-1.7), z1), m(1.5), m(0.16), 'burnt');
    f.bar(V(s * m(1.75), m(0.72), z0), V(s * m(1.75), m(0.72), z1), m(0.1), 'sand');
    const n = Math.round(long / m(3));
    for (let i = 0; i <= n; i++) {
      const z = z0 + (long * i) / n;
      f.box([m(0.12), m(0.72), m(0.12)], [s * m(1.75), 0, z], 'burnt');
      if (i % 3 === 1) f.lamp(s * m(1.75), m(0.9), z, m(5), 1.2, m(0.7));
    }
  }
  const piers = Math.floor(BRIDGE_END / 26);
  for (let i = 1; i <= piers; i++)
    for (const s of [-1, 1])
      f.bar(
        V(s * m(3), m(LAKE_Y - 8), m(13.8 + i * 24)),
        V(s * m(1.4), m(-1.6), m(13.8 + i * 24)),
        m(0.6),
        'burnt',
      );
}

/** Where the big machines stand round the floor: x, z, size. */
const RAMS: [number, number, number][] = [
  [-43, -20, 1.7],
  [43, -20, 1.7],
  [-52, 16, 2],
  [52, 16, 2],
];
const STACKS: [number, number][] = [
  [-27, -47],
  [27, -47],
];

/** Six-sided plates, worn iron and copper, over a lake of light. */
const LOOK = `
  vec3 h = hexAt(vF); vec2 id = h.xy; float edge = h.z; vec2 q = vF - id;
  float tone = cHash(vec3(id * 3.1, 2.0)); float wide = cFbm(vec3(vF * 0.35, 3.0)); float fine = cFbm(vec3(vF * 3.0, 6.0));
  float rim = smoothstep(12.2 + px, 12.2 - px, r);
  float gap = smoothstep(0.055 + px, 0.05 - px * 0.5, edge) * rim;
  // The plates: iron, some of copper, their edges rubbed bright.
  vec3 iron = mix(vec3(0.075, 0.042, 0.030), vec3(0.17, 0.095, 0.062), fine);
  vec3 copper = mix(vec3(0.24, 0.115, 0.06), vec3(0.50, 0.255, 0.135), fine * 0.7 + 0.3 * wide);
  vec3 plate = mix(iron, copper, step(0.72, tone) * 0.85 + 0.12 * tone);
  float worn = smoothstep(0.20, 0.07, edge) * smoothstep(0.35, 0.6, fine); plate = mix(plate, vec3(0.62, 0.36, 0.21), 0.55 * worn);
  // Tread: short raised bars, turned from plate to plate; rivets in the six corners.
  float turn = floor(tone * 3.0) * 1.0471976; vec2 t = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q;
  vec2 cell = vec2(t.x / 0.26 + 0.5 * mod(floor(t.y / 0.13), 2.0), t.y / 0.13); vec2 b = abs(fract(cell) - 0.5);
  float bar = smoothstep(0.42, 0.30, b.x) * smoothstep(0.30, 0.16, b.y) * smoothstep(0.16, 0.24, edge) * smoothstep(0.03, 0.008, px);
  float rivet = 9.0; for (int i = 0; i < 6; i++) { float k = (float(i) + 0.5) * 1.0471976; rivet = min(rivet, length(q - 0.93 * vec2(cos(k), sin(k)))); }
  rivet = smoothstep(0.065, 0.045, rivet);
  fHigh = 0.012 * bar + 0.02 * rivet + 0.005 * fine; plate *= 1.0 + 0.45 * bar + 0.4 * rivet;
  // The outer band: one ring of plate, its marks cut through to the light.
  float band = 1.0 - rim; plate = mix(plate, copper * 0.7, band);
  float slot = smoothstep(0.10, 0.07, abs(r - 12.75)) * smoothstep(0.30, 0.26, abs(fract(a * 24.0 / 6.2832) - 0.5)); gap = max(gap, slot);
  gap = max(gap, stroke(r - 12.22, 0.035, px));
  diffuseColor.rgb = plate * (0.40 + 0.5 * wide) * (1.0 - gap); fMetal = 0.72; fRough = clamp(0.58 - 0.18 * worn + 0.25 * fine, 0.3, 1.0);
  // The lake under it all, breathing out from the middle; a blow squeezes more of it up.
  float beat = floorBreath(r * 0.09); float s = struck(vF);
  float churn = cNoise(vec3(vF * 0.9, uPulse * 0.3)); vec3 hot = mix(uBody, uHot, clamp(0.15 + 0.5 * beat + 0.5 * churn * beat + 0.6 * s, 0.0, 1.0));
  fGlow = hot * gap * (1.0 + 1.3 * beat + 2.6 * s);
  fGlow += uBody * smoothstep(0.34, 0.05, edge) * rim * (0.05 + 0.12 * beat + 0.5 * s);
  // The plate about to open: its edge burns, then all of it.
  if (uForce.z >= 0.0 && uForce.z < ${FORCE.mine.over.toFixed(2)}) {
    float d = length(vF - uForce.xy); float soon = smoothstep(0.0, ${FORCE.mine.wind.toFixed(2)}, uForce.z) * smoothstep(${FORCE.mine.over.toFixed(2)}, ${FORCE.mine.land.toFixed(2)}, uForce.z);
    float hole = smoothstep(${FORCE.mine.r.toFixed(2)} * soon + px, ${FORCE.mine.r.toFixed(2)} * soon - px, d);
    diffuseColor.rgb *= 1.0 - hole; fMetal *= 1.0 - hole;
    fGlow += uHot * (1.7 * hole + stroke(d - ${FORCE.mine.r.toFixed(2)}, 0.07, px) * 1.6 + 0.35 * exp(-max(d - ${FORCE.mine.r.toFixed(2)}, 0.0) * 1.1) * soon);
  }`;

/** The middle of the six-sided plate a spot lies on, and how far it is from the plate's edge. */
const HEX_GLSL = `
  uniform vec3 uBody; uniform vec3 uHot;
  vec3 hexAt(vec2 p){
    const vec2 s = vec2(1.9, 3.2908965); vec2 a = mod(p + s * 0.5, s) - s * 0.5; vec2 b = mod(p, s) - s * 0.5;
    vec2 q = dot(a, a) < dot(b, b) ? a : b; vec2 k = abs(q);
    return vec3(p - q, 0.95 - max(k.x, dot(k, vec2(0.5, 0.8660254)))); }`;

/** The jet: a column of the lake that shoots up, holds, and drops back; and the drops off its head. */
function redJet() {
  const uUp = { value: 0 };
  const uAge = { value: 0 };
  const uniforms = { uUp, uAge, uT: PULSE, uBody: LIQUID.uBody, uHot: LIQUID.uHot, uNear: NEAR };
  const g = new THREE.CylinderGeometry(1, 1, 1, 40, 40, true).translate(0, 0.5, 0);
  const column = (r: number, inner: number) => {
    const mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `uniform float uUp; uniform float uT; varying vec2 vU; varying vec3 vN; varying vec3 vE; ${NOISE_ONLY}
          void main(){ vU = uv; float y = uv.y; vec3 n = vec3(position.x, 0.0, position.z);
            // Tight where it leaves the plate, opening at its head, always wrung by its own speed.
            float wide = ${r.toFixed(2)} * (0.72 + 0.35 * exp(-y * 9.0) + 0.75 * pow(y, 5.0));
            wide *= 1.0 + 0.34 * (cNoise(vec3(n.xz * 1.6, y * 5.0 - uT * 6.0)) - 0.5);
            vec3 p = n * wide; p.y = y * 10.5 * uUp * (0.9 + 0.2 * cNoise(vec3(n.xz * 2.2, uT * 3.0)));
            vec4 v = modelViewMatrix * vec4(p, 1.0); vN = normalMatrix * n; vE = -v.xyz; gl_Position = projectionMatrix * v; }`,
        fragmentShader: `uniform float uUp; uniform float uT; uniform vec3 uBody; uniform vec3 uHot; varying vec2 vU; varying vec3 vN; varying vec3 vE; ${NOISE} ${NEAR_GLSL}
          void main(){ float e = abs(dot(normalize(vN), normalize(vE))); vec2 c = vec2(cos(vU.x * 6.2832), sin(vU.x * 6.2832));
            float n = cNoise(vec3(c * 2.0, vU.y * 7.0 - uT * 7.0)) * 0.6 + cNoise(vec3(c * 5.0, vU.y * 15.0 - uT * 11.0)) * 0.4;
            float a = smoothstep(1.0, 0.62, vU.y + 0.5 * (0.55 - n)) * smoothstep(0.0, 0.1, uUp);
            float heat = clamp(e * 1.1 + 0.8 * (n - 0.45) - 0.5 * vU.y + ${inner.toFixed(2)}, 0.0, 1.2);
            vec3 col = mix(uBody * 0.7, uHot, heat) + vec3(1.0, 0.55, 0.16) * smoothstep(0.75, 1.2, heat) * 0.8;
            gl_FragColor = vec4(pow(col, vec3(0.62)), a * veil() * ${inner > 0 ? '1.0' : '0.72'}); }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
      }),
    );
    mesh.renderOrder = inner > 0 ? 5 : 6;
    mesh.frustumCulled = false;
    return mesh;
  };
  const n = 260;
  const seeds = new Float32Array(n * 3).map((_, i) => (Math.sin(i * 91.7) * 43758.5453) % 1);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const drops = new THREE.Points(
    pg,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `uniform float uAge; uniform float uUp; ${TALL} varying float vL;
        void main(){ vec3 s = abs(position); float born = ${FORCE.mine.wind.toFixed(2)} * 0.8 + s.x * 1.1; float t = uAge - born; vL = t / 1.5;
          float a = position.y * 6.2832; float out_ = (1.2 + 3.4 * s.z); float v = 3.0 + 4.0 * s.y;
          vec3 p = vec3(cos(a) * out_ * t, 6.0 + 4.0 * s.x + v * t - 9.0 * t * t, sin(a) * out_ * t);
          if (t < 0.0 || p.y < 0.0) vL = 2.0;
          vec4 e = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * e; gl_PointSize = clamp((0.05 + 0.13 * s.z) * projectionMatrix[1][1] * 0.5 / max(-e.z, 0.5), 0.0009, 0.0204) * uTall; }`,
      fragmentShader: `uniform vec3 uHot; varying float vL;
        void main(){ if (vL > 1.0) discard; float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
          gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.30), vec3(0.85, 0.16, 0.03), vL + 0.4 * d), 1.0 - d * d); }`,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  drops.frustumCulled = false;
  drops.renderOrder = 6;
  trueSize(drops);
  const light = new THREE.PointLight('#ff5a1c', 0, 26, 1.6);
  light.position.y = 3.2;
  const group = new THREE.Group();
  group.add(column(0.82, 0.3), column(1.15, 0), drops, light);
  group.visible = false;
  return { group, uUp, uAge, light };
}

export function mineArena(): ArenaView {
  const group = new THREE.Group();
  const stage = new THREE.Group();
  stage.position.set(...plan.at);
  stage.rotation.y = plan.yaw;
  group.add(stage);
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -plan.yaw);
  const metal = inPit(copperSkin());
  const dress = (x: THREE.Material) => {
    if (!x.userData.air) inAir(x, { key: `duel-${x.type}` });
  };
  const smithy = { sun, metal, dress };
  const at = (build: (f: Forge) => void) => forged(build, smithy);

  const still = at((f) => {
    works(f);
    for (const [x, z, s] of RAMS) {
      f.shaft([26 * s, 24 * s, m(7)], [m(x), m(LAKE_Y - 5), m(z)], 'burnt', { seg: 30, plate: 9 });
      f.at(m(x), m(LAKE_Y + 2), m(z), 0, () => ramFrame(f, s));
    }
    for (const [x, z] of STACKS) {
      f.shaft([m(5), m(4.4), m(5)], [m(x), m(LAKE_Y - 3), m(z)], 'burnt', { seg: 30, plate: 9 });
      f.at(m(x), m(LAKE_Y + 2), m(z), 0, () => chimney(f, m(2.1), m(34)));
    }
  });
  stage.add(still.group, shrunk(halos(still.spills, PULSE)));

  const flames = [
    ...Array.from({ length: 6 }, (_, i) => {
      const a = legAt(i);
      const r = LEG.r + 4.4;
      return {
        at: [m(Math.cos(a) * r), m(9.7 + 1.15 * BOWL), m(Math.sin(a) * r)] as [
          number,
          number,
          number,
        ],
        r: m(0.8),
        high: m(3.4),
        lag: 0.25 * (i % 3),
      };
    }),
    ...STACKS.map(([x, z]) => ({
      at: [m(x), m(LAKE_Y + 36), m(z)] as [number, number, number],
      r: m(1.5),
      high: m(9),
      lag: 0.6,
    })),
  ];
  stage.add(shrunk(fires(flames)));

  // The toothed ring, riding round over the fight.
  const ring = new THREE.Group();
  ring.add(
    at((f) => {
      f.hoop(m(18.4), m(0.5), 0, 'sand', 0, TAU, 96);
      f.round(60, () => f.box([m(1.1), m(0.7), m(0.9)], [m(17.5), m(-0.35), 0], 'copper'));
      f.round(6, () => {
        f.bar(V(m(17.6), 0, 0), V(m(5.2), m(1.6), 0), m(0.34), 'burnt');
        f.lamp(m(16.4), m(-0.5), 0, m(6), 1.2, m(1.4));
      });
      f.hoop(m(5.2), m(0.4), m(1.6), 'copper', 0, TAU, 48);
      f.hoop(m(4.75), m(0.09), m(1.5), 'neon', 0, TAU, 48);
    }).group,
  );
  ring.position.y = LEG.up + 0.6;
  // Three gears in a row beyond the far edge, driving it.
  const wheels = [-1, 1].map((s) => {
    const w = at((f) => gear(f, m(5.4), m(1.3))).group;
    w.position.set(s * 27.5, 12.5, -24);
    return w;
  });
  stage.add(ring, ...wheels);

  const pumps = RAMS.map(([x, z, s], i) => {
    const spring = at((f) => ramSpring(f, s)).group;
    const head = at((f) => ramHead(f, s)).group;
    const foot = LAKE_Y + 2 + (6 * s) / BIG;
    spring.position.set(x, foot, z);
    head.position.set(x, foot, z);
    stage.add(spring, head);
    return (t: number) => {
      const long = ramAt(t, i * 0.4);
      spring.scale.y = long / BIG;
      head.position.y = foot + (COIL * s * long) / BIG;
    };
  });

  const state = floorState();
  const floor = floorMesh(
    inAir(floorSkin('mine', { ...state, uBody: LIQUID.uBody, uHot: LIQUID.uHot }, LOOK, HEX_GLSL), {
      key: 'duel-mine',
      ownSand: true,
      flat: true,
    }),
    FLOOR_R + 0.7,
  );
  const jet = redJet();
  // The lake lights the iron and the fighters from under and from the far side.
  const under = new THREE.PointLight('#ff4a18', 260, 70, 1.7);
  under.position.set(0, 4.5, -21);
  const high = new THREE.PointLight('#ffa060', 80, 60, 1.7);
  high.position.set(0, 17, 5);
  stage.add(floor, jet.group, under, high);
  stage.add(
    specks(520, { r: 30, high: 16, colour: '#ff8a40', rise: 0.55, size: 0.045, glow: 0.9 }),
  );

  const beaten = blows(state);
  const { wind, land, over } = FORCE.mine;
  return {
    id: 'mine',
    group,
    stage,
    step(t, hits) {
      beaten(t, hits);
      ring.rotation.y = t * 0.07;
      wheels[0].rotation.z = drive(t);
      wheels[1].rotation.z = -drive(t);
      for (const p of pumps) p(t);
      under.intensity = 190 + 150 * breath(t);
    },
    force(at2, age) {
      state.uForce.value.set(at2[0], at2[1], age);
      // Nothing until it lands, then all of it at once, and a slower fall.
      const up =
        age < wind * 0.92 || age > over
          ? 0
          : heldFor(age - wind * 0.92, 0.16, land - wind, over - wind);
      jet.uUp.value = up;
      jet.uAge.value = age;
      jet.group.visible = up > 0;
      jet.group.position.set(at2[0], 0, at2[1]);
      jet.light.intensity = 420 * up;
    },
    dispose: () => freeAll(group),
  };
}
