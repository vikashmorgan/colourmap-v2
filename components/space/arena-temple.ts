/**
 * The Ring Temple: a fight on the roof of a stepped temple in the jungle (lib/art/duel-arenas.ts),
 * the clock temple rising straight behind. Four horns of gold stand up from the temple's corners and
 * hold seven rings over the floor, each turning inside the next by the planet's own clock, a small
 * sun in their middle. The Force calls the ring round that sun down onto a spot.
 */

import * as THREE from 'three';
import {
  ARENAS,
  FLOOR_R,
  FORCE,
  RINGS,
  RINGS_UP,
  ringAxle,
  ringShadow,
  ringTurn,
} from '@/lib/art/duel-arenas';
import {
  type ArenaView,
  BIG,
  blows,
  dissolveNear,
  floorMesh,
  floorSkin,
  floorState,
  freeAll,
  HALF,
  shrunk,
  specks,
  TAU,
  V,
} from './arena-kit';
import { Forge, halos, PULSE } from './copper';
import { NOISE } from './hull-skin';
import { inMist } from './jungle-air';
import { carved, stoneRing, Yard } from './jungle-stone';

const m = (v: number) => v * BIG;
/** Where the horns stand on the tier below the floor, and how far down that tier is. */
const HORN = { x: 19.6, z: 14.8, down: -13 };

/** The round under the floor, and the four horns with the great ring they carry. */
function works(y: Yard) {
  const s = y.stone;
  // Two carved courses hold the floor out over the temple's square top.
  s.shaft([m(12.4), m(13.7), m(1.3)], [0, m(-1.9), 0], 'burnt', { seg: 72, plate: 9 });
  y.at(0, m(-0.45), 0, 0, () => stoneRing(s, m(13.45), m(1.1), m(0.82), 44, 'burnt'));
  const c = y.copper;
  c.gilded(() => {
    c.hoop(m(14.02), m(0.09), m(-0.07), 'copper', 0, TAU, 120);
    c.hoop(m(14.02), m(0.07), m(-0.8), 'copper', 0, TAU, 120);
  });
  // Low stones on the edge, a gold cap on each: a fighter sees the edge, a camera sees over it.
  y.stone.round(24, (i) => {
    s.box([m(0.5), m(0.42), m(0.72)], [m(13.55), 0, 0], i % 2 ? 'sand' : 'copper', {
      taper: 0.82,
      plate: 4,
    });
  });
  c.gilded(() =>
    c.round(24, () =>
      c.turned(Forge.curve(m(0.17), 1, 0, HALF, 5), [m(13.55), m(0.42), 0], 'copper', { seg: 12 }),
    ),
  );
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const [x, z] = [sx * HORN.x, sz * HORN.z];
      const base = HORN.down;
      s.box([m(4.6), m(5), m(4.2)], [m(x), m(base - 0.4), m(z)], 'burnt', {
        taper: 0.86,
        plate: 5,
      });
      carved(s, [m(4.1), m(0.9), m(3.7)], [m(x), m(base + 3.6), m(z)], 'sand');
      s.box([m(3.6), m(0.5), m(3.2)], [m(x), m(base + 4.6), m(z)], 'copper', { plate: 5 });
      // Each horn sweeps out and up, then in to the ring.
      const far = Math.hypot(x, z);
      const [ux, uz] = [x / far, z / far];
      const at = (d: number, up: number): [number, number, number] => [m(ux * d), m(up), m(uz * d)];
      const R = RINGS[0] + 0.9;
      const line = [
        at(far, base + 5),
        at(far + 1.6, base + 13),
        at(far + 2.7, 8),
        at(far + 2.2, 19),
        at(far - 0.2, 28),
        at(R, RINGS_UP),
      ];
      c.gilded(() => {
        c.pipe(line, m(0.52), 'copper', 14);
        for (const [d, up, w] of [
          [far, base + 5.2, 1.15],
          [far + 1.6, base + 13, 0.86],
          [far + 2.7, 8, 0.8],
          [far + 2.2, 19, 0.76],
          [far - 0.2, 28, 0.74],
        ])
          c.shaft([m(w), m(w), m(0.42)], at(d, up - 0.2), 'copper', { seg: 22 });
        c.turned(Forge.curve(m(1.25), 1, -HALF, HALF, 10), at(R, RINGS_UP), 'copper', { seg: 26 });
      });
      c.lamp(...at(far + 0.4, base + 6.4), m(9), 1.5, m(2.4));
    }
  // The still ring that carries the rest: gold, with a line of light let into its inner face.
  c.gilded(() => {
    const R = RINGS[0] + 0.9;
    c.hoop(m(R), m(0.62), m(RINGS_UP), 'copper', 0, TAU, 140);
    c.round(48, () => c.box([m(0.34), m(1.5), m(0.5)], [m(R), m(RINGS_UP - 0.75), 0], 'copper'));
  });
  c.hoop(m(RINGS[0] + 0.28), m(0.07), m(RINGS_UP), 'neon', 0, TAU, 140);
}

