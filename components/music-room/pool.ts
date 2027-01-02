/**
 * The floor of the music room (docs/specs/drive-music-room.md): a black pool of magnetic liquid. Every
 * sound pulls it up into spikes: they start where that alien's liquid falls in and run over the pool, and
 * the heart sends its own rings out from the middle. In it lies the wheel of colours of Liquid Slide, one
 * tile for each chord, which melts where the floor moves.
 */

import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { LOOP, ORB } from '@/lib/art/alien-jam';
import { BAND, POOL, STANDS } from '@/lib/art/music-room';
import { LIGHT, OUT, type Shine } from './light';

/** Where the liquid of each of the seven falls into the pool. */
export const FALL = 5.9;
export const fallOf = (nr: number): [number, number] => {
  const a = (STANDS[nr].deg * Math.PI) / 180;
  return [Math.sin(a) * FALL, -Math.cos(a) * FALL];
};
/** How many things can pull at it at once: fingers, and you at its edge. */
export const PULLS = 3;
/** How many of your last steps it still feels. */
export const STEPS = 12;
/** How far apart two spikes are (m). */
const APART = 0.6;
/** How high the highest stand (m), and how long a sound takes to run on by a metre (s). */
const HIGH = 2.3;
const RUN = 0.13;
const f = (n: number) => n.toFixed(4);

/** A round sheet: rings of points, closer together than the spikes. Lies in x and y, up is z. */
function sheet(cell: number): THREE.BufferGeometry {
  const n = Math.ceil((POOL * 2) / cell);
  const at: number[] = [];
  const index: number[] = [];
  const nr = new Map<number, number>();
  const point = (i: number, j: number) => {
    const key = j * (n + 1) + i;
    let k = nr.get(key);
    if (k === undefined) {
      k = nr.size;
      nr.set(key, k);
      let [x, y] = [(i / n) * 2 - 1, (j / n) * 2 - 1];
      // A square pressed into a circle, so that its edge is smooth.
      const m = Math.max(Math.abs(x), Math.abs(y));
      const r = Math.hypot(x, y) || 1;
      const u = m ** 3;
      const s = 1 - u + (u * m) / r;
      [x, y] = [x * s, y * s];
      at.push(x * POOL, y * POOL, 0);
    }
    return k;
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1)];
      // The cut runs the other way in every second square: the sheet is the same on both sides.
      if ((i + j) % 2) index.push(a, b, c, b, d, c);
      else index.push(a, b, d, a, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}

