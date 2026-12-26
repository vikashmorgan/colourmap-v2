/**
 * The space snail's face (docs/specs/drive-snail.md): two huge amber eyes on stalks, the space crabs'
 * own look but bigger, and the glasses each snail wears low, so it glares at you over the top. No two
 * snails in the desert need look alike (asked 2026-12-25).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AMBER } from '@/components/space/amber';
import { inAir } from '@/components/space/mars-air';
import { forge, moved, type Piece, TAU, V } from './forge';

/** What a snail wears; `bare` wears nothing, and its eyes are bigger still. */
export type SnailLook = 'aviators' | 'round' | 'square' | 'goggles' | 'bare';
export const SNAIL_LOOKS: SnailLook[] = ['aviators', 'bare', 'round', 'goggles', 'square'];

/** An eye's radius, and how far each is from the middle. */
const EYE = 0.6;
const APART = 0.62;
/** Bare eyes against covered ones. */
const BARE = 1.18;

export const tube = (pts: THREE.Vector3[], r: number, seg: number, round = 8, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, round, closed);

/* ── Eyes ──────────────────────────────────────────────────── */

const cap = (r: number, cut: number) => new THREE.SphereGeometry(r, 28, 12, 0, TAU, 0, cut);

/** The two shining balls. */
const ballGeometry = () =>
  mergeGeometries(
    [1, -1].map((x) => new THREE.SphereGeometry(EYE, 32, 22).translate(x * APART, 0, 0)),
  );

/** Pupils, and heavy lids that slant to the middle: it is not amused. */
function lidGeometry(): THREE.BufferGeometry {
  const skin = '#c07a42';
  return forge(
    [1, -1].flatMap((x): Piece[] => {
      const pupil = cap(EYE * 1.012, 0.4).rotateX(Math.PI / 2 - 0.12);
      const slant = new THREE.Matrix4().makeRotationFromEuler(
        new THREE.Euler(-0.42, 0, x * 0.36, 'ZXY'),
      );
      const upper = cap(EYE * 1.06, Math.PI / 2).applyMatrix4(slant);
      const fold = new THREE.TorusGeometry(EYE * 1.06, 0.05, 8, 40)
        .rotateX(Math.PI / 2)
        .applyMatrix4(slant);
      // From behind its eyes are all skin.
      const back = cap(EYE * 1.03, Math.PI / 2 - 0.05).rotateX(-Math.PI / 2);
      const under = moved(cap(EYE * 1.04, 0.95), [0, 0, 0], [Math.PI + 0.1, 0, 0]);
      const pieces = [
        { geo: pupil, colour: '#0b0605' },
        ...[upper, fold, back, under].map((geo) => ({ geo, colour: skin })),
      ];
      for (const p of pieces) p.geo.translate(x * APART, 0, 0);
      return pieces;
    }),
  );
}

/* ── Glasses ───────────────────────────────────────────────── */

type Outline = [x: number, y: number][];
/** Wraps a flat shape a little round the face. */
const wrap = (x: number, y: number) => V(x, y, -0.12 * x * x - 0.05 * y * y);
/** A round-cornered shape: `square` 2 is an oval, more is boxier. */
const rounded = (square: number, shape: (c: number, s: number) => [number, number]): Outline =>
  Array.from({ length: 56 }, (_, i) => {
    const a = (i / 56) * TAU;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = (Math.abs(c) ** square + Math.abs(s) ** square) ** (-1 / square);
    return shape(c * r, s * r);
  });

interface Style {
  /** One lens round its own middle for its left eye, or one shield across both. */
  outline: Outline;
  shield?: boolean;
  /** How thick the frame is (m). */
  thick: number;
  /** A second bar over the bridge. */
  bar?: boolean;
  frame: THREE.MeshStandardMaterialParameters;
  lens: THREE.MeshPhysicalMaterialParameters;
}
const DARK_LENS = { color: '#120b08', metalness: 0.55 };
const STYLES: Record<Exclude<SnailLook, 'bare'>, Style> = {
  // A flat brow, and a full drop to the outside.
  aviators: {
    outline: rounded(2.7, (x, y) => {
      const low = Math.max(0, -y);
      return [x * 0.59 * (1 - 0.2 * low) + 0.09 * low, y * (y > 0 ? 0.36 : 0.62)];
    }),
    thick: 0.038,
    bar: true,
    frame: { color: '#f0b95e', metalness: 1, roughness: 0.16 },
    lens: DARK_LENS,
  },
  round: {
    outline: rounded(2, (x, y) => [x * 0.53, y * 0.53]),
    thick: 0.036,
    frame: { color: '#d8c8b4', metalness: 1, roughness: 0.14 },
    lens: { color: '#5a0d06', metalness: 0.4, emissive: '#3a0602' },
  },
  square: {
    outline: rounded(5, (x, y) => [x * (0.56 + 0.05 * y), y * 0.43 + 0.06 * x]),
    thick: 0.08,
    frame: { color: '#100c0a', metalness: 0.1, roughness: 0.2 },
    lens: DARK_LENS,
  },
  goggles: {
    outline: rounded(4, (x, y) => [
      x * 1.28,
      y * 0.47 + (y < 0 ? 0.2 * Math.exp(-((x / 0.18) ** 2)) : 0),
    ]),
    shield: true,
    thick: 0.065,
    frame: { color: '#efe2cf', metalness: 0.6, roughness: 0.25 },
    lens: { color: AMBER.body, metalness: 0.2, emissive: AMBER.deep, emissiveIntensity: 0.55 },
  },
};
const LENS_AT = 0.67;

