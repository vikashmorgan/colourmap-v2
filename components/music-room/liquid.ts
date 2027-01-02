/**
 * The instruments of the music room (docs/specs/drive-music-room.md). Nothing in them is solid: horns of
 * liquid metal that swell where the sound runs through, a skin of soap that sings, bowls of magnetic
 * liquid under floating drops, and tubes that fill as high as the note. What they play leaves them as
 * liquid, and falls into the pool.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ORB } from '@/lib/art/alien-jam';
import { BALL, STANDS } from '@/lib/art/music-room';
import { LIGHT, MERCURY, OUT, type Shine } from './light';
import { fallOf } from './pool';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const ease = (a: number, b: number, x: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** A tube along a line, as thick as `r` says (0 to 1 along it). `aRun`: how far along, and which row of
 * the past it shows, and how much it swells. */
export function tube(
  line: THREE.Curve<THREE.Vector3>,
  r: (s: number, a: number) => number,
  { long, round, row, swell }: { long: number; round: number; row: number; swell: number },
): THREE.BufferGeometry {
  const frames = line.computeFrenetFrames(long, false);
  const at: number[] = [];
  const run: number[] = [];
  const index: number[] = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= long; i++) {
    const s = i / long;
    const c = line.getPointAt(s);
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * TAU;
      p.copy(frames.normals[i])
        .multiplyScalar(Math.cos(a))
        .addScaledVector(frames.binormals[i], Math.sin(a))
        .multiplyScalar(r(s, a))
        .add(c);
      at.push(p.x, p.y, p.z);
      run.push(s, row, swell);
      if (i < long && j < round) {
        const o = i * (round + 1) + j;
        index.push(o, o + 1, o + round + 1, o + 1, o + round + 2, o + round + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aRun', new THREE.Float32BufferAttribute(run, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // The seam: both edges lean the same way.
  const n = g.attributes.normal;
  for (let i = 0; i <= long; i++) {
    const [a, b] = [i * (round + 1), i * (round + 1) + round];
    p.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, p.x, p.y, p.z);
    n.setXYZ(b, p.x, p.y, p.z);
  }
  return g;
}
const through = (p: THREE.Vector3[]) => new THREE.CatmullRomCurve3(p, false, 'centripetal');

/** A round drop of it, a little heavier below. */
function drop(
  c: THREE.Vector3,
  r: number,
  row: number,
  squash = 1,
  fine = 1,
): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, Math.round(28 * fine), Math.round(18 * fine));
  g.scale(1, squash, 1);
  g.translate(c.x, c.y, c.z);
  g.deleteAttribute('uv');
  const n = g.attributes.position.count;
  g.setAttribute('aRun', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const run = g.attributes.aRun;
  for (let i = 0; i < n; i++) run.setXYZ(i, 0, row, 0);
  return g;
}

