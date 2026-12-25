/**
 * The light of the high railway (docs/specs/drive-space.md, "Round 36: the high railway"). Asked
 * 2026-12-24: "the light effects are the most important thing of it all. They create the atmosphere
 * the best. Stuff moving up, stuff moving down."
 *
 * The line sleeps in ember. Beads of light run ahead of a train, the rails burn gold under it, and
 * they cool to red behind it; the same light drips down every pier and hangs in the dust below the
 * deck and over the halls. Each lamp throws a long beam, sparks fall from the wheels, and a warm
 * pool slides over the sand. All of it is moved on the graphics chip from the trains' places.
 */

import * as THREE from 'three';
import {
  besideRail,
  CAR,
  DECK,
  HALL,
  RAIL_LONG,
  RAIL_PIERS,
  RAIL_STOPS,
  RAIL_TRAINS,
  RUN,
  railWay,
  TRAIN_HALF,
  TRAINS_EACH_WAY,
  trainAt,
} from '@/lib/art/mars-rail';
import { AIR, AIR_GLSL } from './mars-air';
import { chance } from './mars-land';
import { TALL, trueSize } from './true-size';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const f1 = (v: number) => v.toFixed(1);

/** Where every train is, for the shaders: metres round the line, the ones running up it first. */
const PLACES = { uTrains: { value: new Array<number>(RAIL_TRAINS.length).fill(0) } };

/**
 * How the line glows at `s` for the trains going `way` (1, -1, or 0 for both): x is the light that
 * runs before a train and over it, y the ember it leaves, z the train itself.
 */
const PRESENCE = `
  uniform float uTrains[${RAIL_TRAINS.length}];
  vec3 trainLight(float s, float way){
    vec3 l = vec3(0.0);
    for (int i = 0; i < ${RAIL_TRAINS.length}; i++) {
      float w = i < ${TRAINS_EACH_WAY} ? 1.0 : -1.0;
      if (way * w < -0.5) continue;
      float d = w * (s - uTrains[i]);
      d = mod(d + ${f1(RAIL_LONG / 2)}, ${f1(RAIL_LONG)}) - ${f1(RAIL_LONG / 2)};
      float ahead = d - ${f1(TRAIN_HALF)};
      float behind = -d - ${f1(TRAIN_HALF)};
      float on = smoothstep(26.0, 0.0, max(ahead, behind));
      l.x = max(l.x, ahead > 0.0 ? exp(-ahead / 460.0) : on);
      l.y = max(l.y, behind > 0.0 ? exp(-behind / 620.0) : 0.0);
      l.z = max(l.z, on);
    }
    return l;
  }`;

/** The nearest trains to you, as lines from tail to nose, for the copper they light up. */
const LIT = 2;
const NEAR = {
  uTail: { value: Array.from({ length: LIT }, () => V(0, -9999, 0)) },
  uNose: { value: Array.from({ length: LIT }, () => V(0, -9999, 1)) },
};

/** For inAir(): copper that takes the light of the trains running by it. */
export const NEAR_TRAINS = {
  uniforms: NEAR,
  pars: `uniform vec3 uTail[${LIT}]; uniform vec3 uNose[${LIT}];`,
  light: `
    vec3 fromTrains = vec3(0.0);
    for (int i = 0; i < ${LIT}; i++) {
      vec3 run = uNose[i] - uTail[i];
      float full = length(run); vec3 way = run / max(full, 1e-3);
      vec3 to = vAirP - uTail[i];
      float along = dot(to, way);
      // The glow of its windows, close round it.
      float off = length(to - way * clamp(along, 0.0, full));
      fromTrains += vec3(1.0, 0.47, 0.14) * 0.34 * exp(-off / 20.0);
      // Its lamp, far down the line ahead.
      float ahead = along - full;
      if (ahead > 0.0) {
        float wide = length(to - way * along);
        fromTrains += vec3(1.0, 0.66, 0.30) * 1.3 * smoothstep(ahead * 0.2 + 16.0, ahead * 0.05, wide)
          * exp(-ahead / 190.0) * smoothstep(0.0, 24.0, ahead);
      }
    }
    reflectedLight.indirectDiffuse += diffuseColor.rgb * fromTrains;`,
};

