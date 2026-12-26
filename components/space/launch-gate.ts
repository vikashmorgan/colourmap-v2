/**
 * The mothership's triangle gate and the launch tunnel behind it (docs/specs/drive-mothership.md,
 * "The triangle gate"). Asked 2026-12-25: "make that mothership gate more beautiful, feeling of
 * depth when you go out of it". From his runway pictures: thick bands of amber between lines of hot
 * light, stepping back into a triangle that goes on and on, pale at its far end, and its light lying
 * on the dark floor.
 *
 * It is one thing seen from both sides: from the hangar you look down it to space; in space you fly
 * out of it, and it stands lit on your carrier's prow behind you.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface GateSize {
  /** Half the triangle's base, its height, and how long the tunnel runs. */
  half: number;
  height: number;
  long: number;
}

/** The mouth steps back in this many ledges, each this share of `half` wide and deep. */
export const LEDGES = 3;
const LEDGE = 0.11;
const LEDGE_DEEP = 0.16;
/** Dark frames stand in the tunnel this many half-bases apart: they slide past and give it depth. */
const FRAME_EVERY = 1.5;

/** The triangle grown outward by `d` metres on its two slopes, its foot still on the floor. */
export function grown({ half, height }: Pick<GateSize, 'half' | 'height'>, d: number) {
  const slope = Math.hypot(half, height);
  return { half: half + (d * slope) / height, height: height + (d * slope) / half };
}

/** How wide the whole mouth is with its ledges, for the wall it is cut in. */
export const mouthOf = (s: GateSize) => grown(s, LEDGES * LEDGE * s.half);

/** How far the mouth's outermost ledge stands before the tunnel (below zero: toward you). */
export const lipOf = (s: Pick<GateSize, 'half'>) => -LEDGE_DEEP * s.half * (LEDGES - 1);

/** The light of the tunnel, shared by its walls, its floor and the hangar floor before it. */
const LIGHT = `
  uniform vec2 uTri; uniform float uLong; uniform float uT; uniform float uRush;
  const vec3 RED = vec3(0.60, 0.13, 0.03); const vec3 AMB = vec3(0.90, 0.42, 0.09); const vec3 GOLD = vec3(1.0, 0.74, 0.30); const vec3 PALE = vec3(1.0, 0.94, 0.82);
  // Metres outside the two slopes (below zero: inside).
  float triD(vec2 p){ return (abs(p.x) * uTri.y + p.y * uTri.x - uTri.x * uTri.y) / length(uTri); }
  float line(float x, float w, float soft){ return smoothstep(w + soft, w, abs(x)); }
  // The slopes at a height and a depth; 'soft' blurs it, for a mirror that is not quite smooth.
  vec3 slopeAt(float y, float z, float soft){
    float u = uTri.x; float far = clamp(z / uLong, 0.0, 1.0); float s = clamp(y / uTri.y, 0.0, 1.0);
    vec3 hot = mix(mix(AMB, GOLD, smoothstep(0.0, 0.6, far)), PALE, 0.75 * smoothstep(0.65, 1.0, far));
    vec3 low = mix(RED, AMB, smoothstep(0.1, 0.9, far));
    // Thin ribs of light, a wave of them running out toward space.
    float gap = 0.125 * u; float rib = abs(fract(z / gap) - 0.5) * gap; float blur = max(soft, 0.004 * u);
    float thin = line(rib - 0.5 * gap, 0.012 * u, blur) ; float even = clamp(blur / (0.30 * gap), 0.0, 1.0); thin = mix(thin, 0.2, even);
    float run = fract((z / u - uT * (2.4 + 9.0 * uRush)) / 7.0); float wave = pow(run, 5.0) * smoothstep(1.0, 0.94, run);
    // Long lines that all run to the far end.
    float rail = line(s - 0.035, 0.008, 0.006 + 0.02 * soft) + 0.55 * line(s - 0.34, 0.003, 0.004 + 0.02 * soft) + 0.4 * line(s - 0.67, 0.003, 0.004 + 0.02 * soft);
    vec3 c = low * (0.10 + 0.13 * (1.0 - s)) + hot * thin * (0.26 + 0.9 * wave + 0.5 * uRush) + hot * rail * (0.9 + 0.8 * wave);
    // The light from outside comes in along the walls.
    c += vec3(1.0, 0.62, 0.26) * 0.42 * pow(far, 4.0); return c;
  }
  // What a ray meets inside: a slope, or the open end.
  vec3 insideAt(vec3 p, vec3 d, float soft){
    float along = dot(vec2(abs(d.x), d.y), vec2(uTri.y, uTri.x)); float best = 1e5;
    for (int i = 0; i < 2; i++) { float sx = i == 0 ? 1.0 : -1.0; float k = d.x * sx * uTri.y + d.y * uTri.x; float m = uTri.x * uTri.y - p.x * sx * uTri.y - p.y * uTri.x; if (k > 1e-5) best = min(best, m / k); }
    vec3 q = p + d * best; if (d.z > 0.0 && q.z > uLong) return vec3(0.30, 0.17, 0.09); return slopeAt(q.y, q.z, soft + 0.0025 * best);
  }`;