/** Liquid metal that swells where the sound of its row runs through it. */
function metal(shine: Shine): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: shine.all,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aRun; varying vec3 vN; varying vec3 vW; varying vec3 vRun; ${LIGHT}
      void main(){ vec3 w = past(aRun.y, aRun.x * 1.1); float lump = 0.5 + 0.5 * sin(aRun.x * 34.0 - uT * 7.0);
        float k = aRun.z * (w.x * (0.30 + 0.70 * lump) + 0.8 * w.y) + 0.010 * sin(position.y * 7.0 + uT * 1.3 + position.x * 5.0);
        vec3 p = position + normal * k; vec4 q = modelMatrix * vec4(p, 1.0); vW = q.xyz; vN = normalize(mat3(modelMatrix) * normal); vRun = vec3(aRun.x, w.x, w.y);
        gl_Position = projectionMatrix * viewMatrix * q; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vW; varying vec3 vRun; ${LIGHT} ${MERCURY}
      void main(){ vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN); bool inside = dot(n, v) < 0.0; if (inside) n = -n;
        vec3 tint = wheelAt(roundOf(vW.xz)); float end = smoothstep(0.55, 1.0, vRun.x);
        vec3 c = mercury(vW, n, v, tint, 0.25 + 1.6 * vRun.y + 1.2 * vRun.z);
        // Inside the bell burns the colour of its place.
        if (!gl_FrontFacing) { float flute = 0.5 + 0.5 * sin(atan(vN.x, vN.z) * 9.0 + 5.0 * vRun.x); float wave = 0.5 + 0.5 * sin(vRun.x * 70.0 - uT * 9.0);
          c = c * 0.35 + tint * pow(end, 3.0) * (0.10 + 0.22 * flute + vRun.y * (0.5 + 1.3 * wave) + 0.6 * vRun.z); }
        gl_FragColor = vec4(c, 1.0); ${OUT} }`,
  });
}

/* ── One for every kind ───────────────────────────────────── */

/** The alien trumpet: from the mouth down through a coil, then up over the head, where it opens towards
 * the pool like a flower. Two small ones grow out of it. Ahead is +z, `s` the side it leans to. */
function horn(s: 1 | -1, row: number, fine: number): THREE.BufferGeometry[] {
  const n = (k: number) => Math.round(k * fine);
  const bell = (a: number, k: number, wide: number, leaves: number) =>
    wide * (1 + 0.13 * Math.cos(a * leaves) * ease(0.9, 1, k)) * ease(0.72, 1.02, k) ** 2.6;
  const coil = Array.from({ length: 9 }, (_, i) => {
    const a = -0.9 + (i / 8) * TAU * 1.25;
    return V(s * (0.1 + i * 0.055), 1.06 + Math.cos(a) * 0.62, 1.15 + Math.sin(a) * 0.62);
  });
  const main = through([
    V(0, 1.56, 0.27),
    V(0, 1.5, 0.5),
    ...coil,
    V(s * 0.9, 2.3, 0.5),
    V(s * 1.02, 3.5, 0.12),
    V(s * 0.82, 4.6, 0.55),
    V(s * 0.42, 5.0, 1.65),
    V(s * 0.16, 4.72, 2.75),
  ]);
  const branch = (from: number, to: THREE.Vector3[], wide: number) => {
    const a = main.getPointAt(from);
    return tube(through([a, ...to]), (k, t) => 0.13 * (1 - 0.45 * k) + bell(t, k, wide, 5), {
      long: n(64),
      round: n(30),
      row,
      swell: 0.05,
    });
  };
  return [
    tube(
      main,
      (k, t) => 0.03 + 0.05 * ease(0.03, 0.2, k) + 0.12 * ease(0.2, 0.75, k) + bell(t, k, 1.22, 7),
      { long: n(190), round: n(46), row, swell: 0.085 },
    ),
    branch(0.66, [V(s * 1.6, 3.3, 0.3), V(s * 2.0, 3.75, 1.0), V(s * 1.9, 3.5, 1.95)], 0.62),
    branch(0.7, [V(s * 0.35, 3.5, -0.2), V(-s * 0.5, 4.1, 0.1), V(-s * 0.95, 3.95, 1.2)], 0.5),
    // It stands in a puddle of itself.
    drop(V(s * 0.3, 0.02, 1.15), 0.72, row, 0.13, fine),
    tube(
      through([V(s * 0.3, 0.02, 1.15), V(s * 0.3, 0.25, 1.15), V(s * 0.3, 0.52, 1.15)]),
      (k) => 0.36 * (1 - k) ** 2 + 0.08,
      { long: n(16), round: n(26), row, swell: 0.02 },
    ),
  ];
}

/** The ring that holds the singer's skin of soap, and the stem it grows from. */
export const SKIN = { y: 2.25, z: 1.55, r: 1.42 } as const;
function hoop(row: number, fine: number): THREE.BufferGeometry[] {
  const n = (k: number) => Math.round(k * fine);
  const { y, z, r } = SKIN;
  const ring = new THREE.CatmullRomCurve3(
    Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * TAU;
      return V(Math.sin(a) * r, y - Math.cos(a) * r, z);
    }),
    true,
  );
  return [
    tube(ring, (s) => 0.07 + 0.06 * Math.cos(s * TAU) ** 2 + 0.018 * Math.sin(s * TAU * 9), {
      long: n(150),
      round: n(18),
      row,
      swell: 0.04,
    }),
    tube(through([V(0, 0, z), V(0, 0.35, z), V(0, y - r, z)]), (k) => 0.46 * (1 - k) ** 3 + 0.1, {
      long: n(24),
      round: n(26),
      row,
      swell: 0.03,
    }),
    ...[-1, 1].map((s) =>
      tube(
        through([
          V(s * 1.0, y + 1.0, z),
          V(s * 1.35, y + 1.5, z - 0.1),
          V(s * 1.15, y + 1.95, z + 0.1),
          V(s * 0.85, y + 1.8, z + 0.15),
        ]),
        (k) => 0.085 * (1 - k) + 0.02 + 0.05 * ease(0.85, 0.97, k) * (1 - ease(0.97, 1, k)),
        { long: n(40), round: n(14), row, swell: 0.03 },
      ),
    ),
  ];
}

export const BOWL = { y: 0.98, z: 0.92, r: 0.66 } as const;
function bowl(row: number, fine: number): THREE.BufferGeometry[] {
  const n = (k: number) => Math.round(k * fine);
  const { y, z, r } = BOWL;
  return [
    tube(
      through([V(0, 0, z), V(0, 0.3, z), V(0, 0.62, z), V(0, y + 0.03, z)]),
      (k) => 0.5 * (1 - k) ** 4 + 0.09 + (r - 0.06) * ease(0.5, 1, k) ** 1.7,
      { long: n(44), round: n(44), row, swell: 0.03 },
    ),
    ...[-1, 1].map((s) =>
      tube(
        through([
          V(s * 0.5, y - 0.1, z),
          V(s * 0.95, y + 0.05, z + 0.1),
          V(s * 1.05, y + 0.7, z + 0.2),
          V(s * 0.8, y + 1.15, z + 0.3),
        ]),
        (k) => 0.07 * (1 - k) + 0.018,
        { long: n(36), round: n(14), row, swell: 0.02 },
      ),
    ),
  ];
}

/** The tubes behind the one at the far end: a fan, the same on both sides, the tallest in the middle. */
export const TUBES = 13;
const tubeLine = (i: number) => {
  const k = i - (TUBES - 1) / 2;
  const u = k / ((TUBES - 1) / 2);
  const high = 7.3 - 3.5 * u * u;
  return through([
    V(k * 0.2, 0.25, -1.5),
    V(k * 0.3, 1.2, -1.75),
    V(k * 0.52, high * 0.55, -1.9 + 0.35 * u * u),
    V(k * 0.72, high * 0.86, -1.7 + 0.8 * u * u),
    V(k * 0.86, high, -1.1 + 1.1 * u * u),
  ]);
};
const wide = (s: number) =>
  0.13 + 0.17 * ease(0.8, 0.94, s) * (1 - ease(0.95, 1.0, s) * 0.98) - 0.12 * ease(0.96, 1, s);

/* ── All of them, put where they stand ────────────────────── */

export interface Instruments {
  group: THREE.Group;
  /** How full each tube is, 0 to 1. */
  fill: number[];
  update(
    t: number,
    hits: readonly { level: number; hit: number; high: number }[],
    dt: number,
    /** Somebody walks under the ball. */
    below?: boolean,
  ): void;
}

const standing = (nr: number) =>
  new THREE.Matrix4()
    .makeRotationY(STANDS[nr].yaw)
    .setPosition(STANDS[nr].at[0], 0, STANDS[nr].at[1]);

export function instruments(shine: Shine, phone: boolean): Instruments {
  const fine = phone ? 0.5 : 1;
  const group = new THREE.Group();
  const lots: THREE.BufferGeometry[] = [];
  const put = (nr: number, parts: THREE.BufferGeometry[]) => {
    for (const g of parts) lots.push(g.applyMatrix4(standing(nr)));
  };
  // Mirrored across the hall: the left one leans to the other side.
  put(1, horn(1, 2, fine));
  put(2, horn(-1, 3, fine));
  for (const nr of [3, 4]) put(nr, hoop(nr + 1, fine));
  for (const nr of [5, 6]) put(nr, bowl(nr + 1, fine));
  put(0, [
    ...[-1, 1].map((s) => drop(V(s * 0.42, 1.12, 0.62), 0.27, 1, 0.8, fine)),
    ...[-1, 1].map((s) =>
      tube(
        through([V(s * 0.5, 0, 0.66), V(s * 0.44, 0.5, 0.64), V(s * 0.42, 0.95, 0.62)]),
        (k) => 0.34 * (1 - k) ** 3 + 0.08,
        { long: 20, round: Math.round(24 * fine), row: 1, swell: 0.02 },
      ),
    ),
    drop(V(0, 0.16, -1.55), 1.75, 1, 0.2, fine),
  ]);
  // What is played leaves as liquid, and falls into the pool.
  const mouths: THREE.Vector3[] = [
    V(0, 0.9, 0.9),
    V(0.16, 4.5, 2.9),
    V(-0.16, 4.5, 2.9),
    V(0, SKIN.y, SKIN.z + 0.1),
    V(0, SKIN.y, SKIN.z + 0.1),
    V(0, BOWL.y + 0.1, BOWL.z + 0.3),
    V(0, BOWL.y + 0.1, BOWL.z + 0.3),
  ];
  const falls: THREE.BufferGeometry[] = [];
  mouths.forEach((m, nr) => {
    const from = m.applyMatrix4(standing(nr));
    const [x, z] = fallOf(nr);
    const mid = from.clone().lerp(V(x, 0, z), 0.5);
    mid.y = from.y + (nr === 1 || nr === 2 ? 0.1 : 0.55);
    const g = tube(new THREE.QuadraticBezierCurve3(from, mid, V(x, -0.05, z)), () => 0.1, {
      long: phone ? 60 : 120,
      round: phone ? 8 : 14,
      row: nr + 1,
      swell: 0,
    });
    falls.push(g);
  });

  const skin = metal(shine);
  const body = new THREE.Mesh(mergeGeometries(lots), skin);
  body.name = 'instruments';

  // The falling liquid: as thick as the sound was when it left, and broken into drops.
  const fall = new THREE.ShaderMaterial({
    uniforms: shine.all,
    vertexShader: `attribute vec3 aRun; varying vec3 vN; varying vec3 vW; varying float vK; ${LIGHT}
      void main(){ vec3 w = past(aRun.y, aRun.x * 0.75); float s = aRun.x; float bead = 0.5 + 0.5 * sin(s * 58.0 - uT * 15.0);
        float k = (w.x * 0.75 + w.y * 0.7) * mix(1.0, 0.25 + 0.95 * bead * bead, smoothstep(0.06, 0.4, s)) * smoothstep(0.0, 0.03, s); vK = k;
        vec3 p = position + normal * (k - 1.0) * 0.1; vec4 q = modelMatrix * vec4(p, 1.0); vW = q.xyz;
        // Each drop is round: its skin leans ahead and back along the fall.
        vN = normalize(mat3(modelMatrix) * normal + vec3(0.0, 0.75 * cos(s * 58.0 - uT * 15.0), 0.0)); gl_Position = projectionMatrix * viewMatrix * q; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vW; varying float vK; ${LIGHT} ${MERCURY}
      void main(){ if (vK < 0.13) discard; vec3 v = normalize(cameraPosition - vW); vec3 tint = wheelAt(roundOf(vW.xz)); gl_FragColor = vec4(mercury(vW, normalize(vN), v, tint, 1.3) + tint * 0.28, 1.0); ${OUT} }`,
  });
  const stream = new THREE.Mesh(mergeGeometries(falls), fall);
  stream.frustumCulled = false;
  group.add(body, stream);

  /* The tubes: glass, and what stands in it. */
  const fill = Array.from({ length: TUBES }, () => 0.12);
  const uFill = { value: fill };
  const glassAt: THREE.BufferGeometry[] = [];
  const inAt: THREE.BufferGeometry[] = [];
  for (let i = 0; i < TUBES; i++) {
    const o = { long: phone ? 40 : 80, round: phone ? 10 : 20, row: i, swell: 0 };
    glassAt.push(tube(tubeLine(i), (s) => wide(s), o));
    inAt.push(tube(tubeLine(i), (s) => wide(s) * 0.74, o));
  }
  const set = (g: THREE.BufferGeometry[]) => mergeGeometries(g).applyMatrix4(standing(0));
  const show = 'varying vec3 vN; varying vec3 vW; varying vec3 vRun;';
  const plain = `attribute vec3 aRun; ${show} void main(){ vRun = aRun; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * q; }`;
  const inner = new THREE.Mesh(
    set(inAt),
    new THREE.ShaderMaterial({
      uniforms: { ...shine.all, uFill },
      side: THREE.DoubleSide,
      vertexShader: plain,
      fragmentShader: `${show} uniform float uFill[${TUBES}]; ${LIGHT}
        void main(){ float top = 0.0; for (int i = 0; i < ${TUBES}; i++) top += uFill[i] * (1.0 - step(0.5, abs(float(i) - vRun.y)));
          top += 0.006 * sin(uT * 3.0 + vRun.y); if (vRun.x > top) discard; vec3 v = normalize(cameraPosition - vW); float f = clamp(abs(dot(normalize(vN), v)), 0.0, 1.0);
          vec3 own = wheelAt((vRun.y / ${TUBES - 1}.0 - 0.5) * 0.84); float bub = smoothstep(0.93, 1.0, sin(vRun.x * 90.0 - uT * 3.0 + vRun.y * 9.0) * sin(vRun.x * 31.0 + vRun.y * 5.0 - uT));
          float near = smoothstep(0.10, 0.0, top - vRun.x); vec3 c = own * (0.16 + 0.34 * f * f + 1.3 * near * (0.35 + past(1.0, 0.0).x)) + own * bub * 0.5 + vec3(1.0, 0.9, 0.8) * smoothstep(0.012, 0.0, top - vRun.x) * 0.6;
          gl_FragColor = vec4(c, 1.0); ${OUT} }`,
    }),
  );
  const glass = new THREE.Mesh(
    set(glassAt),
    new THREE.ShaderMaterial({
      uniforms: shine.all,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: plain,
      fragmentShader: `${show} ${LIGHT} void main(){ vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN); float f = pow(1.0 - abs(dot(n, v)), 2.2);
        vec3 c = hall(reflect(-v, n)) * (0.25 + 0.9 * f) + wheelAt((vRun.y / ${TUBES - 1}.0 - 0.5) * 0.84 + 0.2 * f) * f * 0.30; gl_FragColor = vec4(c, 1.0); ${OUT} }`,
    }),
  );
  group.add(inner, glass);

  /* The skins of soap the two singers sing into. */
  const disc = new THREE.PlaneGeometry(2, 2);
  for (const nr of [3, 4]) {
    const m = new THREE.Mesh(
      disc,
      new THREE.ShaderMaterial({
        uniforms: { ...shine.all, uRow: { value: nr + 1 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader:
          'varying vec2 vQ; varying vec3 vW; varying vec3 vN; void main(){ vQ = position.xy; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0)); gl_Position = projectionMatrix * viewMatrix * q; }',
        fragmentShader: `uniform float uRow; varying vec2 vQ; varying vec3 vW; varying vec3 vN; ${LIGHT}
          void main(){ float r = length(vQ); if (r > 1.0) discard; float a = atan(vQ.x, vQ.y); vec3 w = past(uRow, r * 0.35); vec3 now = past(uRow, 0.0);
            // The figure the voice makes in it: more rays and more rings, the higher the note.
            float rays = 3.0 + floor(now.z * 5.0 + 0.5); float rings = 6.0 + 16.0 * now.z; float still = smoothstep(1.0, 0.85, r);
            float wave = cos(r * rings - uT * 5.0) * (0.55 + 0.45 * cos(a * 2.0 * rays)) * w.x * still;
            vec2 q = vQ + 0.06 * vec2(sin(vQ.y * 5.0 + uT * 0.5), cos(vQ.x * 4.0 - uT * 0.4)); float flow = q.y * 0.9 + 0.22 * sin(q.x * 3.0 + uT * 0.35 + 2.0 * sin(q.y * 2.3 - uT * 0.23)) + 0.12 * sin(q.x * 7.0 - q.y * 5.0 + uT * 0.5);
            vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN + 0.5 * wave * vec3(vQ.x, vQ.y, 0.0)); if (dot(n, v) < 0.0) n = -n;
            float f = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.0); vec3 film = wheelAt(flow * 0.75 + 0.22 * wave + 0.3 * f + uRow * 0.1);
            float band = 0.5 + 0.5 * cos(flow * 17.0 + wave * 6.0); float k = 0.10 + 0.22 * f + 0.30 * smoothstep(0.75, 1.0, r) + w.x * (0.20 + 0.55 * max(wave, 0.0)) + 0.3 * now.y * (1.0 - r);
            vec3 c = film * (0.35 + 0.65 * band) * k * 1.5 + hall(reflect(-v, n)) * (0.25 + f); gl_FragColor = vec4(c, clamp(0.12 + 0.55 * k, 0.0, 0.8)); ${OUT} }`,
      }),
    );
    m.scale.setScalar(SKIN.r);
    m.position.set(0, SKIN.y, SKIN.z);
    const g = new THREE.Group();
    g.applyMatrix4(standing(nr));
    g.add(m);
    group.add(g);
  }

  /* The magnetic liquid: the ball over the pool, and what lies in the two bowls. */
  const spiky = (row: number, r: number, much: number, dense: number) =>
    new THREE.ShaderMaterial({
      uniforms: { ...shine.all, uRow: { value: row } },
      vertexShader: `uniform float uRow; varying vec3 vN; varying vec3 vW; varying float vH; ${LIGHT}
        const float K = ${dense.toFixed(2)};
        // Spikes as they stand on a ball between magnets: the same seen from twelve sides.
        float high(vec3 d){ float g = 0.618034; vec3 a = vec3(1.0, 1.0 + g, 0.0) / length(vec2(1.0, 1.0 + g)); float s = cos(K * dot(d, a)) + cos(K * dot(d, vec3(-a.x, a.y, 0.0))) + cos(K * dot(d, vec3(0.0, a.x, a.y))) + cos(K * dot(d, vec3(0.0, -a.x, a.y))) + cos(K * dot(d, vec3(a.y, 0.0, a.x))) + cos(K * dot(d, vec3(a.y, 0.0, -a.x)));
          float u = clamp((s / 6.0 + 0.30) / 1.1, 0.0, 1.0); vec3 w = past(uRow, 0.0); vec3 h = past(0.0, (1.0 - abs(d.y)) * 0.25); return u * u * (0.06 + 0.20 * h.x + 0.55 * w.x + 0.35 * w.y) * ${much.toFixed(2)}; }
        void main(){ vec3 d = normalize(position); float c = uT * 0.13; vec3 e = vec3(cos(c) * d.x + sin(c) * d.z, d.y, cos(c) * d.z - sin(c) * d.x);
          vec3 t = normalize(cross(d, abs(d.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))); vec3 b = cross(d, t);
          #define AT(q) ((q) * (1.0 + high(vec3(cos(c) * (q).x + sin(c) * (q).z, (q).y, cos(c) * (q).z - sin(c) * (q).x))))
          float s = 0.012; vec3 p = d * (1.0 + high(e)); vec3 p1 = AT(normalize(d + t * s)); vec3 p2 = AT(normalize(d + b * s)); vH = length(p) - 1.0;
          vN = normalize(mat3(modelMatrix) * cross(p1 - p, p2 - p)); vec4 q = modelMatrix * vec4(p * ${r.toFixed(3)}, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vW; varying float vH; uniform float uRow; ${LIGHT} ${MERCURY}
        void main(){ vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN); if (dot(n, v) < 0.0) n = -n; vec3 w = past(uRow, 0.0);
          vec3 tint = wheelAt(${row === ORB + 1 ? 'roundOf(n.xz)' : 'roundOf(vW.xz)'}); float low = 1.0 - smoothstep(0.0, 0.25, vH);
          gl_FragColor = vec4(mercury(vW, n, v, tint, 0.3 + w.x) * 0.9 + tint * low * (0.05 + 0.8 * w.x + 0.12 * uHeart), 1.0); ${OUT} }`,
    });
  const ball = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, phone ? 28 : 56),
    spiky(ORB + 1, BALL.r, 1, 15),
  );
  ball.frustumCulled = false;
  group.add(ball);
  const beads: { mesh: THREE.Mesh; home: THREE.Vector3; fell: number; nr: number; k: number }[] =
    [];
  const bead = new THREE.SphereGeometry(1, phone ? 18 : 32, phone ? 12 : 24);
  bead.setAttribute(
    'aRun',
    new THREE.Float32BufferAttribute(new Float32Array(bead.attributes.position.count * 3), 3),
  );
  const BEADS = 6;
  for (const nr of [5, 6]) {
    const g = new THREE.Group();
    g.applyMatrix4(standing(nr));
    const wet = new THREE.Mesh(
      new THREE.SphereGeometry(1, phone ? 64 : 120, phone ? 24 : 48, 0, TAU, 0, Math.PI / 2),
      spiky(nr + 1, BOWL.r * 0.84, 0.9, 11),
    );
    wet.position.set(0, BOWL.y - 0.08, BOWL.z);
    wet.scale.y = 0.45;
    g.add(wet);
    for (let k = 0; k < BEADS; k++) {
      const u = k / (BEADS - 1);
      const a = (u - 0.5) * 2.2 * (nr === 5 ? 1 : -1);
      const mesh = new THREE.Mesh(bead, skin);
      const home = V(Math.sin(a) * 0.82, 1.62 + 0.5 * Math.cos(a), BOWL.z + 0.16);
      mesh.userData.r = 0.17 - 0.085 * u;
      mesh.position.copy(home);
      g.add(mesh);
      beads.push({ mesh, home, fell: -9, nr, k });
    }
    group.add(g);
  }

  const struck = [0, 0];
  let up = 0;
  return {
    group,
    fill,
    update(t, hits, dt, below) {
      const orb = hits[ORB];
      // It makes room for whoever walks under it, and hangs over you like a crown.
      up += ((below ? 4.2 : 0) - up) * (1 - Math.exp(-dt * 1.2));
      ball.position.set(0, BALL.y + up + 0.12 * Math.sin(t * 0.6) + 0.25 * orb.level, 0);
      for (let i = 0; i < TUBES; i++) {
        const k = i / (TUBES - 1);
        // The note stands highest in its own tube, and less and less in those beside it.
        const near = Math.exp(-(((k - hits[0].high) / 0.11) ** 2));
        const rest = 0.16 + 0.05 * Math.sin(t * 0.8 + Math.abs(i - (TUBES - 1) / 2) * 0.7);
        const want = rest + hits[0].level * (0.16 + 0.56 * near);
        fill[i] += (want - fill[i]) * (1 - Math.exp(-dt * (want > fill[i] ? 4 : 1.4)));
      }
      for (const [j, nr] of [5, 6].entries()) {
        const fresh = hits[nr].hit > struck[j] + 0.3;
        struck[j] = hits[nr].hit;
        for (const b of beads) {
          if (b.nr !== nr) continue;
          if (fresh && Math.round(hits[nr].high * (BEADS - 1)) === b.k) b.fell = t;
          // Struck, it drops to the liquid, goes flat, and springs back up.
          const s = t - b.fell;
          const down = s < 0.7 ? Math.sin(Math.min(1, s / 0.7) * Math.PI) ** 1.4 : 0;
          const { r } = b.mesh.userData as { r: number };
          const shiver = s < 2 ? 0.3 * Math.exp(-s * 2.6) * Math.cos(s * 19) : 0;
          b.mesh.position.copy(b.home);
          b.mesh.position.y +=
            0.05 * Math.sin(t * 1.1 + b.k * 1.3) - down * (b.home.y - BOWL.y - 0.25);
          b.mesh.position.x *= 1 - 0.55 * down;
          b.mesh.scale.set(r * (1 - shiver / 2), r * (1 + shiver), r * (1 - shiver / 2));
        }
      }
    },
  };
}
