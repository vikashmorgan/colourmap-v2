/**
 * The Golden Dome: a fight inside a station in the sky (lib/art/duel-arenas.ts). One gold dome, a
 * great slice of it left open on the planet and the stars, a polished copper floor, and a golden
 * bell under the round light at the top. The Force strikes the bell and its wave runs over the floor.
 */

import * as THREE from 'three';
import { ARENAS, BELL_WAVE, FLOOR_R, FORCE, waveAt } from '@/lib/art/duel-arenas';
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
  HALF,
  shaftOfLight,
  shrunk,
  specks,
  TAU,
  V,
} from './arena-kit';
import { Forge, halos, PULSE } from './copper';
import { porthole, portholeDome, stackDome } from './flat-domes';
import { SUN_DIR } from './props';

const m = (v: number) => v * BIG;
/** The dome: its radius, how much of it is open (toward -z), and where the light at its top begins. */
export const DOME = { r: 28, open: 2.1, eye: 1.36 };
/** Angles round it as the forge's ribs count them (from +x toward +z): the open slice's middle. */
const FACE = -HALF;

function shell(f: Forge) {
  const { r, open, eye } = DOME;
  const closed = TAU - open;
  // The lathe counts from +z toward +x, so the slice's middle is half a turn round.
  const from = Math.PI + open / 2;
  const [inner, outer] = [m(r), m(r + 0.9)];
  // Seen from inside: the same curve run the other way, so it faces in.
  const curve = Forge.curve(inner, 1, 0, eye, 22);
  f.turned([...curve].reverse(), [0, 0, 0], 'burnt', { seg: 84, plate: 15, from, arc: closed });
  f.gilded(() => {
    f.turned(Forge.curve(outer, 1, 0, eye, 22), [0, 0, 0], 'copper', {
      seg: 84,
      plate: 24,
      from,
      arc: closed,
    });
    // The ribs, springing from the wall's foot to the eye.
    const n = 13;
    for (let i = 0; i <= n; i++) {
      const a = FACE + open / 2 + (closed * i) / n;
      const edge = i === 0 || i === n;
      f.rib(m(r - 0.2), m(edge ? 0.85 : 0.42), 1, 0, a, 'copper', eye);
    }
    // Thin gold bars across the open slice, as an observatory has.
    for (let i = 1; i < 5; i++)
      f.rib(m(r), m(0.16), 1, 0, FACE - open / 2 + (open * i) / 5, 'copper', eye);
  });
  for (const s of [-1, 1])
    f.rib(m(r - 1), m(0.09), 1, 0, FACE + s * (open / 2 + 0.035), 'neon', eye);
  for (const [a, t] of [
    [0.42, 0.34],
    [0.86, 0.3],
    [1.16, 0.26],
  ]) {
    f.gilded(() =>
      f.hoop(
        m(Math.cos(a) * r - 0.1),
        m(t),
        m(Math.sin(a) * r),
        'copper',
        FACE + open / 2,
        closed,
        90,
      ),
    );
    f.hoop(
      m(Math.cos(a) * r - 0.55),
      m(0.05),
      m(Math.sin(a) * r - 0.45),
      'neon',
      FACE + open / 2,
      closed,
      90,
    );
  }
  // The eye at the top: a gold collar round a pane of light.
  const [er, ey] = [Math.cos(eye) * r, Math.sin(eye) * r];
  f.gilded(() => f.hoop(m(er), m(0.7), m(ey), 'copper', 0, TAU, 60));
  f.at(0, m(ey + 0.3), 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI), () =>
    f.pane(m(er), 0, 40),
  );
  f.lamp(0, m(ey - 1.5), 0, m(26), 2.2, m(9));
  // Round windows between the ribs, low and high.
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = FACE + open / 2 + (closed * (i + 0.5)) / n;
    for (const [up, wide] of [
      [0.21, 1.75],
      [0.64, 1.15],
    ]) {
      const d = r - 0.45;
      const [out, high] = [Math.cos(up) * d, Math.sin(up) * d];
      const face = new THREE.Quaternion()
        .setFromAxisAngle(V(0, 1, 0), Math.PI - a)
        .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -up));
      f.at(m(Math.cos(a) * out), m(high), m(Math.sin(a) * out), face, () =>
        porthole(f, m(wide), true),
      );
      f.lamp(
        m(Math.cos(a) * (out - 1.6)),
        m(high),
        m(Math.sin(a) * (out - 1.6)),
        m(9),
        up < 0.4 ? 1.1 : 0.7,
        m(wide * 2.2),
      );
    }
  }
}