const additive = {
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide,
  fog: false,
  toneMapped: false,
} as const;

/* ── The lines of light ────────────────────────────────────── */

interface Line {
  pts: THREE.Vector3[];
  /** Metres round the line at each point, which trains it answers to, and how far down a pier it
   * is at each point (m; below 0: it lies along the deck). */
  s: number[];
  way: number;
  down: number[];
}

/** Thin lines that always face you, never thinner than you can see, each with its own soft glow. */
function lightLines(lines: Line[]): THREE.Mesh {
  const at: number[] = [];
  const run: number[] = [];
  const look: number[] = [];
  const index: number[] = [];
  for (const l of lines)
    l.pts.forEach((p, i) => {
      const [a, b] = [l.pts[Math.max(0, i - 1)], l.pts[Math.min(l.pts.length - 1, i + 1)]];
      const t = b.clone().sub(a).normalize();
      for (const side of [-1, 1]) {
        at.push(p.x, p.y, p.z);
        run.push(t.x, t.y, t.z, side);
        look.push(l.s[i], l.way, l.down[i]);
      }
      const k = at.length / 3;
      if (i) index.push(k - 4, k - 3, k - 2, k - 3, k - 1, k - 2);
    });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aRun', new THREE.Float32BufferAttribute(run, 4));
  g.setAttribute('aLook', new THREE.Float32BufferAttribute(look, 3));
  g.setIndex(index);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, ...PLACES },
      vertexShader: `attribute vec4 aRun; attribute vec3 aLook;
        varying float vSide; varying vec3 vLook; varying vec3 vW; varying float vThin;
        void main(){
          vec4 w = modelMatrix * vec4(position, 1.0);
          vec3 eye = cameraPosition - w.xyz;
          float far = length(eye);
          float wide = max(5.0, far * 0.0042);
          vThin = clamp(0.34 / (wide * 0.5), 0.09, 1.0);
          w.xyz += normalize(cross(aRun.xyz, eye) + 1e-4) * aRun.w * wide;
          vSide = aRun.w; vLook = aLook; vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `varying float vSide; varying vec3 vLook; varying vec3 vW; varying float vThin;
        ${AIR_GLSL}${PRESENCE}
        void main(){
          float s = vLook.x; float down = vLook.z;
          vec3 l = trainLight(s, vLook.y);
          float r = abs(vSide);
          float core = smoothstep(vThin * 1.6, vThin * 0.5, r);
          float soft = pow(1.0 - r, 3.0) * 0.30;
          vec3 c;
          if (down < 0.0) {
            // Beads that run on ahead of the train, closing up as it comes.
            float w = vLook.y < 0.0 ? -1.0 : 1.0;
            float bead = exp(-fract(uAirT * 1.5 - w * s / 84.0) * 5.0);
            float before = l.x * (1.0 - l.z);
            c = vec3(0.46, 0.085, 0.012) * (0.34 * cityBreath(vW.xz))
              + vec3(1.0, 0.46, 0.10) * before * (0.22 + 1.25 * bead)
              + vec3(1.0, 0.43, 0.09) * l.z
              + vec3(0.95, 0.19, 0.03) * l.y * 0.85;
          } else {
            // Drops of light falling down the pier as a train comes over, slower ones after it.
            float drop = exp(-fract(uAirT * 0.8 - down / 62.0 + s * 0.013) * 4.5);
            float rise = exp(-fract(uAirT * 0.45 + down / 96.0 + s * 0.007) * 6.0);
            float fade = exp(-down / 260.0);
            c = vec3(0.40, 0.07, 0.01) * 0.16 * fade
              + vec3(1.0, 0.45, 0.10) * l.x * l.x * (0.18 + 1.2 * drop) * fade
              + vec3(0.90, 0.17, 0.03) * l.y * l.y * (0.1 + 0.8 * rise);
          }
          gl_FragColor = vec4(c * (core + soft) * (1.0 - 0.72 * marsHaze(vW)), 1.0);
        }`,
      ...additive,
    }),
  );
  m.frustumCulled = false;
  m.userData.lines = lines.length;
  return m;
}

/** The two edges of the deck all the way round, and a line down each leg of every pier. */
function railLines(): Line[] {
  const out: Line[] = [];
  const n = Math.round(RAIL_LONG / 30);
  for (const way of [1, -1]) {
    const s = Array.from({ length: n + 1 }, (_, i) => (i * RAIL_LONG) / n);
    out.push({
      pts: s.map((v) => V(...besideRail(v, way * (DECK.half + 0.3), -0.6))),
      s,
      way,
      down: s.map(() => -1),
    });
  }
  for (const p of RAIL_PIERS)
    for (const k of [-1, 1]) {
      const rows = Array.from({ length: 8 }, (_, i) => (i * p.high) / 7);
      out.push({
        pts: rows.map((d) =>
          V(
            ...(p.stop
              ? besideRail(p.s, k * (HALL.lift - 4.6), -d - 12)
              : besideRail(p.s, k * (13 + (d / (p.high + 60)) * 13), -d - 4)),
          ),
        ),
        s: rows.map(() => p.s),
        way: 0,
        down: rows,
      });
    }
  return out;
}

/* ── Light hanging in the dust ─────────────────────────────── */

/**
 * Sheets of light in the dust: one hangs from each edge of the deck and shows only where a train
 * runs over it; one stands over the open roof of each hall and grows as a train comes in.
 */
function veils(): THREE.Mesh {
  const at: number[] = [];
  const look: number[] = [];
  const index: number[] = [];
  const sheet = (
    rows: number,
    s: (i: number) => number,
    low: (s: number) => THREE.Vector3,
    high: (s: number) => THREE.Vector3,
    way: number,
    hall: number,
  ) => {
    for (let i = 0; i <= rows; i++) {
      const v = s(i);
      const [a, b] = [low(v), high(v)];
      at.push(a.x, a.y, a.z, b.x, b.y, b.z);
      const u = i / rows;
      look.push(
        v,
        way,
        0,
        hall ? Math.min(u, 1 - u) : -1,
        v,
        way,
        1,
        hall ? Math.min(u, 1 - u) : -1,
      );
      const k = at.length / 3;
      if (i) index.push(k - 4, k - 3, k - 2, k - 3, k - 1, k - 2);
    }
  };
  const n = Math.round(RAIL_LONG / 40);
  for (const way of [1, -1])
    sheet(
      n,
      (i) => (i * RAIL_LONG) / n,
      (s) => V(...besideRail(s, way * DECK.half, -5)),
      (s) => V(...besideRail(s, way * (DECK.half + 26), -92)),
      way,
      0,
    );
  for (const stop of RAIL_STOPS)
    for (const k of [-1, 1])
      sheet(
        8,
        (i) => stop.s - HALL.half + (i * HALL.half) / 4,
        (s) => V(...besideRail(s, k * 8, HALL.r)),
        (s) => V(...besideRail(s, k * 46, HALL.r + 250)),
        0,
        1,
      );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aLook', new THREE.Float32BufferAttribute(look, 4));
  g.setIndex(index);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, ...PLACES },
      vertexShader: `attribute vec4 aLook; varying vec4 vLook; varying vec3 vW; varying vec3 vL;
        ${PRESENCE}
        void main(){
          vLook = aLook; vW = (modelMatrix * vec4(position, 1.0)).xyz;
          vL = trainLight(aLook.x, aLook.y);
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
          // Where no train is there is no veil, and nothing to paint.
          if (aLook.w < 0.0 && vL.z + vL.x * vL.x < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: `varying vec4 vLook; varying vec3 vW; varying vec3 vL; ${AIR_GLSL}
        void main(){
          float fall = pow(1.0 - vLook.z, 2.0);
          // Rays through the dust: streaks along the sheet that drift, and motes in them.
          float ray = 0.45 + 0.75 * airNoise(vec2(vLook.x * 0.09 + uAirT * 0.10, vLook.z * 1.4))
            * (0.6 + 0.8 * airNoise(vec2(vLook.x * 0.27 - uAirT * 0.22, vLook.z * 5.0 + uAirT * 0.3)));
          float a;
          if (vLook.w < 0.0) a = (vL.z * 0.34 + vL.x * vL.x * 0.05) * fall;
          else a = (0.06 + 0.17 * max(vL.z, vL.x * vL.x * 0.5)) * fall * smoothstep(0.0, 0.2, vLook.w) * cityBreath(vW.xz);
          vec3 c = mix(vec3(1.0, 0.60, 0.24), vec3(1.0, 0.36, 0.09), vLook.z);
          gl_FragColor = vec4(c * a * ray * (1.0 + 0.8 * uStorm) * (1.0 - 0.7 * marsHaze(vW)), 1.0);
        }`,
      ...additive,
    }),
  );
  m.frustumCulled = false;
  m.userData.veils = true;
  return m;
}