const uniforms = (s: GateSize) => ({
  uTri: { value: new THREE.Vector2(s.half, s.height) },
  uLong: { value: s.long },
  uT: { value: 0 },
  uRush: { value: 0 },
});
type GateUniforms = ReturnType<typeof uniforms>;

// Everything is worked out in the gate's own space, so it can stand anywhere, at any size.
const VERT = `varying vec3 vP; varying vec3 vEye;
  void main(){ vP = position; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const WALL_F = `${LIGHT} varying vec3 vP; varying vec3 vEye;
  void main(){ gl_FragColor = vec4(slopeAt(vP.y, vP.z, 0.7 * fwidth(vP.z)), 1.0); }`;

const FLOOR_F = `${LIGHT} varying vec3 vP; varying vec3 vEye;
  void main(){
    float u = uTri.x; vec3 d = normalize(vP - vEye); d.y = abs(d.y) + 1e-3; float far = clamp(vP.z / uLong, 0.0, 1.0);
    float skim = 0.30 + 0.55 * pow(1.0 - d.y, 3.0);
    // The hall's own light reaches a little way in, so its floor runs on without a seam.
    vec3 c = vec3(0.030, 0.018, 0.012) + vec3(0.17, 0.10, 0.055) * exp(-max(vP.z, 0.0) / (0.9 * u)) + insideAt(vec3(vP.x, 0.0, vP.z), d, 0.02 * u) * skim;
    // Two rows of lamps down the runway.
    float gap = 0.32 * u; float lamp = line(abs(vP.x) - 0.42 * u, 0.012 * u, 0.4 * fwidth(vP.x) + 0.002) * smoothstep(0.30, 0.26, abs(fract(vP.z / gap) - 0.5));
    c += mix(GOLD, PALE, far) * lamp; gl_FragColor = vec4(c, 1.0); }`;

/** The amber face of one ledge, hot along its inner edge. */
const BAND_F = `${LIGHT} varying vec3 vP; varying vec3 vEye; uniform vec2 uBand;
  void main(){
    float d = (triD(vP.xy) - uBand.x) / (uBand.y - uBand.x); float breathe = 0.90 + 0.10 * sin(uT * 1.6 - uBand.x / uTri.x * 9.0);
    vec3 c = mix(GOLD * 0.95, AMB * 0.80, smoothstep(0.0, 0.5, d)); c = mix(c, RED, smoothstep(0.55, 1.0, d) * 0.75);
    c = mix(c, vec3(1.0, 0.90, 0.62), line(d - 0.07, 0.055, 0.03)); gl_FragColor = vec4(c * breathe * (1.0 + 0.25 * uRush), 1.0); }`;

/** The gate's light on the wall round it: a glow, and thin grooves that echo its shape outward. */
const HALO_F = `${LIGHT} varying vec3 vP; varying vec3 vEye; uniform float uEdge;
  void main(){
    float u = uTri.x; float d = triD(vP.xy) - uEdge; if (d < 0.0) discard;
    float gap = 0.17 * u; float groove = line(fract(d / gap + 0.5) * gap - 0.5 * gap, 0.006 * u, 0.7 * fwidth(d) + 0.002 * u);
    float glow = exp(-d / (0.16 * u)); float reach = exp(-d / (0.62 * u));
    vec3 c = mix(RED, AMB, glow) * glow * 0.85 + mix(RED, AMB, 0.55) * groove * reach * 0.75 + RED * reach * 0.12;
    gl_FragColor = vec4(c * (0.94 + 0.06 * sin(uT * 1.6)), 1.0); }`;

/** The whole gate mirrored in the hangar's dark floor, softer the farther it lies from it. */
const SHINE_F = `${LIGHT} varying vec3 vP; varying vec3 vEye; uniform float uEdge;
  float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  void main(){
    float u = uTri.x; vec3 d = normalize(vP - vEye); d.y = abs(d.y) + 1e-3; if (d.z <= 0.0) discard;
    float wet = noise(vP.xz * 0.22) * 0.6 + noise(vP.xz * 0.9 + 9.0) * 0.4; d.x += (noise(vP.xz * vec2(0.5, 0.16) + 3.0) - 0.5) * 0.02;
    float run = -vP.z / d.z; vec3 q = vec3(vP.x, 0.0, vP.z) + d * run; float soft = 0.05 * u + 0.022 * run; float e = triD(q.xy);
    vec3 c = vec3(0.0);
    if (e < 0.0) c = insideAt(q, d, soft) * 1.1;
    float band = smoothstep(-soft, soft, e) * smoothstep(uEdge + soft, uEdge - soft, e); float third = fract(e / uEdge * ${LEDGES}.0);
    c = mix(c, mix(GOLD, AMB, smoothstep(0.0, 0.7, third)), band); c += mix(RED, AMB, 0.4) * exp(-max(e - uEdge, 0.0) / (0.22 * u)) * step(uEdge, e) * 0.6;
    float skim = (0.10 + 0.60 * pow(1.0 - d.y, 4.0)) * (0.45 + 0.75 * smoothstep(0.25, 0.75, wet)); float fade = exp(vP.z / (6.0 * u));
    gl_FragColor = vec4(c * skim * fade, 1.0); }`;

/** Open space past the far end, as you see it from the hangar: night, stars, a warm world. */
const SKY_F = `varying vec3 vP; varying vec3 vEye; uniform float uT; uniform float uSpan;
  float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main(){
    vec2 p = vP.xy / uSpan; vec3 c = mix(vec3(0.045, 0.026, 0.024), vec3(0.012, 0.010, 0.014), smoothstep(-0.2, 0.6, p.y));
    for (int i = 0; i < 2; i++) { float n = i == 0 ? 60.0 : 130.0; vec2 g = p * n + float(i) * 7.3; float h = hash(floor(g)); vec2 o = fract(g) - 0.5 - 0.5 * (vec2(hash(floor(g) + 5.0), hash(floor(g) + 9.0)) - 0.5);
      c += vec3(1.0, 0.92, 0.80) * step(0.80, h) * smoothstep(0.13, 0.0, length(o)) * (0.55 + 0.45 * sin(uT * 1.3 + h * 90.0)); }
    vec2 q = (p - vec2(0.080, 0.055)) / 0.105; float r = length(q); float lit = smoothstep(-0.55, 0.75, dot(vec3(q, sqrt(max(1.0 - r * r, 0.0))), normalize(vec3(-0.7, 0.55, 0.35))));
    float belts = 0.5 + 0.5 * sin(q.y * 17.0 + 1.3 * sin(q.y * 7.0 + q.x)); vec3 world = mix(vec3(0.62, 0.30, 0.13), vec3(0.98, 0.76, 0.48), belts) * (0.05 + 0.95 * lit);
    c = mix(c, world, smoothstep(1.0, 0.985, r)); c += vec3(1.0, 0.60, 0.28) * 0.38 * exp(-abs(r - 1.0) * 9.0) * step(1.0, r) * smoothstep(0.9, -0.6, dot(normalize(q), vec2(0.78, -0.62)));
    gl_FragColor = vec4(c, 1.0); }`;

/** Seen from outside, the tunnel ends in a sheet of light, hot at its heart: nobody looks into the hull. */
const CORE_F = `${LIGHT} varying vec3 vP; varying vec3 vEye;
  void main(){ float d = -triD(vP.xy) / uTri.x; float in_ = min(d, vP.y / uTri.x); vec3 c = mix(AMB, GOLD, smoothstep(0.0, 0.14, in_)); c = mix(c, PALE, smoothstep(0.10, 0.36, in_));
    gl_FragColor = vec4(c * (0.94 + 0.06 * sin(uT * 1.6)), 1.0); }`;

/** A triangular ring standing on the floor: between the slopes grown by `inner` and by `outer`. */
function ring(s: GateSize, inner: number, outer: number, deep: number): THREE.BufferGeometry {
  const [a, b] = [grown(s, inner), grown(s, outer)];
  const shape = new THREE.Shape([
    new THREE.Vector2(-b.half, 0),
    new THREE.Vector2(-a.half, 0),
    new THREE.Vector2(0, a.height),
    new THREE.Vector2(a.half, 0),
    new THREE.Vector2(b.half, 0),
    new THREE.Vector2(0, b.height),
  ]);
  return deep > 0
    ? new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false })
    : new THREE.ShapeGeometry(shape);
}

/** Two slopes, from z0 to z1, seen from inside. */
function slopes(s: Pick<GateSize, 'half' | 'height'>, z0: number, z1: number) {
  const g = new THREE.BufferGeometry();
  const [w, h] = [s.half, s.height];
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [-w, 0, z0, 0, h, z0, 0, h, z1, -w, 0, z1, w, 0, z0, 0, h, z0, 0, h, z1, w, 0, z1],
      3,
    ),
  );
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
  g.computeVertexNormals();
  return g;
}

export interface GateView {
  group: THREE.Group;
  /** Open: the way through is clear. Shut, a sheet of light fills it, seen from outside. */
  open(on: boolean): void;
  /** `rush` 0 to 1: a ship is on its way out, and the light runs ahead of it. */
  update(t: number, rush?: number): void;
}

const dark = (colour: number) =>
  new THREE.MeshStandardMaterial({
    color: colour,
    metalness: 0.75,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });

/**
 * The gate, its mouth at z = 0 with its foot on y = 0, the tunnel running to +z. `inside` adds what
 * the hangar needs (the glow on its wall, the mirror in its floor, space beyond the end), `shell`
 * what space needs: a dark hull round the last part of the tunnel and a second mouth facing out.
 */
export function launchGate(
  s: GateSize,
  o: { inside?: { floor: number }; shell?: number } = {},
): GateView {
  const g = new THREE.Group();
  const u = uniforms(s);
  const paint = (frag: string, more: object = {}, extra: Record<string, { value: unknown }> = {}) =>
    new THREE.ShaderMaterial({
      uniforms: { ...(u as GateUniforms), ...extra },
      vertexShader: VERT,
      fragmentShader: frag,
      side: THREE.DoubleSide,
      ...more,
    });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, part: string, to = g) => {
    const m = new THREE.Mesh(geo, mat);
    m.userData.gatePart = part;
    to.add(m);
    return m;
  };
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
  const step = LEDGE * s.half;
  const deep = LEDGE_DEEP * s.half;

  add(slopes(s, 0, s.long), paint(WALL_F), 'walls');
  const floor = new THREE.PlaneGeometry(s.half * 2, s.long);
  floor.rotateX(-Math.PI / 2);
  floor.translate(0, 0.02, s.long / 2);
  add(floor, paint(FLOOR_F), 'floor');

  // Dark frames, each with a line of light on its near inner edge.
  const every = FRAME_EVERY * s.half;
  const many = Math.floor(s.long / every);
  const post = ring(s, -0.07 * s.half, 0.01 * s.half, 0.1 * s.half);
  const wire = ring(s, -0.085 * s.half, -0.068 * s.half, 0.012 * s.half);
  const posts = new THREE.InstancedMesh(post, dark(0x1a120d), many);
  const wires = new THREE.InstancedMesh(
    wire,
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    many,
  );
  const m4 = new THREE.Matrix4();
  const near = new THREE.Color('#ffa63c');
  const pale = new THREE.Color('#fff0d8');
  for (let i = 0; i < many; i++) {
    m4.makeTranslation(0, 0, every * (i + 0.6));
    posts.setMatrixAt(i, m4);
    wires.setMatrixAt(i, m4);
    wires.setColorAt(
      i,
      near
        .clone()
        .lerp(pale, (i / Math.max(1, many - 1)) ** 1.5)
        .multiplyScalar(1.5),
    );
  }
  posts.userData.gatePart = 'frames';
  g.add(posts, wires);

  /** One mouth: ledges that widen toward you, each a band of amber over a dark step. */
  const mouth = () => {
    const to = new THREE.Group();
    const steps: THREE.BufferGeometry[] = [];
    for (let i = 0; i < LEDGES; i++) {
      const face = ring(s, step * i, step * (i + 1), 0);
      const z = -deep * i;
      face.translate(0, 0, z - 0.01 * s.half);
      add(
        face,
        paint(BAND_F, {}, { uBand: { value: new THREE.Vector2(step * i, step * (i + 1)) } }),
        'ledge',
        to,
      );
      // The side of the step, running back to the ledge before it.
      if (i > 0) steps.push(slopes(grown(s, step * i), z, z + deep));
    }
    const sides = mergeGeometries(steps);
    if (sides) add(sides, dark(0x3a1c0c), 'steps', to);
    for (const geo of steps) geo.dispose();
    return to;
  };
  g.add(mouth());

  let core: THREE.Mesh | null = null;
  const edge = { uEdge: { value: LEDGES * step } };
  if (o.inside) {
    const lip = lipOf(s);
    const wide = new THREE.PlaneGeometry(o.inside.floor * 2, s.height * 1.42);
    wide.translate(0, s.height * 0.71, lip - 0.02);
    add(wide, paint(HALO_F, glow, edge), 'halo');
    const shine = new THREE.PlaneGeometry(o.inside.floor * 2, s.half * 9);
    shine.rotateX(-Math.PI / 2);
    shine.translate(0, 0.05, -s.half * 4.5);
    const mesh = add(shine, paint(SHINE_F, glow, edge), 'shine');
    mesh.userData.floorShine = true;
    const span = s.long * 1.5;
    const sky = new THREE.PlaneGeometry(span * 2, span * 1.2);
    sky.translate(0, s.height * 0.5, s.long * 1.9);
    add(sky, paint(SKY_F, {}, { uSpan: { value: span * 0.5 } }), 'sky');
  }
  if (o.shell) {
    const out = grown(s, step * LEDGES);
    const hull = slopes(out, s.long - o.shell, s.long + deep * (LEDGES - 1));
    const base = new THREE.PlaneGeometry(out.half * 2, o.shell);
    base.rotateX(Math.PI / 2);
    base.translate(0, -0.04 * s.half, s.long - o.shell / 2);
    add(hull, dark(0x4a2c1a), 'shell');
    add(base, dark(0x2a1a10), 'shell');
    // Ribs round the hull, and the same mouth facing out into space.
    const ribs = Math.max(2, Math.round(o.shell / s.half));
    const rib = ring(s, step * LEDGES, step * (LEDGES + 0.7), 0.12 * s.half);
    const round = new THREE.InstancedMesh(rib, dark(0x6a3f22), ribs);
    for (let i = 0; i < ribs; i++)
      round.setMatrixAt(
        i,
        m4.makeTranslation(0, 0, s.long - (o.shell * (i + 0.5)) / ribs - 0.06 * s.half),
      );
    round.userData.gatePart = 'ribs';
    g.add(round);
    const face = mouth();
    face.rotation.y = Math.PI;
    face.position.z = s.long;
    g.add(face);
    const sheet = new THREE.ShapeGeometry(
      new THREE.Shape([
        new THREE.Vector2(-s.half, 0),
        new THREE.Vector2(s.half, 0),
        new THREE.Vector2(0, s.height),
      ]),
    );
    sheet.translate(0, 0, s.long - 0.5 * s.half);
    core = add(sheet, paint(CORE_F), 'core');
  }
  return {
    group: g,
    open(on) {
      if (core) core.visible = !on;
    },
    update(t, rush = 0) {
      u.uT.value = t;
      u.uRush.value = rush;
    },
  };
}