/** The deck round the fighting floor, its low steps, and what holds it all up. */
function deck(f: Forge) {
  const { r, open } = DOME;
  // Under the floor and out to the wall: two broad steps down, so the floor stands a little proud.
  f.shaft([m(14.6), m(14.2), m(0.55)], [0, m(-0.57), 0], 'burnt', { seg: 80, plate: 10 });
  f.hoop(m(14.3), m(0.05), m(-0.2), 'neon', 0, TAU, 96);
  f.shaft([m(r + 0.8), m(r + 0.8), m(1.4)], [0, m(-1.95), 0], 'iron', { seg: 90, plate: 12 });
  f.gilded(() => f.hoop(m(20.4), m(0.07), m(-0.54), 'copper', 0, TAU, 96));
  // A rail along the open side only, past where the camera goes.
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const a = FACE - open / 2 + (open * i) / n;
    const at = V(m(Math.cos(a) * (r - 0.8)), 0, m(Math.sin(a) * (r - 0.8)));
    f.shaft([m(0.1), m(0.08), m(1.1)], [at.x, m(-0.55), at.z], 'sand', { seg: 8, plate: 3 });
  }
  f.gilded(() => f.hoop(m(r - 0.8), m(0.11), m(0.6), 'copper', FACE - open / 2, open, 60));
}

/** What holds the dome up, and the lesser domes round it. */
function station(f: Forge) {
  // Under the station: a stack of drums, a long stem, and a gold foot.
  f.shaft([m(18), m(27), m(6)], [0, m(-7.95), 0], 'burnt', { seg: 60, plate: 16 });
  f.shaft([m(9), m(14), m(9)], [0, m(-16.9), 0], 'copper', { seg: 44, plate: 14 });
  f.shaft([m(2.2), m(4.5), m(26)], [0, m(-42.9), 0], 'burnt', { seg: 28, plate: 14 });
  // Three arms with lesser domes, two of them in sight through the slice.
  for (const [a, far, wide, gold] of [
    [FACE - 0.56, 66, 10, true],
    [FACE + 0.42, 96, 13, true],
    [FACE + Math.PI, 70, 11, true],
  ] as const) {
    f.at(0, 0, 0, -a, () => {
      const y = m(-9);
      f.truss(V(m(12), y, 0), V(m(far), y, 0), m(3), m(0.4), 'copper');
      f.conduit(
        [
          [m(12), y + m(2), 0],
          [m(far / 2), y + m(2), 0],
          [m(far), y + m(2), 0],
        ],
        m(0.4),
      );
      f.at(m(far), y - m(2), 0, 0.4, () => {
        f.shaft([m(wide * 0.7), m(wide * 1.05), m(4)], [0, m(-4), 0], 'burnt', { seg: 36 });
        const build = () => (gold ? stackDome(f, m(wide)) : portholeDome(f, m(wide), 16));
        if (gold) f.gilded(build);
        else build();
      });
    });
  }
}

/** The bell under the eye, hung from 0: its lip is `drop` below. */
const BELL = { r: 3.3, drop: 6.4, up: 20.6 };
function bell(f: Forge) {
  const { r, drop } = BELL;
  f.gilded(() => {
    f.turned(
      [
        [0.05, -0.7],
        [0.34, -0.74],
        [0.5, -1.0],
        [0.56, -1.7],
        [0.61, -3.4],
        [0.7, -4.7],
        [0.84, -5.7],
        [1, -6.25],
        [1, -6.25],
        [0.98, -6.4],
        [0.86, -6.25],
        [0.6, -5.0],
        [0.48, -3.2],
      ].map(([a, y]): [number, number] => [m(a * r), m(y)]),
      [0, 0, 0],
      'copper',
      { seg: 72, plate: 12 },
    );
    for (const [k, o] of [
      [-1.9, 0.575],
      [-2.2, 0.585],
      [-4.4, 0.685],
      [-4.7, 0.71],
    ])
      f.hoop(m(o * r), m(0.07), m(k), 'copper', 0, TAU, 60);
    f.bar(V(0, m(-0.7), 0), V(0, m(3), 0), m(0.22), 'copper', 10);
    f.bar(V(0, m(-1), 0), V(0, m(-drop + 0.2), 0), m(0.14), 'copper', 8);
    f.turned(Forge.curve(m(0.55), 1, -HALF, HALF), [0, m(-drop + 0.1), 0], 'copper', { seg: 18 });
  });
}