/** One turning ring: a flat gold band, its bosses, and the pins it hangs by in the next one out. */
function ringPiece(i: number) {
  const r = RINGS[i];
  const wide = 0.5 + r * 0.03;
  const y = new Yard();
  const c = y.copper;
  c.gilded(() => {
    const [a, b, h] = [m(r - wide), m(r), m(0.24 + r * 0.012)];
    c.turned(
      [
        [a, -h],
        [b, -h],
        [b, -h],
        [b, h],
        [b, h],
        [a, h],
        [a, h],
        [a, -h],
      ],
      [0, 0, 0],
      'copper',
      { seg: 128, plate: 7 },
    );
    const n = [12, 24, 7, 12, 4, 6, 9][i];
    c.round(n, () =>
      c.turned(
        Forge.curve(m(0.3 + r * 0.016), 1, -HALF, HALF, 8),
        [m(r - wide / 2), 0, 0],
        'copper',
        {
          seg: 16,
        },
      ),
    );
    for (const s of [-1, 1])
      c.bar(
        V(s * m(r), 0, 0),
        V(s * m((RINGS[i - 1] ?? r + 0.9) - 0.2), 0, 0),
        m(0.17),
        'copper',
        10,
      );
  });
  if (i % 2 === 0) c.hoop(m(r - wide - 0.02), m(0.045), 0, 'neon', 0, TAU, 110);
  const hang = new THREE.Group();
  const spin = new THREE.Group();
  spin.add(shrunk(y.finish().group));
  hang.add(spin);
  hang.position.y = RINGS_UP;
  // Each is hung a third of a half turn round from the last, so no two tip the same way.
  hang.rotation.y = ringAxle(i);
  return { hang, spin };
}