const SHAPE = `
  uniform vec4 uPull[${PULLS}]; uniform vec3 uKind; uniform vec4 uYou; uniform vec4 uEye; uniform vec3 uStep[${STEPS}];
  // How strongly the liquid is pulled up at a place.
  float pulled(vec2 p){
    float r = length(p); float beat = past(0.0, r * 0.11).x; float a = 0.02 + 0.42 * beat * exp(-r * r / 16.0) + 0.10 * beat;
    ${STANDS.map((_, i) => {
      const [x, z] = fallOf(i);
      return `{ float d = length(p - vec2(${f(x)}, ${f(z)})); vec3 w = past(${i + 1}.0, d * ${f(RUN)}); a += (0.66 * w.x + 0.8 * w.y + 0.05 * w.x * sin(uT * 17.0 - d * 4.0)) * exp(-d * d / (5.0 + 9.0 * w.x + 6.0 * w.y)); }`;
    }).join('\n    ')}
    { vec3 w = past(${ORB + 1}.0, r * 0.22); a += (0.6 * w.x + 0.5 * w.y) * exp(-pow(r - 2.2, 2.0) / 6.0); }
    float u = roundOf(p); u = (u - floor(u)) * ${LOOP.length}.0; float lit = 0.0; for (int i = 0; i < ${LOOP.length}; i++) lit += uLit[i] * step(float(i), u) * step(u, float(i) + 1.0);
    a += 0.05 * lit * smoothstep(${f(BAND.from - 0.3)}, ${f(BAND.from + 0.6)}, r) * smoothstep(${f(BAND.to + 0.3)}, ${f(BAND.to - 0.6)}, r);
    for (int i = 0; i < ${PULLS}; i++) { float d = length(p - uPull[i].xy); a += uPull[i].z * exp(-d * d / 1.1); }
    // You: where you have walked it rises behind you, round you it stands as a crown that grows as you
    // move, and a roll throws a ring out over the whole pool. Where you are it makes way.
    if (uYou.w > 0.01) {
      for (int i = 0; i < ${STEPS}; i++) { vec2 o = p - uStep[i].xy; a += uStep[i].z * exp(-dot(o, o) / 0.75); }
      float d = length(p - uYou.xy); float crown = (d - 1.75 - 0.25 * uYou.z) / 0.62;
      a += uYou.w * (0.42 + 0.56 * uYou.z + 0.16 * beat) * exp(-crown * crown);
      float wave = (d - uEye.z) / 0.8; a += uEye.w * exp(-wave * wave);
      // In the very middle the whole liquid turns to you: a second crown, further out.
      float mid = smoothstep(1.6, 0.5, length(uYou.xy)); float far = (r - 3.5 - 0.25 * sin(uT * 1.1)) / 0.65; a += uYou.w * mid * (0.62 + 0.4 * beat) * exp(-far * far);
      vec2 way = uEye.xy - uYou.xy; float along = clamp(dot(p - uYou.xy, way) / max(dot(way, way), 0.01), 0.0, 1.0);
      a *= mix(1.0, smoothstep(0.55, 1.25, d) * smoothstep(0.5, 1.5, length(p - uYou.xy - way * along)), uYou.w);
    }
    // A breath leaves it smooth; what is louder breaks it into spikes.
    a = max(0.0, a - 0.055) * 1.22; a = a < 0.6 ? a : 0.6 + 0.4 * (1.0 - exp(-(a - 0.6) * 2.5)); return a * smoothstep(${f(POOL)}, ${f(POOL - 0.9)}, r); }
  // Where the spikes stand: the same on both sides, like a figure of sand on a plate that sings. Its
  // three kinds (six, eight or twelve ways round) melt into one another as the chords change.
  vec3 figure(vec2 p){ vec3 o = vec3(0.0); const float K = ${f((Math.PI * 2) / APART)}; float c; vec2 d; float a;
    ${[
      [3, 'x', 0],
      [4, 'y', 0],
      [6, 'z', 0],
    ]
      .map(([n, k]) =>
        Array.from({ length: n as number }, (_, j) => {
          const a = (Math.PI * j) / (n as number);
          const [x, y] = [Math.cos(a), Math.sin(a)];
          return `d = vec2(${f(x)}, ${f(y)}); a = K * dot(d, p); o += uKind.${k} * ${f(1 / (n as number))} * vec3(cos(a), -K * sin(a) * d);`;
        }).join(' '),
      )
      .join('\n    ')}
    return o; }
  // From the figure to a spike, and how steep that is.
  vec2 spike(float k){ float u = clamp((k + 0.32) / 1.32, 0.0, 1.0); return vec2(u * u * u, 3.0 * u * u / 1.32); }
  // Soft sounds make a low field, loud ones throw it up.
  float tall(float a){ return ${f(HIGH)} * a * (0.35 + 0.65 * a); }
  float swell(vec2 p){ return 0.022 * sin(1.7 * length(p) - uT * 1.1) + 0.012 * sin(p.y * 1.9 + uT * 0.7) + uYou.w * (0.008 + 0.035 * uYou.z) * sin(length(p - uYou.xy) * 7.0 - uT * 9.0) * exp(-length(p - uYou.xy) * 0.7); }
`;