/** Polished copper round an iris of amber glass, a sixteen-pointed star of gold laid through it. */
const LOOK = `
  float wide = cFbm(vec3(vF * 0.22, 1.0)); float fine = cFbm(vec3(vF * 2.6, 4.0));
  // Rings of long plates, each ring turned half a plate from the last.
  float ring = floor((r - 4.0) / 2.15); float n = 12.0 + 6.0 * ring; float u = a / 6.2831853 * n + 0.5 * mod(ring, 2.0);
  float eu = min(fract(u), 1.0 - fract(u)) * 6.2831853 * r / n; float er = min(fract((r - 4.0) / 2.15), 1.0 - fract((r - 4.0) / 2.15)) * 2.15;
  float seam = smoothstep(0.022 + px, 0.018, min(eu, er)); float tone = cHash(vec3(floor(u), ring, 3.0));
  float brushed = cNoise(vec3(a * r * 1.2, r * 16.0, 2.0));
  vec3 dark = vec3(0.13, 0.066, 0.040); vec3 copper = vec3(0.40, 0.195, 0.098);
  vec3 c = mix(dark, copper, 0.22 + 0.42 * mod(ring, 2.0) + 0.22 * tone) * (0.82 + 0.3 * brushed);
  c = mix(c, vec3(0.46, 0.30, 0.17), 0.16 * smoothstep(0.5, 0.75, wide)); c *= 1.0 - 0.75 * seam;
  fMetal = 0.86; fRough = 0.30 + 0.10 * tone + 0.16 * smoothstep(0.45, 0.75, wide) + 0.05 * brushed; fHigh = 0.0012 * fine;
  // The star: long points to the four sides, shorter between, each split into a bright and a dark half.
  float star = 0.0; float half_ = 0.0;
  for (int k = 0; k < 2; k++) {
    float m = k == 0 ? 8.0 : 4.0; float far = k == 0 ? 7.9 : 11.6; float s = a / 6.2831853 * m; float f = (fract(s + 0.5) - 0.5) * 6.2831853 / m;
    float x = r * cos(f); float y = r * sin(f); float w = (far - x) * (k == 0 ? 0.16 : 0.105);
    float on = smoothstep(px, -px, abs(y) - w) * step(4.0, r) * step(x, far); if (on > 0.5) half_ = step(0.0, y); star = max(star, on);
  }
  vec3 gold = mix(vec3(0.78, 0.40, 0.085), vec3(1.0, 0.62, 0.19), half_) * (0.85 + 0.25 * brushed);
  c = mix(c, gold, star); fMetal = mix(fMetal, 0.95, star); fRough = mix(fRough, 0.26, star);
  // Two thin rings of light.
  float beat = floorBreath(r * 0.12); float s = struck(vF);
  float neon = max(stroke(r - 4.0, 0.035, px), stroke(r - 12.75, 0.035, px));
  float hair = stroke(r - 8.3, 0.02, px); c = mix(c, gold, hair);
  fGlow += vec3(1.0, 0.46, 0.13) * neon * (0.5 + 0.4 * beat + 1.2 * s);
  // The iris: twelve curved blades of gold over amber glass, lit from below.
  if (r < 4.0) {
    float sw = a + 0.9 * log(max(r, 0.05)); float b = fract(sw / 6.2831853 * 12.0); float e = min(b, 1.0 - b) * 6.2831853 * r / 12.0;
    float blade = stroke(e, 0.055, px); blade = max(blade, max(stroke(r - 0.62, 0.06, px), stroke(r - 2.35, 0.04, px))); blade = max(blade, smoothstep(0.46, 0.44, r));
    float depth = cNoise(vec3(vF * 1.4, uPulse * 0.12)) * 0.6 + cNoise(vec3(vF * 3.7, uPulse * 0.2 + 4.0)) * 0.4;
    vec3 glass = mix(vec3(0.030, 0.006, 0.001), vec3(0.95, 0.31, 0.05), smoothstep(0.30, 0.95, depth * 0.75 + 0.5 * smoothstep(4.4, 0.2, r)) * (0.65 + 0.45 * beat));
    c = mix(vec3(0.012, 0.005, 0.002), gold, blade); fMetal = mix(0.1, 0.95, blade); fRough = mix(0.12, 0.28, blade);
    fGlow += glass * (1.0 - blade) * (0.55 + 0.55 * beat + 1.4 * s) + vec3(1.0, 0.46, 0.13) * stroke(r - 4.0, 0.035, px) * 0.4;
  }
  diffuseColor.rgb = c;
  // A blow lights the seams and the star as it goes through them.
  fGlow += vec3(1.0, 0.55, 0.18) * s * (0.55 * seam + 0.35 * star + 0.05);
  // The bell's wave, and the shiver behind it.
  if (uForce.z >= 0.0) {
    float d = length(vF - uForce.xy); float w = (uForce.z - ${FORCE.dome.wind.toFixed(2)}) * ${BELL_WAVE.speed.toFixed(1)}; float gone = exp(-max(w, 0.0) * 0.05);
    float front = exp(-pow((d - w) * 1.5, 2.0)) * step(0.0, w); float wake = step(d, w) * exp((d - w) * 0.42) * (0.5 + 0.5 * cos((d - w) * 5.0));
    fGlow += vec3(1.0, 0.60, 0.20) * (0.8 * front + 0.32 * wake) * gone;
    // Before it: rings closing in on the spot it will start from.
    float soon = clamp(uForce.z / ${FORCE.dome.wind.toFixed(2)}, 0.0, 1.0); fGlow += vec3(1.0, 0.60, 0.20) * stroke(d - mix(5.0, 0.4, soon), 0.05, px) * step(soon, 0.999) * soon;
  }`;