/* ── What each train carries ───────────────────────────────── */

const WORLD = `vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz;`;

/** How far a lamp's beam reaches (m). */
export const BEAM = 460;

/** The long beam of each train's lamp, with dust turning in it. */
function beams(count: number): THREE.InstancedMesh {
  // From the lamp out along +x, a wide soft cone round a narrow bright one.
  const geo = new THREE.CylinderGeometry(58, 3.4, BEAM, 26, 1, true);
  geo.rotateZ(-Math.PI / 2);
  geo.translate(BEAM / 2, 0, 0);
  return new THREE.InstancedMesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `varying float vK; varying vec3 vN; varying vec3 vW;
        void main(){ vK = position.x / ${f1(BEAM)}; ${WORLD}
          vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying float vK; varying vec3 vN; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float face = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
          float a = (pow(face, 2.2) * 0.34 + pow(face, 9.0) * 0.22) * pow(1.0 - vK, 1.9) * (0.35 + 0.65 * smoothstep(0.0, 0.12, vK));
          float dust = airNoise(vW.xz * 0.035 + vW.y * 0.05 - uAirT * 0.35) * 0.65
            + airNoise(vW.xy * 0.11 + uAirT * 0.5) * 0.35;
          a *= (0.55 + 0.9 * dust) * (1.0 + 0.9 * stormHere());
          gl_FragColor = vec4(mix(vec3(1.0, 0.80, 0.50), vec3(1.0, 0.52, 0.18), vK) * a * (1.0 - 0.6 * marsHaze(vW)), 1.0);
        }`,
      ...additive,
    }),
    count,
  );
}

