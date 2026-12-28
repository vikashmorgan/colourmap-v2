/**
 * The space seahorse (docs/specs/drive-free-roam.md): worn copper rings like the lizard's, amber
 * glass fins that wave, and star dust behind it. Metres; +z is forward, and y 0 is the rider's feet.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { DARK, forge, horn, lathe, loft, moved, type Piece, RIM } from './forge';
import { lizardSkin } from './skin';

type P = [number, number, number];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const glow = (c: string, k: number) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
const tube = (pts: P[], r: number, closed = false, seg = 60) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      pts.map((p) => v(...p)),
      closed,
      'catmullrom',
      0.5,
    ),
    seg,
    r,
    10,
    closed,
  );

/**
 * A round cord through `n` points that is written again in place as it moves. A new tube each frame
 * would cost more than everything else on the seahorse.
 */
function cord(n: number, radius: (k: number) => number, closed = false) {
  const ROUND = 10,
    W = ROUND + 1,
    geo = new THREE.BufferGeometry(),
    pos = new THREE.BufferAttribute(new Float32Array(n * W * 3), 3),
    nor = new THREE.BufferAttribute(new Float32Array(n * W * 3), 3),
    ix: number[] = [];
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < ROUND; j++) {
      const k = i * W + j;
      ix.push(k, k + 1, k + W, k + 1, k + W + 1, k + W);
    }
  geo.setAttribute('position', pos).setAttribute('normal', nor).setIndex(ix);
  const T = v(0, 0, 0),
    A = v(0, 0, 0),
    B = v(0, 0, 0),
    N = v(0, 0, 0);
  /** A closed cord ends on the point it starts from. */
  const draw = (pts: THREE.Vector3[]) => {
    A.set(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const before = i ? i - 1 : closed ? n - 2 : 0,
        after = i < n - 1 ? i + 1 : closed ? 1 : i;
      T.subVectors(pts[after], pts[before]).normalize();
      if (!i) A.set(T.y, T.z, T.x);
      // The way across is carried along from the last point, so that the cord never twists.
      A.addScaledVector(T, -A.dot(T)).normalize();
      B.crossVectors(T, A);
      const r = radius(i / (n - 1));
      for (let j = 0; j <= ROUND; j++) {
        const a = (j / ROUND) * Math.PI * 2;
        N.copy(A).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
        nor.setXYZ(i * W + j, N.x, N.y, N.z);
        N.multiplyScalar(r).add(pts[i]);
        pos.setXYZ(i * W + j, N.x, N.y, N.z);
      }
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
  };
  return { geo, draw };
}

const PALE = '#dcb488',
  COPPER = '#b5673a',
  DEEP = '#7c3f22';
/** The spine: y, z and how thick it is, head to tail tip. */
const SPINE: [number, number, number][] = [
  [2.72, 1.4, 0.27],
  [2.3, 1.08, 0.3],
  [1.75, 0.96, 0.37],
  [1.1, 0.9, 0.48],
  [0.45, 0.66, 0.6],
  [-0.2, 0.25, 0.62],
  [-0.85, -0.2, 0.53],
  [-1.5, -0.5, 0.41],
  [-2.15, -0.58, 0.31],
  [-2.75, -0.35, 0.24],
  [-3.2, 0.12, 0.19],
  [-3.3, 0.7, 0.15],
  [-3, 1.15, 0.12],
  [-2.5, 1.15, 0.092],
  [-2.25, 0.8, 0.072],
  [-2.4, 0.47, 0.055],
  [-2.66, 0.5, 0.04],
  [-2.7, 0.7, 0.028],
];
const RINGS = 44;
/** How many points a fin's rib, a strap and a rein are drawn through. */
const BONE = 15,
  STRAP = 49,
  REINS = 33;

