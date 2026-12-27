/**
 * What every robot head part is made of (docs/specs/drive-robot-heads.md): worn paint and metal, turned
 * and cut pieces, and ways to find where the skin of a skull is, so any part sits on any skull.
 *
 * A head stands round 0, 0, 0 and looks along +z: about 0.09 m to each side, crown near 0.13, chin
 * near -0.12, for a body of 1.8 m. Turned pieces have their axis along +z.
 */

import * as THREE from 'three';
import { type Solid, sheet, V } from '@/components/dali/solids';
import { mesh, type Paint, paints } from '@/components/pirates/paint';

/** The colours of one robot. `light` null leaves every lamp dark. */
export interface Tone {
  plate: string;
  /** The back of the head, and the bigger pieces on it. */
  second: string;
  dark: string;
  /** Rings, bolts, rods. */
  trim: string;
  /** Leather and rubber. */
  pad: string;
  light: string | null;
  /** Painted, with the metal showing where it is chipped, or bare metal. */
  painted: boolean;
  /** Bare metal that is polished: chrome. */
  chrome?: boolean;
  /** A band over the middle of the crown. */
  stripe?: string;
}

export interface Shop extends Paint {
  /** Metal or paint with uneven wear in it; `painted` chips down to dark metal. */
  worn(color: string, painted?: boolean, rough?: number): THREE.MeshStandardMaterial;
  /** The same, its colour in the skin itself. */
  skin(painted: boolean): THREE.MeshStandardMaterial;
  black(): THREE.MeshPhysicalMaterial;
  clear(): THREE.MeshPhysicalMaterial;
  pad(color: string): THREE.MeshStandardMaterial;
  /** Only what a sheet of glass throws back; goes over `clear`. */
  shine(): THREE.MeshPhysicalMaterial;
  /** A ball of light in the air, brightest in its middle. */
  aura(color: string, k: number): THREE.ShaderMaterial;
  /** Wet, living skin in its own colours. */
  flesh(): THREE.MeshPhysicalMaterial;
  /** Light in the air: only adds, in the colours of the skin itself. */
  haze(): THREE.MeshBasicMaterial;
  /** Segments round something: fewer on a phone. */
  n(fine: number): number;
}