/** The wave over the floor: a low wall of gold light, open at the top. */
function wave() {
  const uAge = { value: -1 };
  const g = new THREE.CylinderGeometry(1, 1, 1, 128, 1, true).translate(0, 0.5, 0);
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uFade: uAge, uT: PULSE },
      vertexShader:
        'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uFade; uniform float uT; varying vec2 vU;
        void main(){ float y = vU.y; float hairs = 0.75 + 0.25 * sin(vU.x * 700.0 + 9.0 * sin(vU.x * 40.0 + uT * 3.0));
          float a = pow(1.0 - y, 2.0) * hairs + 0.9 * smoothstep(0.06, 0.0, abs(y - 0.5)) * 0.35;
          gl_FragColor = vec4(vec3(1.0, 0.60, 0.20) * a * uFade, 1.0); }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  mesh.renderOrder = 6;
  mesh.visible = false;
  return { mesh, fade: uAge };
}

export function domeArena(): ArenaView {
  const plan = ARENAS.dome;
  const group = new THREE.Group();
  const stage = new THREE.Group();
  stage.position.set(...plan.at);
  stage.rotation.y = plan.yaw;
  group.add(stage);
  const sun = SUN_DIR.clone().applyAxisAngle(V(0, 1, 0), -plan.yaw);
  const metal = copperSkin();
  const still = forged(
    (f) => {
      shell(f);
      station(f);
    },
    { sun, metal },
  );
  const inside = forged(deck, { sun, metal: deckSkin() });
  stage.add(still.group, inside.group, shrunk(halos([...still.spills, ...inside.spills], PULSE)));

  const swing = new THREE.Group();
  const gong = forged(bell, { sun, metal }, [
    { at: V(0, m(-9), 0), reach: m(12), power: 1.3, halo: 0, blink: 0 },
  ]).group;
  swing.add(gong);
  swing.position.y = BELL.up;
  stage.add(swing);
  const golds: THREE.MeshStandardMaterial[] = [];
  gong.traverse((o) => {
    if (o instanceof THREE.Mesh && o.userData.gold) golds.push(o.material);
  });
  for (const g of golds) g.emissive.set('#ff9a30').multiplyScalar(0);

  const state = floorState();
  const floor = floorMesh(floorSkin('dome', state, LOOK), FLOOR_R + 1.2);
  const ring = wave();
  // One soft light from the eye, a rose one from the open side, so faces turn from gold to dusk.
  const eye = new THREE.PointLight('#ffc27a', 420, 70, 1.8);
  eye.position.y = 21;
  const low = new THREE.PointLight('#ff9a58', 45, 46, 1.6);
  low.position.set(0, 3, 24);
  const strike = new THREE.PointLight('#ffb040', 0, 50, 1.5);
  strike.position.y = 13;
  stage.add(floor, ring.mesh, eye, low, strike);
  stage.add(shaftOfLight(V(0, 27, 0), V(0, 0, 0), 5.2, 10.5, '#ffb765', 0.1));
  stage.add(specks(460, { r: 24, high: 18, rise: 0.06 }));

  const { wind, over } = FORCE.dome;
  return {
    id: 'dome',
    group,
    stage,
    step: blows(state),
    force(at, age) {
      state.uForce.value.set(at[0], at[1], age);
      const w = waveAt(age);
      ring.mesh.visible = w > 0 && w < 30;
      ring.mesh.position.set(at[0], 0.02, at[1]);
      // It must stay on the station: it thins out as it reaches the wall.
      ring.mesh.scale.set(Math.max(w, 0.01), 2.2, Math.max(w, 0.01));
      ring.fade.value = Math.max(0, 1 - w / 30) * 0.9;
      // Struck just as the wave starts: it swings, glows, and dies away.
      const rung = age < wind * 0.8 || age > over ? 0 : Math.exp(-(age - wind * 0.8) * 1.6);
      swing.rotation.x = 0.13 * rung * Math.sin((age - wind * 0.8) * 7);
      strike.intensity = 900 * rung;
      for (const g of golds) g.emissive.set('#ff9a30').multiplyScalar(0.55 * rung);
    },
    dispose: () => freeAll(group),
  };
}