/** The warm pool that slides over the sand under each train. */
function pools(count: number): THREE.InstancedMesh {
  const geo = new THREE.PlaneGeometry(TRAIN_HALF * 2 + 260, 210);
  geo.rotateX(-Math.PI / 2);
  return new THREE.InstancedMesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `varying vec2 vU; varying vec3 vW;
        void main(){ vU = uv * 2.0 - 1.0; ${WORLD} gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec2 vU; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float ends = smoothstep(1.0, 0.45, abs(vU.x));
          float a = ends * pow(max(1.0 - vU.y * vU.y, 0.0), 2.5);
          // Broken by the ripples of the sand.
          a *= 0.55 + 0.75 * airNoise(vW.xz * vec2(0.05, 0.13)) * (0.6 + 0.8 * airNoise(vW.xz * 0.4));
          gl_FragColor = vec4(vec3(0.78, 0.32, 0.085) * a * 0.55 * (1.0 - 0.8 * marsHaze(vW)), 1.0);
        }`,
      ...additive,
    }),
    count,
  );
}

/** The flare of a lamp: broad when it looks at you, gone from behind; red at the tail. */
function flares(count: number): THREE.InstancedMesh {
  return new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `varying vec2 vU; varying float vOn; varying float vTail; varying vec3 vW;
        void main(){
          vU = position.xy * 2.0;
          // The matrix holds the lamp's place and the way it shines; its size tells nose from tail.
          vec4 w = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vW = w.xyz;
          vec3 way = mat3(modelMatrix) * (instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz;
          float big = length(way);
          vTail = step(big, 60.0);
          vec3 eye = cameraPosition - w.xyz;
          float face = max(dot(way / big, normalize(eye)), 0.0);
          vOn = mix(0.10 + 0.9 * pow(face, 5.0), 0.25 + 0.75 * face, vTail);
          vec4 v = viewMatrix * w;
          float size = max(big * (0.35 + 0.65 * vOn), length(eye) * mix(0.012 + 0.05 * vOn, 0.012, vTail));
          v.xy += position.xy * size; v.z += 4.0;
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `varying vec2 vU; varying float vOn; varying float vTail; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float r = length(vU);
          float a = pow(max(1.0 - r, 0.0), 3.2) * 0.75 + smoothstep(0.13, 0.03, r) * 0.9;
          // A thin streak across the lens.
          a += exp(-abs(vU.y) * 60.0) * pow(max(1.0 - abs(vU.x), 0.0), 2.0) * 0.5 * vOn * (1.0 - vTail);
          vec3 c = mix(vec3(1.0, 0.72, 0.36), vec3(1.0, 0.16, 0.03), vTail);
          gl_FragColor = vec4(c * a * vOn * (1.0 - 0.45 * marsHaze(vW)), 1.0);
        }`,
      ...additive,
    }),
    count,
  );
}

/** Sparks a train may have in the air at once, how long one lives (s), how fast it falls (m/s²). */
const SPARKS = { each: 90, life: 2.8, fall: 15 };

/** Sparks from the wheels of the nearest trains, left behind over the edge and falling. */
function sparks() {
  const n = SPARKS.each * LIT;
  const g = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  const age = new THREE.BufferAttribute(new Float32Array(n), 1);
  g.setAttribute('position', at);
  g.setAttribute('aAge', age);
  const points = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      vertexShader: `attribute float aAge; ${TALL} varying float vA;
        void main(){ vA = aAge;
          vec4 v = modelViewMatrix * vec4(position, 1.0);
          gl_Position = aAge >= 1.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * v;
          gl_PointSize = clamp(1.32 / max(-v.z, 1.0), 0.0021, 0.0125) * uTall * (1.0 - 0.55 * aAge); }`,
      fragmentShader: `varying float vA;
        void main(){
          float r = length(gl_PointCoord - 0.5) * 2.0;
          vec3 c = mix(vec3(1.0, 0.78, 0.40), vec3(0.95, 0.22, 0.03), smoothstep(0.0, 0.7, vA));
          gl_FragColor = vec4(c * smoothstep(1.0, 0.15, r) * (1.0 - vA) * 1.2, 1.0);
        }`,
      ...additive,
    }),
  );
  points.frustumCulled = false;
  points.userData.sparks = n;
  trueSize(points);
  const r = chance(515);
  const seeds = Array.from({ length: n }, () => [r(), r(), r(), r()]);
  return {
    points,
    /** `which`: the trains that throw them. */
    place(t: number, which: number[]) {
      which.forEach((k, j) => {
        const train = RAIL_TRAINS[k];
        for (let i = 0; i < SPARKS.each; i++) {
          const [a, b, c, d] = seeds[j * SPARKS.each + i];
          const old = (((t / SPARKS.life + a) % 1) + 1) % 1;
          const born = t - old * SPARKS.life;
          const s = trainAt(train, born);
          const gone = Math.abs(trainAt(train, born + 0.1) - trainAt(train, born - 0.1)) / 0.2;
          // From one of the bogies, on the outer rail; more of them the faster it runs.
          const car = Math.floor(b * CAR.count) - (CAR.count - 1) / 2;
          const from = s + train.way * (car * (CAR.long + CAR.gap) + (c < 0.5 ? -11 : 11));
          const sec = old * SPARKS.life;
          const out = train.way * (DECK.half + 1 + sec * (3 + 13 * d));
          const p = besideRail(
            from + train.way * sec * 22 * c,
            out,
            1 + sec * 7 * b - (SPARKS.fall / 2) * sec ** 2,
          );
          const m = j * SPARKS.each + i;
          at.setXYZ(m, ...p);
          age.setX(
            m,
            gone > RUN.fast * 3 || gone < 6 || a > 0.25 + (gone / RUN.fast) * 0.75 ? 1 : old,
          );
        }
      });
      at.needsUpdate = true;
      age.needsUpdate = true;
    },
  };
}

/* ── All of it ─────────────────────────────────────────────── */

export interface RailLightView {
  group: THREE.Group;
  /** `eye`: where you are, in the railway's own space. */
  update(t: number, eye?: THREE.Vector3): void;
}

export function railLight(): RailLightView {
  const group = new THREE.Group();
  const n = RAIL_TRAINS.length;
  const [beam, pool, flare] = [beams(n), pools(n), flares(n * 2)];
  for (const m of [beam, pool, flare]) m.frustumCulled = false;
  beam.userData.beams = n;
  pool.renderOrder = 4;
  const fire = sparks();
  group.add(lightLines(railLines()), veils(), pool, beam, flare, fire.points);
  group.userData.railLight = true;
  const [m, q, X] = [new THREE.Matrix4(), new THREE.Quaternion(), V(1, 0, 0)];
  const [way, size] = [V(0, 0, 0), V(1, 1, 1)];
  return {
    group,
    update(t, eye) {
      const spots = RAIL_TRAINS.map((train, k) => {
        const s = trainAt(train, t);
        PLACES.uTrains.value[k] = s;
        const end = (d: number, up: number) =>
          V(...besideRail(s + train.way * d, train.way * DECK.track, up));
        const nose = end(TRAIN_HALF + 1, 7.6);
        way.set(...railWay(s + train.way * TRAIN_HALF)).multiplyScalar(train.way);
        q.setFromUnitVectors(X, way);
        beam.setMatrixAt(k, m.compose(nose, q, size.set(1, 1, 1)));
        flare.setMatrixAt(k, m.compose(nose, q, size.set(170, 170, 170)));
        const tail = end(-TRAIN_HALF - 1, 7.6);
        way.set(...railWay(s - train.way * TRAIN_HALF)).multiplyScalar(-train.way);
        q.setFromUnitVectors(X, way);
        flare.setMatrixAt(n + k, m.compose(tail, q, size.set(34, 34, 34)));
        const mid = end(0, 0);
        way
          .set(...railWay(s))
          .setY(0)
          .normalize();
        q.setFromUnitVectors(X, way);
        pool.setMatrixAt(k, m.compose(V(mid.x, 1.6, mid.z), q, size.set(1, 1, 1)));
        return { k, nose, tail, far: eye ? mid.distanceTo(eye) : k };
      });
      for (const x of [beam, pool, flare]) x.instanceMatrix.needsUpdate = true;
      spots.sort((a, b) => a.far - b.far);
      const close = spots.slice(0, LIT);
      group.updateWorldMatrix(true, false);
      close.forEach(({ nose, tail }, i) => {
        NEAR.uNose.value[i].copy(nose).applyMatrix4(group.matrixWorld);
        NEAR.uTail.value[i].copy(tail).applyMatrix4(group.matrixWorld);
      });
      fire.place(
        t,
        close.map((c) => c.k),
      );
    },
  };
}