const NOISE = `
varying vec3 vAt;
float wH(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float wN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(wH(i), wH(i + vec3(1,0,0)), f.x), mix(wH(i + vec3(0,1,0)), wH(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(wH(i + vec3(0,0,1)), wH(i + vec3(1,0,1)), f.x), mix(wH(i + vec3(0,1,1)), wH(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;

/** Wear drawn by the shader, in metres, so it stays sharp on a skin of few triangles. */
function wear(m: THREE.MeshStandardMaterial, painted: boolean, polished = false) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = `varying vec3 vAt;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvAt = position;',
    );
    s.fragmentShader = `${NOISE}${s.fragmentShader}`
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float wA = wN(vAt * 42.) * .62 + wN(vAt * 96.) * .38;
        float wB = wN(vAt * vec3(380., 260., 380.));
        float chip = ${painted ? 'smoothstep(.725, .74, wA * .84 + wB * .2)' : '0.'};
        diffuseColor.rgb *= mix(${polished ? '.93, 1.04' : '.76, 1.1'}, wA) * mix(.97, 1.03, wB);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .05, .036), chip);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + ((.5 - wA) * .34 + (wB - .5) * .1) * ${polished ? '.3' : '1.'}, .08, 1.);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, .85, chip);`,
      );
  };
  m.customProgramCacheKey = () => `robot-wear-${painted}-${polished}`;
  return m;
}

/** `chrome`: its bare metal is polished. */
export function shop(env: THREE.Texture | null, fine: boolean, chrome = false): Shop {
  const kept = new Map<string, THREE.Material>();
  const once = <T extends THREE.Material>(key: string, make: () => T): T => {
    const m = (kept.get(key) as T | undefined) ?? make();
    kept.set(key, m);
    return m;
  };
  const look = (painted: boolean, rough?: number) => ({
    metalness: painted ? 0.25 : 0.95,
    roughness: rough ?? (painted ? 0.5 : chrome ? 0.16 : 0.34),
    envMap: env,
  });
  return {
    ...paints(env, fine),
    n: (k) => (fine ? k : Math.max(5, Math.round(k * 0.5))),
    worn: (color, painted = false, rough) =>
      once(`worn ${color} ${painted} ${rough}`, () =>
        wear(
          new THREE.MeshStandardMaterial({
            color,
            ...look(painted, rough),
            side: THREE.DoubleSide,
          }),
          painted,
          chrome && !painted,
        ),
      ),
    skin: (painted) =>
      once(`skin ${painted}`, () =>
        wear(
          new THREE.MeshStandardMaterial({ vertexColors: true, ...look(painted) }),
          painted,
          chrome && !painted,
        ),
      ),
    black: () =>
      once(
        'black',
        () =>
          new THREE.MeshPhysicalMaterial({
            color: '#0b0706',
            metalness: 0.2,
            roughness: 0.05,
            clearcoat: 1,
            clearcoatRoughness: 0.03,
            envMap: env,
            envMapIntensity: 1.5,
            side: THREE.DoubleSide,
          }),
      ),
    clear: () =>
      once(
        'clear',
        () =>
          new THREE.MeshPhysicalMaterial({
            color: '#e8c9a0',
            metalness: 0,
            roughness: 0.04,
            transparent: true,
            opacity: 0.16,
            clearcoat: 1,
            envMap: env,
            envMapIntensity: 2.2,
            depthWrite: false,
          }),
      ),
    shine: () =>
      once(
        'shine',
        () =>
          new THREE.MeshPhysicalMaterial({
            color: '#000000',
            metalness: 0,
            roughness: 0.06,
            clearcoat: 0.5,
            clearcoatRoughness: 0.04,
            envMap: env,
            envMapIntensity: 0.8,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
      ),
    aura: (color, k) =>
      once(
        `aura ${color} ${k}`,
        () =>
          new THREE.ShaderMaterial({
            uniforms: { tint: { value: new THREE.Color(color).multiplyScalar(k) } },
            vertexShader: `varying vec3 vN; varying vec3 vP;
              void main() {
                vec4 q = modelViewMatrix * vec4(position, 1.);
                vN = normalMatrix * normal; vP = q.xyz;
                gl_Position = projectionMatrix * q;
              }`,
            fragmentShader: `uniform vec3 tint; varying vec3 vN; varying vec3 vP;
              void main() {
                float d = max(0., dot(normalize(vN), normalize(-vP)));
                gl_FragColor = vec4(tint * pow(d, 3.), 1.);
                #include <colorspace_fragment>
              }`,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
      ),
    flesh: () =>
      once(
        'flesh',
        () =>
          new THREE.MeshPhysicalMaterial({
            vertexColors: true,
            metalness: 0,
            roughness: 0.42,
            clearcoat: 0.7,
            clearcoatRoughness: 0.25,
            envMap: env,
            envMapIntensity: 0.8,
          }),
      ),
    haze: () =>
      once(
        'haze',
        () =>
          new THREE.MeshBasicMaterial({
            vertexColors: true,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
          }),
      ),
    pad: (color) =>
      once(`pad ${color}`, () =>
        wear(
          new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: 0.72, envMap: env }),
          false,
        ),
      ),
  };
}

/** Everything a part is given: the paints, what to hang itself on, the colours. */
export interface Site {
  p: Shop;
  g: THREE.Group;
  t: Tone;
  /** Something is worn over the head, so no aerial stands on it. */
  covered?: boolean;
}

/* ── Where the skin of a skull is ─────────────────────────── */

/** The first point of a solid's skin on the way from `from` along `way` (null: it misses). */
export function meet(f: Solid, from: THREE.Vector3, way: THREE.Vector3, far = 0.4) {
  const d = way.clone().normalize();
  const at = (s: number) => f(from.x + d.x * s, from.y + d.y * s, from.z + d.z * s);
  let s = 0;
  while (at(s) > 0) {
    s += 0.002;
    if (s > far) return null;
  }
  let [a, b] = [Math.max(0, s - 0.002), s];
  for (let i = 0; i < 9; i++) {
    const m = (a + b) / 2;
    if (at(m) > 0) a = m;
    else b = m;
  }
  return from.clone().addScaledVector(d, b);
}
export const ahead = (f: Solid, x: number, y: number) =>
  meet(f, V(x, y, 0.22), V(0, 0, -1), 0.24)?.z ?? 0;
export const above = (f: Solid, x: number, z: number) =>
  meet(f, V(x, 0.26, z), V(0, -1, 0), 0.26)?.y ?? 0;
export const beside = (f: Solid, s: number, y: number, z: number) =>
  Math.abs(meet(f, V(s * 0.22, y, z), V(-s, 0, 0), 0.22)?.x ?? 0.03);

/* ── Pieces ───────────────────────────────────────────────── */

/** A group at a place, turned so its +z looks along `way`. */
export function hang(g: THREE.Object3D, at: THREE.Vector3, way?: THREE.Vector3): THREE.Group {
  const o = new THREE.Group();
  o.position.copy(at);
  if (way) o.quaternion.setFromUnitVectors(V(0, 0, 1), way.clone().normalize());
  g.add(o);
  return o;
}

/** Turned on a lathe: [radius, how far along +z]. Corners stay sharp. */
export function turned(
  { p }: Pick<Site, 'p'>,
  g: THREE.Object3D,
  line: [number, number][],
  m: THREE.Material,
  round = 48,
) {
  const pts: THREE.Vector2[] = [];
  line.forEach(([r, z], i) => {
    const v = new THREE.Vector2(r, z);
    pts.push(v);
    const [a, b] = [line[i - 1], line[i + 1]];
    if (!a || !b) return;
    const turn = Math.abs(Math.atan2(z - a[1], r - a[0]) - Math.atan2(b[1] - z, b[0] - r));
    // The same point twice gives each side of a corner its own light.
    if (Math.min(turn, Math.PI * 2 - turn) > 0.5) pts.push(v.clone());
  });
  // Drawn from the back to the front, the way a lathe's outside faces.
  const geo = new THREE.LatheGeometry(pts, p.n(round));
  geo.rotateX(Math.PI / 2);
  return mesh(geo, m, g);
}

/** A round bar from z0 to z1 with a small bevel at both ends. */
export function bar(
  s: Pick<Site, 'p'>,
  g: THREE.Object3D,
  r: number,
  z0: number,
  z1: number,
  m: THREE.Material,
  round = 32,
) {
  const b = Math.min(r * 0.16, (z1 - z0) * 0.25, 0.003);
  const line: [number, number][] = [
    [0, z0],
    [r - b, z0],
    [r, z0 + b],
    [r, z1 - b],
    [r - b, z1],
    [0, z1],
  ];
  return turned(s, g, line, m, round);
}

export function ring(
  { p }: Pick<Site, 'p'>,
  g: THREE.Object3D,
  r: number,
  thick: number,
  z: number,
  m: THREE.Material,
  arc = Math.PI * 2,
) {
  const o = mesh(new THREE.TorusGeometry(r, thick, p.n(10), p.n(56), arc), m, g);
  o.position.z = z;
  return o;
}

export function pipe(
  { p }: Pick<Site, 'p'>,
  g: THREE.Object3D,
  line: THREE.Vector3[],
  r: number,
  m: THREE.Material,
  closed = false,
) {
  const turns = line.length < 3 ? 1 : line.length * (p.fine ? 5 : 2);
  return mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, closed), turns, r, p.n(14), closed),
    m,
    g,
  );
}

export function bead(
  s: Pick<Site, 'p'>,
  g: THREE.Object3D,
  r: number,
  at: THREE.Vector3,
  m: THREE.Material,
) {
  const o = mesh(new THREE.SphereGeometry(r, s.p.n(18), s.p.n(12)), m, g);
  o.position.copy(at);
  return o;
}

/** Bolts in a circle. */
export function bolts(
  s: Pick<Site, 'p'>,
  g: THREE.Object3D,
  n: number,
  circle: number,
  z: number,
  r: number,
  m: THREE.Material,
) {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const b = mesh(new THREE.CylinderGeometry(r * 0.88, r, r * 1.1, 6), m, g);
    b.rotation.x = Math.PI / 2;
    b.position.set(Math.sin(a) * circle, Math.cos(a) * circle, z);
  }
}

/** A flat shape made `deep` along +z, its edges broken. */
export function slab(
  { p }: Pick<Site, 'p'>,
  g: THREE.Object3D,
  shape: THREE.Shape,
  deep: number,
  m: THREE.Material,
  bevel = 0.0012,
) {
  return mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: deep,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: p.fine ? 2 : 1,
      curveSegments: p.fine ? 20 : 8,
    }),
    m,
    g,
  );
}

const circle = (r: number, x = 0, y = 0) => new THREE.Path().absarc(x, y, r, 0, Math.PI * 2, true);

/** A gear wheel: `r` to the middle of its teeth, windows between its spokes. */
export function cog(
  s: Pick<Site, 'p'>,
  g: THREE.Object3D,
  r: number,
  teeth: number,
  deep: number,
  m: THREE.Material,
  spokes = 5,
) {
  const shape = new THREE.Shape();
  const h = (Math.PI * r) / teeth;
  for (let i = 0; i < teeth; i++)
    [
      [-0.32, -0.5],
      [-0.17, 0.55],
      [0.17, 0.55],
      [0.32, -0.5],
    ].forEach(([a, b], k) => {
      const w = ((i + a) / teeth) * Math.PI * 2;
      const q = r + b * h * 1.25;
      if (i + k === 0) shape.moveTo(Math.cos(w) * q, Math.sin(w) * q);
      else shape.lineTo(Math.cos(w) * q, Math.sin(w) * q);
    });
  shape.closePath();
  shape.holes.push(circle(r * 0.13));
  const [a, b] = [r * 0.32, r * 0.74];
  for (let i = 0; i < spokes; i++) {
    const [w0, w1] = [(i / spokes) * Math.PI * 2, ((i + 1) / spokes) * Math.PI * 2];
    const hole = new THREE.Path();
    hole.absarc(0, 0, b, w0 + 0.16, w1 - 0.16, false);
    hole.absarc(0, 0, a, w1 - 0.3, w0 + 0.3, true);
    hole.closePath();
    shape.holes.push(hole);
  }
  return slab(s, g, shape, deep, m, Math.min(0.0012, deep * 0.2));
}

/** A round plate with round holes in it. */
export function pierced(
  s: Pick<Site, 'p'>,
  g: THREE.Object3D,
  r: number,
  holes: [number, number, number][],
  deep: number,
  m: THREE.Material,
) {
  const shape = new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2, false) as THREE.Shape;
  for (const [x, y, q] of holes) shape.holes.push(circle(q, x, y));
  return slab(s, g, shape, deep, m);
}

/** A skin through rings of points, open at both ends. */
export const loft = (rings: THREE.Vector3[][], m: THREE.Material, g: THREE.Object3D) =>
  mesh(sheet(rings), m, g);

/** Marks a piece that turns round its own +z, `speed` radians a second. */
export function turning<T extends THREE.Object3D>(o: T, speed: number): T {
  o.userData.moving = true;
  o.userData.spin = speed;
  return o;
}

/** The robot's own light, or dark glass when it has none. */
export const lamp = ({ p, t }: Site, k = 2.2): THREE.Material =>
  t.light ? p.glow(t.light, k) : p.metal('#1a120d', 0.4, 0.3);

/** Blown glass, turned on a lathe, drawn after what is in it. */
export function blown(s: Pick<Site, 'p'>, g: THREE.Object3D, line: [number, number][]) {
  turned(s, g, line, s.p.clear(), 56).renderOrder = 2;
  turned(s, g, line, s.p.shine(), 56).renderOrder = 3;
}

/** A straight aerial: a foot with a coil, a thin rod, a bead on top. None under a hat or in a bubble. */
export function aerial(
  s: Site,
  g: THREE.Object3D,
  from: THREE.Vector3,
  to: THREE.Vector3,
  k = 1,
  lit = false,
) {
  if (s.covered) return;
  const { p, t } = s;
  const way = to.clone().sub(from);
  const L = way.length();
  const o = hang(g, from, way);
  const [trim, dark] = [p.worn(t.trim), p.worn(t.dark)];
  turned(
    s,
    o,
    [
      [0.0105 * k, -0.008],
      [0.0105 * k, 0.012],
      [0.007 * k, 0.018],
      [0.0045 * k, 0.02],
    ],
    dark,
    20,
  );
  for (let i = 0; i < 5; i++) ring(s, o, 0.0056 * k, 0.0014 * k, 0.024 + i * 0.0046, trim);
  turned(
    s,
    o,
    [
      [0.0032 * k, 0.015],
      [0.0024 * k, L * 0.55],
      [0.0014 * k, L * 0.55],
      [0.0011 * k, L],
    ],
    trim,
    12,
  );
  bead(s, o, 0.0044 * k, V(0, 0, L), lit ? lamp(s, 2.4) : trim);
}

/** A round lens in a deep ring, looking along +z, its glass near z 0. */
export function lens(
  s: Site,
  g: THREE.Object3D,
  at: THREE.Vector3,
  r: number,
  lit = false,
  long = 0.9,
) {
  const { p, t } = s;
  const o = hang(g, at);
  turned(
    s,
    o,
    (
      [
        [1.4, -long],
        [1.4, 0.1],
        [1.3, 0.34],
        [1.12, 0.38],
        [1.0, 0.2],
        [1.0, -0.2],
      ] as const
    ).map(([a, b]) => [a * r, b * r]),
    p.worn(t.dark),
  );
  ring(s, o, r * 1.25, r * 0.055, r * 0.36, p.worn(t.trim));
  const glass = mesh(
    new THREE.SphereGeometry(r * 1.25, p.n(36), p.n(16), 0, Math.PI * 2, 0, 0.93),
    p.black(),
    o,
  );
  glass.rotation.x = Math.PI / 2;
  glass.position.z = -r * 0.95;
  if (lit && t.light) {
    ring(s, o, r * 0.55, r * 0.05, Math.sqrt(1.25 ** 2 - 0.55 ** 2) * r - r * 0.94, lamp(s, 1.7));
    bead(s, o, r * 0.13, V(0, 0, r * 0.3), lamp(s, 2.6));
  }
  return o;
}