const VERTEX = `
  uniform mat4 textureMatrix; varying vec4 vMirror; varying vec2 vP; varying vec3 vPull; varying vec3 vW; ${LIGHT} ${SHAPE}
  void main(){
    vec2 p = vec2(position.x, -position.y); vP = p; float e = 0.06; float a = pulled(p);
    vPull = vec3(a, (pulled(p + vec2(e, 0.0)) - a) / e, (pulled(p + vec2(0.0, e)) - a) / e);
    float h = tall(a) * spike(figure(p).x).x + swell(p) - 0.10 * smoothstep(0.1, 0.8, a);
    vec3 at = vec3(position.xy, h); vMirror = textureMatrix * vec4(position, 1.0);
    vec4 w = modelMatrix * vec4(at, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

const FRAGMENT = `
  uniform sampler2D tDiffuse; uniform float uMirror; varying vec4 vMirror; varying vec2 vP; varying vec3 vPull; varying vec3 vW; ${LIGHT} ${SHAPE}
  float cell(vec2 i){ return fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453); }
  void main(){
    float r = length(vP); vec3 g = figure(vP); vec2 s = spike(g.x); float up = vPull.x;
    vec2 slope = tall(up) * s.y * g.yz + s.x * ${f(HIGH)} * (0.35 + 1.3 * up) * vPull.yz; slope.x += 0.02 * cos(vP.x * 2.0 + uT * 0.6);
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y)); vec3 v = normalize(cameraPosition - vW);
    float face = clamp(dot(n, v), 0.0, 1.0); float fres = 0.06 + 0.94 * pow(1.0 - face, 4.0);
    vec3 R = reflect(-v, n); R.y = abs(R.y);
    // On a steep flank the windows would be thinner than a dot: there it shows only their light.
    vec3 sky = mix(hall(R), ringAt(roundOf(R.xz)) * (0.12 + 0.75 * smoothstep(0.0, 0.7, R.y)), smoothstep(0.93, 0.6, n.y));
    vec2 uv = vMirror.xy / vMirror.w + n.xz * vec2(0.10, 0.06);
    sky *= 0.55; vec3 glass = texture2D(tDiffuse, clamp(uv, 0.002, 0.998)).rgb;
    vec3 seen = mix(sky, glass, uMirror * smoothstep(0.80, 0.985, n.y));

    // The wheel: tiles of colour under the black, one for each chord, that melt into one another.
    float turn = roundOf(vP); turn -= floor(turn); float k = turn * ${LOOP.length}.0; float id = floor(k); float lit = 0.0; float next = 0.0;
    for (int i = 0; i < ${LOOP.length}; i++) { lit += uLit[i] * (1.0 - step(0.5, abs(float(i) - id))); }
    // Where two tiles have melted together the light runs over from one to the other.
    float half1 = fract(k) - 0.5; float beside = mod(id + sign(half1) + ${LOOP.length}.0, ${LOOP.length}.0);
    for (int i = 0; i < ${LOOP.length}; i++) { next += uLit[i] * (1.0 - step(0.5, abs(float(i) - beside))); }
    lit = mix(lit, next, 0.5 * smoothstep(0.15, 0.5, abs(half1)));
    float melt = smoothstep(0.06, 0.5, up);
    float wob = 0.05 * sin(r * 5.0 + uT * 0.8 + id) + 0.34 * up * sin(r * 3.0 - uT * 1.6);
    float side = (0.5 - abs(fract(k) - 0.5)) * 6.2831853 / ${LOOP.length}.0 * r; side += 0.05 * sin(r * 4.0 + uT * 0.5 + id * 2.0); float gap = smoothstep(0.0, 0.34 + 0.3 * melt, side + 0.5 * melt);
    float edge = smoothstep(${f(BAND.from)}, ${f(BAND.from + 0.35)}, r + wob) * smoothstep(${f(BAND.to)}, ${f(BAND.to - 0.35)}, r + wob);
    // Inside a tile the colour itself is liquid: it folds over itself, slowly.
    vec2 q = vP * 0.9 + 0.5 * vec2(sin(vP.y * 1.5 + uT * 0.21), cos(vP.x * 1.3 - uT * 0.17)); q += 0.35 * vec2(sin(q.y * 2.9 - uT * 0.23), cos(q.x * 2.6 + uT * 0.19));
    float fold = 0.5 + 0.5 * sin(q.x * 1.9 + q.y * 1.5); float line = pow(1.0 - abs(sin(q.x * 1.3 - q.y * 1.7)), 7.0);
    vec3 own = wheelAt(turn + 0.05 * (fold - 0.5)); float tile = edge * gap;
    // Light comes up through the thin liquid in the valleys; the spikes stand black against it.
    float thin = mix(1.0, pow(1.0 - s.x, 2.0), smoothstep(0.03, 0.22, up));
    float shine = 0.34 + 0.14 * uHeart + 1.15 * lit;
    vec3 c = own * tile * shine * (0.35 + 0.65 * thin) * (0.45 + 0.75 * fold + 0.4 * line);
    // A drop of light runs along the loop.
    float ahead = abs(fract(turn - uRound + 0.5) - 0.5) * 6.2831853 * r; float drop = length(vec2(ahead, r - ${f(BAND.from - 0.32)}));
    c += own * (1.8 * smoothstep(0.17, 0.05, drop) + 0.35 * exp(-drop * drop * 7.0));
    // Whatever is played throws its colour over the floor round where it falls in, and out in rings.
    ${STANDS.map(({ deg }, i) => {
      const [x, z] = fallOf(i);
      return `{ float d = length(vP - vec2(${f(x)}, ${f(z)})); vec3 w = past(${i + 1}.0, d * ${f(RUN)}); c += wheelAt(${f(deg / 360)} + 0.06 * (w.z - 0.5) - d * 0.03) * (0.9 * w.x + 0.9 * w.y) * exp(-d * d / 7.0) * thin * 0.55; }`;
    }).join('\n    ')}
    { vec3 w = past(0.0, r * 0.11); c += wheelAt(turn) * w.x * w.x * 0.30 * exp(-r * 0.25) * thin; w = past(${ORB + 1}.0, r * 0.22); c += own * w.x * 0.5 * thin * exp(-pow(r - 2.2, 2.0) / 6.0); }
    // The film of colours on the flanks of the spikes: each keeps the colour of its part of the wheel.
    float flank = smoothstep(0.995, 0.72, n.y);
    c += wheelAt(turn + 0.16 * (1.0 - face) + 0.05 * n.x) * flank * (0.10 + 0.5 * up) * (0.35 + 0.65 * pow(1.0 - face, 1.5));
    c += seen * mix(0.34, 0.07, tile) + seen * 0.9 * fres;
    c += vec3(1.0, 0.9, 0.78) * pow(max(dot(reflect(-v, n), normalize(vec3(0.0, 0.93, 0.37))), 0.0), 160.0) * 3.0 * up;
    gl_FragColor = vec4(c, 1.0); ${OUT} }`;

export class Pool {
  readonly mesh: Reflector;
  readonly uPull = { value: Array.from({ length: PULLS }, () => new THREE.Vector4()) };
  /** You on it: where, how fast (0 to 1), and how much you are there. */
  readonly uYou = { value: new THREE.Vector4() };
  /** Where you are seen from, and the ring that a roll throws: how far out it is, how strong. */
  readonly uEye = { value: new THREE.Vector4() };
  readonly uStep = { value: Array.from({ length: STEPS }, () => new THREE.Vector3()) };
  private nextStep = 0;
  private rolled = false;
  private uKind = { value: new THREE.Vector3(0, 0, 1) };

  constructor(shine: Shine, phone: boolean) {
    this.mesh = new Reflector(sheet(phone ? 0.115 : 0.062), {
      textureWidth: phone ? 384 : 1024,
      textureHeight: phone ? 384 : 1024,
      clipBias: 0.003,
      shader: {
        name: 'music-pool',
        uniforms: {
          color: { value: null },
          tDiffuse: { value: null },
          textureMatrix: { value: null },
          uMirror: { value: 1 },
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
      },
    });
    Object.assign((this.mesh.material as THREE.ShaderMaterial).uniforms, shine.all, {
      uPull: this.uPull,
      uKind: this.uKind,
      uYou: this.uYou,
      uEye: this.uEye,
      uStep: this.uStep,
    });
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.frustumCulled = false;
  }

  /** You walk on it, or not (null): where you are, how fast (0 to 1), whether you roll, and where the
   * camera is. All in the room's own metres. */
  walked(
    you: { at: [number, number]; fast: number; rolls: boolean; eye: [number, number] } | null,
    dt: number,
  ) {
    const [y, e, steps] = [this.uYou.value, this.uEye.value, this.uStep.value];
    for (const s of steps) s.z *= Math.exp(-dt / 1.1);
    e.z += dt * 6.5;
    e.w *= Math.exp(-dt * 0.9);
    const there = you !== null && Math.hypot(...you.at) < POOL + 0.6;
    y.w += ((there ? 1 : 0) - y.w) * (1 - Math.exp(-dt * 4));
    if (!you) return;
    y.x = you.at[0];
    y.y = you.at[1];
    y.z += (you.fast - y.z) * (1 - Math.exp(-dt * (you.fast > y.z ? 7 : 1.8)));
    e.x = you.eye[0];
    e.y = you.eye[1];
    if (there && you.rolls && !this.rolled) {
      e.z = 0.8;
      e.w = 0.95;
    }
    this.rolled = you.rolls;
    const last = steps[(this.nextStep + STEPS - 1) % STEPS];
    if (there && you.fast > 0.05 && Math.hypot(last.x - y.x, last.y - y.y) > 0.5) {
      steps[this.nextStep].set(y.x, y.y, 0.45 + 0.5 * you.fast);
      this.nextStep = (this.nextStep + 1) % STEPS;
    }
  }

  /** The figure of each chord: twelve ways round, six, eight, and again. */
  update(nr: number, dt: number) {
    const want = [
      [0, 0, 1],
      [1, 0, 0],
      [0, 1, 0],
      [0.3, 0, 0.7],
    ][nr % 4];
    const k = 1 - Math.exp(-dt * 0.7);
    this.uKind.value.lerp(new THREE.Vector3(...want), k);
  }

  dispose() {
    this.mesh.dispose();
  }
}