/** The small sun in the middle of the rings. */
function heart(): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 40, 28),
    new THREE.ShaderMaterial({
      uniforms: { uT: PULSE },
      vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vE; void main(){ vP = position; vec4 v = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vE = -v.xyz; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vE; uniform float uT; ${NOISE}
        void main(){ float n = cFbm(vP * 1.7 + vec3(0.0, uT * 0.12, 0.0)); float f = cFbm(vP * 4.0 - uT * 0.1 + n * 2.0); float e = dot(normalize(vN), normalize(vE));
          vec3 c = mix(vec3(0.72, 0.13, 0.02), vec3(1.0, 0.62, 0.20), smoothstep(0.35, 0.65, f)); c = mix(c, vec3(1.0, 0.90, 0.62), smoothstep(0.6, 0.78, f) * e);
          gl_FragColor = vec4(c * (0.75 + 0.45 * e), 1.0); }`,
      toneMapped: false,
      fog: false,
    }),
  );
}

/** Flagstones in rings, a carved band, and the flower of circles in gold at the middle. */
const LOOK = `
  float wide = cFbm(vec3(vF * 0.24, 1.0)); float mid = cFbm(vec3(vF * 1.1, 3.0)); float fine = cFbm(vec3(vF * 4.0, 6.0));
  float s = struck(vF); float beat = floorBreath(r * 0.11);
  vec3 c = mix(vec3(0.105, 0.068, 0.034), vec3(0.205, 0.140, 0.072), mid) * (0.72 + 0.5 * fine); float gold = 0.0; float cut = 0.0;
  // Flags: rings of stones, each as wide as the last, joints worn soft.
  float w = 1.6; float ring = floor((r - 4.4) / w); float n = floor(6.2831853 * (4.4 + (ring + 0.5) * w) / 2.0); float u = a / 6.2831853 * n + 0.5 * mod(ring, 2.0) + 0.17 * ring;
  float eu = min(fract(u), 1.0 - fract(u)) * 6.2831853 * r / n; float er = min(fract((r - 4.4) / w), 1.0 - fract((r - 4.4) / w)) * w;
  float tone = cHash(vec3(floor(u), ring, 5.0)); float flag = step(4.4, r) * (1.0 - step(9.2, r) * step(r, 11.4)) ;
  float joint = smoothstep(0.06 + px, 0.02, min(eu, er) + 0.05 * (fine - 0.5)) * flag;
  c *= mix(1.0, 0.72 + 0.5 * tone, flag); c = mix(c, vec3(0.085, 0.072, 0.036), 0.8 * joint); fHigh = -0.035 * joint + 0.012 * fine + 0.02 * tone * flag;
  // Moss in the joints and the hollows, where nobody treads.
  float green = smoothstep(0.52, 0.70, wide + 0.35 * joint) * smoothstep(3.0, 11.0, r) * (0.35 + 0.65 * smoothstep(0.4, 0.7, fine));
  c = mix(c, mix(vec3(0.075, 0.085, 0.022), vec3(0.20, 0.20, 0.055), fine), 0.72 * green);
  // The rings' shadows, thrown by the small sun: seven hands going over the floor.
  float shadow = 0.0; for (int i = 0; i < 7; i++) { vec3 h = uHands[i]; shadow = max(shadow, (1.0 - 0.07 * float(i)) * smoothstep(0.75, 0.15, abs(dot(vF, h.xy) - h.z))); }
  c *= 1.0 - 0.5 * shadow;
  // The carved band: circles in circles, and stepped keys.
  if (r > 9.2 && r < 11.4) {
    float cells = 36.0; float k = a / 6.2831853 * cells; float kind = mod(floor(k), 3.0); vec2 o = vec2(fract(k) - 0.5, (r - 10.3) / 2.0); float q = px / 2.0 * 1.5; float l = length(o);
    if (kind < 0.5) { cut = max(smoothstep(q, 0.0, abs(l - 0.36) - 0.028), max(smoothstep(q, 0.0, abs(l - 0.23) - 0.024), smoothstep(q, 0.0, l - 0.10))); gold = cut; }
    else { vec2 z = abs(o); float sq = max(z.x, z.y); float open = step(0.0, o.x * (kind < 1.5 ? 1.0 : -1.0)) * step(abs(o.y), 0.07);
      cut = max(smoothstep(q, 0.0, abs(sq - 0.36) - 0.03), max(smoothstep(q, 0.0, abs(sq - 0.21) - 0.03) * (1.0 - open), open * step(sq, 0.36))); }
    c *= mix(1.10, 0.34, cut * (0.7 + 0.3 * fine)); fHigh -= 0.05 * cut;
  }
  // The flower of circles, cut in the middle stone and filled with gold.
  if (r < 4.4) {
    vec2 q = vF / 4.4; float l = 9.0;
    for (int i = 0; i < 19; i++) { float k = float(i); float b = (i < 7 ? k : k * 0.5) * 1.0471976; float d = i < 1 ? 0.0 : i < 7 ? 0.27 : mod(k, 2.0) < 0.5 ? 0.54 : 0.4677;
      l = min(l, abs(length(q - d * vec2(cos(b), sin(b))) - 0.27)); }
    l = max(l, r / 4.4 - 0.82) * 4.4; l = min(l, abs(r - 3.68)); gold = max(gold, stroke(l, 0.034, px)); c *= 0.92 + 0.12 * mid;
  }
  // Lines of gold between the rings, broken where feet have worn them.
  float lines = min(min(abs(r - 4.4), abs(r - 9.2)), min(abs(r - 11.4), abs(r - 12.95))); gold = max(gold, stroke(lines, 0.045, px) * smoothstep(0.24, 0.36, mid));
  vec3 metal = mix(vec3(0.62, 0.32, 0.075), vec3(1.0, 0.66, 0.22), 0.35 + 0.65 * fine);
  c = mix(c, metal, gold); fMetal = 0.9 * gold; fRough = mix(0.93 - 0.12 * smoothstep(9.0, 2.0, r), 0.34, gold); fHigh -= 0.012 * gold;
  diffuseColor.rgb = c;
  fGlow += vec3(1.0, 0.56, 0.17) * gold * (0.22 + 0.75 * pow(beat, 1.6) + 2.0 * s) * (1.0 - 0.6 * shadow) + vec3(1.0, 0.50, 0.16) * s * 0.10;
  // Where the ring will fall: its shadow in light, closing to its size.
  if (uForce.z >= 0.0 && uForce.z < ${FORCE.temple.over.toFixed(2)}) {
    float d = length(vF - uForce.xy); float soon = clamp(uForce.z / ${FORCE.temple.wind.toFixed(2)}, 0.0, 1.0); float gone = smoothstep(${FORCE.temple.over.toFixed(2)}, ${FORCE.temple.land.toFixed(2)}, uForce.z);
    float R = mix(${(FORCE.temple.r * 2.4).toFixed(2)}, ${FORCE.temple.r.toFixed(2)}, soon * soon);
    fGlow += vec3(1.0, 0.62, 0.22) * gone * (stroke(d - R, 0.05 + 0.07 * soon, px) * 1.5 + 0.28 * soon * smoothstep(R, R * 0.4, d) + 0.25 * exp(-abs(d - R) * 3.0));
  }`;

/** The ring the Force moves: it rests round the small sun, and comes down in a stem of light. */
function fallingRing() {
  const r = FORCE.temple.r;
  const y = new Yard();
  const c = y.copper;
  c.gilded(() => {
    const [a, b, h] = [m(r - 0.16), m(r + 0.12), m(0.27)];
    c.turned(
      [
        [a, -h],
        [b, -h * 0.6],
        [b, -h * 0.6],
        [b, h * 0.6],
        [b, h * 0.6],
        [a, h],
        [a, h],
        [a, -h],
      ],
      [0, 0, 0],
      'copper',
      { seg: 80, plate: 3 },
    );
    c.round(12, () =>
      c.turned(Forge.curve(m(0.15), 1, -HALF, HALF, 6), [m(r + 0.12), 0, 0], 'copper', { seg: 12 }),
    );
  });
  c.hoop(m(r - 0.19), m(0.035), 0, 'neon', 0, TAU, 80);
  const ring = dissolveNear(shrunk(y.finish().group));
  const fade = { value: 0 };
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(r - 0.2, r - 0.2, 1, 56, 1, true).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      uniforms: { uFade: fade, uT: PULSE },
      vertexShader:
        'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uFade; uniform float uT; varying vec2 vU; ${NOISE}
        void main(){ float n = cNoise(vec3(vU.x * 60.0, vU.y * 2.0 + uT * 1.5, 1.0)); gl_FragColor = vec4(vec3(1.0, 0.62, 0.22) * uFade * (0.10 + 0.5 * n * n) * pow(1.0 - vU.y, 1.4), 1.0); }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  stem.renderOrder = 6;
  const light = new THREE.PointLight('#ffb040', 0, 18, 1.6);
  return { ring, stem, fade, light };
}

export function templeArena(): ArenaView {
  const plan = ARENAS.temple;
  const group = new THREE.Group();
  const stage = new THREE.Group();
  stage.position.set(...plan.at);
  stage.rotation.y = plan.yaw;
  group.add(stage);

  const y = new Yard();
  works(y);
  const still = y.finish();
  stage.add(shrunk(still.group), shrunk(halos(still.spills, PULSE)));
  const rings = RINGS.map((_, i) => ringPiece(i));
  const sun = heart();
  sun.position.y = RINGS_UP;
  stage.add(...rings.map((r) => r.hang), sun);

  const state = floorState();
  const hands = RINGS.map(() => V(0, 1, 99));
  const floor = floorMesh(
    inMist(
      floorSkin('temple', { ...state, uHands: { value: hands } }, LOOK, 'uniform vec3 uHands[7];'),
      { key: 'duel-temple', rim: 0.15 },
    ),
    FLOOR_R + 0.95,
  );
  const fall = fallingRing();
  const glow = new THREE.PointLight('#ffb765', 900, 60, 1.7);
  glow.position.y = RINGS_UP - 4;
  stage.add(floor, fall.ring, fall.stem, fall.light, glow);
  stage.add(specks(480, { r: 30, high: 16, colour: '#ffe0a0', rise: 0.05 }));

  const beaten = blows(state);
  const { wind, land, over } = FORCE.temple;
  let clock = 0;
  return {
    id: 'temple',
    group,
    stage,
    step(t, hits, now = Date.now() / 1000) {
      beaten(t, hits);
      clock = t;
      rings.forEach((r, i) => {
        r.spin.rotation.x = ringTurn(i, now) * (i % 2 ? -1 : 1);
        const a = ringAxle(i);
        hands[i].set(Math.sin(a), Math.cos(a), ringShadow(i, now));
      });
      sun.rotation.y = t * 0.1;
    },
    force(at, age) {
      state.uForce.value.set(at[0], at[1], age);
      const out = age >= 0 && age <= over;
      const rest = V(0, RINGS_UP, 0);
      const low = V(at[0], 0.95, at[1]);
      // It lets go slowly, falls hard, rings where it lands, and is drawn back up.
      const down = !out
        ? 0
        : age < wind
          ? (age / wind) ** 2.6
          : 1 - THREE.MathUtils.smoothstep(age, land + 0.5, over);
      fall.ring.position.lerpVectors(rest, low, down);
      // Over the spot long before it is down, so it falls straight.
      const over2 = Math.min(1, out && age < wind ? (age / wind) * 1.8 : down * 1.6);
      fall.ring.position.x = at[0] * over2;
      fall.ring.position.z = at[1] * over2;
      const shake = age > wind && out ? Math.exp(-(age - wind) * 5) : 0;
      const idle = 1 - down;
      fall.ring.rotation.set(
        0.16 * shake * Math.sin((age - wind) * 34) + idle * (1.1 + 0.2 * Math.sin(clock * 0.3)),
        clock * 0.4,
        0.12 * shake * Math.cos((age - wind) * 29),
      );
      fall.fade.value = out ? Math.min(1, down * 1.4) * (age > wind ? 1 : 0.6) : 0;
      fall.stem.visible = fall.fade.value > 0.01;
      fall.stem.position.set(at[0], 0, at[1]);
      fall.stem.scale.y = Math.max(fall.ring.position.y, 0.6) + 2.5;
      fall.light.position.set(at[0], fall.ring.position.y + 0.4, at[1]);
      fall.light.intensity = 160 * down + 500 * shake;
    },
    dispose: () => freeAll(group),
  };
}