/** Its place, frame and thickness at u along the spine, swaying with time. */
function spine(t: number, sway: number) {
  const pts = SPINE.map(([y, z], i) => {
    const k = Math.max(0, i - 6) / 11,
      n = Math.max(0, 3 - i) / 3;
    return v(
      Math.sin(t * 1.6 - i * 0.42) * (0.03 + 0.34 * k) * sway,
      y + Math.sin(t * 1.6 - i * 0.5) * 0.09 * k,
      z + Math.cos(t * 1.6 - i * 0.4) * (0.13 * k + 0.02 * n),
    );
  });
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const r = (u: number) => {
    const f = u * (SPINE.length - 1),
      i = Math.min(SPINE.length - 2, Math.floor(f)),
      w = f - i;
    const g = (j: number) => SPINE[Math.max(0, Math.min(SPINE.length - 1, j))][2];
    const [a, b, d, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    return (
      0.5 *
      (2 * b +
        (d - a) * w +
        (2 * a - 5 * b + 4 * d - e) * w * w +
        (3 * b - a - 3 * d + e) * w * w * w)
    );
  };
  const at = (u: number) => {
    const p = c.getPoint(u),
      T = c.getTangent(u);
    // out: away from the back, in the body's own upright plane.
    const side = v(1, 0, 0).addScaledVector(T, -T.x).normalize();
    const back = new THREE.Vector3().crossVectors(side, T).normalize();
    return { p, T, side, back, r: r(u) };
  };
  return at;
}
type At = ReturnType<typeof spine>;

const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);

/** Where its rider sits, and what the left hand holds. */
export const SEAT = v(0, 0.95, -0.3);
export const REIN = v(0.17, 1.7, 0.42);

export interface SeahorseView {
  group: THREE.Group;
  /** `sway`: how much its body and tail swing. */
  update(t: number, sway?: number): void;
  dispose(): void;
}