/** The edges of a style's lenses, each with the middle it is drawn round. */
const edgesOf = (s: Style): { mid: number; edge: Outline; flip: boolean }[] =>
  s.shield
    ? [{ mid: 0, edge: s.outline, flip: false }]
    : [1, -1].map((x) => ({
        mid: x * LENS_AT,
        edge: s.outline.map(([u, v]): [number, number] => [x * (LENS_AT + u), v]),
        flip: x < 0,
      }));

function lensGeometry(s: Style): THREE.BufferGeometry {
  const rings = 8;
  return mergeGeometries(
    edgesOf(s).map(({ mid, edge, flip }) => {
      const n = edge.length;
      const pos: number[] = [];
      const index: number[] = [];
      for (let j = 0; j <= rings; j++)
        for (const [ex, ey] of edge) {
          const u = j / rings;
          const p = wrap(mid + (ex - mid) * u, ey * u);
          pos.push(p.x, p.y, p.z + 0.09 * (1 - u * u));
        }
      for (let j = 0; j < rings; j++)
        for (let i = 0; i < n; i++) {
          const a = j * n + i;
          const b = j * n + ((i + 1) % n);
          if (flip) index.push(a, b + n, a + n, a, b, b + n);
          else index.push(a, a + n, b + n, a, b + n, b);
        }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(index);
      geo.computeVertexNormals();
      return geo;
    }),
  );
}

function frameGeometry(s: Style): THREE.BufferGeometry {
  const parts = edgesOf(s).map(({ edge }) =>
    tube(
      edge.map(([x, y]) => wrap(x, y)),
      s.thick,
      90,
      8,
      true,
    ),
  );
  const bridge = (x: number, y: number, up: number) =>
    parts.push(
      tube([wrap(-x, y), wrap(0, y + up).add(V(0, 0, 0.06)), wrap(x, y)], s.thick * 0.95, 12),
    );
  if (!s.shield) bridge(0.16, 0.08, 0.07);
  if (s.bar) bridge(0.46, 0.35, -0.01);
  // The arms go back past its eyes, and hook down behind them.
  for (const x of [1, -1])
    parts.push(
      tube(
        [
          wrap(x * 1.25, 0.12),
          V(x * 1.33, 0.14, -0.45),
          V(x * 1.28, 0.12, -1),
          V(x * 1.2, -0.12, -1.35),
        ],
        Math.min(0.055, s.thick),
        18,
      ),
    );
  return mergeGeometries(parts);
}

/* ── The face ──────────────────────────────────────────────── */

export interface EyesView {
  /** Its middle is between the two eyes; +z is the way it looks. */
  group: THREE.Group;
  /** Leaves out what is too thin to see from far off. */
  coarse(far: boolean): void;
  dispose(): void;
}

export function buildEyes(look: SnailLook, env: THREE.Texture | null = null): EyesView {
  const group = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, into: THREE.Object3D) => {
    const m = new THREE.Mesh(geo, inAir(mat, { ownSand: true }));
    m.castShadow = true;
    into.add(m);
    return m;
  };
  const eyes = new THREE.Group();
  eyes.name = 'eyeballs';
  group.add(eyes);
  add(
    ballGeometry(),
    new THREE.MeshPhysicalMaterial({
      color: '#ffb23c',
      emissive: '#ff9a28',
      emissiveIntensity: 0.6,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMap: env,
    }),
    eyes,
  );
  add(
    lidGeometry(),
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.35,
      clearcoat: 0.6,
      clearcoatRoughness: 0.12,
      envMap: env,
      envMapIntensity: 0.6,
    }),
    eyes,
  );
  let rim: THREE.Mesh | null = null;
  if (look === 'bare') eyes.scale.setScalar(BARE);
  else {
    const style = STYLES[look];
    const glasses = new THREE.Group();
    glasses.name = 'sunglasses';
    // Slid well down its eyes, and not quite straight.
    glasses.position.set(0, -0.36, 0.66);
    glasses.rotation.set(0.14, 0, -0.05);
    group.add(glasses);
    rim = add(
      frameGeometry(style),
      new THREE.MeshStandardMaterial({ ...style.frame, envMap: env, envMapIntensity: 2.2 }),
      glasses,
    );
    add(
      lensGeometry(style),
      new THREE.MeshPhysicalMaterial({
        roughness: 0.06,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        envMap: env,
        envMapIntensity: 2.2,
        side: THREE.DoubleSide,
        ...style.lens,
      }),
      glasses,
    );
  }
  return {
    group,
    coarse(far) {
      if (rim) rim.visible = !far;
    },
    dispose() {
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
    },
  };
}