export function buildSeahorse(env: THREE.Texture | null, fine = true): SeahorseView {
  const [LEN, ROUND] = fine ? [340, 56] : [170, 32];
  const g = new THREE.Group();
  const skin = lizardSkin(env);
  skin.side = THREE.DoubleSide;
  skin.envMapIntensity = 1.35;
  const gold = new THREE.MeshStandardMaterial({
    color: 0xe0a95c,
    metalness: 0.95,
    roughness: 0.2,
    envMap: env,
    envMapIntensity: 1.4,
  });
  const leather = new THREE.MeshPhysicalMaterial({
    color: 0x4a2716,
    roughness: 0.5,
    clearcoat: 0.4,
    clearcoatRoughness: 0.4,
    envMap: env,
  });
  const amber = glow('#ffa050', 1.05);
  // ── The body: bony rings, eight ridges, a pale belly.
  const body = new THREE.BufferGeometry();
  {
    const N = (LEN + 1) * (ROUND + 1),
      pl: number[] = [],
      col: number[] = [],
      ix: number[] = [];
    const [pale, cop, deep] = [PALE, COPPER, DEEP].map((c) => new THREE.Color(c));
    const c = new THREE.Color();
    for (let i = 0; i <= LEN; i++)
      for (let j = 0; j <= ROUND; j++) {
        const a = (j / ROUND) * Math.PI * 2,
          belly = smooth(0.35, 0.75, -Math.cos(a)),
          u = i / LEN;
        pl.push((j / ROUND) * 8 + 0.5, ringOf(u));
        c.copy(cop)
          .lerp(deep, 0.55 * smooth(0.5, 1, Math.cos(a)))
          .lerp(pale, belly * 0.9);
        col.push(c.r, c.g, c.b);
        if (i < LEN && j < ROUND) {
          const k = i * (ROUND + 1) + j;
          ix.push(k, k + 1, k + ROUND + 1, k + 1, k + ROUND + 2, k + ROUND + 1);
        }
      }
    body.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    body.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    body.setAttribute('aPlate', new THREE.Float32BufferAttribute(pl, 2));
    body.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(N).fill(1.3), 1));
    body.setIndex(ix);
  }
  const bodyMesh = new THREE.Mesh(body, skin);
  bodyMesh.frustumCulled = false;
  g.add(bodyMesh);
  // Rings get closer together toward the tail tip.
  function ringOf(u: number) {
    return RINGS * (0.72 * u + 0.28 * u * u);
  }
  const drawBody = (at: At) => {
    const p = body.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= LEN; i++) {
      const u = i / LEN,
        f = at(u),
        q = ringOf(u) % 1;
      const band = 1 + 0.085 * smooth(0, 0.16, q) * (1 - smooth(0.62, 1, q)) - 0.02;
      for (let j = 0; j <= ROUND; j++) {
        const a = (j / ROUND) * Math.PI * 2,
          ca = Math.cos(a),
          sa = Math.sin(a);
        const ridge = Math.abs(Math.cos(4 * a)) ** 8 * smooth(0.02, 0.1, u);
        const rr = f.r * (band + 0.075 * ridge * smooth(0.05, 0.3, q) * (1 - smooth(0.6, 0.95, q)));
        // The belly rounds forward; the body is a little narrower than deep.
        const deep = ca < 0 ? 1 + 0.16 * smooth(0.14, 0.27, u) * (1 - smooth(0.4, 0.55, u)) : 1;
        const x = f.p.x + f.side.x * sa * rr * 0.86 + f.back.x * ca * rr * deep,
          y = f.p.y + f.side.y * sa * rr * 0.86 + f.back.y * ca * rr * deep,
          z = f.p.z + f.side.z * sa * rr * 0.86 + f.back.z * ca * rr * deep;
        p.setXYZ(i * (ROUND + 1) + j, x, y, z);
      }
    }
    p.needsUpdate = true;
    body.computeVertexNormals();
    const n = body.attributes.normal;
    for (let i = 0; i <= LEN; i++) {
      const a = i * (ROUND + 1),
        b = a + ROUND;
      const w = v(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, w.x, w.y, w.z);
      n.setXYZ(b, w.x, w.y, w.z);
    }
  };
  // ── Small horns along the back's ridges, and lanterns down each flank.
  const spikes: { m: THREE.Mesh; u: number; a: number }[] = [];
  const hornGeo = forge(
    [
      {
        geo: horn(
          [
            [0, -0.05, 0],
            [0, 0.1, 0.0],
            [0, 0.22, -0.05],
          ],
          0.05,
          0.004,
        ),
        colour: PALE,
      },
    ],
    2,
  );
  for (let r = 3; r < RINGS - 9; r += 2) {
    const u = inv(r + 0.35);
    for (const a of [Math.PI / 4, -Math.PI / 4]) {
      if (u > 0.13 && u < 0.34) continue;
      const m = new THREE.Mesh(hornGeo, skin);
      spikes.push({ m, u, a });
      g.add(m);
    }
  }
  function inv(r: number) {
    let [a, b] = [0, 1];
    for (let i = 0; i < 30; i++) {
      const m = (a + b) / 2;
      if (ringOf(m) < r) a = m;
      else b = m;
    }
    return a;
  }
  const lamps: { m: THREE.Object3D; u: number; s: number }[] = [];
  for (let r = 5; r < RINGS - 8; r += 2)
    for (const s of [-1, 1]) {
      const u = inv(r + 0.4);
      const o = new THREE.Group();
      const k = 0.35 + 0.65 * (1 - u);
      const cup = new THREE.Mesh(new THREE.TorusGeometry(0.05 * k, 0.013 * k, 10, 28), gold),
        bulb = new THREE.Mesh(new THREE.SphereGeometry(0.043 * k, 18, 12), amber);
      bulb.scale.z = 0.5;
      const gl = glowSprite('#ff8a3a', 0.34 * k, 0.5);
      gl.position.z = 0.06;
      o.add(cup, bulb, gl);
      lamps.push({ m: o, u, s });
      g.add(o);
    }
  // ── The head.
  const head = new THREE.Group();
  g.add(head);
  const pieces: Piece[] = [];
  const add = (geo: THREE.BufferGeometry, colour: string, plates = false) =>
    pieces.push({ geo, colour, plates });
  add(
    loft(
      [
        [-0.5, 0.05, 0.05, -0.12],
        [-0.42, 0.22, 0.24, -0.3],
        [-0.2, 0.33, 0.37, -0.42],
        [0.08, 0.35, 0.4, -0.4],
        [0.34, 0.27, 0.3, -0.31],
        [0.56, 0.16, 0.14, -0.21],
        [0.8, 0.115, 0.075, -0.155],
        [1.1, 0.108, 0.06, -0.15],
        [1.36, 0.125, 0.075, -0.165],
        [1.5, 0.175, 0.12, -0.215],
        [1.56, 0.17, 0.115, -0.21],
        [1.57, 0.13, 0.075, -0.17],
        [1.5, 0.1, 0.05, -0.14],
      ],
      2.2,
    ),
    COPPER,
    true,
  );
  add(moved(new THREE.CircleGeometry(0.12, 28), [0, -0.045, 1.5]), DARK);
  for (const [z, r, y] of [
    [0.68, 0.142, -0.05],
    [0.93, 0.122, -0.045],
    [1.17, 0.12, -0.047],
  ])
    add(moved(new THREE.TorusGeometry(r, 0.018, 10, 40), [0, y, z]), RIM);
  add(moved(new THREE.TorusGeometry(0.17, 0.022, 12, 44), [0, -0.047, 1.555]), RIM);
  for (const s of [-1, 1]) {
    // Eyes: a ring in a ring, black glass, an amber iris.
    add(
      moved(
        lathe(
          [
            [0.1, 0],
            [0.19, 0],
            [0.2, 0.05],
            [0.165, 0.1],
            [0.13, 0.105],
            [0.12, 0.07],
          ],
          40,
        ),
        [s * 0.27, 0.08, 0.2],
        [Math.PI / 2, 0, (-s * Math.PI) / 2],
      ),
      RIM,
    );
    // Cheek: gill cover, a spiral line, a horn over the eye and one under the jaw.
    add(
      moved(
        new THREE.SphereGeometry(1, 32, 22),
        [s * 0.23, -0.12, -0.14],
        [0, 0, 0],
        [0.13, 0.24, 0.25],
      ),
      PALE,
    );
    const spi = Array.from({ length: 26 }, (_, i): P => {
      const a = i * 0.33,
        r = 0.03 + i * 0.0062;
      return [s * (0.362 - r * r * 1.9), -0.12 + Math.cos(a) * r, -0.14 + Math.sin(a) * r];
    });
    add(horn(spi, 0.015, 0.008), RIM);
    add(
      horn(
        [
          [s * 0.17, 0.3, 0.2],
          [s * 0.24, 0.46, 0.18],
          [s * 0.27, 0.62, 0.08],
        ],
        0.06,
        0.006,
      ),
      PALE,
    );
    add(
      horn(
        [
          [s * 0.16, -0.3, 0.12],
          [s * 0.2, -0.44, 0.1],
          [s * 0.21, -0.54, 0.02],
        ],
        0.05,
        0.006,
      ),
      PALE,
    );
    // Nostrils.
    add(
      moved(
        new THREE.TorusGeometry(0.028, 0.012, 8, 20),
        [s * 0.085, 0.045, 1.3],
        [-0.9, s * 0.5, 0],
      ),
      RIM,
    );
  }
  // The crown.
  add(
    moved(
      lathe(
        [
          [0.19, 0],
          [0.2, 0.05],
          [0.15, 0.1],
          [0.14, 0.2],
          [0.17, 0.24],
          [0.13, 0.25],
          [0, 0.22],
        ],
        36,
      ),
      [0, 0.32, -0.12],
      [-0.22, 0, 0],
    ),
    COPPER,
  );
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2,
      [S, C] = [Math.sin(a), Math.cos(a)];
    const h = 0.3 + (0.14 * (1 - C)) / 2;
    add(
      horn(
        [
          [S * 0.13, 0.54, -0.17 + C * 0.13],
          [S * 0.2, 0.54 + h * 0.55, -0.2 + C * 0.2],
          [S * 0.27, 0.54 + h, -0.27 + C * 0.26],
        ],
        0.048,
        0.006,
      ),
      i % 2 ? PALE : RIM,
    );
  }
  // A line of plates down the nose.
  for (let i = 0; i < 4; i++)
    add(
      horn(
        [
          [0, 0.36 - i * 0.075, 0.2 + i * 0.13],
          [0, 0.5 - i * 0.1, 0.16 + i * 0.13],
          [0, 0.56 - i * 0.11, 0.08 + i * 0.13],
        ],
        0.045 - i * 0.006,
        0.005,
      ),
      PALE,
    );
  head.add(new THREE.Mesh(forge(pieces, 4), skin));
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0e0a08,
    roughness: 0.06,
    metalness: 0.2,
    clearcoat: 1,
    envMap: env,
    envMapIntensity: 1.8,
  });
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 22), glass);
    b.position.set(s * 0.335, 0.08, 0.2);
    b.scale.x = 0.62;
    head.add(b);
    const iris = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.011, 10, 40), glow('#ff9a45', 1));
    iris.rotation.y = Math.PI / 2;
    iris.position.set(s * 0.406, 0.08, 0.2);
    head.add(iris);
    const gl = glowSprite('#ff8a3a', 0.42, 0.35);
    gl.position.set(s * 0.45, 0.08, 0.2);
    head.add(gl);
  }
  // ── The fins: amber glass between copper ribs, waving.
  const finMat = new THREE.ShaderMaterial({
    uniforms: { sun: { value: v(-0.7, 0.25, 0.45).normalize() } },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader:
      'varying vec2 u; varying vec3 n; varying vec3 e; varying vec3 w; void main(){u=uv; n=normalize(mat3(modelMatrix)*normal); vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; e=normalize(cameraPosition-q.xyz); gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec2 u; varying vec3 n; varying vec3 e; uniform vec3 sun;
      void main(){ vec3 N=normalize(n); float f=1.-abs(dot(N,normalize(e))); float lit=abs(dot(N,sun));
        float web=pow(abs(sin(u.x*3.14159)),.6); float out1=u.y;
        vec3 c=mix(vec3(.42,.13,.04),vec3(1.,.52,.17),smoothstep(0.,1.,out1)); c=mix(c,vec3(1.,.8,.5),smoothstep(.93,1.,out1)*.9);
        c*=.4+.75*lit+.5*f; float vein=smoothstep(.92,1.,sin(u.y*34.+sin(u.x*6.28)*.8))*.18; c+=vein*vec3(1.,.6,.25);
        float edge=smoothstep(.94,.99,out1); gl_FragColor=vec4(min(c,vec3(1.,.72,.4)), mix(.62,.4,web)+.3*f+edge*.45); }`,
  });
  type FinAt = (k: number) => {
    base: THREE.Vector3;
    out: THREE.Vector3;
    side: THREE.Vector3;
    len: number;
  };
  const fin = (ribs: number, amp: number, speed: number, waves: number, ribR: number) => {
    const across = ribs * 8,
      up = 18,
      geo = new THREE.BufferGeometry(),
      uv: number[] = [],
      ix: number[] = [];
    for (let i = 0; i <= across; i++)
      for (let j = 0; j <= up; j++) {
        uv.push((i / across) * ribs, j / up);
        if (i < across && j < up) {
          const k = i * (up + 1) + j;
          ix.push(k, k + 1, k + up + 1, k + 1, k + up + 2, k + up + 1);
        }
      }
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array((across + 1) * (up + 1) * 3), 3),
    );
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ix);
    const m = new THREE.Mesh(geo, finMat);
    m.frustumCulled = false;
    m.userData.noShadow = true;
    m.renderOrder = 3;
    g.add(m);
    const bones = Array.from({ length: ribs + 1 }, () => {
      const bone = cord(BONE, (k) => ribR * (1 - 0.65 * k ** 0.85));
      const b = new THREE.Mesh(bone.geo, gold);
      b.frustumCulled = false;
      g.add(b);
      return bone;
    });
    return (f: FinAt, t: number) => {
      // One reading of the spine for a whole line across the fin: it costs far more than a point.
      const put = (k: number, { base, out, side, len }: ReturnType<FinAt>, j: number) => {
        const scal = 1 - 0.07 * Math.abs(Math.sin(k * ribs * Math.PI)) * j;
        const w = Math.sin(k * waves * Math.PI * 2 - t * speed - j * 1.1) * amp * j ** 1.3 * len;
        return base
          .clone()
          .addScaledVector(out, len * j * scal)
          .addScaledVector(side, w);
      };
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i <= across; i++) {
        const line = f(i / across);
        for (let j = 0; j <= up; j++) {
          const q = put(i / across, line, j / up);
          p.setXYZ(i * (up + 1) + j, q.x, q.y, q.z);
        }
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
      bones.forEach((b, i) => {
        const line = f(i / ribs);
        b.draw(
          Array.from({ length: BONE }, (_, j) => put(i / ribs, line, (j / (BONE - 1)) * 1.02)),
        );
      });
    };
  };
  const dorsal = fin(13, 0.17, 15, 2, 0.022),
    pecL = fin(7, 0.2, 18, 0.8, 0.014),
    pecR = fin(7, 0.2, 18, 0.8, 0.014),
    tailFin = fin(5, 0.16, 12, 0.7, 0.01);
  // ── Tack: a saddle on a chrome-edged seat, a strap, a bridle and reins.
  const sad = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), leather);
  {
    const p = sad.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      p.setXYZ(
        i,
        x * 0.3 * (1 - 0.25 * z),
        Math.max(y, -0.4) * 0.085 +
          0.2 * Math.max(0, -z) ** 3 +
          0.07 * Math.max(0, z) ** 2 -
          0.1 * x * x,
        z * 0.4,
      );
    }
    sad.geometry.computeVertexNormals();
  }
  sad.position.set(0, SEAT.y - 0.2, SEAT.z + 0.0);
  g.add(sad);
  const edge = Array.from({ length: 40 }, (_, i): P => {
    const a = (i / 40) * Math.PI * 2,
      x = Math.cos(a),
      z = Math.sin(a);
    return [
      x * 0.305 * (1 - 0.25 * z),
      SEAT.y - 0.225 + 0.2 * Math.max(0, -z) ** 3 + 0.07 * Math.max(0, z) ** 2 - 0.1 * x * x,
      SEAT.z + z * 0.41,
    ];
  });
  g.add(new THREE.Mesh(tube(edge, 0.018, true, 160), gold));
  const cradle = new THREE.Mesh(
    forge(
      [
        {
          geo: loft(
            [
              [-0.36, 0.05, 0.6, 0.45],
              [-0.2, 0.16, 0.62, 0.05],
              [0.05, 0.2, 0.64, -0.2],
              [0.3, 0.22, 0.64, 0.0],
              [0.4, 0.1, 0.6, 0.3],
            ],
            2.4,
          ),
          colour: DEEP,
        },
      ],
      6,
    ),
    skin,
  );
  cradle.position.set(0, SEAT.y - 0.86, SEAT.z + 0.05);
  g.add(cradle);
  const straps = [0.205, 0.3].map((u) => {
    const strap = cord(STRAP, () => 0.03, true);
    const m = new THREE.Mesh(strap.geo, leather);
    m.frustumCulled = false;
    g.add(m);
    return { strap, u };
  });
  const stirrups = [1, -1].map(() => {
    const o = new THREE.Group();
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 10, 36, Math.PI), gold);
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.24, 6, 14), gold);
    b.rotation.z = Math.PI / 2;
    o.add(r, b);
    g.add(o);
    return o;
  });
  const reins = [0, 1].map(() => {
    const rein = cord(REINS, () => 0.015);
    const m = new THREE.Mesh(rein.geo, leather);
    m.frustumCulled = false;
    g.add(m);
    return rein;
  });
  // Star dust it leaves behind.
  const dust = Array.from({ length: 46 }, (_, i) => {
    const s = glowSprite(i % 3 ? '#ff9a50' : '#ffd8a8', 0.1, 0.9);
    g.add(s);
    return s;
  });
  const h = (i: number, k: number) => {
    const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5;
    return x - Math.floor(x);
  };

  const update = (t: number, sway = 1) => {
    const at = spine(t, sway);
    drawBody(at);
    for (const { m, u, a } of spikes) {
      const f = at(u);
      const out = f.back
        .clone()
        .multiplyScalar(Math.cos(a))
        .addScaledVector(f.side, Math.sin(a) * 0.86)
        .normalize();
      m.position.copy(f.p).addScaledVector(out, f.r * 1.03);
      m.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(
          out.clone().cross(f.T).normalize(),
          out,
          out.clone().cross(f.T).normalize().cross(out),
        ),
      );
      m.scale.setScalar(0.35 + f.r * 1.25);
    }
    for (const { m, u, s } of lamps) {
      const f = at(u);
      m.position.copy(f.p).addScaledVector(f.side, s * f.r * 0.92);
      m.lookAt(g.localToWorld(m.position.clone().addScaledVector(f.side, s)));
    }
    const n = at(0);
    head.position.copy(n.p).add(v(0, 0.14, 0.2));
    head.rotation.set(0.42 + 0.05 * Math.sin(t * 1.6), 0.06 * Math.sin(t * 0.9), 0);
    head.updateMatrix();
    dorsal((k) => {
      const f = at(0.315 + 0.2 * k);
      const out = f.back
        .clone()
        .addScaledVector(f.T, -0.25 + 0.75 * k)
        .normalize();
      return {
        base: f.p.clone().addScaledVector(f.back, f.r * 0.9),
        out,
        side: f.side,
        len: 0.35 + 1.25 * Math.sin(Math.PI * (0.1 + 0.82 * k)) ** 0.75,
      };
    }, t);
    [pecL, pecR].forEach((p, i) => {
      const s = i ? -1 : 1;
      const flap = 0.3 * Math.sin(t * 9 + 0.6);
      p(
        (k) => {
          const f = at(0.1 + 0.045 * k);
          const a = -0.75 + 2.0 * k;
          const out = f.side
            .clone()
            .multiplyScalar(s * (0.85 + flap * 0.4))
            .add(v(0, Math.cos(a) * 0.6 - 0.35, -Math.sin(a) * 0.35 - 0.1))
            .normalize();
          return {
            base: f.p
              .clone()
              .addScaledVector(f.side, s * f.r * 0.72)
              .add(v(0, 0.08 - k * 0.2, -0.05)),
            out,
            side: v(s * 0.5, 0.1, 0.85),
            len: 0.42 + 0.26 * Math.sin(Math.PI * k),
          };
        },
        t + i * 0.1,
      );
    });
    tailFin((k) => {
      const f = at(0.6 + 0.045 * k);
      return {
        base: f.p.clone().addScaledVector(f.back, f.r * 0.9),
        out: f.back
          .clone()
          .addScaledVector(f.T, k - 0.3)
          .normalize(),
        side: f.side,
        len: 0.18 + 0.28 * Math.sin(Math.PI * k),
      };
    }, t);
    for (const { strap, u } of straps) {
      const f = at(u);
      const ring = Array.from({ length: STRAP }, (_, i) => {
        const a = (i / (STRAP - 1)) * Math.PI * 2,
          ca = Math.cos(a);
        const d = ca < 0 ? 1.18 : 1.02;
        return f.p
          .clone()
          .addScaledVector(f.side, Math.sin(a) * f.r * 0.98)
          .addScaledVector(f.back, ca * f.r * 1.08 * d);
      });
      strap.draw(ring);
    }
    const feet: [THREE.Vector3, THREE.Vector3] = [v(0.68, 0.0, 0.36), v(-0.68, 0.0, 0.36)];
    stirrups.forEach((q, i) => {
      q.position.copy(feet[i]).add(v(0, -0.02, 0.06));
    });
    reins.forEach((rein, i) => {
      const s = i ? -1 : 1;
      const bit = v(s * 0.13, -0.08, 0.68).applyMatrix4(head.matrix);
      const hand = REIN;
      const side = v(s * 0.36, 2.25, 1.1);
      const pts = [
        bit,
        bit
          .clone()
          .lerp(side, 0.55)
          .add(v(s * 0.06, -0.05, 0)),
        side,
        side
          .clone()
          .lerp(hand, 0.6)
          .add(v(s * 0.03, -0.09, 0)),
        hand,
      ];
      rein.draw(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5).getPoints(REINS - 1));
    });
    dust.forEach((s, i) => {
      const life = (h(i, 1) + t * (0.16 + 0.1 * h(i, 2))) % 1;
      const f = at(0.45 + 0.4 * h(i, 3));
      s.position
        .copy(f.p)
        .add(
          v((h(i, 4) - 0.5) * (0.4 + life), -life * 0.6 + (h(i, 5) - 0.5) * 0.5, -0.3 - life * 5),
        );
      const k = (0.05 + 0.12 * h(i, 6)) * Math.sin(Math.PI * Math.min(1, life * 1.1 + 0.05));
      s.scale.set(k, k, 1);
    });
  };
  update(0);
  const dispose = () =>
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
  return { group: g, update, dispose };
}
